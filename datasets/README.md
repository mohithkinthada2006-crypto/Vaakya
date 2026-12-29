# VAAKYA MULTILINGUAL ASR DATASETS

This directory maintains the training, validation, and benchmark evaluation speech datasets for Telugu, Hindi, English, and code-mixed speech.

---

## Directory Structure

```
datasets/
├── telugu/
│   ├── audio/              # 16 kHz Mono WAV audio recordings
│   ├── transcripts/        # Reference ground-truth text (.txt / UTF-8)
│   └── metadata/
│       └── manifest.json   # Validated dataset manifest
├── hindi/
│   ├── audio/
│   ├── transcripts/
│   └── metadata/
│       └── manifest.json
├── english/
│   ├── audio/
│   ├── transcripts/
│   └── metadata/
│       └── manifest.json
├── code_mixed/
│   ├── audio/              # Telugu-English / Hindi-English conversational speech
│   ├── transcripts/
│   └── metadata/
│       └── manifest.json
├── dataset-validator.js    # Manifest integrity & speaker-leakage checker
└── README.md
```

---

## Approved & Verified Open Indian Speech Datasets

To ensure legal compliance and avoid synthetic hallucination, all audio training and benchmark corpora must originate from approved open-source licenses:

1. **AI4Bharat Kathbath (Telugu & Hindi)**:
   - **Source**: Indian Institute of Technology Madras (IIT Madras) / AI4Bharat
   - **Coverage**: 1680 total hours across 12 Indian languages (~100 hours of Telugu, ~100 hours of Hindi)
   - **License**: MIT License (Commercial & Non-commercial permitted)
   - **Sampling Rate**: 16 kHz, 16-bit PCM WAV
   - **URL**: `https://github.com/AI4Bharat/indicwav2vec`

2. **AI4Bharat IndicVoices (Telugu)**:
   - **Source**: AI4Bharat / Bhashini (National Language Translation Mission)
   - **Coverage**: Real conversational, extempore, and read speech across 140+ districts in India, including Andhra Pradesh & Telangana rural and urban speakers.
   - **License**: Creative Commons Attribution 4.0 International (CC-BY 4.0)
   - **URL**: `https://indicvoices.ai4bharat.org`

3. **Mozilla Common Voice (Telugu & Hindi)**:
   - **Source**: Mozilla Foundation
   - **License**: Creative Commons CC0 (Public Domain Dedication)
   - **URL**: `https://commonvoice.mozilla.org/te`

---

## Manifest Schema Requirements

Every sample in `manifest.json` must adhere to:
```json
{
  "id": "TE-SAMPLE-0001",
  "audio_path": "audio/te_0001.wav",
  "language": "te-IN",
  "transcript": "ఎలా ఉన్నావ్?",
  "speaker_id": "SPK-TE-101",
  "gender": "male",
  "age_group": "25-35",
  "recording_conditions": "quiet_indoor",
  "source": "AI4Bharat-Kathbath",
  "license": "MIT"
}
```

Run validation at any time:
```bash
node -e "const { DatasetValidator } = require('./datasets/dataset-validator'); console.log(DatasetValidator.validate('./datasets/telugu/metadata/manifest.json'));"
```
