package com.vaakya.core.model

/**
 * Supported Indian and English language options in Vaakya.
 * Default is TELUGU (te-IN).
 */
enum class Language(
    val code: String,
    val nativeLabel: String,
    val englishLabel: String
) {
    TELUGU("te-IN", "తెలుగు", "Telugu (te-IN)"),
    HINDI("hi-IN", "हिन्दी", "Hindi (hi-IN)"),
    ENGLISH("en-IN", "English", "English (en-IN)");

    companion object {
        val DEFAULT = TELUGU

        fun fromCode(code: String): Language {
            val clean = code.trim().lowercase()
            return when {
                clean.startsWith("te") -> TELUGU
                clean.startsWith("hi") -> HINDI
                clean.startsWith("en") -> ENGLISH
                else -> DEFAULT
            }
        }
    }
}
