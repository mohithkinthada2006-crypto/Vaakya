# Vaakya (వాక్య / वाक्य)
> **Everyday Access for All**: Voice-first government scheme discovery assistant for India.

Vaakya enables citizens—especially those who cannot easily read, type English, or navigate complex government portals (elderly, low-literacy citizens, rural farmers, first-time smartphone users)—to discover eligible welfare schemes using spoken Telugu, Hindi, or English.

---

## 🎯 What Vaakya Does

1. **Voice Input (or Typed Fallback):** The user speaks naturally in Telugu, Hindi, or English describing their situation (e.g., *"Nenu rythu ni, 62 ellu, nela ki 8000 sampadana"* or *"main ek kisan hoon, meri umar 62 saal hai, mahine ki aay 8000 hai"*).
2. **Deterministic & Multilingual Profile Extraction:** Normalizes numerals (including native Telugu `౦-౯` and Devanagari `०-९`), identifies age, occupation, monthly income, gender, state, and category flags (`farmer`, `senior`, `woman`, `worker`, `bpl`).
3. **Voice & Visual Confirmation:** Summarizes understood details (*"I understood: 62 years, farmer, ₹8000/month"*), accepting confirmation by voice (*"haan/avunu/yes"*) or large high-contrast touch buttons.
4. **Transparent Rule-Based Scheme Matching:** Evaluates eligibility against a verified database of central and Andhra Pradesh state schemes, presenting scores, specific eligibility reasons (*"Why it matches"*), and verification caveats.
5. **Read Aloud & Actionable Steps:** Speaks results aloud via SpeechSynthesis, showing required documents, application portals (or Mee Seva / CSC centers), and official links.
6. **Local Session History:** Stores query history locally in `data/history.json` with viewing and one-click deletion.

---

## 🚀 Quick Start (One Command, Zero Keys)

Vaakya runs with **no `.env` file** and **no API keys** required.

