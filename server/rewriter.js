/**
 * server/rewriter.js
 * AI Message Rewriting engine for Vaakya Formal Message Mode.
 * Converts natural spoken speech in Telugu, Hindi, or English into polished formal messages.
 */

const REWRITE_SYSTEM_PROMPT =
  "Rewrite the user's spoken message as a polite, formal message in the selected language. " +
  "Preserve the exact meaning, names, numbers, dates, amounts and intent. " +
  "Do not invent facts or add new information. " +
  "Improve grammar, clarity and politeness without changing the message's meaning. " +
  "If the user requests a shorter, softer or more formal version, apply only that change. " +
  "Return only the final message.";

/**
 * Calls Gemini / LLM API to rewrite spoken transcript into formal text
 * @param {Object} options
 * @param {string} options.transcript - Spoken input text
 * @param {string} [options.sourceLanguage] - Source speech language ('te-IN', 'hi-IN', 'en-IN')
 * @param {string} [options.outputLanguage] - Desired output ('en' | 'te' | 'same')
 * @param {string} [options.mode] - 'formal'
 * @param {string} [options.instruction] - Optional voice refinement instruction
 * @param {string} [options.currentMessage] - Previous message version for refinement
 * @param {string} [options.apiKey] - LLM API key
 * @returns {Promise<{success: boolean, message: string, aiUsed: boolean, original: string, error?: string, model?: string}>}
 */
async function rewriteMessage({
  transcript,
  sourceLanguage = 'te-IN',
  outputLanguage = 'en',
  mode = 'formal',
  instruction = '',
  currentMessage = '',
  apiKey = process.env.LLM_API_KEY || ''
}) {
  const trimmed = typeof transcript === 'string' ? transcript.trim() : '';
  if (!trimmed) {
    return {
      success: false,
      aiUsed: false,
      message: '',
      original: '',
      error: 'Transcript is required'
    };
  }

  if (trimmed.length > 2000) {
    return {
      success: false,
      aiUsed: false,
      message: trimmed,
      original: trimmed,
      error: 'Transcript exceeds maximum allowed length (2000 characters)'
    };
  }

  // If no API key configured, return honest fallback status
  if (!apiKey || apiKey.trim().length === 0) {
    return {
      success: false,
      aiUsed: false,
      message: trimmed,
      original: trimmed,
      error: 'AI rewriting is unavailable. Configure LLM_API_KEY on the server to enable AI Formal Message Mode.'
    };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const langDirective =
      outputLanguage === 'te'
        ? 'Output Language: Formal Telugu (తెలుగు).'
        : outputLanguage === 'same'
        ? 'Output Language: Same language as spoken.'
        : 'Output Language: Polished Formal English.';

    let userPrompt = '';
    if (instruction && instruction.trim().length > 0 && currentMessage) {
      userPrompt = `Spoken transcript: "${trimmed}"
Current message: "${currentMessage}"
Requested refinement instruction: "${instruction.trim()}"
${langDirective}
Apply this refinement while strictly preserving the speaker's true intent and core facts. Return only the refined message.`;
    } else {
      userPrompt = `Spoken message: "${trimmed}"
Spoken language code: ${sourceLanguage}
${langDirective}
Transform this message into a polite, respectful, and clear formal communication. Return only the final message text.`;
    }

    const payload = {
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `${REWRITE_SYSTEM_PROMPT}\n\n${userPrompt}`
            }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 500
      }
    };

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(
      apiKey.trim()
    )}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal
    });

    clearTimeout(timeout);

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      console.warn(`[Vaakya Rewriter] Gemini API error (${response.status}):`, errText);
      return {
        success: false,
        aiUsed: false,
        message: trimmed,
        original: trimmed,
        error: `AI service error (${response.status}). Displaying original transcript.`
      };
    }

    const data = await response.json();
    const candidate =
      data &&
      data.candidates &&
      data.candidates[0] &&
      data.candidates[0].content &&
      data.candidates[0].content.parts &&
      data.candidates[0].content.parts[0] &&
      data.candidates[0].content.parts[0].text;

    if (!candidate || typeof candidate !== 'string' || candidate.trim().length === 0) {
      return {
        success: false,
        aiUsed: false,
        message: trimmed,
        original: trimmed,
        error: 'AI response was empty. Displaying original transcript.'
      };
    }

    // Clean any surrounding quotes or markdown artifacts
    let polished = candidate.trim();
    if (polished.startsWith('"') && polished.endsWith('"')) {
      polished = polished.slice(1, -1).trim();
    }

    return {
      success: true,
      aiUsed: true,
      message: polished,
      original: trimmed,
      model: 'gemini-1.5-flash',
      outputLanguage
    };
  } catch (err) {
    const isTimeout = err.name === 'AbortError';
    console.warn('[Vaakya Rewriter] Error during AI rewrite:', isTimeout ? 'Request timed out after 8s' : err.message);
    return {
      success: false,
      aiUsed: false,
      message: trimmed,
      original: trimmed,
      error: isTimeout
        ? 'AI rewrite request timed out. Displaying original transcript.'
        : 'AI rewriting error occurred. Displaying original transcript.'
    };
  }
}

module.exports = {
  REWRITE_SYSTEM_PROMPT,
  rewriteMessage
};
