package com.vaakya.data.speech

import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.util.Base64
import com.vaakya.core.speech.RecognitionCallback
import com.vaakya.core.speech.SpeechError
import com.vaakya.core.speech.SpeechRecognitionProvider
import kotlinx.coroutines.*
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.net.HttpURLConnection
import java.net.URL

/**
 * GoogleCloudSpeechProvider
 *
 * Implements Google Cloud Speech-to-Text v2 using the multilingual Chirp model.
 *
 * Pricing:
 * - $0.016 per audio minute ($0.96 per hour).
 * - Requires explicit Google Cloud billing account and project enablement.
 *
 * Security:
 * - Credentials are kept strictly on the backend proxy server.
 * - Raw audio is sent to the proxy, which performs authorized Google Cloud RPC calls.
 */
class GoogleCloudSpeechProvider(
    private val proxyEndpoint: String = "http://10.0.2.2:3000/api/speech/google"
) : SpeechRecognitionProvider {

    override val providerId: String = "google_cloud"
    override val displayName: String = "Google Cloud Speech-to-Text v2 (Chirp)"

    private val sampleRate = 16000
    private val channelConfig = AudioFormat.CHANNEL_IN_MONO
    private val audioFormat = AudioFormat.ENCODING_PCM_16BIT

    private var audioRecord: AudioRecord? = null
    private var isRecording = false
    private var recordingJob: Job? = null
    private val coroutineScope = CoroutineScope(Dispatchers.IO + SupervisorJob())

    override fun isAvailable(): Boolean = true

    override fun isLanguageSupported(languageCode: String): Boolean {
        return languageCode in listOf("te-IN", "hi-IN", "en-IN", "en-US")
    }

    override fun startRecognition(languageCode: String, callback: RecognitionCallback) {
        val bufferSize = AudioRecord.getMinBufferSize(sampleRate, channelConfig, audioFormat)
        if (bufferSize <= 0) {
            callback.onError(
                SpeechError(
                    code = SpeechError.ErrorCode.NO_MICROPHONE,
                    message = "Audio buffer initialization failed.",
                    providerId = providerId
                )
            )
            return
        }

        try {
            audioRecord = AudioRecord(
                MediaRecorder.AudioSource.MIC,
                sampleRate,
                channelConfig,
                audioFormat,
                bufferSize * 2
            )

            audioRecord?.startRecording()
            isRecording = true
            callback.onReady()
            callback.onSpeechStart()

            recordingJob = coroutineScope.launch {
                val audioStream = ByteArrayOutputStream()
                val buffer = ByteArray(bufferSize)

                while (isRecording && isActive) {
                    val read = audioRecord?.read(buffer, 0, buffer.size) ?: 0
                    if (read > 0) {
                        audioStream.write(buffer, 0, read)
                    }
                }

                val pcmData = audioStream.toByteArray()
                if (pcmData.isNotEmpty()) {
                    callGoogleCloudProxy(pcmData, languageCode, callback)
                }
            }
        } catch (e: Exception) {
            callback.onError(
                SpeechError(
                    code = SpeechError.ErrorCode.UNKNOWN,
                    message = "Google Cloud audio capture failed: ${e.message}",
                    providerId = providerId
                )
            )
        }
    }

    override fun stopRecognition() {
        isRecording = false
        try {
            audioRecord?.stop()
            audioRecord?.release()
        } catch (e: Exception) {
            // Ignore
        } finally {
            audioRecord = null
        }
    }

    override fun cancelRecognition() {
        isRecording = false
        recordingJob?.cancel()
        try {
            audioRecord?.stop()
            audioRecord?.release()
        } catch (e: Exception) {
            // Ignore
        } finally {
            audioRecord = null
        }
    }

    private suspend fun callGoogleCloudProxy(
        pcmData: ByteArray,
        lang: String,
        callback: RecognitionCallback
    ) = withContext(Dispatchers.IO) {
        try {
            val base64Audio = Base64.encodeToString(pcmData, Base64.NO_WRAP)
            val payload = JSONObject().apply {
                put("audioContent", base64Audio)
                put("languageCode", lang)
                put("model", "chirp")
            }

            val url = URL(proxyEndpoint)
            val conn = (url.openConnection() as HttpURLConnection).apply {
                requestMethod = "POST"
                setRequestProperty("Content-Type", "application/json")
                connectTimeout = 8000
                readTimeout = 12000
                doOutput = true
            }

            conn.outputStream.use { os ->
                os.write(payload.toString().toByteArray(Charsets.UTF_8))
            }

            if (conn.responseCode == HttpURLConnection.HTTP_OK) {
                val responseText = conn.inputStream.bufferedReader().use { it.readText() }
                val json = JSONObject(responseText)
                val transcript = json.optString("transcript", "")
                withContext(Dispatchers.Main) {
                    if (transcript.isNotEmpty()) {
                        callback.onFinalTranscript(transcript)
                        callback.onComplete()
                    } else {
                        callback.onError(
                            SpeechError(
                                code = SpeechError.ErrorCode.NO_SPEECH_DETECTED,
                                message = "No speech detected by Google Cloud Chirp.",
                                providerId = providerId
                            )
                        )
                    }
                }
            } else {
                withContext(Dispatchers.Main) {
                    callback.onError(
                        SpeechError(
                            code = SpeechError.ErrorCode.SERVER_ERROR,
                            message = "Google Cloud proxy error: HTTP ${conn.responseCode}",
                            providerId = providerId
                        )
                    )
                }
            }
        } catch (e: Exception) {
            withContext(Dispatchers.Main) {
                callback.onError(
                    SpeechError(
                        code = SpeechError.ErrorCode.NETWORK_UNAVAILABLE,
                        message = "Google Cloud network error: ${e.message}",
                        providerId = providerId
                    )
                )
            }
        }
    }
}
