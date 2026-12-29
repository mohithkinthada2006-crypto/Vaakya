package com.vaakya.data.speech

import org.junit.Assert.*
import org.junit.Test

/**
 * SpeechProviderConfigTest
 *
 * Verifies language configuration and descriptors across supported speech engines.
 */
class SpeechProviderConfigTest {

    @Test
    fun `bhashini speech provider language support`() {
        val bhashini = BhashiniSpeechProvider()
        assertTrue(bhashini.isLanguageSupported("te-IN"))
        assertTrue(bhashini.isLanguageSupported("te"))
        assertTrue(bhashini.isLanguageSupported("hi-IN"))
        assertTrue(bhashini.isLanguageSupported("hi"))
        assertTrue(bhashini.isLanguageSupported("en-IN"))
        assertTrue(bhashini.isLanguageSupported("en"))

        assertFalse(bhashini.isLanguageSupported("fr-FR"))
        assertFalse(bhashini.isLanguageSupported("de-DE"))
    }

    @Test
    fun `google cloud speech provider language support`() {
        val google = GoogleCloudSpeechProvider()
        assertTrue(google.isLanguageSupported("te-IN"))
        assertTrue(google.isLanguageSupported("hi-IN"))
        assertTrue(google.isLanguageSupported("en-IN"))
        assertFalse(google.isLanguageSupported("es-ES"))
    }
}
