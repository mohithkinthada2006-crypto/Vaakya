#!/usr/bin/env python3
"""
training/check_environment.py
Rigorous environment diagnostics for Windows 11 + NVIDIA RTX 4050 (6 GB VRAM).

Validates:
1. Python version and architecture.
2. PyTorch installation & CUDA build tag.
3. CUDA runtime availability and GPU device identification.
4. Total, allocated, and free VRAM.
5. FP16 tensor allocation and CUDA kernel execution.
6. Transformers version and Seq2SeqTrainingArguments evaluation parameter naming.
7. PEFT and Accelerate installation.
8. bitsandbytes Windows compatibility vs native PyTorch AdamW recommendation.
9. Audio I/O dependencies (soundfile, librosa, torchaudio).

Usage:
    python training/check_environment.py
    # or directly with project venv:
    .\venv\Scripts\python.exe training/check_environment.py
"""

import sys
import platform
import os
from pathlib import Path

# Fix Windows console UTF-8 output
if sys.stdout.encoding != 'utf-8':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass


def run_diagnostics():
    print("=" * 80)
    print("       VAAKYA ASR TRAINING ENVIRONMENT DIAGNOSTIC TOOL       ")
    print("=" * 80)

    # 1. System & Python Information
    print("\n[1] PLATFORM & PYTHON SPECIFICATION:")
    print(f"  • OS:              {platform.system()} {platform.release()} ({platform.version()})")
    print(f"  • Architecture:    {platform.machine()} ({platform.architecture()[0]})")
    print(f"  • Python Version:  {sys.version.split()[0]}")
    print(f"  • Executable:      {sys.executable}")
    is_64bit = sys.maxsize > 2**32
    print(f"  • 64-bit Python:   {is_64bit}")

    if not is_64bit:
        print("  [CRITICAL ERROR] 32-bit Python detected! PyTorch CUDA requires 64-bit Python.")
        return

    # 2. PyTorch & CUDA Diagnostics
    print("\n[2] PYTORCH & CUDA SUBSYSTEM:")
    try:
        import torch
        print(f"  • PyTorch Version:     {torch.__version__}")
        cuda_built = torch.version.cuda
        print(f"  • CUDA Built With:     {cuda_built if cuda_built else 'CPU-only build'}")
        cuda_avail = torch.cuda.is_available()
        print(f"  • CUDA Available:      {cuda_avail}")

        if cuda_avail:
            device_count = torch.cuda.device_count()
            print(f"  • Device Count:        {device_count}")
            for i in range(device_count):
                dev_name = torch.cuda.get_device_name(i)
                cap = torch.cuda.get_device_capability(i)
                total_mem_gb = torch.cuda.get_device_properties(i).total_memory / (1024**3)
                print(f"  • Device {i} Name:       {dev_name}")
                print(f"  • Compute Capability:  {cap[0]}.{cap[1]}")
                print(f"  • Total VRAM:          {total_mem_gb:.2f} GB")

            # CUDA Tensor Allocation Test
            print("\n  [+] Testing CUDA FP16 Allocation and Kernel Execution...")
            torch.cuda.empty_cache()
            x = torch.randn(1024, 1024, dtype=torch.float16, device="cuda:0")
            y = torch.matmul(x, x)
            alloc_mb = torch.cuda.memory_allocated(0) / (1024**2)
            print(f"      Matrix multiplication successful! Allocated: {alloc_mb:.2f} MB")
            del x, y
            torch.cuda.empty_cache()
        else:
            print("  [WARNING] torch.cuda.is_available() returned False!")
            print("  Root cause analysis:")
            if not cuda_built:
                print("  -> Installed PyTorch is a CPU-only wheel from PyPI.")
                print("  -> FIX: Run:")
                print("     pip install torch torchaudio --index-url https://download.pytorch.org/whl/cu121")
            else:
                print("  -> PyTorch was built with CUDA, but NVIDIA driver or CUDA runtime is missing.")
                print("  -> Check 'nvidia-smi' in PowerShell to verify NVIDIA driver installation.")
    except ImportError:
        print("  [FAIL] PyTorch is not installed in the current environment.")
        print("  -> FIX: pip install torch torchaudio --index-url https://download.pytorch.org/whl/cu121")

    # 3. Audio Libraries
    print("\n[3] AUDIO PROCESSING LIBRARIES:")
    for pkg in ["torchaudio", "soundfile", "librosa", "scipy"]:
        try:
            m = __import__(pkg)
            ver = getattr(m, "__version__", "installed")
            print(f"  • {pkg:<15}: {ver}")
        except ImportError:
            print(f"  • {pkg:<15}: [NOT INSTALLED]")

    # 4. Hugging Face Ecosystem & Training API Checks
    print("\n[4] HUGGING FACE & MODEL TRAINING ECOSYSTEM:")
    try:
        import transformers
        from packaging import version
        t_ver = transformers.__version__
        print(f"  • transformers   : {t_ver}")

        # Check Seq2SeqTrainingArguments evaluation strategy argument compatibility
        is_newer_tf = version.parse(t_ver) >= version.parse("4.41.0")
        supported_eval_arg = "eval_strategy" if is_newer_tf else "evaluation_strategy"
        deprecated_eval_arg = "evaluation_strategy" if is_newer_tf else "eval_strategy"
        print(f"    - Supported Eval Arg:  '{supported_eval_arg}'")
        print(f"    - Deprecated Eval Arg: '{deprecated_eval_arg}' (will cause crash if passed in {t_ver})")

    except ImportError:
        print("  • transformers   : [NOT INSTALLED]")

    for pkg in ["peft", "accelerate", "datasets", "evaluate", "jiwer"]:
        try:
            m = __import__(pkg)
            ver = getattr(m, "__version__", "installed")
            print(f"  • {pkg:<15}: {ver}")
        except ImportError:
            print(f"  • {pkg:<15}: [NOT INSTALLED]")

    # 5. bitsandbytes & Optimizer Feasibility on Windows 11
    print("\n[5] OPTIMIZER & BITSANDBYTES WINDOWS FEASIBILITY:")
    bnb_working = False
    try:
        import bitsandbytes as bnb
        print(f"  • bitsandbytes   : {bnb.__version__}")
        # Test if 8-bit optimizer actually compiles/runs on Windows CUDA
        try:
            import torch.nn as nn
            linear = nn.Linear(32, 32).cuda()
            opt = bnb.optim.AdamW8bit(linear.parameters(), lr=1e-3)
            loss = linear(torch.randn(2, 32).cuda()).sum()
            loss.backward()
            opt.step()
            bnb_working = True
            print("  • AdamW8bit test : [PASSED] 8-bit AdamW functional on this Windows system.")
        except Exception as e:
            print(f"  • AdamW8bit test : [FAILED on Windows] {e}")
    except ImportError:
        print("  • bitsandbytes   : [NOT INSTALLED / NOT COMPATIBLE ON WINDOWS]")

    print("\n  [CRITICAL ARCHITECTURAL FINDING FOR 6GB VRAM]:")
    print("  When fine-tuning Whisper with LoRA (r=16 on q_proj, v_proj):")
    print("    - Base model parameters (244M) are completely FROZEN (require 0 optimizer states).")
    print("    - Trainable LoRA parameters: ~3.5M parameters.")
    print("    - Standard FP32 AdamW optimizer states for 3.5M params = 3.5M * 8 bytes ≈ 28 MB VRAM!")
    print("    - 8-bit AdamW saves only ~20 MB (28 MB -> 8 MB) while introducing unstable C++ DLL risks on Windows.")
    print(f"    -> RECOMMENDED OPTIMIZER: 'adamw_torch' (native PyTorch, 100% stable on Windows 11).")

    print("\n" + "=" * 80)
    print("DIAGNOSTIC COMPLETE")
    print("=" * 80)


if __name__ == "__main__":
    run_diagnostics()
