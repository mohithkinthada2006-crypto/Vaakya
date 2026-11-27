# Vaakya Dictation — Chrome Extension (Manifest V3)

> Voice-first dictation assistant for any website (WhatsApp Web, Gmail, search inputs, forms, and web apps) in **Telugu (te-IN)**, **Hindi (hi-IN)**, and **English (en-IN)**.

---

## 🚀 Quick Setup (Load Unpacked)

1. Open **Google Chrome** or **Microsoft Edge**.
2. Navigate to `chrome://extensions` in the address bar.
3. Toggle on **Developer mode** (top-right corner).
4. Click **Load unpacked** (top-left).
5. Browse to this project's folder and select the `extension` directory:
   `c:\Users\mohitkumar\Documents\Vaakya\extension`
6. Pin **Vaakya Dictation** to your browser toolbar for quick access.
7. If you update the extension code at any time, click the **Reload** (circular arrow) button on the Vaakya card in `chrome://extensions` and refresh any open tabs (e.g. WhatsApp Web).

---

## ⌨️ How to Use

1. Click into **any text box**, `<textarea>`, or contenteditable editor on any website (e.g. WhatsApp Web, Gmail, search engines, or the test page at [http://localhost:3000/extension.html](http://localhost:3000/extension.html)).
2. Toggle dictation **ON**:
   - Press **`Alt + Shift + V`** (default shortcut), OR
   - Click the extension icon in the toolbar and switch the toggle to **ON**, OR
   - Click the floating round microphone button in the bottom-right corner.
3. Speak in **Telugu**, **Hindi**, or **English**.
4. The recognized transcript is typed directly into the active text box as you speak.
5. A floating status bubble shows the active language (e.g., `Listening... Telugu (te-IN) • Voice send: on`) and displays what was heard for 3 seconds (`Heard (te-IN): "నమస్తే"`).

---

## 🗣️ Supported Voice Send Commands

When **"Say 'send' to send the message"** is enabled in the popup (default: **ON**), you can append a voice command or say it standalone:

| Language | Recognized Phrases (Voice Commands) |
|---|---|
| **English** | `send`, `send it`, `send it now`, `send this`, `send message`, `send the message` |
| **Hindi** | `bhejo`, `bhej do`, `bhejiye`, `bhejiye na`, `भेजो`, `भेज दो`, `भेजिए`, `भेज दीजिए`, `सेंड`, `सेंड इट` |
| **Telugu** | `pampu`, `pampandi`, `pampinchu`, `పంపు`, `పంపండి`, `పంపించు`, `పంపించండి`, `సెండ్`, `సెండ్ ఇట్` |

### Trailing Command Behavior & Limitation
- **Trailing Match:** Saying *"hello how are you send it"* will type *"hello how are you"* into the chat box, wait 250ms for React/DraftJS state to register, and automatically trigger the Send button.
- **Standalone Match:** If the text box already contains text and you say *"send it"* or *"भेजो"* or *"పంపు"*, the extension will detect the send command and click Send.
- **Mid-sentence limitation:** The phrase is only treated as a send command if it appears at the **very end** of the spoken sentence. Phrases mid-sentence (e.g., *"I will send it tomorrow"* or *"hum kal bhejenge"*) will be typed literally without triggering Send.

---

## 🛠️ WhatsApp Web Integration Details

WhatsApp Web constructs its DOM dynamically with React/Draft.js:
1. When text is inserted, WhatsApp renders the Send button with an `aria-label="Send"` or `data-icon="send"`.
2. The extension searches for the send button with a 5-tier scoped selector hierarchy starting from the chat box's `<footer>`, retrying up to 6 times (150ms apart) to give WhatsApp time to render the button.
3. When found, it dispatches the complete input event sequence (`pointerdown` → `mousedown` → `pointerup` → `mouseup` → `click`).
4. If no send button is detected after retries, it dispatches an Enter key event (`keydown` / `keyup` with `bubbles: true`).
5. Truthful feedback is provided in the floating UI:
   - *"Sent"*
   - *"Nothing to send"* (if input is empty)
   - *"Couldn't find the Send button. Press Enter yourself."*

---

## 🔍 Troubleshooting

1. **Telugu or Hindi not typing?**
   - Click the Vaakya extension icon in the toolbar.
   - Select **Telugu** or **Hindi** in the dropdown.
   - Turn dictation **OFF** and then back **ON** (or press `Alt + Shift + V`).
   - Check the floating badge on the bottom right: verify it says `Listening... Telugu (te-IN)` or `Listening... Hindi (hi-IN)`.
   - If audio is silent or Chrome speech engine didn't catch speech within 8 seconds, the bubble displays a prompt: *"No speech heard. Check your microphone or speak louder."*
2. **Changes not applying?**
   - Open `chrome://extensions`, click **Reload** on Vaakya Dictation, and refresh the target tab (`F5`).
3. **Microphone permission blocked?**
   - Check the camera/microphone icon in Chrome's address bar and ensure microphone access is set to **Allow**.

---

## 🧪 Verification & Automated Testing

- **Pure unit tests:** Run `npm test` to execute all tests including `tests/extension-helpers.test.js`.
- **In-browser testing:** Open [http://localhost:3000/extension.html](http://localhost:3000/extension.html) to test with the interactive mock chat box and 7 simulation buttons.
- **Environment note:** In headless terminal environments without a physical microphone or live authenticated WhatsApp session, automated DOM event simulation and unit test suites are used to verify full pipeline correctness.
