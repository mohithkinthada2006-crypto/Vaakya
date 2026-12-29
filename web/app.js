/**
 * Vaakya — "The Voice Canvas" Application Logic
 * Voice-first, Indian-language-intelligent, accessible frontend.
 */

(function () {
  'use strict';

  // --- UI Localization Strings ---
  const TRANSLATIONS = {
    'te-IN': {
      brandTagline: 'మీ గొంతు. మీ మాటలు. మీ ఇష్టం.',
      heroHeadline: 'టైప్ చేయకుండానే మీ మాటలు అక్షరాలుగా.',
      heroSubtext: 'తెలుగులో సహజంగా మాట్లాడండి. వాక్య మీ స్వరాన్ని స్పష్టమైన, సవరించదగిన సందేశాలుగా మారుస్తుంది.',
      readyStatus: 'వినడానికి సిద్ధంగా ఉంది',
      micIdle: 'మాట్లాడటానికి నొక్కండి',
      micListening: 'వింటున్నాను... మాట్లాడండి',
      micProcessing: 'విశ్లేషిస్తోంది...',
      micError: 'మళ్ళీ ప్రయత్నించండి',
      textareaPlaceholder: 'మీరు మాట్లాడే మాటలు ఇక్కడ కనిపిస్తాయి. లేదా ఇక్కడ టైప్ చేయండి...',
      sampleTitle: 'ఈ వాక్యాలను మాట్లాడి చూడండి:',
      samples: [
        'ఎలా ఉన్నావ్?',
        'నేను బాగున్నాను, ధన్యవాదాలు.',
        'Meeting ఎప్పుడు ఉంది?',
        'నాకు తెలుగు మాట్లాడటం ఇష్టం.'
      ],
      copiedToast: 'కాపీ చేయబడింది!',
      clearedToast: 'తొలగించబడింది!',
      historyTitle: 'సందేశ చరిత్ర',
      noHistory: 'ఇంతవరకు ఏ సందేశాలు లేవు.',
      speechUnsupported: 'స్వర ఇన్పుట్ కోసం Google Chrome లేదా Edge అవసరం.',
      micDenied: 'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. బ్రౌజర్ సెట్టింగ్స్‌లో మైక్ అనుమతి ఇవ్వండి.',
      noSpeech: 'ఏమీ వినిపించలేదు, దయచేసి మళ్ళీ మాట్లాడండి.',
      audioCaptureErr: 'మీ పరికరంలో మైక్రోఫోన్ దొరకలేదు.',
      networkErr: 'వాయిస్ గుర్తింపు కోసం ఇంటర్నెట్ కనెక్షన్ అవసరం.'
    },
    'hi-IN': {
      brandTagline: 'आपकी आवाज़। आपके शब्द। आपका अंदाज़।',
      heroHeadline: 'बिना टाइप किए, आपकी बात शब्दों में।',
      heroSubtext: 'स्वाभाविक रूप से बोलिए। वाक्य आपकी आवाज़ को स्पष्ट, संपादन योग्य संदेश में बदल देगा।',
      readyStatus: 'सुनने के लिए तैयार',
      micIdle: 'बोलने के लिए दबाएं',
      micListening: 'सुन रहा हूँ... बोलिए',
      micProcessing: 'प्रक्रिया जारी है...',
      micError: 'पुनः प्रयास करें',
      textareaPlaceholder: 'आप जो बोलेंगे वह यहाँ दिखेगा। या यहाँ टाइप करें...',
      sampleTitle: 'इन उदाहरणों को बोलकर देखें:',
      samples: [
        'आप कैसे हैं?',
        'मैं ठीक हूँ, धन्यवाद।',
        'Meeting कब होगी?',
        'मुझे हिंदी में बात करना पसंद है।'
      ],
      copiedToast: 'कॉपी किया गया!',
      clearedToast: 'हटा दिया गया!',
      historyTitle: 'संदेश इतिहास',
      noHistory: 'अभी तक कोई पिछला संदेश नहीं है।',
      speechUnsupported: 'वॉइस इनपुट के लिए Google Chrome या Edge की आवश्यकता है।',
      micDenied: 'माइक्रोफ़ोन की अनुमति अस्वीकृत है। ब्राउज़र सेटिंग्स में अनुमति दें।',
      noSpeech: 'कुछ सुनाई नहीं दिया, कृपया फिर से बोलें।',
      audioCaptureErr: 'माइक्रोफ़ोन नहीं मिला।',
      networkErr: 'वॉइस सेवा के लिए इंटरनेट आवश्यक है।'
    },
    'en-IN': {
      brandTagline: 'Your voice. Your words. Your way.',
      heroHeadline: 'Your words, without the typing.',
      heroSubtext: 'Just speak naturally in Telugu, Hindi, or English. Vaakya puts your thoughts into clear, editable words.',
      readyStatus: 'Ready to listen',
      micIdle: 'Tap to speak',
      micListening: 'Listening... speak now',
      micProcessing: 'Processing speech...',
      micError: 'Try again',
      textareaPlaceholder: 'Your spoken words will appear here. Or start typing...',
      sampleTitle: 'Try speaking these phrases:',
      samples: [
        'How are you doing today?',
        'I am doing great, thank you.',
        'When is the meeting scheduled?',
        'Let us catch up tomorrow morning.'
      ],
      copiedToast: 'Copied to clipboard!',
      clearedToast: 'Canvas cleared!',
      historyTitle: 'Message History',
      noHistory: 'No saved messages yet.',
      speechUnsupported: 'Voice recognition requires Google Chrome or Edge.',
      micDenied: 'Microphone permission denied. Please allow microphone access in site settings.',
      noSpeech: "I didn't hear anything, please try again.",
      audioCaptureErr: 'No microphone found on your device.',
      networkErr: 'Speech recognition requires an active internet connection.'
    }
  };

  // --- State ---
  let currentLang = 'te-IN';
  let currentScriptStyle = 'native'; // 'native' | 'roman'
  let isListening = false;
  let isSpeaking = false;
  let nativeTranscriptCache = '';
  let speechRecognitionSupported = false;
  let recognition = null;

  // Web Audio Waveform state
  let audioContext = null;
  let audioAnalyser = null;
  let audioSourceNode = null;
  let audioStream = null;
  let waveformAnimationFrame = null;

  // Recording Timer state
  let recordingStartTime = 0;
  let recordingTimerInterval = null;

  // Assistant & Schemes state
  let isAssistantExpanded = false;
  let currentSelectedTone = 'polite';
  let currentProfile = null;
  let currentSchemes = [];

  // Local storage helpers
  function getStorage(key, fallback) {
    try {
      return localStorage.getItem(key) || fallback;
    } catch (e) {
      return fallback;
    }
  }
  function setStorage(key, val) {
    try {
      localStorage.setItem(key, val);
    } catch (e) {}
  }

  // --- DOM Elements ---
  const langSelect = document.getElementById('lang-select');
  const detectedLangBadge = document.getElementById('detected-lang-badge');
  const speechSupportAlert = document.getElementById('speech-support-alert');
  const speechSupportMsg = document.getElementById('speech-support-msg');
  const speechStatusBanner = document.getElementById('speech-status-banner');
  const speechStatusText = document.getElementById('speech-status-text');
  const btnStopTts = document.getElementById('btn-stop-tts');

  // Canvas Core
  const canvasStatusIndicator = document.getElementById('canvas-status-indicator');
  const canvasStatusLabel = document.getElementById('canvas-status-label');
  const btnScriptNative = document.getElementById('btn-script-native');
  const btnScriptRoman = document.getElementById('btn-script-roman');
  const btnMic = document.getElementById('btn-mic');
  const micStatusLabel = document.getElementById('mic-status-label');
  const waveformCanvas = document.getElementById('waveform-canvas');
  const recordingTimer = document.getElementById('recording-timer');
  const recordingStopControl = document.getElementById('recording-stop-control');
  const btnStopRecording = document.getElementById('btn-stop-recording');

  // Composition Area
  const txtInput = document.getElementById('txt-input');
  const liveTranscript = document.getElementById('live-transcript');
  const statWords = document.getElementById('stat-words');
  const statChars = document.getElementById('stat-chars');
  const btnClearCanvas = document.getElementById('btn-clear-canvas');
  const btnRetryRecord = document.getElementById('btn-retry-record');
  const btnCopyCanvas = document.getElementById('btn-copy-canvas');
  const btnShareCanvas = document.getElementById('btn-share-canvas');
  const sampleButtonsContainer = document.getElementById('sample-buttons');

  // Assistant
  const assistantSection = document.getElementById('assistant-section');
  const assistantToggleHeader = document.getElementById('assistant-toggle-header');
  const btnToggleAssistant = document.getElementById('btn-toggle-assistant');
  const assistantContent = document.getElementById('assistant-content');
  const toneTabs = document.querySelectorAll('.tone-tab');
  const formalResultText = document.getElementById('formal-result-text');
  const aiStatusNote = document.getElementById('ai-status-note');
  const btnApplyFormal = document.getElementById('btn-apply-formal');
  const btnCopyFormal = document.getElementById('btn-copy-formal');

  // History Drawer
  const historyDrawer = document.getElementById('history-drawer');
  const drawerBackdrop = document.getElementById('drawer-backdrop');
  const btnToggleHistory = document.getElementById('btn-toggle-history');
  const btnCloseHistory = document.getElementById('btn-close-history');
  const historySearchInput = document.getElementById('history-search-input');
  const historyItemsContainer = document.getElementById('history-items-container');
  const historyEmpty = document.getElementById('history-empty');
  const historyCountBadge = document.getElementById('history-count-badge');

  // Settings Modal
  const settingsModal = document.getElementById('settings-modal');
  const btnOpenSettings = document.getElementById('btn-open-settings');
  const btnCloseSettings = document.getElementById('btn-close-settings');
  const btnSaveSettings = document.getElementById('btn-save-settings');
  const prefOutputStyle = document.getElementById('pref-output-style');
  const btnWipeData = document.getElementById('btn-wipe-data');

  // Toast
  const canvasToast = document.getElementById('canvas-toast');
  const toastMessage = document.getElementById('toast-message');
  let toastTimeout = null;

  // Schemes Integration
  const btnSubmitText = document.getElementById('btn-submit-text');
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

  /**
   * Display Toast message
   */
  function showToast(msg) {
    if (toastTimeout) clearTimeout(toastTimeout);
    toastMessage.textContent = msg;
    canvasToast.classList.remove('hidden');
    toastTimeout = setTimeout(() => {
      canvasToast.classList.add('hidden');
    }, 2500);
  }

  /**
   * Update Word and Character Count stats
   */
  function updateWordStats() {
    const text = txtInput.value.trim();
    const chars = text.length;
    const words = text ? text.split(/\s+/).length : 0;
    statWords.textContent = words + (words === 1 ? ' word' : ' words');
    statChars.textContent = chars + (chars === 1 ? ' character' : ' characters');
  }

  /**
   * Update UI Language strings and Sample Prompts
   */
  function applyLanguage(lang) {
    currentLang = lang;
    setStorage('vaakya_lang', lang);
    langSelect.value = lang;
    detectedLangBadge.textContent = lang;

    const t = TRANSLATIONS[lang] || TRANSLATIONS['en-IN'];
    txtInput.placeholder = t.textareaPlaceholder;
    txtInput.setAttribute('data-lang', lang);

    if (!isListening) {
      micStatusLabel.textContent = t.micIdle;
      canvasStatusLabel.textContent = t.readyStatus;
    }

    renderSamplePhrases(t.samples);

    if (recognition) {
      recognition.lang = lang;
    }
  }

  /**
   * Render Clickable Sample Prompts
   */
  function renderSamplePhrases(samples) {
    sampleButtonsContainer.innerHTML = '';
    samples.forEach((phrase) => {
      const btn = document.createElement('button');
      btn.className = 'btn-sample';
      btn.type = 'button';
      btn.textContent = '🗣️ ' + phrase;
      btn.addEventListener('click', () => {
        txtInput.value = phrase;
        nativeTranscriptCache = phrase;
        updateWordStats();
        txtInput.focus();
        showToast('Sample placed on canvas');
      });
      sampleButtonsContainer.appendChild(btn);
    });
  }

  /**
   * Live Audio Waveform Engine via Web Audio API AnalyserNode
   */
  function initWaveformVisualizer(stream) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      audioContext = new AudioCtx();
      audioAnalyser = audioContext.createAnalyser();
      audioAnalyser.fftSize = 64;
      audioSourceNode = audioContext.createMediaStreamSource(stream);
      audioSourceNode.connect(audioAnalyser);

      const bufferLength = audioAnalyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      const ctx = waveformCanvas.getContext('2d');
      const width = waveformCanvas.width;
      const height = waveformCanvas.height;

      function draw() {
        waveformAnimationFrame = requestAnimationFrame(draw);
        audioAnalyser.getByteFrequencyData(dataArray);

        ctx.clearRect(0, 0, width, height);

        // Calculate average volume energy
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const avg = sum / bufferLength;

        // Draw dynamic rhythmic bars
        const barWidth = 7;
        const gap = 5;
        const totalBars = Math.floor(width / (barWidth + gap));
        const startX = (width - totalBars * (barWidth + gap)) / 2;

        for (let i = 0; i < totalBars; i++) {
          const dataIndex = Math.floor((i / totalBars) * bufferLength);
          const val = dataArray[dataIndex] || avg;
          // Scale height smoothly
          const barHeight = Math.max(4, (val / 255) * (height - 8));
          const x = startX + i * (barWidth + gap);
          const y = (height - barHeight) / 2;

          // Color gradient from brand violet to warm coral based on voice pitch
          const gradient = ctx.createLinearGradient(0, y, 0, y + barHeight);
          gradient.addColorStop(0, '#E11D48');
          gradient.addColorStop(1, '#4F46E5');

          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.roundRect(x, y, barWidth, barHeight, 4);
          ctx.fill();
        }
      }

      draw();
    } catch (e) {
      console.warn('Web Audio Waveform init error:', e);
    }
  }

  function stopWaveformVisualizer() {
    if (waveformAnimationFrame) {
      cancelAnimationFrame(waveformAnimationFrame);
      waveformAnimationFrame = null;
    }
    if (audioSourceNode) {
      audioSourceNode.disconnect();
      audioSourceNode = null;
    }
    if (audioAnalyser) {
      audioAnalyser.disconnect();
      audioAnalyser = null;
    }
    if (audioContext && audioContext.state !== 'closed') {
      audioContext.close();
      audioContext = null;
    }
    if (audioStream) {
      audioStream.getTracks().forEach((track) => track.stop());
      audioStream = null;
    }

    // Reset canvas to resting baseline wave
    if (waveformCanvas) {
      const ctx = waveformCanvas.getContext('2d');
      ctx.clearRect(0, 0, waveformCanvas.width, waveformCanvas.height);
    }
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
      micStatusLabel.textContent = 'Voice input not supported';
      speechSupportAlert.classList.remove('hidden');
      return;
    }

    speechRecognitionSupported = true;
    speechSupportAlert.classList.add('hidden');

    try {
      recognition = new SpeechRec();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = currentLang;

      recognition.onstart = function () {
        isListening = true;
        btnMic.className = 'voice-mic-button listening';
        const t = TRANSLATIONS[currentLang] || TRANSLATIONS['en-IN'];
        micStatusLabel.textContent = t.micListening;
        canvasStatusLabel.textContent = t.micListening;

        // Visual status dot
        const dot = canvasStatusIndicator.querySelector('.status-dot');
        dot.className = 'status-dot status-recording';

        // Timer start
        recordingStartTime = Date.now();
        recordingTimer.classList.remove('hidden');
        recordingStopControl.classList.remove('hidden');
        recordingTimerInterval = setInterval(() => {
          const elapsed = Math.floor((Date.now() - recordingStartTime) / 1000);
          const m = String(Math.floor(elapsed / 60)).padStart(2, '0');
          const s = String(elapsed % 60).padStart(2, '0');
          recordingTimer.textContent = `${m}:${s}`;
        }, 1000);

        // Start live waveform using media stream
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          navigator.mediaDevices
            .getUserMedia({ audio: true })
            .then((stream) => {
              audioStream = stream;
              initWaveformVisualizer(stream);
            })
            .catch((e) => console.warn('Could not capture audio stream for waveform:', e));
        }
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

        if (interim) {
          liveTranscript.classList.remove('empty');
          liveTranscript.textContent = '🎙️ ' + interim;
        } else {
          liveTranscript.classList.add('empty');
          liveTranscript.textContent = '';
        }

        if (final) {
          const cleaned = final.trim();
          if (txtInput.value.trim().length > 0) {
            txtInput.value = txtInput.value.trim() + ' ' + cleaned;
          } else {
            txtInput.value = cleaned;
          }
          nativeTranscriptCache = txtInput.value;
          updateWordStats();

          // Auto save message into history
          saveToHistory(txtInput.value, currentLang, currentScriptStyle);
        }
      };

      recognition.onerror = function (event) {
        isListening = false;
        btnMic.className = 'voice-mic-button idle';
        const t = TRANSLATIONS[currentLang] || TRANSLATIONS['en-IN'];
        let errorMsg = t.micError;
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          errorMsg = t.micDenied;
        } else if (event.error === 'no-speech') {
          errorMsg = t.noSpeech;
        } else if (event.error === 'network') {
          errorMsg = t.networkErr;
        }
        micStatusLabel.textContent = errorMsg;
        canvasStatusLabel.textContent = errorMsg;
        stopWaveformVisualizer();
        clearInterval(recordingTimerInterval);
        recordingTimer.classList.add('hidden');
        recordingStopControl.classList.add('hidden');
      };

      recognition.onend = function () {
        isListening = false;
        btnMic.className = 'voice-mic-button idle';
        const t = TRANSLATIONS[currentLang] || TRANSLATIONS['en-IN'];
        micStatusLabel.textContent = t.micIdle;
        canvasStatusLabel.textContent = t.readyStatus;

        const dot = canvasStatusIndicator.querySelector('.status-dot');
        dot.className = 'status-dot status-idle';

        stopWaveformVisualizer();
        clearInterval(recordingTimerInterval);
        recordingTimer.classList.add('hidden');
        recordingStopControl.classList.add('hidden');
        liveTranscript.classList.add('empty');
        liveTranscript.textContent = '';
      };
    } catch (e) {
      console.error('Failed to init speech recognition:', e);
      speechRecognitionSupported = false;
    }
  }

  function startListening() {
    if (!speechRecognitionSupported || !recognition) {
      const t = TRANSLATIONS[currentLang] || TRANSLATIONS['en-IN'];
      alert(t.speechUnsupported);
      return;
    }
    stopSpeaking();
    try {
      recognition.lang = currentLang;
      recognition.start();
    } catch (err) {
      try {
        recognition.stop();
        setTimeout(() => recognition.start(), 150);
      } catch (inner) {}
    }
  }

  function stopListening() {
    if (recognition && isListening) {
      try {
        recognition.stop();
      } catch (e) {}
    }
  }

  /**
   * Dual Output Script Switcher: Native Script <-> Roman Transliteration
   */
  async function handleScriptToggle(targetStyle) {
    if (currentScriptStyle === targetStyle) return;

    const currentText = txtInput.value.trim();
    if (!currentText) {
      currentScriptStyle = targetStyle;
      updateScriptButtons();
      return;
    }

    if (targetStyle === 'roman') {
      nativeTranscriptCache = currentText;
      currentScriptStyle = 'roman';
      updateScriptButtons();

      try {
        const res = await fetch('/api/asr/transliterate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: currentText,
            language: currentLang,
            style: 'roman'
          })
        });
        if (res.ok) {
          const data = await res.json();
          if (data.text) {
            txtInput.value = data.text;
            updateWordStats();
            showToast('Switched to Roman English Script');
          }
        }
      } catch (e) {
        console.warn('Transliteration failed:', e);
      }
    } else {
      // Switch back to Native Indic script
      currentScriptStyle = 'native';
      updateScriptButtons();
      if (nativeTranscriptCache) {
        txtInput.value = nativeTranscriptCache;
        updateWordStats();
        showToast('Restored Native Script');
      }
    }
  }

  function updateScriptButtons() {
    if (currentScriptStyle === 'native') {
      btnScriptNative.classList.add('active');
      btnScriptNative.setAttribute('aria-checked', 'true');
      btnScriptRoman.classList.remove('active');
      btnScriptRoman.setAttribute('aria-checked', 'false');
    } else {
      btnScriptRoman.classList.add('active');
      btnScriptRoman.setAttribute('aria-checked', 'true');
      btnScriptNative.classList.remove('active');
      btnScriptNative.setAttribute('aria-checked', 'false');
    }
  }

  /**
   * Formal Message Assistant (Polite / Professional / Friendly / Concise)
   */
  async function requestFormalRewrite(tone = 'polite') {
    const text = txtInput.value.trim();
    if (!text) {
      showToast('Please speak or type a message first');
      return;
    }

    formalResultText.value = '';
    formalResultText.placeholder = 'Polishing your message with ' + tone + ' tone...';
    aiStatusNote.textContent = '⏳ Refining tone...';

    const toneInstructions = {
      polite: 'Make the message softer, gentler, and more polite.',
      professional: 'Make the message professional, standard, and appropriate for workplace.',
      friendly: 'Make the message warm, pleasant, and friendly.',
      short: 'Make the message brief and concise.'
    };

    try {
      const response = await fetch('/api/rewrite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: text,
          sourceLanguage: currentLang,
          outputLanguage: 'en',
          mode: 'formal',
          instruction: toneInstructions[tone] || ''
        })
      });

      if (response.ok) {
        const data = await response.json();
        formalResultText.value = data.message || text;
        aiStatusNote.textContent = data.aiUsed ? '⚡ AI Polished' : 'ℹ️ Standard Formatter';
      } else {
        formalResultText.value = text;
        aiStatusNote.textContent = '⚠️ Backend rewriter offline; kept original';
      }
    } catch (e) {
      formalResultText.value = text;
      aiStatusNote.textContent = '⚠️ Could not reach server; original preserved';
    }
  }

  /**
   * History Experience (Local & Backend persistence)
   */
  async function saveToHistory(text, lang, scriptStyle) {
    if (!text || text.trim().length === 0) return;

    try {
      await fetch('/api/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query_text: text,
          language: lang,
          profile: { scriptStyle }
        })
      });
      loadHistory();
    } catch (e) {}
  }

  async function loadHistory() {
    try {
      const res = await fetch('/api/history');
      if (!res.ok) return;
      const data = await res.json();
      const items = data.history || [];

      if (items.length > 0) {
        historyCountBadge.textContent = items.length;
        historyCountBadge.classList.remove('hidden');
        historyEmpty.classList.add('hidden');
      } else {
        historyCountBadge.classList.add('hidden');
        historyEmpty.classList.remove('hidden');
      }

      historyItemsContainer.innerHTML = '';
      items.reverse().forEach((item) => {
        const card = document.createElement('div');
        card.className = 'history-card-item';
        card.innerHTML = `
          <p class="history-card-text">${escapeHtml(item.query_text)}</p>
          <div class="history-card-footer">
            <span class="detected-badge">${escapeHtml(item.language || 'te-IN')}</span>
            <div class="canvas-actions">
              <button type="button" class="btn-action btn-action-subtle btn-copy-history" data-text="${escapeHtml(item.query_text)}">📋 Copy</button>
              <button type="button" class="btn-action btn-action-danger btn-delete-history" data-id="${escapeHtml(item.id)}">🗑️</button>
            </div>
          </div>
        `;

        card.querySelector('.btn-copy-history').addEventListener('click', (e) => {
          navigator.clipboard.writeText(e.target.getAttribute('data-text'));
          showToast('Copied from history!');
        });

        card.querySelector('.btn-delete-history').addEventListener('click', async (e) => {
          const id = e.target.getAttribute('data-id');
          await fetch('/api/history/' + encodeURIComponent(id), { method: 'DELETE' });
          card.remove();
          loadHistory();
        });

        historyItemsContainer.appendChild(card);
      });
    } catch (e) {}
  }

  /**
   * Text-to-Speech Output
   */
  function speakText(text) {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = currentLang;

    utterance.onstart = () => {
      isSpeaking = true;
      speechStatusBanner.classList.remove('hidden');
      speechStatusText.textContent = text.length > 60 ? text.slice(0, 60) + '...' : text;
    };

    utterance.onend = utterance.onerror = () => {
      isSpeaking = false;
      speechStatusBanner.classList.add('hidden');
    };

    window.speechSynthesis.speak(utterance);
  }

  function stopSpeaking() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    isSpeaking = false;
    speechStatusBanner.classList.add('hidden');
  }

  /**
   * Escape HTML to prevent XSS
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

  /**
   * Government Schemes Integration
   */
  async function processInputForSchemes(text) {
    if (!text || !text.trim()) return;

    try {
      const parseRes = await fetch('/api/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.trim(), lang: currentLang })
      });

      if (!parseRes.ok) return;
      const data = await parseRes.json();
      currentProfile = data.profile;

      // Render profile summary
      profileSummaryBox.innerHTML = '';
      const grid = document.createElement('div');
      grid.className = 'profile-grid';

      const fields = [
        { label: 'Age', val: currentProfile.age ? currentProfile.age + ' years' : 'Not specified' },
        { label: 'Work', val: currentProfile.occupation || 'Not specified' },
        { label: 'Income', val: currentProfile.income_monthly ? '₹' + currentProfile.income_monthly + '/mo' : 'Not specified' }
      ];

      fields.forEach((f) => {
        const item = document.createElement('div');
        item.className = 'profile-item';
        item.innerHTML = `<span class="profile-label">${f.label}:</span><span class="profile-value">${escapeHtml(f.val)}</span>`;
        grid.appendChild(item);
      });
      profileSummaryBox.appendChild(grid);

      sectionConfirm.classList.remove('hidden');
      sectionResults.classList.add('hidden');
      sectionConfirm.scrollIntoView({ behavior: 'smooth' });
    } catch (e) {
      console.warn('Schemes parse error:', e);
    }
  }

  async function fetchMatchingSchemes() {
    if (!currentProfile) return;
    resultsLoader.classList.remove('hidden');
    sectionResults.classList.remove('hidden');
    schemesList.innerHTML = '';

    try {
      const res = await fetch('/api/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile: currentProfile, lang: currentLang })
      });

      resultsLoader.classList.add('hidden');
      if (res.ok) {
        const data = await res.json();
        const schemes = data.schemes || [];
        if (schemes.length === 0) {
          emptySchemes.classList.remove('hidden');
        } else {
          emptySchemes.classList.add('hidden');
          schemes.forEach((s) => {
            const card = document.createElement('div');
            card.className = 'scheme-card';
            card.innerHTML = `
              <div class="scheme-header-row">
                <span class="scheme-name">${escapeHtml(s.name)}</span>
                <span class="scheme-score-pill">${s.score}% Match</span>
              </div>
              <p class="scheme-desc">${escapeHtml(s.description)}</p>
            `;
            schemesList.appendChild(card);
          });
        }
      }
    } catch (e) {
      resultsLoader.classList.add('hidden');
    }
  }

  // --- Attach Event Listeners ---
  function setupEventListeners() {
    // Language dropdown change
    langSelect.addEventListener('change', (e) => {
      applyLanguage(e.target.value);
    });

    // Mic button
    btnMic.addEventListener('click', () => {
      if (isListening) {
        stopListening();
      } else {
        startListening();
      }
    });

    btnStopRecording.addEventListener('click', () => {
      stopListening();
    });

    // Textarea input event for live word stats
    txtInput.addEventListener('input', () => {
      updateWordStats();
      nativeTranscriptCache = txtInput.value;
    });

    // Script Switcher Buttons
    btnScriptNative.addEventListener('click', () => handleScriptToggle('native'));
    btnScriptRoman.addEventListener('click', () => handleScriptToggle('roman'));

    // Canvas Actions
    btnClearCanvas.addEventListener('click', () => {
      txtInput.value = '';
      nativeTranscriptCache = '';
      updateWordStats();
      showToast('Canvas cleared');
    });

    btnRetryRecord.addEventListener('click', () => {
      txtInput.value = '';
      nativeTranscriptCache = '';
      updateWordStats();
      startListening();
    });

    btnCopyCanvas.addEventListener('click', () => {
      const text = txtInput.value.trim();
      if (!text) {
        showToast('Nothing to copy yet!');
        return;
      }
      navigator.clipboard.writeText(text);
      showToast('Copied message to clipboard!');
      saveToHistory(text, currentLang, currentScriptStyle);
    });

    btnShareCanvas.addEventListener('click', () => {
      const text = txtInput.value.trim();
      if (!text) {
        showToast('Compose a message before sharing!');
        return;
      }
      if (navigator.share) {
        navigator.share({ text: text }).catch(() => {});
      } else {
        // Fallback to WhatsApp Web URL
        window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(text), '_blank');
      }
      saveToHistory(text, currentLang, currentScriptStyle);
    });

    // Assistant toggle
    assistantToggleHeader.addEventListener('click', () => {
      isAssistantExpanded = !isAssistantExpanded;
      btnToggleAssistant.setAttribute('aria-expanded', isAssistantExpanded);
      assistantContent.classList.toggle('hidden', !isAssistantExpanded);
      if (isAssistantExpanded && txtInput.value.trim() && !formalResultText.value) {
        requestFormalRewrite(currentSelectedTone);
      }
    });

    // Tone tabs
    toneTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        toneTabs.forEach((t) => {
          t.classList.remove('active');
          t.setAttribute('aria-selected', 'false');
        });
        tab.classList.add('active');
        tab.setAttribute('aria-selected', 'true');
        currentSelectedTone = tab.getAttribute('data-tone');
        requestFormalRewrite(currentSelectedTone);
      });
    });

    btnApplyFormal.addEventListener('click', () => {
      const rewritten = formalResultText.value.trim();
      if (rewritten) {
        txtInput.value = rewritten;
        nativeTranscriptCache = rewritten;
        updateWordStats();
        showToast('Polished message applied to canvas!');
      }
    });

    btnCopyFormal.addEventListener('click', () => {
      const rewritten = formalResultText.value.trim();
      if (rewritten) {
        navigator.clipboard.writeText(rewritten);
        showToast('Polished message copied!');
      }
    });

    // History Drawer Toggle
    btnToggleHistory.addEventListener('click', () => {
      historyDrawer.classList.remove('hidden');
      drawerBackdrop.classList.remove('hidden');
      historyDrawer.setAttribute('aria-hidden', 'false');
      loadHistory();
    });

    btnCloseHistory.addEventListener('click', () => {
      historyDrawer.classList.add('hidden');
      drawerBackdrop.classList.add('hidden');
      historyDrawer.setAttribute('aria-hidden', 'true');
    });

    drawerBackdrop.addEventListener('click', () => {
      historyDrawer.classList.add('hidden');
      drawerBackdrop.classList.add('hidden');
      historyDrawer.setAttribute('aria-hidden', 'true');
    });

    // History search
    historySearchInput.addEventListener('input', (e) => {
      const query = e.target.value.toLowerCase();
      const cards = historyItemsContainer.querySelectorAll('.history-card-item');
      cards.forEach((c) => {
        const text = c.querySelector('.history-card-text').textContent.toLowerCase();
        c.style.display = text.includes(query) ? '' : 'none';
      });
    });

    // Settings Modal
    btnOpenSettings.addEventListener('click', () => {
      settingsModal.classList.remove('hidden');
    });

    btnCloseSettings.addEventListener('click', () => {
      settingsModal.classList.add('hidden');
    });

    btnSaveSettings.addEventListener('click', () => {
      const style = prefOutputStyle.value;
      setStorage('vaakya_pref_style', style);
      handleScriptToggle(style);
      settingsModal.classList.add('hidden');
      showToast('Settings saved');
    });

    btnWipeData.addEventListener('click', async () => {
      if (confirm('Permanently wipe all stored transcripts and history?')) {
        try {
          const res = await fetch('/api/history');
          const data = await res.json();
          for (const item of (data.history || [])) {
            await fetch('/api/history/' + encodeURIComponent(item.id), { method: 'DELETE' });
          }
        } catch (e) {}
        txtInput.value = '';
        nativeTranscriptCache = '';
        updateWordStats();
        loadHistory();
        settingsModal.classList.add('hidden');
        showToast('All history wiped successfully');
      }
    });

    // Stop speaking
    btnStopTts.addEventListener('click', stopSpeaking);

    // Schemes explore trigger
    btnSubmitText.addEventListener('click', () => {
      processInputForSchemes(txtInput.value);
    });

    btnConfirmYes.addEventListener('click', fetchMatchingSchemes);
    btnConfirmEdit.addEventListener('click', () => {
      sectionConfirm.classList.add('hidden');
      txtInput.focus();
    });
    btnNewSearch.addEventListener('click', () => {
      sectionResults.classList.add('hidden');
      sectionConfirm.classList.add('hidden');
      txtInput.value = '';
      updateWordStats();
    });
    btnEmptyRetry.addEventListener('click', () => {
      sectionResults.classList.add('hidden');
      sectionConfirm.classList.add('hidden');
      txtInput.focus();
    });
  }

  // --- Bootstrap ---
  function init() {
    const savedLang = getStorage('vaakya_lang', 'te-IN');
    const savedStyle = getStorage('vaakya_pref_style', 'native');
    currentScriptStyle = savedStyle;
    prefOutputStyle.value = savedStyle;
    updateScriptButtons();

    applyLanguage(savedLang);
    initSpeechRecognition();
    setupEventListeners();
    updateWordStats();
    loadHistory();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
