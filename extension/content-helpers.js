/**
 * extension/content-helpers.js
 * Pure helper functions for Vaakya Dictation.
 * Safe to import in browser content scripts, extension popup, and Node.js test runners.
 */

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.VaakyaHelpers = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // Localization dictionary for extension bubble and popup UI
  const i18n = {
    'en-IN': {
      extName: 'Vaakya Dictation',
      tagline: 'Voice typing for any text box',
      dictationOn: 'Dictation is ON',
      dictationOff: 'Dictation is OFF',
      listening: 'Listening... (English)',
      idle: 'Click a text box & speak',
      micBlocked: 'Microphone blocked. Click the lock icon in the address bar and allow Microphone for this site, then turn dictation on again.',
      noMic: 'No microphone found on your device.',
      networkErr: 'Speech service needs an internet connection.',
      unsupported: 'Voice typing needs Google Chrome or Edge.',
      clickFirst: 'Click a text box first, then speak.',
      rateLimitStopped: 'Dictation stopped. Tap the mic to start again.',
      couldNotType: "Couldn't type here. Text copied: press Ctrl+V",
      sent: 'Sent',
      saySendLabel: "Say 'send' to send the message",
      restrictedPage: 'Chrome does not allow extensions on this page.',
      langLabel: 'Language',
      shortcutHint: 'Shortcut: Alt+Shift+V'
    },
    'te-IN': {
      extName: 'వాక్య డిక్టేషన్',
      tagline: 'ఏ టెక్స్ట్ బాక్స్‌లోనైనా వాయిస్ టైపింగ్',
      dictationOn: 'డిక్టేషన్ ఆన్‌లో ఉంది',
      dictationOff: 'డిక్టేషన్ ఆఫ్‌లో ఉంది',
      listening: 'వింటున్నాను... (తెలుగు)',
      idle: 'టెక్స్ట్ బాక్స్ క్లిక్ చేసి మాట్లాడండి',
      micBlocked: 'మైక్రోఫోన్ నిరోధించబడింది. అడ్రస్ బార్‌లోని లాక్ చిహ్నాన్ని క్లిక్ చేసి మైక్ అనుమతించండి.',
      noMic: 'మీ పరికరంలో మైక్రోఫోన్ కనుగొనబడలేదు.',
      networkErr: 'వాయిస్ సేవకు ఇంటర్నెట్ కనెక్షన్ అవసరం.',
      unsupported: 'వాయిస్ టైపింగ్ కోసం Google Chrome లేదా Edge అవసరం.',
      clickFirst: 'ముందుగా టెక్స్ట్ బాక్స్‌ను క్లిక్ చేసి మాట్లాడండి.',
      rateLimitStopped: 'డిక్టేషన్ ఆగింది. మళ్లీ ప్రారంభించడానికి మైక్ నొక్కండి.',
      couldNotType: 'ఇక్కడ టైప్ చేయడం సాధ్యం కాలేదు. కాపీ చేయబడింది: Ctrl+V నొక్కండి.',
      sent: 'పంపబడింది',
      saySendLabel: "'పంపు' అని చెప్పి మెసేజ్ పంపండి",
      restrictedPage: 'ఈ పేజీలో బ్రౌజర్ ఎక్స్‌టెన్షన్‌లను అనుమతించదు.',
      langLabel: 'భాష',
      shortcutHint: 'షార్ట్‌కట్: Alt+Shift+V'
    },
    'hi-IN': {
      extName: 'वाक्य डिक्टेशन',
      tagline: 'किसी भी टेक्स्ट बॉक्स में बोलकर टाइप करें',
      dictationOn: 'डिक्टेशन ऑन है',
      dictationOff: 'डिक्टेशन ऑफ है',
      listening: 'सुन रहा हूँ... (हिन्दी)',
      idle: 'टेक्स्ट बॉक्स पर क्लिक करें और बोलें',
      micBlocked: 'माइक्रोफ़ोन ब्लॉक है। एड्रेस बार में लॉक आइकन पर क्लिक करके अनुमति दें।',
      noMic: 'डिवाइस पर कोई माइक्रोफ़ोन नहीं मिला।',
      networkErr: 'वॉयस सेवा के लिए इंटरनेट आवश्यक है।',
      unsupported: 'वॉयस टाइपिंग के लिए Google Chrome या Edge की आवश्यकता है।',
      clickFirst: 'पहले किसी टेक्स्ट बॉक्स पर क्लिक करें, फिर बोलें।',
      rateLimitStopped: 'डिक्टेशन रुक गया। फिर से शुरू करने के लिए माइक दबाएं।',
      couldNotType: 'यहाँ टाइप नहीं हो सका। टेक्स्ट कॉपी हो गया: Ctrl+V दबाएं।',
      sent: 'भेज दिया',
      saySendLabel: "'भेजो' बोलकर संदेश भेजें",
      restrictedPage: 'क्रोम इस पेज पर एक्सटेंशन की अनुमति नहीं देता।',
      langLabel: 'भाषा',
      shortcutHint: 'शॉर्टकट: Alt+Shift+V'
    }
  };

  /**
   * Normalize voice command text by lowercasing, trimming, and stripping punctuation
   * @param {string} text
   * @returns {string}
   */
  function normalizeCommand(text) {
    if (!text || typeof text !== 'string') return '';
    return text
      .trim()
      .toLowerCase()
      // Remove ASCII and Unicode punctuation including Indic danda
      .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?!"'।॥]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Pre-defined set of send commands across English, Hindi, and Telugu
  const SEND_COMMANDS = new Set([
    'send',
    'send it',
    'bhejo',
    'bhej do',
    'pampu',
    'pampinchu',
    'भेजो',
    'भेज दो',
    'పంపు'
  ]);

  /**
   * Check if recognized speech is a Send trigger command
   * @param {string} text
   * @param {boolean} enabled - Whether voice-triggered send is turned on
   * @returns {boolean}
   */
  function isSendCommand(text, enabled) {
    if (!enabled) return false;
    const clean = normalizeCommand(text);
    return SEND_COMMANDS.has(clean);
  }

  /**
   * Adds leading space to newText if existingText is non-empty and does not end in whitespace
   * @param {string} existingText
   * @param {string} newText
   * @returns {string}
   */
  function addLeadingSpace(existingText, newText) {
    const trimmed = (newText || '').trim();
    if (!trimmed) return '';
    if (existingText && existingText.length > 0 && !/\s$/.test(existingText)) {
      return ' ' + trimmed;
    }
    return trimmed;
  }

  /**
   * Check if a given DOM element or object represents an editable input
   * @param {object} el
   * @returns {boolean}
   */
  function isEditable(el) {
    if (!el || typeof el !== 'object') return false;

    // Check if disabled or readonly
    if (el.disabled || el.readOnly) return false;

    const tagName = (el.tagName || '').toUpperCase();

    // 1. Textarea is editable
    if (tagName === 'TEXTAREA') return true;

    // 2. Input element checks
    if (tagName === 'INPUT') {
      const type = (el.type || 'text').toLowerCase();
      // Explicitly reject passwords and non-textual input types
      if (type === 'password' || type === 'checkbox' || type === 'radio' ||
          type === 'submit' || type === 'button' || type === 'file' ||
          type === 'hidden' || type === 'image' || type === 'range' ||
          type === 'color' || type === 'reset') {
        return false;
      }
      return true; // text, search, email, url, tel, number, or unspecified
    }

    // 3. Contenteditable or ARIA textbox
    if (el.isContentEditable === true) return true;
    if (typeof el.getAttribute === 'function') {
      const ce = (el.getAttribute('contenteditable') || '').toLowerCase();
      if (ce === 'true' || ce === '' || ce === 'plaintext-only') return true;
      const role = (el.getAttribute('role') || '').toLowerCase();
      if (role === 'textbox' || role === 'searchbox') return true;
    }

    return false;
  }

  /**
   * Find the editable target root walking up DOM parents
   * @param {Node} node
   * @returns {HTMLElement|null}
   */
  function getEditableRoot(node) {
    let curr = node;
    while (curr && curr !== document && curr.nodeType === 1) {
      if (isEditable(curr)) return curr;
      curr = curr.parentElement || (curr.parentNode && curr.parentNode.host ? curr.parentNode.host : null);
    }
    return null;
  }

  /**
   * Creates a restart rate-limiter to prevent infinite speech recognition loops
   * @param {number} maxRestarts - maximum restarts allowed within windowMs (default 5)
   * @param {number} windowMs - time window in ms (default 10000)
   */
  function createRestartRateLimiter(maxRestarts = 5, windowMs = 10000) {
    const timestamps = [];

    return {
      canRestart(now = Date.now()) {
        // Purge timestamps older than window
        while (timestamps.length > 0 && timestamps[0] <= now - windowMs) {
          timestamps.shift();
        }

        if (timestamps.length >= maxRestarts) {
          return false;
        }

        timestamps.push(now);
        return true;
      },
      reset() {
        timestamps.length = 0;
      },
      getCount(now = Date.now()) {
        while (timestamps.length > 0 && timestamps[0] <= now - windowMs) {
          timestamps.shift();
        }
        return timestamps.length;
      }
    };
  }

  /**
   * Insert text into target element with framework-friendly event dispatching
   * @param {HTMLElement} el
   * @param {string} text
   * @returns {boolean} true if successful, false if fallback/clipboard was used
   */
  function insertText(el, text) {
    if (!el || !text) return false;

    const tagName = (el.tagName || '').toUpperCase();

    // Strategy A: Standard <input> and <textarea>
    if (tagName === 'INPUT' || tagName === 'TEXTAREA') {
      try {
        const proto = tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');

        const currentVal = el.value || '';
        const start = typeof el.selectionStart === 'number' ? el.selectionStart : currentVal.length;
        const end = typeof el.selectionEnd === 'number' ? el.selectionEnd : currentVal.length;

        // Apply leading space rule if needed
        const formattedText = addLeadingSpace(currentVal.slice(0, start), text);

        const updatedVal = currentVal.slice(0, start) + formattedText + currentVal.slice(end);

        if (descriptor && descriptor.set) {
          descriptor.set.call(el, updatedVal);
        } else {
          el.value = updatedVal;
        }

        const newPos = start + formattedText.length;
        try {
          el.setSelectionRange(newPos, newPos);
        } catch (e) {}

        // Dispatch synthetic input and change events for reactive frameworks (React, Vue, Angular)
        el.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
        el.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));
        return true;
      } catch (err) {
        console.warn('[Vaakya] Standard input insertion failed:', err);
      }
    }

    // Strategy B: contenteditable (WhatsApp Web, Gmail, rich text editors)
    if (el.isContentEditable || (el.getAttribute && el.getAttribute('contenteditable') === 'true')) {
      try {
        el.focus();

        const sel = window.getSelection();
        let range = null;

        if (sel && sel.rangeCount > 0) {
          range = sel.getRangeAt(0);
          // Verify range is actually inside el
          if (!el.contains(range.commonAncestorContainer)) {
            range = null;
          }
        }

        if (!range && sel) {
          range = document.createRange();
          range.selectNodeContents(el);
          range.collapse(false); // caret at the end
          sel.removeAllRanges();
          sel.addRange(range);
        }

        const initialLength = (el.textContent || '').length;

        // 1. Try document.execCommand('insertText')
        const execSuccess = document.execCommand('insertText', false, text);
        const textAfterExec = el.textContent || '';

        if (execSuccess && textAfterExec.length > initialLength) {
          el.dispatchEvent(new Event('input', { bubbles: true }));
          return true;
        }

        // 2. Try paste event fallback with DataTransfer
        try {
          const dt = new DataTransfer();
          dt.setData('text/plain', text);
          const pasteEv = new ClipboardEvent('paste', {
            bubbles: true,
            cancelable: true,
            clipboardData: dt
          });
          el.dispatchEvent(pasteEv);
          if ((el.textContent || '').length > initialLength) {
            return true;
          }
        } catch (pasteErr) {}

        // 3. Fallback: Copy to clipboard so user can paste with Ctrl+V
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).catch(() => {});
        }
        return false;
      } catch (err) {
        console.warn('[Vaakya] Rich text insertion failed:', err);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          try { navigator.clipboard.writeText(text); } catch (e) {}
        }
        return false;
      }
    }

    return false;
  }

  /**
   * Best-effort trigger to send a message on WhatsApp Web or forms
   * @param {HTMLElement} target
   * @returns {boolean}
   */
  function triggerSend(target) {
    try {
      // 1. Look for WhatsApp Web send button
      const doc = (target && target.ownerDocument) ? target.ownerDocument : document;
      const sendButton =
        doc.querySelector('button span[data-icon="send"]') ||
        doc.querySelector('button[aria-label="Send"]') ||
        doc.querySelector('button[data-testid="send"]') ||
        doc.querySelector('button[data-tab="11"]');

      if (sendButton) {
        const btn = sendButton.closest('button') || sendButton;
        btn.click();
        return true;
      }

      // 2. Dispatch Enter key sequence on the target element
      if (target) {
        const keyOptions = {
          key: 'Enter',
          code: 'Enter',
          keyCode: 13,
          which: 13,
          bubbles: true,
          cancelable: true
        };
        target.dispatchEvent(new KeyboardEvent('keydown', keyOptions));
        target.dispatchEvent(new KeyboardEvent('keypress', keyOptions));
        target.dispatchEvent(new KeyboardEvent('keyup', keyOptions));
        return true;
      }
    } catch (err) {
      console.warn('[Vaakya] triggerSend error:', err);
    }
    return false;
  }

  return {
    i18n,
    normalizeCommand,
    isSendCommand,
    addLeadingSpace,
    isEditable,
    getEditableRoot,
    createRestartRateLimiter,
    insertText,
    triggerSend
  };
});
