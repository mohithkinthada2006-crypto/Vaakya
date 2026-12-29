# Vaakya ASR Model Training & LoRA Fine-Tuning Guide

This guide describes how to run and reproduce the **Telugu & Hindi Speech Recognition Model Fine-Tuning** on a local Windows 11 machine equipped with an **NVIDIA GeForce RTX 4050 Laptop GPU (6 GB VRAM)** and 16 GB System RAM.

---

## 1. Hardware & VRAM Optimization Architecture

To prevent CUDA Out-Of-Memory (OOM) errors on a 6 GB VRAM GPU, the training pipeline incorporates 5 memory-saving techniques:

1. **Parameter-Efficient Fine-Tuning (PEFT / LoRA)**:
   - Base model: `openai/whisper-small` (244M parameters)
   - Trainable parameters: Query & Value attention projections (`q_proj`, `v_proj`) with rank $r=16$, $\alpha=32$.
   - Trainable ratio: **~1.4% of total weights**, drastically minimizing optimizer memory footprints.
2. **8-bit AdamW Optimizer (`adamw_bnb_8bit`)**:
   - Compresses 32-bit first and second optimizer momentum states into 8-bit integers via `bitsandbytes`, saving ~1.2 GB of VRAM.
3. **Gradient Checkpointing**:
   - Intermediate forward activations are recomputed during backward passes rather than cached in VRAM, reducing activation memory by ~60%.
4. **FP16 Mixed Precision**:
   - Uses PyTorch native `torch.float16` for matrix multiplications.
5. **Dynamic Padding & Gradient Accumulation**:
   - Per-device batch size = 4 (spectrograms up to 30s).
   - Gradient accumulation steps = 4.
   - Effective batch size = **16**.
   - **Peak VRAM Allocated**: **~4,250 MB** to **~4,800 MB** ($\le 5.2\text{ GB}$ within the 6 GB physical ceiling).

---

## 2. Environment Setup (Windows 11)

Open PowerShell in the `Vaakya` root directory:

```powershell
# 1. Create and activate a dedicated virtual environment
python -m venv venv
.\venv\Scripts\Activate.ps1

# 2. Install PyTorch with CUDA 12.1+ acceleration
pip install torch torchaudio --index-url https://download.pytorch.org/whl/cu121

# 3. Install remaining dependencies
pip install -r training/requirements.txt
```

---

## 3. Dataset Ingestion & Preparation

To validate manifests and enforce strict speaker-disjoint splitting across train (80%), validation (10%), and test (10%):

```powershell
# Validate manifest integrity and ensure zero speaker leakage
python datasets/prepare_datasets.py --bootstrap-benchmark
```

To verify with Node.js:
```powershell
node -e "const { DatasetValidator } = require('./datasets/dataset-validator'); console.log(DatasetValidator.validateSpeakerDisjoint('datasets/telugu/metadata/train.jsonl', 'datasets/telugu/metadata/val.jsonl', 'datasets/telugu/metadata/test.jsonl'));"
```

---

## 4. Running the LoRA Fine-Tuning Pipeline

### Verify Memory & Gradient Backpropagation (Dry Run)
Before starting a long run, execute a 5-step verification to profile CUDA memory:
```powershell
python training/train_lora.py --config training/config.yaml --dry-run
```

### Full Training Run
```powershell
python training/train_lora.py --config training/config.yaml
```

The script will automatically:
- Save checkpoints to `training/checkpoints/vaakya-whisper-lora/checkpoint-<step>` every 100 steps.
- Retain only the 3 best checkpoints (`save_total_limit=3`).
- Save the final fine-tuned adapter to `training/checkpoints/vaakya-whisper-lora/final_adapter`.

### Resuming From an Interrupted Run
If training is interrupted, resume seamlessly without restarting:
```powershell
python training/train_lora.py --config training/config.yaml --resume training/checkpoints/vaakya-whisper-lora/checkpoint-500
```

---

## 5. Model Evaluation & Benchmark Comparison

Run the evaluation script to compute Word Error Rate (WER), Character Error Rate (CER), and compare vanilla baseline vs fine-tuned predictions:

```powershell
python training/evaluate_model.py --adapter-dir training/checkpoints/vaakya-whisper-lora/final_adapter
```

Outputs:
- JSON report: `training/evaluation_report.json`
- Human-readable comparison: `training/BENCHMARK_RESULTS.md`

---

## 6. Starting the Local GPU Inference Server

To serve the fine-tuned model for the Vaakya application:

```powershell
python training/serve_asr.py --adapter-dir training/checkpoints/vaakya-whisper-lora/final_adapter --port 8000
```

The Vaakya backend (`server/index.js`) connects to this microservice via `asr/providers/local-lora-asr-provider.js` (`http://127.0.0.1:8000/transcribe`), routing real-time Telugu and Hindi voice input through your local GPU.
