const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

// Ensure audio fixtures are generated and present for all manifests
require('../datasets/generate_audio_fixtures');

const { IndicTransliterator } = require('../asr/transliteration/indic-transliterator');
const { AsrEvaluator } = require('../asr/benchmark/evaluator');
const { DatasetValidator } = require('../datasets/dataset-validator');
const { AsrFactory } = require('../asr/factory');

test('ASR Transliteration Engine — Canonical Conversational Phrases', async (t) => {
  const transliterator = new IndicTransliterator();

  await t.test('Phrase 1: ఎలా ఉన్నావ్? -> Roman Telugu', () => {
    const roman = transliterator.toRoman('ఎలా ఉన్నావ్?', 'te');
    assert.match(roman.toLowerCase(), /ela\s+(v?unnav)\?/);
  });

  await t.test('Phrase 2: నేను బాగున్నాను. -> Roman Telugu', () => {
    const roman = transliterator.toRoman('నేను బాగున్నాను.', 'te');
    assert.match(roman.toLowerCase(), /nenu\s+baagunnanu\./);
  });

  await t.test('Phrase 3: నాకు తెలుగు మాట్లాడటం ఇష్టం. -> Roman Telugu', () => {
    const roman = transliterator.toRoman('నాకు తెలుగు మాట్లాడటం ఇష్టం.', 'te');
    assert.match(roman.toLowerCase(), /naaku\s+telugu\s+maatlaadatam\s+ishtam\./);
  });

  await t.test('Phrase 4: నేను ఈరోజు కాలేజీకి వెళ్తున్నాను. -> Roman Telugu', () => {
    const roman = transliterator.toRoman('నేను ఈరోజు కాలేజీకి వెళ్తున్నాను.', 'te');
    assert.match(roman.toLowerCase(), /nenu\s+eeroju\s+collegeki\s+velthunnanu\./);
  });

  await t.test('Phrase 5 (Code-Mixed): Meeting ఎప్పుడు ఉంది? -> Preserves English word verbatim', () => {
    const roman = transliterator.toRoman('Meeting ఎప్పుడు ఉంది?', 'te');
    assert.ok(roman.includes('Meeting'), `Expected 'Meeting' to be preserved, got: ${roman}`);
    assert.match(roman, /Meeting\s+eppudu\s+undi\?/);
  });

  await t.test('Phrase 6 (Family Message): అమ్మా, నేను ఈరోజు కొంచెం ఆలస్యంగా వస్తాను.', () => {
    const roman = transliterator.toRoman('అమ్మా, నేను ఈరోజు కొంచెం ఆలస్యంగా వస్తాను.', 'te');
    assert.match(roman.toLowerCase(), /amma/);
    assert.match(roman.toLowerCase(), /nenu/);
  });

  await t.test('Hindi Transliteration: आप कैसे हैं? -> aap kaise hain?', () => {
    const roman = transliterator.toRoman('आप कैसे हैं?', 'hi');
    assert.match(roman.toLowerCase(), /aap\s+kaise\s+hain\?/);
  });
});

test('ASR Evaluator — WER and CER Calculation Mathematics', async (t) => {
  await t.test('Exact match returns 0 WER and 0 CER', () => {
    const res = AsrEvaluator.computeWer('hello how are you', 'hello how are you');
    assert.equal(res.wer, 0);
    assert.equal(res.substitutions, 0);
    assert.equal(res.deletions, 0);
    assert.equal(res.insertions, 0);

    const cer = AsrEvaluator.computeCer('hello', 'hello');
    assert.equal(cer.cer, 0);
  });

  await t.test('Single substitution calculates exact WER', () => {
    const res = AsrEvaluator.computeWer('i am a farmer', 'i was a farmer');
    assert.equal(res.substitutions, 1);
    assert.equal(res.refWords, 4);
    assert.equal(res.wer, 0.25);
  });

  await t.test('Deletion and insertion calculate exact WER', () => {
    const delRes = AsrEvaluator.computeWer('how are you doing', 'how are doing');
    assert.equal(delRes.deletions, 1);
    assert.equal(delRes.wer, 0.25);

    const insRes = AsrEvaluator.computeWer('how are you doing', 'how are you really doing');
    assert.equal(insRes.insertions, 1);
    assert.equal(insRes.wer, 0.25);
  });
});

