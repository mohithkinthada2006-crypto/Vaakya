/**
 * asr/providers/bhashini-asr-provider.js
 * Implementation of SpeechRecognitionProvider for Government of India's Bhashini
 * (National Language Translation Mission), powered by AI4Bharat IndicConformer.
 */

const { SpeechRecognitionProvider } = require('../core/asr-provider');

class BhashiniAsrProvider extends SpeechRecognitionProvider {
  constructor(options = {}) {
    super({
      id: 'bhashini_indic',
      name: 'Bhashini (AI4Bharat IndicConformer)',
      modelName: 'AI4Bharat IndicConformer v1/v2',
      supportedLanguages: ['te-IN', 'hi-IN', 'en-IN', 'te', 'hi', 'en'],
      supportsCodeMixing: true,
      supportsAutoLangDetect: false
    });

    this.apiKey = options.apiKey || process.env.BHASHINI_API_KEY || '';
    this.userId = options.userId || process.env.BHASHINI_USER_ID || '';
    this.inferenceUrl =
      options.inferenceUrl ||
      process.env.BHASHINI_INFERENCE_URL ||
      'https://dhruva-api.bhashini.gov.in/services/inference/pipeline';
  }

  /**
   * Transcribes audio using the Bhashini ULCA pipeline
   */
  async transcribe(audioData, options = {}) {
    const startTime = Date.now();
    const targetLang = (options.language || 'te-IN').split('-')[0].toLowerCase();

    if (!audioData) {
      return {
        success: false,
        transcript: '',
        detectedLanguage: targetLang,
        confidence: 0,
        providerId: this.id,
        model: this.modelName,
        isCodeMixed: false,
        latencyMs: Date.now() - startTime,
        error: 'No audio data provided'
      };
    }

    // Convert Buffer to base64 if needed
    const base64Audio = Buffer.isBuffer(audioData)
      ? audioData.toString('base64')
      : typeof audioData === 'string'
      ? audioData.replace(/^data:audio\/\w+;base64,/, '')
      : '';

    if (!this.apiKey) {
      return {
        success: false,
        transcript: '',
        detectedLanguage: targetLang,
        confidence: 0,
        providerId: this.id,
        model: this.modelName,
        isCodeMixed: false,
        latencyMs: Date.now() - startTime,
        error:
          'Bhashini API key not configured. Set BHASHINI_API_KEY and BHASHINI_USER_ID on the server to enable live IndicConformer compute.'
      };
    }

    try {
      const payload = {
        pipelineTasks: [
          {
            taskType: 'asr',
            config: {
              language: {
                sourceLanguage: targetLang
              },
              audioFormat: 'wav',
              samplingRate: options.sampleRate || 16000
            }
          }
        ],
        inputData: {
          audio: [
            {
              audioContent: base64Audio
            }
          ]
        }
      };

      const response = await fetch(this.inferenceUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: this.apiKey,
          userId: this.userId
        },
        body: JSON.stringify(payload)
      });

      const latencyMs = Date.now() - startTime;

      if (!response.ok) {
        const errorText = await response.text();
        return {
          success: false,
          transcript: '',
          detectedLanguage: targetLang,
          confidence: 0,
          providerId: this.id,
          model: this.modelName,
          isCodeMixed: false,
          latencyMs,
          error: `Bhashini API error HTTP ${response.status}: ${errorText}`
        };
      }

      const data = await response.json();
      const outputTask = data.pipelineResponse && data.pipelineResponse[0];
      const recognizedText =
        outputTask && outputTask.output && outputTask.output[0] && outputTask.output[0].source
          ? outputTask.output[0].source.trim()
          : '';

      return {
        success: true,
        transcript: recognizedText,
        detectedLanguage: targetLang,
        confidence: 0.92,
        providerId: this.id,
        model: this.modelName,
        isCodeMixed: targetLang === 'te' && /[a-zA-Z]/.test(recognizedText),
        latencyMs
      };
    } catch (err) {
      return {
        success: false,
        transcript: '',
        detectedLanguage: targetLang,
        confidence: 0,
        providerId: this.id,
        model: this.modelName,
        isCodeMixed: false,
        latencyMs: Date.now() - startTime,
        error: `Bhashini inference connection failed: ${err.message}`
      };
    }
  }
}

module.exports = { BhashiniAsrProvider };
