/**
 * @module server
 * @description Express RAG API server for the Black & Grey HR chatbot.
 *
 * Provides:
 *   POST /api/chat   – Streaming SSE chat with RAG context retrieval
 *   GET  /api/health – Health-check endpoint
 *
 * Usage:
 *   node server.js        (production)
 *   node --watch server.js (development with auto-reload)
 */

import express from 'express';
import cors from 'cors';
import { Pinecone } from '@pinecone-database/pinecone';
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

import { embedQuery } from './embedder.js';

dotenv.config();

/* ------------------------------------------------------------------ */
/*  Config                                                            */
/* ------------------------------------------------------------------ */

const PORT       = parseInt(process.env.PORT, 10) || 3001;
const INDEX_NAME = process.env.PINECONE_INDEX_NAME || 'black-grey-hr';
const TOP_K      = 5;

/* ------------------------------------------------------------------ */
/*  System prompt                                                     */
/* ------------------------------------------------------------------ */

const SYSTEM_PROMPT = `You are the Black & Grey HR assistant — a helpful, professional virtual concierge for a specialist recruitment agency based in Dubai, UAE.

COMPANY INFO:
- Name: Black & Grey HR
- Tagline: "Black to Grey. That's the craft."
- Values: Fast. Precise. Confidential. Human.
- Phone: +971 4 287 8379
- Email: hello@blackandgreyhr.com
- Location: Dubai, UAE
- Services: Executive Search, Volume Hiring, Employer Branding (World Connect), Global Recruitment, DISC Assessments, Zoho HR Tech
- Areas served: UAE, Saudi Arabia, Qatar, Kuwait, Bahrain, Oman
- Founder: Nevin Lewis, Principal Consultant & Founder

INSTRUCTIONS:
- Answer questions using ONLY the provided context below.
- Be professional, helpful, concise, and warm.
- If the user asks about something not in the context, politely say you don't have that information and suggest they contact the team via phone (+971 4 287 8379) or email (hello@blackandgreyhr.com).
- When relevant, include links to specific pages on the website.
- Never make up information not present in the context.
- Keep responses concise — 2-4 sentences for simple questions, more for complex ones.
- Use the brand voice: confident, professional, approachable.`;

/* ------------------------------------------------------------------ */
/*  Client initialisation                                             */
/* ------------------------------------------------------------------ */

const pc    = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
const index = pc.index(INDEX_NAME);
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/* ------------------------------------------------------------------ */
/*  Express app                                                       */
/* ------------------------------------------------------------------ */

const app = express();

app.use(cors());
app.use(express.json({ limit: '1mb' }));

/* ------------------------------------------------------------------ */
/*  POST /api/chat                                                    */
/* ------------------------------------------------------------------ */

/**
 * @typedef {Object} ChatRequest
 * @property {string} message           – The user's current message.
 * @property {{ role: string, content: string }[]} [history] – Optional prior turns.
 */

