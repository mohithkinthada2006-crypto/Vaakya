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
    normalizeLang,
    isSendCommand,
    splitTrailingSend,
    extractFinalTranscripts,
    isEditable,
    getEditableRoot,
    createRestartRateLimiter,
    insertText
  } = Helpers;

  // Tab-level in-memory state
  let enabled = false;
  let listening = false;
  let lastTarget = null;
  let currentLang = 'en-IN';
  let sendCommandEnabled = true;
  let bubbleTimeout = null;
  let silenceTimer = null;

  const restartLimiter = createRestartRateLimiter ? createRestartRateLimiter(5, 10000) : null;

  // Feature detection
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const isSupported = Boolean(SpeechRecognition);
  let recognition = null;

  // Helper for localized strings
  function getI18nText(key) {
    const dict = (i18n && i18n[currentLang]) ? i18n[currentLang] : (i18n ? i18n['en-IN'] : {});
    return dict[key] || key;
  }

  // --- Load Initial Storage Settings BEFORE Speech Recognition Starts ---
  try {
    if (chrome && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get(['lang', 'sendCommand'], function (result) {
        if (result && result.lang) {
          currentLang = normalizeLang ? normalizeLang(result.lang) : result.lang;
        } else {
          currentLang = 'en-IN';
        }
        if (result && typeof result.sendCommand === 'boolean') {
          sendCommandEnabled = result.sendCommand;
        } else {
          sendCommandEnabled = true;
        }
        updateUI();
      });

      chrome.storage.onChanged.addListener(function (changes, area) {
        if (area === 'local') {
          let langChanged = false;
          if (changes.lang && changes.lang.newValue) {
            const newLang = normalizeLang ? normalizeLang(changes.lang.newValue) : changes.lang.newValue;
            if (newLang !== currentLang) {
              currentLang = newLang;
              langChanged = true;
            }
          }
          if (changes.sendCommand && typeof changes.sendCommand.newValue === 'boolean') {
            sendCommandEnabled = changes.sendCommand.newValue;
          }

          if (langChanged) {
            restartRecognitionWithNewLang();
          } else {
            updateUI();
          }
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
          max-width: 300px;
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
        .vaakya-bubble.heard {
          background: #1e3a8a;
          color: #dbeafe;
          border: 1px solid #3b82f6;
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

      // SVG microphone icon inside button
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

  function showBubble(text, isError = false, isInterim = false, durationMs = 3500, isHeard = false) {
    if (!statusBubble || !statusText) return;

    if (bubbleTimeout) {
      clearTimeout(bubbleTimeout);
      bubbleTimeout = null;
    }

    statusText.textContent = text;
    let className = 'vaakya-bubble visible';
    if (isError) className += ' error';
    else if (isHeard) className += ' heard';
    else if (isInterim) className += ' interim';

    statusBubble.className = className;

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

  function getLangDisplayLabel() {
    if (currentLang === 'te-IN') return 'Telugu (te-IN)';
    if (currentLang === 'hi-IN') return 'Hindi (hi-IN)';
    return 'English (en-IN)';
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

    const sendStatus = sendCommandEnabled ? 'Voice send: on' : 'Voice send: off';

    if (listening) {
      if (micBtn) micBtn.className = 'vaakya-mic-btn listening';
      const label = `Listening... ${getLangDisplayLabel()} • ${sendStatus}`;
      showBubble(label, false, false, 3000);
    } else {
      if (micBtn) micBtn.className = 'vaakya-mic-btn';
      const label = `Ready • ${getLangDisplayLabel()} • ${sendStatus}`;
      showBubble(label, false, false, 3000);
    }
  }

  function resetSilenceTimer() {
    if (silenceTimer) {
      clearTimeout(silenceTimer);
      silenceTimer = null;
    }

    if (enabled && listening) {
      silenceTimer = setTimeout(function () {
        if (enabled && listening) {
          showBubble(getI18nText('noSpeechWarning'), false, false, 8000);
        }
      }, 8000);
    }
  }

  function stopSilenceTimer() {
    if (silenceTimer) {
      clearTimeout(silenceTimer);
      silenceTimer = null;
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
        resetSilenceTimer();
      };

      recognition.onresult = function (event) {
        resetSilenceTimer();

        // 1. Process all final transcripts immediately (no buffering or dropping)
        const finals = extractFinalTranscripts
          ? extractFinalTranscripts(event.results, event.resultIndex)
          : [];

        if (finals.length > 0) {
          finals.forEach(function (transcript) {
            handleFinalTranscript(transcript);
          });
        } else {
          // 2. Show live interim transcript ONLY in the floating bubble, never type interim into input
          let interim = '';
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (!event.results[i].isFinal) {
              interim += event.results[i][0].transcript;
            }
          }
          if (interim && interim.trim()) {
            showBubble(interim.trim(), false, true, 0);
          }
        }
      };

      recognition.onerror = function (event) {
        stopSilenceTimer();

        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          enabled = false;
          listening = false;
          showBubble(getI18nText('micBlocked'), true, false, 8000);
          updateUI();
          return;
        }

        if (event.error === 'audio-capture') {
          enabled = false;
          listening = false;
          showBubble(getI18nText('noMic'), true, false, 6000);
          updateUI();
          return;
        }

        if (event.error === 'no-speech') {
          // Non-fatal: silently continue or let restart handle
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
        stopSilenceTimer();
        if (micBtn) micBtn.classList.remove('listening');

        // Restart recognition after a debounce if still enabled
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
      // Set recognition.lang explicitly immediately before EVERY start() call
      rec.lang = currentLang;
      rec.start();
    } catch (e) {
      try {
        rec.abort();
        recognition = null;
        setTimeout(() => {
          if (enabled) {
            const fresh = initRecognition();
            if (fresh) {
              fresh.lang = currentLang;
              fresh.start();
            }
          }
        }, 150);
      } catch (inner) {}
    }
  }

  function stopRecognition() {
    stopSilenceTimer();
    if (recognition) {
      try {
        recognition.stop();
      } catch (e) {}
    }
    listening = false;
    if (micBtn) micBtn.classList.remove('listening');
  }

  function restartRecognitionWithNewLang() {
    // Changing recognition.lang on a running instance does not reliably take effect in Chrome.
    // We abort the current instance, drop reference, and create a fresh instance with new lang.
    stopSilenceTimer();
    if (recognition) {
      try {
        recognition.abort();
      } catch (e) {}
      recognition = null;
    }
    listening = false;

    updateUI();

    if (enabled) {
      setTimeout(function () {
        if (enabled && !listening) {
          startRecognition();
        }
      }, 300);
    }
  }

  /**
   * Unified final transcript pipeline used by BOTH real recognition AND test hook.
   * Order:
   * (1) show "Heard" bubble
   * (2) if sendCommand enabled, run splitTrailingSend
   * (3) type body if non-empty
   * (4) if send is true, wait 250ms and call triggerSend(target)
   * @param {string} text - raw recognized transcript
   */
  function handleFinalTranscript(text) {
    if (!text || typeof text !== 'string') return;
    const trimmed = text.trim();
    if (!trimmed) return;

    // 1. Show "Heard" bubble for 3 seconds
    showBubble(`Heard (${currentLang}): "${trimmed}"`, false, false, 3000, true);

    // 2. Trailing send command detection
    let bodyText = trimmed;
    let shouldSend = false;

    if (sendCommandEnabled && splitTrailingSend) {
      const splitResult = splitTrailingSend(trimmed);
      bodyText = splitResult.body;
      shouldSend = splitResult.send;
    }

    // 3. Insert body text if non-empty
    if (bodyText && bodyText.length > 0) {
      if (!lastTarget || !document.contains(lastTarget)) {
        const active = document.activeElement;
        if (active && isEditable && isEditable(active)) {
          lastTarget = active;
        }
      }

      if (lastTarget && document.contains(lastTarget)) {
        const inserted = insertText ? insertText(lastTarget, bodyText) : false;
        if (!inserted) {
          showBubble(getI18nText('couldNotType'), true, false, 5000);
        }
      } else {
        showBubble(`${getI18nText('clickFirst')} ("${bodyText}")`, false, false, 8000);
      }
    }

    // 4. Trigger send if command was detected
    if (shouldSend) {
      setTimeout(function () {
        triggerSend(lastTarget);
      }, 250);
    }
  }

  /**
   * Robust triggerSend implementation with ordered selector search and retries
   * @param {HTMLElement} target
   */
  function triggerSend(target) {
    const doc = (target && target.ownerDocument) ? target.ownerDocument : document;

    // Check if target has text (if target is known and accessible)
    if (target) {
      const currentText = target.value !== undefined ? target.value : (target.textContent || '');
      if (!currentText.trim()) {
        showBubble(getI18nText('nothingToSend'), false, false, 3000);
        return;
      }
    }

    // Build ordered container scope list:
    // 1. target.closest("footer")
    // 2. target form or ancestors up to 6 levels
    // 3. whole document
    const scopes = [];
    if (target) {
      const footer = target.closest('footer');
      if (footer) scopes.push(footer);

      let ancestor = target.parentElement;
      let depth = 0;
      while (ancestor && depth < 6) {
        if (ancestor.tagName === 'FORM' || ancestor.tagName === 'FOOTER') {
          if (!scopes.includes(ancestor)) scopes.push(ancestor);
        }
        ancestor = ancestor.parentElement;
        depth++;
      }
    }
    scopes.push(doc);

    // Selector priorities:
    // 1) button[aria-label="Send"], [role="button"][aria-label="Send"]
    // 2) [data-testid="compose-btn-send"], [data-testid="send"]
    // 3) span[data-icon="send"], span[data-icon="wds-ic-send-filled"], [data-icon*="send"]
    // 4) button whose aria-label contains "send", "పంపండి", or "भेजें"
    // 5) button with type="submit" in target's form
    function findSendButton() {
      for (const scope of scopes) {
        // Priority 1
        const btn1 = scope.querySelector('button[aria-label="Send" i], [role="button"][aria-label="Send" i]');
        if (btn1) return btn1;

        // Priority 2
        const btn2 = scope.querySelector('[data-testid="compose-btn-send"], [data-testid="send"]');
        if (btn2) return btn2;

        // Priority 3: icon inside button
        const icon = scope.querySelector('span[data-icon="send"], span[data-icon="wds-ic-send-filled"], [data-icon*="send"]');
        if (icon) {
          const btnParent = icon.closest('button, [role="button"]');
          return btnParent || icon;
        }

        // Priority 4: localized / partial aria-label
        const allButtons = scope.querySelectorAll('button, [role="button"]');
        for (let i = 0; i < allButtons.length; i++) {
          const b = allButtons[i];
          const aria = (b.getAttribute('aria-label') || '').toLowerCase();
          if (aria.includes('send') || aria.includes('పంపండి') || aria.includes('भेजें') || aria.includes('भेजो')) {
            return b;
          }
        }

        // Priority 5: submit button in form
        if (target) {
          const form = target.closest('form');
          if (form) {
            const submitBtn = form.querySelector('button[type="submit"], input[type="submit"]');
            if (submitBtn) return submitBtn;
          }
        }
      }
      return null;
    }

    // Click helper dispatching full pointer + mouse event chain
    function clickElement(el) {
      try {
        el.click();

        const opts = { bubbles: true, cancelable: true, view: window };
        if (typeof PointerEvent !== 'undefined') {
          el.dispatchEvent(new PointerEvent('pointerdown', opts));
        }
        el.dispatchEvent(new MouseEvent('mousedown', opts));
        if (typeof PointerEvent !== 'undefined') {
          el.dispatchEvent(new PointerEvent('pointerup', opts));
        }
        el.dispatchEvent(new MouseEvent('mouseup', opts));
        el.dispatchEvent(new MouseEvent('click', opts));
        return true;
      } catch (e) {
        return false;
      }
    }

    // Fallback: Dispatch Enter key events on the target
    function dispatchEnter() {
      if (!target) return false;
      try {
        const keyOpts = {
          key: 'Enter',
          code: 'Enter',
          keyCode: 13,
          which: 13,
          bubbles: true,
          cancelable: true,
          view: window
        };
        target.dispatchEvent(new KeyboardEvent('keydown', keyOpts));
        target.dispatchEvent(new KeyboardEvent('keypress', keyOpts));
        target.dispatchEvent(new KeyboardEvent('keyup', keyOpts));
        return true;
      } catch (e) {
        return false;
      }
    }

    // Retry loop: up to 6 times, 150ms apart
    let attempts = 0;
    const maxAttempts = 6;

    function attemptSend() {
      attempts++;
      const btn = findSendButton();

      if (btn && !btn.disabled) {
        clickElement(btn);
        showBubble(getI18nText('sent'), false, false, 2500);
        return;
      }

      if (attempts < maxAttempts) {
        setTimeout(attemptSend, 150);
      } else {
        // Fall back to Enter key event
        const enterSent = dispatchEnter();
        if (enterSent) {
          showBubble(getI18nText('sent'), false, false, 2500);
        } else {
          showBubble(getI18nText('noSendButton'), true, false, 5000);
        }
      }
    }

    attemptSend();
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

          if (message.type === 'SET_LANG') {
            const newLang = normalizeLang ? normalizeLang(message.lang) : message.lang;
            if (newLang !== currentLang) {
              currentLang = newLang;
              restartRecognitionWithNewLang();
            }
            sendResponse({ lang: currentLang });
            return false;
          }

          if (message.type === 'SET_SEND_COMMAND') {
            sendCommandEnabled = Boolean(message.sendCommand);
            updateUI();
            sendResponse({ sendCommand: sendCommandEnabled });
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
          // Runs through the exact same handleFinalTranscript pipeline as real speech
          handleFinalTranscript(text);
        }
      } catch (err) {
        console.warn('[Vaakya] test insert hook error:', err);
      }
    });
  }

  console.log('[Vaakya] Content script initialized.');
})();
