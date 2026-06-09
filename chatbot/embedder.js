/**
 * @module embedder
 * @description Gemini embedding module for RAG ingestion and query.
 * Wraps the Google Generative AI SDK to produce 3072-dimensional vectors
 * using the `gemini-embedding-001` model.
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

/* ------------------------------------------------------------------ */
/*  Constants                                                         */
/* ------------------------------------------------------------------ */

/** Model used for embedding */
const EMBEDDING_MODEL = 'gemini-embedding-001';

/** Maximum texts per single API call */
const BATCH_SIZE = 100;

/** Delay (ms) between batches to stay within rate limits */
const BATCH_DELAY_MS = 500;

/** Maximum retry attempts per batch */
const MAX_RETRIES = 3;

/** Base delay for exponential back-off (ms) */
const RETRY_BASE_DELAY_MS = 1000;

/* ------------------------------------------------------------------ */
/*  Client setup                                                      */
/* ------------------------------------------------------------------ */

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/* ------------------------------------------------------------------ */
/*  Helpers                                                           */
/* ------------------------------------------------------------------ */

/**
 * Sleep for the given number of milliseconds.
 * @param {number} ms
 * @returns {Promise<void>}
 */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Embed a single batch of texts with retry logic.
 * @param {string[]} texts     – Array of strings (max `BATCH_SIZE`).
 * @param {string}   taskType  – Gemini task type for the embedding request.
 * @returns {Promise<number[][]>} Array of float vectors.
 */
async function embedBatchWithRetry(texts, taskType) {
  const model = genAI.getGenerativeModel({ model: EMBEDDING_MODEL });

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const requests = texts.map((text) => ({
        content: { parts: [{ text }] },
        taskType,
      }));

      const result = await model.batchEmbedContents({ requests });
      return result.embeddings.map((e) => e.values);
    } catch (err) {
      const isLast = attempt === MAX_RETRIES;
      const delay = RETRY_BASE_DELAY_MS * 2 ** (attempt - 1);

      if (isLast) {
        console.error(`\x1b[31m✖ Embedding failed after ${MAX_RETRIES} attempts: ${err.message}\x1b[0m`);
        throw err;
      }

      console.warn(
        `\x1b[33m⚠ Embedding attempt ${attempt}/${MAX_RETRIES} failed — retrying in ${delay}ms …\x1b[0m`,
      );
      await sleep(delay);
    }
  }
}

/* ------------------------------------------------------------------ */
/*  Public API                                                        */
/* ------------------------------------------------------------------ */

/**
 * Embed an array of document texts for **ingestion** (RETRIEVAL_DOCUMENT).
 *
 * Handles automatic batching (max 100 texts per call) and inter-batch
 * rate-limiting.
 *
 * @param {string[]} texts – Array of plain-text strings to embed.
 * @returns {Promise<number[][]>} Array of 3072-dimensional float vectors.
 */
export async function embedTexts(texts) {
  if (!texts || texts.length === 0) return [];

  const allEmbeddings = [];

  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);
    const batchNumber = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatches = Math.ceil(texts.length / BATCH_SIZE);

    console.log(
      `\x1b[36m  ⤷ Embedding batch ${batchNumber}/${totalBatches} (${batch.length} texts)\x1b[0m`,
    );

    const embeddings = await embedBatchWithRetry(batch, 'RETRIEVAL_DOCUMENT');
    allEmbeddings.push(...embeddings);

    // Rate-limit delay between batches (skip after the last one)
    if (i + BATCH_SIZE < texts.length) {
      await sleep(BATCH_DELAY_MS);
    }
  }

  return allEmbeddings;
}

/**
 * Embed a single **query** string (RETRIEVAL_QUERY).
 *
 * @param {string} text – The user's search/chat query.
 * @returns {Promise<number[]>} 3072-dimensional float vector.
 */
export async function embedQuery(text) {
  if (!text || text.trim().length === 0) {
    throw new Error('embedQuery called with empty text');
  }

  const model = genAI.getGenerativeModel({ model: EMBEDDING_MODEL });

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const result = await model.embedContent({
        content: { parts: [{ text }] },
        taskType: 'RETRIEVAL_QUERY',
      });
      return result.embedding.values;
    } catch (err) {
      const isLast = attempt === MAX_RETRIES;
      const delay = RETRY_BASE_DELAY_MS * 2 ** (attempt - 1);

      if (isLast) {
        console.error(`\x1b[31m✖ Query embedding failed after ${MAX_RETRIES} attempts: ${err.message}\x1b[0m`);
        throw err;
      }

      console.warn(
        `\x1b[33m⚠ Query embed attempt ${attempt}/${MAX_RETRIES} failed — retrying in ${delay}ms …\x1b[0m`,
      );
      await sleep(delay);
    }
  }
}
