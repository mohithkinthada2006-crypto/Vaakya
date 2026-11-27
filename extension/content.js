/**
 * extension/content.js
 * Content script for Vaakya Dictation.
 * Injects isolated Shadow DOM floating UI and manages speech recognition into active inputs.
 */

(function () {
  'use strict';

  // Guard against multiple content script injections in the same tab
  if (window.__vaakyaContentScriptLoaded) return;
  window.__vaakyaContentScriptLoaded = true;

  const Helpers = window.VaakyaHelpers || {};
  const {
    i18n,
    isSendCommand,
    addLeadingSpace,
    isEditable,
    getEditableRoot,
    createRestartRateLimiter,
    insertText,
    triggerSend
  } = Helpers;

  // Tab-level in-memory state
  let enabled = false;
  let listening = false;
  let lastTarget = null;
  let currentLang = 'en-IN';
  let sendCommandEnabled = false;
  let bubbleTimeout = null;

  const restartLimiter = createRestartRateLimiter ? createRestartRateLimiter(5, 10000) : null;

  // Feature detection
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const isSupported = Boolean(SpeechRecognition);
  let recognition = null;

  // --- Load Initial Storage Settings ---
  try {
    if (chrome && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get(['lang', 'sendCommand'], function (result) {
        if (result && result.lang) {
          currentLang = result.lang;
        }
        if (result && typeof result.sendCommand === 'boolean') {
          sendCommandEnabled = result.sendCommand;
        }
        updateUI();
      });

      chrome.storage.onChanged.addListener(function (changes, area) {
        if (area === 'local') {
          if (changes.lang && changes.lang.newValue) {
            currentLang = changes.lang.newValue;
            if (recognition && listening) {
              try {
                recognition.stop();
              } catch (e) {}
            }
          }
          if (changes.sendCommand && typeof changes.sendCommand.newValue === 'boolean') {
            sendCommandEnabled = changes.sendCommand.newValue;
          }
          updateUI();
        }
      });
    }
  } catch (err) {
    console.warn('[Vaakya] Could not access chrome.storage:', err);
  }

  // --- Track Focused Editable Target ---
  document.addEventListener(
    'focusin',
    function (event) {
      try {
        const path = event.composedPath ? event.composedPath() : [event.target];
        const targetNode = path[0] || event.target;
        const root = getEditableRoot(targetNode);
        if (root && isEditable(root)) {
          lastTarget = root;
        }
      } catch (e) {
        console.warn('[Vaakya] focusin tracking error:', e);
      }
    },
    true // Capture phase
  );

  // --- Create Shadow DOM Floating Widget ---
  let host = null;
  let shadow = null;
  let widgetContainer = null;
  let micBtn = null;
  let statusBubble = null;
  let statusText = null;

  function createFloatingUI() {
    try {
      if (host) return;

      host = document.createElement('vaakya-dictation-host');
      host.style.all = 'initial';
      host.style.position = 'fixed';
      host.style.bottom = '24px';
      host.style.right = '24px';
      host.style.zIndex = '2147483647';
      host.style.pointerEvents = 'none';

      // Closed-mode Shadow DOM to isolate styles from the page
      shadow = host.attachShadow({ mode: 'closed' });

      const style = document.createElement('style');
      style.textContent = `
        :host {
          all: initial;
        }
        .vaakya-widget {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 8px;
          pointer-events: auto;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          user-select: none;
        }
        .vaakya-bubble {
          max-width: 280px;
          background: #111827;
          color: #f9fafb;
          font-size: 13px;
          line-height: 1.4;
          font-weight: 500;
          padding: 8px 12px;
          border-radius: 8px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
          word-break: break-word;
          opacity: 0;
          transform: translateY(6px);
          transition: opacity 0.2s ease, transform 0.2s ease;
          pointer-events: none;
        }
        .vaakya-bubble.visible {
          opacity: 1;
          transform: translateY(0);
        }
        .vaakya-bubble.interim {
          color: #93c5fd;
          font-style: italic;
        }
        .vaakya-bubble.error {
          background: #7f1d1d;
          color: #fef2f2;
          border: 1px solid #ef4444;
        }
        .vaakya-mic-btn {
          width: 56px;
          height: 56px;
          min-width: 48px;
          min-height: 48px;
          border-radius: 50%;
          border: 3px solid #ffffff;
          background-color: #0b4f8a;
          color: #ffffff;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.3);
          transition: background-color 0.2s ease, transform 0.15s ease;
          outline: none;
          touch-action: manipulation;
        }
        .vaakya-mic-btn:hover {
          transform: scale(1.06);
          background-color: #083c6c;
        }
        .vaakya-mic-btn.listening {
          background-color: #dc2626;
          border-color: #fecaca;
          animation: vaakya-pulse 1.4s infinite;
        }
        .vaakya-mic-icon {
          width: 24px;
          height: 24px;
          fill: currentColor;
        }
        @keyframes vaakya-pulse {
          0% {
            box-shadow: 0 0 0 0 rgba(220, 38, 38, 0.7);
          }
          70% {
            box-shadow: 0 0 0 16px rgba(220, 38, 38, 0);
          }
          100% {
            box-shadow: 0 0 0 0 rgba(220, 38, 38, 0);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .vaakya-mic-btn.listening {
            animation: none;
            border-color: #fca5a5;
          }
          .vaakya-bubble {
            transition: none;
          }
        }
      `;

      widgetContainer = document.createElement('div');
      widgetContainer.className = 'vaakya-widget';

      statusBubble = document.createElement('div');
      statusBubble.className = 'vaakya-bubble';
      statusText = document.createElement('span');
      statusBubble.appendChild(statusText);

      micBtn = document.createElement('button');
      micBtn.className = 'vaakya-mic-btn';
      micBtn.setAttribute('type', 'button');
      micBtn.setAttribute('aria-label', 'Toggle Vaakya Dictation');
      micBtn.title = 'Vaakya Dictation (Alt+Shift+V)';

      // Crisp SVG microphone icon inside button
      micBtn.innerHTML = `
        <svg class="vaakya-mic-icon" viewBox="0 0 24 24">
          <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/>
          <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/>
        </svg>
      `;

      // Crucial: mousedown preventDefault so active editable element does NOT blur or lose focus!
      micBtn.addEventListener('mousedown', function (e) {
        e.preventDefault();
      });

      micBtn.addEventListener('click', function (e) {
        e.preventDefault();
        toggleDictation();
      });

      widgetContainer.appendChild(statusBubble);
      widgetContainer.appendChild(micBtn);

      shadow.appendChild(style);
      shadow.appendChild(widgetContainer);

      (document.body || document.documentElement).appendChild(host);
    } catch (err) {
      console.warn('[Vaakya] Failed to create floating UI:', err);
    }
  }

  function showBubble(text, isError = false, isInterim = false, durationMs = 3500) {
    if (!statusBubble || !statusText) return;

    if (bubbleTimeout) {
      clearTimeout(bubbleTimeout);
      bubbleTimeout = null;
    }

    statusText.textContent = text;
    statusBubble.className = 'vaakya-bubble visible' + (isError ? ' error' : '') + (isInterim ? ' interim' : '');

    if (durationMs > 0) {
      bubbleTimeout = setTimeout(function () {
        if (statusBubble) {
          statusBubble.classList.remove('visible');
        }
      }, durationMs);
    }
  }

  function hideBubble() {
    if (bubbleTimeout) {
      clearTimeout(bubbleTimeout);
      bubbleTimeout = null;
    }
    if (statusBubble) {
      statusBubble.classList.remove('visible');
    }
  }

  function getI18nText(key) {
    const dict = (i18n && i18n[currentLang]) ? i18n[currentLang] : (i18n ? i18n['en-IN'] : {});
    return dict[key] || key;
  }

  function updateUI() {
    if (!host) {
      if (enabled) createFloatingUI();
      else return;
    }

    if (!enabled) {
      host.style.display = 'none';
      if (micBtn) micBtn.classList.remove('listening');
      hideBubble();
      return;
    }

    host.style.display = 'block';

    if (listening) {
      if (micBtn) micBtn.className = 'vaakya-mic-btn listening';
      showBubble(getI18nText('listening'), false, false, 2500);
    } else {
      if (micBtn) micBtn.className = 'vaakya-mic-btn';
      showBubble(getI18nText('idle'), false, false, 3000);
    }
  }

  // --- Speech Recognition Engine ---
  function initRecognition() {
    if (!isSupported) {
      createFloatingUI();
      showBubble(getI18nText('unsupported'), true, false, 6000);
      return null;
    }

    if (recognition) return recognition;

    try {
      recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = currentLang;
      recognition.maxAlternatives = 1;

      recognition.onstart = function () {
        listening = true;
        updateUI();
      };

      recognition.onresult = function (event) {
        let interim = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const res = event.results[i];
          if (res.isFinal) {
            const finalTranscript = res[0].transcript ? res[0].transcript.trim() : '';
            if (finalTranscript) {
              handleFinalResult(finalTranscript);
            }
          } else {
            interim += res[0].transcript;
          }
        }

        // Show live interim transcript ONLY in the floating bubble, never type interim into the input
        if (interim && interim.trim()) {
          showBubble(interim.trim(), false, true, 0);
        }
      };

      recognition.onerror = function (event) {
        console.warn('[Vaakya] Recognition error:', event.error);

        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          // Fatal: permission blocked
          enabled = false;
          listening = false;
          showBubble(getI18nText('micBlocked'), true, false, 8000);
          updateUI();
          return;
        }

        if (event.error === 'audio-capture') {
          // Fatal: no microphone
          enabled = false;
          listening = false;
          showBubble(getI18nText('noMic'), true, false, 6000);
          updateUI();
          return;
        }

        if (event.error === 'no-speech') {
          // Non-fatal: silently continue or restart
          return;
        }

        if (event.error === 'network') {
          showBubble(getI18nText('networkErr'), true, false, 4000);
          return;
        }

        if (event.error === 'aborted') {
          return;
        }

        showBubble(`Error: ${event.error}`, true, false, 4000);
      };

      recognition.onend = function () {
        listening = false;
        if (micBtn) micBtn.classList.remove('listening');

        // If enabled and no fatal error occurred, restart recognition after a short debounce
        if (enabled) {
          if (restartLimiter && !restartLimiter.canRestart()) {
            enabled = false;
            showBubble(getI18nText('rateLimitStopped'), true, false, 6000);
            updateUI();
            return;
          }

          setTimeout(function () {
            if (enabled && !listening) {
              startRecognition();
            }
          }, 300);
        }
      };
    } catch (e) {
      console.warn('[Vaakya] Failed to initialize SpeechRecognition:', e);
      return null;
    }

    return recognition;
  }

  function startRecognition() {
    if (!isSupported) {
      createFloatingUI();
      showBubble(getI18nText('unsupported'), true, false, 6000);
      return;
    }

    const rec = initRecognition();
    if (!rec) return;

    try {
      rec.lang = currentLang;
      rec.start();
    } catch (e) {
      // If already started or transitioning, restart safely
      try {
        rec.stop();
        setTimeout(() => {
          if (enabled) rec.start();
        }, 150);
      } catch (inner) {}
    }
  }

  function stopRecognition() {
    if (recognition) {
      try {
        recognition.stop();
      } catch (e) {}
    }
    listening = false;
    if (micBtn) micBtn.classList.remove('listening');
  }

  function handleFinalResult(transcript) {
    // 1. Check optional voice command: 'send'
    if (isSendCommand && isSendCommand(transcript, sendCommandEnabled)) {
      const sendSuccess = triggerSend ? triggerSend(lastTarget) : false;
      showBubble(getI18nText('sent'), false, false, 2500);
      return;
    }

    // 2. Insert text into target
    if (!lastTarget || !document.contains(lastTarget)) {
      // Find active element as fallback
      const active = document.activeElement;
      if (active && isEditable && isEditable(active)) {
        lastTarget = active;
      }
    }

    if (lastTarget && document.contains(lastTarget)) {
      const inserted = insertText ? insertText(lastTarget, transcript) : false;
      if (!inserted) {
        showBubble(getI18nText('couldNotType'), true, false, 5000);
      } else {
        hideBubble();
      }
    } else {
      // Target not found: show instruction and keep transcript in bubble for 8s
      showBubble(`${getI18nText('clickFirst')} ("${transcript}")`, false, false, 8000);
    }
  }

  function setEnabled(val) {
    enabled = Boolean(val);
    if (enabled) {
      createFloatingUI();
      updateUI();
      startRecognition();
    } else {
      stopRecognition();
      updateUI();
    }
  }

  function toggleDictation() {
    setEnabled(!enabled);
  }

  // --- Message Listener for Popup and Background commands ---
  try {
    if (chrome && chrome.runtime && chrome.runtime.onMessage) {
      chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
        try {
          if (!message || typeof message !== 'object') return false;

          if (message.type === 'GET_STATE') {
            sendResponse({
              enabled: enabled,
              listening: listening,
              lang: currentLang,
              supported: isSupported,
              sendCommand: sendCommandEnabled
            });
            return false;
          }

          if (message.type === 'SET_ENABLED') {
            setEnabled(Boolean(message.value));
            sendResponse({ enabled: enabled, listening: listening });
            return false;
          }

          if (message.type === 'TOGGLE') {
            toggleDictation();
            sendResponse({ enabled: enabled, listening: listening });
            return false;
          }
        } catch (msgErr) {
          console.warn('[Vaakya] onMessage handler error:', msgErr);
        }
        return false;
      });
    }
  } catch (err) {
    console.warn('[Vaakya] onMessage registration error:', err);
  }

  // --- Test Hook: Only on localhost or 127.0.0.1 ---
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    document.addEventListener('vaakya-test-insert', function (e) {
      try {
        const text = e.detail && e.detail.text ? e.detail.text : '';
        if (text) {
          handleFinalResult(text);
        }
      } catch (err) {
        console.warn('[Vaakya] test insert hook error:', err);
      }
    });
  }

  console.log('[Vaakya] Content script initialized.');
})();
