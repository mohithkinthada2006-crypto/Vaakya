/**
 * Vaakya - Web Frontend Logic
 * Accessible, Voice-first client for Chrome, Edge, and modern browsers.
 */

(function () {
  'use strict';

  // --- UI Translations Dictionary ---
  const TRANSLATIONS = {
    'te-IN': {
      appTitle: 'వాక్య',
      appTagline: 'అందరికీ ప్రభుత్వ పథకాలు • స్వర సహాయకుడు',
      aiBasicMode: 'AI కీ లేదు: బేసిక్ మోడ్ ఉపయోగిస్తోంది',
      aiEnabledMode: 'AI మోడ్: ఆన్ చేయబడింది',
      inputHeader: 'మీ స్వరం లేదా టైపింగ్ ద్వారా చెప్పండి',
      inputDesc: 'మీ వయస్సు, వృత్తి, నెలసరి ఆదాయం, నివాసం వంటి వివరాలు చెప్పండి.',
      micIdle: 'మాట్లాడటానికి నొక్కండి',
      micListening: 'వింటున్నాను... మాట్లాడండి',
      micProcessing: 'విశ్లేషిస్తోంది...',
      micError: 'మళ్ళీ ప్రయత్నించండి',
      liveTranscriptPlaceholder: 'మీరు మాట్లాడే మాటలు ఇక్కడ కనిపిస్తాయి...',
      typeInsteadLabel: 'లేదా ఇక్కడ టైప్ చేయండి:',
      typePlaceholder: 'ఉదా: నేను రైతుని, 62 ఏళ్ళు, నెలకు 8000 సంపాదన',
      submitBtn: 'సమర్పించండి',
      sampleTitle: 'ఈ ఉదాహరణలను ప్రయత్నించండి:',
      samples: [
        'నేను రైతుని, 62 ఏళ్ళు, నెలకు 8000 సంపాదన',
        'నేను మహిళను, 25 ఏళ్ళు, గృహిణి, తెల్ల రేషన్ కార్డు ఉంది',
        'నేను వీధి వ్యాపారిని, 35 ఏళ్ళు, నెలకు 12000 ఆదాయం'
      ],
      understoodHeader: 'నేను అర్థం చేసుకున్న వివరాలు:',
      confirmPrompt: 'ఈ వివరాలు సరైనవేనా? అవును అనండి లేదా నిర్ధారించు బటన్ నొక్కండి.',
      confirmBtn: 'నిర్ధారించు & పథకాలు చూడండి',
      editBtn: 'సవరించు / మళ్ళీ చెప్పండి',
      resultsTitle: 'మీకు సరిపోయే ప్రభుత్వ పథకాలు',
      resultsSubtitle: 'మీరు ధృవీకరించిన వివరాల ఆధారంగా.',
      replayVoice: 'స్వరం మళ్ళీ వినండి',
      newSearch: 'కొత్త శోధన',
      matchingLoader: 'అర్హత ఉన్న పథకాలను వెతుకుతోంది...',
      emptyTitle: 'ప్రత్యక్ష పథకాలు లభించలేదు',
      emptyDesc: 'ఈ వివరాలకు సరిపోయే ప్రత్యక్ష పథకాలు దొరకలేదు. మరిన్ని వివరాల కోసం మీ సమీప గ్రామ సచివాలయం లేదా మీసేవను సంప్రదించండి.',
      emptyRetry: 'మరొక వివరాలతో ప్రయత్నించండి',
      historyTitle: 'శోధన చరిత్ర',
      historyBtn: 'చరిత్ర',
      noHistory: 'ఇంతవరకు ఏ శోధనలు లేవు.',
      speechUnsupported: 'స్వర ఇన్పుట్ కోసం Google Chrome లేదా Edge అవసరం. మీరు క్రింద టైప్ చేయవచ్చు.',
      micDenied: 'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. బ్రౌజర్ సైట్ సెట్టింగ్స్‌లో మైక్ అనుమతి ఇచ్చి మళ్ళీ ప్రయత్నించండి.',
      noSpeech: 'ఏమీ వినిపించలేదు, దయచేసి మళ్ళీ మాట్లాడండి.',
      audioCaptureErr: 'మీ పరికరంలో మైక్రోఫోన్ దొరకలేదు.',
      networkErr: 'వాయిస్ గుర్తింపు కోసం ఇంటర్నెట్ కనెక్షన్ అవసరం.',
      ttsNotAvailable: 'మీ పరికరంలో ఈ భాషకు వాయిస్ అందుబాటులో లేదు.',
      missingHeader: 'మరింత ఖచ్చితమైన పథకాల కోసం కొన్ని వివరాలు అవసరం:',
      ageLabel: 'వయస్సు',
      occupationLabel: 'వృత్తి',
      incomeLabel: 'నెలసరి ఆదాయం',
      genderLabel: 'లింగం',
      flagsLabel: 'వర్గాలు',
      whyMatched: 'ఎందుకు సరిపోతుంది:',
      verificationNeeded: 'పరిశీలించవలసినవి:',
      documentsNeeded: 'కావలసిన పత్రాలు:',
      whereToApply: 'ఎక్కడ దరఖాస్తు చేసుకోవాలి:',
      officialSite: 'అధికారిక వెబ్‌సైట్',
      footerDisclaimer: 'దయచేసి మీ సమీప మీసేవా / సిఎస్‌సి / ప్రభుత్వ కార్యాలయంలో అర్హతను ధృవీకరించుకోండి.'
    },
    'hi-IN': {
      appTitle: 'वाक्य',
      appTagline: 'सबके लिए सरकारी योजनाएं • आवाज़ सहायक',
      aiBasicMode: 'AI कुंजी सेट नहीं है: बेसिक मोड सक्रिय है',
      aiEnabledMode: 'AI मोड: सक्रिय है',
      inputHeader: 'अपनी भाषा में बोलें या टाइप करें',
      inputDesc: 'अपनी उम्र, काम, मासिक आय और श्रेणी का विवरण दें।',
      micIdle: 'बोलने के लिए दबाएं',
      micListening: 'सुन रहा हूँ... बोलिए',
      micProcessing: 'प्रक्रिया जारी है...',
      micError: 'पुनः प्रयास करें',
      liveTranscriptPlaceholder: 'आप जो बोलेंगे वह यहाँ दिखेगा...',
      typeInsteadLabel: 'या यहाँ टाइप करें:',
      typePlaceholder: 'उदा: मैं एक किसान हूँ, मेरी उम्र 62 साल है, महीने की आय 8000 है',
      submitBtn: 'जमा करें',
      sampleTitle: 'इन उदाहरण वाक्यों को आज़माएं:',
      samples: [
        'मैं एक किसान हूँ, मेरी उम्र 62 साल है, महीने की आय 8000 है',
        'मैं एक महिला हूँ, उम्र 25 साल, गृहिणी, बीपीएल राशन कार्ड है',
        'मैं रेहड़ी पटरी वाला मजदूर हूँ, उम्र 35 वर्ष, महीने का 12000 कमाता हूँ'
      ],
      understoodHeader: 'मैंने यह विवरण समझा:',
      confirmPrompt: 'क्या यह सही है? "हाँ" कहें या पुष्टि करें बटन दबाएं।',
      confirmBtn: 'पुष्टि करें और योजनाएं देखें',
      editBtn: 'बदलें / दोबारा बोलें',
      resultsTitle: 'आपके लिए उपयुक्त सरकारी योजनाएं',
      resultsSubtitle: 'आपके द्वारा पुष्टि किए गए विवरण के आधार पर।',
      replayVoice: 'आवाज़ दोबारा सुनें',
      newSearch: 'नई खोज',
      matchingLoader: 'उपयुक्त योजनाएं खोजी जा रही हैं...',
      emptyTitle: 'कोई योजना नहीं मिली',
      emptyDesc: 'दिए गए विवरण के अनुसार कोई प्रत्यक्ष योजना नहीं मिली। कृपया अपने नजदीकी सीएससी या सरकारी कार्यालय से संपर्क करें।',
      emptyRetry: 'अन्य विवरण के साथ प्रयास करें',
      historyTitle: 'खोज इतिहास',
      historyBtn: 'इतिहास',
      noHistory: 'अभी तक कोई पिछला इतिहास नहीं है।',
      speechUnsupported: 'वॉइस इनपुट के लिए Google Chrome या Edge की आवश्यकता है। आप नीचे टाइप कर सकते हैं।',
      micDenied: 'माइक्रोफ़ोन की अनुमति अस्वीकृत है। ब्राउज़र सेटिंग्स में अनुमति दें और पुनः प्रयास करें।',
      noSpeech: 'कुछ सुनाई नहीं दिया, कृपया फिर से बोलें।',
      audioCaptureErr: 'माइक्रोफ़ोन नहीं मिला।',
      networkErr: 'वॉइस सेवा के लिए इंटरनेट कनेक्शन आवश्यक है।',
      ttsNotAvailable: 'आपके डिवाइस पर इस भाषा के लिए आवाज़ उपलब्ध नहीं है।',
      missingHeader: 'सटीक परिणाम के लिए कुछ विवरण आवश्यक हैं:',
      ageLabel: 'आयु',
      occupationLabel: 'व्यवसाय',
      incomeLabel: 'मासिक आय',
      genderLabel: 'लिंग',
      flagsLabel: 'श्रेणियां',
      whyMatched: 'क्यों उपयुक्त है:',
      verificationNeeded: 'सत्यापन आवश्यक:',
      documentsNeeded: 'आवश्यक दस्तावेज:',
      whereToApply: 'कहाँ आवेदन करें:',
      officialSite: 'आधिकारिक वेबसाइट',
      footerDisclaimer: 'कृपया अपने नजदीकी मी सेवा / सीएससी / सरकारी कार्यालय में पात्रता की पुष्टि करें।'
    },
    'en-IN': {
      appTitle: 'Vaakya',
      appTagline: 'Everyday access for all • Voice-first Assistant',
      aiBasicMode: 'AI key not set: using basic mode',
      aiEnabledMode: 'AI mode: enabled',
      inputHeader: 'Speak or Type in Your Language',
      inputDesc: 'Describe yourself (e.g. age, work, monthly income, location).',
      micIdle: 'Tap to speak',
      micListening: 'Listening... speak now',
      micProcessing: 'Processing...',
      micError: 'Try again',
      liveTranscriptPlaceholder: 'Live transcript will appear here...',
      typeInsteadLabel: 'Type instead:',
      typePlaceholder: 'e.g. I am a farmer, 62 years old, monthly income 8000',
      submitBtn: 'Submit',
      sampleTitle: 'Try these sample phrases:',
      samples: [
        'I am a farmer, 62 years old, monthly income 8000 rupees',
        'I am a woman, 25 years old, homemaker with BPL ration card',
        'I am a street vendor, 35 years old, earning 12000 per month'
      ],
      understoodHeader: 'I understood:',
      confirmPrompt: 'Is this correct? Say "Yes" or click Confirm to view eligible schemes.',
      confirmBtn: 'Confirm & View Schemes',
      editBtn: 'Edit / Re-speak',
      resultsTitle: 'Eligible Government Schemes',
      resultsSubtitle: 'Based on your confirmed details.',
      replayVoice: 'Replay Voice',
      newSearch: 'New Search',
      matchingLoader: 'Finding matching schemes...',
      emptyTitle: 'No direct schemes found',
      emptyDesc: 'We could not match specific schemes with these criteria. Please visit your nearest CSC or Mee Seva center.',
      emptyRetry: 'Try with different details',
      historyTitle: 'Search History',
      historyBtn: 'History',
      noHistory: 'No past searches saved yet.',
      speechUnsupported: 'Voice input needs Google Chrome or Edge. You can type below instead.',
      micDenied: 'Microphone permission denied. Please allow microphone access in site settings and try again.',
      noSpeech: "I didn't hear anything, please try again.",
      audioCaptureErr: 'No microphone found on your device.',
      networkErr: 'Speech recognition service requires an internet connection.',
      ttsNotAvailable: 'Voice reply not available for this language on your device.',
      missingHeader: 'A few details are missing for best match:',
      ageLabel: 'Age',
      occupationLabel: 'Occupation',
      incomeLabel: 'Monthly Income',
      genderLabel: 'Gender',
      flagsLabel: 'Flags',
      whyMatched: 'Why it matches:',
      verificationNeeded: 'Verification needed:',
      documentsNeeded: 'Documents needed:',
      whereToApply: 'Where to apply:',
      officialSite: 'Official Website',
      footerDisclaimer: 'Please confirm eligibility at your nearest Mee Seva / CSC / government office.'
    }
  };

  // State
  let currentLang = 'en-IN';
  let speechRecognitionSupported = false;
  let recognition = null;
  let isListening = false;
  let currentProfile = null;
  let currentSchemes = [];
  let isSpeaking = false;
  let confirmationListening = false;

  // DOM Elements
  const langSelect = document.getElementById('lang-select');
  const aiModeBadge = document.getElementById('ai-mode-badge');
  const speechSupportAlert = document.getElementById('speech-support-alert');
  const speechSupportMsg = document.getElementById('speech-support-msg');
  const speechStatusBanner = document.getElementById('speech-status-banner');
  const speechStatusText = document.getElementById('speech-status-text');
  const btnStopTts = document.getElementById('btn-stop-tts');

  const sectionInput = document.getElementById('section-input');
  const btnMic = document.getElementById('btn-mic');
  const micStatusLabel = document.getElementById('mic-status-label');
  const liveTranscript = document.getElementById('live-transcript');
  const txtInput = document.getElementById('txt-input');
  const btnSubmitText = document.getElementById('btn-submit-text');
  const sampleButtonsContainer = document.getElementById('sample-buttons');

  const sectionConfirm = document.getElementById('section-confirm');
  const profileSummaryBox = document.getElementById('profile-summary-box');
  const missingFieldsBox = document.getElementById('missing-fields-box');
  const missingFieldsInputs = document.getElementById('missing-fields-inputs');
  const btnConfirmYes = document.getElementById('btn-confirm-yes');
  const btnConfirmEdit = document.getElementById('btn-confirm-edit');

  const sectionResults = document.getElementById('section-results');
  const resultsLoader = document.getElementById('results-loader');
  const schemesList = document.getElementById('schemes-list');
  const emptySchemes = document.getElementById('empty-schemes');
  const btnReplayTts = document.getElementById('btn-replay-tts');
  const btnNewSearch = document.getElementById('btn-new-search');
  const btnEmptyRetry = document.getElementById('btn-empty-retry');

  const sectionHistory = document.getElementById('section-history');
  const btnToggleHistory = document.getElementById('btn-toggle-history');
  const btnCloseHistory = document.getElementById('btn-close-history');
  const historyItemsContainer = document.getElementById('history-items-container');
  const historyEmpty = document.getElementById('history-empty');

  // Text Elements to localize
  const appTitle = document.getElementById('app-title');
  const appTagline = document.getElementById('app-tagline');
  const lblInputHeader = document.getElementById('lbl-input-header');
  const lblInputDesc = document.getElementById('lbl-input-desc');
  const lblTypeInstead = document.getElementById('lbl-type-instead');
  const lblSampleTitle = document.getElementById('lbl-sample-title');
  const lblUnderstoodHeader = document.getElementById('lbl-understood-header');
  const lblConfirmPrompt = document.getElementById('lbl-confirm-prompt');
  const lblBtnConfirm = document.getElementById('lbl-btn-confirm');
  const lblBtnEdit = document.getElementById('lbl-btn-edit');
  const lblResultsTitle = document.getElementById('lbl-results-title');
  const lblResultsSubtitle = document.getElementById('lbl-results-subtitle');
  const lblReplay = document.getElementById('lbl-replay');
  const lblNewSearch = document.getElementById('lbl-new-search');
  const lblMatching = document.getElementById('lbl-matching');
  const lblEmptyTitle = document.getElementById('lbl-empty-title');
  const lblEmptyDesc = document.getElementById('lbl-empty-desc');
  const lblHistoryTitle = document.getElementById('lbl-history-title');
  const lblHistoryBtn = document.getElementById('lbl-history-btn');
  const lblNoHistory = document.getElementById('lbl-no-history');
  const lblFooterDisclaimer = document.getElementById('lbl-footer-disclaimer');

  /**
   * Safe localStorage helper
   */
  function safeGetStorage(key, fallback) {
    try {
      const val = localStorage.getItem(key);
      return val || fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeSetStorage(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      // Storage unavailable or disabled
    }
  }

  /**
   * Update UI labels for selected language
   */
  function applyLanguage(lang) {
    currentLang = lang;
    safeSetStorage('vaakya_lang', lang);
    langSelect.value = lang;

    const t = TRANSLATIONS[lang] || TRANSLATIONS['en-IN'];

    appTitle.textContent = t.appTitle;
    appTagline.textContent = t.appTagline;
    lblInputHeader.textContent = t.inputHeader;
    lblInputDesc.textContent = t.inputDesc;
    lblTypeInstead.textContent = t.typeInsteadLabel;
    txtInput.placeholder = t.typePlaceholder;
    btnSubmitText.textContent = t.submitBtn;
    lblSampleTitle.textContent = t.sampleTitle;

    lblUnderstoodHeader.textContent = t.understoodHeader;
    lblConfirmPrompt.textContent = t.confirmPrompt;
    lblBtnConfirm.textContent = t.confirmBtn;
    lblBtnEdit.textContent = t.editBtn;

    lblResultsTitle.textContent = t.resultsTitle;
    lblResultsSubtitle.textContent = t.resultsSubtitle;
    lblReplay.textContent = t.replayVoice;
    lblNewSearch.textContent = t.newSearch;
    lblMatching.textContent = t.matchingLoader;
    lblEmptyTitle.textContent = t.emptyTitle;
    lblEmptyDesc.textContent = t.emptyDesc;
    btnEmptyRetry.textContent = t.emptyRetry;

    lblHistoryTitle.textContent = '📜 ' + t.historyTitle;
    lblHistoryBtn.textContent = t.historyBtn;
    lblNoHistory.textContent = t.noHistory;
    lblFooterDisclaimer.textContent = t.footerDisclaimer;

    if (!isListening) {
      micStatusLabel.textContent = t.micIdle;
    }

    renderSamplePhrases(t.samples);

    if (recognition) {
      recognition.lang = lang;
    }
  }

  /**
   * Render sample phrase buttons
   */
  function renderSamplePhrases(samples) {
    sampleButtonsContainer.innerHTML = '';
    samples.forEach(function (phrase) {
      const btn = document.createElement('button');
      btn.className = 'btn-sample';
      btn.type = 'button';
      btn.textContent = '🗣️ "' + phrase + '"';
      btn.addEventListener('click', function () {
        txtInput.value = phrase;
        processInputText(phrase);
      });
      sampleButtonsContainer.appendChild(btn);
    });
  }

  /**
   * Initialize Web Speech Recognition
   */
  function initSpeechRecognition() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      speechRecognitionSupported = false;
      btnMic.disabled = true;
      btnMic.classList.remove('idle');
      btnMic.classList.add('error');
      micStatusLabel.textContent = 'Mic not supported';
      speechSupportAlert.classList.remove('hidden');
      const t = TRANSLATIONS[currentLang] || TRANSLATIONS['en-IN'];
      speechSupportMsg.textContent = t.speechUnsupported;
      return;
    }

    speechRecognitionSupported = true;
    speechSupportAlert.classList.add('hidden');

    try {
      recognition = new SpeechRec();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = currentLang;

      recognition.onstart = function () {
        isListening = true;
        btnMic.className = 'mic-button listening';
        const t = TRANSLATIONS[currentLang] || TRANSLATIONS['en-IN'];
        micStatusLabel.textContent = t.micListening;
        liveTranscript.classList.remove('empty');
        liveTranscript.textContent = t.liveTranscriptPlaceholder;
      };

      recognition.onresult = function (event) {
        let interim = '';
        let final = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            final += event.results[i][0].transcript;
          } else {
            interim += event.results[i][0].transcript;
          }
        }

        const displayText = final || interim;
        if (displayText) {
          liveTranscript.textContent = displayText;
          txtInput.value = displayText;
        }

        if (final) {
          if (confirmationListening) {
            handleVoiceConfirmation(final.trim());
          } else {
            processInputText(final.trim());
          }
        }
      };

      recognition.onerror = function (event) {
        isListening = false;
        btnMic.className = 'mic-button error';
        const t = TRANSLATIONS[currentLang] || TRANSLATIONS['en-IN'];

        let errorMsg = t.micError;
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          errorMsg = t.micDenied;
        } else if (event.error === 'no-speech') {
          errorMsg = t.noSpeech;
        } else if (event.error === 'audio-capture') {
          errorMsg = t.audioCaptureErr;
        } else if (event.error === 'network') {
          errorMsg = t.networkErr;
        }

        micStatusLabel.textContent = errorMsg;
        liveTranscript.textContent = errorMsg;
      };

      recognition.onend = function () {
        isListening = false;
        const t = TRANSLATIONS[currentLang] || TRANSLATIONS['en-IN'];
        if (!btnMic.classList.contains('error')) {
          btnMic.className = 'mic-button idle';
          micStatusLabel.textContent = t.micIdle;
        }
      };
    } catch (e) {
      console.error('Failed to initialize speech recognition:', e);
      speechRecognitionSupported = false;
    }
  }

  function startListening(forConfirmation = false) {
    if (!speechRecognitionSupported || !recognition) {
      const t = TRANSLATIONS[currentLang] || TRANSLATIONS['en-IN'];
      alert(t.speechUnsupported);
      return;
    }
    stopSpeaking();
    confirmationListening = Boolean(forConfirmation);
    try {
      recognition.lang = currentLang;
      recognition.start();
    } catch (err) {
      // If already started, restart
      try {
        recognition.stop();
        setTimeout(function () {
          recognition.start();
        }, 150);
      } catch (innerErr) {
        console.warn('Could not restart recognition:', innerErr);
      }
    }
  }

  function stopListening() {
    if (recognition && isListening) {
      try {
        recognition.stop();
      } catch (e) {}
    }
    isListening = false;
    confirmationListening = false;
    btnMic.className = 'mic-button idle';
    const t = TRANSLATIONS[currentLang] || TRANSLATIONS['en-IN'];
    micStatusLabel.textContent = t.micIdle;
  }

  /**
   * Text To Speech (TTS)
   */
  function speakText(textToSpeak, onComplete) {
    if (!('speechSynthesis' in window)) {
      return;
    }

    try {
      window.speechSynthesis.cancel(); // Stop any pending speech
    } catch (e) {}

    if (!textToSpeak || !textToSpeak.trim()) return;

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = currentLang;
    utterance.rate = 0.95;

    // Pick best matching voice
    const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
    const prefix = currentLang.split('-')[0].toLowerCase();
    const matchedVoice = voices.find(function (v) {
      return v.lang && (v.lang.toLowerCase() === currentLang.toLowerCase() || v.lang.toLowerCase().startsWith(prefix));
    });

    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    utterance.onstart = function () {
      isSpeaking = true;
      speechStatusBanner.classList.remove('hidden');
      speechStatusText.textContent = textToSpeak.length > 70 ? textToSpeak.slice(0, 70) + '...' : textToSpeak;
    };

    utterance.onend = function () {
      isSpeaking = false;
      speechStatusBanner.classList.add('hidden');
      if (typeof onComplete === 'function') onComplete();
    };

    utterance.onerror = function (e) {
      console.warn('SpeechSynthesis error:', e);
      isSpeaking = false;
      speechStatusBanner.classList.add('hidden');
    };

    window.speechSynthesis.speak(utterance);
  }

  function stopSpeaking() {
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {}
    }
    isSpeaking = false;
    speechStatusBanner.classList.add('hidden');
  }

  /**
   * Process Input Text (POST /api/parse)
   */
  async function processInputText(text) {
    if (!text || !text.trim()) return;

    btnMic.className = 'mic-button processing';
    const t = TRANSLATIONS[currentLang] || TRANSLATIONS['en-IN'];
    micStatusLabel.textContent = t.micProcessing;

    try {
      const response = await fetch('/api/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.trim(), lang: currentLang })
      });

      if (!response.ok) {
        throw new Error('Server returned ' + response.status);
      }

      const data = await response.json();
      currentProfile = data.profile;
      renderProfileConfirmation(currentProfile);

      // Transition views: hide input, show confirm
      sectionInput.classList.add('hidden');
      sectionConfirm.classList.remove('hidden');
      sectionResults.classList.add('hidden');

      // Speak confirmation summary
      speakProfileConfirmation(currentProfile);

    } catch (err) {
      console.error('Error parsing profile:', err);
      btnMic.className = 'mic-button error';
      micStatusLabel.textContent = t.micError + ': ' + err.message;
      alert('Unable to process text: ' + err.message);
    }
  }

  /**
   * Render profile confirmation card
   */
  function renderProfileConfirmation(profile) {
    const t = TRANSLATIONS[currentLang] || TRANSLATIONS['en-IN'];
    profileSummaryBox.innerHTML = '';

    const grid = document.createElement('div');
    grid.className = 'profile-grid';

    // Age
    const ageItem = document.createElement('div');
    ageItem.className = 'profile-item';
    ageItem.innerHTML = '<div class="profile-item-label">' + t.ageLabel + '</div>' +
      '<div class="profile-item-value">' + (profile.age ? profile.age + ' yrs' : '—') + '</div>';
    grid.appendChild(ageItem);

    // Occupation
    const occItem = document.createElement('div');
    occItem.className = 'profile-item';
    occItem.innerHTML = '<div class="profile-item-label">' + t.occupationLabel + '</div>' +
      '<div class="profile-item-value">' + (profile.occupation || '—') + '</div>';
    grid.appendChild(occItem);

    // Monthly Income
    const incItem = document.createElement('div');
    incItem.className = 'profile-item';
    incItem.innerHTML = '<div class="profile-item-label">' + t.incomeLabel + '</div>' +
      '<div class="profile-item-value">' + (profile.income_monthly ? '₹' + profile.income_monthly : '—') + '</div>';
    grid.appendChild(incItem);

    // Gender
    const genItem = document.createElement('div');
    genItem.className = 'profile-item';
    genItem.innerHTML = '<div class="profile-item-label">' + t.genderLabel + '</div>' +
      '<div class="profile-item-value">' + (profile.gender || '—') + '</div>';
    grid.appendChild(genItem);

    profileSummaryBox.appendChild(grid);

    // Flags & Badges
    if (profile.flags && profile.flags.length > 0) {
      const badgesContainer = document.createElement('div');
      badgesContainer.className = 'profile-badges';
      profile.flags.forEach(function (flag) {
        const span = document.createElement('span');
        span.className = 'badge badge-flag';
        span.textContent = flag;
        badgesContainer.appendChild(span);
      });
      profileSummaryBox.appendChild(badgesContainer);
    }

    // Check missing fields
    renderMissingFieldsPrompts(profile);
  }

  /**
   * If age or occupation is missing, render quick inputs
   */
  function renderMissingFieldsPrompts(profile) {
    const t = TRANSLATIONS[currentLang] || TRANSLATIONS['en-IN'];
    missingFieldsInputs.innerHTML = '';

    const needsAge = profile.age === null;
    const needsOcc = profile.occupation === null;

    if (!needsAge && !needsOcc) {
      missingFieldsBox.classList.add('hidden');
      return;
    }

    missingFieldsBox.classList.remove('hidden');

    if (needsAge) {
      const col = document.createElement('div');
      col.innerHTML = '<label for="missing-age-input" class="sr-only">' + t.ageLabel + '</label>' +
        '<input type="number" id="missing-age-input" class="text-input" placeholder="' + t.ageLabel + ' (e.g. 62)" min="1" max="110" style="max-width: 140px;">';
      missingFieldsInputs.appendChild(col);
    }

    if (needsOcc) {
      const col = document.createElement('div');
      col.innerHTML = '<label for="missing-occ-input" class="sr-only">' + t.occupationLabel + '</label>' +
        '<select id="missing-occ-input" class="lang-dropdown">' +
        '<option value="">-- ' + t.occupationLabel + ' --</option>' +
        '<option value="farmer">Farmer / రైతు / किसान</option>' +
        '<option value="worker">Daily Wage / కూలీ / मजदूर</option>' +
        '<option value="shopkeeper">Shopkeeper / వ్యాపారి / दुकानदार</option>' +
        '<option value="homemaker">Homemaker / గృహిణి / गृहिणी</option>' +
        '<option value="student">Student / విద్యార్థి / छात्र</option>' +
        '<option value="unemployed">Unemployed / నిరుద్యోగి / बेरोजगार</option>' +
        '</select>';
      missingFieldsInputs.appendChild(col);
    }
  }

  /**
   * Speaks profile confirmation and optionally listens for voice answer
   */
  function speakProfileConfirmation(profile) {
    const t = TRANSLATIONS[currentLang] || TRANSLATIONS['en-IN'];
    let speakMessage = '';

    if (currentLang.startsWith('te')) {
      speakMessage = 'నేను అర్థం చేసుకున్నాను: ' +
        (profile.age ? profile.age + ' ఏళ్ళు, ' : '') +
        (profile.occupation ? profile.occupation + ', ' : '') +
        (profile.income_monthly ? 'నెలకు ' + profile.income_monthly + ' రూపాయలు. ' : '') +
        'ఇది సరైనదేనా? అవును అని చెప్పండి లేదా నిర్ధారించు బటన్ నొక్కండి.';
    } else if (currentLang.startsWith('hi')) {
      speakMessage = 'मैंने समझा: ' +
        (profile.age ? profile.age + ' वर्ष, ' : '') +
        (profile.occupation ? profile.occupation + ', ' : '') +
        (profile.income_monthly ? 'महीने की आय ' + profile.income_monthly + ' रुपये। ' : '') +
        'क्या यह सही है? हाँ बोलिए या पुष्टि करें दबाएं।';
    } else {
      speakMessage = 'I understood: ' +
        (profile.age ? profile.age + ' years old, ' : '') +
        (profile.occupation ? profile.occupation + ', ' : '') +
        (profile.income_monthly ? 'monthly income ' + profile.income_monthly + ' rupees. ' : '') +
        'Is this correct? Say yes or tap Confirm.';
    }

    speakText(speakMessage, function () {
      // Auto-listen for voice answer: "yes/avunu/haan"
      if (speechRecognitionSupported) {
        startListening(true);
      }
    });
  }

  /**
   * Voice confirmation handler: "yes/haan/avunu" or "no/nahi/kadu"
   */
  function handleVoiceConfirmation(voiceText) {
    const text = voiceText.toLowerCase();

    // Positive confirmation
    if (/(?:yes|yeah|yep|correct|haan|ha|avunu|sare|haanu|ok|confirm|అవును|సరే|हाँ|हा|सही)/i.test(text)) {
      stopListening();
      confirmAndMatchSchemes();
      return;
    }

    // Negative / edit
    if (/(?:no|nope|not|nahi|nahin|kadu|vaddu|edit|change|వద్దు|కాదు|नहीं|बदलो)/i.test(text)) {
      stopListening();
      editProfile();
      return;
    }
  }

  /**
   * Edit profile: go back to input screen
   */
  function editProfile() {
    stopSpeaking();
    stopListening();
    sectionConfirm.classList.add('hidden');
    sectionResults.classList.add('hidden');
    sectionInput.classList.remove('hidden');
    txtInput.focus();
  }

  /**
   * Confirm profile & fetch schemes (POST /api/match)
   */
  async function confirmAndMatchSchemes() {
    stopSpeaking();
    stopListening();

    // Check if missing fields inputs were filled manually
    const ageInput = document.getElementById('missing-age-input');
    if (ageInput && ageInput.value) {
      currentProfile.age = parseInt(ageInput.value, 10);
      if (currentProfile.age >= 60 && !currentProfile.flags.includes('senior')) {
        currentProfile.flags.push('senior');
      }
    }

    const occInput = document.getElementById('missing-occ-input');
    if (occInput && occInput.value) {
      currentProfile.occupation = occInput.value;
      if (!currentProfile.flags.includes(occInput.value)) {
        currentProfile.flags.push(occInput.value);
      }
    }

    // Transition to results view
    sectionConfirm.classList.add('hidden');
    sectionResults.classList.remove('hidden');
    resultsLoader.classList.remove('hidden');
    schemesList.innerHTML = '';
    emptySchemes.classList.add('hidden');

    try {
      const response = await fetch('/api/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile: currentProfile, lang: currentLang })
      });

      if (!response.ok) {
        throw new Error('Failed to match schemes: ' + response.status);
      }

      const data = await response.json();
      currentSchemes = data.schemes || [];

      resultsLoader.classList.add('hidden');

      if (currentSchemes.length === 0) {
        emptySchemes.classList.remove('hidden');
      } else {
        renderSchemes(currentSchemes);
        speakResultsSummary(currentSchemes);
        // Save to session history
        saveToHistory(txtInput.value || currentProfile.raw_text, currentProfile, currentSchemes);
      }
    } catch (err) {
      resultsLoader.classList.add('hidden');
      console.error('Matching error:', err);
      alert('Error finding schemes: ' + err.message);
    }
  }

  /**
   * Render Scheme Cards
   */
  function renderSchemes(schemes) {
    const t = TRANSLATIONS[currentLang] || TRANSLATIONS['en-IN'];
    schemesList.innerHTML = '';

    schemes.forEach(function (scheme) {
      const card = document.createElement('div');
      card.className = 'scheme-card';

      // Header row
      let html = '<div class="scheme-header-row">' +
        '<h3 class="scheme-name">' + escapeHtml(scheme.name) + '</h3>' +
        '<span class="scheme-score-pill">Match: ' + scheme.score + '%</span>' +
        '</div>';

      // Description
      html += '<p class="scheme-desc">' + escapeHtml(scheme.description) + '</p>';

      // Why it matches
      if (scheme.matched_because && scheme.matched_because.length > 0) {
        html += '<div class="scheme-section-block">' +
          '<div class="block-label">✓ ' + t.whyMatched + '</div>' +
          '<ul class="reason-list">';
        scheme.matched_because.forEach(function (r) {
          html += '<li class="reason-item">' + escapeHtml(r) + '</li>';
        });
        html += '</ul></div>';
      }

      // Verification needed / not sure
      if (scheme.not_sure_because && scheme.not_sure_because.length > 0) {
        html += '<div class="scheme-section-block">' +
          '<div class="block-label">ℹ️ ' + t.verificationNeeded + '</div>' +
          '<ul class="reason-list">';
        scheme.not_sure_because.forEach(function (r) {
          html += '<li class="reason-item-not-sure">' + escapeHtml(r) + '</li>';
        });
        html += '</ul></div>';
      }

      // Documents needed
      if (scheme.documents_needed && scheme.documents_needed.length > 0) {
        html += '<div class="scheme-section-block">' +
          '<div class="block-label">📄 ' + t.documentsNeeded + '</div>' +
          '<ul class="documents-list">';
        scheme.documents_needed.forEach(function (doc) {
          html += '<li>' + escapeHtml(doc) + '</li>';
        });
        html += '</ul></div>';
      }

      // Where to apply
      if (scheme.where_to_apply) {
        html += '<div class="scheme-section-block">' +
          '<div class="block-label">📍 ' + t.whereToApply + '</div>' +
          '<div class="where-to-apply-box">' + escapeHtml(scheme.where_to_apply) + '</div>' +
          '</div>';
      }

      // Footer: Official link & verified date
      html += '<div class="scheme-card-footer">' +
        '<a href="' + escapeHtml(scheme.official_url) + '" target="_blank" rel="noopener noreferrer" class="scheme-link">🔗 ' + t.officialSite + ' ↗</a>' +
        '<span class="scheme-verified-tag">Verified: ' + escapeHtml(scheme.last_verified) + '</span>' +
        '</div>';

      // Disclaimer
      html += '<div class="scheme-disclaimer">⚠️ ' + escapeHtml(scheme.disclaimer || t.footerDisclaimer) + '</div>';

      card.innerHTML = html;
      schemesList.appendChild(card);
    });
  }

  /**
   * Speak top matching schemes aloud
   */
  function speakResultsSummary(schemes) {
    if (!schemes || schemes.length === 0) return;

    const top = schemes[0];
    let speech = '';

    if (currentLang.startsWith('te')) {
      speech = 'మీకు సరిపోయే పథకం: ' + top.name + '. ' +
        (top.matched_because && top.matched_because.length > 0 ? top.matched_because[0] + '. ' : '') +
        (top.documents_needed ? 'కావలసిన పత్రాలు: ' + top.documents_needed.join(', ') + '. ' : '') +
        'దయచేసి మీ సమీప మీసేవా లేదా సచివాలయంలో ధృవీకరించుకోండి.';
    } else if (currentLang.startsWith('hi')) {
      speech = 'आपके लिए मुख्य योजना: ' + top.name + '। ' +
        (top.matched_because && top.matched_because.length > 0 ? top.matched_because[0] + '। ' : '') +
        (top.documents_needed ? 'आवश्यक दस्तावेज: ' + top.documents_needed.join(', ') + '। ' : '') +
        'कृपया अपने नजदीकी जन सेवा केंद्र में पुष्टि करें।';
    } else {
      speech = 'Top matching scheme: ' + top.name + '. ' +
        (top.matched_because && top.matched_because.length > 0 ? top.matched_because[0] + '. ' : '') +
        (top.documents_needed ? 'Documents needed: ' + top.documents_needed.join(', ') + '. ' : '') +
        'Please confirm eligibility at your nearest Mee Seva or CSC office.';
    }

    speakText(speech);
  }

  /**
   * Save session to history via POST /api/history
   */
  async function saveToHistory(queryText, profile, schemes) {
    try {
      await fetch('/api/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query_text: queryText,
          language: currentLang,
          profile: profile,
          matched_schemes: schemes.map(function (s) {
            return { id: s.id, name: s.name, score: s.score };
          })
        })
      });
    } catch (e) {
      console.warn('Failed to save session history:', e);
    }
  }

  /**
   * Load and render history (GET /api/history)
   */
  async function loadHistory() {
    historyItemsContainer.innerHTML = '';
    historyEmpty.classList.add('hidden');

    try {
      const res = await fetch('/api/history');
      if (!res.ok) throw new Error('History load failed: ' + res.status);
      const data = await res.json();
      const items = data.history || [];

      if (items.length === 0) {
        historyEmpty.classList.remove('hidden');
        return;
      }

      items.forEach(function (item) {
        const div = document.createElement('div');
        div.className = 'history-card';

        const dateStr = item.created_at ? new Date(item.created_at).toLocaleString() : '';
        const schemesCount = (item.matched_schemes || []).length;

        div.innerHTML = '<div class="history-date">' + escapeHtml(dateStr) + ' (' + escapeHtml(item.language || '') + ')</div>' +
          '<div class="history-query">"' + escapeHtml(item.query_text) + '"</div>' +
          '<div class="history-meta">' +
          '<span>' + schemesCount + ' schemes matched</span>' +
          '<button class="btn-delete-history" data-id="' + escapeHtml(item.id) + '">🗑️ Delete</button>' +
          '</div>';

        const delBtn = div.querySelector('.btn-delete-history');
        delBtn.addEventListener('click', function () {
          deleteHistoryItem(item.id, div);
        });

        historyItemsContainer.appendChild(div);
      });
    } catch (err) {
      console.error('Error fetching history:', err);
      historyEmpty.classList.remove('hidden');
    }
  }

  /**
   * Delete single history item (DELETE /api/history/:id)
   */
  async function deleteHistoryItem(id, cardElement) {
    try {
      const res = await fetch('/api/history/' + encodeURIComponent(id), {
        method: 'DELETE'
      });
      if (res.ok) {
        cardElement.remove();
        if (historyItemsContainer.children.length === 0) {
          historyEmpty.classList.remove('hidden');
        }
      } else {
        alert('Could not delete history item');
      }
    } catch (e) {
      console.error('Error deleting history:', e);
      alert('Delete failed');
    }
  }

  /**
   * Fetch server configuration (/api/config)
   */
  async function checkServerConfig() {
    try {
      const res = await fetch('/api/config');
      if (!res.ok) return;
      const data = await res.json();
      const t = TRANSLATIONS[currentLang] || TRANSLATIONS['en-IN'];
      if (data.aiMode) {
        aiModeBadge.textContent = '⚡ ' + t.aiEnabledMode;
        aiModeBadge.style.color = '#065f46';
        aiModeBadge.style.background = '#d1fae5';
      } else {
        aiModeBadge.textContent = '⚙️ ' + t.aiBasicMode;
        aiModeBadge.style.color = '#4b5563';
        aiModeBadge.style.background = '#f3f4f6';
      }
    } catch (e) {
      aiModeBadge.textContent = '⚙️ AI key not set: using basic mode';
    }
  }

  /**
   * Helper: Escape HTML to prevent XSS
   */
  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // --- Event Listeners Setup ---
  function setupEventListeners() {
    // Language dropdown change
    langSelect.addEventListener('change', function (e) {
      applyLanguage(e.target.value);
      checkServerConfig();
    });

    // Mic button click
    btnMic.addEventListener('click', function () {
      if (isListening) {
        stopListening();
      } else {
        startListening(false);
      }
    });

    // Submit typed text button
    btnSubmitText.addEventListener('click', function () {
      const val = txtInput.value.trim();
      if (val) {
        processInputText(val);
      } else {
        txtInput.focus();
      }
    });

    // Enter key on text input
    txtInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        const val = txtInput.value.trim();
        if (val) {
          processInputText(val);
        }
      }
    });

    // Stop TTS button
    btnStopTts.addEventListener('click', function () {
      stopSpeaking();
    });

    // Confirmation buttons
    btnConfirmYes.addEventListener('click', function () {
      confirmAndMatchSchemes();
    });

    btnConfirmEdit.addEventListener('click', function () {
      editProfile();
    });

    // Results audio controls
    btnReplayTts.addEventListener('click', function () {
      speakResultsSummary(currentSchemes);
    });

    btnNewSearch.addEventListener('click', function () {
      stopSpeaking();
      stopListening();
      txtInput.value = '';
      liveTranscript.textContent = (TRANSLATIONS[currentLang] || TRANSLATIONS['en-IN']).liveTranscriptPlaceholder;
      liveTranscript.classList.add('empty');
      sectionResults.classList.add('hidden');
      sectionConfirm.classList.add('hidden');
      sectionInput.classList.remove('hidden');
    });

    btnEmptyRetry.addEventListener('click', function () {
      btnNewSearch.click();
    });

    // History drawer controls
    btnToggleHistory.addEventListener('click', function () {
      sectionHistory.classList.toggle('hidden');
      if (!sectionHistory.classList.contains('hidden')) {
        loadHistory();
      }
    });

    btnCloseHistory.addEventListener('click', function () {
      sectionHistory.classList.add('hidden');
    });
  }

  // --- App Initialization on DOM Load ---
  document.addEventListener('DOMContentLoaded', function () {
    const savedLang = safeGetStorage('vaakya_lang', 'en-IN');
    applyLanguage(savedLang);
    initSpeechRecognition();
    setupEventListeners();
    checkServerConfig();
  });

})();
