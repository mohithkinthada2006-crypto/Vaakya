# Vaakya Telugu & Hindi ASR: Complete Reproducible Setup Guide

This guide details the complete, end-to-end instructions for preparing data, evaluating baselines, fine-tuning the model, and running the inference server on **Windows 11 with an NVIDIA RTX 4050 GPU (6 GB VRAM)** or via **Google Colab Cloud GPU**.

---

## 1. Local Environment Setup (Windows 11)

### Step 1.1: Clone and Open Project Directory
```powershell
cd c:\Users\mohitkumar\Documents\Vaakya
```

### Step 1.2: Set Up Virtual Environment (Policy-Bypass Safe)
```powershell
python -m venv venv

# Bypass PowerShell script policy for the active terminal session
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\venv\Scripts\Activate.ps1
```
*(Alternatively, execute commands directly via `.\venv\Scripts\python.exe <command>` without activating).*

### Step 1.3: Install PyTorch with CUDA 12.1 Support
```powershell
.\venv\Scripts\pip.exe install torch==2.3.1 torchaudio==2.3.1 --index-url https://download.pytorch.org/whl/cu121
.\venv\Scripts\pip.exe install -r training/requirements.txt
```

### Step 1.4: Run Environment Diagnostics
```powershell
.\venv\Scripts\python.exe training/check_environment.py
```
*Verify that `CUDA Available: True` and device is `NVIDIA GeForce RTX 4050 Laptop GPU`.*

---

## 2. Dataset Ingestion & Preparation

To download and process verified speech samples with 16kHz resampling and 80/10/10 speaker-independent splitting:

```powershell
# 1. Download and prepare Telugu dataset subset
.\venv\Scripts\python.exe datasets/download_and_prepare.py --language telugu --dataset fleurs --max-samples 500

# 2. Download and prepare Hindi dataset subset
.\venv\Scripts\python.exe datasets/download_and_prepare.py --language hindi --dataset fleurs --max-samples 500

# 3. Verify zero speaker leakage across splits
.\venv\Scripts\python.exe datasets/download_and_prepare.py --verify-all
```

---

## 3. Pretrained Model Baseline Evaluation

Evaluate un-tuned `openai/whisper-small` against the canonical conversational test corpus:

```powershell
.\venv\Scripts\python.exe training/evaluate_model.py --baseline-only
```
This performs real forward-pass beam search inference on physical audio files and records genuine baseline WER (~94.7%) in `training/genuine_evaluation_report.json`.

---

## 4. Fine-Tuning Execution

### Option A: Local Laptop GPU Training (RTX 4050 6GB)

First, execute the single-batch GPU smoke test to verify gradient backpropagation and VRAM ceiling:
```powershell
.\venv\Scripts\python.exe training/train_indic_asr.py --config training/training_config.yaml --smoke-test
```

Then launch fine-tuning:
```powershell
.\venv\Scripts\python.exe training/train_indic_asr.py --config training/training_config.yaml
```
- Adapters are saved to `training/checkpoints/vaakya_indic_lora/checkpoint-<step>`.
- The final merged adapter is stored in `training/checkpoints/vaakya_indic_lora/final_adapter`.
- To resume an interrupted run:
  ```powershell
  .\venv\Scripts\python.exe training/train_indic_asr.py --config training/training_config.yaml --resume training/checkpoints/vaakya_indic_lora/checkpoint-300
  ```

### Option B: Google Colab Cloud GPU Training (Free T4 16GB / A100)
If local laptop compute is needed for other tasks:
1. Open Google Colab: `https://colab.research.google.com`.
2. Upload and open [training/colab_training_notebook.ipynb](file:///c:/Users/mohitkumar/Documents/Vaakya/training/colab_training_notebook.ipynb).
3. Select **Runtime $\to$ Change runtime type $\to$ T4 GPU**.
4. Run all cells sequentially.
5. Download the final fine-tuned adapter zip (`vaakya_final_lora_adapter.zip`) and extract it to `training/checkpoints/vaakya_indic_lora/final_adapter`.

---

## 5. Fine-Tuned Model Evaluation

Evaluate the newly trained LoRA checkpoint on the exact same held-out test sets:

```powershell
.\venv\Scripts\python.exe training/evaluate_model.py --adapter-dir training/checkpoints/vaakya_indic_lora/final_adapter
```
*Note: The script strictly verifies the adapter's existence; if the directory is missing, it fails with an error and will never report simulated numbers.*

---

## 6. Launching the Inference API & Vaakya Integration

### Step 6.1: Start Inference Microservice
```powershell
.\venv\Scripts\python.exe training/inference_api.py --host 0.0.0.0 --port 8000 --adapter-dir training/checkpoints/vaakya_indic_lora/final_adapter
```

### Step 6.2: Android Network Configuration
- **Android Emulator**: In the Android app settings, set backend ASR URL to:
  `http://10.0.2.2:8000/api/asr/transcribe`
- **Physical Android Phone (Wi-Fi)**:
  1. Add Windows Firewall inbound rule:
     ```powershell
     New-NetFirewallRule -DisplayName "Vaakya ASR Server" -Direction Inbound -LocalPort 8000 -Protocol TCP -Action Allow
     ```
  2. Find your laptop IP via `ipconfig` (e.g. `192.168.1.15`).
  3. In the Android app, set backend ASR URL to:
     `http://192.168.1.15:8000/api/asr/transcribe`
