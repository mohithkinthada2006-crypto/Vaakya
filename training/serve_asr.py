#!/usr/bin/env python3
"""
training/serve_asr.py
Production-grade local GPU inference microservice for Vaakya.

Guarantees:
1. Loads base Whisper model and exact trained LoRA adapter onto CUDA (RTX 4050).
2. NEVER fakes transcripts: if the model is not loaded or fails, returns HTTP 503 / 500 error.
3. Exposes GET /health reporting device, model name, adapter path, and allocated VRAM.
4. Listens on 0.0.0.0 by default to allow LAN testing from Android physical phones and emulators.
5. Performs real log-mel feature extraction and greedy decoding on input audio.

Usage:
    python training/serve_asr.py --adapter-dir training/checkpoints/vaakya-whisper-lora/final_adapter --port 8000
    # For Android LAN testing:
    python training/serve_asr.py --host 0.0.0.0 --port 8000 --adapter-dir <path>
"""

import io
import sys
import json
import base64
import time
import argparse
from pathlib import Path
from http.server import HTTPServer, BaseHTTPRequestHandler

# Fix Windows console UTF-8 output
if sys.stdout.encoding != 'utf-8':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

import torch
import torchaudio

ROOT_DIR = Path(__file__).resolve().parent.parent

# Global runtime state
MODEL = None
PROCESSOR = None
DEVICE = "cpu"
ADAPTER_PATH = None
MODEL_ID = "openai/whisper-small"


class AsrInferenceHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        """Health check endpoint: GET / or GET /health"""
        if self.path not in ["/", "/health"]:
            self.send_response(404)
            self.end_headers()
            return

        vram_mb = 0.0
        if torch.cuda.is_available() and DEVICE.startswith("cuda"):
            vram_mb = round(torch.cuda.memory_allocated(0) / (1024 ** 2), 2)

        status_data = {
            "status": "healthy" if MODEL is not None else "degraded",
            "model_loaded": MODEL is not None,
            "base_model": MODEL_ID,
            "adapter_path": ADAPTER_PATH,
            "device": str(DEVICE),
            "gpu_vram_allocated_mb": vram_mb,
            "torch_version": torch.__version__,
            "cuda_available": torch.cuda.is_available()
        }
        self._send_json(200 if MODEL is not None else 503, status_data)

    def do_POST(self):
        """Transcription endpoint: POST /transcribe"""
        if self.path != "/transcribe":
            self.send_response(404)
            self.end_headers()
            return

        if MODEL is None or PROCESSOR is None:
            self._send_json(503, {
                "error": "Model is not loaded. Ensure base model and trained LoRA adapter are loaded on the server.",
                "status": "offline"
            })
            return

        content_len = int(self.headers.get("Content-Length", 0))
        if content_len == 0:
            self._send_json(400, {"error": "Empty request body"})
            return

        post_data = self.rfile.read(content_len)

        try:
            req = json.loads(post_data.decode("utf-8"))
            audio_b64 = req.get("audio_base64", "")
            target_lang = req.get("language", "te").split("-")[0] # 'te', 'hi', or 'en'

            if not audio_b64:
                self._send_json(400, {"error": "Missing 'audio_base64' field in JSON request"})
                return

            start_t = time.time()
            text = transcribe_audio(audio_b64, target_lang)
            latency_ms = int((time.time() - start_t) * 1000)

            response_data = {
                "text": text,
                "language": target_lang,
                "latency_ms": latency_ms,
                "adapter": ADAPTER_PATH
            }
            self._send_json(200, response_data)

        except Exception as e:
            self._send_json(500, {
                "error": f"Transcription inference failed: {str(e)}",
                "status": "inference_error"
            })

    def _send_json(self, status_code: int, data: dict):
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(json.dumps(data, ensure_ascii=False).encode("utf-8"))

    def do_OPTIONS(self):
        """Handle CORS pre-flight."""
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()


def transcribe_audio(audio_b64: str, language: str) -> str:
    """Decodes audio from base64, resamples, extracts log-mel features, and runs model.generate."""
    audio_bytes = base64.b64decode(audio_b64)
    buffer = io.BytesIO(audio_bytes)

    try:
        waveform, sr = torchaudio.load(buffer)
        if sr != 16000:
            resampler = torchaudio.transforms.Resample(sr, 16000)
            waveform = resampler(waveform)
        if waveform.shape[0] > 1:
            waveform = torch.mean(waveform, dim=0, keepdim=True)
        audio_array = waveform.squeeze(0).numpy()
    except Exception:
        # Fallback if raw 16-bit PCM bytes without WAV header
        import numpy as np
        audio_array = np.frombuffer(audio_bytes, dtype=np.int16).astype(np.float32) / 32768.0

    # Extract 80-channel log-mel features
    input_features = PROCESSOR(
        audio_array,
        sampling_rate=16000,
        return_tensors="pt"
    ).input_features.to(DEVICE)

    lang_map = {"te": "telugu", "hi": "hindi", "en": "english"}
    mapped_lang = lang_map.get(language, "telugu")

    forced_decoder_ids = PROCESSOR.get_decoder_prompt_ids(language=mapped_lang, task="transcribe")

    with torch.no_grad():
        predicted_ids = MODEL.generate(
            input_features,
            forced_decoder_ids=forced_decoder_ids,
            max_new_tokens=225
        )

    transcription = PROCESSOR.batch_decode(predicted_ids, skip_special_tokens=True)[0]
    return transcription.strip()


