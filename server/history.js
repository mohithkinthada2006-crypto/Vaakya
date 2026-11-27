/**
 * server/history.js
 * Manages conversation and session history in data/history.json.
 * Auto-creates file and safely resets on corruption.
 */

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');

function ensureHistoryFile() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(HISTORY_FILE)) {
      fs.writeFileSync(HISTORY_FILE, JSON.stringify([], null, 2), 'utf8');
    } else {
      // Check if valid JSON
      const content = fs.readFileSync(HISTORY_FILE, 'utf8');
      JSON.parse(content);
    }
  } catch (err) {
    console.warn('history.json was missing or corrupted. Resetting safely to empty array.', err.message);
    try {
      fs.writeFileSync(HISTORY_FILE, JSON.stringify([], null, 2), 'utf8');
    } catch (writeErr) {
      console.error('Failed to reset history file:', writeErr.message);
    }
  }
}

function readHistory() {
  ensureHistoryFile();
  try {
    const raw = fs.readFileSync(HISTORY_FILE, 'utf8');
    const data = JSON.parse(raw);
    if (Array.isArray(data)) {
      return data;
    }
    return [];
  } catch (err) {
    console.error('Error reading history, resetting:', err.message);
    ensureHistoryFile();
    return [];
  }
}

function saveHistory(data) {
  try {
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('Failed to write history:', err.message);
    return false;
  }
}

function getHistory() {
  const items = readHistory();
  // Return sorted newest first
  return items.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

function addHistory(entry) {
  if (!entry || typeof entry !== 'object') {
    throw new Error('Invalid history entry');
  }

  const items = readHistory();
  const id = 'hist_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
  const newEntry = {
    id,
    created_at: new Date().toISOString(),
    query_text: String(entry.query_text || '').slice(0, 1000),
    language: String(entry.language || 'en-IN'),
    profile: entry.profile || {},
    matched_schemes: Array.isArray(entry.matched_schemes) ? entry.matched_schemes.slice(0, 5) : []
  };

  // Keep up to 100 recent sessions
  items.unshift(newEntry);
  if (items.length > 100) items.pop();

  saveHistory(items);
  return newEntry;
}

function deleteHistory(id) {
  if (!id) return false;
  const items = readHistory();
  const initialLength = items.length;
  const filtered = items.filter(item => item.id !== id);
  if (filtered.length !== initialLength) {
    saveHistory(filtered);
    return true;
  }
  return false;
}

module.exports = {
  ensureHistoryFile,
  getHistory,
  addHistory,
  deleteHistory
};
