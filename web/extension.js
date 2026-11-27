/**
 * web/extension.js
 * Controls test area interactions, mock WhatsApp chat box, and speech simulation.
 */

(function () {
  'use strict';

  const testInput = document.getElementById('test-input');
  const testTextarea = document.getElementById('test-textarea');
  const testEditable = document.getElementById('test-editable');
  const chatInput = document.getElementById('chat-input');
  const chatSendBtn = document.getElementById('chat-send-btn');
  const sentMessagesList = document.getElementById('sent-messages');

  const btnClearInput = document.getElementById('btn-clear-input');
  const btnClearTextarea = document.getElementById('btn-clear-textarea');
  const btnClearEditable = document.getElementById('btn-clear-editable');
  const btnClearChat = document.getElementById('btn-clear-chat');

  let lastActiveField = chatInput || testInput;

  // Track focused field
  [testInput, testTextarea, testEditable, chatInput].forEach((el) => {
    if (el) {
      el.addEventListener('focus', () => {
        lastActiveField = el;
      });
    }
  });

  // Mock WhatsApp Chat: Enable/disable Send button based on text presence
  function updateChatSendButtonState() {
    if (!chatInput || !chatSendBtn) return;
    const text = (chatInput.textContent || '').trim();
    chatSendBtn.disabled = text.length === 0;
  }

  if (chatInput) {
    chatInput.addEventListener('input', updateChatSendButtonState);
    chatInput.addEventListener('keyup', updateChatSendButtonState);

    // Enter key sends message (Shift+Enter adds newline)
    chatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendChatMessage();
      }
    });
  }

  function sendChatMessage() {
    if (!chatInput || !sentMessagesList) return;
    const text = (chatInput.textContent || '').trim();
    if (!text) return;

    // Remove placeholder line if present
    const firstLi = sentMessagesList.querySelector('li');
    if (firstLi && firstLi.style.fontStyle === 'italic') {
      firstLi.remove();
    }

    const li = document.createElement('li');
    li.className = 'sent-message-bubble';
    li.textContent = text;
    sentMessagesList.appendChild(li);

    // Auto-scroll to bottom of sent messages box
    const container = sentMessagesList.parentElement;
    if (container) container.scrollTop = container.scrollHeight;

    // Clear chat input and disable send button
    chatInput.textContent = '';
    updateChatSendButtonState();
    chatInput.focus();
  }

  if (chatSendBtn) {
    chatSendBtn.addEventListener('click', (e) => {
      e.preventDefault();
      sendChatMessage();
    });
  }

  // Clear button handlers
  if (btnClearInput && testInput) {
    btnClearInput.addEventListener('click', () => {
      testInput.value = '';
      testInput.focus();
    });
  }

  if (btnClearTextarea && testTextarea) {
    btnClearTextarea.addEventListener('click', () => {
      testTextarea.value = '';
      testTextarea.focus();
    });
  }

  if (btnClearEditable && testEditable) {
    btnClearEditable.addEventListener('click', () => {
      testEditable.textContent = '';
      testEditable.focus();
    });
  }

  if (btnClearChat && sentMessagesList) {
    btnClearChat.addEventListener('click', () => {
      sentMessagesList.innerHTML =
        '<li style="color: #64748b; font-size: 13px; font-style: italic;">Messages sent with the "Send" button or voice command will appear here...</li>';
      if (chatInput) {
        chatInput.textContent = '';
        updateChatSendButtonState();
      }
    });
  }

  // Simulation buttons
  const simButtons = document.querySelectorAll('.btn-sim');
  simButtons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const textToSimulate = btn.getAttribute('data-text');
      if (textToSimulate === null) return;

      // Ensure lastActiveField has focus
      const target = lastActiveField || chatInput || testInput;
      if (target && typeof target.focus === 'function') {
        target.focus();
      }

      // Special repeat simulation handling
      if (btn.id === 'btn-sim-repeat') {
        document.dispatchEvent(new CustomEvent('vaakya-test-insert', { detail: { text: 'నమస్తే' } }));
        setTimeout(() => {
          document.dispatchEvent(new CustomEvent('vaakya-test-insert', { detail: { text: 'నమస్తే' } }));
        }, 50);
        return;
      }

      // 1. Dispatch CustomEvent for Vaakya Extension content script
      document.dispatchEvent(
        new CustomEvent('vaakya-test-insert', {
          detail: { text: textToSimulate }
        })
      );

      // 2. Standalone fallback: if extension content script is not running on this tab,
      // simulate speech insertion directly so the test area works standalone!
      setTimeout(() => {
        // If content script handled it, don't double insert
        if (window.__vaakyaContentScriptLoaded) return;

        // Simple fallback splitting for testing without extension
        const sendCommands = ['send it', 'send', 'పంపు', 'भेजो'];
        let toType = textToSimulate;
        let shouldSend = false;

        for (const cmd of sendCommands) {
          if (textToSimulate.trim() === cmd) {
            toType = '';
            shouldSend = true;
            break;
          } else if (textToSimulate.trim().endsWith(' ' + cmd)) {
            toType = textToSimulate.trim().slice(0, textToSimulate.trim().length - cmd.length).trim();
            shouldSend = true;
            break;
          }
        }

        if (toType) {
          if (target === testInput || target === testTextarea) {
            const current = target.value || '';
            const space = current && !/\s$/.test(current) ? ' ' : '';
            target.value = current + space + toType;
            target.dispatchEvent(new Event('input', { bubbles: true }));
          } else {
            const current = target.textContent || '';
            const space = current && !/\s$/.test(current) ? ' ' : '';
            target.textContent = current + space + toType;
            target.dispatchEvent(new Event('input', { bubbles: true }));
          }
        }

        if (shouldSend) {
          setTimeout(() => {
            if (target === chatInput && chatSendBtn && !chatSendBtn.disabled) {
              chatSendBtn.click();
            }
          }, 150);
        }
      }, 60);
    });
  });

  console.log('[Vaakya] Test area page initialized.');
})();
