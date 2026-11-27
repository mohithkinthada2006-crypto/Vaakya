/**
 * extension/content-helpers.js
 * Pure helper functions for Vaakya Dictation.
 * Unicode-safe for Telugu, Hindi, and English.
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
      listening: 'Listening... English (en-IN)',
      idle: 'Click a text box & speak',
      micBlocked: 'Microphone blocked. Click the lock icon in the address bar and allow Microphone for this site, then turn dictation on again.',
      noMic: 'No microphone found on your device.',
      networkErr: 'Speech service needs an internet connection.',
      unsupported: 'Voice typing needs Google Chrome or Edge.',
      clickFirst: 'Click a text box first, then speak.',
      rateLimitStopped: 'Dictation stopped. Tap the mic to start again.',
      couldNotType: "Couldn't type here. Text copied: press Ctrl+V",
      sent: 'Sent',
      nothingToSend: 'Nothing to send',
      noSendButton: "Couldn't find the Send button. Press Enter yourself.",
      saySendLabel: "Say 'send' to send the message",
      restrictedPage: 'Chrome does not allow extensions on this page.',
      langLabel: 'Language',
      shortcutHint: 'Shortcut: Alt+Shift+V',
      noSpeechWarning: 'No speech recognized in English. Speak clearly and close to the mic, check the microphone, or pick another language.',
      langName: 'English (en-IN)'
    },
    'te-IN': {
      extName: 'వాక్య డిక్టేషన్',
      tagline: 'ఏ టెక్స్ట్ బాక్స్‌లోనైనా వాయిస్ టైపింగ్',
      dictationOn: 'డిక్టేషన్ ఆన్‌లో ఉంది',
      dictationOff: 'డిక్టేషన్ ఆఫ్‌లో ఉంది',
      listening: 'వింటున్నాను... తెలుగు (te-IN)',
      idle: 'టెక్స్ట్ బాక్స్ క్లిక్ చేసి మాట్లాడండి',
      micBlocked: 'మైక్రోఫోన్ నిరోధించబడింది. అడ్రస్ బార్‌లోని లాక్ చిహ్నాన్ని క్లిక్ చేసి మైక్ అనుమతించండి.',
      noMic: 'మీ పరికరంలో మైక్రోఫోన్ కనుగొనబడలేదు.',
      networkErr: 'వాయిస్ సేవకు ఇంటర్నెట్ కనెక్షన్ అవసరం.',
      unsupported: 'వాయిస్ టైపింగ్ కోసం Google Chrome లేదా Edge అవసరం.',
      clickFirst: 'ముందుగా టెక్స్ట్ బాక్స్‌ను క్లిక్ చేసి మాట్లాడండి.',
      rateLimitStopped: 'డిక్టేషన్ ఆగింది. మళ్లీ ప్రారంభించడానికి మైక్ నొక్కండి.',
      couldNotType: 'ఇక్కడ టైప్ చేయడం సాధ్యం కాలేదు. కాపీ చేయబడింది: Ctrl+V నొక్కండి.',
      sent: 'పంపబడింది',
      nothingToSend: 'పంపడానికి ఏమీ లేదు',
      noSendButton: 'Send బటన్ కనుగొనబడలేదు. మీరే Enter నొక్కండి.',
      saySendLabel: "'పంపు' అని చెప్పి మెసేజ్ పంపండి",
      restrictedPage: 'ఈ పేజీలో బ్రౌజర్ ఎక్స్‌టెన్షన్‌లను అనుమతించదు.',
      langLabel: 'భాష',
      shortcutHint: 'షార్ట్‌కట్: Alt+Shift+V',
      noSpeechWarning: 'తెలుగులో మాటలు గుర్తించబడలేదు. మైక్రోఫోన్ దగ్గరగా స్పష్టంగా మాట్లాడండి లేదా వేరే భాషను ఎంచుకోండి.',
      langName: 'తెలుగు (te-IN)'
    },
    'hi-IN': {
      extName: 'वाक्य डिक्टेशन',
      tagline: 'किसी भी टेक्स्ट बॉक्स में बोलकर टाइप करें',
      dictationOn: 'डिक्टेशन ऑन है',
      dictationOff: 'डिक्टेशन ऑफ है',
      listening: 'सुन रहा हूँ... हिन्दी (hi-IN)',
      idle: 'टेक्स्ट बॉक्स पर क्लिक करें और बोलें',
      micBlocked: 'माइक्रोफ़ोन ब्लॉक है। एड्रेस बार में लॉक आइकन पर क्लिक करके अनुमति दें।',
      noMic: 'डिवाइस पर कोई माइक्रोफ़ोन नहीं मिला।',
      networkErr: 'वॉयस सेवा के लिए इंटरनेट आवश्यक है।',
      unsupported: 'वॉयस टाइपिंग के लिए Google Chrome या Edge की आवश्यकता है।',
      clickFirst: 'पहले किसी टेक्स्ट बॉक्स पर क्लिक करें, फिर बोलें।',
      rateLimitStopped: 'डिक्टेशन रुक गया। फिर से शुरू करने के लिए माइक दबाएं।',
      couldNotType: 'यहाँ टाइप नहीं हो सका। टेक्स्ट कॉपी हो गया: Ctrl+V दबाएं।',
      sent: 'भेज दिया',
      nothingToSend: 'भेजने के लिए कुछ नहीं है',
      noSendButton: 'Send बटन नहीं मिला। कृपया खुद Enter दबाएं।',
      saySendLabel: "'भेजो' बोलकर संदेश भेजें",
      restrictedPage: 'क्रोम इस पेज पर एक्सटेंशन की अनुमति नहीं देता।',
      langLabel: 'भाषा',
      shortcutHint: 'शॉर्टकट: Alt+Shift+V',
      noSpeechWarning: 'हिन्दी में कोई आवाज़ नहीं पहचानी गई। साफ़ और माइक के पास बोलें, या दूसरी भाषा चुनें।',
      langName: 'हिन्दी (hi-IN)'
    }
  };

  /**
   * Normalize any input language string to exactly 'te-IN' | 'hi-IN' | 'en-IN'
   * @param {string} v
   * @returns {'te-IN' | 'hi-IN' | 'en-IN'}
   */
  function normalizeLang(v) {
    if (!v || typeof v !== 'string') return 'en-IN';
    const s = v.trim().toLowerCase();

    if (s === 'te' || s === 'te-in' || s === 'telugu' || s.startsWith('te')) {
      return 'te-IN';
    }
    if (s === 'hi' || s === 'hi-in' || s === 'hindi' || s.startsWith('hi')) {
      return 'hi-IN';
    }
    if (s === 'en' || s === 'en-in' || s === 'english' || s.startsWith('en')) {
      return 'en-IN';
    }
    return 'en-IN';
  }

  /**
   * Unicode-safe command normalization:
   * 1. Normalize NFC
   * 2. Lowercase
   * 3. Trim
   * 4. Remove punctuation while keeping letters (\p{L}), numbers (\p{N}), combining marks (\p{M} for vowel signs/viramas), and whitespace (\s).
   * 5. Collapse whitespace to a single space.
   * @param {string} text
   * @returns {string}
   */
  function normalizeCommand(text) {
    if (!text || typeof text !== 'string') return '';
    return text
      .normalize('NFC')
      .toLowerCase()
      .trim()
      // \p{L} = letters, \p{N} = numbers, \p{M} = marks (matras / viramas in Indic scripts), \s = whitespace
      .replace(/[^\p{L}\p{N}\p{M}\s]/gu, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Pre-defined list of send command phrases across English, Hindi, and Telugu
  const SEND_COMMAND_PHRASES = [
    'send',
    'send it',
    'send it now',
    'send this',
    'send message',
    'send the message',
    'bhejo',
    'bhej do',
    'bhejiye',
    'bhejiye na',
    'भेजो',
    'भेज दो',
    'भेजिए',
    'भेज दीजिए',
    'सेंड',
    'सेंड इट',
    'pampu',
    'pampandi',
    'pampinchu',
    'పంపు',
    'పంపండి',
    'పంపించు',
    'పంపించండి',
    'సెండ్',
    'సెండ్ ఇట్'
  ];

  // Set of normalized send command phrases for fast lookup
  const NORMALIZED_SEND_PHRASES_SET = new Set(
    SEND_COMMAND_PHRASES.map((phrase) => normalizeCommand(phrase))
  );

  // Sorted by word count descending so longer phrases match before substrings (e.g. "send it now" before "send")
  const NORMALIZED_SEND_PHRASES_SORTED = Array.from(NORMALIZED_SEND_PHRASES_SET).sort((a, b) => {
    const wordsA = a.split(' ').length;
    const wordsB = b.split(' ').length;
    if (wordsB !== wordsA) return wordsB - wordsA;
    return b.length - a.length;
  });

  /**
   * Check if text exactly equals any send command
   * @param {string} text
   * @param {boolean} [enabled=true]
   * @returns {boolean}
   */
  function isSendCommand(text, enabled = true) {
    if (!enabled) return false;
    const clean = normalizeCommand(text);
    return NORMALIZED_SEND_PHRASES_SET.has(clean);
  }

  /**
   * Checks if text ends with a send command phrase preceded by whitespace,
   * or equals the send command phrase.
   * Strips the trailing command from the original text while preserving original casing/script.
   * @param {string} text - original text
   * @returns {{ body: string, send: boolean }}
   */
  function splitTrailingSend(text) {
    if (!text || typeof text !== 'string') {
      return { body: '', send: false };
    }

    const trimmed = text.trim();
    if (!trimmed) {
      return { body: '', send: false };
    }

    const norm = normalizeCommand(trimmed);

    // Case 1: The entire text equals a send command
    if (NORMALIZED_SEND_PHRASES_SET.has(norm)) {
      return { body: '', send: true };
    }

    // Case 2: The text ends with a send command preceded by whitespace
    for (const phrase of NORMALIZED_SEND_PHRASES_SORTED) {
      const suffix = ' ' + phrase;
      if (norm.endsWith(suffix)) {
        // Count words in phrase
        const phraseWordCount = phrase.split(' ').length;
        const originalWords = trimmed.split(/\s+/);

        if (originalWords.length > phraseWordCount) {
          const bodyWords = originalWords.slice(0, originalWords.length - phraseWordCount);
          return {
            body: bodyWords.join(' ').trim(),
            send: true
          };
        }
      }
    }

    return { body: trimmed, send: false };
  }

  /**
   * Extract final non-empty transcripts from SpeechRecognitionEvent results.
   * Crucial: Chrome often reports confidence 0 for Telugu and Hindi final results.
   * We do not drop results based on confidence!
   * @param {SpeechRecognitionResultList} results
   * @param {number} [resultIndex=0]
   * @returns {string[]}
   */
  function extractFinalTranscripts(results, resultIndex = 0) {
    if (!results || typeof results.length !== 'number') return [];
    const finals = [];

    const start = Math.max(0, Number(resultIndex) || 0);
    for (let i = start; i < results.length; i++) {
      const res = results[i];
      if (res && res.isFinal) {
        const item = res[0];
        if (item && typeof item.transcript === 'string') {
          const trimmed = item.transcript.trim();
          if (trimmed.length > 0) {
            finals.push(trimmed);
          }
        }
      }
    }

    return finals;
  }

  /**
   * Adds leading space to newText if existingText is non-empty and does not end in whitespace.
   * Does NOT alter or filter the Unicode characters of newText.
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
      if (
        type === 'password' ||
        type === 'checkbox' ||
        type === 'radio' ||
        type === 'submit' ||
        type === 'button' ||
        type === 'file' ||
        type === 'hidden' ||
        type === 'image' ||
        type === 'range' ||
        type === 'color' ||
        type === 'reset'
      ) {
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
    const doc = typeof document !== 'undefined' ? document : null;
    while (curr && curr !== doc && curr.nodeType === 1) {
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
   * Insert text into target element with framework-friendly event dispatching.
   * Completely preserves Unicode (Telugu, Hindi, emoji).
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
        const hasProto = tagName === 'TEXTAREA'
          ? (typeof HTMLTextAreaElement !== 'undefined' ? HTMLTextAreaElement.prototype : null)
          : (typeof HTMLInputElement !== 'undefined' ? HTMLInputElement.prototype : null);
        const descriptor = hasProto ? Object.getOwnPropertyDescriptor(hasProto, 'value') : null;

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
          if (typeof el.setSelectionRange === 'function') {
            el.setSelectionRange(newPos, newPos);
          }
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

        const sel = window.getSelection ? window.getSelection() : null;
        let range = null;

        if (sel && sel.rangeCount > 0) {
          range = sel.getRangeAt(0);
          if (!el.contains(range.commonAncestorContainer)) {
            range = null;
          }
        }

        if (!range && sel && document.createRange) {
          range = document.createRange();
          range.selectNodeContents(el);
          range.collapse(false); // caret at the end
          sel.removeAllRanges();
          sel.addRange(range);
        }

        const initialLength = (el.textContent || '').length;

        // 1. Try document.execCommand('insertText')
        if (typeof document.execCommand === 'function') {
          const execSuccess = document.execCommand('insertText', false, text);
          const textAfterExec = el.textContent || '';
          if (execSuccess && textAfterExec.length > initialLength) {
            el.dispatchEvent(new Event('input', { bubbles: true }));
            return true;
          }
        }

        // 2. Try paste event fallback with DataTransfer
        try {
          if (typeof DataTransfer !== 'undefined' && typeof ClipboardEvent !== 'undefined') {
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
          try {
            navigator.clipboard.writeText(text);
          } catch (e) {}
        }
        return false;
      }
    }

    return false;
  }

  return {
    i18n,
    normalizeLang,
    normalizeCommand,
    isSendCommand,
    splitTrailingSend,
    extractFinalTranscripts,
    addLeadingSpace,
    isEditable,
    getEditableRoot,
    createRestartRateLimiter,
    insertText
  };
});
