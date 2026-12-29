/**
 * asr/core/asr-provider.js
 * Abstract Base Class for Speech Recognition Providers in Vaakya.
 *
 * Guarantees:
 * - Provider and model identification.
 * - Language validation (Telugu 'te-IN', Hindi 'hi-IN', English 'en-IN', Code-Mixed 'te-en').
 * - Automatic language identification interface.
 * - Explicit separation of speech recognition from LLM formal rewriting.
 * - Never silently falls back to English when native Indic recognition fails.
 */

class SpeechRecognitionProvider {
  /**
   * @param {Object} config
   * @param {string} config.id - Unique provider identifier
   * @param {string} config.name - Display name
   * @param {string} config.modelName - Underlying ASR model name
   * @param {Array<string>} config.supportedLanguages - Supported BCP-47 codes
   * @param {boolean} config.supportsCodeMixing - Whether code-mixing is supported
   * @param {boolean} config.supportsAutoLangDetect - Whether auto-LID is supported
   */
  constructor({
    id,
    name,
    modelName,
    supportedLanguages = ['te-IN', 'hi-IN', 'en-IN'],
    supportsCodeMixing = false,
    supportsAutoLangDetect = false
  }) {
    if (!id || !name) {
      throw new Error('SpeechRecognitionProvider requires id and name');
    }
    this.id = id;
    this.name = name;
    this.modelName = modelName || id;
    this.supportedLanguages = supportedLanguages;
    this.supportsCodeMixing = supportsCodeMixing;
    this.supportsAutoLangDetect = supportsAutoLangDetect;
  }

  /**
   * Checks if a language code is supported
   * @param {string} langCode
   * @returns {boolean}
   */
  isLanguageSupported(langCode) {
    if (!langCode) return false;
    const clean = langCode.trim().toLowerCase();
    return this.supportedLanguages.some(
      (supported) =>
        supported.toLowerCase() === clean ||
        supported.toLowerCase().startsWith(clean) ||
        clean.startsWith(supported.toLowerCase())
    );
  }

  /**
   * Transcribes an audio payload
   * @param {Buffer|string} audioData - Audio buffer (WAV/PCM) or base64 string
   * @param {Object} options
   * @param {string} [options.language='te-IN'] - Expected or hint language code
   * @param {boolean} [options.autoDetectLanguage=false] - Trigger automatic language detection
   * @param {number} [options.sampleRate=16000] - Audio sample rate
   * @returns {Promise<{
   *   success: boolean,
   *   transcript: string,
   *   detectedLanguage: string,
   *   confidence: number,
   *   providerId: string,
   *   model: string,
   *   isCodeMixed: boolean,
   *   latencyMs: number,
   *   error?: string
   * }>}
   */
  async transcribe(audioData, options = {}) {
    throw new Error('transcribe() must be implemented by concrete subclass');
  }

  /**
   * Returns provider metadata
   */
  getMetadata() {
    return {
      id: this.id,
      name: this.name,
      modelName: this.modelName,
      supportedLanguages: this.supportedLanguages,
      supportsCodeMixing: this.supportsCodeMixing,
      supportsAutoLangDetect: this.supportsAutoLangDetect
    };
  }
}

module.exports = { SpeechRecognitionProvider };
