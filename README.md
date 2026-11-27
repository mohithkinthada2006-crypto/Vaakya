# Vaakya (వాక్య / वाक्य)
> **Everyday Access for All**: Multilingual Voice-to-Message Assistant & Welfare Scheme Discovery Platform for India.

Vaakya bridges the digital divide for citizens who naturally think and speak in **Telugu**, **Hindi**, or **English** but struggle to type formal digital communications or navigate government welfare portals. Primary focus region: **Andhra Pradesh and Telangana**, India.

---

## 🌟 Two Product Experiences

### 1. Vaakya Chrome Extension (Manifest V3)
Voice-typing and formal message generator for any website (WhatsApp Web, Gmail, HTML input forms, textareas, and contenteditable fields).
- **Mode 1: Dictation Mode**: Converts spoken words directly into text without altering sentence structure, preserving all Telugu, Devanagari, and English characters, numerals, and punctuation.
- **Mode 2: Formal Message Mode**: Converts spoken natural or code-mixed speech (e.g. *"Sir, naaku repu fever undi, nenu class ki raalenu, leave ivvandi"*) into a polite, professional formal communication (*"Respected Sir, I have a fever and will not be able to attend class tomorrow. Kindly grant me leave."*). Supports voice refinement instructions (*"Chinnaga cheyyi"*, *"Inka polite ga"*, *"Manager ki soft ga"*).
- **WhatsApp Web Integration**: Scoped DOM composer detection, active chat verification (prevents typing/sending to the wrong conversation), and safe retry send execution.
- **Voice Send Command**: OFF by default (`sendCommand: false`). Supports English (*"send it"*), Telugu (*"పంపు / pampu"*), and Hindi (*"भेजो / bhejo"*), with ambiguity protection for sentences like *"I will send it tomorrow"*.
- **Modern Green & White Theme**: High contrast, Telugu typography (`Noto Sans Telugu`), large microphone target, draggable card, and minimizable widget.

### 2. Vaakya Web Portal
Accessible web application offering:
- Voice & typed eligibility evaluation against central and Andhra Pradesh welfare schemes.
- Deterministic multilingual profile extraction (age, occupation, monthly income, gender, flags).
- Auditable scheme matching with transparent reasonings (*"Why it matches"*).
- Local session history with one-click deletion.
- Interactive Extension Test Area ([http://localhost:3000/extension.html](http://localhost:3000/extension.html)) with a mock WhatsApp chat interface and 11 simulation scenarios.

---

## 🚀 Quick Start (Windows 11 / Mac / Linux)

### Option A: Local Node.js (Node 20+)
```bash
# 1. Install dependencies
npm install

# 2. Run automated test suite (113 tests)
npm test

# 3. Start the server
npm start
```
Then open [http://localhost:3000](http://localhost:3000) or [http://localhost:3000/extension.html](http://localhost:3000/extension.html).

### Option B: Docker Compose
```bash
docker compose up --build
```
Then open [http://localhost:3000](http://localhost:3000).

---

## 🧩 Loading the Chrome Extension

1. Open **Google Chrome** or **Microsoft Edge**.
2. Navigate to `chrome://extensions`.
3. Enable **Developer mode** (toggle in top-right corner).
4. Click **Load unpacked** (top-left).
5. Select the `extension` folder inside this repository:
   `c:\Users\mohitkumar\Documents\Vaakya\extension`
6. Pin **Vaakya** to your browser toolbar.
7. Click the extension icon or press **`Alt + Shift + V`** to activate dictation on any webpage.

---

## 🔑 Backend API Endpoints & AI Configuration

| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| `/api/health` | `GET` | Health check (`{ status: "ok" }`). |
| `/api/config` | `GET` | Returns AI mode status and supported language list. |
| `/api/rewrite` | `POST` | Formal Message Mode rewrite endpoint (`transcript`, `sourceLanguage`, `outputLanguage`, `instruction`, `currentMessage`). |
| `/api/parse` | `POST` | Profile extraction from multilingual user text. |
| `/api/match` | `POST` | Scheme eligibility matching against database. |
| `/api/history` | `GET/POST/DELETE` | Local session history management. |

### Optional AI Rewriting Configuration
The backend operates out-of-the-box with zero keys. To enable server-side generative AI formal rewriting:
1. Set `LLM_API_KEY=your_gemini_api_key` in your environment or `.env`.
2. When configured, `POST /api/rewrite` calls Gemini 1.5 Flash with the official prompt:
   > *"Rewrite the user's spoken message as a polite, formal message in the selected language. Preserve the exact meaning, names, numbers, dates, amounts and intent. Do not invent facts or add new information. Improve grammar, clarity and politeness without changing the message's meaning. If the user requests a shorter, softer or more formal version, apply only that change. Return only the final message."*
3. If no key is set or the call fails, the endpoint returns `aiUsed: false` with the original transcript and clear status notification.

---

## 🧪 Testing & Verification

Vaakya includes 113 automated unit and integration tests executed using Node.js's native test runner:
```bash
npm test
```

### Test Coverage Highlights:
- **Indic Digits & Text Parsing**: Native Telugu (`౦-౯`), Devanagari (`०-९`), multipliers (`వేలు`, `हजार`, `k`, `lakh`), and income extraction.
- **Language Normalization**: Telugu (`te-IN`), Hindi (`hi-IN`), English (`en-IN`), with Telugu as default.
- **Unicode Safety**: Combining marks ($\p{M}$) preserved for Telugu and Hindi during command normalization.
- **Confidence 0 Handling**: Chromium Indic transcripts with confidence 0 are extracted without being discarded.
- **Voice Send Command Engine**: 26 phrases across 3 languages; ambiguous phrases (*"I will send it tomorrow"*) guarded against false sends.
- **Refinement Voice Commands**: Recognizes *"Chinnaga cheyyi"*, *"Inka polite ga"*, *"Manager ki soft ga"*, *"English lo cheyyi"*, etc.
- **WhatsApp Web Integration**: URL detection, active chat header verification, and scoped footer composer selection.
- **Formal Message API**: Validates request sizes, timeouts, and fallback handling.

---

## 🔒 Privacy & Security

- **No audio storage**: Raw microphone audio is never stored or recorded.
- **Zero API keys in extension**: All AI communication occurs via the local Express backend; no secrets exist in client scripts.
- **No data selling**: No third-party analytics, tracking cookies, or external scripts.
- **Password field protection**: `<input type="password">` elements are strictly ignored.
- **WhatsApp Safety**: Verified conversation check ensures messages are never triggered into an empty or wrong chat window.
