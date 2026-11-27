# Vaakya Dictation — Chrome Extension (Manifest V3)

> Voice-first dictation assistant for any website (WhatsApp Web, Gmail, search inputs, forms, and web apps) in **Telugu**, **Hindi**, and **English**.

---

## 🚀 Quick Setup (Load Unpacked)

1. Open **Google Chrome** or **Microsoft Edge**.
2. Navigate to `chrome://extensions` in the address bar.
3. Toggle on **Developer mode** (top-right corner).
4. Click **Load unpacked** (top-left).
5. Browse to this project's folder and select the `extension` directory:
   `c:\Users\mohitkumar\Documents\Vaakya\extension`
6. Pin **Vaakya Dictation** to your browser toolbar for quick access.

---

## ⌨️ How to Use

1. Click into **any text box**, `<textarea>`, or contenteditable editor on any website (e.g. WhatsApp Web, Gmail, search engines, or the test page at [http://localhost:3000/extension.html](http://localhost:3000/extension.html)).
2. Toggle dictation **ON**:
   - Press **`Alt + Shift + V`** (default shortcut), OR
   - Click the extension icon in the toolbar and switch the toggle to **ON**, OR
   - Click the floating round microphone button in the bottom-right corner.
3. Speak in **Telugu**, **Hindi**, or **English**.
4. The recognized text will automatically be typed into the active text box.
5. *(Optional)* If the **"Say 'send' to send the message"** option is enabled in the popup, speaking *"send"* (or *"bhejo"*, *"bhej do"*, *"pampu"*, *"pampinchu"*) will trigger the send button or press Enter.

---

## 🛡️ Permissions Explained

- `storage`: Used solely to remember your chosen language preference (`en-IN`, `te-IN`, `hi-IN`) and the voice send command toggle across browser sessions.
- `scripting` & `activeTab`: Allows the extension popup to communicate with the active tab and inject the content script when opening a page that was loaded before extension installation.
- `host_permissions` (`http://*/*`, `https://*/*`): Enables dictation support on web pages you browse (WhatsApp Web, forms, email, web portals).

---

## 🔒 Privacy & Local Processing

- **No Data Collection:** The extension makes no external network calls of its own and stores no transcripts or personal data.
- **Audio Processing:** Audio is processed exclusively by the browser's native Web Speech API (`SpeechRecognition`).
- Password inputs (`<input type="password">`) are **strictly ignored** and will never be targeted.

---

## ⚠️ Limitations & Notes

- **Browser Compatibility:** Web Speech API is supported natively in Chromium browsers (**Google Chrome**, **Microsoft Edge**, **Brave**). It is not available in Firefox.
- **Restricted Pages:** Chrome security policy strictly prevents extensions from running on `chrome://` URLs, `edge://` URLs, the Chrome Web Store, and built-in PDF viewers.
- **Microphone Permission:** When using dictation on a website for the first time, click "Allow" when the browser requests microphone permission.
- **WhatsApp Web Send Command:** The voice *"send"* command attempts to find WhatsApp Web's current send button or dispatches an Enter key event. Web page structure changes by third parties may affect voice sending.
