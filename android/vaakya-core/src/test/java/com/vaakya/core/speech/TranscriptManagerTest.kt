package com.vaakya.core.speech

import org.junit.Assert.*
import org.junit.Before
import org.junit.Test

/**
 * TranscriptManagerTest
 *
 * Verifies:
 * - Interim/final transcript buffer isolation and replacement.
 * - Rejection of rapid duplicate final recognition events.
 * - Preservation of legitimate repeated words within phrases (e.g. "చాలా చాలా", "very very").
 * - Lifecycle resets between recording sessions.
 */
class TranscriptManagerTest {

    private lateinit var manager: TranscriptManager

    @Before
    fun setUp() {
        manager = TranscriptManager(deduplicationWindowMs = 1200L)
    }

    @Test
    fun `interim transcript replaces previous interim rather than appending`() {
        manager.updateInterim("నమ")
        assertEquals("నమ", manager.getCombinedText())

        manager.updateInterim("నమస్కారం")
        assertEquals("నమస్కారం", manager.getCombinedText())

        manager.updateInterim("నమస్కారం ఎలా")
        assertEquals("నమస్కారం ఎలా", manager.getCombinedText())
    }

    @Test
    fun `finalized chunks accumulate and clear interim text`() {
        manager.updateInterim("నమస్కారం")
        val accepted = manager.addFinalChunk("నమస్కారం", now = 1000L)
        assertTrue("Initial final chunk should be accepted", accepted)

        assertEquals("నమస్కారం", manager.getFullFinalText())
        assertEquals("నమస్కారం", manager.getCombinedText())

        // Next sentence
        manager.updateInterim("ఎలా ఉన్నారు")
        val nextAccepted = manager.addFinalChunk("ఎలా ఉన్నారు?", now = 3000L)
        assertTrue(nextAccepted)

        assertEquals("నమస్కారం ఎలా ఉన్నారు?", manager.getFullFinalText())
    }

    @Test
    fun `rapid duplicate final chunk is rejected within deduplication window`() {
        val firstAccepted = manager.addFinalChunk("హలో", now = 1000L)
        assertTrue(firstAccepted)

        // Rapid duplicate arriving 300ms later (e.g., buggy onResult double-trigger)
        val duplicateAccepted = manager.addFinalChunk("హలో", now = 1300L)
        assertFalse("Duplicate final chunk within 1200ms must be rejected", duplicateAccepted)

        assertEquals("హలో", manager.getFullFinalText())
    }

    @Test
    fun `same word after deduplication window is accepted`() {
        val first = manager.addFinalChunk("చాలా", now = 1000L)
        assertTrue(first)

        // Same word arriving 2500ms later (deliberate user speech after a pause)
        val second = manager.addFinalChunk("చాలా", now = 3500L)
        assertTrue("Legitimate repeated word after time window should be accepted", second)

        assertEquals("చాలా చాలా", manager.getFullFinalText())
    }

    @Test
    fun `legitimate repeated words within a single phrase are preserved`() {
        // Telugu idiom: "చాలా చాలా ధన్యవాదాలు" (Thank you very very much)
        val accepted = manager.addFinalChunk("చాలా చాలా ధన్యవాదాలు", now = 1000L)
        assertTrue(accepted)
        assertEquals("చాలా చాలా ధన్యవాదాలు", manager.getFullFinalText())

        // Hindi idiom: "धीरे धीरे चलिए" (Walk slowly slowly)
        manager.reset()
        val hindiAccepted = manager.addFinalChunk("धीरे धीरे चलिए", now = 1000L)
        assertTrue(hindiAccepted)
        assertEquals("धीरे धीरे चलिए", manager.getFullFinalText())

        // English: "very very good"
        manager.reset()
        val englishAccepted = manager.addFinalChunk("very very good", now = 1000L)
        assertTrue(englishAccepted)
        assertEquals("very very good", manager.getFullFinalText())
    }

    @Test
    fun `reset clears all buffers completely`() {
        manager.addFinalChunk("నమస్కారం", now = 1000L)
        manager.updateInterim("బాబు")

        manager.reset()

        assertEquals("", manager.getFullFinalText())
        assertEquals("", manager.getCombinedText())
    }

    @Test
    fun `empty and whitespace chunks are rejected`() {
        assertFalse(manager.addFinalChunk(""))
        assertFalse(manager.addFinalChunk("   "))
        assertEquals("", manager.getFullFinalText())
    }
}
