const test = require('node:test');
const assert = require('node:assert/strict');
const { matchSchemes, loadSchemes } = require('../server/schemes.js');

test('Schemes Data Loading', () => {
  const schemes = loadSchemes();
  assert.ok(Array.isArray(schemes), 'schemes should be an array');
  assert.ok(schemes.length >= 8, 'should have at least 8 real schemes');

  schemes.forEach((s) => {
    assert.ok(s.id, 'scheme must have id');
    assert.ok(s.name.en && s.name.te && s.name.hi, 'scheme must have name in en, te, hi');
    assert.ok(s.description.en && s.description.te && s.description.hi, 'scheme must have desc in en, te, hi');
    assert.ok(s.eligibility, 'scheme must have eligibility object');
    assert.ok(s.source_url, 'scheme must have source_url');
    assert.ok(s.last_verified, 'scheme must have last_verified date');
  });
});

test('Matcher - 4 Sample Profiles', async (t) => {
  await t.test('Profile 1: 62-year-old farmer in Telugu', () => {
    const profile = {
      age: 62,
      occupation: 'farmer',
      income_monthly: 8000,
      gender: null,
      state: 'Andhra Pradesh',
      flags: ['senior', 'farmer']
    };

    const matches = matchSchemes(profile, 'te-IN');
    assert.ok(matches.length > 0, 'should return matches');
    assert.ok(matches.length <= 5, 'should return at most 5');

    // PM Kisan and AP Rythu Bharosa should be among top matches
    const ids = matches.map(m => m.id);
    assert.ok(ids.includes('pm-kisan') || ids.includes('ap-rythu-sevalu'), 'should include farmer schemes');

    // Highest match should have high score
    assert.ok(matches[0].score >= 70);
    assert.ok(matches[0].matched_because.length > 0);
    assert.ok(matches[0].disclaimer.includes('మీసేవా') || matches[0].disclaimer.includes('Mee Seva'));
  });

  await t.test('Profile 2: 25-year-old low income woman homemaker in Hindi', () => {
    const profile = {
      age: 25,
      occupation: 'homemaker',
      income_monthly: 6000,
      gender: 'female',
      state: null,
      flags: ['woman', 'bpl']
    };

    const matches = matchSchemes(profile, 'hi-IN');
    assert.ok(matches.length > 0);
    const ids = matches.map(m => m.id);
    // PMUY (Ujjwala) or Ayushman Bharat should match
    assert.ok(ids.includes('pmuy') || ids.includes('pm-jay'));
    assert.ok(matches[0].matched_because.length > 0);
  });

  await t.test('Profile 3: 35-year-old urban street vendor in English', () => {
    const profile = {
      age: 35,
      occupation: 'shopkeeper',
      income_monthly: 12000,
      gender: 'male',
      state: null,
      flags: ['worker']
    };

    const matches = matchSchemes(profile, 'en-IN');
    assert.ok(matches.length > 0);
    const ids = matches.map(m => m.id);
    // PM SVANidhi or Atal Pension Yojana should match
    assert.ok(ids.includes('pm-svanidhi') || ids.includes('apy'));
  });

  await t.test('Profile 4: High income young tech worker with no special flags', () => {
    const profile = {
      age: 27,
      occupation: 'unemployed',
      income_monthly: 250000,
      gender: 'male',
      state: 'Delhi',
      flags: []
    };

    const matches = matchSchemes(profile, 'en-IN');
    // Subsidized BPL schemes (PMUY, IGNOAPS, PMAY) must not match or score very low
    const ids = matches.map(m => m.id);
    assert.ok(!ids.includes('ignoaps'), 'Senior pension should not match 27 y/o');
    assert.ok(!ids.includes('pmuy'), 'Women LPG should not match male high income');
  });
});
