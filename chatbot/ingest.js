/**
 * @module ingest
 * @description Main ingestion pipeline for the Black & Grey HR RAG chatbot.
 *
 * Reads HTML files from disk, extracts text content, chunks it,
 * generates Gemini embeddings, and upserts vectors into Pinecone.
 *
 * Usage:  node ingest.js
 */

import { readFileSync, readdirSync } from 'fs';
import path from 'path';
import { parse } from 'node-html-parser';
import { Pinecone } from '@pinecone-database/pinecone';
import dotenv from 'dotenv';

import { chunkPage } from './chunker.js';
import { embedTexts } from './embedder.js';

dotenv.config();

/* ------------------------------------------------------------------ */
/*  ANSI colour helpers                                               */
/* ------------------------------------------------------------------ */

const C = {
  reset:   '\x1b[0m',
  bold:    '\x1b[1m',
  green:   '\x1b[32m',
  cyan:    '\x1b[36m',
  yellow:  '\x1b[33m',
  red:     '\x1b[31m',
  magenta: '\x1b[35m',
  dim:     '\x1b[2m',
};

/* ------------------------------------------------------------------ */
/*  Config                                                            */
/* ------------------------------------------------------------------ */

const SITE_DIR        = path.resolve(process.env.SITE_DIR || '../');
const INDEX_NAME      = process.env.PINECONE_INDEX_NAME || 'black-grey-hr';
const UPSERT_BATCH    = 100;

/** HTML files to skip during ingestion */
const SKIP_FILES = new Set(['index.html', 'checkout.html']);

/** Tags whose inner content should be discarded */
const STRIP_TAGS = new Set([
  'script', 'style', 'nav', 'header', 'footer', 'noscript', 'svg',
]);

/** Tags we extract readable text from */
const CONTENT_TAGS = new Set([
  'p', 'li', 'h1', 'h2', 'h3', 'h4',
  'section', 'article', 'div',
  'span', 'blockquote', 'figcaption', 'td', 'th',
]);

/** 
 * Page URLs stored as relative paths (e.g. "/about") so the front-end
 * widget can prepend the current origin — works in local dev and production.
 */

/* ------------------------------------------------------------------ */
/*  HTML → plain-text extraction                                      */
/* ------------------------------------------------------------------ */

/**
 * Parse an HTML file and return structured page data.
 *
 * @param {string} filePath – Absolute path to the HTML file.
 * @param {string} filename – Just the filename (e.g. `about.html`).
 * @returns {{ url: string, title: string, description: string, text: string, headings: string[] }}
 */
function extractPageData(filePath, filename) {
  const html = readFileSync(filePath, 'utf-8');
  const root = parse(html);

  // --- title ---
  const titleEl = root.querySelector('title');
  const title = titleEl ? titleEl.text.trim() : filename.replace('.html', '');

  // --- meta description ---
  const metaDesc = root.querySelector('meta[name="description"]');
  const description = metaDesc ? (metaDesc.getAttribute('content') || '').trim() : '';

  // --- strip unwanted tags ---
  for (const tag of STRIP_TAGS) {
    root.querySelectorAll(tag).forEach((el) => el.remove());
  }

  // --- headings ---
  const headings = [];
  root.querySelectorAll('h1, h2, h3, h4').forEach((el) => {
    const h = el.text.trim().replace(/\s+/g, ' ');
    if (h) headings.push(h);
  });

  // --- visible text from semantic tags ---
  const textParts = [];
  const seen = new Set();

  root.querySelectorAll([...CONTENT_TAGS].join(', ')).forEach((el) => {
    // Skip if this element is nested inside another content element we
    // already captured (avoids duplication of parent divs).
    const txt = el.text.trim().replace(/\s+/g, ' ');
    if (!txt || seen.has(txt)) return;
    seen.add(txt);
    textParts.push(txt);
  });

  // Deduplicate: sometimes a heading and a paragraph have the same text.
  // Keep them — they serve different roles in the chunker.

  const url = `/${filename.replace('.html', '')}`;

  return {
    url,
    title,
    description,
    text: textParts.join('\n'),
    headings,
  };
}

/* ------------------------------------------------------------------ */
/*  Pinecone helpers                                                  */
/* ------------------------------------------------------------------ */

/**
 * Initialise the Pinecone client and ensure the target index exists.
 * @returns {Promise<import('@pinecone-database/pinecone').Index>}
 */
async function initPinecone() {
  const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });

  // Check existing indexes
  const { indexes } = await pc.listIndexes();
  const exists = indexes?.some((i) => i.name === INDEX_NAME);

  if (!exists) {
    console.log(`${C.yellow}⏳ Creating Pinecone index "${INDEX_NAME}" …${C.reset}`);
    await pc.createIndex({
      name: INDEX_NAME,
      dimension: 3072,
      metric: 'cosine',
      spec: {
        serverless: {
          cloud: 'aws',
          region: 'us-east-1',
        },
      },
    });

    // Wait for the index to be ready
    console.log(`${C.dim}   Waiting for index to initialise …${C.reset}`);
    let ready = false;
    while (!ready) {
      await new Promise((r) => setTimeout(r, 5000));
      const desc = await pc.describeIndex(INDEX_NAME);
      ready = desc.status?.ready === true;
    }
    console.log(`${C.green}✔ Index "${INDEX_NAME}" is ready.${C.reset}`);
  } else {
    console.log(`${C.green}✔ Index "${INDEX_NAME}" already exists.${C.reset}`);
  }

  return pc.index(INDEX_NAME);
}

