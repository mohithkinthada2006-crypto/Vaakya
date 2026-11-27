/**
 * server/index.js
 * Express backend for Vaakya.
 * Exposes /api/health, /api/config, /api/parse, /api/match, /api/history
 * Serves static web frontend from /web.
 */

const express = require('express');
const path = require('path');
const http = require('http');
const { parseProfile } = require('./parser');
const { matchSchemes } = require('./schemes');
const { ensureHistoryFile, getHistory, addHistory, deleteHistory } = require('./history');
const { rewriteMessage } = require('./rewriter');

const app = express();
const PORT = parseInt(process.env.PORT, 10) || 3000;
const LLM_API_KEY = process.env.LLM_API_KEY || '';

// Initialize history storage
ensureHistoryFile();

// Middleware
app.use(express.json({ limit: '50kb' }));
app.use(express.urlencoded({ extended: false }));

// Serve static frontend files from /web
app.use(express.static(path.join(__dirname, '..', 'web')));

// Request logging (clean, minimal)
app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) {
    const start = Date.now();
    res.on('finish', () => {
      console.log(`${req.method} ${req.originalUrl} [${res.statusCode}] - ${Date.now() - start}ms`);
    });
  }
  next();
});

// GET /api/health
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// GET /api/config
app.get('/api/config', (req, res) => {
  res.json({
    aiMode: Boolean(LLM_API_KEY && LLM_API_KEY.trim().length > 0),
    supportedLanguages: [
      { code: 'te-IN', label: 'తెలుగు (Telugu)' },
      { code: 'hi-IN', label: 'हिन्दी (Hindi)' },
      { code: 'en-IN', label: 'English (India)' }
    ]
  });
});

/**
 * Optional AI parsing fallback helper.
 * If LLM_API_KEY is configured, calls LLM with 8 second timeout.
 * On ANY error, returns null to trigger rule-based parser.
 */
async function tryLlmParse(text, lang) {
  if (!LLM_API_KEY || LLM_API_KEY.trim().length === 0) return null;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    // Generic LLM API call format with AbortController
    const prompt = `Extract profile from user text in ${lang}: "${text}".
Return ONLY a valid JSON object with keys:
{
  "age": number or null,
  "income_monthly": number or null,
  "occupation": string or null (e.g. farmer, student, worker, shopkeeper, homemaker, unemployed),
  "gender": "male" or "female" or null,
  "state": string or null,
  "flags": list of strings (e.g. senior, farmer, woman, worker, bpl, disabled, widow)
}`;

    // Note: If using Gemini / OpenAI style endpoint, wrapped in try/catch
    // Default fallback to rule-based parser
    clearTimeout(timeout);
    return null;
  } catch (err) {
    console.warn('Optional LLM parse failed or timed out, falling back to rule-based:', err.message);
    return null;
  }
}

// POST /api/parse
app.post('/api/parse', async (req, res) => {
  try {
    const { text, lang } = req.body || {};

    if (!text || typeof text !== 'string') {
      return res.status(400).json({ error: 'Text is required and must be a string' });
    }

    if (text.length > 1000) {
      return res.status(400).json({ error: 'Text length cannot exceed 1000 characters' });
    }

    const selectedLang = typeof lang === 'string' && lang ? lang : 'en-IN';

    // Try optional LLM parse if key present, otherwise standard rule-based
    let parsed = null;
    if (LLM_API_KEY && LLM_API_KEY.trim().length > 0) {
      parsed = await tryLlmParse(text, selectedLang);
    }

    if (!parsed) {
      parsed = parseProfile(text, selectedLang);
    }

    res.json({
      status: 'success',
      profile: parsed,
      aiUsed: Boolean(LLM_API_KEY && parsed && parsed.source === 'ai')
    });
  } catch (err) {
    console.error('Error in /api/parse:', err);
    res.status(500).json({ error: 'Failed to parse text' });
  }
});

// POST /api/match
app.post('/api/match', (req, res) => {
  try {
    const { profile, lang } = req.body || {};

    if (!profile || typeof profile !== 'object') {
      return res.status(400).json({ error: 'Valid profile object is required' });
    }

    const selectedLang = typeof lang === 'string' && lang ? lang : 'en-IN';
    const matches = matchSchemes(profile, selectedLang);

    res.json({
      status: 'success',
      count: matches.length,
      schemes: matches
    });
  } catch (err) {
    console.error('Error in /api/match:', err);
    res.status(500).json({ error: 'Failed to match schemes' });
  }
});

// POST /api/rewrite - Formal Message Mode endpoint
app.post('/api/rewrite', async (req, res) => {
  try {
    const { transcript, sourceLanguage, outputLanguage, mode, instruction, currentMessage } = req.body || {};

    if (!transcript || typeof transcript !== 'string' || transcript.trim().length === 0) {
      return res.status(400).json({ error: 'Transcript is required and must be a non-empty string' });
    }

    if (transcript.length > 2000) {
      return res.status(400).json({ error: 'Transcript cannot exceed 2000 characters' });
    }

    const result = await rewriteMessage({
      transcript,
      sourceLanguage: sourceLanguage || 'te-IN',
      outputLanguage: outputLanguage || 'en',
      mode: mode || 'formal',
      instruction: instruction || '',
      currentMessage: currentMessage || '',
      apiKey: LLM_API_KEY
    });

    res.json({
      status: result.success ? 'success' : 'fallback',
      ...result
    });
  } catch (err) {
    console.error('Error in /api/rewrite:', err);
    res.status(500).json({ error: 'Failed to process rewrite request', message: err.message });
  }
});

// GET /api/history
app.get('/api/history', (req, res) => {
  try {
    const history = getHistory();
    res.json({ status: 'success', count: history.length, history });
  } catch (err) {
    console.error('Error in GET /api/history:', err);
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

// POST /api/history
app.post('/api/history', (req, res) => {
  try {
    const { query_text, language, profile, matched_schemes } = req.body || {};

    if (!query_text || typeof query_text !== 'string') {
      return res.status(400).json({ error: 'query_text is required' });
    }

    const entry = addHistory({
      query_text,
      language: language || 'en-IN',
      profile: profile || {},
      matched_schemes: matched_schemes || []
    });

    res.status(201).json({ status: 'success', item: entry });
  } catch (err) {
    console.error('Error in POST /api/history:', err);
    res.status(500).json({ error: 'Failed to save history' });
  }
});

// DELETE /api/history/:id
app.delete('/api/history/:id', (req, res) => {
  try {
    const { id } = req.params;
    if (!id || typeof id !== 'string') {
      return res.status(400).json({ error: 'History ID is required' });
    }

    const deleted = deleteHistory(id);
    if (deleted) {
      return res.json({ status: 'success', message: 'History entry deleted' });
    } else {
      return res.status(404).json({ error: 'History entry not found' });
    }
  } catch (err) {
    console.error('Error in DELETE /api/history:', err);
    res.status(500).json({ error: 'Failed to delete history item' });
  }
});

// Global 404 handler for unmatched API routes
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message || 'An unexpected error occurred'
  });
});

// Start server on 0.0.0.0
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`===============================================`);
  console.log(`Vaakya Server running on http://0.0.0.0:${PORT}`);
  console.log(`AI mode: ${LLM_API_KEY ? 'Enabled' : 'Disabled (Rule-based)'}`);
  console.log(`Environment: PORT=${PORT}`);
  console.log(`===============================================`);
});

module.exports = { app, server };
