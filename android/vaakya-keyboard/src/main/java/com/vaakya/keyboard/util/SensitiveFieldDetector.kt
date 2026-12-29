package com.vaakya.keyboard.util

import android.os.Build
import android.text.InputType
import android.view.inputmethod.EditorInfo

/**
 * SensitiveFieldDetector
 *
 * Evaluates whether a given text input field is sensitive (passwords, PINs, OTPs,
 * credit cards, or incognito/private modes) and requires disabling voice typing.
 *
 * Fail-Safe Guarantee:
 * If EditorInfo is null, inputType is undefined (0), or metadata is obscured,
 * this detector fails safe and marks the field as SENSITIVE.
 */
object SensitiveFieldDetector {

    /**
     * Core evaluation logic based on primitive flags.
     * Allows pure JVM unit testing without requiring an active Android runtime context.
     */
    fun isSensitive(
        inputType: Int,
        imeOptions: Int = 0,
        autofillHints: Array<String>? = null
    ): Boolean {
        // Fail-safe: if inputType is TYPE_NULL (0), treat as sensitive
        if (inputType == InputType.TYPE_NULL) return true

        val variation = inputType and InputType.TYPE_MASK_VARIATION
        val inputClass = inputType and InputType.TYPE_MASK_CLASS

        // 1. Password variations in text fields
        val isPassword = variation == InputType.TYPE_TEXT_VARIATION_PASSWORD ||
                variation == InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD ||
                variation == InputType.TYPE_TEXT_VARIATION_WEB_PASSWORD

        // 2. Numeric PIN / Password fields
        val isNumericPin = (inputClass == InputType.TYPE_CLASS_NUMBER) &&
                (variation == InputType.TYPE_NUMBER_VARIATION_PASSWORD)

        // 3. Incognito / Private mode flag (IME_FLAG_NO_PERSONALIZED_LEARNING)
        val isNoPersonalizedLearning = (imeOptions and EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING) != 0

        // 4. Sensitive Autofill hints (Credit cards, CVV, OTP, Passwords)
        val hasSensitiveAutofill = autofillHints?.any { hint ->
            val h = hint.lowercase()
            h.contains("creditcard") ||
                    h.contains("cvv") ||
                    h.contains("cvc") ||
                    h.contains("securitycode") ||
                    h.contains("password") ||
                    h.contains("otp") ||
                    h.contains("pin")
        } ?: false

        return isPassword || isNumericPin || isNoPersonalizedLearning || hasSensitiveAutofill
    }

    /**
     * Inspects an Android [EditorInfo] instance.
     * Fails safe (returns true) if [info] is null.
     */
    fun isSensitive(info: EditorInfo?): Boolean {
        if (info == null) return true // Fail safe when input info is missing or unavailable

        val hints = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            info.autofillHints
        } else {
            null
        }

        return isSensitive(
            inputType = info.inputType,
            imeOptions = info.imeOptions,
            autofillHints = hints
        )
    }
}
