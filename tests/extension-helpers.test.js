/**
 * tests/extension-helpers.test.js
 * Unit tests for Chrome Extension pure helpers.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const Helpers = require('../extension/content-helpers.js');

const {
  normalizeCommand,
  isSendCommand,
  addLeadingSpace,
  isEditable,
  createRestartRateLimiter
} = Helpers;

test('Extension Helper - normalizeCommand', async (t) => {
  await t.test('strips punctuation, trims, and lowercases text', () => {
    assert.equal(normalizeCommand('Send!'), 'send');
    assert.equal(normalizeCommand('  Send, please. '), 'send please');
    assert.equal(normalizeCommand('BHEJO?!'), 'bhejo');
    assert.equal(normalizeCommand('भेजो!'), 'भेजो');
    assert.equal(normalizeCommand('పంపు...'), 'పంపు');
  });

  await t.test('handles empty or non-string inputs safely', () => {
    assert.equal(normalizeCommand(''), '');
    assert.equal(normalizeCommand(null), '');
    assert.equal(normalizeCommand(undefined), '');
  });
});

test('Extension Helper - isSendCommand Across 3 Languages', async (t) => {
  await t.test('returns false when send voice command is disabled', () => {
    assert.equal(isSendCommand('send', false), false);
    assert.equal(isSendCommand('bhejo', false), false);
    assert.equal(isSendCommand('పంపు', false), false);
  });

  await t.test('recognizes English send triggers when enabled', () => {
    assert.equal(isSendCommand('send', true), true);
    assert.equal(isSendCommand('Send!', true), true);
    assert.equal(isSendCommand('Send it.', true), true);
    assert.equal(isSendCommand('do not send', true), false);
  });

  await t.test('recognizes Hindi send triggers when enabled', () => {
    assert.equal(isSendCommand('bhejo', true), true);
    assert.equal(isSendCommand('bhej do!', true), true);
    assert.equal(isSendCommand('भेजो', true), true);
    assert.equal(isSendCommand('भेज दो!', true), true);
  });

  await t.test('recognizes Telugu send triggers when enabled', () => {
    assert.equal(isSendCommand('pampu', true), true);
    assert.equal(isSendCommand('pampinchu!', true), true);
    assert.equal(isSendCommand('పంపు', true), true);
  });
});

test('Extension Helper - addLeadingSpace', async (t) => {
  await t.test('prepends space if target has text not ending with whitespace', () => {
    assert.equal(addLeadingSpace('Hello', 'world'), ' world');
    assert.equal(addLeadingSpace('62 years', 'old'), ' old');
  });

  await t.test('does not prepend space if target already ends with whitespace', () => {
    assert.equal(addLeadingSpace('Hello ', 'world'), 'world');
    assert.equal(addLeadingSpace('Hello\n', 'world'), 'world');
  });

  await t.test('does not prepend space if target is empty', () => {
    assert.equal(addLeadingSpace('', 'Hello'), 'Hello');
    assert.equal(addLeadingSpace(null, 'Hello'), 'Hello');
  });

  await t.test('trims incoming text', () => {
    assert.equal(addLeadingSpace('Hello', '  world  '), ' world');
  });
});

test('Extension Helper - isEditable Element Detection', async (t) => {
  await t.test('identifies textarea as editable', () => {
    const el = { tagName: 'TEXTAREA' };
    assert.equal(isEditable(el), true);
  });

  await t.test('identifies standard text input types as editable', () => {
    assert.equal(isEditable({ tagName: 'INPUT', type: 'text' }), true);
    assert.equal(isEditable({ tagName: 'INPUT', type: 'search' }), true);
    assert.equal(isEditable({ tagName: 'INPUT', type: 'email' }), true);
    assert.equal(isEditable({ tagName: 'INPUT', type: 'url' }), true);
    assert.equal(isEditable({ tagName: 'INPUT', type: 'tel' }), true);
    assert.equal(isEditable({ tagName: 'INPUT', type: '' }), true);
    assert.equal(isEditable({ tagName: 'INPUT' }), true);
  });

  await t.test('strictly rejects password inputs', () => {
    assert.equal(isEditable({ tagName: 'INPUT', type: 'password' }), false);
  });

  await t.test('rejects non-textual input types', () => {
    assert.equal(isEditable({ tagName: 'INPUT', type: 'checkbox' }), false);
    assert.equal(isEditable({ tagName: 'INPUT', type: 'radio' }), false);
    assert.equal(isEditable({ tagName: 'INPUT', type: 'submit' }), false);
    assert.equal(isEditable({ tagName: 'INPUT', type: 'file' }), false);
    assert.equal(isEditable({ tagName: 'INPUT', type: 'hidden' }), false);
  });

  await t.test('identifies contenteditable elements', () => {
    assert.equal(isEditable({ tagName: 'DIV', isContentEditable: true }), true);
    assert.equal(
      isEditable({
        tagName: 'DIV',
        getAttribute: (attr) => (attr === 'contenteditable' ? 'true' : null)
      }),
      true
    );
  });

  await t.test('identifies role="textbox" elements', () => {
    assert.equal(
      isEditable({
        tagName: 'DIV',
        getAttribute: (attr) => (attr === 'role' ? 'textbox' : null)
      }),
      true
    );
  });

  await t.test('rejects disabled or readonly elements', () => {
    assert.equal(isEditable({ tagName: 'INPUT', type: 'text', disabled: true }), false);
    assert.equal(isEditable({ tagName: 'TEXTAREA', readOnly: true }), false);
  });

  await t.test('rejects regular non-editable elements', () => {
    assert.equal(isEditable({ tagName: 'BUTTON' }), false);
    assert.equal(isEditable({ tagName: 'P' }), false);
    assert.equal(isEditable(null), false);
  });
});

test('Extension Helper - createRestartRateLimiter', async (t) => {
  await t.test('permits restarts up to the max limit within window', () => {
    const limiter = createRestartRateLimiter(3, 1000);
    const t0 = 10000;

    assert.equal(limiter.canRestart(t0), true); // 1st
    assert.equal(limiter.canRestart(t0 + 100), true); // 2nd
    assert.equal(limiter.canRestart(t0 + 200), true); // 3rd
    assert.equal(limiter.canRestart(t0 + 300), false); // 4th exceeds max
  });

  await t.test('allows restart once timestamps expire past the window', () => {
    const limiter = createRestartRateLimiter(2, 500);
    const t0 = 20000;

    assert.equal(limiter.canRestart(t0), true);
    assert.equal(limiter.canRestart(t0 + 100), true);
    assert.equal(limiter.canRestart(t0 + 200), false); // blocked

    // Advance past window (500ms)
    assert.equal(limiter.canRestart(t0 + 600), true);
  });

  await t.test('reset clears the recorded restart history', () => {
    const limiter = createRestartRateLimiter(2, 1000);
    const t0 = 30000;

    assert.equal(limiter.canRestart(t0), true);
    assert.equal(limiter.canRestart(t0 + 10), true);
    assert.equal(limiter.canRestart(t0 + 20), false);

    limiter.reset();
    assert.equal(limiter.canRestart(t0 + 30), true);
  });
});
