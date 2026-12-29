package com.vaakya.core.model

import org.junit.Assert.*
import org.junit.Test

/**
 * LanguageModelTest
 *
 * Verifies language codes, defaults, and model mapping across Telugu, Hindi, and English.
 */
class LanguageModelTest {

    @Test
    fun `default language is Telugu`() {
        assertEquals(Language.TELUGU, Language.DEFAULT)
        assertEquals("te-IN", Language.DEFAULT.code)
    }

    @Test
    fun `language fromCode resolves correctly`() {
        assertEquals(Language.TELUGU, Language.fromCode("te-IN"))
        assertEquals(Language.TELUGU, Language.fromCode("te"))
        assertEquals(Language.HINDI, Language.fromCode("hi-IN"))
        assertEquals(Language.HINDI, Language.fromCode("hi"))
        assertEquals(Language.ENGLISH, Language.fromCode("en-IN"))
        assertEquals(Language.ENGLISH, Language.fromCode("en"))

        // Unknown defaults to Telugu
        assertEquals(Language.TELUGU, Language.fromCode("fr-FR"))
        assertEquals(Language.TELUGU, Language.fromCode(""))
    }

    @Test
    fun `app mode fromId resolves correctly`() {
        assertEquals(AppMode.DICTATION, AppMode.fromId("dictation"))
        assertEquals(AppMode.FORMAL, AppMode.fromId("formal"))
        assertEquals(AppMode.DICTATION, AppMode.fromId("invalid"))
    }

    @Test
    fun `formal output language fromCode resolves correctly`() {
        assertEquals(FormalOutputLanguage.ENGLISH, FormalOutputLanguage.fromCode("en"))
        assertEquals(FormalOutputLanguage.TELUGU, FormalOutputLanguage.fromCode("te"))
        assertEquals(FormalOutputLanguage.SAME_AS_SPOKEN, FormalOutputLanguage.fromCode("same"))
        assertEquals(FormalOutputLanguage.ENGLISH, FormalOutputLanguage.fromCode("unknown"))
    }
}
