package com.vaakya.core.speech

/**
 * Common callback for speech recognition events across all providers.
 */
interface RecognitionCallback {
    /** Called when the speech provider is ready and listening to the microphone */
    fun onReady()

    /** Called when the microphone picks up active speech audio */
    fun onSpeechStart()

    /** Called with partial/interim transcription updates */
    fun onPartialTranscript(transcript: String)

    /** Called when a finalized phrase is recognized */
    fun onFinalTranscript(transcript: String)

    /** Called when an error occurs */
    fun onError(error: SpeechError)

    /** Called when the speech session ends (silence, stopped, or aborted) */
    fun onComplete()

    /** Optional RMS dB level callback for visualizing live voice volume */
    fun onRmsChanged(rmsdB: Float) {}
}

/**
 * Standardized error model across Android Native, Bhashini, and Cloud providers.
 */
data class SpeechError(
    val code: ErrorCode,
    val message: String,
    val providerId: String,
    val isRecoverable: Boolean = true
) {
    enum class ErrorCode {
        PERMISSION_DENIED,
        NO_MICROPHONE,
        NO_SPEECH_DETECTED,
        NETWORK_UNAVAILABLE,
        PROVIDER_UNAVAILABLE,
        LANGUAGE_NOT_SUPPORTED,
        AUTHENTICATION_FAILED,
        RATE_LIMITED,
        SERVER_ERROR,
        UNKNOWN
    }
}

/**
 * Modular Speech Recognition Provider Interface.
 * Allows seamless switching between Android Native, Bhashini, and Google Cloud.
 */
interface SpeechRecognitionProvider {
    /** Unique identifier for the provider (e.g. "android_system", "bhashini_indic", "google_cloud") */
    val providerId: String

    /** Human-readable display name */
    val displayName: String

    /** Indicates if provider is currently available on this device */
    fun isAvailable(): Boolean

    /** Checks if a specific BCP-47 language code is supported */
    fun isLanguageSupported(languageCode: String): Boolean

    /**
     * Initiates active speech recognition for the given language.
     * @param languageCode BCP-47 tag ("te-IN", "hi-IN", "en-IN")
     * @param callback Event listener for interim and final results
     */
    fun startRecognition(languageCode: String, callback: RecognitionCallback)

    /** Gracefully stops listening and processes final speech */
    fun stopRecognition()

    /** Immediately halts recording and discards pending audio */
    fun cancelRecognition()
}
