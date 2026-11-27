/**
 * server/schemes.js
 * Loads schemes from data/schemes.json and matches against user profile.
 * Generates scores, matched_because reasons, and not_sure_because reasons in en, te, hi.
 */

const fs = require('fs');
const path = require('path');

const SCHEMES_FILE = path.join(__dirname, '..', 'data', 'schemes.json');

let cachedSchemes = null;

function loadSchemes() {
  if (cachedSchemes) return cachedSchemes;
  try {
    const raw = fs.readFileSync(SCHEMES_FILE, 'utf8');
    cachedSchemes = JSON.parse(raw);
    return cachedSchemes;
  } catch (err) {
    console.error('Error loading schemes.json:', err.message);
    return [];
  }
}

/**
 * Format a reason in the desired language
 */
function getReasonText(en, te, hi, lang) {
  if (lang && lang.startsWith('te')) return te;
  if (lang && lang.startsWith('hi')) return hi;
  return en;
}

/**
 * Match a parsed profile against available schemes
 * @param {object} profile - { age, income_monthly, occupation, gender, state, flags }
 * @param {string} [lang='en-IN']
 * @returns {Array<object>} Ranked list of matched schemes (top 5)
 */
function matchSchemes(profile, lang = 'en-IN') {
  const schemes = loadSchemes();
  if (!schemes || schemes.length === 0) return [];

  const userAge = typeof profile.age === 'number' ? profile.age : null;
  const userIncome = typeof profile.income_monthly === 'number' ? profile.income_monthly : null;
  const userOccupation = profile.occupation ? String(profile.occupation).toLowerCase() : null;
  const userGender = profile.gender ? String(profile.gender).toLowerCase() : null;
  const userState = profile.state ? String(profile.state).toLowerCase() : null;
  const userFlags = new Set(Array.isArray(profile.flags) ? profile.flags.map(f => String(f).toLowerCase()) : []);

  // If age >= 60, add senior flag automatically
  if (userAge !== null && userAge >= 60) userFlags.add('senior');
  if (userGender === 'female') userFlags.add('woman');
  if (userOccupation === 'farmer') userFlags.add('farmer');
  if (userOccupation === 'worker' || userOccupation === 'shopkeeper') userFlags.add('worker');

  const results = [];

  for (const scheme of schemes) {
    let score = 0;
    let disqualified = false;
    const matchedBecause = [];
    const notSureBecause = [];

    const {
      min_age,
      max_age,
      occupations,
      gender,
      max_income_monthly,
      required_flags,
      target_states
    } = scheme.eligibility;

    // 1. Age check
    if (min_age !== null || max_age !== null) {
      if (userAge !== null) {
        if (min_age !== null && userAge < min_age) {
          disqualified = true;
        } else if (max_age !== null && userAge > max_age) {
          disqualified = true;
        } else {
          score += 25;
          matchedBecause.push(getReasonText(
            `Age (${userAge} years) meets the scheme criteria (${min_age || 0} to ${max_age || 'any'} years).`,
            `మీ వయస్సు (${userAge} సంవత్సరాలు) ఈ పథకం వయోపరిమితికి (${min_age || 0} నుండి ${max_age || 'ఏదైనా'}) సరిపోతుంది.`,
            `आपकी आयु (${userAge} वर्ष) योजना की पात्रता (${min_age || 0} से ${max_age || 'कोई भी'} वर्ष) के अनुरूप है।`,
            lang
          ));
        }
      } else {
        notSureBecause.push(getReasonText(
          `Age not specified (scheme requires age ${min_age ? 'min ' + min_age : ''}${max_age ? ' max ' + max_age : ''}).`,
          `వయస్సు ధృవీకరించలేదు (పథకానికి ${min_age ? 'కనీసం ' + min_age : ''}${max_age ? ' గరిష్టం ' + max_age : ''} సంవత్సరాలు అవసరం).`,
          `आयु दर्ज नहीं की गई (योजना के लिए आयु ${min_age ? 'न्यूनतम ' + min_age : ''}${max_age ? ' अधिकतम ' + max_age : ''} आवश्यक है)।`,
          lang
        ));
      }
    }

    if (disqualified) continue;

    // 2. Gender check
    if (gender !== null) {
      if (userGender !== null) {
        if (userGender !== gender.toLowerCase()) {
          disqualified = true;
        } else {
          score += 25;
          matchedBecause.push(getReasonText(
            `Eligible as a female applicant.`,
            `మహిళా దరఖాస్తుదారుగా అర్హులు.`,
            `महिला आवेदक के रूप में पात्र हैं।`,
            lang
          ));
        }
      } else {
        notSureBecause.push(getReasonText(
          `Gender not specified (scheme is specifically for women).`,
          `లింగం నమోదు చేయలేదు (ఈ పథకం మహిళల కోసం ఉద్దేశించబడింది).`,
          `लिंग दर्ज नहीं किया गया (यह योजना विशेष रूप से महिलाओं के लिए है)।`,
          lang
        ));
      }
    }

    if (disqualified) continue;

    // 3. Occupation check
    if (Array.isArray(occupations) && occupations.length > 0) {
      if (userOccupation !== null) {
        if (occupations.map(o => o.toLowerCase()).includes(userOccupation)) {
          score += 35;
          matchedBecause.push(getReasonText(
            `Occupation matches (${userOccupation}).`,
            `మీ వృత్తి (${userOccupation}) ఈ పథకానికి సరిపోతుంది.`,
            `आपका व्यवसाय (${userOccupation}) योजना की आवश्यकता से मेल खाता है।`,
            lang
          ));
        } else {
          disqualified = true;
        }
      } else {
        notSureBecause.push(getReasonText(
          `Occupation not specified (scheme is for: ${occupations.join(', ')}).`,
          `వృత్తి నమోదు చేయలేదు (ఈ పథకం ${occupations.join(', ')} వారి కోసం).`,
          `व्यवसाय दर्ज नहीं किया गया (योजना ${occupations.join(', ')} के लिए है)।`,
          lang
        ));
      }
    }

    if (disqualified) continue;

    // 4. Income check
    if (max_income_monthly !== null) {
      if (userIncome !== null) {
        if (userIncome <= max_income_monthly) {
          score += 25;
          matchedBecause.push(getReasonText(
            `Monthly income of ₹${userIncome} is within the limit of ₹${max_income_monthly}.`,
            `నెలసరి ఆదాయం ₹${userIncome} పథకం పరిమితి ₹${max_income_monthly} లోపు ఉంది.`,
            `मासिक आय ₹${userIncome} योजना की सीमा ₹${max_income_monthly} के भीतर है।`,
            lang
          ));
        } else {
          // If income exceeds, penalize significantly
          score -= 20;
          disqualified = true;
        }
      } else if (userFlags.has('bpl')) {
        score += 20;
        matchedBecause.push(getReasonText(
          `Low income / BPL category meets the economic criteria.`,
          `దారిద్ర్యరేఖకు దిగువన (BPL) ఉన్న వర్గం ఆర్థిక అర్హతను కలిగి ఉంది.`,
          `बीपीएल / कम आय वर्ग आर्थिक मानदंडों को पूरा करता है।`,
          lang
        ));
      } else {
        notSureBecause.push(getReasonText(
          `Monthly income not specified (scheme has an upper income ceiling of ₹${max_income_monthly}).`,
          `నెలసరి ఆదాయం నమోదు చేయలేదు (పథకం గరిష్ట ఆదాయ పరిమితి ₹${max_income_monthly}).`,
          `मासिक आय दर्ज नहीं की गई (योजना की अधिकतम आय सीमा ₹${max_income_monthly} है)।`,
          lang
        ));
      }
    }

    if (disqualified) continue;

    // 5. Required flags check
    if (Array.isArray(required_flags) && required_flags.length > 0) {
      for (const flag of required_flags) {
        const flagLower = flag.toLowerCase();
        if (userFlags.has(flagLower)) {
          score += 20;
          let flagLabel = flagLower;
          if (flagLower === 'senior') flagLabel = 'Senior Citizen';
          if (flagLower === 'farmer') flagLabel = 'Farmer';
          if (flagLower === 'woman') flagLabel = 'Woman';
          if (flagLower === 'bpl') flagLabel = 'BPL / Low Income';
          if (flagLower === 'worker') flagLabel = 'Worker / Vendor';

          matchedBecause.push(getReasonText(
            `Qualifies under the '${flagLabel}' beneficiary group.`,
            `'${flagLabel}' లబ్ధిదారుల విభాగం కింద అర్హత ఉంది.`,
            `'${flagLabel}' लाभार्थी श्रेणी के अंतर्गत पात्रता है।`,
            lang
          ));
        } else {
          // If the scheme specifically requires senior or woman or bpl and user doesn't have it
          if (flagLower === 'senior' && userAge !== null && userAge < 60) {
            disqualified = true;
            break;
          }
          if (flagLower === 'woman' && userGender === 'male') {
            disqualified = true;
            break;
          }
          if (flagLower === 'bpl' && userIncome !== null && userIncome > 30000) {
            disqualified = true;
            break;
          }
          notSureBecause.push(getReasonText(
            `Requires '${flag}' status (e.g. valid card or certificate).`,
            `'${flag}' ధృవీకరణ అవసరం (ఉదా. సంబంధిత కార్డు లేదా సర్టిఫికేట్).`,
            `'${flag}' स्थिति आवश्यक है (जैसे वैध राशन कार्ड या प्रमाण पत्र)।`,
            lang
          ));
        }
      }
    }

    if (disqualified) continue;

    // 6. Target states check
    if (Array.isArray(target_states) && target_states.length > 0) {
      if (userState !== null) {
        const matchesState = target_states.some(s => s.toLowerCase() === userState);
        if (matchesState) {
          score += 20;
          matchedBecause.push(getReasonText(
            `Eligible for residents of Andhra Pradesh.`,
            `ఆంధ్రప్రదేశ్ నివాసితులకు వర్తిస్తుంది.`,
            `आंध्र प्रदेश के निवासियों के लिए पात्र है।`,
            lang
          ));
        } else {
          disqualified = true;
        }
      } else {
        notSureBecause.push(getReasonText(
          `Scheme applies specifically to Andhra Pradesh residents.`,
          `ఈ పథకం ప్రత్యేకంగా ఆంధ్రప్రదేశ్ నివాసితులకు వర్తిస్తుంది.`,
          `यह योजना विशेष रूप से आंध्र प्रदेश के निवासियों के लिए लागू होती है।`,
          lang
        ));
      }
    }

    if (disqualified) continue;

    // Universal schemes baseline score
    if (score === 0 && !scheme.eligibility.occupations && !scheme.eligibility.gender) {
      score = 20;
      matchedBecause.push(getReasonText(
        `Open to all eligible citizens.`,
        `అర్హులైన పౌరులందరికీ అందుబాటులో ఉంది.`,
        `सभी पात्र नागरिकों के लिए उपलब्ध है।`,
        lang
      ));
    }

    // Localize scheme fields
    const langKey = (lang && lang.startsWith('te')) ? 'te' : (lang && lang.startsWith('hi')) ? 'hi' : 'en';

    results.push({
      id: scheme.id,
      name: scheme.name[langKey] || scheme.name.en,
      description: scheme.description[langKey] || scheme.description.en,
      score,
      matched_because: matchedBecause,
      not_sure_because: notSureBecause,
      documents_needed: scheme.documents_needed[langKey] || scheme.documents_needed.en,
      where_to_apply: scheme.where_to_apply[langKey] || scheme.where_to_apply.en,
      official_url: scheme.official_url,
      source_url: scheme.source_url,
      last_verified: scheme.last_verified,
      disclaimer: getReasonText(
        "Please confirm eligibility at your nearest Mee Seva / CSC / government office.",
        "దయచేసి మీ సమీప మీసేవా / సిఎస్‌సి / ప్రభుత్వ కార్యాలయంలో అర్హతను ధృవీకరించుకోండి.",
        "कृपया अपने नजदीकी मी सेवा / सीएससी / सरकारी कार्यालय में पात्रता की पुष्टि करें।",
        lang
      )
    });
  }

  // Sort best score first
  results.sort((a, b) => b.score - a.score);

  // Return top 5
  return results.slice(0, 5);
}

module.exports = {
  loadSchemes,
  matchSchemes
};
