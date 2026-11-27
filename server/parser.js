/**
 * server/parser.js
 * Pure rule-based extractor for Telugu, Hindi, and English (native and Romanized script).
 * Normalizes text, extracts age, income, occupation, gender, flags, and missing fields.
 */

// Convert Telugu, Devanagari, and Tamil numerals to ASCII digits
function normalizeDigits(text) {
  if (!text) return '';
  return text
    // Telugu digits ౦-౯
    .replace(/[\u0C66-\u0C6F]/g, (ch) => String(ch.charCodeAt(0) - 0x0C66))
    // Devanagari digits ०-९
    .replace(/[\u0966-\u096F]/g, (ch) => String(ch.charCodeAt(0) - 0x0966))
    // Tamil digits ௦-௯
    .replace(/[\u0BE6-\u0BEF]/g, (ch) => String(ch.charCodeAt(0) - 0x0BE6));
}

// Convert common Indian word numerals to numbers
const WORD_NUMBERS = {
  // English
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  // Hindi transliterated & native
  ek: 1, do: 2, teen: 3, char: 4, paanch: 5, panch: 5, chhah: 6, che: 6, saat: 7, aath: 8, nau: 9, das: 10,
  bees: 20, tees: 30, chaalis: 40, pachaas: 50, saath: 60, sattar: 70, assi: 80, nabbe: 90,
  एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, पाँच: 5, छह: 6, सात: 7, आठ: 8, नौ: 9, दस: 10,
  बीस: 20, तीस: 30, चालीस: 40, पचास: 50, साठ: 60, सत्तर: 70, अस्सी: 80, नब्बे: 90,
  // Telugu transliterated & native
  okati: 1, rendu: 2, moodu: 3, nalugu: 4, aidu: 5, aaru: 6, yedu: 7, enimidi: 8, tommidi: 9, padi: 10,
  iravai: 20, muppai: 30, nalabai: 40, yabhai: 50, aravai: 60, debbai: 70, enabhai: 80, tombhai: 90,
  ఒకటి: 1, రెండు: 2, మూడు: 3, నాలుగు: 4, ఐదు: 5, ఆరు: 6, ఏడు: 7, ఎనిమిది: 8, తొమ్మిది: 9, పది: 10,
  ఇరవై: 20, ముప్పై: 30, నలభై: 40, యాభై: 50, అరవై: 60, డెబ్బై: 70, ఎనభై: 80, తొంభై: 90
};

// Multipliers
const MULTIPLIERS = {
  thousand: 1000,
  thousands: 1000,
  hazaar: 1000,
  hazar: 1000,
  hazara: 1000,
  velu: 1000,
  veylu: 1000,
  vele: 1000,
  k: 1000,
  हजार: 1000,
  వేలు: 1000,
  వేల: 1000,
  lakh: 100000,
  lacs: 100000,
  lac: 100000,
  laksha: 100000,
  lakshalu: 100000,
  लाख: 100000,
  లక్ష: 100000,
  లక్షలు: 100000
};

/**
 * Normalizes input text
 */
function normalizeText(rawText) {
  if (!rawText || typeof rawText !== 'string') return '';
  let text = rawText.trim().toLowerCase();
  text = normalizeDigits(text);
  // Replace multiple whitespace with single space
  text = text.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ');
  return text;
}

/**
 * Extract age from text
 */
function extractAge(rawText) {
  if (!rawText) return null;
  const text = normalizeDigits(String(rawText)).toLowerCase();

  // Patterns with explicit age keywords:
  // e.g. "62 years", "62 ellu", "62 saal", "umar 62", "వయసు 62", "उम्र 62", "62 साल", "62 y/o"
  const ageKeywordPatterns = [
    /(?:umar|umr|age|aayu|vayas|vayasu|vayassu|వయసు|వయస్సు|उम्र|आयु)\s*(?:is|undi|hai|adi|ga|lo|:|=|-)?\s*(\d{1,2})/i,
    /(\d{1,2})\s*(?:years|year|yrs|yr|y\/o|ellu|yellu|samvatsaralu|samvatsaram|saal|sal|bars|varsh|వయసు|సంవత్సరాలు|సంవత్సరం|साल|वर्ष)/i,
    /(?:naa|meri|my|nenu|main)\s+(?:umar|age|vayasu)\s*(?:is|undi|hai)?\s*(\d{1,2})/i
  ];

  for (const pat of ageKeywordPatterns) {
    const match = text.match(pat);
    if (match && match[1]) {
      const val = parseInt(match[1], 10);
      if (val >= 1 && val <= 115) return val;
    }
  }

  // Look for standalone numbers that realistically represent age in a profile sentence:
  // If text has "62" and doesn't match income (not > 115, not accompanied by thousand/k/currency)
  const tokens = text.split(/\s+/);
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i].replace(/[^\d]/g, '');
    if (token.length >= 1 && token.length <= 2) {
      const num = parseInt(token, 10);
      if (num >= 15 && num <= 100) {
        // verify next token isn't a currency or thousand multiplier
        const next = tokens[i + 1] || '';
        if (!MULTIPLIERS[next] && !/^(?:rs|rupees|inr|k|hazaar|velu|వేలు|हजार|రూపాయలు|रुपये)/i.test(next)) {
          return num;
        }
      }
    }
  }

  return null;
}