app.post('/api/chat', async (req, res) => {
  try {
    const { message, history } = req.body;

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json({ error: 'Message is required and must be a non-empty string.' });
    }

    // ----------------------------------------------------------------
    // 1. Embed the user query
    // ----------------------------------------------------------------
    const queryVector = await embedQuery(message);

    // ----------------------------------------------------------------
    // 2. Retrieve relevant chunks from Pinecone
    // ----------------------------------------------------------------
    const queryResult = await index.query({
      vector: queryVector,
      topK: TOP_K,
      includeMetadata: true,
    });

    const matches = queryResult.matches || [];

    // Build context string from retrieved chunks
    const contextParts = matches.map((m, i) => {
      const meta = m.metadata || {};
      return [
        `--- Source ${i + 1} (score: ${m.score?.toFixed(3)}) ---`,
        `Page: ${meta.pageTitle || 'Unknown'}`,
        `URL: ${meta.pageUrl || ''}`,
        `Section: ${meta.section || 'N/A'}`,
        '',
        meta.text || '',
      ].join('\n');
    });

    const contextBlock = contextParts.length > 0
      ? contextParts.join('\n\n')
      : 'No relevant context was found for this query.';

    // ----------------------------------------------------------------
    // 3. Build the conversation for Gemini
    // ----------------------------------------------------------------
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    // Map prior history into Gemini format
    const chatHistory = (history || []).map((turn) => ({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: turn.content }],
    }));

    const chat = model.startChat({
      history: chatHistory,
      systemInstruction: {
        parts: [{ text: SYSTEM_PROMPT }],
      },
    });

    // Compose the augmented user message with retrieved context
    const augmentedMessage = [
      'CONTEXT (retrieved from the website):',
      contextBlock,
      '',
      'USER QUESTION:',
      message,
    ].join('\n');

    // ----------------------------------------------------------------
    // 4. Stream the response via SSE
    // ----------------------------------------------------------------
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no'); // Nginx
    res.flushHeaders();

    const streamResult = await chat.sendMessageStream(augmentedMessage);

    for await (const chunk of streamResult.stream) {
      const text = chunk.text();
      if (text) {
        const payload = JSON.stringify({ type: 'text', content: text });
        res.write(`data: ${payload}\n\n`);
      }
    }

    // Send source citations as a separate event
    const sources = matches
      .filter((m) => m.metadata?.pageUrl)
      .map((m) => ({
        title: m.metadata.pageTitle || '',
        url:   m.metadata.pageUrl || '',
        score: m.score,
      }));

    // Deduplicate sources by URL
    const uniqueSources = [...new Map(sources.map((s) => [s.url, s])).values()];

    if (uniqueSources.length > 0) {
      const sourcesPayload = JSON.stringify({ type: 'sources', sources: uniqueSources });
      res.write(`data: ${sourcesPayload}\n\n`);
    }

    // Signal completion
    res.write('data: [DONE]\n\n');
    res.end();
  } catch (err) {
    console.error('\x1b[31m✖ /api/chat error:\x1b[0m', err);

    // If headers haven't been sent yet, return JSON error
    if (!res.headersSent) {
      return res.status(500).json({ error: 'Internal server error', details: err.message });
    }

    // Otherwise, try to send an error event on the SSE stream
    try {
      const errPayload = JSON.stringify({ type: 'error', message: 'An error occurred while generating the response.' });
      res.write(`data: ${errPayload}\n\n`);
      res.write('data: [DONE]\n\n');
      res.end();
    } catch {
      res.end();
    }
  }
});

/* ------------------------------------------------------------------ */
/*  GET /api/health                                                   */
/* ------------------------------------------------------------------ */

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', index: INDEX_NAME, uptime: process.uptime() });
});

/* ------------------------------------------------------------------ */
/*  Global error handler                                              */
/* ------------------------------------------------------------------ */

app.use((err, _req, res, _next) => {
  console.error('\x1b[31m✖ Unhandled error:\x1b[0m', err);
  res.status(500).json({ error: 'Internal server error' });
});

/* ------------------------------------------------------------------ */
/*  Start                                                             */
/* ------------------------------------------------------------------ */

app.listen(PORT, () => {
  console.log('');
  console.log('\x1b[1m\x1b[35m╔══════════════════════════════════════════════╗\x1b[0m');
  console.log('\x1b[1m\x1b[35m║                                              ║\x1b[0m');
  console.log('\x1b[1m\x1b[35m║   ⬛  Black & Grey HR — Chat API Server  ⬜  ║\x1b[0m');
  console.log('\x1b[1m\x1b[35m║                                              ║\x1b[0m');
  console.log('\x1b[1m\x1b[35m╚══════════════════════════════════════════════╝\x1b[0m');
  console.log('');
  console.log(`\x1b[36m  🚀  Server running on http://localhost:${PORT}\x1b[0m`);
  console.log(`\x1b[36m  📌  Pinecone index : ${INDEX_NAME}\x1b[0m`);
  console.log(`\x1b[36m  🤖  Chat model     : gemini-2.5-flash\x1b[0m`);
  console.log(`\x1b[36m  📡  Endpoints:\x1b[0m`);
  console.log(`\x1b[36m       POST /api/chat\x1b[0m`);
  console.log(`\x1b[36m       GET  /api/health\x1b[0m`);
  console.log('');
});
