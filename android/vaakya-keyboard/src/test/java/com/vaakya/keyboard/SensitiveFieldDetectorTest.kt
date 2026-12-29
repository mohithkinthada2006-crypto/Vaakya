package com.vaakya.keyboard

import android.text.InputType
import android.view.inputmethod.EditorInfo
import com.vaakya.keyboard.util.SensitiveFieldDetector
import org.junit.Assert.*
import org.junit.Test

/**
 * SensitiveFieldDetectorTest
 *
 * Verifies that voice typing is correctly disabled on sensitive input fields:
 * - Password, visible password, web password variations
 * - Numeric PIN fields
 * - IME_FLAG_NO_PERSONALIZED_LEARNING (Incognito / Private Browsing)
 * - Credit card, CVV, OTP, and PIN autofill hints
 * - Fail-safe handling for null or undefined input fields
 */
class SensitiveFieldDetectorTest {

    @Test
    fun `standard text field is not sensitive`() {
        val normalText = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_NORMAL
        assertFalse(SensitiveFieldDetector.isSensitive(inputType = normalText))
    }

    @Test
    fun `email and web search fields are not sensitive`() {
        val email = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS
        val search = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_WEB_EDIT_TEXT
        assertFalse(SensitiveFieldDetector.isSensitive(inputType = email))
        assertFalse(SensitiveFieldDetector.isSensitive(inputType = search))
    }

    @Test
    fun `standard password field is sensitive`() {
        val password = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
        assertTrue(SensitiveFieldDetector.isSensitive(inputType = password))
    }

    @Test
    fun `visible password field is sensitive`() {
        val visiblePassword = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD
        assertTrue(SensitiveFieldDetector.isSensitive(inputType = visiblePassword))
    }

    @Test
    fun `web password field is sensitive`() {
        val webPassword = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_WEB_PASSWORD
        assertTrue(SensitiveFieldDetector.isSensitive(inputType = webPassword))
    }

    @Test
    fun `numeric pin field is sensitive`() {
        val numericPin = InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_VARIATION_PASSWORD
        assertTrue(SensitiveFieldDetector.isSensitive(inputType = numericPin))
    }

    @Test
    fun `standard number field is not sensitive`() {
        val standardNumber = InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_VARIATION_NORMAL
        assertFalse(SensitiveFieldDetector.isSensitive(inputType = standardNumber))
    }

    @Test
    fun `no personalized learning flag is sensitive`() {
        val normalText = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_NORMAL
        val imeOptions = EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING
        assertTrue(SensitiveFieldDetector.isSensitive(inputType = normalText, imeOptions = imeOptions))
    }

    @Test
    fun `credit card autofill hints are sensitive`() {
        val normalText = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_NORMAL

        assertTrue(SensitiveFieldDetector.isSensitive(normalText, autofillHints = arrayOf("creditCardNumber")))
        assertTrue(SensitiveFieldDetector.isSensitive(normalText, autofillHints = arrayOf("creditCardSecurityCode")))
        assertTrue(SensitiveFieldDetector.isSensitive(normalText, autofillHints = arrayOf("cvv")))
        assertTrue(SensitiveFieldDetector.isSensitive(normalText, autofillHints = arrayOf("cvc")))
        assertTrue(SensitiveFieldDetector.isSensitive(normalText, autofillHints = arrayOf("oneTimeCode")))
        assertTrue(SensitiveFieldDetector.isSensitive(normalText, autofillHints = arrayOf("otp")))
        assertTrue(SensitiveFieldDetector.isSensitive(normalText, autofillHints = arrayOf("password")))
    }

    @Test
    fun `fail safe on null or undefined inputType`() {
        // Missing EditorInfo (null) must fail safe
        assertTrue("Null EditorInfo must fail safe and be marked sensitive", SensitiveFieldDetector.isSensitive(null))

        // TYPE_NULL (0) must fail safe
        assertTrue("TYPE_NULL inputType must fail safe and be marked sensitive", SensitiveFieldDetector.isSensitive(inputType = InputType.TYPE_NULL))
    }
}
