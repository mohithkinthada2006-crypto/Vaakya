package com.vaakya.app.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.vaakya.core.model.*
import com.vaakya.core.speech.*
import com.vaakya.data.preferences.VaakyaPreferences
import com.vaakya.data.repository.MessageRewriterRepository
import com.vaakya.data.speech.SpeechProviderFactory
import kotlinx.coroutines.*
import kotlinx.coroutines.flow.*

data class MainUiState(
    val language: Language = Language.DEFAULT,
    val mode: AppMode = AppMode.DICTATION,
    val formalOutputLanguage: FormalOutputLanguage = FormalOutputLanguage.ENGLISH,
    val isRecording: Boolean = false,
    val recordingDurationSeconds: Long = 0L,
    val interimTranscript: String = "",
    val spokenTranscript: String = "",
    val formalMessage: String = "",
    val isRewriting: Boolean = false,
    val statusMessage: String? = null,
    val speechError: SpeechError? = null,
    val aiUsed: Boolean = false,
    val allowAnalytics: Boolean = false,
    val saveTranscripts: Boolean = false,
    val isPrivacyDialogVisible: Boolean = false
)

class MainViewModel(application: Application) : AndroidViewModel(application) {

    private val preferences = VaakyaPreferences(application)
    private val rewriterRepository = MessageRewriterRepository()
    private val providerFactory = SpeechProviderFactory(application)
    private val transcriptManager = TranscriptManager()

    private var activeSpeechProvider: SpeechRecognitionProvider =
        providerFactory.createProvider("android_system")

    private val _uiState = MutableStateFlow(MainUiState())
    val uiState: StateFlow<MainUiState> = _uiState.asStateFlow()

    private var timerJob: Job? = null

    init {
        // Collect saved preferences
        viewModelScope.launch {
            preferences.selectedLanguageFlow.collect { lang ->
                _uiState.update { it.copy(language = lang) }
            }
        }
        viewModelScope.launch {
            preferences.selectedModeFlow.collect { mode ->
                _uiState.update { it.copy(mode = mode) }
            }
        }
        viewModelScope.launch {
            preferences.formalOutputLanguageFlow.collect { outLang ->
                _uiState.update { it.copy(formalOutputLanguage = outLang) }
            }
        }
        viewModelScope.launch {
            preferences.speechProviderIdFlow.collect { providerId ->
                activeSpeechProvider = providerFactory.createProvider(providerId)
            }
        }
        viewModelScope.launch {
            preferences.allowAnalyticsFlow.collect { allowed ->
                _uiState.update { it.copy(allowAnalytics = allowed) }
            }
        }
        viewModelScope.launch {
            preferences.saveTranscriptsFlow.collect { save ->
                _uiState.update { it.copy(saveTranscripts = save) }
            }
        }
    }

    fun selectLanguage(language: Language) {
        if (_uiState.value.isRecording) {
            stopRecording()
        }
        viewModelScope.launch {
            preferences.setLanguage(language)
        }
    }

    fun selectMode(mode: AppMode) {
        viewModelScope.launch {
            preferences.setMode(mode)
        }
    }

    fun selectFormalOutputLanguage(outLang: FormalOutputLanguage) {
        viewModelScope.launch {
            preferences.setFormalOutputLanguage(outLang)
            if (_uiState.value.spokenTranscript.isNotBlank() && _uiState.value.mode == AppMode.FORMAL) {
                requestFormalRewrite()
            }
        }
    }

