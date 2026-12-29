package com.vaakya.core.model

/**
 * Operating mode for Vaakya:
 * - DICTATION: Verbatim speech-to-text without translation or rewriting.
 * - FORMAL: Transforms natural speech into polished, polite formal communication.
 */
enum class AppMode(
    val id: String,
    val nativeLabelTelugu: String,
    val englishLabel: String
) {
    DICTATION("dictation", "డిక్టేషన్", "Dictation"),
    FORMAL("formal", "ఫార్మల్", "Formal Message");

    companion object {
        fun fromId(id: String): AppMode {
            return if (id.equals("formal", ignoreCase = true)) FORMAL else DICTATION
        }
    }
}