/**
 * Extract monthly income
 */
function extractIncome(rawText) {
  if (!rawText) return null;
  const text = normalizeDigits(String(rawText)).toLowerCase();

  // Check if annual income was stated
  const isYearly = /(?:per year|yearly|annual|annually|saalana|samvatsaraniki|samvatsaram ki|प्रति वर्ष|वार्षिक|సంవత్సరానికి)/i.test(text);

  // Pattern 1: Explicit income keywords with numeric amount, e.g. "aay 8000", "sampadana 8000", "nela ki 8000", "income 8000"
  const incomePatterns = [
    /(?:income|salary|aay|kamai|sampadana|vetanam|salari|జీతం|ఆదాయం|సంపాదన|आय|कमाई|वेतन)\s*(?:is|undi|hai|:|=|-)?\s*(?:rs\.?|inr|₹)?\s*([0-9]{3,7})/i,
    /(?:nela ki|mahine ki|monthly|per month|prati nela|har mahine|నెలకు|ప్రతి నెలా|प्रति माह|महीने का)\s*(?:aay|sampadana|income|kamai)?\s*(?:is|undi|hai|:|=|-)?\s*(?:rs\.?|inr|₹)?\s*([0-9]{3,7})/i,
    /([0-9]{3,7})\s*(?:per month|p\.m\.|nela ki|mahine ki|har mahine|నెలకు|ప్రతి నెలా|प्रति माह|महीने का)/i,
    /(?:rs\.?|inr|₹)\s*([0-9]{3,7})/i,
    /([0-9]{3,7})\s*(?:rs|rupees|inr|rupess|rupai|rupayalu|rupaye|రూపాయలు|रुपये)/i
  ];

  for (const pat of incomePatterns) {
    const match = text.match(pat);
    if (match && match[1]) {
      let val = parseInt(match[1].replace(/,/g, ''), 10);
      if (val >= 100 && val <= 5000000) {
        if (isYearly) val = Math.round(val / 12);
        return val;
      }
    }
  }

  // Pattern 2: Numeric amount with multiplier: e.g. "8k", "8 k", "8 thousand", "8 hazaar", "8 velu", "8 వేలు", "8 हजार", "1.5 lakh"
  const multiplierRegex = /\b(\d+(?:\.\d+)?)\s*(k|thousand|thousands|hazaar|hazar|velu|veylu|lakh|lac|lacs|laksha|हजार|लाख|వేలు|లక్ష)(?:[\s.,;!?]|$|\b)/i;
  const multMatch = text.match(multiplierRegex);
  if (multMatch) {
    const base = parseFloat(multMatch[1]);
    const multWord = multMatch[2].toLowerCase();
    const multiplier = MULTIPLIERS[multWord] || 1;
    let total = Math.round(base * multiplier);
    if (isYearly) total = Math.round(total / 12);
    if (total > 0 && total < 10000000) return total;
  }

  // Pattern 3: Word numbers + full word multiplier (excluding single letter 'k')
  // e.g. "aath hazaar", "enimidi velu", "आठ हजार", "ఎనిమిది వేలు"
  const wordMultipliers = {
    thousand: 1000, thousands: 1000, hazaar: 1000, hazar: 1000, velu: 1000, veylu: 1000,
    हजार: 1000, వేలు: 1000, lakh: 100000, लाख: 100000, లక్ష: 100000
  };

  for (const [wNum, nVal] of Object.entries(WORD_NUMBERS)) {
    for (const [wMult, mVal] of Object.entries(wordMultipliers)) {
      const regex = new RegExp(`(?:\\b|^|\\s)${wNum}\\s+${wMult}(?:\\b|\\s|$|[.,;!?])`, 'i');
      if (regex.test(text)) {
        let total = nVal * mVal;
        if (isYearly) total = Math.round(total / 12);
        return total;
      }
    }
  }

  // Pattern 4: General numbers that match income scale (between 500 and 500000)
  // if accompanied by income/money context
  const hasMoneyContext = /(?:sampadana|aay|earn|earning|income|salary|kamata|kamaata|nela|mahina|month|₹|rs|rupee|డబ్బులు|రూపాయలు|रुपये)/i.test(text);
  if (hasMoneyContext) {
    const rawMatches = text.match(/\b([1-9][0-9]{2,6})\b/g);
    if (rawMatches) {
      for (const m of rawMatches) {
        const num = parseInt(m, 10);
        if (num >= 500 && num <= 500000) {
          if (isYearly) return Math.round(num / 12);
          return num;
        }
      }
    }
  }

  return null;
}