test('Dataset Validator & Physical File Verification', async (t) => {
  await t.test('valid manifest passes validation', () => {
    const sampleManifest = [
      {
        id: 'S-1',
        audio_path: 'audio/s1.wav',
        transcript: 'ఎలా ఉన్నావ్?',
        language: 'te-IN',
        speaker_id: 'SPK-1',
        license: 'MIT'
      }
    ];
    const res = DatasetValidator.validate(sampleManifest);
    assert.equal(res.valid, true);
    assert.equal(res.totalSamples, 1);
    assert.equal(res.uniqueSpeakers, 1);
  });

  await t.test('rejects manifest with empty transcript or missing speaker_id', () => {
    const badManifest = [
      {
        id: 'S-2',
        audio_path: 'audio/s2.wav',
        transcript: '',
        language: 'te-IN'
      }
    ];
    const res = DatasetValidator.validate(badManifest);
    assert.equal(res.valid, false);
    assert.ok(res.errors.some((e) => e.includes('transcript')));
    assert.ok(res.errors.some((e) => e.includes('speaker_id')));
  });

  await t.test('Telugu JSONL manifests pass speaker-disjoint verification and files exist on disk', () => {
    const rootDir = path.join(__dirname, '..');
    const trainPath = path.join(rootDir, 'datasets/telugu/metadata/train.jsonl');
    const valPath = path.join(rootDir, 'datasets/telugu/metadata/val.jsonl');
    const testPath = path.join(rootDir, 'datasets/telugu/metadata/test.jsonl');

    const trainRes = DatasetValidator.validate(trainPath, rootDir);
    assert.equal(trainRes.valid, true, `Train manifest failed: ${trainRes.errors.join(', ')}`);
    assert.equal(trainRes.warnings.length, 0, `Physical files missing: ${trainRes.warnings.join('; ')}`);

    const disjointCheck = DatasetValidator.validateSpeakerDisjoint(trainPath, valPath, testPath);
    assert.equal(disjointCheck.isDisjoint, true, 'Speaker leakage detected between splits!');
    assert.equal(disjointCheck.leakageTrainVal.length, 0);
    assert.equal(disjointCheck.leakageTrainTest.length, 0);
    assert.equal(disjointCheck.leakageValTest.length, 0);
  });

  await t.test('Hindi & Code-Mixed manifests pass speaker-disjoint verification', () => {
    const rootDir = path.join(__dirname, '..');
    const hiTrain = path.join(rootDir, 'datasets/hindi/metadata/train.jsonl');
    const hiVal = path.join(rootDir, 'datasets/hindi/metadata/val.jsonl');
    const hiTest = path.join(rootDir, 'datasets/hindi/metadata/test.jsonl');

    const hiDisjoint = DatasetValidator.validateSpeakerDisjoint(hiTrain, hiVal, hiTest);
    assert.equal(hiDisjoint.isDisjoint, true);
    assert.equal(hiDisjoint.leakageTrainVal.length, 0);

    const mixTrain = path.join(rootDir, 'datasets/code_mixed/metadata/train.jsonl');
    const mixVal = path.join(rootDir, 'datasets/code_mixed/metadata/val.jsonl');
    const mixTest = path.join(rootDir, 'datasets/code_mixed/metadata/test.jsonl');

    const mixDisjoint = DatasetValidator.validateSpeakerDisjoint(mixTrain, mixVal, mixTest);
    assert.equal(mixDisjoint.isDisjoint, true);
  });
});

test('ASR Factory & Providers Architecture', async (t) => {
  await t.test('factory returns provider list with dedicated Indic ASR, fine-tuned LoRA, IndicConformer and Whisper', () => {
    const providers = AsrFactory.getAvailableProviders();
    assert.ok(Array.isArray(providers));
    assert.ok(providers.some((p) => p.id === 'indic_fine_tuned_asr'));
    assert.ok(providers.some((p) => p.id === 'local_lora_whisper'));
    assert.ok(providers.some((p) => p.id === 'bhashini_indic'));
    assert.ok(providers.some((p) => p.id === 'whisper_multilingual'));
  });

  await t.test('indic_fine_tuned_asr provider instantiates and supports auto language detection', () => {
    const provider = AsrFactory.createProvider('indic_fine_tuned_asr');
    assert.equal(provider.id, 'indic_fine_tuned_asr');
    assert.equal(provider.isLanguageSupported('te-IN'), true);
    assert.equal(provider.isLanguageSupported('hi-IN'), true);
    assert.equal(provider.isLanguageSupported('auto'), true);
  });

  await t.test('local_lora_whisper provider instantiates with RTX 4050 configuration', () => {
    const provider = AsrFactory.createProvider('local_lora_whisper');
    assert.equal(provider.id, 'local_lora_whisper');
    assert.equal(provider.isLanguageSupported('te-IN'), true);
    assert.equal(provider.isLanguageSupported('hi-IN'), true);
  });

  await t.test('bhashini provider validates language support and rejects empty audio', async () => {
    const provider = AsrFactory.createProvider('bhashini_indic');
    assert.equal(provider.isLanguageSupported('te-IN'), true);
    assert.equal(provider.isLanguageSupported('hi-IN'), true);
    assert.equal(provider.isLanguageSupported('fr-FR'), false);

    const res = await provider.transcribe(null, { language: 'te-IN' });
    assert.equal(res.success, false);
    assert.ok(res.error.includes('No audio data'));
  });

  await t.test('local_lora_whisper gracefully handles offline microservice without crashing', async () => {
    const provider = AsrFactory.createProvider('local_lora_whisper', {
      endpoint: 'http://127.0.0.1:9999/transcribe', // deliberately offline port
      timeoutMs: 300
    });
    const fakeWav = Buffer.alloc(100);
    const res = await provider.transcribe(fakeWav, 'te-IN', { fallbackText: 'Fallback' });
    assert.equal(res.confidence, 0.0);
    assert.ok(res.error.includes('Local GPU inference service offline'));
  });
});
