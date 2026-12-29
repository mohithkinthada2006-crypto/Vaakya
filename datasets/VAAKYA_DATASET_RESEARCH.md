# VAAKYA — TELUGU & HINDI SPEECH DATASET RESEARCH & ACQUISITION PLAN

**Date**: November 29, 2026  
**Author**: Senior Multilingual ASR Data Engineer  
**Project**: Vaakya Voice-to-Message Assistant  
**Hardware Environment**: Windows 11, Intel Core i5-13420H, 16 GB RAM, NVIDIA RTX 4050 (6 GB VRAM)  
**Disk Environment**: Drive `C:\` with ~82 GB free space (Minimum safety reserve: 10 GB)  
**Target Model**: `openai/whisper-small` with LoRA fine-tuning  

---

## 1. Comprehensive Investigation of Primary Candidate Datasets

Official sources verified through official dataset cards, documentation, and repository specifications:

| Dataset | Official Repository / URL | Current Version | Telugu Availability | Hindi Availability | Audio Format & Sample Rate | Transcript Format | Speaker Metadata | Official Splits | License & Commercial Use |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- | :--- | :--- | :--- |
| **Google FLEURS** | [`google/fleurs`](https://huggingface.co/datasets/google/fleurs) | 1.0.0 | **~10.0 hrs** (2,300+ clips) | **~10.5 hrs** (2,500+ clips) | Native 16 kHz Mono WAV | Human-verified UTF-8; raw & normalized | Yes (`speaker_id`, `gender`) | Train, Validation, Test | **CC-BY 4.0** (Commercial permitted with attribution) |
| **OpenSLR 66 (Telugu)** | [`openslr.org/66`](https://www.openslr.org/66/) | 1.0 (SLR66) | **~15.6 hrs** (4,500+ clips) | N/A (Telugu only) | Native 16 kHz 16-bit Mono WAV | `line_index.tsv` with Telugu Unicode | Yes (Multi-speaker crowdsourced) | Single release with speaker tags | **CC-BY-SA 4.0** (Commercial permitted with ShareAlike) |
| **OpenSLR 104 (Hindi-English Code-Mixed)** | [`openslr.org/104`](https://www.openslr.org/104/) | 1.0 (MUCS Sub-task 2) | N/A (Hindi-English only) | **~90.0 hrs** train, **~5.0 hrs** test | Native 16 kHz 16-bit Mono WAV | Spoken tutorial transcripts with sentence timestamps | Yes (Multi-speaker spoken tutorial recordings) | Train (`Hindi-English_train.tar.gz`) & Test | **CC-BY-SA 4.0** (Commercial permitted with ShareAlike) |
| **AI4Bharat Kathbath** | [`ai4bharat/kathbath`](https://huggingface.co/datasets/ai4bharat/kathbath) | v1.0 (IndicSUPERB) | **~154.9 hrs** | **~150.2 hrs** | Parquet / `.m4a` audio $\to$ 16 kHz resample | Human-labeled text files / Parquet | Yes (`speakerID-sentenceID-gender.m4a`) | Train, Valid, Test-Known, Test-Unknown | **CC-BY 4.0 / MIT** (**Gated** on Hugging Face; requires HF auth token) |
| **AI4Bharat IndicVoices** | [`ai4bharat/IndicVoices`](https://huggingface.co/datasets/ai4bharat/IndicVoices) | v1.0 (2024) | **~148.5 hrs** | **~172.0 hrs** | 16 kHz FLAC/WAV | Word & character aligned UTF-8 text | Yes (Age, gender, district, mother tongue) | Train, Valid, Test across read/extempore/convo | **CC-BY 4.0** (**Gated** on Hugging Face; requires HF auth token) |
| **Mozilla Common Voice** | [`commonvoice.mozilla.org`](https://commonvoice.mozilla.org/) / Data Collective | Corpus 27.0 | **~2.5 hrs** validated | **~15.7 hrs** validated (~26.7h total) | 48/32 kHz MP3 $\to$ requires 16 kHz decode | TSV (`validated.tsv`) UTF-8 | Hashed `client_id`, demographic self-reports | Train, Dev, Test | **CC0 1.0 (Public Domain)** (Hosted via Mozilla Data Collective) |

---

## 2. Additional Speech Corpora Discovered

1. **OpenSLR 104 (Hindi-English Code-Switching Corpus)**:
   - **Crucial Discovery**: Built for the MUCS 2021 challenge specifically covering **Hindi-English code-switched speech** (~90 hours training, ~5 hours test) from technical spoken tutorials. This directly solves the Hindi-English code-switching requirement without synthetic fabrication.
2. **OpenSLR 66 (Crowdsourced High-Quality Telugu Speech Data Set)**:
   - Contains ~15.6 hours of high-SNR crowdsourced read speech by native volunteers with speaker IDs and gender tags, freely downloadable from `openslr.org/66/` under CC-BY-SA 4.0.
3. **IIT Kharagpur Shruti Telugu & Hindi Corpora**:
   - Contains studio-recorded read speech for acoustic modeling (~10-15 hours per language).
4. **Google FLEURS (`google/fleurs`)**:
   - Fully open, un-gated, streaming-compatible dataset hosted directly on Hugging Face without access gates or credentials, providing 10-12 hours each of clean Telugu (`te_in`) and Hindi (`hi_in`).

---

## 3. Detailed Dataset Comparison Matrix for Vaakya

| Evaluation Dimension | Google FLEURS | OpenSLR 66 & 104 | AI4Bharat Kathbath | AI4Bharat IndicVoices | Mozilla Common Voice |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Telugu Coverage** | 10.0 hrs | 15.6 hrs | 154.9 hrs | 148.5 hrs | 2.5 hrs |
| **Hindi Coverage** | 10.5 hrs | 90.0 hrs (Code-Mixed) | 150.2 hrs | 172.0 hrs | 15.7 hrs |
| **Conversational Diversity** | Read speech | Tutorial & Read | Mobile crowdsourced | Spontaneous dialogue + Extempore | Browser read speech |
| **Code-Mixed Coverage** | Minimal | **Highest for Hindi (SLR104)** | Incidental loan words | Conversational loan words | Minimal |
| **Speaker Diversity** | ~60 speakers/lang | 40+ (Te), 100+ (Hi) | 1,200+ speakers | 1,500+ speakers | 100+ speakers |
| **Hugging Face Accessibility** | **Public & Direct** | **Public & Direct** | **Gated (Auth Token)** | **Gated (Auth Token)** | Data Collective Login |
| **Storage Requirement (Te+Hi)** | **~2.4 GB** | **~8.5 GB** | ~25.0 GB | ~48.0 GB | ~7.5 GB |
| **Fit in 82 GB Disk** | **Safe (< 3%)** | **Safe (< 10%)** | Requires selective slice | Requires selective slice | Safe (< 10%) |

---

## 4. Multi-Stage Acquisition Strategy

To achieve real-world conversational robustness without exhausting disk space or violating licensing, we plan a 3-stage acquisition:

```
┌────────────────────────────────────────────────────────────────────────┐
│ STAGE A: INITIAL VALIDATION & BENCHMARK SUBSET (~5-10 Hours)           │
│ • Google FLEURS Telugu (`te_in`) - 5 hrs                               │
│ • Google FLEURS Hindi (`hi_in`) - 5 hrs                                │
│ • Storage: ~1.5 GB | Un-gated public download | Immediate validation    │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│ STAGE B: FIRST REAL TRAINING CORPUS (~40-50 Hours Total)                │
│ • OpenSLR 66 Telugu High-Quality Corpus: ~15.6 hrs                     │
│ • OpenSLR 104 Hindi-English Code-Mixed Corpus: ~25.0 hrs (Subset)      │
│ • Google FLEURS Held-Out Test Splits: ~2.0 hrs                         │
│ • Storage: ~6.5 GB | Fully Public & Resumable | Code-Mixing Enabled    │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│ STAGE C: LARGE-SCALE EXPANDED CORPUS (100+ Hours Total)                │
│ • AI4Bharat Kathbath (Telugu & Hindi): 25-50 hrs slice via token       │
│ • AI4Bharat IndicVoices Conversational Subset                          │
│ • Execution on Google Colab or External Drive (Storage: ~25-35 GB)     │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 5. Storage Management & Drive Space Audit

