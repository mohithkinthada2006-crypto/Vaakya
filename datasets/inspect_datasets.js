/**
 * datasets/inspect_datasets.js
 * Scans all dataset manifests and checks physical audio files on disk.
 * Reports exact file counts, audio durations, missing files, unique speakers,
 * and speaker overlap across splits.
 */

const fs = require('fs');
const path = require('path');
const { DatasetValidator } = require('./dataset-validator');

const ROOT_DIR = path.resolve(__dirname, '..');

function inspectLanguage(lang) {
  const metaDir = path.join(ROOT_DIR, 'datasets', lang, 'metadata');
  const splits = ['train', 'val', 'test'];

  console.log(`\n============================================================`);
  console.log(`  DATASET AUDIT: ${lang.toUpperCase()}`);
  console.log(`============================================================`);

  let totalAudioFilesOnDisk = 0;
  let totalMissingFiles = 0;
  let totalDurationSec = 0;
  let totalValidTranscripts = 0;
  const seenAudio = new Set();
  const duplicateAudio = new Set();
  const splitStats = {};

  const processedDir = path.join(ROOT_DIR, 'datasets', lang, 'processed');
  let physicalFiles = [];
  if (fs.existsSync(processedDir)) {
    physicalFiles = fs.readdirSync(processedDir).filter(f => f.endsWith('.wav'));
  }
  console.log(`• Physical WAV files in datasets/${lang}/processed: ${physicalFiles.length}`);

  for (const split of splits) {
    const manifestFile = path.join(metaDir, `${split}.jsonl`);
    if (!fs.existsSync(manifestFile)) {
      console.log(`  [!] Manifest missing: ${manifestFile}`);
      continue;
    }

    const items = DatasetValidator.loadItems(manifestFile);
    let missingInSplit = 0;
    let splitDuration = 0;
    const splitSpeakers = new Set();

    for (const item of items) {
      const audioRel = item.audio_filepath || item.audio_path;
      const fullPath = path.join(ROOT_DIR, audioRel);

      if (fs.existsSync(fullPath)) {
        totalAudioFilesOnDisk++;
        // Check duration if available in metadata
        splitDuration += Number(item.duration || 0);
      } else {
        missingInSplit++;
        totalMissingFiles++;
      }

      if (seenAudio.has(audioRel)) {
        duplicateAudio.add(audioRel);
      }
      seenAudio.add(audioRel);

      if (item.text && item.text.trim().length > 0) {
        totalValidTranscripts++;
      }

      if (item.speaker_id) {
        splitSpeakers.add(item.speaker_id);
      }
    }

    totalDurationSec += splitDuration;
    splitStats[split] = {
      manifestCount: items.length,
      missingFiles: missingInSplit,
      durationSec: round(splitDuration, 2),
      uniqueSpeakers: splitSpeakers.size,
      speakers: splitSpeakers
    };

    console.log(`• Split '${split}': ${items.length} entries | ${splitSpeakers.size} speakers | ${missingInSplit} missing files | ${round(splitDuration, 2)}s audio`);
  }

  // Speaker overlap check
  const trainSpk = splitStats['train'] ? splitStats['train'].speakers : new Set();
  const valSpk = splitStats['val'] ? splitStats['val'].speakers : new Set();
  const testSpk = splitStats['test'] ? splitStats['test'].speakers : new Set();

  const intersect = (a, b) => [...a].filter(x => b.has(x));
  const leakTrainVal = intersect(trainSpk, valSpk);
  const leakTrainTest = intersect(trainSpk, testSpk);
  const leakValTest = intersect(valSpk, testSpk);

  console.log(`• Speaker overlap (Train ∩ Val):  ${leakTrainVal.length} (Expected 0)`);
  console.log(`• Speaker overlap (Train ∩ Test): ${leakTrainTest.length} (Expected 0)`);
  console.log(`• Speaker overlap (Val ∩ Test):   ${leakValTest.length} (Expected 0)`);
  console.log(`• Duplicate audio paths:          ${duplicateAudio.size}`);

  return {
    language: lang,
    physicalWavCount: physicalFiles.length,
    manifestSamples: (splitStats.train?.manifestCount || 0) + (splitStats.val?.manifestCount || 0) + (splitStats.test?.manifestCount || 0),
    totalDurationSec: round(totalDurationSec, 2),
    totalValidTranscripts,
    totalMissingFiles,
    duplicateAudio: duplicateAudio.size,
    splitStats,
    speakerLeakage: leakTrainVal.length + leakTrainTest.length + leakValTest.length
  };
}

function round(val, dec = 2) {
  return Math.round(val * Math.pow(10, dec)) / Math.pow(10, dec);
}

const auditTelugu = inspectLanguage('telugu');
const auditHindi = inspectLanguage('hindi');
const auditMixed = inspectLanguage('code_mixed');

console.log('\n============================================================');
console.log('  SUMMARY AUDIT ACROSS ALL LOCAL DATASETS');
console.log('============================================================');
console.log(`Total local training utterances across manifests: ${auditTelugu.splitStats.train?.manifestCount + auditHindi.splitStats.train?.manifestCount + auditMixed.splitStats.train?.manifestCount}`);
console.log(`Total local evaluation utterances (val):          ${auditTelugu.splitStats.val?.manifestCount + auditHindi.splitStats.val?.manifestCount + auditMixed.splitStats.val?.manifestCount}`);
console.log(`Total local held-out test utterances:            ${auditTelugu.splitStats.test?.manifestCount + auditHindi.splitStats.test?.manifestCount + auditMixed.splitStats.test?.manifestCount}`);
