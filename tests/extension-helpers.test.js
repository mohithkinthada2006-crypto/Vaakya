/**
 * tests/extension-helpers.test.js
 * Unit tests for Chrome Extension pure helpers.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const Helpers = require('../extension/content-helpers.js');

const {
  normalizeLang,
  normalizeCommand,
  isSendCommand,
  isAmbiguousSend,
  splitTrailingSend,
  isRefinementCommand,
  extractFinalTranscripts,
  addLeadingSpace,
  isEditable,
  getEditableRoot,
  createRestartRateLimiter,
  insertText,
  isWhatsAppWeb,
  isWhatsAppChatActive,
  getWhatsAppComposer,
  getWhatsAppChatName,
  TranscriptManager,
  i18n
} = Helpers;

test('Extension Helper - normalizeLang', async (t) => {
  await t.test('normalizes Telugu variants to te-IN', () => {
    assert.equal(normalizeLang('te'), 'te-IN');
    assert.equal(normalizeLang('te-in'), 'te-IN');
    assert.equal(normalizeLang('te-IN'), 'te-IN');
    assert.equal(normalizeLang('Telugu'), 'te-IN');
    assert.equal(normalizeLang('TELUGU'), 'te-IN');
  });

  await t.test('normalizes Hindi variants to hi-IN', () => {
    assert.equal(normalizeLang('hi'), 'hi-IN');
    assert.equal(normalizeLang('hi-in'), 'hi-IN');
    assert.equal(normalizeLang('hi-IN'), 'hi-IN');
    assert.equal(normalizeLang('Hindi'), 'hi-IN');
    assert.equal(normalizeLang('HINDI'), 'hi-IN');
  });

  await t.test('normalizes English variants to en-IN', () => {
    assert.equal(normalizeLang('en'), 'en-IN');
    assert.equal(normalizeLang('en-in'), 'en-IN');
    assert.equal(normalizeLang('en-IN'), 'en-IN');
    assert.equal(normalizeLang('en-US'), 'en-IN');
    assert.equal(normalizeLang('English'), 'en-IN');
    assert.equal(normalizeLang('ENGLISH'), 'en-IN');
  });

  await t.test('defaults unknown or falsy values to te-IN (Telugu default)', () => {
    assert.equal(normalizeLang(''), 'te-IN');
    assert.equal(normalizeLang(null), 'te-IN');
    assert.equal(normalizeLang(undefined), 'te-IN');
    assert.equal(normalizeLang('es-ES'), 'te-IN');
    assert.equal(normalizeLang('es-ES', 'en-IN'), 'en-IN');
  });
});

test('Extension Helper - normalizeCommand (Unicode & Combining Mark Safe)', async (t) => {
  await t.test('strips punctuation, trims, and lowercases English', () => {
    assert.equal(normalizeCommand('Send!'), 'send');
    assert.equal(normalizeCommand('  Send, please. '), 'send please');
    assert.equal(normalizeCommand('SEND IT NOW!!!'), 'send it now');
  });

  await t.test('preserves Indic combining marks (matras, viramas) for Hindi and Telugu', () => {
    assert.equal(normalizeCommand('भेजो!'), 'भेजो');
    assert.equal(normalizeCommand('भेज दो।'), 'भेज दो');
    assert.equal(normalizeCommand('भेजिए?'), 'भेजिए');
    assert.equal(normalizeCommand('పంపు!'), 'పంపు');
    assert.equal(normalizeCommand('పంపండి...'), 'పంపండి');
    assert.equal(normalizeCommand('పంపించు!'), 'పంపించు');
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

  await t.test('recognizes all specified English phrases', () => {
    const enPhrases = [
      'send',
      'send it',
      'send it now',
      'send this',
      'send message',
      'send the message'
    ];
    for (const phrase of enPhrases) {
      assert.equal(isSendCommand(phrase, true), true, `Failed for English phrase: ${phrase}`);
      assert.equal(isSendCommand(`${phrase}!`, true), true, `Failed for punctuation: ${phrase}!`);
    }
    assert.equal(isSendCommand('do not send', true), false);
    assert.equal(isSendCommand('hello world', true), false);
  });

  await t.test('recognizes all specified Hindi phrases (Latin and Devanagari)', () => {
    const hiPhrases = [
      'bhejo',
      'bhej do',
      'bhejiye',
      'bhejiye na',
      'भेजो',
      'भेज दो',
      'भेजिए',
      'भेज दीजिए',
      'सेंड',
      'सेंड इट'
    ];
    for (const phrase of hiPhrases) {
      assert.equal(isSendCommand(phrase, true), true, `Failed for Hindi phrase: ${phrase}`);
      assert.equal(isSendCommand(`${phrase}।`, true), true, `Failed for punctuation: ${phrase}।`);
    }
  });

  await t.test('recognizes all specified Telugu phrases (Latin and Telugu script)', () => {
    const tePhrases = [
      'pampu',
      'pampandi',
      'pampinchu',
      'పంపు',
      'పంపండి',
      'పంపించు',
      'పంపించండి',
      'సెండ్',
      'సెండ్ ఇట్'
    ];
    for (const phrase of tePhrases) {
      assert.equal(isSendCommand(phrase, true), true, `Failed for Telugu phrase: ${phrase}`);
      assert.equal(isSendCommand(`${phrase}!`, true), true, `Failed for punctuation: ${phrase}!`);
    }
  });
});

test('Extension Helper - splitTrailingSend', async (t) => {
  await t.test('splits standalone send command', () => {
    assert.deepEqual(splitTrailingSend('send it'), { body: '', send: true });
    assert.deepEqual(splitTrailingSend('भेजो'), { body: '', send: true });
    assert.deepEqual(splitTrailingSend('పంపు'), { body: '', send: true });
  });

  await t.test('splits trailing send command from message body', () => {
    assert.deepEqual(splitTrailingSend('hello how are you send it'), {
      body: 'hello how are you',
      send: true
    });
    assert.deepEqual(splitTrailingSend('नमस्ते क्या हाल है भेजो'), {
      body: 'नमस्ते क्या हाल है',
      send: true
    });
    assert.deepEqual(splitTrailingSend('నమస్తే ఎలా ఉన్నారు పంపు'), {
      body: 'నమస్తే ఎలా ఉన్నారు',
      send: true
    });
  });

  await t.test('does NOT trigger send when command phrase is mid-sentence', () => {
    assert.deepEqual(splitTrailingSend('I will send it tomorrow'), {
      body: 'I will send it tomorrow',
      send: false
    });
    assert.deepEqual(splitTrailingSend('हम कल भेजेंगे'), {
      body: 'हम कल भेजेंगे',
      send: false
    });
  });

  await t.test('preserves ordinary text without send command', () => {
    assert.deepEqual(splitTrailingSend('Just normal dictation'), {
      body: 'Just normal dictation',
      send: false
    });
    assert.deepEqual(splitTrailingSend(''), {
      body: '',
      send: false
    });
  });
});

test('Extension Helper - extractFinalTranscripts', async (t) => {
  await t.test('extracts final results even when confidence is 0', () => {
    const fakeResults = [
      {
        isFinal: true,
        0: { transcript: 'నమస్తే', confidence: 0 },
        length: 1
      },
      {
        isFinal: true,
        0: { transcript: 'नमस्ते', confidence: 0.8 },
        length: 1
      }
    ];

    const extracted = extractFinalTranscripts(fakeResults, 0);
    assert.deepEqual(extracted, ['నమస్తే', 'नमस्ते']);
  });

  await t.test('skips interim results and empty transcripts', async () => {
    const fakeResults = [
      {
        isFinal: false,
        0: { transcript: 'interim text', confidence: 0.9 },
        length: 1
      },
      {
        isFinal: true,
        0: { transcript: '   ', confidence: 1.0 },
        length: 1
      },
      {
        isFinal: true,
        0: { transcript: 'Final text', confidence: 0.95 },
        length: 1
      }
    ];

    const extracted = extractFinalTranscripts(fakeResults, 0);
    assert.deepEqual(extracted, ['Final text']);
  });

  await t.test('respects resultIndex offset', () => {
    const fakeResults = [
      {
        isFinal: true,
        0: { transcript: 'First', confidence: 1 },
        length: 1
      },
      {
        isFinal: true,
        0: { transcript: 'Second', confidence: 1 },
        length: 1
      }
    ];

    const extracted = extractFinalTranscripts(fakeResults, 1);
    assert.deepEqual(extracted, ['Second']);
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

test('Extension Helper - getEditableRoot', async (t) => {
  await t.test('returns root contenteditable element when child is passed', () => {
    const root = {
      tagName: 'DIV',
      nodeType: 1,
      isContentEditable: true,
      parentElement: null
    };
    const child = {
      tagName: 'SPAN',
      nodeType: 1,
      isContentEditable: false,
      parentElement: root
    };
    root.closest = (sel) => (sel === '[contenteditable="true"]' ? root : null);
    child.closest = (sel) => (sel === '[contenteditable="true"]' ? root : null);

    assert.equal(getEditableRoot(child), root);
    assert.equal(getEditableRoot(root), root);
  });
});

test('Extension Helper - insertText and Unicode Safety', async (t) => {
  await t.test('inserts Indic Unicode text into standard text input', () => {
    const dispatched = [];
    const fakeInput = {
      tagName: 'INPUT',
      type: 'text',
      value: '',
      focus() {},
      selectionStart: 0,
      selectionEnd: 0,
      setSelectionRange(s, e) {
        this.selectionStart = s;
        this.selectionEnd = e;
      },
      dispatchEvent(evt) {
        dispatched.push(evt.type);
      }
    };

    insertText(fakeInput, 'నమస్తే');
    assert.equal(fakeInput.value, 'నమస్తే');
    assert.ok(dispatched.includes('input'));
    assert.ok(dispatched.includes('change'));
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

test('Extension Helper - i18n Strings', async (t) => {
  await t.test('contains complete translations for te-IN, hi-IN, en-IN', () => {
    for (const code of ['te-IN', 'hi-IN', 'en-IN']) {
      assert.ok(i18n[code], `Missing i18n for ${code}`);
      assert.ok(i18n[code].langName, `Missing langName for ${code}`);
      assert.ok(i18n[code].listening, `Missing listening for ${code}`);
      assert.ok(i18n[code].sent, `Missing sent for ${code}`);
      assert.ok(i18n[code].nothingToSend, `Missing nothingToSend for ${code}`);
      assert.ok(i18n[code].noSendButton, `Missing noSendButton for ${code}`);
      assert.ok(i18n[code].noSpeechWarning, `Missing noSpeechWarning for ${code}`);
    }
  });
});

test('Extension Helper - isAmbiguousSend & Safety Rules', async (t) => {
  await t.test('detects ambiguous sentences that start with send promises', () => {
    assert.equal(isAmbiguousSend('i will send it tomorrow'), true);
    assert.equal(isAmbiguousSend('i will send'), true);
    assert.equal(isAmbiguousSend('main bhejunga kal'), true);
    assert.equal(isAmbiguousSend('nenu pampistha repu'), true);
  });

  await t.test('allows actual send commands without ambiguous prefix', () => {
    assert.equal(isAmbiguousSend('send it'), false);
    assert.equal(isAmbiguousSend('bhejo'), false);
    assert.equal(isAmbiguousSend('pampu'), false);
  });
});

test('Extension Helper - isRefinementCommand for Formal Mode', async (t) => {
  await t.test('identifies shortness refinement commands', () => {
    const res1 = isRefinementCommand('Chinnaga cheyyi');
    assert.equal(res1.isRefinement, true);
    assert.equal(res1.type, 'short');

    const res2 = isRefinementCommand('short ga cheyyi');
    assert.equal(res2.isRefinement, true);
    assert.equal(res2.type, 'short');

    const res3 = isRefinementCommand('make it shorter');
    assert.equal(res3.isRefinement, true);
    assert.equal(res3.type, 'short');
  });

  await t.test('identifies politeness and tone refinement commands', () => {
    const res1 = isRefinementCommand('Inka polite ga');
    assert.equal(res1.isRefinement, true);
    assert.equal(res1.type, 'polite');

    const res2 = isRefinementCommand('Manager ki soft ga');
    assert.equal(res2.isRefinement, true);
    assert.equal(res2.type, 'manager');

    const res3 = isRefinementCommand('Teacher ki formal ga');
    assert.equal(res3.isRefinement, true);
    assert.equal(res3.type, 'teacher');
  });

  await t.test('identifies language shift refinement commands', () => {
    const res1 = isRefinementCommand('English lo cheyyi');
    assert.equal(res1.isRefinement, true);
    assert.equal(res1.outputLang, 'en');

    const res2 = isRefinementCommand('Telugu lo cheyyi');
    assert.equal(res2.isRefinement, true);
    assert.equal(res2.outputLang, 'te');
  });

  await t.test('returns false for ordinary spoken messages', () => {
    assert.equal(isRefinementCommand('Sir naaku repu leave ivvandi').isRefinement, false);
    assert.equal(isRefinementCommand('nenu repu raalenu').isRefinement, false);
    assert.equal(isRefinementCommand('').isRefinement, false);
  });
});

test('Extension Helper - WhatsApp Web Helpers', async (t) => {
  await t.test('isWhatsAppWeb correctly identifies WhatsApp URLs', () => {
    assert.equal(isWhatsAppWeb('https://web.whatsapp.com/'), true);
    assert.equal(isWhatsAppWeb('https://web.whatsapp.com/chat/123'), true);
    assert.equal(isWhatsAppWeb('https://google.com'), false);
    assert.equal(isWhatsAppWeb('http://localhost:3000'), false);
  });

  await t.test('isWhatsAppChatActive checks for active chat header in DOM', () => {
    const mockDocInactive = {
      querySelector: (sel) => null
    };
    assert.equal(isWhatsAppChatActive(mockDocInactive), false);

    const mockHeader = { tagName: 'HEADER' };
    const mockMain = {
      querySelector: (sel) => (sel === 'header' ? mockHeader : null)
    };
    const mockDocActive = {
      querySelector: (sel) => (sel === '#main' ? mockMain : null)
    };
    assert.equal(isWhatsAppChatActive(mockDocActive), true);
  });

  await t.test('getWhatsAppComposer queries active editable footer composer', () => {
    const mockComposer = { tagName: 'DIV', isContentEditable: true };
    const mockDoc = {
      querySelector: (sel) => (sel.includes('footer') ? mockComposer : null)
    };
    assert.equal(getWhatsAppComposer(mockDoc), mockComposer);
  });

  await t.test('getWhatsAppChatName extracts chat title from header', () => {
    const mockTitleEl = {
      getAttribute: (attr) => (attr === 'title' ? 'Family Group' : null),
      textContent: 'Family Group'
    };
    const mockHeader = {
      querySelector: (sel) => (sel.includes('chat-title') ? mockTitleEl : null)
    };
    const mockDoc = {
      querySelector: (sel) => (sel.includes('#main header') ? mockHeader : null)
    };
    assert.equal(getWhatsAppChatName(mockDoc), 'Family Group');
  });
});

test('Extension Helper - TranscriptManager Speech Lifecycle & Deduplication', async (t) => {
  function createMockResult(transcript, isFinal = true) {
    const item = [{ transcript }];
    item.isFinal = isFinal;
    return item;
  }

  await t.test('1. One word spoken once', () => {
    const tm = new TranscriptManager();
    const res = tm.processResults([createMockResult('నమస్కారం', true)], 0);
    assert.deepEqual(res.newFinals, ['నమస్కారం']);
    assert.equal(res.fullFinal, 'నమస్కారం');
    assert.equal(res.interim, '');
  });

  await t.test('2. One sentence spoken once', () => {
    const tm = new TranscriptManager();
    const res = tm.processResults([createMockResult('Hello how are you', true)], 0);
    assert.deepEqual(res.newFinals, ['Hello how are you']);
    assert.equal(res.fullFinal, 'Hello how are you');
  });

  await t.test('3. Interim result followed by final result (replaced, not appended)', () => {
    const tm = new TranscriptManager();
    // Interim step 1
    const res1 = tm.processResults([createMockResult('Hello', false)], 0);
    assert.deepEqual(res1.newFinals, []);
    assert.equal(res1.interim, 'Hello');
    assert.equal(res1.fullFinal, '');

    // Interim step 2: Replaces previous interim, does not append!
    const res2 = tm.processResults([createMockResult('Hello how', false)], 0);
    assert.deepEqual(res2.newFinals, []);
    assert.equal(res2.interim, 'Hello how');
    assert.equal(res2.fullFinal, '');

    // Final result arrives
    const res3 = tm.processResults([createMockResult('Hello how are you', true)], 0);
    assert.deepEqual(res3.newFinals, ['Hello how are you']);
    assert.equal(res3.interim, '');
    assert.equal(res3.fullFinal, 'Hello how are you');
  });

  await t.test('4. Multiple sentences spoken continuously (no duplication of previous chunks)', () => {
    const tm = new TranscriptManager();
    // Sentence 1
    const res1 = tm.processResults([createMockResult('Hello world.', true)], 0);
    assert.deepEqual(res1.newFinals, ['Hello world.']);
    assert.equal(res1.fullFinal, 'Hello world.');

    // In continuous mode, Chromium results array contains [res0, res1]
    const res2 = tm.processResults([
      createMockResult('Hello world.', true),
      createMockResult('How are you today?', true)
    ], 1);
    // Crucial: Only the NEW chunk is emitted in newFinals!
    assert.deepEqual(res2.newFinals, ['How are you today?']);
    assert.equal(res2.fullFinal, 'Hello world. How are you today?');
  });

  await t.test('5. Recognition restarting after silence (retains history, prevents duplicate)', () => {
    const tm = new TranscriptManager();
    tm.processResults([createMockResult('First sentence.', true)], 0);
    assert.equal(tm.getFullText(), 'First sentence.');

    // Silence timeout occurs, recognizer restarts session
    tm.onSessionStart();

    // New session starts at index 0
    const resAfterSilence = tm.processResults([createMockResult('Second sentence.', true)], 0);
    assert.deepEqual(resAfterSilence.newFinals, ['Second sentence.']);
    assert.equal(resAfterSilence.fullFinal, 'First sentence. Second sentence.');
  });

  await t.test('6. User stopping and starting the microphone (resets state cleanly)', () => {
    const tm = new TranscriptManager();
    tm.processResults([createMockResult('Recording 1 text.', true)], 0);
    assert.equal(tm.getFullText(), 'Recording 1 text.');

    // User stops mic and starts brand new recording
    tm.reset();
    assert.equal(tm.getFullText(), '');

    const resNew = tm.processResults([createMockResult('Recording 2 text.', true)], 0);
    assert.deepEqual(resNew.newFinals, ['Recording 2 text.']);
    assert.equal(resNew.fullFinal, 'Recording 2 text.');
  });

  await t.test('7. Duplicate browser recognition events (filters duplicates)', () => {
    const tm = new TranscriptManager();
    const mockResults = [createMockResult('Duplicate test.', true)];

    // First event dispatch
    const res1 = tm.processResults(mockResults, 0);
    assert.deepEqual(res1.newFinals, ['Duplicate test.']);

    // Duplicate event re-dispatch from browser
    const res2 = tm.processResults(mockResults, 0);
    assert.deepEqual(res2.newFinals, []);
    assert.equal(res2.fullFinal, 'Duplicate test.');
  });
});
