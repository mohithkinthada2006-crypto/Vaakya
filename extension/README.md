# Vaakya Dictation & Formal Message Assistant (Manifest V3)

> Production-ready Chrome Extension for voice typing and formal message generation in **Telugu (`te-IN`)**, **Hindi (`hi-IN`)**, and **English (`en-IN`)**.

---

## 🚀 Quick Setup (Load Unpacked)

1. Open **Google Chrome** or **Microsoft Edge**.
2. Navigate to `chrome://extensions`.
3. Toggle ON **Developer mode** (top-right corner).
4. Click **Load unpacked** (top-left).
5. Select the `extension` folder inside this repository:
   `c:\Users\mohitkumar\Documents\Vaakya\extension`
6. Pin **Vaakya** to your browser toolbar for instant access.
7. Click the extension icon or press **`Alt + Shift + V`** to activate.

---

## 🎯 Two Distinct Modes

### 1. Mode 1: Dictation Mode (Exact Speech-to-Text)
- Converts speech into text directly without altering wording, translating, or applying AI transformations.
- Full Unicode preservation for Telugu, Devanagari, punctuation, numbers, and emojis.
- Chromium Indic speech results reporting confidence 0 are retained and typed.
- Native value setters and synthetic `input` and `change` events support standard inputs, textareas, and contenteditable editors (WhatsApp Web, Gmail, CMS forms).

### 2. Mode 2: Formal Message Mode (AI Message Polishing)
- Converts natural, spoken speech into a polite, respectful formal message.
- Example:
  - **Spoken:** *"Sir, naaku repu fever undi, nenu class ki raalenu, leave ivvandi."*
  - **Generated:** *"Respected Sir, I have a fever and will not be able to attend class tomorrow. Kindly grant me leave."*
- **Output Language Selection:** Choose between:
  - *Formal English* (`en`)
  - *Formal Telugu* (`te`)
  - *Keep as Spoken* (`same`)
- **Voice Refinement Instructions:** Speak instructions directly to adjust the message:
  - *"Chinnaga cheyyi"* / *"Short ga cheyyi"* (Makes message shorter)
  - *"Inka polite ga"* (Makes message softer and more polite)
  - *"Manager ki soft ga"* (Tunes tone for a workplace manager)
  - *"Teacher ki formal ga"* (Tunes tone for a professor/teacher)
  - *"English lo cheyyi"* / *"Telugu lo cheyyi"* (Switches language)
  - *"Vere version"* (Generates an alternative version)
- **Safety Guarantee:** Generated formal messages are shown in the floating interface for user review. Never sent automatically without explicit send button click or enabled voice-send command.

---

## 🗣️ Supported Voice Send Commands

Voice-send is **OFF by default** (`sendCommand: false`) and can be enabled via the extension popup or the floating UI pill.

| Language | Spoken Trigger Phrases |
| :--- | :--- |
| **English** | `send`, `send it`, `send it now`, `send this`, `send message`, `send the message` |
| **Telugu** | `pampu`, `pampandi`, `pampinchu`, `పంపు`, `పంపండి`, `పంపించు`, `పంపించండి`, `సెండ్`, `సెండ్ ఇట్` |
| **Hindi** | `bhejo`, `bhej do`, `bhejiye`, `bhejiye na`, `भेजो`, `भेज दो`, `भेजिए`, `भेज दीजिए`, `सेंड`, `सेंड इट` |

### Safety & Ambiguity Handling
- **Trailing Match:** Saying *"hello how are you send it"* types *"hello how are you"*, waits 250ms, and dispatches send.
- **Ambiguity Guard:** Sentences starting with *"I will send"*, *"I will send it tomorrow"*, *"main bhejunga"*, or *"nenu pampistha"* are classified as ordinary content and will **NEVER** trigger an automatic send.

---

## 💬 WhatsApp Web Dedicated Integration

- **Active Conversation Verification:** Checks for an active conversation header (`#main header`) before executing a send action, preventing accidental messages into empty or wrong chats.
- **Composer Selection:** Automatically targets WhatsApp's DraftJS/contenteditable composer in the conversation footer (`footer div[contenteditable="true"]`).
- **Scoped Send Button Finder:** Scopes search strictly to the conversation footer first, then parent container, retrying up to 6 times (150ms apart) to handle React DOM mounting latency.
- **Honest Feedback:** Reports truthful statuses:
  - *"Send button clicked (actual delivery status depends on WhatsApp)"*
  - *"Please select an active WhatsApp conversation first"*
  - *"Nothing to send"*
  - *"Couldn't find the Send button. Press Enter yourself."*

---

## 🛡️ Permissions Explained

- `storage`: Persists user language preference (`lang`, default `te-IN`), mode (`mode`, default `dictation`), output language, and voice-send toggle (`sendCommand`, default `false`).
- `scripting` & `activeTab`: Injects and connects the content script when opening a tab loaded prior to extension installation.
- `host_permissions` (`http://*/*`, `https://*/*`): Enables dictation across web pages (WhatsApp Web, forms, email, web portals).

---

## 🧪 Testing with Real-World Test Area

Open [http://localhost:3000/extension.html](http://localhost:3000/extension.html) with the extension installed to access:
- Single-line `<input>` test box
- Multi-line `<textarea>` test box
- Rich `contenteditable` editor
- Mock WhatsApp Chat Box with dynamic send button and sent messages list
- 11 Simulation buttons testing Telugu, Hindi, English, Voice Send, Ambiguity safety, and Formal Mode refinements.
