const test = require('node:test');
const assert = require('node:assert/strict');
const {
  normalizeText,
  normalizeDigits,
  extractAge,
  extractIncome,
  extractOccupation,
  extractGender,
  extractFlags,
  parseProfile
} = require('../server/parser.js');

test('Digit Normalization', async (t) => {
  await t.test('converts Telugu digits to ASCII', () => {
    assert.equal(normalizeDigits('౬౨'), '62');
    assert.equal(normalizeDigits('౮౦౦౦'), '8000');
  });

  await t.test('converts Devanagari digits to ASCII', () => {
    assert.equal(normalizeDigits('६२'), '62');
    assert.equal(normalizeDigits('८०००'), '8000');
  });
});

test('Age Extraction', async (t) => {
  await t.test('extracts Romanized Telugu age', () => {
    assert.equal(extractAge('nenu rythu ni, 62 ellu naaku'), 62);
    assert.equal(extractAge('naa vayasu 45'), 45);
  });

  await t.test('extracts Native Telugu age', () => {
    assert.equal(extractAge('నా వయసు 60 సంవత్సరాలు'), 60);
    assert.equal(extractAge('వయస్సు ౨౫'), 25);
  });

  await t.test('extracts Romanized Hindi age', () => {
    assert.equal(extractAge('meri umar 62 saal hai'), 62);
    assert.equal(extractAge('main 30 saal ka hoon'), 30);
  });

  await t.test('extracts Native Hindi age', () => {
    assert.equal(extractAge('मेरी उम्र ६२ साल है'), 62);
    assert.equal(extractAge('आयु 50 वर्ष'), 50);
  });

  await t.test('extracts English age', () => {
    assert.equal(extractAge('I am 62 years old'), 62);
    assert.equal(extractAge('age 28'), 28);
  });

  await t.test('returns null when no age is present', () => {
    assert.equal(extractAge('nenu rythu ni nela ki sampadana'), null);
  });
});

test('Income Extraction', async (t) => {
  await t.test('extracts Romanized Telugu monthly income', () => {
    assert.equal(extractIncome('nela ki 8000 sampadana'), 8000);
    assert.equal(extractIncome('nela ki 8 velu'), 8000);
  });

  await t.test('extracts Native Telugu monthly income', () => {
    assert.equal(extractIncome('నెలకు ౮౦౦౦ రూపాయలు'), 8000);
    assert.equal(extractIncome('నెలసరి ఆదాయం 8 వేలు'), 8000);
  });

  await t.test('extracts Romanized Hindi monthly income', () => {
    assert.equal(extractIncome('mahine ki aay 8000 hai'), 8000);
    assert.equal(extractIncome('mahina 15 hazaar kamata hoon'), 15000);
  });

  await t.test('extracts Native Hindi monthly income', () => {
    assert.equal(extractIncome('महीने की आय ८००० रुपये'), 8000);
    assert.equal(extractIncome('प्रति माह 10 हजार'), 10000);
  });

  await t.test('extracts English monthly income with multipliers', () => {
    assert.equal(extractIncome('monthly income 8000 rupees'), 8000);
    assert.equal(extractIncome('earning 12k per month'), 12000);
    assert.equal(extractIncome('earning 15 thousand per month'), 15000);
  });

  await t.test('converts yearly income to monthly', () => {
    assert.equal(extractIncome('annual income 120000 per year'), 10000);
  });

  await t.test('returns null when income is not stated', () => {
    assert.equal(extractIncome('I am a farmer and I live in Andhra'), null);
  });
});

test('Occupation Extraction', async (t) => {
  await t.test('identifies farmer across languages', () => {
    assert.equal(extractOccupation('nenu rythu ni'), 'farmer');
    assert.equal(extractOccupation('main kisan hoon'), 'farmer');
    assert.equal(extractOccupation('నేను రైతును'), 'farmer');
    assert.equal(extractOccupation('मैं एक किसान हूँ'), 'farmer');
    assert.equal(extractOccupation('I work as a farmer'), 'farmer');
  });

  await t.test('identifies student across languages', () => {
    assert.equal(extractOccupation('nenu vidyarthi ni'), 'student');
    assert.equal(extractOccupation('मैं छात्र हूँ'), 'student');
    assert.equal(extractOccupation('I am a college student'), 'student');
  });

  await t.test('identifies daily wage worker and vendor', () => {
    assert.equal(extractOccupation('nenu kooli pani chestha'), 'worker');
    assert.equal(extractOccupation('main mazdoor hoon'), 'worker');
    assert.equal(extractOccupation('dukaandar / vyapari'), 'shopkeeper');
    assert.equal(extractOccupation('street vendor'), 'shopkeeper');
  });

  await t.test('identifies homemaker and unemployed', () => {
    assert.equal(extractOccupation('housewife / gruhini'), 'homemaker');
    assert.equal(extractOccupation('jobless / berozgar'), 'unemployed');
  });
});

test('Full Profile Parsing and Missing Fields', async (t) => {
  await t.test('parses complete Telugu farmer sentence', () => {
    const res = parseProfile('Nenu rythu ni, 62 ellu, nela ki 8000 sampadana');
    assert.equal(res.age, 62);
    assert.equal(res.occupation, 'farmer');
    assert.equal(res.income_monthly, 8000);
    assert.ok(res.flags.includes('senior'));
    assert.ok(res.flags.includes('farmer'));
    assert.equal(res.missing.length, 0);
    assert.ok(res.confidence >= 0.75);
  });

  await t.test('parses complete Hindi kisan sentence', () => {
    const res = parseProfile('main ek kisan hoon, meri umar 62 saal hai, mahine ki aay 8000 hai', 'hi-IN');
    assert.equal(res.age, 62);
    assert.equal(res.occupation, 'farmer');
    assert.equal(res.income_monthly, 8000);
    assert.ok(res.flags.includes('senior'));
    assert.ok(res.flags.includes('farmer'));
    assert.equal(res.missing.length, 0);
  });

  await t.test('detects missing fields when text is sparse', () => {
    const res = parseProfile('nenu rythu ni');
    assert.equal(res.occupation, 'farmer');
    assert.equal(res.age, null);
    assert.equal(res.income_monthly, null);
    assert.ok(res.missing.includes('age'));
    assert.ok(res.missing.includes('income_monthly'));
  });
});
