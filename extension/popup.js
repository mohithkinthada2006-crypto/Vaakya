/**
 * extension/popup.js
 * Popup controller for Vaakya Dictation.
 * Interacts with active tab content script and chrome.storage.
 */

(function () {
  'use strict';

  const Helpers = window.VaakyaHelpers || {};
  const i18n = Helpers.i18n || {};
  const normalizeLang = Helpers.normalizeLang || ((l) => l || 'en-IN');

  // DOM Elements
  const lblTitle = document.getElementById('lbl-title');
  const lblTagline = document.getElementById('lbl-tagline');
  const lblTabDictation = document.getElementById('lbl-tab-dictation');
  const dictationStatusBadge = document.getElementById('dictation-status-badge');
  const toggleDictation = document.getElementById('toggle-dictation');
  const statusLine = document.getElementById('status-line');
  const lblLangSelect = document.getElementById('lbl-lang-select');
  const langSelect = document.getElementById('lang-select');
  const chkSendCommand = document.getElementById('chk-send-command');
  const lblSendCommand = document.getElementById('lbl-send-command');
  const lblShortcut = document.getElementById('lbl-shortcut');
  const lblTestLink = document.getElementById('lbl-test-link');

  let activeTabId = null;
  let currentLang = 'en-IN';

  function applyLanguage(lang) {
    currentLang = normalizeLang(lang);
    const t = (i18n && i18n[currentLang]) ? i18n[currentLang] : (i18n ? i18n['en-IN'] : {});

    lblTitle.textContent = t.extName || 'Vaakya Dictation';
    lblTagline.textContent = t.tagline || 'Voice typing for any text box';
    lblTabDictation.textContent = t.extName || 'Dictation for this tab';
    lblLangSelect.textContent = t.langLabel || 'Language';
    lblSendCommand.textContent = t.saySendLabel || "Say 'send' to send the message";
    lblShortcut.textContent = t.shortcutHint || 'Shortcut: Alt+Shift+V';
  }

  function setStatusMessage(msg, type = 'info') {
    statusLine.textContent = msg;
    statusLine.className = 'status-message ' + type;
  }

  function updateToggleUI(enabled, listening) {
    toggleDictation.checked = Boolean(enabled);
    const t = (i18n && i18n[currentLang]) ? i18n[currentLang] : (i18n ? i18n['en-IN'] : {});

    if (enabled) {
      dictationStatusBadge.textContent = 'ON';
      dictationStatusBadge.className = 'status-badge on';
      if (listening) {
        setStatusMessage(t.listening || `Listening... (${currentLang})`, 'success');
      } else {
        setStatusMessage(t.idle || 'Ready to speak', 'info');
      }
    } else {
      dictationStatusBadge.textContent = 'OFF';
      dictationStatusBadge.className = 'status-badge off';
      setStatusMessage(t.dictationOff || 'Dictation is OFF', 'info');
    }
  }

  function isRestrictedUrl(url) {
    if (!url) return false;
    return (
      url.startsWith('chrome://') ||
      url.startsWith('edge://') ||
      url.startsWith('chrome-extension://') ||
      url.startsWith('https://chrome.google.com/webstore') ||
      url.startsWith('https://chromewebstore.google.com') ||
      url.endsWith('.pdf')
    );
  }

  function initPopup() {
    // 1. Load saved preferences from chrome.storage (sendCommand defaults to true)
    chrome.storage.local.get(['lang', 'sendCommand'], function (result) {
      if (result && result.lang) {
        currentLang = normalizeLang(result.lang);
      } else {
        currentLang = 'en-IN';
      }
      langSelect.value = currentLang;

      if (result && typeof result.sendCommand === 'boolean') {
        chkSendCommand.checked = result.sendCommand;
      } else {
        chkSendCommand.checked = true;
        chrome.storage.local.set({ sendCommand: true });
      }
      applyLanguage(currentLang);
    });

    // 2. Query active tab
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      if (!tabs || tabs.length === 0) {
        setStatusMessage('No active tab detected.', 'warning');
        toggleDictation.disabled = true;
        return;
      }

      const activeTab = tabs[0];
      activeTabId = activeTab.id;

      if (isRestrictedUrl(activeTab.url)) {
        toggleDictation.disabled = true;
        const t = (i18n && i18n[currentLang]) ? i18n[currentLang] : (i18n ? i18n['en-IN'] : {});
        setStatusMessage(t.restrictedPage || 'Chrome does not allow extensions on this page.', 'warning');
        return;
      }

      // Check tab state by sending message to content script
      queryTabState(activeTabId, true);
    });
  }

  function queryTabState(tabId, canInject = true) {
    chrome.tabs.sendMessage(tabId, { type: 'GET_STATE' }, function (response) {
      if (chrome.runtime.lastError) {
        if (canInject && chrome.scripting) {
          setStatusMessage('Connecting to page...', 'info');
          chrome.scripting.executeScript(
            {
              target: { tabId: tabId },
              files: ['content-helpers.js', 'content.js']
            },
            function () {
              if (chrome.runtime.lastError) {
                setStatusMessage('Cannot inject dictation on this page.', 'warning');
                toggleDictation.disabled = true;
              } else {
                setTimeout(() => queryTabState(tabId, false), 150);
              }
            }
          );
        } else {
          setStatusMessage('Refresh page or navigate to an http/https site.', 'warning');
        }
        return;
      }

      if (response) {
        toggleDictation.disabled = false;
        if (response.lang) {
          currentLang = normalizeLang(response.lang);
          langSelect.value = currentLang;
          applyLanguage(currentLang);
        }
        if (typeof response.sendCommand === 'boolean') {
          chkSendCommand.checked = response.sendCommand;
        }
        updateToggleUI(response.enabled, response.listening);
      }
    });
  }

  // Event Listeners
  toggleDictation.addEventListener('change', function () {
    const shouldEnable = toggleDictation.checked;
    if (!activeTabId) return;

    chrome.tabs.sendMessage(activeTabId, { type: 'SET_ENABLED', value: shouldEnable }, function (response) {
      if (chrome.runtime.lastError) {
        setStatusMessage('Could not toggle dictation. Please refresh page.', 'error');
        toggleDictation.checked = !shouldEnable;
        return;
      }
      if (response) {
        updateToggleUI(response.enabled, response.listening);
      }
    });
  });

  langSelect.addEventListener('change', function () {
    const selected = normalizeLang(langSelect.value);
    currentLang = selected;
    applyLanguage(selected);
    chrome.storage.local.set({ lang: selected });

    // Notify content script immediately to restart recognizer with new language
    if (activeTabId) {
      chrome.tabs.sendMessage(activeTabId, { type: 'SET_LANG', lang: selected }, function () {
        void chrome.runtime.lastError;
      });
    }
  });

  chkSendCommand.addEventListener('change', function () {
    const val = chkSendCommand.checked;
    chrome.storage.local.set({ sendCommand: val });

    if (activeTabId) {
      chrome.tabs.sendMessage(activeTabId, { type: 'SET_SEND_COMMAND', sendCommand: val }, function () {
        void chrome.runtime.lastError;
      });
    }
  });

  document.addEventListener('DOMContentLoaded', initPopup);
})();
