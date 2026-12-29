# Vaakya ASR Environment Diagnostics & Troubleshooting

**Platform**: Windows 11 (64-bit)  
**Target Hardware**: NVIDIA GeForce RTX 4050 Laptop GPU (6 GB VRAM, Compute Capability 8.9), 16 GB System RAM  
**Tool**: [training/check_environment.py](file:///c:/Users/mohitkumar/Documents/Vaakya/training/check_environment.py)

---

## 1. Audit of Observed Environment Failures

### Failure 1: PowerShell Virtual Environment Activation Blocked
- **Symptom**: `.\venv\Scripts\Activate.ps1 cannot be loaded because running scripts is disabled on this system.`
- **Root Cause**: Windows 11 defaults PowerShell's `ExecutionPolicy` to `Restricted` to prevent arbitrary `.ps1` script execution.
- **Resolution**:
  1. **Direct venv execution (Recommended)**: Invoke the virtual environment's Python directly without modifying security policies:
     ```powershell
     .\venv\Scripts\python.exe training/check_environment.py
     ```
  2. **Process-scoped policy bypass**: Temporarily permit scripts for the active PowerShell session:
     ```powershell
     Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
     .\venv\Scripts\Activate.ps1
     ```
  3. **Command Prompt (CMD)**:
     ```cmd
     .\venv\Scripts\activate.bat
     ```

---

### Failure 2: CUDA PyTorch Installation Failure & "No CUDA device detected"
- **Symptom**: `PyTorch reports 'No CUDA device detected'` and `torch.cuda.is_available()` returns `False`.
- **Root Cause**: Running `pip install torch` from standard PyPI defaults to CPU-only binary wheels on Windows (~200 MB) unless the explicit PyTorch CUDA wheel repository is specified.
- **Resolution**:
  Must install using the official CUDA 12.1 index:
  ```powershell
  pip install torch==2.3.1 torchaudio==2.3.1 --index-url https://download.pytorch.org/whl/cu121
  ```
  Ensure NVIDIA Driver (version $\ge 528.33$) is active. Verify via `nvidia-smi`.

---

### Failure 3: Silent CPU Fallback
- **Symptom**: When CUDA was unavailable, the pipeline silently fell back to CPU and continued with FP32 execution, creating the false impression of GPU acceleration.
- **Root Cause**: Code contained:
  ```python
  device_map = "auto" if torch.cuda.is_available() else "cpu"
  ```
- **Resolution**: Replaced with strict assertion:
  ```python
  if cfg['hardware_optimization']['require_cuda'] and not torch.cuda.is_available():
      raise RuntimeError("[FATAL ERROR] CUDA requested but torch.cuda.is_available() is False.")
  ```
  Training will now fail immediately with clear instructions rather than wasting hours on CPU.

---

### Failure 4: bitsandbytes 8-bit AdamW on Windows 11
- **Symptom**: Attempting to use `optim: "adamw_bnb_8bit"` on Windows crashes with `DLL load failed: The specified module could not be found` or `bitsandbytes was compiled without GPU support`.
- **Root Cause**: `bitsandbytes` C++ CUDA binaries are compiled for Linux. While experimental Windows wheels exist, they frequently fail on standard Windows installations.
- **Architectural Discovery for LoRA on 6 GB VRAM**:
  - In full fine-tuning of Whisper-small (244M params), FP32 AdamW stores 2 states per parameter ($244\text{M} \times 8\text{ bytes} \approx 1.95\text{ GB}$), requiring 8-bit quantization.
  - In **LoRA fine-tuning**, 98.6% of weights are **FROZEN**. Only **~3.5M parameters** (query & value projections) are trained.
  - Standard FP32 AdamW optimizer states for 3.5M parameters require only:
    $$3,538,944 \times 8\text{ bytes} \approx 28.3\text{ MB}$$
  - 8-bit AdamW would save only $\sim 20\text{ MB}$ while introducing unstable C++ DLL failure modes.
- **Resolution**: Use native PyTorch `optim: "adamw_torch"`. It is 100% stable on Windows 11, natively accelerated by PyTorch CUDA, and consumes only 28 MB of optimizer VRAM.

---

### Failure 5: Transformers `evaluation_strategy` Deprecation Crash
- **Symptom**: `Seq2SeqTrainingArguments` raises `ValueError: The following arguments are not valid: ['evaluation_strategy']`.
- **Root Cause**: Transformers v4.41.0 deprecated and removed `evaluation_strategy` in favor of `eval_strategy`.
- **Resolution**: Implemented dynamic version detection in [training/train_lora.py](file:///c:/Users/mohitkumar/Documents/Vaakya/training/train_lora.py):
  ```python
  import transformers
  from packaging import version
  eval_key = "eval_strategy" if version.parse(transformers.__version__) >= version.parse("4.41.0") else "evaluation_strategy"
  training_args_dict[eval_key] = "steps"
  ```

---

## 2. Environment Verification Protocol

Run the automated diagnostic tool:
```powershell
python training/check_environment.py
```

Expected Output on a healthy RTX 4050 system:
```text
[1] PLATFORM & PYTHON SPECIFICATION:
  • OS:              Windows 11
  • Architecture:    AMD64 (64bit)
  • Python Version:  3.10.x / 3.11.x
  • 64-bit Python:   True

[2] PYTORCH & CUDA SUBSYSTEM:
  • PyTorch Version:     2.3.1+cu121
  • CUDA Built With:     12.1
  • CUDA Available:      True
  • Device 0 Name:       NVIDIA GeForce RTX 4050 Laptop GPU
  • Compute Capability:  8.9
  • Total VRAM:          6.00 GB
  [+] Testing CUDA FP16 Allocation: SUCCESS

[4] HUGGING FACE & MODEL TRAINING ECOSYSTEM:
  • transformers   : 4.41.2
    - Supported Eval Arg:  'eval_strategy'
  • peft           : 0.11.1
  • accelerate     : 0.30.1

[5] OPTIMIZER & BITSANDBYTES WINDOWS FEASIBILITY:
  -> RECOMMENDED OPTIMIZER: 'adamw_torch' (native PyTorch, 100% stable on Windows 11).
```