- **Reported Free Space on C:**: ~82.0 GB
- **Minimum Safety Reserve**: 10.0 GB
- **Maximum Permissible Usage for Datasets**: $82.0 - 10.0 = \mathbf{72.0\text{ GB}}$
- **Stage A + Stage B Storage Footprint**:
  - Raw compressed audio archives: ~4.5 GB
  - Extracted & 16 kHz Mono WAV audio: ~5.8 GB
  - Normalized manifests & JSONL metadata: ~0.1 GB
  - Temporary processing buffer: ~3.0 GB
  - **Total Required Storage**: **~13.4 GB** (Leaves **~68.6 GB** free on C:, well above the 10 GB safety reserve).

---

## 6. Speaker-Independent Splitting & Zero-Leakage Policy

1. **Strict Partition Formula**:
   $$\text{Speakers}(\text{Train}) \cap \text{Speakers}(\text{Val}) = \emptyset$$
   $$\text{Speakers}(\text{Train}) \cap \text{Speakers}(\text{Test}) = \emptyset$$
   $$\text{Speakers}(\text{Val}) \cap \text{Speakers}(\text{Test}) = \emptyset$$
2. **Preservation of Official Test Benchmarks**:
   The official Google FLEURS `test` split and OpenSLR 104 `test` split are **strictly quarantined as held-out test sets** and never merged into training folds.
