/**
 * @module chunker
 * @description Smart text chunking module for RAG ingestion.
 * Splits page content into overlapping, section-aware chunks optimised
 * for embedding and retrieval.
 */

import { createHash } from 'crypto';

/* ------------------------------------------------------------------ */
/*  Constants                                                         */
/* ------------------------------------------------------------------ */

/** Target number of words per chunk */
const CHUNK_SIZE_WORDS = 500;

/** Number of overlapping words between consecutive chunks */
const OVERLAP_WORDS = 50;

/** Mapping from HTML filename (without extension) to page type */
const PAGE_TYPE_MAP = {
  employers:            'hub',
  candidates:           'hub',
  about:                'about',
  contact:              'contact',
  'salary-guide':       'lead-gen',
  'executive-search':   'service',
  'volume-hiring':      'service',
  'world-connect':      'service',
  'global-recruitment': 'service',
  assessments:          'service',
  'zoho-hr-tech':       'service',
};

/* ------------------------------------------------------------------ */
/*  Helpers                                                           */
/* ------------------------------------------------------------------ */

/**
 * Generate a deterministic chunk ID from the page URL and chunk index.
 * @param {string} url  – Page URL or filename.
 * @param {number} idx  – Zero-based chunk index.
 * @returns {string} Hex-encoded SHA-256 hash (first 16 chars).
 */
function makeChunkId(url, idx) {
  const raw = `${url}::chunk::${idx}`;
  return createHash('sha256').update(raw).digest('hex').slice(0, 16);
}

/**
 * Classify a page by its filename.
 * @param {string} url – The HTML filename or relative path.
 * @returns {string} Page type label.
 */
function classifyPage(url) {
  const base = url
    .replace(/\\/g, '/')
    .split('/')
    .pop()
    .replace(/\.html?$/i, '')
    .toLowerCase();
  return PAGE_TYPE_MAP[base] || 'page';
}

/**
 * Extract key terms (tags) from the page text.
 * Returns up to 10 most-frequent meaningful words (length ≥ 4).
 * @param {string} text
 * @returns {string[]}
 */
function extractTags(text) {
  const stopWords = new Set([
    'that', 'this', 'with', 'from', 'your', 'have', 'will', 'been',
    'they', 'their', 'them', 'than', 'what', 'when', 'which', 'where',
    'were', 'would', 'could', 'should', 'about', 'more', 'some', 'also',
    'into', 'over', 'most', 'such', 'only', 'very', 'just', 'because',
    'each', 'like', 'other', 'many', 'then', 'these', 'those', 'does',
    'here', 'there', 'through', 'between', 'after', 'before', 'during',
    'being', 'both', 'same', 'while', 'make', 'made', 'well', 'back',
    'even', 'much', 'still', 'find', 'help', 'need', 'take', 'want',
    'come', 'know', 'look', 'give', 'work', 'call', 'keep', 'part',
    'learn', 'read', 'click', 'black', 'grey', 'page',
  ]);

  const freq = {};
  const words = text.toLowerCase().match(/[a-z]{4,}/g) || [];
  for (const w of words) {
    if (stopWords.has(w)) continue;
    freq[w] = (freq[w] || 0) + 1;
  }

  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([word]) => word);
}

/**
 * Split a body of text into sections using heading markers.
 * Heading markers are lines that start with "## " (as produced by the
 * ingestion pipeline which prefixes headings).
 * @param {string} text   – Full page text.
 * @param {string[]} headings – Array of heading strings from the page.
 * @returns {{ heading: string, body: string }[]}
 */
function splitBySections(text, headings) {
  if (!headings || headings.length === 0) {
    return [{ heading: '', body: text }];
  }

  const sections = [];
  const lines = text.split('\n');
  let currentHeading = '';
  let currentLines = [];

  for (const line of lines) {
    const trimmed = line.trim();
    // Check if this line matches any heading
    const matchedHeading = headings.find(
      (h) => trimmed === h || trimmed.toLowerCase() === h.toLowerCase(),
    );

    if (matchedHeading) {
      // Push the previous section
      if (currentLines.length > 0) {
        sections.push({ heading: currentHeading, body: currentLines.join('\n').trim() });
      }
      currentHeading = matchedHeading;
      currentLines = [];
    } else {
      currentLines.push(line);
    }
  }

  // Push the last section
  if (currentLines.length > 0) {
    sections.push({ heading: currentHeading, body: currentLines.join('\n').trim() });
  }

  return sections;
}

/**
 * Split a string into chunks of roughly `CHUNK_SIZE_WORDS` words with
 * `OVERLAP_WORDS` overlap. Operates on word boundaries.
 * @param {string} text
 * @returns {string[]}
 */
function splitByWordCount(text) {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length <= CHUNK_SIZE_WORDS) return [words.join(' ')];

  const chunks = [];
  let start = 0;

  while (start < words.length) {
    const end = Math.min(start + CHUNK_SIZE_WORDS, words.length);
    chunks.push(words.slice(start, end).join(' '));

    if (end >= words.length) break;
    start = end - OVERLAP_WORDS;
  }

  return chunks;
}

/* ------------------------------------------------------------------ */
/*  Public API                                                        */
/* ------------------------------------------------------------------ */

/**
 * Chunk a single page's data into retrieval-ready pieces.
 *
 * @param {Object} pageData
 * @param {string} pageData.url         – Page URL or filename.
 * @param {string} pageData.title       – Page <title>.
 * @param {string} pageData.description – Meta description.
 * @param {string} pageData.text        – Extracted plain text content.
 * @param {string[]} pageData.headings  – Extracted heading strings.
 * @param {string} [pageData.pageType]  – Optional override; auto-detected if omitted.
 * @param {string[]} [pageData.tags]    – Optional override; auto-extracted if omitted.
 * @returns {{ id: string, text: string, metadata: Object }[]}
 */
export function chunkPage(pageData) {
  const {
    url,
    title = '',
    description = '',
    text = '',
    headings = [],
  } = pageData;

  const pageType = pageData.pageType || classifyPage(url);
  const tags = pageData.tags || extractTags(text);
  const crawledAt = new Date().toISOString();

  // 1. Split into sections by headings
  const sections = splitBySections(text, headings);

  // 2. For each section, split large bodies into word-count chunks
  const rawChunks = [];
  for (const section of sections) {
    const sectionChunks = splitByWordCount(section.body);
    for (const chunk of sectionChunks) {
      if (chunk.trim().length === 0) continue;
      rawChunks.push({
        section: section.heading,
        text: chunk.trim(),
      });
    }
  }

  // 3. If the page produced no chunks, create a single chunk from title + description
  if (rawChunks.length === 0 && (title || description)) {
    rawChunks.push({
      section: '',
      text: `${title}. ${description}`.trim(),
    });
  }

  const totalChunks = rawChunks.length;

  // 4. Build final chunk objects with metadata
  return rawChunks.map((raw, idx) => ({
    id: makeChunkId(url, idx),
    text: raw.text,
    metadata: {
      pageTitle: title,
      pageUrl: url,
      section: raw.section,
      chunkIndex: idx,
      totalChunks,
      pageType,
      tags: tags.join(','),
      crawledAt,
    },
  }));
}
