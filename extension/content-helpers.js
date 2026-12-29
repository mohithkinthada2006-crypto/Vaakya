/**
 * extension/content-helpers.js
 * Pure helper functions for Vaakya Dictation & Formal Message Mode.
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

  // Localization dictionary for extension floating UI and popup UI
  const i18n = {
    'te-IN': {
      extName: 'వాక్య డిక్టేషన్',
      tagline: 'ఏ టెక్స్ట్ బాక్స్‌లోనైనా వాయిస్ టైపింగ్ & ఫార్మల్ మెసేజ్',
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
      sending: 'పంపుతున్నాము...',
      nothingToSend: 'పంపడానికి ఏమీ లేదు',
      noSendButton: 'Send బటన్ కనుగొనబడలేదు. మీరే Enter నొక్కండి.',
      saySendLabel: "'పంపు' అని చెప్పి మెసేజ్ పంపండి (Voice Send)",
      restrictedPage: 'ఈ పేజీలో బ్రౌజర్ ఎక్స్‌టెన్షన్‌లను అనుమతించదు.',
      langLabel: 'భాష',
      shortcutHint: 'షార్ట్‌కట్: Alt+Shift+V',
      noSpeechWarning: 'తెలుగులో మాటలు గుర్తించబడలేదు. మైక్రోఫోన్ దగ్గరగా స్పష్టంగా మాట్లాడండి లేదా వేరే భాషను ఎంచుకోండి.',
      langName: 'తెలుగు (te-IN)',
      modeDictation: 'డిక్టేషన్ మోడ్',
      modeFormal: 'ఫార్మల్ మోడ్',
      formalTargetEn: 'ఫార్మల్ ఇంగ్లీష్',
      formalTargetTe: 'ఫార్మల్ తెలుగు',
      formalTargetSame: 'యథాతథంగా',
      rewriting: 'సందేశాన్ని సరిచేస్తున్నాము...',
      copied: 'కాపీ చేయబడింది!',
      copyBtn: 'కాపీ',
      editBtn: 'ఎడిట్',
      sendBtn: 'పంపు',
      clearBtn: 'క్లియర్',
      retryBtn: 'మళ్లీ ప్రయత్నించు',
      voiceSendBadgeOn: 'వాయిస్ సెండ్: ఆన్',
      voiceSendBadgeOff: 'వాయిస్ సెండ్: ఆఫ్',
      waNoActiveChat: 'ముందుగా WhatsApp లో ఒక చాట్ తెరవండి.',
      waSendTriggered: 'Send బటన్ క్లిక్ చేయబడింది (డెలివరీ స్థితి WhatsApp పై ఆధారపడి ఉంటుంది).',
      aiUnavailableNotice: 'AI సర్వర్ అందుబాటులో లేదు. అసలు మాటలను ప్రదర్శిస్తున్నాము.',
      micStatusOn: '🔴 రికార్డింగ్ అవుతోంది... (Microphone: ON)',
      micStatusOff: '🎤 మైక్రోఫోన్: ఆఫ్‌లో ఉంది (Microphone: OFF)',
      btnStartRec: '▶️ మాట్లాడటం ప్రారంభించండి (Start Recording)',
      btnStopRec: '⏹️ రికార్డింగ్ ఆపండి (Stop Recording)',
      confirmSendTitle: '⚠️ సందేశం పంపాలా? (Confirm Send)',
      confirmSendBtn: '✅ అవును, పంపు (Confirm & Send)',
      cancelSendBtn: '❌ రద్దు చేయి (Cancel)',
      destChatLabel: 'గమ్యస్థాన చాట్ (Destination):'
    },
    'hi-IN': {
      extName: 'वाक्य डिक्टेशन',
      tagline: 'किसी भी टेक्स्ट बॉक्स में बोलकर टाइप करें और फॉर्मल संदेश बनाएं',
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
      sent: 'भेज दिया गया',
      sending: 'भेज रहे हैं...',
      nothingToSend: 'भेजने के लिए कुछ नहीं है',
      noSendButton: 'Send बटन नहीं मिला। कृपया खुद Enter दबाएं।',
      saySendLabel: "'भेजो' बोलकर संदेश भेजें (Voice Send)",
      restrictedPage: 'क्रोम इस पेज पर एक्सटेंशन की अनुमति नहीं देता।',
      langLabel: 'भाषा',
      shortcutHint: 'शॉर्टकट: Alt+Shift+V',
      noSpeechWarning: 'हिन्दी में कोई आवाज़ नहीं पहचानी गई। साफ़ और माइक के पास बोलें, या दूसरी भाषा चुनें।',
      langName: 'हिन्दी (hi-IN)',
      modeDictation: 'डिक्टेशन मोड',
      modeFormal: 'फॉर्मल संदेश मोड',
      formalTargetEn: 'फॉर्मल अंग्रेज़ी',
      formalTargetTe: 'फॉर्मल तेलुगु',
      formalTargetSame: 'बोले अनुसार',
      rewriting: 'संदेश को औपचारिक बना रहे हैं...',
      copied: 'कॉपी हो गया!',
      copyBtn: 'कॉपी',
      editBtn: 'एडिट',
      sendBtn: 'भेजें',
      clearBtn: 'हटाएं',
      retryBtn: 'पुनः प्रयास',
      voiceSendBadgeOn: 'वॉयस सेंड: ऑन',
      voiceSendBadgeOff: 'वॉयस सेंड: ऑफ',
      waNoActiveChat: 'पहले WhatsApp पर कोई चैट खोलें।',
      waSendTriggered: 'Send बटन दबाया गया (डिलीवरी स्थिति अज्ञात है)।',
      aiUnavailableNotice: 'AI सर्वर उपलब्ध नहीं है। मूल संदेश दिखाया जा रहा है।',
      micStatusOn: '🔴 रिकॉर्डिंग जारी है... (Microphone: ON)',
      micStatusOff: '🎤 माइक्रोफ़ोन: बंद है (Microphone: OFF)',
      btnStartRec: '▶️ बोलना शुरू करें (Start Recording)',
      btnStopRec: '⏹️ रिकॉर्डिंग रोकें (Stop Recording)',
      confirmSendTitle: '⚠️ क्या यह संदेश भेजें? (Confirm Send)',
      confirmSendBtn: '✅ हाँ, भेजें (Confirm & Send)',
      cancelSendBtn: '❌ रद्द करें (Cancel)',
      destChatLabel: 'प्राप्तकर्ता (Destination):'
    },
    'en-IN': {
      extName: 'Vaakya Dictation',
      tagline: 'Voice typing & formal messages for any text box',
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
      sending: 'Sending...',
      nothingToSend: 'Nothing to send',
      noSendButton: "Couldn't find the Send button. Press Enter yourself.",
      saySendLabel: "Say 'send' to send the message (Voice Send)",
      restrictedPage: 'Chrome does not allow extensions on this page.',
      langLabel: 'Language',
      shortcutHint: 'Shortcut: Alt+Shift+V',
      noSpeechWarning: 'No speech recognized in English. Speak clearly and close to the mic, check the microphone, or pick another language.',
      langName: 'English (en-IN)',
      modeDictation: 'Dictation Mode',
      modeFormal: 'Formal Message Mode',
      formalTargetEn: 'Formal English',
      formalTargetTe: 'Formal Telugu',
      formalTargetSame: 'Keep as Spoken',
      rewriting: 'Generating formal message...',
      copied: 'Copied to clipboard!',
      copyBtn: 'Copy',
      editBtn: 'Edit',
      sendBtn: 'Send',
      clearBtn: 'Clear',
      retryBtn: 'Retry',
      voiceSendBadgeOn: 'Voice send: on',
      voiceSendBadgeOff: 'Voice send: off',
      waNoActiveChat: 'Please select an active WhatsApp conversation first.',
      waSendTriggered: 'Send button clicked (actual delivery status depends on WhatsApp).',
      aiUnavailableNotice: 'AI rewriting is unavailable. Showing original transcript.',
      micStatusOn: '🔴 Recording / Listening... (Microphone: ON)',
      micStatusOff: '🎤 Microphone: OFF (Click Start to Speak)',
      btnStartRec: '▶️ Start Recording',
      btnStopRec: '⏹️ Stop Recording',
      confirmSendTitle: '⚠️ Confirm Message Send',
      confirmSendBtn: '✅ Confirm & Send',
      cancelSendBtn: '❌ Cancel',
      destChatLabel: 'Destination Chat:'
    }
  };

  /**
   * Normalize any input language string to exactly 'te-IN' | 'hi-IN' | 'en-IN'
   * Defaults to 'te-IN' (Telugu) as primary target region is AP/Telangana.
   * @param {string} v
   * @param {'te-IN' | 'hi-IN' | 'en-IN'} [defaultLang='te-IN']
   * @returns {'te-IN' | 'hi-IN' | 'en-IN'}
   */
  function normalizeLang(v, defaultLang = 'te-IN') {
    if (!v || typeof v !== 'string') return defaultLang;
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
    return defaultLang;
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

  // Ambiguous sentences that should NOT trigger automatic send
  const AMBIGUOUS_SEND_PREFIXES = [
    'i will send',
    'i shall send',
    'ill send',
    'main bhejunga',
    'main bhejungi',
    'ham bhejenge',
    'nenu pampistha',
    'nenu pampistanu',
    'memu pampistamu'
  ];

  /**
   * Check if text is ambiguous (e.g. "I will send it tomorrow", "I will send it")
   * @param {string} normText
   * @returns {boolean}
   */
  function isAmbiguousSend(normText) {
    if (!normText) return false;
    for (const prefix of AMBIGUOUS_SEND_PREFIXES) {
      if (normText === prefix || normText.startsWith(prefix + ' ')) {
        return true;
      }
    }
    return false;
  }

  /**
   * Check if text exactly equals any send command
   * @param {string} text
   * @param {boolean} [enabled=true]
   * @returns {boolean}
   */
  function isSendCommand(text, enabled = true) {
    if (!enabled) return false;
    const clean = normalizeCommand(text);
    if (!clean) return false;

    // Reject ambiguous ordinary sentences
    if (isAmbiguousSend(clean)) {
      return false;
    }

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

    // Safety: If the message starts with "I will send", it is ordinary content
    if (isAmbiguousSend(norm)) {
      return { body: trimmed, send: false };
    }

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
          const body = bodyWords.join(' ').trim();

          // Double check the body does not create an ambiguous phrase
          const normBody = normalizeCommand(body);
          if (isAmbiguousSend(normBody)) {
            return { body: trimmed, send: false };
          }

          return { body, send: true };
        }
      }
    }

    return { body: trimmed, send: false };
  }

  // Refinement patterns for Mode 2 (Formal Message Mode)
  const REFINEMENT_PATTERNS = [
    {
      type: 'short',
      regex: /^(short\s*ga\s*cheyyi|chinnaga\s*cheyyi|short\s*karo|chota\s*karo|make\s*it\s*shorter|shorter|make\s*it\s*brief|brief)$/i,
      prompt: 'Make the message more concise, crisp, and shorter.'
    },
    {
      type: 'polite',
      regex: /^(inka\s*polite\s*ga|polite\s*ga\s*cheyyi|aur\s*polite\s*karo|more\s*polite|softer|make\s*it\s*politer|soft\s*ga)$/i,
      prompt: 'Make the message softer, gentler, and more polite.'
    },
    {
      type: 'formal',
      regex: /^(formal\s*ga\s*cheyyi|formal\s*karo|more\s*formal|make\s*it\s*formal)$/i,
      prompt: 'Make the message more formal, polite, and professional.'
    },
    {
      type: 'manager',
      regex: /^(manager\s*ki\s*soft\s*ga|manager\s*ke\s*liye\s*soft|soft\s*for\s*manager)$/i,
      prompt: 'Tune the tone specifically for a workplace manager: respectful, clear, and professional.'
    },
    {
      type: 'teacher',
      regex: /^(teacher\s*ki\s*formal\s*ga|teacher\s*ke\s*liye\s*formal|formal\s*for\s*teacher|sir\s*ki\s*formal\s*ga)$/i,
      prompt: 'Tune the tone specifically for a teacher or college professor: respectful and humble.'
    },
    {
      type: 'lang_en',
      regex: /^(english\s*lo\s*cheyyi|english\s*lo|english\s*mein|in\s*english|to\s*english)$/i,
      prompt: 'Translate and format as polished formal English.',
      outputLang: 'en'
    },
    {
      type: 'lang_te',
      regex: /^(telugu\s*lo\s*cheyyi|telugu\s*lo|telugu\s*mein|in\s*telugu|to\s*telugu)$/i,
      prompt: 'Translate and format as polished formal Telugu.',
      outputLang: 'te'
    },
    {
      type: 'retry',
      regex: /^(vere\s*version|another\s*version|doosra\s*version|different\s*version|try\s*again)$/i,
      prompt: 'Provide an alternative phrasing of the message.'
    }
  ];

  /**
   * Detects if spoken phrase is a voice refinement command for Formal Message Mode
   * @param {string} text
   * @returns {{ isRefinement: boolean, type?: string, instruction?: string, outputLang?: string, raw?: string }}
   */
  function isRefinementCommand(text) {
    if (!text || typeof text !== 'string') return { isRefinement: false };
    const norm = normalizeCommand(text);
    for (const item of REFINEMENT_PATTERNS) {
      if (item.regex.test(norm)) {
        return {
          isRefinement: true,
          type: item.type,
          instruction: item.prompt,
          outputLang: item.outputLang || null,
          raw: text
        };
      }
    }
    return { isRefinement: false };
  }

  /**
   * Extracts final recognized transcripts from SpeechRecognitionEvent results.
   * Completely ignores confidence thresholds so Telugu/Hindi results (often confidence: 0) are kept.
   * @param {SpeechRecognitionResultList} results
   * @param {number} [resultIndex=0]
   * @returns {string[]}
   */
  function extractFinalTranscripts(results, resultIndex = 0) {
    const finals = [];
    if (!results) return finals;

    const start = Math.max(0, resultIndex);
    const len = results.length || 0;

    for (let i = start; i < len; i++) {
      const res = results[i];
      if (res && res.isFinal) {
        const alt = res[0];
        if (alt && typeof alt.transcript === 'string') {
          const t = alt.transcript.trim();
          if (t.length > 0) {
            finals.push(t);
          }
        }
      }
    }

    return finals;
  }

  /**
   * Prepend a space to incoming text if the target text exists and doesn't already end in whitespace.
   * @param {string} existingText
   * @param {string} incomingText
   * @returns {string}
   */
  function addLeadingSpace(existingText, incomingText) {
    const trimmedIncoming = (incomingText || '').trim();
    if (!trimmedIncoming) return '';
    if (!existingText || existingText.length === 0) return trimmedIncoming;

    const lastChar = existingText.slice(-1);
    const isWhitespace = /\s/.test(lastChar);

    return isWhitespace ? trimmedIncoming : ' ' + trimmedIncoming;
  }

  /**
   * Determine if an element is an editable text container.
   * Rejects password fields, checkboxes, radios, disabled, and readonly inputs.
   * @param {HTMLElement} el
   * @returns {boolean}
   */
  function isEditable(el) {
    if (!el || typeof el !== 'object') return false;

    // Disabled or readonly elements are not editable
    if (el.disabled || el.readOnly) return false;

    const tagName = (el.tagName || '').toUpperCase();

    if (tagName === 'TEXTAREA') return true;

    if (tagName === 'INPUT') {
      const type = (el.type || 'text').toLowerCase();
      // Explicitly reject password, buttons, file uploads, radios, checkboxes, and hidden fields
      const rejectedTypes = [
        'password',
        'checkbox',
        'radio',
        'submit',
        'reset',
        'button',
        'file',
        'hidden',
        'image',
        'color',
        'range'
      ];
      return !rejectedTypes.includes(type);
    }

    // Support contenteditable elements (e.g. WhatsApp Web, Gmail, rich text editors)
    if (el.isContentEditable) return true;
    if (typeof el.getAttribute === 'function') {
      const ce = el.getAttribute('contenteditable');
      if (ce === '' || ce === 'true' || ce === 'plaintext-only') return true;
      const role = el.getAttribute('role');
      if (role === 'textbox' || role === 'combobox') return true;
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
        const hasTextarea = typeof HTMLTextAreaElement !== 'undefined';
        const hasInput = typeof HTMLInputElement !== 'undefined';
        const proto = tagName === 'TEXTAREA'
          ? (hasTextarea ? HTMLTextAreaElement.prototype : null)
          : (hasInput ? HTMLInputElement.prototype : null);
        const descriptor = proto ? Object.getOwnPropertyDescriptor(proto, 'value') : null;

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
        } catch (e) { }

        // Dispatch synthetic input and change events for reactive frameworks (React, Vue, Angular)
        if (typeof Event !== 'undefined') {
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }
        return true;
      } catch (err) {
        console.warn('[Vaakya] Standard input insertion failed:', err);
      }
    }

    // Strategy B: Contenteditable / Rich Text (e.g. WhatsApp Web, Gmail)
    if (el.isContentEditable || (typeof el.getAttribute === 'function' && el.getAttribute('contenteditable'))) {
      try {
        if (typeof el.focus === 'function') el.focus();

        const win = typeof window !== 'undefined' ? window : null;
        const sel = win && win.getSelection ? win.getSelection() : null;
        let range = null;

        if (sel && sel.rangeCount > 0) {
          range = sel.getRangeAt(0);
          if (typeof el.contains === 'function' && !el.contains(range.commonAncestorContainer)) {
            range = null;
          }
        }

        const doc = typeof document !== 'undefined' ? document : null;
        if (!range && sel && doc && doc.createRange) {
          range = doc.createRange();
          range.selectNodeContents(el);
          range.collapse(false); // caret at the end
          sel.removeAllRanges();
          sel.addRange(range);
        }

        const initialLength = (el.textContent || '').length;

        // 1. Try document.execCommand('insertText')
        if (doc && typeof doc.execCommand === 'function') {
          const execSuccess = doc.execCommand('insertText', false, text);
          const textAfterExec = el.textContent || '';
          if (execSuccess && textAfterExec.length > initialLength) {
            if (typeof Event !== 'undefined') {
              el.dispatchEvent(new Event('input', { bubbles: true }));
            }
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
        } catch (pasteErr) { }

        // 3. Fallback: direct DOM text node append
        if (doc && typeof doc.createTextNode === 'function') {
          const textNode = doc.createTextNode(text);
          el.appendChild(textNode);
          if (typeof Event !== 'undefined') {
            el.dispatchEvent(new Event('input', { bubbles: true }));
          }
          return true;
        }
      } catch (err) {
        console.warn('[Vaakya] Rich text insertion failed:', err);
        if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
          try {
            navigator.clipboard.writeText(text);
          } catch (e) { }
        }
        return false;
      }
    }

    return false;
  }

  // --- WhatsApp Web Dedicated Integration Helpers ---
  function isWhatsAppWeb(url) {
    return typeof url === 'string' && url.includes('web.whatsapp.com');
  }

  function isWhatsAppChatActive(doc) {
    if (!doc) return false;
    const main = doc.querySelector('#main') || doc.querySelector('[data-testid="conversation-panel-wrapper"]');
    if (!main) return false;
    const header = main.querySelector('header');
    return Boolean(header);
  }

  function getWhatsAppComposer(doc) {
    if (!doc) return null;
    return (
      doc.querySelector('#main footer [contenteditable="true"]') ||
      doc.querySelector('footer [contenteditable="true"][data-tab="10"]') ||
      doc.querySelector('footer [contenteditable="true"][role="textbox"]') ||
      doc.querySelector('#main [contenteditable="true"][role="textbox"]') ||
      doc.querySelector('footer [contenteditable="true"]')
    );
  }

  function getWhatsAppChatName(doc) {
    if (!doc) return null;
    const header = doc.querySelector('#main header') || doc.querySelector('header');
    if (!header) return null;
    const titleEl =
      header.querySelector('[data-testid="conversation-info-header-chat-title"]') ||
      header.querySelector('span[dir="auto"]') ||
      header.querySelector('[title]');
    if (titleEl) {
      return titleEl.getAttribute('title') || (titleEl.textContent || '').trim() || 'WhatsApp Conversation';
    }
    return 'Active WhatsApp Conversation';
  }

  /**
   * TranscriptManager
   * Strictly manages separate interim and final transcript buffers.
   * Prevents duplicate insertions by tracking finalized result indices and timestamps.
   */
  class TranscriptManager {
    constructor() {
      this.finalBuffer = [];
      this.interimText = '';
      this.lastFinalTimestamp = 0;
      this.lastProcessedIndex = -1;
    }

    reset() {
      this.finalBuffer = [];
      this.interimText = '';
      this.lastFinalTimestamp = 0;
      this.lastProcessedIndex = -1;
    }

    onSessionStart() {
      this.lastProcessedIndex = -1;
      this.interimText = '';
    }

    processResults(results, resultIndex) {
      if (!results) return { newFinals: [], interim: '', fullFinal: '' };

      const newFinals = [];
      let currentInterim = '';

      const len = results.length || 0;

      for (let i = 0; i < len; i++) {
        const res = results[i];
        if (!res) continue;

        if (res.isFinal) {
          if (i > this.lastProcessedIndex) {
            this.lastProcessedIndex = i;
            const alt = res[0];
            if (alt && typeof alt.transcript === 'string') {
              const trimmed = alt.transcript.trim();
              if (trimmed.length > 0) {
                const lastChunk = this.finalBuffer[this.finalBuffer.length - 1];
                const now = Date.now();
                // Deduplicate if identical chunk arrives within 1200ms
                if (trimmed !== lastChunk || now - this.lastFinalTimestamp > 1200) {
                  this.finalBuffer.push(trimmed);
                  this.lastFinalTimestamp = now;
                  newFinals.push(trimmed);
                }
              }
            }
          }
        } else {
          const alt = res[0];
          if (alt && typeof alt.transcript === 'string') {
            currentInterim += (currentInterim ? ' ' : '') + alt.transcript.trim();
          }
        }
      }

      this.interimText = currentInterim;

      return {
        newFinals,
        interim: this.interimText,
        fullFinal: this.finalBuffer.join(' ')
      };
    }

    getFullText() {
      const finalStr = this.finalBuffer.join(' ');
      if (this.interimText) {
        return finalStr ? `${finalStr} ${this.interimText}` : this.interimText;
      }
      return finalStr;
    }
  }

  return {
    i18n,
    normalizeLang,
    normalizeCommand,
    isSendCommand,
    isAmbiguousSend,
    splitTrailingSend,
    isRefinementCommand,
    extractFinalTranscripts,
    addLeadingSpace,
    isEditable,
    getEditableRoot,
    createRestartRateLimiter,
    insertText,
    isWhatsAppWeb,
    isWhatsAppChatActive,
    getWhatsAppComposer,
    getWhatsAppChatName,
    TranscriptManager
  };
});
