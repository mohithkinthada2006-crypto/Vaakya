/**
 * extension/popup.js
 * Popup controller for Vaakya.
 * Manages mode, language, voice-send preference, and tab dictation state.
 */

(function () {
  'use strict';

  const Helpers = window.VaakyaHelpers || {};
  const i18n = Helpers.i18n || {};
  const normalizeLang = Helpers.normalizeLang || ((l) => l || 'te-IN');

  // DOM Elements
  const lblTitle = document.getElementById('lbl-title');
  const lblTagline = document.getElementById('lbl-tagline');
  const lblTabDictation = document.getElementById('lbl-tab-dictation');
  const dictationStatusBadge = document.getElementById('dictation-status-badge');
  const toggleDictation = document.getElementById('toggle-dictation');
  const statusLine = document.getElementById('status-line');
  const lblLangSelect = document.getElementById('lbl-lang-select');
  const langSelect = document.getElementById('lang-select');
  const formalLangGroup = document.getElementById('formal-lang-group');
  const formalOutSelect = document.getElementById('formal-out-select');
  const chkSendCommand = document.getElementById('chk-send-command');
  const lblSendCommand = document.getElementById('lbl-send-command');
  const lblShortcut = document.getElementById('lbl-shortcut');
  const btnModeDictation = document.getElementById('btn-mode-dictation');
  const btnModeFormal = document.getElementById('btn-mode-formal');

  let activeTabId = null;
  let currentLang = 'te-IN';
  let currentMode = 'dictation';
  let formalOutputLang = 'en';

  function applyLanguage(lang) {
    currentLang = normalizeLang(lang, 'te-IN');
    const t = (i18n && i18n[currentLang]) ? i18n[currentLang] : (i18n ? i18n['te-IN'] : {});

    lblTitle.textContent = t.extName || 'వాక్య (Vaakya)';
    lblTagline.textContent = t.tagline || 'వాయిస్ టైపింగ్ & ఫార్మల్ సందేశాలు';
    lblTabDictation.textContent = t.dictationOn ? 'ఈ ట్యాబ్‌లో డిక్టేషన్' : 'Dictation for this tab';
    lblLangSelect.textContent = t.langLabel ? `${t.langLabel} (Spoken Language)` : 'మాట్లాడే భాష (Spoken Language)';
    lblSendCommand.textContent = t.saySendLabel || "'పంపు' అని చెప్పి మెసేజ్ పంపండి (Voice Send)";
    lblShortcut.textContent = t.shortcutHint || 'షార్ట్‌కట్: Alt+Shift+V';
  }

  function setStatusMessage(msg, type = 'info') {
    statusLine.textContent = msg;
    statusLine.className = 'status-message ' + type;
  }

  function updateToggleUI(enabled, listening) {
    toggleDictation.checked = Boolean(enabled);
    const t = (i18n && i18n[currentLang]) ? i18n[currentLang] : (i18n ? i18n['te-IN'] : {});

    if (enabled) {
      dictationStatusBadge.textContent = 'ON';
      dictationStatusBadge.className = 'status-badge on';
      if (listening) {
        setStatusMessage(t.listening || `🔴 రికార్డింగ్ అవుతోంది... (${currentLang})`, 'success');
      } else {
        setStatusMessage(t.idle || 'సిద్ధంగా ఉంది — మాట్లాడటానికి పేజీలో మైక్ క్లిక్ చేయండి (Click mic to record)', 'info');
      }
    } else {
      dictationStatusBadge.textContent = 'OFF';
      dictationStatusBadge.className = 'status-badge off';
      setStatusMessage(t.dictationOff || 'డిక్టేషన్ ఆఫ్‌లో ఉంది (Widget OFF)', 'info');
    }
  }

  function updateModeUI(mode) {
    currentMode = mode;
    if (mode === 'formal') {
      btnModeFormal.classList.add('active');
      btnModeDictation.classList.remove('active');
      formalLangGroup.style.display = 'block';
    } else {
      btnModeDictation.classList.add('active');
      btnModeFormal.classList.remove('active');
      formalLangGroup.style.display = 'none';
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
    // 1. Load preferences from chrome.storage (Default Telugu, Voice-send OFF)
    chrome.storage.local.get(['lang', 'sendCommand', 'mode', 'formalOutputLang'], function (result) {
      if (result && result.lang) {
        currentLang = normalizeLang(result.lang, 'te-IN');
      } else {
        currentLang = 'te-IN';
      }
      langSelect.value = currentLang;

      if (result && typeof result.sendCommand === 'boolean') {
        chkSendCommand.checked = result.sendCommand;
      } else {
        chkSendCommand.checked = false; // Voice-send OFF by default
        chrome.storage.local.set({ sendCommand: false });
      }

      if (result && (result.mode === 'dictation' || result.mode === 'formal')) {
        currentMode = result.mode;
      } else {
        currentMode = 'dictation';
      }
      updateModeUI(currentMode);

      if (result && result.formalOutputLang) {
        formalOutputLang = result.formalOutputLang;
        formalOutSelect.value = formalOutputLang;
      }

      applyLanguage(currentLang);
    });

    // 2. Query active tab
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      if (!tabs || tabs.length === 0) {
        setStatusMessage('No active tab found', 'error');
        return;
      }

      const activeTab = tabs[0];
      activeTabId = activeTab.id;

      if (isRestrictedUrl(activeTab.url)) {
        toggleDictation.disabled = true;
        dictationStatusBadge.textContent = 'N/A';
        dictationStatusBadge.className = 'status-badge off';
        setStatusMessage(getI18nText('restrictedPage') || 'Chrome restricts extensions on this page.', 'error');
        return;
      }

      // Query content script state
      chrome.tabs.sendMessage(activeTabId, { type: 'GET_STATE' }, function (response) {
        if (chrome.runtime.lastError) {
          // Content script not yet injected
          chrome.scripting.executeScript(
            {
              target: { tabId: activeTabId },
              files: ['content-helpers.js', 'content.js']
            },
            function () {
              if (chrome.runtime.lastError) {
                setStatusMessage('Could not inject into this tab', 'error');
              } else {
                updateToggleUI(false, false);
              }
            }
          );
        } else if (response) {
          updateToggleUI(response.enabled, response.listening);
          if (response.lang) {
            currentLang = normalizeLang(response.lang, 'te-IN');
            langSelect.value = currentLang;
            applyLanguage(currentLang);
          }
          if (response.mode) {
            updateModeUI(response.mode);
          }
        }
      });
    });

    // 3. Listen for toggle changes
    toggleDictation.addEventListener('change', function () {
      const willEnable = toggleDictation.checked;
      if (!activeTabId) return;

      chrome.tabs.sendMessage(activeTabId, { type: 'SET_ENABLED', value: willEnable }, function (response) {
        if (chrome.runtime.lastError) {
          setStatusMessage('Could not communicate with tab', 'error');
        } else if (response) {
          updateToggleUI(response.enabled, response.listening);
        }
      });
    });

    // 4. Mode toggles
    btnModeDictation.addEventListener('click', () => {
      updateModeUI('dictation');
      chrome.storage.local.set({ mode: 'dictation' });
      if (activeTabId) {
        chrome.tabs.sendMessage(activeTabId, { type: 'SET_MODE', mode: 'dictation' }, () => {
          if (chrome.runtime.lastError) void chrome.runtime.lastError;
        });
      }
    });

    btnModeFormal.addEventListener('click', () => {
      updateModeUI('formal');
      chrome.storage.local.set({ mode: 'formal' });
      if (activeTabId) {
        chrome.tabs.sendMessage(activeTabId, { type: 'SET_MODE', mode: 'formal' }, () => {
          if (chrome.runtime.lastError) void chrome.runtime.lastError;
        });
      }
    });

    // 5. Language selector changes
    langSelect.addEventListener('change', function () {
      const selected = normalizeLang(langSelect.value, 'te-IN');
      currentLang = selected;
      applyLanguage(currentLang);

      chrome.storage.local.set({ lang: currentLang }, function () {
        if (activeTabId) {
          chrome.tabs.sendMessage(activeTabId, { type: 'SET_LANG', lang: currentLang }, () => {
            if (chrome.runtime.lastError) void chrome.runtime.lastError;
          });
        }
      });
    });

    // 6. Formal Output Language changes
    formalOutSelect.addEventListener('change', function () {
      formalOutputLang = formalOutSelect.value;
      chrome.storage.local.set({ formalOutputLang });
    });

    // 7. Voice Send command checkbox
    chkSendCommand.addEventListener('change', function () {
      const enabledVal = chkSendCommand.checked;
      chrome.storage.local.set({ sendCommand: enabledVal }, function () {
        if (activeTabId) {
          chrome.tabs.sendMessage(activeTabId, { type: 'SET_SEND_COMMAND', sendCommand: enabledVal }, () => {
            if (chrome.runtime.lastError) void chrome.runtime.lastError;
          });
        }
      });
    });
  }

  document.addEventListener('DOMContentLoaded', initPopup);
})();
