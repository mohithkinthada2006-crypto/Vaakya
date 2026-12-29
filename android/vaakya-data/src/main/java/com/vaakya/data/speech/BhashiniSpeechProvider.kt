package com.vaakya.data.speech

import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.util.Base64
import com.vaakya.core.speech.RecognitionCallback
import com.vaakya.core.speech.SpeechError
import com.vaakya.core.speech.SpeechRecognitionProvider
import kotlinx.coroutines.*
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.net.HttpURLConnection
import java.net.URL

/**
 * BhashiniSpeechProvider
 *
 * Implements Government of India's Bhashini (National Language Translation Mission)
 * Speech-to-Text inference powered by AI4Bharat IndicConformer models.
 *
 * Key architectural guarantees:
 * - Credentials are NEVER embedded in client binaries; authentication is brokered
 *   via the Vaakya backend proxy (/api/speech/bhashini) or user-configured endpoint.
 * - Supports Telugu (te), Hindi (hi), and English (en).
 * - Records raw PCM 16kHz audio, converts to base64, and dispatches to the ULCA pipeline.
 */
class BhashiniSpeechProvider(
    private val proxyEndpoint: String = "http://10.0.2.2:3000/api/speech/bhashini"
) : SpeechRecognitionProvider {

    override val providerId: String = "bhashini_indic"
    override val displayName: String = "Bhashini (AI4Bharat IndicConformer)"

    private val sampleRate = 16000
    private val channelConfig = AudioFormat.CHANNEL_IN_MONO
    private val audioFormat = AudioFormat.ENCODING_PCM_16BIT

    private var audioRecord: AudioRecord? = null
    private var isRecording = false
    private var recordingJob: Job? = null
    private val coroutineScope = CoroutineScope(Dispatchers.IO + SupervisorJob())

    override fun isAvailable(): Boolean = true

    override fun isLanguageSupported(languageCode: String): Boolean {
        val clean = languageCode.lowercase().split("-")[0]
        return clean in listOf("te", "hi", "en")
    }

    override fun startRecognition(languageCode: String, callback: RecognitionCallback) {
        val sourceLang = languageCode.lowercase().split("-")[0]
        if (!isLanguageSupported(sourceLang)) {
            callback.onError(
                SpeechError(
                    code = SpeechError.ErrorCode.LANGUAGE_NOT_SUPPORTED,
                    message = "Bhashini does not support language: $languageCode",
                    providerId = providerId
                )
            )
            return
        }

        val bufferSize = AudioRecord.getMinBufferSize(sampleRate, channelConfig, audioFormat)
        if (bufferSize <= 0) {
            callback.onError(
                SpeechError(
                    code = SpeechError.ErrorCode.NO_MICROPHONE,
                    message = "Unable to query microphone buffer size.",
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

            if (audioRecord?.state != AudioRecord.STATE_INITIALIZED) {
                callback.onError(
                    SpeechError(
                        code = SpeechError.ErrorCode.PERMISSION_DENIED,
                        message = "AudioRecord failed to initialize. Check microphone permission.",
                        providerId = providerId
                    )
                )
                return
            }

            audioRecord?.startRecording()
            isRecording = true
            callback.onReady()
            callback.onSpeechStart()

            // Stream audio into volatile memory buffer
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
                    performInference(pcmData, sourceLang, callback)
                }
            }
        } catch (e: Exception) {
            callback.onError(
                SpeechError(
                    code = SpeechError.ErrorCode.UNKNOWN,
                    message = "Failed to start Bhashini audio capture: ${e.message}",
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
            // Ignore stop errors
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
            // Ignore cancel errors
        } finally {
            audioRecord = null
        }
    }

    private suspend fun performInference(
        pcmData: ByteArray,
        lang: String,
        callback: RecognitionCallback
    ) = withContext(Dispatchers.IO) {
        try {
            val base64Audio = Base64.encodeToString(pcmData, Base64.NO_WRAP)

            // Construct Bhashini ULCA Compute Payload
            val payload = JSONObject().apply {
                put("pipelineTasks", JSONArray().apply {
                    put(JSONObject().apply {
                        put("taskType", "asr")
                        put("config", JSONObject().apply {
                            put("language", JSONObject().apply {
                                put("sourceLanguage", lang)
                            })
                            put("serviceId", "ai4bharat/conformer-multilingual-asr")
                        })
                    })
                })
                put("inputData", JSONObject().apply {
                    put("audio", JSONArray().apply {
                        put(JSONObject().apply {
                            put("audioContent", base64Audio)
                        })
                    })
                })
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

            val responseCode = conn.responseCode
            if (responseCode == HttpURLConnection.HTTP_OK) {
                val responseText = conn.inputStream.bufferedReader().use { it.readText() }
                val json = JSONObject(responseText)
                val pipelineResponses = json.optJSONArray("pipelineResponse")
                val asrResponse = pipelineResponses?.optJSONObject(0)
                val output = asrResponse?.optJSONArray("output")
                val sourceTranscript = output?.optJSONObject(0)?.optString("source", "") ?: ""

                if (sourceTranscript.isNotEmpty()) {
                    withContext(Dispatchers.Main) {
                        callback.onFinalTranscript(sourceTranscript)
                        callback.onComplete()
                    }
                } else {
                    withContext(Dispatchers.Main) {
                        callback.onError(
                            SpeechError(
                                code = SpeechError.ErrorCode.NO_SPEECH_DETECTED,
                                message = "No recognizable speech returned from Bhashini.",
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
                            message = "Bhashini service returned HTTP $responseCode",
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
                        message = "Bhashini connection failed: ${e.message}",
                        providerId = providerId
                    )
                )
            }
        }
    }
}
