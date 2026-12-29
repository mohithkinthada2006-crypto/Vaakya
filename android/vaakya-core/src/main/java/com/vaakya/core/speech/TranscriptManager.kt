package com.vaakya.core.speech

/**
 * TranscriptManager
 * Ported from Vaakya's proven Web/Extension deduplication engine.
 *
 * Guarantees:
 * 1. Maintains separate pools for finalized chunks and live interim text.
 * 2. Replaces interim text rather than appending it.
 * 3. Deduplicates identical finalized chunks arriving within 1200ms.
 * 4. Preserves accumulated finalized sentences across silence restarts.
 * 5. Cleanly resets when the user initiates a brand-new recording session.
 */
class TranscriptManager(
    private val deduplicationWindowMs: Long = 1200L
) {
    private val finalBuffer = mutableListOf<String>()
    private var interimText: String = ""
    private var lastFinalTimestamp: Long = 0L
    private var lastProcessedIndex: Int = -1

    data class ProcessResult(
        val newFinals: List<String>,
        val interim: String,
        val fullFinal: String
    )

    /**
     * Resets the entire transcript buffer for a new recording.
     */
    @Synchronized
    fun reset() {
        finalBuffer.clear()
        interimText = ""
        lastFinalTimestamp = 0L
        lastProcessedIndex = -1
    }

    /**
     * Called when an ASR session restarts due to brief silence.
     * Retains accumulated sentences in [finalBuffer], but resets session index tracking.
     */
    @Synchronized
    fun onSessionStart() {
        lastProcessedIndex = -1
        interimText = ""
    }

    /**
     * Updates live interim text preview.
     * Interim text is always REPLACED, never appended to itself or DOM.
     */
    @Synchronized
    fun updateInterim(text: String) {
        interimText = text.trim()
    }

    /**
     * Ingests a candidate finalized chunk.
     * Filters out duplicates within [deduplicationWindowMs].
     * @return true if the chunk was accepted and added, false if rejected as duplicate.
     */
    @Synchronized
    fun addFinalChunk(chunk: String, now: Long = System.currentTimeMillis()): Boolean {
        val trimmed = chunk.trim()
        if (trimmed.isEmpty()) return false

        val lastChunk = finalBuffer.lastOrNull()
        if (trimmed == lastChunk && (now - lastFinalTimestamp) < deduplicationWindowMs) {
            // Reject duplicate emission
            return false
        }

        finalBuffer.add(trimmed)
        lastFinalTimestamp = now
        interimText = "" // Clear interim once finalized
        return true
    }

    /**
     * Returns the full finalized transcript joined with spaces.
     */
    @Synchronized
    fun getFullFinalText(): String {
        return finalBuffer.joinToString(" ")
    }

    /**
     * Returns the complete combined text (finalized + current interim).
     */
    @Synchronized
    fun getCombinedText(): String {
        val finalized = getFullFinalText()
        return when {
            finalized.isNotEmpty() && interimText.isNotEmpty() -> "$finalized $interimText"
            finalized.isNotEmpty() -> finalized
            else -> interimText
        }
    }
}
