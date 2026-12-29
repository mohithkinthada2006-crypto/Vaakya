/**
 * extension/content.js
 * Production-ready Content Script for Vaakya.
 * Supports:
 * - Mode 1: Dictation Mode (exact speech-to-text without rewrites)
 * - Mode 2: Formal Message Mode (AI message polishing, tone refinement, multi-language output)
 * - Modular Speech Recognition Provider architecture
 * - Unicode-safe Indic text insertion (Telugu, Hindi, English)
 * - Safe WhatsApp Web integration with active chat validation
 * - Green & White high-contrast modern floating UI (draggable, minimizable)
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
    isAmbiguousSend,
    splitTrailingSend,
    isRefinementCommand,
    extractFinalTranscripts,
    isEditable,
    getEditableRoot,
    createRestartRateLimiter,
    insertText,
    isWhatsAppWeb,
    isWhatsAppChatActive,
    getWhatsAppComposer,
    getWhatsAppChatName,
    TranscriptManager
  } = Helpers;

  // --- Tab State ---
  let enabled = false;
  let listening = false;
  let userWantsRecording = false; // Microphone is only ON when user clicks Start or FAB
  let lastTarget = null;
  let currentLang = 'te-IN'; // Default: Telugu
  let currentMode = 'dictation'; // 'dictation' | 'formal'
  let formalOutputLang = 'en'; // 'en' (Formal English), 'te' (Formal Telugu), 'same' (Keep as Spoken)
  let sendCommandEnabled = false; // Voice-send is OFF by default
  let isMinimized = false;

  // Transcript Manager instance (deduplication & separate interim/final buffers)
  const transcriptMgr = TranscriptManager ? new TranscriptManager() : {
    reset() {},
    onSessionStart() {},
    processResults() { return { newFinals: [], interim: '', fullFinal: '' }; },
    getFullText() { return ''; }
  };

  // Conversation & Refinement State for Formal Message Mode
  const conversationState = {
    originalTranscript: '',
    generatedMessage: '',
    previousMessages: [],
    version: 1,
    isEditing: false
  };

  // Duplicate transcript prevention tracker
  let lastProcessedTranscript = '';
  let lastProcessedTimestamp = 0;

  // Timing & Limiting
  let bubbleTimeout = null;
  let silenceTimer = null;
  const restartLimiter = createRestartRateLimiter ? createRestartRateLimiter(5, 10000) : null;

  // Local helper for localized strings
  function getI18nText(key) {
    const dict = (i18n && i18n[currentLang]) ? i18n[currentLang] : (i18n ? i18n['te-IN'] : {});
    return dict[key] || (i18n && i18n['en-IN'] ? i18n['en-IN'][key] : key);
  }

  // --- Load Initial Storage Settings BEFORE Speech Recognition Starts ---
  try {
    if (chrome && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get(['lang', 'sendCommand', 'mode', 'formalOutputLang'], function (result) {
        if (result && result.lang) {
          currentLang = normalizeLang ? normalizeLang(result.lang, 'te-IN') : result.lang;
        } else {
          currentLang = 'te-IN';
        }

        if (result && typeof result.sendCommand === 'boolean') {
          sendCommandEnabled = result.sendCommand;
        } else {
          sendCommandEnabled = false;
        }

        if (result && (result.mode === 'dictation' || result.mode === 'formal')) {
          currentMode = result.mode;
        }

        if (result && result.formalOutputLang) {
          formalOutputLang = result.formalOutputLang;
        }

        updateUI();
      });

      chrome.storage.onChanged.addListener(function (changes, area) {
        if (area === 'local') {
          let needsRestart = false;
          if (changes.lang && changes.lang.newValue) {
            const newLang = normalizeLang ? normalizeLang(changes.lang.newValue, 'te-IN') : changes.lang.newValue;
            if (newLang !== currentLang) {
              currentLang = newLang;
              needsRestart = true;
            }
          }
          if (changes.sendCommand && typeof changes.sendCommand.newValue === 'boolean') {
            sendCommandEnabled = changes.sendCommand.newValue;
          }
          if (changes.mode && changes.mode.newValue) {
            currentMode = changes.mode.newValue;
          }
          if (changes.formalOutputLang && changes.formalOutputLang.newValue) {
            formalOutputLang = changes.formalOutputLang.newValue;
          }

          if (needsRestart) {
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
        const root = getEditableRoot ? getEditableRoot(targetNode) : targetNode;
        if (root && isEditable && isEditable(root)) {
          lastTarget = root;
        }
      } catch (e) {
        console.warn('[Vaakya] focusin tracking error:', e);
      }
    },
    true
  );

  // --- Modular Speech Recognition Architecture ---
  class WebSpeechProvider {
    constructor() {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      this.isSupported = Boolean(SR);
      this.recognition = null;
      this.SR = SR;
    }

    createInstance(callbacks) {
      if (!this.isSupported) return null;
      try {
        const rec = new this.SR();
        rec.continuous = true;
        rec.interimResults = true;
        rec.maxAlternatives = 1;

        rec.onstart = callbacks.onStart;
        rec.onresult = callbacks.onResult;
        rec.onerror = callbacks.onError;
        rec.onend = callbacks.onEnd;

        this.recognition = rec;
        return rec;
      } catch (e) {
        console.warn('[Vaakya] SpeechProvider init error:', e);
        return null;
      }
    }

    start(lang) {
      if (!this.recognition) return;
      this.recognition.lang = lang;
      this.recognition.start();
    }

    stop() {
      if (this.recognition) {
        try {
          this.recognition.stop();
        } catch (e) {}
      }
    }

    abort() {
      if (this.recognition) {
        try {
          this.recognition.abort();
        } catch (e) {}
        this.recognition = null;
      }
    }
  }

  const speechProvider = new WebSpeechProvider();
  const isSupported = speechProvider.isSupported;

  // --- Shadow DOM Floating Widget (Green & White Theme) ---
  let host = null;
  let shadow = null;
  let widgetContainer = null;
  let micBtn = null;
  let statusBadge = null;
  let statusText = null;
  let modeToggleBtn = null;
  let langSelectEl = null;
  let voiceSendPill = null;
  let cardBox = null;
  let transcriptBox = null;
  let formalBox = null;
  let formalTextarea = null;
  let formalControlsRow = null;
  let outputLangSelect = null;
  let confirmModal = null;
  let pendingSendText = '';

  function createFloatingUI() {
    try {
      if (host) return;

      host = document.createElement('vaakya-host');
      host.style.all = 'initial';
      host.style.position = 'fixed';
      host.style.bottom = '24px';
      host.style.right = '24px';
      host.style.zIndex = '2147483647';
      host.style.pointerEvents = 'none';

      shadow = host.attachShadow({ mode: 'closed' });

      const style = document.createElement('style');
      style.textContent = `
        :host { all: initial; }
        .vaakya-wrap {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 10px;
          pointer-events: auto;
          font-family: "Noto Sans Telugu", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          user-select: none;
        }

        /* Card container (Green & White Theme) */
        .vaakya-card {
          width: 360px;
          max-width: calc(100vw - 32px);
          background: #ffffff;
          border: 2px solid #86efac;
          border-radius: 16px;
          box-shadow: 0 10px 25px -5px rgba(22, 101, 52, 0.2), 0 8px 10px -6px rgba(22, 101, 52, 0.1);
          padding: 14px 16px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          color: #14532d;
          box-sizing: border-box;
          transition: transform 0.2s ease, opacity 0.2s ease;
        }

        .vaakya-card.minimized {
          display: none;
        }

        /* Header */
        .card-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid #dcfce7;
          padding-bottom: 8px;
          cursor: move;
        }
        .brand-title {
          font-size: 17px;
          font-weight: 800;
          color: #15803d;
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .btn-icon-sm {
          background: #f0fdf4;
          border: 1px solid #bbf7d0;
          color: #166534;
          border-radius: 8px;
          padding: 4px 8px;
          font-size: 13px;
          cursor: pointer;
          font-weight: 700;
        }
        .btn-icon-sm:hover {
          background: #dcfce7;
        }

        /* Mode & Language Selector Row */
        .controls-row {
          display: flex;
          gap: 8px;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
        }
        .mode-toggle-group {
          display: flex;
          background: #f0fdf4;
          border: 1px solid #bbf7d0;
          border-radius: 20px;
          padding: 2px;
        }
        .mode-btn {
          background: none;
          border: none;
          font-size: 13px;
          font-weight: 700;
          color: #166534;
          padding: 5px 12px;
          border-radius: 18px;
          cursor: pointer;
          transition: background 0.15s ease, color 0.15s ease;
        }
        .mode-btn.active {
          background: #16a34a;
          color: #ffffff;
        }

        .select-sm {
          background: #ffffff;
          border: 1px solid #86efac;
          border-radius: 8px;
          color: #166534;
          font-size: 13px;
          font-weight: 700;
          padding: 4px 8px;
          cursor: pointer;
          outline: none;
        }

        /* Recording Control Bar (Explicit Mic Status & Action) */
        .rec-control-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: #f0fdf4;
          border: 1px solid #bbf7d0;
          border-radius: 10px;
          padding: 8px 12px;
          gap: 10px;
        }
        .rec-status-indicator {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 13px;
          font-weight: 800;
          color: #166534;
        }
        .rec-status-indicator.recording {
          color: #dc2626;
        }
        .btn-rec-toggle {
          background: #16a34a;
          color: #ffffff;
          border: none;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 800;
          padding: 6px 14px;
          cursor: pointer;
          transition: background 0.15s ease;
          outline: none;
        }
        .btn-rec-toggle:hover {
          background: #15803d;
        }
        .btn-rec-toggle.recording {
          background: #dc2626;
        }
        .btn-rec-toggle.recording:hover {
          background: #b91c1c;
        }

        /* Send Confirmation Modal Overlay */
        .confirm-modal-overlay {
          position: absolute;
          inset: 0;
          background: rgba(0, 0, 0, 0.5);
          border-radius: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 100;
          padding: 16px;
          box-sizing: border-box;
        }
        .confirm-modal-card {
          background: #ffffff;
          border: 2px solid #16a34a;
          border-radius: 12px;
          padding: 14px;
          width: 100%;
          box-shadow: 0 10px 25px rgba(0,0,0,0.25);
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .confirm-modal-title {
          font-size: 14px;
          font-weight: 800;
          color: #15803d;
          border-bottom: 1px solid #dcfce7;
          padding-bottom: 6px;
        }
        .confirm-modal-field {
          font-size: 13px;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .confirm-modal-label {
          font-size: 11px;
          font-weight: 800;
          color: #4b5563;
          text-transform: uppercase;
        }
        .confirm-modal-chat {
          font-weight: 800;
          color: #111827;
        }
        .confirm-modal-msg {
          background: #f9fafb;
          border: 1px solid #e5e7eb;
          border-radius: 6px;
          padding: 6px 8px;
          font-size: 13px;
          color: #1f2937;
          max-height: 80px;
          overflow-y: auto;
          line-height: 1.4;
        }
        .confirm-modal-actions {
          display: flex;
          gap: 8px;
          justify-content: flex-end;
        }
        .btn-modal-cancel {
          background: #f3f4f6;
          border: 1px solid #d1d5db;
          color: #374151;
          border-radius: 6px;
          padding: 6px 12px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }
        .btn-modal-cancel:hover {
          background: #e5e7eb;
        }
        .btn-modal-confirm {
          background: #16a34a;
          border: none;
          color: #ffffff;
          border-radius: 6px;
          padding: 6px 14px;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
        }
        .btn-modal-confirm:hover {
          background: #15803d;
        }

        /* Status and Live Indicator */
        .status-strip {
          font-size: 14px;
          font-weight: 600;
          color: #166534;
          background: #f0fdf4;
          border-left: 4px solid #22c55e;
          padding: 6px 10px;
          border-radius: 4px;
          word-break: break-word;
          line-height: 1.4;
        }
        .status-strip.error {
          border-left-color: #ef4444;
          background: #fef2f2;
          color: #991b1b;
        }
        .status-strip.rewriting {
          border-left-color: #3b82f6;
          background: #eff6ff;
          color: #1e40af;
        }

        /* Message Preview Boxes */
        .box-title {
          font-size: 12px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: #15803d;
          margin-bottom: 4px;
        }
        .transcript-text {
          font-size: 16px;
          line-height: 1.4;
          color: #1f2937;
          background: #f9fafb;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 8px 10px;
          min-height: 40px;
          max-height: 120px;
          overflow-y: auto;
          word-break: break-word;
        }

        .formal-container {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .formal-textarea {
          width: 100%;
          min-height: 70px;
          max-height: 150px;
          font-size: 16px;
          line-height: 1.4;
          color: #14532d;
          background: #f0fdf4;
          border: 2px solid #86efac;
          border-radius: 8px;
          padding: 8px 10px;
          box-sizing: border-box;
          font-family: inherit;
          resize: vertical;
          outline: none;
        }
        .formal-textarea:focus {
          border-color: #16a34a;
        }

        /* Action Buttons Row */
        .action-buttons-row {
          display: flex;
          gap: 8px;
          align-items: center;
          justify-content: flex-end;
          flex-wrap: wrap;
        }
        .btn-action {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 6px 14px;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          border: 1px solid transparent;
          transition: all 0.15s ease;
        }
        .btn-action.primary {
          background: #16a34a;
          color: #ffffff;
        }
        .btn-action.primary:hover {
          background: #15803d;
        }
        .btn-action.secondary {
          background: #f0fdf4;
          color: #166534;
          border-color: #bbf7d0;
        }
        .btn-action.secondary:hover {
          background: #dcfce7;
        }

        /* Voice-send Pill */
        .voice-send-pill {
          font-size: 12px;
          font-weight: 700;
          padding: 4px 10px;
          border-radius: 14px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          border: 1px solid #bbf7d0;
          background: #f0fdf4;
          color: #166534;
        }
        .voice-send-pill.on {
          background: #dcfce7;
          border-color: #4ade80;
          color: #15803d;
        }

        /* Large Floating Mic Button */
        .mic-fab-wrap {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .vaakya-mic-fab {
          width: 60px;
          height: 60px;
          border-radius: 50%;
          background: #16a34a;
          color: #ffffff;
          border: 3px solid #ffffff;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 16px rgba(22, 101, 52, 0.35);
          transition: transform 0.15s ease, background-color 0.2s ease;
          outline: none;
        }
        .vaakya-mic-fab:hover {
          transform: scale(1.07);
          background-color: #15803d;
        }
        .vaakya-mic-fab.listening {
          background-color: #dc2626;
          border-color: #fca5a5;
          animation: vaakya-pulse 1.3s infinite;
        }
        .mic-icon-svg {
          width: 28px;
          height: 28px;
          fill: currentColor;
        }

        @keyframes vaakya-pulse {
          0% { box-shadow: 0 0 0 0 rgba(220, 38, 38, 0.7); }
          70% { box-shadow: 0 0 0 18px rgba(220, 38, 38, 0); }
          100% { box-shadow: 0 0 0 0 rgba(220, 38, 38, 0); }
        }
      `;

      widgetContainer = document.createElement('div');
      widgetContainer.className = 'vaakya-wrap';

      // --- Build Card ---
      cardBox = document.createElement('div');
      cardBox.className = 'vaakya-card';

      // Header
      const header = document.createElement('div');
      header.className = 'card-header';
      header.innerHTML = `
        <span class="brand-title">🎙️ వాక్య (Vaakya)</span>
        <div style="display: flex; gap: 6px;">
          <button type="button" class="btn-icon-sm" id="btn-minimize" title="Minimize">—</button>
        </div>
      `;

      // Controls row
      const controls = document.createElement('div');
      controls.className = 'controls-row';

      const modeGroup = document.createElement('div');
      modeGroup.className = 'mode-toggle-group';
      modeGroup.innerHTML = `
        <button type="button" class="mode-btn ${currentMode === 'dictation' ? 'active' : ''}" id="mode-dictation">డిక్టేషన్</button>
        <button type="button" class="mode-btn ${currentMode === 'formal' ? 'active' : ''}" id="mode-formal">ఫార్మల్</button>
      `;

      const langSelect = document.createElement('select');
      langSelect.className = 'select-sm';
      langSelect.id = 'ui-lang-select';
      langSelect.innerHTML = `
        <option value="te-IN" ${currentLang === 'te-IN' ? 'selected' : ''}>తెలుగు (te-IN)</option>
        <option value="hi-IN" ${currentLang === 'hi-IN' ? 'selected' : ''}>हिन्दी (hi-IN)</option>
        <option value="en-IN" ${currentLang === 'en-IN' ? 'selected' : ''}>English (en-IN)</option>
      `;
      langSelectEl = langSelect;

      controls.appendChild(modeGroup);
      controls.appendChild(langSelect);

      // Recording Control Bar (Explicit Mic Status & Action)
      const recBar = document.createElement('div');
      recBar.className = 'rec-control-bar';
      recBar.innerHTML = `
        <div class="rec-status-indicator" id="rec-status-indicator">
          <span class="rec-dot" id="rec-dot">⚪</span>
          <span class="rec-label" id="rec-label">మైక్: ఆఫ్ (Mic: OFF)</span>
        </div>
        <button type="button" class="btn-rec-toggle" id="btn-rec-toggle">▶ రికార్డింగ్ ప్రారంభించు (Start)</button>
      `;

      // Status Strip
      statusBadge = document.createElement('div');
      statusBadge.className = 'status-strip';
      statusText = document.createElement('span');
      statusBadge.appendChild(statusText);

      // Spoken Transcript Section
      const transcriptSection = document.createElement('div');
      transcriptSection.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
          <div class="box-title" style="margin:0;">మాటలు (Spoken Speech)</div>
          <button type="button" class="btn-icon-sm" style="font-size:11px; padding:2px 8px;" id="btn-clear-transcript" title="Clear Text">🗑️ క్లియర్</button>
        </div>
      `;
      transcriptBox = document.createElement('div');
      transcriptBox.className = 'transcript-text';
      transcriptBox.textContent = getI18nText('idle');
      transcriptSection.appendChild(transcriptBox);

      // Formal Message Section (visible in Formal Mode)
      formalBox = document.createElement('div');
      formalBox.className = 'formal-container';
      formalBox.style.display = currentMode === 'formal' ? 'flex' : 'none';

      formalControlsRow = document.createElement('div');
      formalControlsRow.className = 'controls-row';
      formalControlsRow.innerHTML = `
        <div class="box-title" style="margin:0;">ఫార్మల్ సందేశం (Formal Message)</div>
        <select class="select-sm" id="ui-formal-lang">
          <option value="en" ${formalOutputLang === 'en' ? 'selected' : ''}>Formal English</option>
          <option value="te" ${formalOutputLang === 'te' ? 'selected' : ''}>Formal తెలుగు</option>
          <option value="same" ${formalOutputLang === 'same' ? 'selected' : ''}>Keep as Spoken</option>
        </select>
      `;
      outputLangSelect = formalControlsRow.querySelector('#ui-formal-lang');

      formalTextarea = document.createElement('textarea');
      formalTextarea.className = 'formal-textarea';
      formalTextarea.placeholder = 'Generated formal message will appear here... You can edit directly before sending.';

      const actionsRow = document.createElement('div');
      actionsRow.className = 'action-buttons-row';
      actionsRow.innerHTML = `
        <button type="button" class="btn-action secondary" id="btn-clear-formal">🗑️ Clear</button>
        <button type="button" class="btn-action secondary" id="btn-copy">📋 కాపీ</button>
        <button type="button" class="btn-action secondary" id="btn-retry">🔄 Retry</button>
        <button type="button" class="btn-action primary" id="btn-send">📤 Send</button>
      `;

      formalBox.appendChild(formalControlsRow);
      formalBox.appendChild(formalTextarea);
      formalBox.appendChild(actionsRow);

      // Footer Row inside Card: Voice-send toggle pill
      const footerRow = document.createElement('div');
      footerRow.className = 'controls-row';
      voiceSendPill = document.createElement('span');
      voiceSendPill.className = `voice-send-pill ${sendCommandEnabled ? 'on' : ''}`;
      voiceSendPill.textContent = sendCommandEnabled ? '🗣️ Voice Send: ON' : '🗣️ Voice Send: OFF (Safe)';
      voiceSendPill.title = "Click to toggle 'send' voice command";
      footerRow.appendChild(voiceSendPill);

      // Send Confirmation Modal (Inside Card)
      confirmModal = document.createElement('div');
      confirmModal.className = 'confirm-modal-overlay';
      confirmModal.style.display = 'none';
      confirmModal.innerHTML = `
        <div class="confirm-modal-card">
          <div class="confirm-modal-title">📤 పంపడం ధృవీకరించండి (Confirm Send)</div>
          <div class="confirm-modal-field">
            <span class="confirm-modal-label">లక్ష్యం (Chat):</span>
            <span class="confirm-modal-chat" id="confirm-chat-name">Active Conversation</span>
          </div>
          <div class="confirm-modal-field">
            <span class="confirm-modal-label">సందేశం (Message):</span>
            <div class="confirm-modal-msg" id="confirm-msg-preview"></div>
          </div>
          <div class="confirm-modal-actions">
            <button type="button" class="btn-modal-cancel" id="btn-confirm-cancel">❌ రద్దు (Cancel)</button>
            <button type="button" class="btn-modal-confirm" id="btn-confirm-send">✅ పంపు (Confirm & Send)</button>
          </div>
        </div>
      `;

      cardBox.appendChild(header);
      cardBox.appendChild(controls);
      cardBox.appendChild(recBar);
      cardBox.appendChild(statusBadge);
      cardBox.appendChild(transcriptSection);
      cardBox.appendChild(formalBox);
      cardBox.appendChild(footerRow);
      cardBox.appendChild(confirmModal);

      // --- Floating Mic FAB ---
      const micWrap = document.createElement('div');
      micWrap.className = 'mic-fab-wrap';

      micBtn = document.createElement('button');
      micBtn.className = 'vaakya-mic-fab';
      micBtn.setAttribute('type', 'button');
      micBtn.setAttribute('aria-label', 'Toggle Vaakya Speech Assistant');
      micBtn.title = 'Vaakya Assistant (Alt+Shift+V)';
      micBtn.innerHTML = `
        <svg class="mic-icon-svg" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/>
          <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/>
        </svg>
      `;

      micWrap.appendChild(micBtn);

      widgetContainer.appendChild(cardBox);
      widgetContainer.appendChild(micWrap);

      shadow.appendChild(style);
      shadow.appendChild(widgetContainer);
      document.documentElement.appendChild(host);

      // --- Event Wiring Inside Shadow DOM ---
      micBtn.addEventListener('click', toggleRecording);

      const btnRecToggle = recBar.querySelector('#btn-rec-toggle');
      btnRecToggle.addEventListener('click', toggleRecording);

      const btnClearTranscript = transcriptSection.querySelector('#btn-clear-transcript');
      if (btnClearTranscript) {
        btnClearTranscript.addEventListener('click', clearAll);
      }

      const btnClearFormal = actionsRow.querySelector('#btn-clear-formal');
      if (btnClearFormal) {
        btnClearFormal.addEventListener('click', clearAll);
      }

      const btnMinimize = header.querySelector('#btn-minimize');
      btnMinimize.addEventListener('click', () => {
        isMinimized = !isMinimized;
        if (isMinimized && (listening || userWantsRecording)) {
          stopRecording();
        }
        cardBox.classList.toggle('minimized', isMinimized);
        btnMinimize.textContent = isMinimized ? '□' : '—';
      });

      // Send Confirmation Modal buttons
      const btnModalCancel = confirmModal.querySelector('#btn-confirm-cancel');
      const btnModalConfirm = confirmModal.querySelector('#btn-confirm-send');

      btnModalCancel.addEventListener('click', () => {
        confirmModal.style.display = 'none';
        pendingSendText = '';
        showStatus('పంపడం రద్దు చేయబడింది (Send cancelled)', 'normal', 3000);
      });

      btnModalConfirm.addEventListener('click', () => {
        confirmModal.style.display = 'none';
        const msg = pendingSendText;
        pendingSendText = '';
        if (msg) {
          executeSendAction();
        }
      });

      // Mode toggling
      const btnModeDictation = modeGroup.querySelector('#mode-dictation');
      const btnModeFormal = modeGroup.querySelector('#mode-formal');

      btnModeDictation.addEventListener('click', () => {
        setMode('dictation');
      });
      btnModeFormal.addEventListener('click', () => {
        setMode('formal');
      });

      // Language selection
      langSelectEl.addEventListener('change', (e) => {
        const selected = normalizeLang(e.target.value, 'te-IN');
        currentLang = selected;
        if (chrome && chrome.storage && chrome.storage.local) {
          chrome.storage.local.set({ lang: currentLang });
        }
        restartRecognitionWithNewLang();
      });

      // Formal Output Language selection
      if (outputLangSelect) {
        outputLangSelect.addEventListener('change', (e) => {
          formalOutputLang = e.target.value;
          if (chrome && chrome.storage && chrome.storage.local) {
            chrome.storage.local.set({ formalOutputLang });
          }
          if (conversationState.originalTranscript) {
            requestFormalRewrite(conversationState.originalTranscript);
          }
        });
      }

      // Voice Send Pill Toggle
      voiceSendPill.addEventListener('click', () => {
        sendCommandEnabled = !sendCommandEnabled;
        if (chrome && chrome.storage && chrome.storage.local) {
          chrome.storage.local.set({ sendCommand: sendCommandEnabled });
        }
        updateUI();
      });

      // Action Buttons
      const btnCopy = actionsRow.querySelector('#btn-copy');
      const btnRetry = actionsRow.querySelector('#btn-retry');
      const btnSend = actionsRow.querySelector('#btn-send');

      btnCopy.addEventListener('click', () => {
        const textToCopy = formalTextarea.value || conversationState.originalTranscript;
        if (textToCopy) {
          navigator.clipboard.writeText(textToCopy).then(() => {
            showStatus(getI18nText('copied'), 'rewriting', 2500);
          });
        }
      });

      btnRetry.addEventListener('click', () => {
        if (conversationState.originalTranscript) {
          requestFormalRewrite(conversationState.originalTranscript, 'Provide an alternative version.');
        }
      });

      btnSend.addEventListener('click', () => {
        const textToSend = formalTextarea.value || conversationState.originalTranscript;
        if (textToSend) {
          sendFormalMessageToPage(textToSend);
        }
      });

      // Editable formal textarea synchronization
      formalTextarea.addEventListener('input', () => {
        conversationState.generatedMessage = formalTextarea.value;
      });

      // --- Make Card Draggable on Page ---
      makeDraggable(header, host);
    } catch (err) {
      console.warn('[Vaakya] createFloatingUI error:', err);
    }
  }

  function setMode(mode) {
    currentMode = mode;
    if (chrome && chrome.storage && chrome.storage.local) {
      chrome.storage.local.set({ mode: currentMode });
    }
    updateUI();
  }

  function makeDraggable(handle, targetEl) {
    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let initialRight = 24;
    let initialBottom = 24;

    handle.addEventListener('mousedown', (e) => {
      isDragging = true;
      startX = e.clientX;
      startY = e.clientY;
      const rect = targetEl.getBoundingClientRect();
      initialRight = window.innerWidth - rect.right;
      initialBottom = window.innerHeight - rect.bottom;
      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
      e.preventDefault();
    });

    function onMouseMove(e) {
      if (!isDragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      targetEl.style.right = `${Math.max(10, initialRight - dx)}px`;
      targetEl.style.bottom = `${Math.max(10, initialBottom - dy)}px`;
    }

    function onMouseUp() {
      isDragging = false;
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    }
  }

  function showStatus(text, type = 'normal', durationMs = 0) {
    if (!statusBadge || !statusText) return;
    statusText.textContent = text;
    statusBadge.className = 'status-strip ' + (type === 'error' ? 'error' : type === 'rewriting' ? 'rewriting' : '');

    if (durationMs > 0) {
      if (bubbleTimeout) clearTimeout(bubbleTimeout);
      bubbleTimeout = setTimeout(() => {
        updateUI();
      }, durationMs);
    }
  }

  function updateUI() {
    createFloatingUI();

    if (langSelectEl) langSelectEl.value = currentLang;

    if (voiceSendPill) {
      voiceSendPill.className = `voice-send-pill ${sendCommandEnabled ? 'on' : ''}`;
      voiceSendPill.textContent = sendCommandEnabled ? '🗣️ Voice Send: ON' : '🗣️ Voice Send: OFF';
    }

    if (cardBox) {
      const modeBtnDict = cardBox.querySelector('#mode-dictation');
      const modeBtnFormal = cardBox.querySelector('#mode-formal');
      if (modeBtnDict) modeBtnDict.className = `mode-btn ${currentMode === 'dictation' ? 'active' : ''}`;
      if (modeBtnFormal) modeBtnFormal.className = `mode-btn ${currentMode === 'formal' ? 'active' : ''}`;

      if (formalBox) {
        formalBox.style.display = currentMode === 'formal' ? 'flex' : 'none';
      }

      // Update Recording Controls Bar
      const recIndicator = cardBox.querySelector('#rec-status-indicator');
      const recDot = cardBox.querySelector('#rec-dot');
      const recLabel = cardBox.querySelector('#rec-label');
      const btnRecToggle = cardBox.querySelector('#btn-rec-toggle');

      const langName = currentLang === 'te-IN' ? 'తెలుగు' : currentLang === 'hi-IN' ? 'हिन्दी' : 'English';

      if (listening) {
        if (recIndicator) recIndicator.className = 'rec-status-indicator recording';
        if (recDot) recDot.textContent = '🔴';
        if (recLabel) recLabel.textContent = `మైక్: రికార్డింగ్ (${langName})`;
        if (btnRecToggle) {
          btnRecToggle.className = 'btn-rec-toggle recording';
          btnRecToggle.textContent = '⏹ మైక్ ఆఫ్ (Stop)';
        }
      } else {
        if (recIndicator) recIndicator.className = 'rec-status-indicator';
        if (recDot) recDot.textContent = '⚪';
        if (recLabel) recLabel.textContent = 'మైక్: ఆఫ్ (Mic: OFF)';
        if (btnRecToggle) {
          btnRecToggle.className = 'btn-rec-toggle';
          btnRecToggle.textContent = '▶ రికార్డింగ్ ప్రారంభించు (Start)';
        }
      }
    }

    if (micBtn) {
      if (listening) {
        micBtn.classList.add('listening');
      } else {
        micBtn.classList.remove('listening');
      }
    }

    if (listening) {
      showStatus(getI18nText('listening'));
    } else if (enabled) {
      showStatus(getI18nText('idle'));
    } else {
      showStatus(getI18nText('dictationOff'));
    }
  }

  function startSilenceTimer() {
    stopSilenceTimer();
    silenceTimer = setTimeout(() => {
      if (listening) {
        showStatus(getI18nText('noSpeechWarning'), 'error', 6000);
      }
    }, 8000);
  }

  function stopSilenceTimer() {
    if (silenceTimer) {
      clearTimeout(silenceTimer);
      silenceTimer = null;
    }
  }

  // --- Recognition Lifecycle ---
  function initRecognition() {
    const rec = speechProvider.createInstance({
      onStart: function () {
        listening = true;
        transcriptMgr.onSessionStart();
        updateUI();
        startSilenceTimer();
      },
      onResult: function (event) {
        stopSilenceTimer();
        startSilenceTimer();

        const { newFinals, interim, fullFinal } = transcriptMgr.processResults(event.results, event.resultIndex);

        if (newFinals.length > 0) {
          newFinals.forEach(function (transcript) {
            handleFinalTranscript(transcript);
          });
        }

        if (transcriptBox) {
          if (interim) {
            transcriptBox.textContent = (fullFinal ? fullFinal + ' ' : '') + interim;
          } else if (fullFinal) {
            transcriptBox.textContent = fullFinal;
          }
        }
      },
      onError: function (event) {
        stopSilenceTimer();

        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          userWantsRecording = false;
          enabled = false;
          listening = false;
          showStatus(getI18nText('micBlocked'), 'error', 8000);
          updateUI();
          return;
        }

        if (event.error === 'audio-capture') {
          userWantsRecording = false;
          enabled = false;
          listening = false;
          showStatus(getI18nText('noMic'), 'error', 6000);
          updateUI();
          return;
        }

        if (event.error === 'no-speech') {
          return;
        }

        if (event.error === 'network') {
          showStatus(getI18nText('networkErr'), 'error', 4000);
          return;
        }

        if (event.error === 'aborted') {
          return;
        }

        showStatus(`Error: ${event.error}`, 'error', 4000);
      },
      onEnd: function () {
        listening = false;
        stopSilenceTimer();
        updateUI();

        // Only restart if the user intentionally activated recording, widget is enabled, and tab is not hidden
        if (userWantsRecording && enabled && !document.hidden) {
          if (restartLimiter && !restartLimiter.canRestart()) {
            userWantsRecording = false;
            showStatus(getI18nText('rateLimitStopped'), 'error', 6000);
            updateUI();
            return;
          }

          setTimeout(function () {
            if (userWantsRecording && enabled && !listening && !document.hidden) {
              startRecognition();
            }
          }, 300);
        }
      }
    });

    return rec;
  }

  function startRecognition() {
    if (!isSupported) {
      createFloatingUI();
      showStatus(getI18nText('unsupported'), 'error', 6000);
      return;
    }

    const rec = initRecognition();
    if (!rec) return;

    try {
      speechProvider.start(currentLang);
    } catch (e) {
      try {
        speechProvider.abort();
        setTimeout(() => {
          if (userWantsRecording && enabled && !document.hidden) {
            const fresh = initRecognition();
            if (fresh) speechProvider.start(currentLang);
          }
        }, 150);
      } catch (inner) {}
    }
  }

  function stopRecognition() {
    stopSilenceTimer();
    speechProvider.stop();
    listening = false;
    updateUI();
  }

  function startRecording() {
    userWantsRecording = true;
    transcriptMgr.reset();
    startRecognition();
  }

  function stopRecording() {
    userWantsRecording = false;
    stopRecognition();
  }

  function toggleRecording() {
    if (listening || userWantsRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  }

  function restartRecognitionWithNewLang() {
    stopSilenceTimer();
    speechProvider.abort();
    listening = false;
    updateUI();

    if (userWantsRecording && enabled && !document.hidden) {
      setTimeout(function () {
        if (userWantsRecording && enabled && !listening && !document.hidden) {
          startRecognition();
        }
      }, 300);
    }
  }

  function clearAll() {
    transcriptMgr.reset();
    if (transcriptBox) transcriptBox.textContent = getI18nText('idle');
    if (formalTextarea) formalTextarea.value = '';
    conversationState.originalTranscript = '';
    conversationState.generatedMessage = '';

    if (lastTarget && isEditable && isEditable(lastTarget)) {
      try {
        if (lastTarget.value !== undefined) {
          lastTarget.value = '';
          lastTarget.dispatchEvent(new Event('input', { bubbles: true }));
        } else {
          lastTarget.textContent = '';
          lastTarget.dispatchEvent(new InputEvent('input', { bubbles: true }));
        }
      } catch (e) {}
    }
    showStatus('క్లియర్ చేయబడింది (Cleared)', 'normal', 2000);
  }

  function showSendConfirmationDialog(text) {
    if (!confirmModal) return;
    pendingSendText = text;

    const chatEl = confirmModal.querySelector('#confirm-chat-name');
    const msgEl = confirmModal.querySelector('#confirm-msg-preview');

    if (chatEl) {
      const waName = getWhatsAppChatName ? getWhatsAppChatName(document) : null;
      chatEl.textContent = waName || (isWhatsAppWeb(window.location.href) ? 'WhatsApp Conversation' : 'Active Input Target');
    }
    if (msgEl) {
      const currentTargetVal = lastTarget ? (lastTarget.value !== undefined ? lastTarget.value : lastTarget.textContent) : '';
      msgEl.textContent = text || currentTargetVal || '(Message ready to send)';
    }

    confirmModal.style.display = 'flex';
  }

  // --- Tab & Window Lifecycle Protections ---
  // Immediately stop microphone on tab switch or page unload
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && (listening || userWantsRecording)) {
      stopRecording();
      showStatus('ట్యాబ్ మారింది: మైక్ ఆపబడింది (Recording stopped)', 'normal', 3000);
    }
  });

  window.addEventListener('pagehide', function () {
    if (listening || userWantsRecording) {
      stopRecording();
    }
  });

  window.addEventListener('beforeunload', function () {
    if (listening || userWantsRecording) {
      stopRecording();
    }
  });

  // --- Processing Pipeline ---
  /**
   * Unified pipeline for both live speech recognition and test hooks.
   * Dispatches according to active mode: Dictation vs Formal Message Mode.
   * @param {string} text
   */
  async function handleFinalTranscript(text) {
    if (!text || typeof text !== 'string') return;
    const trimmed = text.trim();
    if (!trimmed) return;

    // Duplicate transcript prevention (ignore identical final results within 500ms)
    const now = Date.now();
    if (trimmed === lastProcessedTranscript && now - lastProcessedTimestamp < 500) {
      return;
    }
    lastProcessedTranscript = trimmed;
    lastProcessedTimestamp = now;

    // Display transcript in the UI
    if (transcriptBox) {
      transcriptBox.textContent = trimmed;
    }

    // MODE 2: FORMAL MESSAGE MODE
    if (currentMode === 'formal') {
      await handleFormalMessageMode(trimmed);
      return;
    }

    // MODE 1: DICTATION MODE
    handleDictationMode(trimmed);
  }

  /**
   * Mode 1: Dictation Mode
   * Exact speech-to-text without rewrites, preserving all Indic scripts and punctuation.
   */
  function handleDictationMode(text) {
    showStatus(`Heard (${currentLang}): "${text}"`, 'normal', 3000);

    let bodyText = text;
    let shouldSend = false;

    // Voice send command processing if enabled
    if (sendCommandEnabled && splitTrailingSend) {
      const splitResult = splitTrailingSend(text);
      bodyText = splitResult.body;
      shouldSend = splitResult.send;
    }

    // Insert body text into target
    if (bodyText && bodyText.length > 0) {
      insertIntoActiveTarget(bodyText);
    }

    // Trigger confirmation dialog only if voice-send is explicitly enabled and command detected
    if (shouldSend && sendCommandEnabled) {
      showSendConfirmationDialog(bodyText || text);
    }
  }

  /**
   * Mode 2: Formal Message Mode
   * Polishes natural speech into a respectful formal message.
   * Supports voice refinement commands ("Chinnaga cheyyi", "Inka polite ga", etc.)
   */
  async function handleFormalMessageMode(text) {
    conversationState.originalTranscript = text;

    // Check if this is a voice refinement command on an existing message
    const ref = isRefinementCommand ? isRefinementCommand(text) : { isRefinement: false };
    if (ref.isRefinement && conversationState.generatedMessage) {
      showStatus(`Refining: "${ref.raw}"...`, 'rewriting');
      if (ref.outputLang) {
        formalOutputLang = ref.outputLang;
        if (outputLangSelect) outputLangSelect.value = formalOutputLang;
      }
      await requestFormalRewrite(conversationState.originalTranscript, ref.instruction, conversationState.generatedMessage);
      return;
    }

    // Standard formal rewrite
    showStatus(getI18nText('rewriting'), 'rewriting');
    await requestFormalRewrite(text);
  }

  /**
   * Sends rewrite request to backend /api/rewrite endpoint
   */
  async function requestFormalRewrite(transcript, instruction = '', currentMessage = '') {
    try {
      const response = await fetch('http://localhost:3000/api/rewrite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript,
          sourceLanguage: currentLang,
          outputLanguage: formalOutputLang,
          mode: 'formal',
          instruction,
          currentMessage
        })
      });

      if (!response.ok) {
        throw new Error(`Server returned HTTP ${response.status}`);
      }

      const data = await response.json();
      const finalMsg = data.message || transcript;

      // Update state
      if (conversationState.generatedMessage) {
        conversationState.previousMessages.push(conversationState.generatedMessage);
      }
      conversationState.generatedMessage = finalMsg;
      conversationState.version++;

      // Update textarea in card
      if (formalTextarea) {
        formalTextarea.value = finalMsg;
      }

      if (data.aiUsed) {
        showStatus('Formal message generated. Review or send.', 'normal', 4000);
      } else {
        showStatus(data.error || getI18nText('aiUnavailableNotice'), 'error', 5000);
      }
    } catch (err) {
      console.warn('[Vaakya] Backend rewrite request failed:', err.message);
      conversationState.generatedMessage = transcript;
      if (formalTextarea) formalTextarea.value = transcript;
      showStatus(getI18nText('aiUnavailableNotice'), 'error', 4000);
    }
  }

  /**
   * Inserts text into target input or WhatsApp composer
   */
  function insertIntoActiveTarget(text) {
    // If WhatsApp Web, prefer the WhatsApp composer
    if (isWhatsAppWeb(window.location.href)) {
      const waComposer = getWhatsAppComposer(document);
      if (waComposer) {
        lastTarget = waComposer;
      }
    }

    if (!lastTarget || !document.contains(lastTarget)) {
      const active = document.activeElement;
      if (active && isEditable && isEditable(active)) {
        lastTarget = active;
      }
    }

    if (lastTarget && document.contains(lastTarget)) {
      const inserted = insertText ? insertText(lastTarget, text) : false;
      if (!inserted) {
        showStatus(getI18nText('couldNotType'), 'error', 4000);
      }
    } else {
      showStatus(`${getI18nText('clickFirst')} ("${text}")`, 'normal', 6000);
    }
  }

  function sendFormalMessageToPage(text) {
    insertIntoActiveTarget(text);
    setTimeout(() => {
      executeSendAction();
    }, 250);
  }

  /**
   * Executes send action with WhatsApp chat validation and fallback
   */
  function executeSendAction() {
    const isWA = isWhatsAppWeb(window.location.href);

    // Safety check for WhatsApp Web: verify active conversation is open
    if (isWA) {
      if (!isWhatsAppChatActive(document)) {
        showStatus(getI18nText('waNoActiveChat'), 'error', 5000);
        return;
      }
    }

    triggerSend(lastTarget);
  }

  /**
   * Scoped Send button finder with retries and Enter fallback
   */
  function triggerSend(target) {
    const doc = (target && target.ownerDocument) ? target.ownerDocument : document;

    if (target) {
      const currentText = target.value !== undefined ? target.value : (target.textContent || '');
      if (!currentText.trim()) {
        showStatus(getI18nText('nothingToSend'), 'normal', 3000);
        return;
      }
    }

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

    function findSendButton() {
      for (const scope of scopes) {
        const btn1 = scope.querySelector('button[aria-label="Send" i], [role="button"][aria-label="Send" i]');
        if (btn1) return btn1;

        const btn2 = scope.querySelector('[data-testid="compose-btn-send"], [data-testid="send"]');
        if (btn2) return btn2;

        const icon = scope.querySelector('span[data-icon="send"], span[data-icon="wds-ic-send-filled"], [data-icon*="send"]');
        if (icon) {
          const btnParent = icon.closest('button, [role="button"]');
          return btnParent || icon;
        }

        const allButtons = scope.querySelectorAll('button, [role="button"]');
        for (let i = 0; i < allButtons.length; i++) {
          const b = allButtons[i];
          const aria = (b.getAttribute('aria-label') || '').toLowerCase();
          if (aria.includes('send') || aria.includes('పంపండి') || aria.includes('भेजें') || aria.includes('भेजो')) {
            return b;
          }
        }
      }
      return null;
    }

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

    let attempts = 0;
    const maxAttempts = 6;

    function attemptSend() {
      attempts++;
      const btn = findSendButton();

      if (btn && !btn.disabled) {
        clickElement(btn);
        showStatus(getI18nText('waSendTriggered'), 'normal', 3500);
        return;
      }

      if (attempts < maxAttempts) {
        setTimeout(attemptSend, 150);
      } else {
        const enterSent = dispatchEnter();
        if (enterSent) {
          showStatus(getI18nText('sent'), 'normal', 2500);
        } else {
          showStatus(getI18nText('noSendButton'), 'error', 5000);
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
      // Crucial: Enabling the extension displays the widget in idle state,
      // but does NOT activate speech recognition or microphone.
    } else {
      stopRecording();
      updateUI();
    }
  }

  function toggleDictation() {
    if (!enabled) {
      setEnabled(true);
      startRecording();
    } else {
      toggleRecording();
    }
  }

  // --- Runtime Message Listener for Popup and Commands ---
  try {
    if (chrome && chrome.runtime && chrome.runtime.onMessage) {
      chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
        try {
          if (!message || typeof message !== 'object') return false;

          if (message.type === 'GET_STATE') {
            sendResponse({
              enabled,
              listening,
              userWantsRecording,
              lang: currentLang,
              mode: currentMode,
              formalOutputLang,
              supported: isSupported,
              sendCommand: sendCommandEnabled
            });
            return false;
          }

          if (message.type === 'SET_ENABLED') {
            setEnabled(Boolean(message.value));
            sendResponse({ enabled, listening });
            return false;
          }

          if (message.type === 'START_RECORDING') {
            startRecording();
            sendResponse({ enabled, listening });
            return false;
          }

          if (message.type === 'STOP_RECORDING') {
            stopRecording();
            sendResponse({ enabled, listening });
            return false;
          }

          if (message.type === 'TOGGLE_RECORDING') {
            toggleRecording();
            sendResponse({ enabled, listening });
            return false;
          }

          if (message.type === 'SET_LANG') {
            const newLang = normalizeLang ? normalizeLang(message.lang, 'te-IN') : message.lang;
            if (newLang !== currentLang) {
              currentLang = newLang;
              restartRecognitionWithNewLang();
            }
            sendResponse({ lang: currentLang });
            return false;
          }

          if (message.type === 'SET_MODE') {
            if (message.mode === 'dictation' || message.mode === 'formal') {
              setMode(message.mode);
            }
            sendResponse({ mode: currentMode });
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
            sendResponse({ enabled, listening });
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

  // --- Localhost Test Hook: Verified through Production Pipeline ---
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    document.addEventListener('vaakya-test-insert', function (e) {
      try {
        const text = e.detail && e.detail.text ? e.detail.text : '';
        if (text) {
          handleFinalTranscript(text);
        }
      } catch (err) {
        console.warn('[Vaakya] test insert hook error:', err);
      }
    });
  }

  console.log('[Vaakya] Content script initialized with Telugu default & Formal Message Mode.');
})();
