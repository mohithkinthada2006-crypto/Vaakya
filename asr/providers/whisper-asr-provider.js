/**
 * asr/providers/whisper-asr-provider.js
 * Implementation of SpeechRecognitionProvider using Whisper multilingual models.
 * Supports:
 * - Native automatic language detection (LID).
 * - High-accuracy Telugu, Hindi, English transcription.
 * - Code-mixed Telugu-English and Hindi-English sentences.
 */

const { SpeechRecognitionProvider } = require('../core/asr-provider');

class WhisperAsrProvider extends SpeechRecognitionProvider {
  constructor(options = {}) {
    super({
      id: 'whisper_multilingual',
      name: 'OpenAI Whisper Multilingual',
      modelName: options.modelName || 'whisper-large-v3',
      supportedLanguages: ['te-IN', 'hi-IN', 'en-IN', 'te', 'hi', 'en', 'auto'],
      supportsCodeMixing: true,
      supportsAutoLangDetect: true
    });

    this.apiKey = options.apiKey || process.env.OPENAI_API_KEY || '';
    this.endpoint =
      options.endpoint ||
      process.env.WHISPER_ENDPOINT ||
      'https://api.openai.com/v1/audio/transcriptions';
  }

  /**
   * Transcribes audio using Whisper multilingual inference
   */
  async transcribe(audioData, options = {}) {
    const startTime = Date.now();
    const requestedLang = (options.language || 'te-IN').split('-')[0].toLowerCase();
    const isAutoDetect = options.autoDetectLanguage || requestedLang === 'auto';

    if (!audioData) {
      return {
        success: false,
        transcript: '',
        detectedLanguage: requestedLang,
        confidence: 0,
        providerId: this.id,
        model: this.modelName,
        isCodeMixed: false,
        latencyMs: Date.now() - startTime,
        error: 'No audio data provided'
      };
    }

    if (!this.apiKey) {
      return {
        success: false,
        transcript: '',
        detectedLanguage: requestedLang,
        confidence: 0,
        providerId: this.id,
        model: this.modelName,
        isCodeMixed: false,
        latencyMs: Date.now() - startTime,
        error:
          'Whisper API key not configured. Set OPENAI_API_KEY or configure a local Whisper server endpoint (WHISPER_ENDPOINT).'
      };
    }

    try {
      const buffer = Buffer.isBuffer(audioData)
        ? audioData
        : Buffer.from(audioData.replace(/^data:audio\/\w+;base64,/, ''), 'base64');

      // Construct multipart form data for transcription endpoint
      const formData = new FormData();
      const blob = new Blob([buffer], { type: 'audio/wav' });
      formData.append('file', blob, 'audio.wav');
      formData.append('model', this.modelName);

      if (!isAutoDetect) {
        formData.append('language', requestedLang);
      }

      // Add prompt hint to preserve Indic script and technical English words
      formData.append(
        'prompt',
        'Telugu, Hindi, and English natural speech. Preserve native scripts (తెలుగు, हिन्दी) and mixed English words (Meeting, office, college).'
      );

      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`
        },
        body: formData
      });

      const latencyMs = Date.now() - startTime;

      if (!response.ok) {
        const errorText = await response.text();
        return {
          success: false,
          transcript: '',
          detectedLanguage: requestedLang,
          confidence: 0,
          providerId: this.id,
          model: this.modelName,
          isCodeMixed: false,
          latencyMs,
          error: `Whisper API error HTTP ${response.status}: ${errorText}`
        };
      }

      const data = await response.json();
      const transcript = (data.text || '').trim();
      const isMixed = /[\u0C00-\u0C7F]/.test(transcript) && /[a-zA-Z]/.test(transcript);

      return {
        success: true,
        transcript,
        detectedLanguage: data.language || requestedLang,
        confidence: 0.95,
        providerId: this.id,
        model: this.modelName,
        isCodeMixed: isMixed,
        latencyMs
      };
    } catch (err) {
      return {
        success: false,
        transcript: '',
        detectedLanguage: requestedLang,
        confidence: 0,
        providerId: this.id,
        model: this.modelName,
        isCodeMixed: false,
        latencyMs: Date.now() - startTime,
        error: `Whisper inference failed: ${err.message}`
      };
    }
  }
}

module.exports = { WhisperAsrProvider };