    fun startRecording() {
        if (_uiState.value.isRecording) return

        transcriptManager.reset()
        _uiState.update {
            it.copy(
                isRecording = true,
                recordingDurationSeconds = 0L,
                interimTranscript = "",
                speechError = null,
                statusMessage = null
            )
        }

        // Timer
        timerJob?.cancel()
        timerJob = viewModelScope.launch {
            while (isActive && _uiState.value.isRecording) {
                delay(1000L)
                _uiState.update { it.copy(recordingDurationSeconds = it.recordingDurationSeconds + 1) }
            }
        }

        val targetLangCode = _uiState.value.language.code
        activeSpeechProvider.startRecognition(targetLangCode, object : RecognitionCallback {
            override fun onReady() {}

            override fun onSpeechStart() {}

            override fun onPartialTranscript(transcript: String) {
                transcriptManager.updateInterim(transcript)
                _uiState.update { it.copy(interimTranscript = transcript) }
            }

            override fun onFinalTranscript(transcript: String) {
                val accepted = transcriptManager.addFinalChunk(transcript)
                if (accepted) {
                    val full = transcriptManager.getFullFinalText()
                    _uiState.update {
                        it.copy(
                            spokenTranscript = full,
                            interimTranscript = ""
                        )
                    }
                }
            }

            override fun onError(error: SpeechError) {
                _uiState.update {
                    it.copy(
                        isRecording = false,
                        speechError = error,
                        statusMessage = "Error: ${error.message}"
                    )
                }
                timerJob?.cancel()
            }

            override fun onComplete() {
                _uiState.update { it.copy(isRecording = false, interimTranscript = "") }
                timerJob?.cancel()
                if (_uiState.value.mode == AppMode.FORMAL && _uiState.value.spokenTranscript.isNotBlank()) {
                    requestFormalRewrite()
                }
            }
        })
    }

    fun stopRecording() {
        _uiState.update { it.copy(isRecording = false, interimTranscript = "") }
        timerJob?.cancel()
        activeSpeechProvider.stopRecognition()

        if (_uiState.value.mode == AppMode.FORMAL && _uiState.value.spokenTranscript.isNotBlank()) {
            requestFormalRewrite()
        }
    }

    fun cancelRecording() {
        _uiState.update { it.copy(isRecording = false, interimTranscript = "") }
        timerJob?.cancel()
        activeSpeechProvider.cancelRecognition()
    }

    fun clearAll() {
        transcriptManager.reset()
        _uiState.update {
            it.copy(
                spokenTranscript = "",
                formalMessage = "",
                interimTranscript = "",
                speechError = null,
                statusMessage = "Cleared"
            )
        }
    }

    fun updateSpokenTranscript(text: String) {
        _uiState.update { it.copy(spokenTranscript = text) }
    }

    fun updateFormalMessage(text: String) {
        _uiState.update { it.copy(formalMessage = text) }
    }

    fun requestFormalRewrite(instruction: String = "") {
        val transcript = _uiState.value.spokenTranscript.trim()
        if (transcript.isEmpty()) return

        _uiState.update { it.copy(isRewriting = true, statusMessage = "Polishing formal message…") }

        viewModelScope.launch {
            val result = rewriterRepository.rewriteMessage(
                transcript = transcript,
                sourceLanguage = _uiState.value.language.code,
                outputLanguage = _uiState.value.formalOutputLanguage.code,
                instruction = instruction,
                currentMessage = _uiState.value.formalMessage
            )

            result.onSuccess { response ->
                _uiState.update {
                    it.copy(
                        formalMessage = response.message,
                        isRewriting = false,
                        aiUsed = response.aiUsed,
                        statusMessage = if (response.aiUsed) "Polished formal message ready!" else response.error
                    )
                }
            }.onFailure { err ->
                _uiState.update {
                    it.copy(
                        formalMessage = transcript,
                        isRewriting = false,
                        statusMessage = "Could not reach AI rewriter. Kept original text."
                    )
                }
            }
        }
    }

    fun applyRefinement(refinement: RefinementType) {
        requestFormalRewrite(refinement.promptInstruction)
    }

    fun clearStatusMessage() {
        _uiState.update { it.copy(statusMessage = null) }
    }

    fun setPrivacyDialogVisible(visible: Boolean) {
        _uiState.update { it.copy(isPrivacyDialogVisible = visible) }
    }

    fun setAllowAnalytics(allowed: Boolean) {
        viewModelScope.launch {
            preferences.setAllowAnalytics(allowed)
        }
    }

    fun setSaveTranscripts(save: Boolean) {
        viewModelScope.launch {
            preferences.setSaveTranscripts(save)
        }
    }

    fun clearAllUserData() {
        viewModelScope.launch {
            clearAll()
            preferences.clearAllData()
            _uiState.update {
                it.copy(
                    statusMessage = "All preferences, data, and cache cleared permanently."
                )
            }
        }
    }

    override fun onCleared() {
        super.onCleared()
        activeSpeechProvider.cancelRecognition()
        timerJob?.cancel()
    }
}
