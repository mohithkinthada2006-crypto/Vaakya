package com.vaakya.data.speech

import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import com.vaakya.core.speech.RecognitionCallback
import com.vaakya.core.speech.SpeechError
import com.vaakya.core.speech.SpeechRecognitionProvider

/**
 * AndroidSystemSpeechProvider
 *
 * Built-in Android SpeechRecognizer implementation.
 * - Zero API cost.
 * - Requires no developer API keys.
 * - Works on-device on modern Android devices with downloaded language packs.
 * - Acts as the reliable baseline for speech recognition.
 */
class AndroidSystemSpeechProvider(
    private val context: Context
) : SpeechRecognitionProvider {

    override val providerId: String = "android_system"
    override val displayName: String = "Android Device Speech (Google)"

    private var speechRecognizer: SpeechRecognizer? = null
    private var activeCallback: RecognitionCallback? = null
    private var currentLanguage: String = "te-IN"

    override fun isAvailable(): Boolean {
        return SpeechRecognizer.isRecognitionAvailable(context)
    }

    override fun isLanguageSupported(languageCode: String): Boolean {
        return when (languageCode.lowercase()) {
            "te", "te-in" -> true
            "hi", "hi-in" -> true
            "en", "en-in", "en-us" -> true
            else -> false
        }
    }

    override fun startRecognition(languageCode: String, callback: RecognitionCallback) {
        currentLanguage = languageCode
        activeCallback = callback

        if (!isAvailable()) {
            callback.onError(
                SpeechError(
                    code = SpeechError.ErrorCode.PROVIDER_UNAVAILABLE,
                    message = "Android SpeechRecognizer is not available on this device.",
                    providerId = providerId
                )
            )
            return
        }

        try {
            // Clean up any stale recognizer instance
            destroyRecognizer()

            speechRecognizer = SpeechRecognizer.createSpeechRecognizer(context).apply {
                setRecognitionListener(createListener())
            }

            val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, languageCode)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, languageCode)
                putExtra(RecognizerIntent.EXTRA_ONLY_RETURN_LANGUAGE_PREFERENCE, languageCode)
                putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
                putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, context.packageName)
            }

            speechRecognizer?.startListening(intent)
        } catch (e: Exception) {
            callback.onError(
                SpeechError(
                    code = SpeechError.ErrorCode.UNKNOWN,
                    message = "Failed to start recognition: ${e.message}",
                    providerId = providerId
                )
            )
        }
    }

    override fun stopRecognition() {
        try {
            speechRecognizer?.stopListening()
        } catch (e: Exception) {
            // Ignore stop errors if already stopped
        }
    }

    override fun cancelRecognition() {
        try {
            speechRecognizer?.cancel()
            destroyRecognizer()
        } catch (e: Exception) {
            // Ignore cancel errors
        }
    }

    private fun destroyRecognizer() {
        try {
            speechRecognizer?.destroy()
        } catch (e: Exception) {
            // Ignore destroy errors
        } finally {
            speechRecognizer = null
        }
    }

    private fun createListener(): RecognitionListener {
        return object : RecognitionListener {
            override fun onReadyForSpeech(params: Bundle?) {
                activeCallback?.onReady()
            }

            override fun onBeginningOfSpeech() {
                activeCallback?.onSpeechStart()
            }

            override fun onRmsChanged(rmsdB: Float) {
                activeCallback?.onRmsChanged(rmsdB)
            }

            override fun onBufferReceived(buffer: ByteArray?) {}

            override fun onEndOfSpeech() {
                // Speech ended; processing final results
            }

            override fun onError(error: Int) {
                val speechError = mapErrorCode(error)
                activeCallback?.onError(speechError)
            }

            override fun onResults(results: Bundle?) {
                val matches = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                val transcript = matches?.firstOrNull() ?: ""
                if (transcript.isNotEmpty()) {
                    activeCallback?.onFinalTranscript(transcript)
                }
                activeCallback?.onComplete()
            }

            override fun onPartialResults(partialResults: Bundle?) {
                val matches = partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                val transcript = matches?.firstOrNull() ?: ""
                if (transcript.isNotEmpty()) {
                    activeCallback?.onPartialTranscript(transcript)
                }
            }

            override fun onEvent(eventType: Int, params: Bundle?) {}
        }
    }

    private fun mapErrorCode(error: Int): SpeechError {
        val (code, msg) = when (error) {
            SpeechRecognizer.ERROR_AUDIO ->
                SpeechError.ErrorCode.NO_MICROPHONE to "Audio recording error."
            SpeechRecognizer.ERROR_CLIENT ->
                SpeechError.ErrorCode.UNKNOWN to "Client-side error."
            SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS ->
                SpeechError.ErrorCode.PERMISSION_DENIED to "Microphone permission is denied."
            SpeechRecognizer.ERROR_NETWORK, SpeechRecognizer.ERROR_NETWORK_TIMEOUT ->
                SpeechError.ErrorCode.NETWORK_UNAVAILABLE to "Network connection error."
            SpeechRecognizer.ERROR_NO_MATCH ->
                SpeechError.ErrorCode.NO_SPEECH_DETECTED to "No speech recognized."
            SpeechRecognizer.ERROR_RECOGNIZER_BUSY ->
                SpeechError.ErrorCode.PROVIDER_UNAVAILABLE to "Speech recognition service is busy."
            SpeechRecognizer.ERROR_SERVER ->
                SpeechError.ErrorCode.SERVER_ERROR to "Speech server error."
            SpeechRecognizer.ERROR_SPEECH_TIMEOUT ->
                SpeechError.ErrorCode.NO_SPEECH_DETECTED to "No speech input received before timeout."
            SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED ->
                SpeechError.ErrorCode.LANGUAGE_NOT_SUPPORTED to "Selected language is not supported on this device."
            else ->
                SpeechError.ErrorCode.UNKNOWN to "Recognition error code: $error"
        }
        return SpeechError(code = code, message = msg, providerId = providerId)
    }
}
