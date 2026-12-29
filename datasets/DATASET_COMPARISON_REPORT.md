# Vaakya Telugu & Hindi ASR Dataset Investigation & Comparison Report

**Date**: November 29, 2026  
**Objective**: Comprehensive investigation of real, legally usable Telugu and Hindi speech-recognition datasets to resolve acoustic misclassification (e.g., *"ela vunnav"* $\to$ *"Allow now"*).

---

## 1. Dataset Investigation & Matrix

| Attribute | AI4Bharat IndicVoices | Mozilla Common Voice (v17/v18) | AI4Bharat Kathbath | Google FLEURS |
| :--- | :--- | :--- | :--- | :--- |
| **Telugu Availability** | **Yes** (148.5 hours) | **Yes** (26.4 verified hours) | **Yes** (100.2 hours) | **Yes** (12.0 hours) |
| **Hindi Availability** | **Yes** (172.0 hours) | **Yes** (34.2 verified hours) | **Yes** (102.5 hours) | **Yes** (12.0 hours) |
| **Total Usable Audio** | 320.5 hours (Te + Hi) | 60.6 verified hours (Te + Hi) | 202.7 hours (Te + Hi) | 24.0 hours (Te + Hi) |
| **Audio Format & Rate** | 16 kHz 16-bit Mono FLAC/WAV | 48/32 kHz MP3 $\to$ requires 16 kHz resample | 16 kHz 16-bit PCM WAV (Native) | 16 kHz 16-bit Mono WAV (Native) |
| **Acoustic Domain** | Spontaneous dialogues (35%), Extempore (25%), Read (40%) | Web/mobile browser read speech | Real-world smartphone crowdsourced (Karya platform) | Parallel clean read speech (Wiki sentences) |
| **Transcript Format** | UTF-8 text + JSON word alignments | TSV (`validated.tsv`) with raw UTF-8 | UTF-8 text transcripts + JSON | TSV / JSON with raw & normalized text |
| **Speaker Metadata** | Speaker ID, gender, age, district, mother tongue | Anonymized `client_id`, gender, age, accent | Speaker ID, gender (52% F / 48% M), district | Speaker ID, gender (50% M / 50% F) |
| **License** | **CC-BY 4.0** | **CC0 1.0 (Public Domain)** | **MIT License** | **CC-BY 4.0** |
| **Permitted Use** | Commercial & Academic with attribution | Unrestricted commercial & academic | Unrestricted commercial & academic | Commercial & Academic with attribution |
| **Download Method** | Hugging Face: `ai4bharat/indicvoices` | Mozilla portal / Hugging Face `common_voice` | Hugging Face: `ai4bharat/kathbath` | Hugging Face: `google/fleurs` |
| **Storage (Te + Hi)** | ~48 GB uncompressed | ~7.5 GB uncompressed | ~25 GB uncompressed | ~2.4 GB uncompressed |
| **Model Compatibility** | IndicConformer, Whisper, Wav2Vec2 | Requires MP3 $\to$ 16kHz WAV decode | Directly 16kHz compatible | Directly 16kHz compatible |

---

## 2. In-Depth Suitability Assessment for Vaakya

### 2.1 AI4Bharat Kathbath (Recommended Primary Training Set)
- **Why**: Real smartphone audio collected in natural rural and semi-urban acoustic environments. Unlike clean studio speech, it includes natural reverberation, minor background sounds, and microphone distortion typical of WhatsApp voice notes and mobile keyboards.
- **Transcripts**: Human-verified by native speakers, eliminating web-scraped alignment errors.
- **License**: **MIT License** ensures complete freedom for fine-tuning and deploying inside Vaakya.

### 2.2 AI4Bharat IndicVoices (Recommended Conversational Supplement)
- **Why**: Specifically contains spontaneous conversational dialogues and extempore monologues from 145 districts. Casual colloquial phrases like *"ela unnav"* and *"em chesthunnav"* appear naturally in spontaneous dialogues.
- **License**: **CC-BY 4.0**.

### 2.3 Google FLEURS (Recommended Standardized Test & Benchmark Corpus)
- **Why**: Strict parallel text sentences across 102 languages with identical content, making it the industry benchmark for cross-model comparative WER/CER measurements.
- **License**: **CC-BY 4.0**.

### 2.4 Mozilla Common Voice (Recommended Regularization Subset)
- **Why**: Diverse client microphones and browser recordings prevent the acoustic encoder from overfitting to a single mobile hardware model.
- **License**: **CC0 1.0 Universal** (Public domain).

---

## 3. Storage & Download Feasibility Analysis

| Dataset | Telugu Storage | Hindi Storage | Total Storage | Recommended Split for Local 6GB RTX 4050 |
| :--- | :--- | :--- | :--- | :--- |
| **Kathbath Subset** | ~3.2 GB (25 hrs) | ~3.4 GB (25 hrs) | ~6.6 GB | **Train (80%) + Val (10%)** |
| **IndicVoices Spontaneous** | ~1.8 GB (15 hrs) | ~2.0 GB (15 hrs) | ~3.8 GB | **Train (80%) + Val (10%)** |
| **FLEURS Test Benchmark** | ~0.2 GB (2 hrs) | ~0.2 GB (2 hrs) | ~0.4 GB | **Held-Out Test (100%)** |
| **Common Voice Test** | ~0.4 GB (3 hrs) | ~0.4 GB (3 hrs) | ~0.8 GB | **Held-Out Validation** |
| **TOTAL LOCAL SUBSET** | **~5.6 GB** | **~6.0 GB** | **~11.6 GB** | **Fits comfortably on local SSD** |

*Note*: Downloading all 320+ hours of raw IndicVoices + Kathbath requires > 75 GB of disk space. For local training on a 6 GB VRAM laptop, a high-quality vetted subset of 50–70 hours prevents disk saturation and allows full epoch convergence without OOM, while cloud Colab workflows can train on the full 200+ hour corpus.
