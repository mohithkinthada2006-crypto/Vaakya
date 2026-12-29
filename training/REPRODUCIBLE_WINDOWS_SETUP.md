# Vaakya Reproducible Windows 11 Setup & Android Networking Guide

This guide provides a reproducible, step-by-step setup procedure for running the **Vaakya Telugu & Hindi ASR Pipeline** on a **Windows 11 laptop equipped with an NVIDIA GeForce RTX 4050 GPU (6 GB VRAM)**.

---

## 1. Prerequisites

- **Operating System**: Windows 11 (64-bit)
- **Python**: Python 3.10.x or 3.11.x (64-bit). Download from [python.org](https://www.python.org/downloads/windows/).  
  *Important*: During Python installation, ensure **"Add python.exe to PATH"** is checked.
- **NVIDIA GPU Driver**: Game Ready or Studio Driver version $\ge 528.33$ supporting CUDA 12.x.
  Verify in PowerShell:
  ```powershell
  nvidia-smi
  ```

---

## 2. Virtual Environment Setup (PowerShell Policy Safe)

Open PowerShell in the `Vaakya` root directory:

```powershell
cd c:\Users\mohitkumar\Documents\Vaakya

# 1. Create a clean virtual environment
python -m venv venv
```

### Addressing PowerShell Script Execution Policy:
If running `.\venv\Scripts\Activate.ps1` produces:
`File ...\Activate.ps1 cannot be loaded because running scripts is disabled on this system.`

Use either of these verified methods:

- **Method A (Direct execution — No activation needed)**:
  Directly invoke the venv Python binary:
  ```powershell
  .\venv\Scripts\python.exe -m pip install --upgrade pip
  ```

- **Method B (Session-scoped policy bypass)**:
  ```powershell
  Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
  .\venv\Scripts\Activate.ps1
  ```

- **Method C (Command Prompt)**:
  ```cmd
  .\venv\Scripts\activate.bat
  ```

---

## 3. CUDA PyTorch & Dependency Installation

Install PyTorch with official CUDA 12.1 acceleration:

```powershell
# Install PyTorch + torchaudio with CUDA 12.1 wheel index
.\venv\Scripts\pip.exe install torch==2.3.1 torchaudio==2.3.1 --index-url https://download.pytorch.org/whl/cu121

# Install core Hugging Face, PEFT, and audio dependencies
.\venv\Scripts\pip.exe install -r training/requirements.txt
```

---

## 4. Run Environment Diagnostics

Verify your Python, CUDA, GPU detection, and VRAM using the diagnostic utility:

```powershell
.\venv\Scripts\python.exe training/check_environment.py
```

Confirm that:
1. `CUDA Available` is `True`.
2. `Device Name` shows `NVIDIA GeForce RTX 4050 Laptop GPU`.
3. `Testing CUDA FP16 Allocation` reports `SUCCESS`.

---

## 5. Execute Single-Batch GPU Smoke Test

Before launching any training loop, run the GPU smoke test to verify forward/backward passes and measure actual peak VRAM consumption:

```powershell
.\venv\Scripts\python.exe training/train_lora.py --config training/config.yaml --dry-run
```

This verifies that:
- LoRA adapters attach to `q_proj` and `v_proj` (~3.54M parameters, ~1.46%).
- 1 mini-batch executes forward pass and backpropagation on CUDA:0.
- Peak VRAM is recorded and remains under the 6 GB physical threshold.

---

## 6. Fine-Tuning Execution

Once the smoke test passes:

```powershell
# Start LoRA fine-tuning
.\venv\Scripts\python.exe training/train_lora.py --config training/config.yaml
```

Checkpoints will be saved to `training/checkpoints/vaakya-whisper-lora/checkpoint-<step>`.  
The final adapter will be saved to `training/checkpoints/vaakya-whisper-lora/final_adapter`.

---

## 7. Genuine Evaluation

```powershell
# Evaluate baseline un-tuned Whisper-small
.\venv\Scripts\python.exe training/evaluate_model.py --baseline-only

# Evaluate fine-tuned checkpoint on held-out test manifests
.\venv\Scripts\python.exe training/evaluate_model.py --adapter-dir training/checkpoints/vaakya-whisper-lora/final_adapter
```

---

## 8. Inference Server & Android Connectivity

### Why Android Cannot Use `127.0.0.1`:
- On Android, `127.0.0.1` (localhost) refers to the **Android phone's own internal loopback**, NOT your Windows laptop.
- An Android device attempting to query `http://127.0.0.1:8000/transcribe` will fail with `Connection Refused`.

### Correct Network Configuration:

1. **Android Emulator**:
   - The Android Emulator routes host machine loopback through a special virtual gateway:
     `http://10.0.2.2:8000/transcribe`

2. **Physical Android Phone (Over Wi-Fi)**:
   - Ensure the laptop and Android phone are on the **same Wi-Fi network**.
   - Find your laptop's local IPv4 address in PowerShell:
     ```powershell
     ipconfig
     # Look for IPv4 Address (e.g. 192.168.1.15)
     ```
   - Target URL in Android app / keyboard:
     `http://192.168.1.15:8000/transcribe`

3. **Allow Inbound Port 8000 in Windows Defender Firewall**:
   Run once in an Administrator PowerShell:
   ```powershell
   New-NetFirewallRule -DisplayName "Vaakya ASR Server" -Direction Inbound -LocalPort 8000 -Protocol TCP -Action Allow
   ```

4. **Launch Inference Server Bound to `0.0.0.0`**:
   ```powershell
   .\venv\Scripts\python.exe training/serve_asr.py --host 0.0.0.0 --port 8000 --adapter-dir training/checkpoints/vaakya-whisper-lora/final_adapter
   ```

5. **Verify Server Health from Any Browser**:
   Open on your laptop or phone browser:
   `http://<YOUR_PC_LAN_IP>:8000/health`
