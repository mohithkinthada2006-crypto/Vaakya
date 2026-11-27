/**
 * extension/background.js
 * Manifest V3 Service Worker for Vaakya Dictation.
 * Handles keyboard shortcuts (Alt+Shift+V) and initializes defaults.
 */

// Initialize default storage settings on install: Telugu default, sendCommand default false
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(['lang', 'sendCommand', 'mode', 'formalOutputLang'], (result) => {
    const defaults = {};
    if (!result.lang) defaults.lang = 'te-IN'; // Telugu is the default language
    if (typeof result.sendCommand !== 'boolean') defaults.sendCommand = false; // Voice-send OFF by default
    if (!result.mode) defaults.mode = 'dictation'; // Default mode is Dictation
    if (!result.formalOutputLang) defaults.formalOutputLang = 'en'; // Default formal output is English

    if (Object.keys(defaults).length > 0) {
      chrome.storage.local.set(defaults);
    }
  });
});

// Listen for keyboard command "toggle-dictation" (Alt+Shift+V)
chrome.commands.onCommand.addListener((command) => {
  if (command === 'toggle-dictation') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs || tabs.length === 0 || !tabs[0].id) return;
      const tabId = tabs[0].id;

      chrome.tabs.sendMessage(tabId, { type: 'TOGGLE' }, () => {
        if (chrome.runtime.lastError) {
          void chrome.runtime.lastError;
        }
      });
    });
  }
});
