package com.vaakya.poc

import android.Manifest
import android.content.pm.PackageManager
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.*
import androidx.core.content.ContextCompat
import com.vaakya.core.speech.RecognitionCallback
import com.vaakya.core.speech.SpeechError
import com.vaakya.core.speech.SpeechRecognitionProvider
import com.vaakya.core.speech.TranscriptManager
import com.vaakya.data.speech.SpeechProviderFactory
import kotlinx.coroutines.*

class PocActivity : ComponentActivity() {

    private lateinit var providerFactory: SpeechProviderFactory
    private var currentProvider: SpeechRecognitionProvider? = null
    private val transcriptManager = TranscriptManager()

    // State holders
    private var selectedProviderId by mutableStateOf("android_system")
    private var selectedLanguage by mutableStateOf("te-IN")
    private var isRecording by mutableStateOf(false)
    private var recordingDurationSeconds by mutableStateOf(0L)
    private var interimTranscript by mutableStateOf("")
    private var finalTranscript by mutableStateOf("")
    private var speechError by mutableStateOf<SpeechError?>(null)

    private var timerJob: Job? = null
    private val scope = CoroutineScope(Dispatchers.Main + SupervisorJob())

    private val permissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) {
            startRecordingSession()
        } else {
            speechError = SpeechError(
                code = SpeechError.ErrorCode.PERMISSION_DENIED,
                message = "Microphone permission is required to perform speech recognition.",
                providerId = selectedProviderId
            )
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        providerFactory = SpeechProviderFactory(this)
        currentProvider = providerFactory.createProvider(selectedProviderId)

        setContent {
            PocScreen(
                providers = providerFactory.getAvailableProviders(),
                selectedProviderId = selectedProviderId,
                onProviderSelected = { id ->
                    if (isRecording) stopRecordingSession()
                    selectedProviderId = id
                    currentProvider = providerFactory.createProvider(id)
                },
                selectedLanguage = selectedLanguage,
                onLanguageSelected = { lang ->
                    if (isRecording) stopRecordingSession()
                    selectedLanguage = lang
                },
                isRecording = isRecording,
                recordingDurationSeconds = recordingDurationSeconds,
                interimTranscript = interimTranscript,
                finalTranscript = finalTranscript,
                speechError = speechError,
                onStartRecording = { checkPermissionAndStart() },
                onStopRecording = { stopRecordingSession() },
                onClearTranscript = {
                    transcriptManager.reset()
                    finalTranscript = ""
                    interimTranscript = ""
                    speechError = null
                }
            )
        }
    }

    private fun checkPermissionAndStart() {
        val hasPermission = ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.RECORD_AUDIO
        ) == PackageManager.PERMISSION_GRANTED

        if (hasPermission) {
            startRecordingSession()
        } else {
            permissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
        }
    }

    private fun startRecordingSession() {
        speechError = null
        interimTranscript = ""
        isRecording = true
        recordingDurationSeconds = 0L

        // Start timer
        timerJob?.cancel()
        timerJob = scope.launch {
            while (isActive && isRecording) {
                delay(1000L)
                recordingDurationSeconds++
            }
        }

        currentProvider?.startRecognition(selectedLanguage, object : RecognitionCallback {
            override fun onReady() {}

            override fun onSpeechStart() {}

            override fun onPartialTranscript(transcript: String) {
                transcriptManager.updateInterim(transcript)
                interimTranscript = transcript
            }

            override fun onFinalTranscript(transcript: String) {
                val accepted = transcriptManager.addFinalChunk(transcript)
                if (accepted) {
                    finalTranscript = transcriptManager.getFullFinalText()
                }
                interimTranscript = ""
            }

            override fun onError(error: SpeechError) {
                speechError = error
                stopRecordingSession()
            }

            override fun onComplete() {
                isRecording = false
                timerJob?.cancel()
            }
        })
    }

    private fun stopRecordingSession() {
        isRecording = false
        timerJob?.cancel()
        currentProvider?.stopRecognition()
    }

    override fun onStop() {
        super.onStop()
        if (isRecording) {
            stopRecordingSession()
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        currentProvider?.cancelRecognition()
        timerJob?.cancel()
        scope.cancel()
    }
}
