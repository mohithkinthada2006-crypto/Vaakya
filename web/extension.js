/**
 * web/extension.js
 * Controls test area interactions and simulates speech insertion.
 */

(function () {
  'use strict';

  const testInput = document.getElementById('test-input');
  const testTextarea = document.getElementById('test-textarea');
  const testEditable = document.getElementById('test-editable');

  const btnClearInput = document.getElementById('btn-clear-input');
  const btnClearTextarea = document.getElementById('btn-clear-textarea');
  const btnClearEditable = document.getElementById('btn-clear-editable');

  let lastActiveField = testInput;

  // Track focused field
  [testInput, testTextarea, testEditable].forEach((el) => {
    if (el) {
      el.addEventListener('focus', () => {
        lastActiveField = el;
      });
    }
  });

  // Clear button handlers
  if (btnClearInput) {
    btnClearInput.addEventListener('click', () => {
      testInput.value = '';
      testInput.focus();
    });
  }

  if (btnClearTextarea) {
    btnClearTextarea.addEventListener('click', () => {
      testTextarea.value = '';
      testTextarea.focus();
    });
  }

  if (btnClearEditable) {
    btnClearEditable.addEventListener('click', () => {
      testEditable.textContent = '';
      testEditable.focus();
    });
  }

  // Simulation buttons
  const simButtons = document.querySelectorAll('.btn-sim');
  simButtons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const textToSimulate = btn.getAttribute('data-text');
      if (!textToSimulate) return;

      // 1. Dispatch the CustomEvent for the Vaakya Chrome Extension content script hook
      document.dispatchEvent(
        new CustomEvent('vaakya-test-insert', {
          detail: { text: textToSimulate }
        })
      );

      // 2. Standalone fallback: if extension content script is not running, insert directly
      setTimeout(() => {
        const target = lastActiveField || testInput;
        if (target === testInput || target === testTextarea) {
          const current = target.value || '';
          const space = current && !/\s$/.test(current) ? ' ' : '';
          target.value = current + space + textToSimulate;
          target.dispatchEvent(new Event('input', { bubbles: true }));
        } else if (target === testEditable) {
          const current = target.textContent || '';
          const space = current && !/\s$/.test(current) ? ' ' : '';
          target.textContent = current + space + textToSimulate;
          target.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }, 50);
    });
  });

  console.log('[Vaakya] Test area page initialized.');
})();
