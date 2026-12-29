/**
 * asr/factory.js
 * Factory for creating and discovering SpeechRecognitionProviders.
 */

const { IndicAsrProvider } = require('./providers/indic-asr-provider');
const { LocalLoraAsrProvider } = require('./providers/local-lora-asr-provider');
const { BhashiniAsrProvider } = require('./providers/bhashini-asr-provider');
const { WhisperAsrProvider } = require('./providers/whisper-asr-provider');

class AsrFactory {
  /**
   * Returns list of all known provider IDs and metadata
   */
  static getAvailableProviders() {
    return [
      {
        id: 'indic_fine_tuned_asr',
        name: 'Vaakya Dedicated Indic ASR (Fine-Tuned)',
        model: 'openai/whisper-small + Vaakya Indic LoRA Adapter',
        supportedLanguages: ['te-IN', 'hi-IN', 'en-IN', 'auto'],
        supportsCodeMixing: true,
        license: 'MIT',
        cost: 'Free (Self-Hosted on RTX 4050 GPU or Colab)',
        bestFor: 'Authentic Telugu & Hindi conversational voice notes with zero English word hallucination'
      },
      {
        id: 'local_lora_whisper',
        name: 'Vaakya Fine-Tuned Whisper-LoRA (RTX 4050)',
        model: 'openai/whisper-small + Vaakya Telugu/Hindi LoRA Adapter',
        supportedLanguages: ['te-IN', 'hi-IN', 'en-IN', 'auto'],
        supportsCodeMixing: true,
        license: 'MIT',
        cost: 'Free (Self-Hosted on RTX 4050 GPU)',
        bestFor: 'Dedicated Telugu & Hindi conversational speech with zero phonetic hallucination'
      },
      {
        id: 'bhashini_indic',
        name: 'Bhashini (AI4Bharat IndicConformer)',
        model: 'IndicConformer v2 (12 Indian Languages)',
        supportedLanguages: ['te-IN', 'hi-IN', 'en-IN'],
        supportsCodeMixing: true,
        license: 'MIT / Govt of India NLTM',
        cost: 'Free tier available (Govt API)',
        bestFor: 'Native Indian accents and conversational Indic languages'
      },
      {
        id: 'whisper_multilingual',
        name: 'OpenAI Whisper Multilingual',
        model: 'whisper-large-v3 / turbo',
        supportedLanguages: ['te-IN', 'hi-IN', 'en-IN', 'auto'],
        supportsCodeMixing: true,
        license: 'MIT',
        cost: '$0.006 / minute (Hosted API) or Free (Self-hosted GPU)',
        bestFor: 'Automatic Language Detection (LID) and Telugu-English code-switching'
      }
    ];
  }

  /**
   * Instantiates an ASR provider
   * @param {string} providerId - 'indic_fine_tuned_asr' | 'local_lora_whisper' | 'bhashini_indic' | 'whisper_multilingual'
   * @param {Object} [options={}]
   * @returns {import('./core/asr-provider').SpeechRecognitionProvider}
   */
  static createProvider(providerId = 'indic_fine_tuned_asr', options = {}) {
    switch (providerId) {
      case 'indic_fine_tuned_asr':
        return new IndicAsrProvider(options);
      case 'local_lora_whisper':
        return new LocalLoraAsrProvider(options);
      case 'whisper_multilingual':
        return new WhisperAsrProvider(options);
      case 'bhashini_indic':
      default:
        return new BhashiniAsrProvider(options);
    }
  }
}

module.exports = { AsrFactory };