/**
 * Extract occupation
 */
function extractOccupation(text) {
  if (!text) return null;

  // Farmer
  if (/(?:farmer|rythu|raithu|kisan|kisaan|kheti|agriculture|cultivator|వ్యవసాయం|రైతు|రైతుని|రైతును|किसान|खेती)/i.test(text)) {
    return 'farmer';
  }

  // Student
  if (/(?:student|vidyarthi|vidyardhi|chhatra|chhatri|college|school|studying|chaduvukuntunna|padhai|విద్యార్థి|విద్యార్థిని|విద్యార్థిగా|छात्र|छात्रा|पढ़ाई)/i.test(text)) {
    return 'student';
  }

  // Daily wage / Coolie / Labourer / Worker
  if (/(?:daily wage|wage worker|coolie|kooli|cooli|majdoor|mazdoor|shramik|worker|laborer|labourer|hamali|construction worker|కూలీ|కూలీని|కూలీపని|మజ్దూర్|శ్రామికుడు|मजदूर|श्रमिक|दिहाड़ी)/i.test(text)) {
    return 'worker';
  }

  // Shopkeeper / Vendor / Merchant / Business
  if (/(?:shopkeeper|shop owner|vendor|street vendor|vyapari|vyaparam|dukaandar|dukan|thela|business|small business|kirana|వ్యాపారి|వ్యాపారం|దుకాణం|షాపు|दुकानदार|दुकान|फेरीवाला|व्यापारी)/i.test(text)) {
    return 'shopkeeper';
  }

  // Homemaker / Housewife
  if (/(?:homemaker|housewife|gruhini|illalu|grihini|house wife|గృహిణి|ఇల్లాలి|ఇల్లాలు|गृहणी|गृहिणी|घर का काम)/i.test(text)) {
    return 'homemaker';
  }

  // Unemployed
  if (/(?:unemployed|jobless|no job|udyoga ledu|udyogam ledu|berozaar|berojgar|kaam nahi|pani ledu|ఉద్యోగం లేదు|ఉద్యోగం లేని|నిరుద్యోగి|ఖాళీ|बेरोजगार|काम नहीं है)/i.test(text)) {
    return 'unemployed';
  }

  return null;
}

/**
 * Extract gender
 */
function extractGender(text) {
  if (!text) return null;

  // Female
  if (/(?:woman|women|female|lady|girl|mother|wife|widow|sister|daughter|mahila|stree|aurat|ammayi|ladki|vidhava|vidhwa|ఆడ|మహిళ|స్త్రీ|అమ్మాయి|తల్లి|వితంతువు|महिला|औरत|लड़की|माँ|माता|विधवा)/i.test(text)) {
    return 'female';
  }

  // Male
  if (/(?:man|men|male|boy|father|husband|purush|purushudu|abbayi|ladka|మగ|పురుషుడు|అబ్బాయి|తండ్రి|पुरुष|आदमी|लड़का|पिता)/i.test(text)) {
    return 'male';
  }

  return null;
}

/**
 * Extract State
 */
