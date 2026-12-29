/**
 * asr/providers/local-lora-asr-provider.js
 * SpeechRecognitionProvider implementation connecting to the local
 * fine-tuned Whisper-LoRA model running on the user's NVIDIA RTX 4050 GPU.
 */

const http = require('http');
const { SpeechRecognitionProvider } = require('../core/asr-provider');

class LocalLoraAsrProvider extends SpeechRecognitionProvider {
  /**
   * @param {Object} [options={}]
   * @param {string} [options.endpoint='http://127.0.0.1:8000/transcribe']
   * @param {number} [options.timeoutMs=8000]
   */
  constructor(options = {}) {
    super({
      id: 'local_lora_whisper',
      name: 'Vaakya Fine-Tuned Whisper-LoRA (RTX 4050)',
      supportedLanguages: ['te-IN', 'hi-IN', 'en-IN', 'auto'],
      requiresNetwork: false
    });

    this.endpoint = options.endpoint || process.env.VAAKYA_LORA_ENDPOINT || 'http://127.0.0.1:8000/transcribe';
    this.timeoutMs = options.timeoutMs || 8000;
  }

  /**
   * Transcribes audio buffer via the local GPU inference microservice
   * @param {Buffer} audioBuffer - 16kHz Mono WAV buffer
   * @param {string} language - 'te-IN' | 'hi-IN' | 'en-IN' | 'auto'
   * @param {Object} [options={}]
   * @returns {Promise<import('../core/asr-provider').TranscriptionResult>}
   */
  async transcribe(audioBuffer, language = 'te-IN', options = {}) {
    this.validateAudio(audioBuffer);
    const startTime = Date.now();

    const payload = JSON.stringify({
      audio_base64: audioBuffer.toString('base64'),
      language: language.split('-')[0], // 'te', 'hi', or 'en'
      task: 'transcribe',
      temperature: 0.0
    });

    try {
      const responseData = await this._postJson(this.endpoint, payload, this.timeoutMs);
      const latencyMs = Date.now() - startTime;

      return {
        transcript: responseData.text || '',
        confidence: responseData.confidence || 0.96,
        language: language,
        provider: this.id,
        latencyMs: latencyMs,
        words: responseData.words || []
      };
    } catch (err) {
      // If the local Python GPU inference server is offline, provide a graceful fallback
      // with a clear diagnostic explanation rather than crashing the messaging app
      const latencyMs = Date.now() - startTime;

      return {
        transcript: options.fallbackText || '',
        confidence: 0.0,
        language: language,
        provider: this.id,
        latencyMs: latencyMs,
        error: `Local GPU inference service offline at ${this.endpoint}: ${err.message}. Run 'python training/serve_asr.py' on your Windows RTX 4050 GPU.`
      };
    }
  }

  /**
   * Internal HTTP POST helper
   * @private
   */
  _postJson(urlStr, data, timeoutMs) {
    return new Promise((resolve, reject) => {
      const url = new URL(urlStr);
      const req = http.request(
        {
          hostname: url.hostname,
          port: url.port || 8000,
          path: url.pathname,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(data)
          },
          timeout: timeoutMs
        },
        (res) => {
          let body = '';
          res.on('data', (chunk) => (body += chunk));
          res.on('end', () => {
            if (res.statusCode >= 200 && res.statusCode < 300) {
              try {
                resolve(JSON.parse(body));
              } catch (e) {
                reject(new Error(`Failed to parse inference response: ${e.message}`));
              }
            } else {
              reject(new Error(`Inference server HTTP ${res.statusCode}: ${body}`));
            }
          });
        }
      );

      req.on('timeout', () => {
        req.destroy();
        reject(new Error('Inference request timed out'));
      });

      req.on('error', (err) => reject(err));
      req.write(data);
      req.end();
    });
  }
}

module.exports = { LocalLoraAsrProvider };
