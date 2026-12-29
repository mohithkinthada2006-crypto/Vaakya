/**
 * asr/benchmark/evaluator.js
 * Speech Recognition Evaluation Engine.
 *
 * Implements standard dynamic programming alignment for:
 * - Word Error Rate (WER): S (Substitutions) + D (Deletions) + I (Insertions) / N (Ref Words)
 * - Character Error Rate (CER): Sc + Dc + Ic / Nc
 * - Latency (processing time in milliseconds)
 *
 * Normalization:
 * - Unicode normalization (NFC)
 * - Punctuation stripping for acoustic accuracy comparison
 * - Case insensitivity for Latin script tokens
 */

class AsrEvaluator {
  /**
   * Normalizes text for metric comparison
   * @param {string} text
   * @param {boolean} [stripPunctuation=true]
   * @returns {string}
   */
  static normalize(text, stripPunctuation = true) {
    if (!text || typeof text !== 'string') return '';
    let normalized = text.normalize('NFC').trim();
    if (stripPunctuation) {
      // Remove standard punctuation while keeping Indic characters and alphanumeric words
      normalized = normalized.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"'।॥]/g, '');
    }
    // Collapse whitespace
    return normalized.replace(/\s+/g, ' ').trim().toLowerCase();
  }

  /**
   * Computes Levenshtein alignment breakdown for tokens (words or chars)
   * @param {Array<string>} refTokens
   * @param {Array<string>} hypTokens
   * @returns {{
   *   substitutions: number,
   *   deletions: number,
   *   insertions: number,
   *   hits: number,
   *   refCount: number,
   *   hypCount: number,
   *   distance: number
   * }}
   */
  static align(refTokens, hypTokens) {
    const n = refTokens.length;
    const m = hypTokens.length;

    // dp[i][j] holds { cost, s, d, i, h }
    const dp = Array.from({ length: n + 1 }, () =>
      Array.from({ length: m + 1 }, () => ({ cost: 0, s: 0, d: 0, i: 0, h: 0 }))
    );

    for (let i = 0; i <= n; i++) {
      dp[i][0] = { cost: i, s: 0, d: i, i: 0, h: 0 };
    }
    for (let j = 0; j <= m; j++) {
      dp[0][j] = { cost: j, s: 0, d: 0, i: j, h: 0 };
    }

    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= m; j++) {
        const isMatch = refTokens[i - 1] === hypTokens[j - 1];

        // Option 1: Match or Substitution
        const subCost = isMatch ? 0 : 1;
        const fromDiag = {
          cost: dp[i - 1][j - 1].cost + subCost,
          s: dp[i - 1][j - 1].s + (isMatch ? 0 : 1),
          d: dp[i - 1][j - 1].d,
          i: dp[i - 1][j - 1].i,
          h: dp[i - 1][j - 1].h + (isMatch ? 1 : 0)
        };

        // Option 2: Deletion from ref
        const fromTop = {
          cost: dp[i - 1][j].cost + 1,
          s: dp[i - 1][j].s,
          d: dp[i - 1][j].d + 1,
          i: dp[i - 1][j].i,
          h: dp[i - 1][j].h
        };

        // Option 3: Insertion into hyp
        const fromLeft = {
          cost: dp[i][j - 1].cost + 1,
          s: dp[i][j - 1].s,
          d: dp[i][j - 1].d,
          i: dp[i][j - 1].i + 1,
          h: dp[i][j - 1].h
        };

        // Pick min cost
        let best = fromDiag;
        if (fromTop.cost < best.cost) best = fromTop;
        if (fromLeft.cost < best.cost) best = fromLeft;

        dp[i][j] = best;
      }
    }

    const final = dp[n][m];
    return {
      substitutions: final.s,
      deletions: final.d,
      insertions: final.i,
      hits: final.h,
      refCount: n,
      hypCount: m,
      distance: final.cost
    };
  }

  /**
   * Evaluates Word Error Rate (WER)
   * @param {string} reference
   * @param {string} hypothesis
   * @returns {{
   *   wer: number,
   *   substitutions: number,
   *   deletions: number,
   *   insertions: number,
   *   refWords: number,
   *   hypWords: number
   * }}
   */
  static computeWer(reference, hypothesis) {
    const refNorm = this.normalize(reference);
    const hypNorm = this.normalize(hypothesis);

    const refWords = refNorm ? refNorm.split(/\s+/) : [];
    const hypWords = hypNorm ? hypNorm.split(/\s+/) : [];

    if (refWords.length === 0) {
      return {
        wer: hypWords.length > 0 ? 1.0 : 0.0,
        substitutions: 0,
        deletions: 0,
        insertions: hypWords.length,
        refWords: 0,
        hypWords: hypWords.length
      };
    }

    const res = this.align(refWords, hypWords);
    const wer = (res.substitutions + res.deletions + res.insertions) / res.refCount;

    return {
      wer: Number(wer.toFixed(4)),
      substitutions: res.substitutions,
      deletions: res.deletions,
      insertions: res.insertions,
      refWords: res.refCount,
      hypWords: res.hypCount
    };
  }

  /**
   * Evaluates Character Error Rate (CER)
   * @param {string} reference
   * @param {string} hypothesis
   * @returns {{
   *   cer: number,
   *   substitutions: number,
   *   deletions: number,
   *   insertions: number,
   *   refChars: number
   * }}
   */
  static computeCer(reference, hypothesis) {
    const refNorm = this.normalize(reference, false).replace(/\s+/g, '');
    const hypNorm = this.normalize(hypothesis, false).replace(/\s+/g, '');

    const refChars = Array.from(refNorm);
    const hypChars = Array.from(hypNorm);

    if (refChars.length === 0) {
      return {
        cer: hypChars.length > 0 ? 1.0 : 0.0,
        substitutions: 0,
        deletions: 0,
        insertions: hypChars.length,
        refChars: 0
      };
    }

    const res = this.align(refChars, hypChars);
    const cer = (res.substitutions + res.deletions + res.insertions) / res.refCount;

    return {
      cer: Number(cer.toFixed(4)),
      substitutions: res.substitutions,
      deletions: res.deletions,
      insertions: res.insertions,
      refChars: res.refCount
    };
  }
}

module.exports = { AsrEvaluator };