function extractState(text) {
  if (!text) return null;

  if (/(?:andhra|andhra pradesh|ap|vijayawada|visakhapatnam|guntur|tirupati|kurnool|amaravati|ఆంధ్ర|ఆంధ్రప్రదేశ్|ఆంధ్ర ప్రదేశ్|ఆం\.ప్ర|आंध्र|आंध्र प्रदेश)/i.test(text)) {
    return 'Andhra Pradesh';
  }
  if (/(?:telangana|hyderabad|warangal|తెలంగాణ|హైదరాబాద్|तेलंगाना)/i.test(text)) {
    return 'Telangana';
  }
  return null;
}

/**
 * Extract category flags
 */
function extractFlags(text, age, occupation, gender) {
  const flags = new Set();

  if (age !== null && age >= 60) {
    flags.add('senior');
  }
  if (/(?:senior|senior citizen|elderly|vruddha|vruddhulu|boodha|bujurg|వృద్ధులు|వృద్ధాప్య|వృద్ధుడను|बुजुर्ग|वृद्ध)/i.test(text)) {
    flags.add('senior');
  }

  if (gender === 'female') {
    flags.add('woman');
  }

  if (occupation === 'farmer') {
    flags.add('farmer');
  } else if (occupation === 'student') {
    flags.add('student');
  } else if (occupation === 'worker' || occupation === 'shopkeeper') {
    flags.add('worker');
  }

  // Widow
  if (/(?:widow|vidhava|vidhwa|వితంతువు|వితంతు|విధవ|विधवा)/i.test(text)) {
    flags.add('widow');
    flags.add('woman');
  }

  // Disabled / Divyang
  if (/(?:disabled|handicapped|divyang|viklang|angavikaludu|vikalam|దివ్యాంగుడు|వికలాంగుడు|వికలాంగ|దివ్యాంగ్|दिव्यांग|विकलांग)/i.test(text)) {
    flags.add('disabled');
  }

  // BPL / Ration card / Poor
  if (/(?:bpl|white ration card|ration card|tella ration card|poor|gareeb|pedavallu|pedarikam|दारीद्र्य|తెల్ల రేషన్ కార్డు|రేషన్ కార్డు|పేద|పేదవాడిని|गरीब|बीपीएल|राशन कार्ड)/i.test(text)) {
    flags.add('bpl');
  }

  // Homeless / Kutcha house
  if (/(?:no house|kutcha house|illu ledu|ghar nahi|kachha ghar|సొంత ఇల్లు లేదు|గుడిసె|కచ్చా ఇల్లు|कच्चा घर|घर नहीं)/i.test(text)) {
    flags.add('homeless_or_kutcha');
  }

  // Pregnant or lactating mother
  if (/(?:pregnant|pregnancy|garbhini|kandali|balinta|గర్భిణి|బాలింత|गर्भवती|स्तनपान)/i.test(text)) {
    flags.add('pregnant_or_mother');
    flags.add('woman');
  }

  return Array.from(flags);
}

/**
 * Main parse function (pure rule-based)
 * @param {string} rawText
 * @param {string} [lang='en-IN']
 * @returns {object} { age, income_monthly, occupation, gender, state, flags, missing, confidence, raw_text }
 */
function parseProfile(rawText, lang = 'en-IN') {
  const text = normalizeText(rawText);

  const age = extractAge(text);
  const income_monthly = extractIncome(text);
  const occupation = extractOccupation(text);
  const gender = extractGender(text);
  const state = extractState(text);
  const flags = extractFlags(text, age, occupation, gender);

  // Check missing required fields
  const missing = [];
  if (age === null) missing.push('age');
  if (occupation === null) missing.push('occupation');
  if (income_monthly === null) missing.push('income_monthly');

  // Calculate confidence score (0.0 - 1.0)
  let recognizedCount = 0;
  if (age !== null) recognizedCount += 1;
  if (occupation !== null) recognizedCount += 1;
  if (income_monthly !== null) recognizedCount += 1;
  if (gender !== null) recognizedCount += 0.5;
  if (flags.length > 0) recognizedCount += 0.5;

  const confidence = Math.min(1.0, Math.round((recognizedCount / 4) * 100) / 100);

  return {
    age,
    income_monthly,
    occupation,
    gender,
    state,
    flags,
    missing,
    confidence,
    raw_text: rawText || ''
  };
}

module.exports = {
  normalizeText,
  normalizeDigits,
  extractAge,
  extractIncome,
  extractOccupation,
  extractGender,
  extractState,
  extractFlags,
  parseProfile
};
