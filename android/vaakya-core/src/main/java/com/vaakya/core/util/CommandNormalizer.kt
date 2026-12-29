package com.vaakya.core.util

import java.text.Normalizer
import java.util.Locale

/**
 * Normalizes voice commands and checks for ambiguous conversational phrases.
 * Ported from Vaakya's content-helpers.js.
 */
object CommandNormalizer {

    private val AMBIGUOUS_SEND_PREFIXES = listOf(
        "i will send",
        "i'll send",
        "i can send",
        "let me send",
        "nenu pampistha",
        "nenu repu pampistha",
        "repu pampistha",
        "main bhej dunga",
        "main kal bhejunga",
        "bhejna padega"
    )

    private val SEND_COMMANDS = setOf(
        "send",
        "send it",
        "send message",
        "send the message",
        "bhejo",
        "bhej do",
        "bhejiye",
        "भेजो",
        "भेज दो",
        "भेजिए",
        "pampu",
        "pampandi",
        "pampinchu",
        "పంపు",
        "పంపండి",
        "పంపించు"
    )

    /**
     * Strips punctuation, trims whitespace, and normalizes casing
     * while safely preserving Indic matras, viramas, and Unicode combining marks.
     */
    fun normalize(text: String): String {
        if (text.isBlank()) return ""
        val normalized = Normalizer.normalize(text.trim(), Normalizer.Form.NFC)
        // Remove ASCII punctuation, preserve Unicode letters and Indic marks
        val clean = normalized.replace(Regex("[\\p{Punct}&&[^_]]"), " ")
            .replace(Regex("\\s+"), " ")
            .trim()
            .lowercase(Locale.ROOT)
        return clean
    }

    /**
     * Checks if spoken text is an ambiguous conversational sentence
     * (e.g. "I will send it tomorrow", "nenu repu pampistha") rather than an explicit command.
     */
    fun isAmbiguousSend(normalizedText: String): Boolean {
        if (normalizedText.isBlank()) return false
        return AMBIGUOUS_SEND_PREFIXES.any { normalizedText.startsWith(it) }
    }

    /**
     * Determines whether spoken text is an explicit send command.
     */
    fun isExplicitSendCommand(text: String): Boolean {
        val norm = normalize(text)
        if (isAmbiguousSend(norm)) return false
        return SEND_COMMANDS.contains(norm)
    }
}