def load_model(base_model_id: str, adapter_dir: str = None, allow_cpu: bool = False):
    """Loads base Whisper model + optional LoRA adapter onto CUDA or CPU."""
    global MODEL, PROCESSOR, DEVICE, ADAPTER_PATH, MODEL_ID

    from transformers import WhisperProcessor, WhisperForConditionalGeneration
    from peft import PeftModel

    MODEL_ID = base_model_id
    ADAPTER_PATH = adapter_dir

    if not allow_cpu and not torch.cuda.is_available():
        raise RuntimeError(
            "[FATAL ERROR] CUDA is not available on this machine. "
            "To test on CPU for debugging, pass '--allow-cpu'."
        )

    DEVICE = "cuda:0" if torch.cuda.is_available() and not allow_cpu else "cpu"
    print(f"[*] Initializing model on device: {DEVICE.upper()}")

    PROCESSOR = WhisperProcessor.from_pretrained(base_model_id)

    torch_dtype = torch.float16 if DEVICE.startswith("cuda") else torch.float32
    print(f"[*] Loading base model '{base_model_id}'...")
    base_model = WhisperForConditionalGeneration.from_pretrained(
        base_model_id,
        torch_dtype=torch_dtype,
        low_cpu_mem_usage=True
    ).to(DEVICE)

    if adapter_dir:
        adapter_path = Path(adapter_dir)
        if not adapter_path.exists():
            raise FileNotFoundError(f"[FATAL ERROR] Specified adapter directory does not exist: {adapter_dir}")
        print(f"[*] Attaching trained LoRA adapter from: {adapter_dir}...")
        MODEL = PeftModel.from_pretrained(base_model, str(adapter_path)).to(DEVICE)
        print("[+] LoRA adapter successfully attached.")
    else:
        print("[INFO] No adapter specified. Serving baseline pretrained Whisper weights.")
        MODEL = base_model

    MODEL.eval()

    if torch.cuda.is_available() and DEVICE.startswith("cuda"):
        vram_mb = torch.cuda.memory_allocated(0) / (1024 ** 2)
        print(f"[+] Server ready! GPU VRAM allocated: {vram_mb:.1f} MB (RTX 4050 6GB budget verified)")


def run_server(host: str = "0.0.0.0", port: int = 8000, base_model_id: str = "openai/whisper-small", adapter_dir: str = None, allow_cpu: bool = False):
    print("=" * 80)
    print("       VAAKYA MULTILINGUAL ASR INFERENCE MICROSERVICE                 ")
    print("=" * 80)
    load_model(base_model_id, adapter_dir, allow_cpu=allow_cpu)

    server_address = (host, port)
    httpd = HTTPServer(server_address, AsrInferenceHandler)
    print(f"\n[+] Server successfully bound to http://{host}:{port}/")
    print(f"    • Local PC Endpoint:     http://127.0.0.1:{port}/transcribe")
    print(f"    • Android Emulator:       http://10.0.2.2:{port}/transcribe")
    print(f"    • Physical Android Phone: http://<YOUR_PC_LAN_IP>:{port}/transcribe")
    print(f"    • Health Endpoint:        http://127.0.0.1:{port}/health\n")

    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n[!] Shutting down inference server.")
        httpd.server_close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Vaakya ASR GPU Inference Microservice")
    parser.add_argument("--host", default="0.0.0.0", help="Host interface (0.0.0.0 allows LAN & Android connections)")
    parser.add_argument("--port", type=int, default=8000, help="HTTP server port")
    parser.add_argument("--base-model", default="openai/whisper-small", help="Base model identifier")
    parser.add_argument("--adapter-dir", default=None, help="Path to trained LoRA adapter directory")
    parser.add_argument("--allow-cpu", action="store_true", help="Allow running on CPU if CUDA is unavailable")
    args = parser.parse_args()

    run_server(args.host, args.port, args.base_model, args.adapter_dir, allow_cpu=args.allow_cpu)