/* ------------------------------------------------------------------ */
/*  Main pipeline                                                     */
/* ------------------------------------------------------------------ */

async function main() {
  console.log(`\n${C.bold}${C.magenta}╔══════════════════════════════════════════╗${C.reset}`);
  console.log(`${C.bold}${C.magenta}║   Black & Grey HR — RAG Ingestion 🚀    ║${C.reset}`);
  console.log(`${C.bold}${C.magenta}╚══════════════════════════════════════════╝${C.reset}\n`);

  // ------------------------------------------------------------------
  // 1. Discover HTML files
  // ------------------------------------------------------------------
  const files = readdirSync(SITE_DIR)
    .filter((f) => f.endsWith('.html') && !SKIP_FILES.has(f));

  console.log(`${C.cyan}📂 Site directory: ${SITE_DIR}${C.reset}`);
  console.log(`${C.cyan}📄 HTML files found: ${files.length}  (skipping ${[...SKIP_FILES].join(', ')})${C.reset}\n`);

  if (files.length === 0) {
    console.log(`${C.red}✖ No HTML files to process. Check SITE_DIR in .env.${C.reset}`);
    process.exit(1);
  }

  // ------------------------------------------------------------------
  // 2. Extract & chunk each page
  // ------------------------------------------------------------------
  /** @type {{ id: string, text: string, metadata: Object }[]} */
  const allChunks = [];

  for (const file of files) {
    const filePath = path.join(SITE_DIR, file);
    console.log(`${C.bold}🔍 Processing ${file} …${C.reset}`);

    try {
      const pageData = extractPageData(filePath, file);
      const chunks = chunkPage(pageData);
      allChunks.push(...chunks);
      console.log(`${C.green}   ✔ ${chunks.length} chunk(s) created${C.reset}`);
    } catch (err) {
      console.error(`${C.red}   ✖ Failed to process ${file}: ${err.message}${C.reset}`);
    }
  }

  console.log(`\n${C.cyan}📦 Total chunks: ${allChunks.length}${C.reset}\n`);

  if (allChunks.length === 0) {
    console.log(`${C.red}✖ No chunks were produced — aborting.${C.reset}`);
    process.exit(1);
  }

  // ------------------------------------------------------------------
  // 3. Generate embeddings
  // ------------------------------------------------------------------
  console.log(`${C.bold}🧠 Generating embeddings via Gemini …${C.reset}`);
  const texts = allChunks.map((c) => c.text);
  const embeddings = await embedTexts(texts);
  console.log(`${C.green}✔ ${embeddings.length} embeddings generated.${C.reset}\n`);

  // ------------------------------------------------------------------
  // 4. Upsert to Pinecone
  // ------------------------------------------------------------------
  console.log(`${C.bold}📌 Upserting to Pinecone index "${INDEX_NAME}" …${C.reset}`);
  const index = await initPinecone();

  let upserted = 0;
  for (let i = 0; i < allChunks.length; i += UPSERT_BATCH) {
    const batchChunks = allChunks.slice(i, i + UPSERT_BATCH);
    const batchEmbeds = embeddings.slice(i, i + UPSERT_BATCH);

    const vectors = batchChunks.map((chunk, j) => ({
      id: chunk.id,
      values: batchEmbeds[j],
      metadata: {
        ...chunk.metadata,
        text: chunk.text,  // Store chunk text in metadata for retrieval
      },
    }));

    await index.upsert(vectors);
    upserted += vectors.length;

    const batchNum = Math.floor(i / UPSERT_BATCH) + 1;
    const totalBatches = Math.ceil(allChunks.length / UPSERT_BATCH);
    console.log(`${C.cyan}   ⤷ Batch ${batchNum}/${totalBatches} — ${upserted}/${allChunks.length} vectors upserted${C.reset}`);
  }

  // ------------------------------------------------------------------
  // 5. Summary
  // ------------------------------------------------------------------
  console.log(`\n${C.bold}${C.green}════════════════════════════════════════════${C.reset}`);
  console.log(`${C.bold}${C.green}  ✅  Ingestion complete!${C.reset}`);
  console.log(`${C.green}  📄  Pages processed : ${files.length}${C.reset}`);
  console.log(`${C.green}  🧩  Chunks created  : ${allChunks.length}${C.reset}`);
  console.log(`${C.green}  📌  Vectors upserted: ${upserted}${C.reset}`);
  console.log(`${C.bold}${C.green}════════════════════════════════════════════${C.reset}\n`);
}

/* ------------------------------------------------------------------ */
/*  Entry point                                                       */
/* ------------------------------------------------------------------ */

main().catch((err) => {
  console.error(`\n${C.red}${C.bold}Fatal error during ingestion:${C.reset}`);
  console.error(err);
  process.exit(1);
});
