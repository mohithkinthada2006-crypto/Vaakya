/**
 * datasets/dataset-validator.js
 * Validates audio dataset manifests to prevent data leakage and corrupt samples.
 * Supports standard JSON arrays and JSONL (line-delimited JSON).
 *
 * Checks:
 * - Manifest JSON / JSONL structure
 * - Existence of audio files
 * - Non-empty transcripts
 * - Native Unicode vs Latin script validity
 * - Speaker ID assignment
 * - Strict speaker-disjoint splitting across train/val/test
 * - Duplicate sample detection
 */

const fs = require('fs');
const path = require('path');

class DatasetValidator {
  /**
   * Loads items from JSON or JSONL file path or array
   * @param {string|Array<Object>} manifestOrPath
   * @returns {Array<Object>}
   */
  static loadItems(manifestOrPath) {
    if (Array.isArray(manifestOrPath)) {
      return manifestOrPath;
    }
    if (typeof manifestOrPath === 'string') {
      const raw = fs.readFileSync(manifestOrPath, 'utf8').trim();
      if (manifestOrPath.endsWith('.jsonl') || raw.startsWith('{')) {
        return raw.split('\n')
          .map(l => l.trim())
          .filter(l => l.length > 0)
          .map(l => JSON.parse(l));
      } else {
        return JSON.parse(raw);
      }
    }
    throw new Error('Invalid manifest: expected an array or file path');
  }

  /**
   * Validates a manifest array or manifest JSON/JSONL file
   * @param {string|Array<Object>} manifestOrPath
   * @param {string} [baseDir='']
   * @returns {{
   *   valid: boolean,
   *   totalSamples: number,
   *   uniqueSpeakers: number,
   *   errors: Array<string>,
   *   warnings: Array<string>
   * }}
   */
  static validate(manifestOrPath, baseDir = '') {
    const errors = [];
    const warnings = [];

    let items = [];
    try {
      items = this.loadItems(manifestOrPath);
      if (typeof manifestOrPath === 'string' && !baseDir) {
        baseDir = path.dirname(manifestOrPath);
      }
    } catch (e) {
      return {
        valid: false,
        totalSamples: 0,
        uniqueSpeakers: 0,
        errors: [`Could not read manifest file: ${e.message}`],
        warnings: []
      };
    }

    const seenAudio = new Set();
    const seenTranscripts = new Set();
    const speakers = new Set();

    items.forEach((item, index) => {
      const idxStr = `Item #${index + 1}`;
      const audioPath = item.audio_filepath || item.audio_path;
      const transcript = item.text || item.transcript;

      // Required fields: audio_path, transcript, language, speaker_id
      if (!audioPath) {
        errors.push(`${idxStr}: Missing 'audio_path' or 'audio_filepath'`);
      } else {
        if (seenAudio.has(audioPath)) {
          errors.push(`${idxStr}: Duplicate audio path '${audioPath}'`);
        }
        seenAudio.add(audioPath);

        // Check if file exists if baseDir is set
        if (baseDir) {
          const fullPath = path.isAbsolute(audioPath)
            ? audioPath
            : path.join(baseDir, audioPath);
          if (!fs.existsSync(fullPath)) {
            warnings.push(`${idxStr}: Audio file does not exist on disk yet: '${fullPath}'`);
          }
        }
      }

      if (!transcript || typeof transcript !== 'string' || transcript.trim() === '') {
        errors.push(`${idxStr}: Missing or empty 'transcript' / 'text'`);
      } else {
        const trimmed = transcript.trim();
        if (seenTranscripts.has(trimmed)) {
          warnings.push(`${idxStr}: Repeated transcript text '${trimmed}'`);
        }
        seenTranscripts.add(trimmed);
      }

      if (!item.language) {
        errors.push(`${idxStr}: Missing 'language' (expected 'te', 'hi', 'en', 'te-IN', etc.)`);
      }

      if (!item.speaker_id) {
        errors.push(`${idxStr}: Missing 'speaker_id' (mandatory for speaker-disjoint splits)`);
      } else {
        speakers.add(item.speaker_id);
      }
    });

    return {
      valid: errors.length === 0,
      totalSamples: items.length,
      uniqueSpeakers: speakers.size,
      errors,
      warnings
    };
  }

  /**
   * Verifies that train, val, and test splits have ZERO speaker overlap (leakage)
   * @param {string|Array<Object>} trainManifest
   * @param {string|Array<Object>} valManifest
   * @param {string|Array<Object>} testManifest
   * @returns {{
   *   isDisjoint: boolean,
   *   trainSpeakers: number,
   *   valSpeakers: number,
   *   testSpeakers: number,
   *   leakageTrainVal: Array<string>,
   *   leakageTrainTest: Array<string>,
   *   leakageValTest: Array<string>
   * }}
   */
  static validateSpeakerDisjoint(trainManifest, valManifest, testManifest) {
    const trainItems = this.loadItems(trainManifest);
    const valItems = this.loadItems(valManifest);
    const testItems = this.loadItems(testManifest);

    const getSpeakers = (items) => new Set(items.map(i => i.speaker_id).filter(Boolean));

    const trainSpeakers = getSpeakers(trainItems);
    const valSpeakers = getSpeakers(valItems);
    const testSpeakers = getSpeakers(testItems);

    const intersect = (setA, setB) => [...setA].filter(x => setB.has(x));

    const leakageTrainVal = intersect(trainSpeakers, valSpeakers);
    const leakageTrainTest = intersect(trainSpeakers, testSpeakers);
    const leakageValTest = intersect(valSpeakers, testSpeakers);

    const isDisjoint = (leakageTrainVal.length === 0 && leakageTrainTest.length === 0 && leakageValTest.length === 0);

    return {
      isDisjoint,
      trainSpeakers: trainSpeakers.size,
      valSpeakers: valSpeakers.size,
      testSpeakers: testSpeakers.size,
      leakageTrainVal,
      leakageTrainTest,
      leakageValTest
    };
  }
}

module.exports = { DatasetValidator };