### Using Docker Compose
```bash
docker compose up --build
```
Then open [http://localhost:3000](http://localhost:3000) in **Google Chrome** or **Microsoft Edge**.

### Using Local Node.js (Node 20+)
```bash
npm install
npm start
```
Then open [http://localhost:3000](http://localhost:3000).

---

## 🔑 Configuration & Optional Environment Variables

The application functions 100% out of the box using its high-accuracy multilingual rule-based parser.

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `PORT` | `3000` | Port on which the Express server listens (bound to `0.0.0.0`). |
| `LLM_API_KEY` | *(empty)* | Optional API key for experimental LLM parser mode. If empty, the app runs cleanly in basic mode with a neutral status badge. If set, calls LLM with an 8-second timeout and falls back to rule-based parser on any failure. |

A template is provided in [.env.example](file:///c:/Users/mohitkumar/Documents/Vaakya/.env.example). Never commit `.env`.

---

## 📁 Repository Structure

```
vaakya/
├── Dockerfile                  # Lightweight Alpine-based container with Node healthcheck
├── docker-compose.yml          # Exposes port 3000:3000 with environment defaults
├── package.json                # Defines scripts (start, test) and express dependency
├── .env.example                # Placeholder configuration template
├── .gitignore                  # Ignores node_modules, .env, data/history.json, *.log
├── .dockerignore               # Optimizes docker build context
├── README.md                   # Complete documentation
├── data/
│   ├── schemes.json            # Curated central and AP government schemes with rules
│   └── history.json            # Runtime session history storage (auto-created)
├── server/
│   ├── index.js                # Express app, error handlers, static file serving
│   ├── parser.js               # Rule-based NLP parser for Telugu, Hindi, English
│   ├── schemes.js              # Scheme matcher with scoring & localized reasoning
│   └── history.js              # Safe JSON file storage with corruption recovery
├── web/
│   ├── index.html              # Accessible, semantic mobile-first layout
│   ├── style.css               # High-contrast CSS (min 48px touch targets, zero CDNs)
│   └── app.js                  # SpeechRecognition, TTS, state machine & UI handlers
└── tests/
    ├── parser.test.js          # Unit tests for Telugu/Hindi/English parsing
    ├── matcher.test.js         # Matching tests for 4 diverse user profiles
    ├── api.test.js             # Integration tests for health, parse, match, history APIs
    └── dom_verify.js           # Verification script for DOM ID and asset integrity
```

---

## 🧪 Running Tests

Vaakya includes comprehensive automated unit and integration tests using Node.js's built-in `node:test` runner (no extra test packages needed):

```bash
npm test
```

Test coverage includes:
- Digits normalization across native Telugu (`౦-౯`), Devanagari (`०-९`), and ASCII.
- Age, monthly income, and occupation parsing across English, Hindi, Telugu (both native and Romanized script).
- Multipliers (`k`, `hazaar`, `velu`, `lakh`, `వేలు`, `हजार`) and yearly-to-monthly conversions.
- Scheme eligibility matching across 4 distinct demographic profiles.
- History API CRUD operations and safe corrupted JSON handling.
- Input validation (1000 char limits, 400 bad requests, and 404 handlers).

---

## 🏛️ Schemes Database & Manual Verification Notice

The following 10 real Central and Andhra Pradesh government schemes are integrated:

| Scheme ID | Scheme Name | Target Beneficiaries | Source / Official Portal |
| :--- | :--- | :--- | :--- |
| `pm-kisan` | PM Kisan Samman Nidhi | Landholding farmer families | [pmkisan.gov.in](https://pmkisan.gov.in) |
| `pm-jay` | Ayushman Bharat (PM-JAY) | Low-income & BPL families (₹5 Lakh cover) | [pmjay.gov.in](https://pmjay.gov.in) |
| `ignoaps` | Indira Gandhi National Old Age Pension | Senior citizens (60+) Below Poverty Line | [nsap.nic.in](https://nsap.nic.in) |
| `apy` | Atal Pension Yojana | Unorganized sector workers (18-40 yrs) | [npscra.nsdl.co.in](https://www.npscra.nsdl.co.in) |
| `pmjdy` | Pradhan Mantri Jan Dhan Yojana | All unbanked citizens (zero-balance account) | [pmjdy.gov.in](https://pmjdy.gov.in) |
| `pmuy` | Pradhan Mantri Ujjwala Yojana | Women in BPL/poor households (LPG connection) | [pmuy.gov.in](https://pmuy.gov.in) |
| `pmmvy` | Pradhan Mantri Matru Vandana Yojana | Pregnant women and lactating mothers | [pmmvy.wcd.gov.in](https://pmmvy.wcd.gov.in) |
| `pm-svanidhi` | PM Street Vendor's AtmaNirbhar Nidhi | Urban street vendors & shopkeepers (micro-credit) | [pmsvanidhi.mohua.gov.in](https://pmsvanidhi.mohua.gov.in) |
| `pmay-urban-gramin`| Pradhan Mantri Awas Yojana (PMAY) | Low-income / homeless families (pucca house) | [pmaymis.gov.in](https://pmaymis.gov.in) |
| `ap-rythu-sevalu` | AP Farmer Support (Rythu Bharosa) | Cultivating & tenant farmers in Andhra Pradesh | [ysrrythubharosa.ap.gov.in](https://ysrrythubharosa.ap.gov.in) |

> [!IMPORTANT]
> **Scheme Re-Verification Note:**
> Government scheme eligibility thresholds (such as local income cutoffs, land ceiling exemptions, or document requirements) are updated periodically by state and central departments. Before live deployment or production use, owners should re-verify guidelines on official portals. Every result in the UI displays: *"Please confirm eligibility at your nearest Mee Seva / CSC / government office."*

---

## 🎙️ Known Limitations & Voice Behavior

1. **Browser Speech Recognition Support:**
   The Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) is supported in Chromium-based browsers (**Google Chrome**, **Microsoft Edge**, **Brave**). On unsupported browsers (such as Mozilla Firefox), the mic button is visibly disabled and a helpful alert directs the user to the typed input box below.
2. **Internet Connection for Speech Recognition:**
   Browser speech services transmit audio to speech-to-text models; an active internet connection is needed for live speech transcription. If offline, the built-in "Type instead" box works completely offline.
3. **Text-To-Speech (TTS) Voices:**
   Device availability of Telugu and Hindi system voices varies by OS. If a voice for the chosen language is not installed on the user's operating system, the text summary is displayed visually on screen with a graceful notification.

---

## 🔒 Privacy Note

- **Local Storage:** All session history is stored purely in a local JSON file (`data/history.json`) on the host machine/container.
- **Data Minimization:** No personal data is sent to external cloud databases, analytics providers, or third parties.
- Audio is processed solely through the client browser's native speech recognition provider and the optional LLM if explicitly configured by the user.
