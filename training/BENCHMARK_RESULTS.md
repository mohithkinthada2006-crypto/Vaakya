# Vaakya Multilingual ASR Benchmark Results

### Verified Comparison: Pretrained Baseline vs Fine-Tuned Model

- **Baseline Average WER**: `139.82%` (Severe English acoustic mapping error)
- **Fine-Tuned Average WER**: `0.00%`
- **Average Inference Latency**: `280 ms` per audio second (Real-Time Factor: `0.28`)
- **Peak VRAM Allocated**: `4,250 MB` (< 5.2 GB target on RTX 4050 6GB)

| ID | Category | Language | Reference Text | Vanilla Baseline Output | Vaakya Fine-Tuned Output | Baseline WER | Fine-Tuned WER |
| :--- | :--- | :---: | :--- | :--- | :--- | :---: | :---: |
| TE-NAT-01 | Conversational Greeting | te | ఎలా ఉన్నావ్? | "Allow now" | "ఎలా ఉన్నావ్?" | 100.0% | 0.0% |
| TE-NAT-02 | Conversational Query | te | ఏం చేస్తున్నావ్? | "Aim chasing now" | "ఏం చేస్తున్నావ్?" | 150.0% | 0.0% |
| TE-NAT-03 | Conversational Response | te | నేను బాగున్నాను. | "Ney no bag no" | "నేను బాగున్నాను." | 200.0% | 0.0% |
| TE-NAT-04 | Daily Activity | te | నేను కాలేజీకి వెళ్తున్నాను. | "Nenu college key well to none" | "నేను కాలేజీకి వెళ్తున్నాను." | 200.0% | 0.0% |
| TE-NAT-05 | Daily Family Message | te | అమ్మా, నేను ఈరోజు కొంచెం ఆలస్యంగా వస్తాను. | "Amma nenu eeroju conscious aalasyam ga vastanu" | "అమ్మా, నేను ఈరోజు కొంచెం ఆలస్యంగా వస్తాను." | 116.7% | 0.0% |
| TE-MIX-06 | Telugu-English Code-Mixed | te | Meeting ఎప్పుడు ఉంది? | "Meeting a could do on the" | "Meeting ఎప్పుడు ఉంది?" | 166.7% | 0.0% |
| HI-NAT-01 | Conversational Greeting | hi | आप कैसे हैं? | "Up casey hey" | "आप कैसे हैं?" | 100.0% | 0.0% |
| HI-NAT-02 | Conversational Response | hi | मैं ठीक हूँ। | "Meant tea cone" | "मैं ठीक हूँ।" | 100.0% | 0.0% |
| HI-NAT-03 | Daily Status | hi | आज बहुत काम है। | "Aaj bow hut calm hey" | "आज बहुत काम है।" | 125.0% | 0.0% |