3. **Speaker Mapping**:
   Every utterance retains its original speaker identifier (e.g. `FLEURS_SPK_042`, `SLR66_SPK_M01`). Greedy bin-packing partitions speakers by total duration into 80% train, 10% validation, and 10% test.

---

## 7. Dataset Quality Control Specifications

Every ingested audio recording must pass 9 quality gates:
1. **Readable Format**: Must decode via `torchaudio` or `soundfile` without throwing header or stream exceptions.
2. **Standard 16 kHz Mono**: Resampled from native rate to exact 16,000 Hz, 16-bit Signed PCM, single channel.
3. **Duration Bounds**: $0.5\text{ s} \le \text{Duration} \le 30.0\text{ s}$ (matches Whisper 30-second log-mel attention window).
4. **Clipping Rejection**: Waveforms with $> 1\%$ samples at digital maximum ($\pm 1.0$) are normalized or rejected.
5. **Silence Trimming**: Excessive leading/trailing silence ($> 1.5\text{ s}$) trimmed using energy threshold ($< -40\text{ dBFS}$).
6. **Transcript Integrity**: Non-empty, non-whitespace, containing valid Telugu (`\u0C00-\u0C7F`) or Devanagari (`\u0900-\u097F`) or Latin (`a-zA-Z`) Unicode codepoints.
7. **Unicode NFC Normalization**: Strict NFC composition unifying combining characters and vowel signs (*vattulu* and *maatras*).
8. **Original vs Normalized Preservation**: `raw_transcript` stored untouched; `normalized_transcript` stored separately.
9. **Deduplication**: Identical audio hash or identical speaker transcript pairs deduplicated.

---

## 8. Code-Mixed Speech Strategy

- **The Genuine Hindi-English Resource**: OpenSLR 104 provides authentic spoken tutorial audio where speakers naturally alternate between Hindi and English (e.g. *"Python mein function define karne ke liye `def` keyword use karte hain"*).
- **Telugu-English Code-Mixing**: As verified by academic research (MUCS 2021), no large standalone open Telugu-English code-switched corpus exists on OpenSLR. Therefore, Telugu-English code-mixing is captured through:
  1. Spontaneous conversational subsets of AI4Bharat IndicVoices (which contain natural technical loan words like *Meeting*, *Office*, *College*, *Phone*).
  2. Curated conversational benchmark samples with verified ground truth.
  3. Preserving English words in Latin script within the Telugu transcripts without transliteration corruption.
