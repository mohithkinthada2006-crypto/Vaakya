package com.vaakya.data.repository

import kotlinx.coroutines.runBlocking
import org.junit.Assert.*
import org.junit.Test

/**
 * MessageRewriterRepositoryTest
 *
 * Verifies:
 * - Local validation of empty or blank transcripts before hitting the network.
 * - Graceful fallback return when the backend is unreachable or fails.
 */
class MessageRewriterRepositoryTest {

    private val repository = MessageRewriterRepository(baseUrl = "http://127.0.0.1:59999/") // Port that is definitely closed

    @Test
    fun `empty transcript returns failure without making network request`() = runBlocking {
        val result = repository.rewriteMessage(transcript = "")
        assertTrue(result.isFailure)
        assertTrue(result.exceptionOrNull() is IllegalArgumentException)

        val whitespaceResult = repository.rewriteMessage(transcript = "    ")
        assertTrue(whitespaceResult.isFailure)
    }

    @Test
    fun `unreachable backend returns graceful fallback with original transcript and aiUsed false`() = runBlocking {
        val spokenText = "నమస్కారం సార్, నాకు రేపు సెలవు కావాలి"
        val result = repository.rewriteMessage(
            transcript = spokenText,
            sourceLanguage = "te-IN",
            outputLanguage = "en"
        )

        // Must succeed with fallback rather than crashing
        assertTrue(result.isSuccess)
        val response = result.getOrNull()
        assertNotNull(response)
        assertEquals(spokenText, response!!.message)
        assertEquals(spokenText, response.original)
        assertFalse("AI must not be marked as used on network failure", response.aiUsed)
        assertNotNull("Error description must be provided", response.error)
    }
}
