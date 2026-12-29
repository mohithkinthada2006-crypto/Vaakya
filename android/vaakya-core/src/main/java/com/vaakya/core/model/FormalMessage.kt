package com.vaakya.core.model

import kotlinx.serialization.Serializable

/**
 * Output language options for Formal Message Mode
 */
enum class FormalOutputLanguage(val code: String, val label: String) {
    ENGLISH("en", "Formal English (ఇంగ్లీష్)"),
    TELUGU("te", "Formal Telugu (తెలుగు)"),
    SAME_AS_SPOKEN("same", "Keep as Spoken (యథాతథంగా)");

    companion object {
        fun fromCode(code: String): FormalOutputLanguage {
            return entries.find { it.code.equals(code, ignoreCase = true) } ?: ENGLISH
        }
    }
}

/**
 * One-touch refinement action types
 */
enum class RefinementType(
    val id: String,
    val promptInstruction: String,
    val displayLabelTelugu: String,
    val displayLabelEnglish: String
) {
    SHORTER("short", "Make the message more concise, brief, and shorter.", "చిన్నగా చేయి", "Make shorter"),
    POLITER("polite", "Make the message softer, gentler, and more polite.", "ఇంకా మర్యాదగా", "More polite"),
    FORMAL("formal", "Make the message more professional, standard, and formal.", "మరింత ఫార్మల్", "More formal"),
    RETRY("retry", "Provide a fresh alternative phrasing of the message.", "మరో రూపం", "Alternative version");
}

@Serializable
data class RewriteRequest(
    val transcript: String,
    val sourceLanguage: String = "te-IN",
    val outputLanguage: String = "en",
    val mode: String = "formal",
    val instruction: String = "",
    val currentMessage: String = ""
)

@Serializable
data class RewriteResponse(
    val success: Boolean,
    val message: String,
    val original: String = "",
    val aiUsed: Boolean = false,
    val error: String? = null
)
