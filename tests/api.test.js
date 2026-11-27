const test = require('node:test');
const assert = require('node:assert/strict');
const { app, server } = require('../server/index.js');
const { ensureHistoryFile, getHistory, addHistory, deleteHistory } = require('../server/history.js');

let baseUrl = '';

test.before((done) => {
  const address = server.address();
  const port = address ? address.port : 3000;
  baseUrl = `http://127.0.0.1:${port}`;
  ensureHistoryFile();
});

test.after((done) => {
  server.close(done);
});

test('API Health & Config Endpoints', async (t) => {
  await t.test('GET /api/health returns status ok', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.status, 'ok');
    assert.ok(data.timestamp);
  });

  await t.test('GET /api/config returns aiMode boolean', async () => {
    const res = await fetch(`${baseUrl}/api/config`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(typeof data.aiMode, 'boolean');
    assert.ok(Array.isArray(data.supportedLanguages));
  });
});

test('API /api/parse Input Validation & Parsing', async (t) => {
  await t.test('valid text returns parsed profile', async () => {
    const res = await fetch(`${baseUrl}/api/parse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: 'Nenu rythu ni, 62 ellu, nela ki 8000 sampadana',
        lang: 'te-IN'
      })
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.status, 'success');
    assert.equal(data.profile.age, 62);
    assert.equal(data.profile.occupation, 'farmer');
    assert.equal(data.profile.income_monthly, 8000);
  });

  await t.test('rejects missing text with 400', async () => {
    const res = await fetch(`${baseUrl}/api/parse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.ok(data.error);
  });

  await t.test('rejects excessively long text (> 1000 chars) with 400', async () => {
    const longText = 'a'.repeat(1005);
    const res = await fetch(`${baseUrl}/api/parse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: longText })
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.ok(data.error.includes('1000'));
  });
});

test('API /api/match Validation & Matching', async (t) => {
  await t.test('valid profile returns matched schemes list', async () => {
    const res = await fetch(`${baseUrl}/api/match`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        profile: {
          age: 62,
          occupation: 'farmer',
          income_monthly: 8000,
          flags: ['senior', 'farmer']
        },
        lang: 'te-IN'
      })
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.status, 'success');
    assert.ok(data.count > 0);
    assert.ok(Array.isArray(data.schemes));
  });

  await t.test('rejects invalid profile with 400', async () => {
    const res = await fetch(`${baseUrl}/api/match`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile: null })
    });
    assert.equal(res.status, 400);
  });
});

test('History API - Create, List, and Delete', async (t) => {
  let createdId = '';

  await t.test('POST /api/history creates a session', async () => {
    const res = await fetch(`${baseUrl}/api/history`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query_text: 'Test farmer query',
        language: 'te-IN',
        profile: { age: 62, occupation: 'farmer' },
        matched_schemes: [{ id: 'pm-kisan', name: 'PM Kisan' }]
      })
    });

    assert.equal(res.status, 201);
    const data = await res.json();
    assert.equal(data.status, 'success');
    assert.ok(data.item.id);
    createdId = data.item.id;
  });

  await t.test('GET /api/history returns created item', async () => {
    const res = await fetch(`${baseUrl}/api/history`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.history.some(h => h.id === createdId));
  });

  await t.test('DELETE /api/history/:id deletes item', async () => {
    const res = await fetch(`${baseUrl}/api/history/${createdId}`, {
      method: 'DELETE'
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.status, 'success');

    // Confirm it is gone
    const checkRes = await fetch(`${baseUrl}/api/history`);
    const checkData = await checkRes.json();
    assert.ok(!checkData.history.some(h => h.id === createdId));
  });

  await t.test('DELETE with non-existent id returns 404', async () => {
    const res = await fetch(`${baseUrl}/api/history/non_existent_id_12345`, {
      method: 'DELETE'
    });
    assert.equal(res.status, 404);
  });
});

test('API /api/rewrite Formal Message Mode', async (t) => {
  await t.test('valid request returns rewrite response with original and message', async () => {
    const res = await fetch(`${baseUrl}/api/rewrite`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transcript: 'Sir, naaku repu fever undi, nenu class ki raalenu',
        sourceLanguage: 'te-IN',
        outputLanguage: 'en',
        mode: 'formal'
      })
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.status === 'success' || data.status === 'fallback');
    assert.ok(data.message);
    assert.equal(data.original, 'Sir, naaku repu fever undi, nenu class ki raalenu');
  });

  await t.test('rejects missing or empty transcript with 400', async () => {
    const res = await fetch(`${baseUrl}/api/rewrite`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript: '   ' })
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.ok(data.error);
  });

  await t.test('rejects excessively long transcript (>2000 chars) with 400', async () => {
    const res = await fetch(`${baseUrl}/api/rewrite`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript: 'a'.repeat(2005) })
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.ok(data.error.includes('2000'));
  });

  await t.test('handles refinement instruction and current message parameter', async () => {
    const res = await fetch(`${baseUrl}/api/rewrite`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transcript: 'Sir, naaku repu fever undi',
        currentMessage: 'Respected Sir, I have a fever and cannot attend class tomorrow.',
        instruction: 'Make it shorter',
        sourceLanguage: 'te-IN',
        outputLanguage: 'en'
      })
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.message);
  });
});

test('Unmatched API routes return 404 JSON', async () => {
  const res = await fetch(`${baseUrl}/api/unknown-endpoint`);
  assert.equal(res.status, 404);
  const data = await res.json();
  assert.ok(data.error);
});
