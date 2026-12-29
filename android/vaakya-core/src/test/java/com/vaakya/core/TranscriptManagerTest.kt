package com.vaakya.core

import com.vaakya.core.speech.TranscriptManager
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * Unit tests verifying TranscriptManager's 7 speech recognition lifecycle requirements:
 * 1. One word spoken once
 * 2. One sentence spoken once
 * 3. Interim replaced, not appended
 * 4. Multiple sentences spoken continuously
 * 5. Silence restarts preserve previous sentences
 * 6. User stopping & starting resets state cleanly
 * 7. Duplicate browser/engine chunks rejected
 */
class TranscriptManagerTest {

    @Test
    fun test1_oneWordSpokenOnce() {
        val tm = TranscriptManager()
        val added = tm.addFinalChunk("నమస్కారం")
        assertTrue(added)
        assertEquals("నమస్కారం", tm.getFullFinalText())
    }

    @Test
    fun test2_oneSentenceSpokenOnce() {
        val tm = TranscriptManager()
        val added = tm.addFinalChunk("Hello how are you")
        assertTrue(added)
        assertEquals("Hello how are you", tm.getFullFinalText())
    }

    @Test
    fun test3_interimReplacedNotAppended() {
        val tm = TranscriptManager()
        tm.updateInterim("Hello")
        assertEquals("Hello", tm.getCombinedText())

        // Next partial update replaces, does not append
        tm.updateInterim("Hello how are")
        assertEquals("Hello how are", tm.getCombinedText())

        // Final result cleans interim
        tm.addFinalChunk("Hello how are you")
        assertEquals("Hello how are you", tm.getFullFinalText())
        assertEquals("Hello how are you", tm.getCombinedText())
    }

    @Test
    fun test4_multipleSentencesSpokenContinuously() {
        val tm = TranscriptManager()
        tm.addFinalChunk("First sentence.")
        tm.addFinalChunk("Second sentence.")
        assertEquals("First sentence. Second sentence.", tm.getFullFinalText())
    }

    @Test
    fun test5_silenceRestartPreservesAccumulatedHistory() {
        val tm = TranscriptManager()
        tm.addFinalChunk("First sentence.")
        assertEquals("First sentence.", tm.getFullFinalText())

        // Silence timeout occurs, engine restarts session
        tm.onSessionStart()

        // Second sentence arrives in new session
        tm.addFinalChunk("Second sentence.")
        assertEquals("First sentence. Second sentence.", tm.getFullFinalText())
    }

    @Test
    fun test6_stopAndStartMicrophoneResetsCleanly() {
        val tm = TranscriptManager()
        tm.addFinalChunk("Recording one text.")
        assertEquals("Recording one text.", tm.getFullFinalText())

        // User stops mic and starts brand-new recording
        tm.reset()
        assertEquals("", tm.getFullFinalText())

        tm.addFinalChunk("Recording two text.")
        assertEquals("Recording two text.", tm.getFullFinalText())
    }

    @Test
    fun test7_duplicateEmissionsWithinWindowRejected() {
        val tm = TranscriptManager(deduplicationWindowMs = 1200L)
        val now = 1000000L

        val first = tm.addFinalChunk("Duplicate chunk", now = now)
        assertTrue(first)

        // Same chunk arriving within 500ms is rejected
        val duplicate = tm.addFinalChunk("Duplicate chunk", now = now + 500L)
        assertFalse(duplicate)

        assertEquals("Duplicate chunk", tm.getFullFinalText())
    }
}
