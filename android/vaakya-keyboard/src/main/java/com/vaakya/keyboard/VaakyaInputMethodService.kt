package com.vaakya.keyboard

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.inputmethodservice.InputMethodService
import android.os.Build
import android.text.InputType
import android.view.KeyEvent
import android.view.View
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import androidx.compose.runtime.*
import androidx.compose.ui.platform.ComposeView
import androidx.core.content.ContextCompat
import androidx.lifecycle.*
import com.vaakya.core.model.*
import com.vaakya.core.speech.*
import com.vaakya.data.preferences.VaakyaPreferences
import com.vaakya.data.repository.MessageRewriterRepository
import com.vaakya.data.speech.SpeechProviderFactory
import com.vaakya.keyboard.ui.KeyboardView
import com.vaakya.keyboard.util.SensitiveFieldDetector
import kotlinx.coroutines.*
import kotlinx.coroutines.flow.first

/**
 * VaakyaInputMethodService
 *
 * System-wide Custom Android Keyboard (IME) enabling voice typing in Telugu, Hindi, and English
 * directly inside WhatsApp, Instagram, Gmail, SMS, and any Android text field.
 *
 * Safety & Architecture:
 * - Direct text insertion via InputConnection.commitText().
 * - Zero background audio recording: Mic starts only on user tap, stops immediately when keyboard closes.
 * - Password field protection: Disables voice typing on sensitive inputs.
 * - Never clicks Send automatically.
 */
class VaakyaInputMethodService : InputMethodService(), LifecycleOwner, ViewModelStoreOwner {

    private val lifecycleRegistry = LifecycleRegistry(this)
    private val store = ViewModelStore()

    override val lifecycle: Lifecycle get() = lifecycleRegistry
    override val viewModelStore: ViewModelStore get() = store

    private lateinit var preferences: VaakyaPreferences
    private lateinit var providerFactory: SpeechProviderFactory
    private val rewriterRepository = MessageRewriterRepository()
    private val transcriptManager = TranscriptManager()
    private var activeSpeechProvider: SpeechRecognitionProvider? = null

    // Keyboard Live UI States
    private var currentLanguage by mutableStateOf(Language.DEFAULT)
    private var currentMode by mutableStateOf(AppMode.DICTATION)
    private var formalOutputLanguage by mutableStateOf(FormalOutputLanguage.ENGLISH)
    private var isRecording by mutableStateOf(false)
    private var recordingSeconds by mutableStateOf(0L)
    private var interimText by mutableStateOf("")
    private var finalText by mutableStateOf("")
    private var isRewriting by mutableStateOf(false)
    private var isPasswordField by mutableStateOf(false)

    private val serviceScope = CoroutineScope(Dispatchers.Main + SupervisorJob())
    private var timerJob: Job? = null

    override fun onCreate() {
        super.onCreate()
        lifecycleRegistry.handleLifecycleEvent(Lifecycle.Event.ON_CREATE)

        preferences = VaakyaPreferences(this)
        providerFactory = SpeechProviderFactory(this)
        activeSpeechProvider = providerFactory.createProvider("android_system")

        // Observe shared state continuously across app & keyboard
        serviceScope.launch {
            preferences.selectedLanguageFlow.collect { lang ->
                currentLanguage = lang
            }
        }
        serviceScope.launch {
            preferences.selectedModeFlow.collect { mode ->
                currentMode = mode
            }
        }
        serviceScope.launch {
            preferences.formalOutputLanguageFlow.collect { outLang ->
                formalOutputLanguage = outLang
            }
        }
        serviceScope.launch {
            preferences.speechProviderIdFlow.collect { providerId ->
                activeSpeechProvider = providerFactory.createProvider(providerId)
            }
        }
    }

    override fun onCreateInputView(): View {
        return ComposeView(this).apply {
            setContent {
                KeyboardView(
                    currentLanguage = currentLanguage,
                    currentMode = currentMode,
                    isRecording = isRecording,
                    recordingSeconds = recordingSeconds,
                    interimText = interimText,
                    finalText = finalText,
                    isRewriting = isRewriting,
                    isPasswordField = isPasswordField,
                    onToggleRecording = { handleRecordingToggle() },
                    onSelectLanguage = { lang ->
                        if (isRecording) stopRecording()
                        currentLanguage = lang
                        serviceScope.launch { preferences.setLanguage(lang) }
                    },
                    onSelectMode = { mode ->
                        currentMode = mode
                        serviceScope.launch { preferences.setMode(mode) }
                    },
                    onInsertText = { text -> insertTextIntoApp(text) },
                    onDeleteBack = { deleteBackward() },
                    onInsertSpace = { insertSpace() },
                    onPerformEnter = { performEnter() },
                    onClearPreview = {
                        transcriptManager.reset()
                        finalText = ""
                        interimText = ""
                    },
                    onApplyRefinement = { ref -> applyRefinement(ref) },
                    onSwitchIme = { switchIme() },
                    onCloseKeyboard = { requestHideSelf(0) }
                )
            }
        }
    }

    override fun onStartInputView(info: EditorInfo?, restarting: Boolean) {
        super.onStartInputView(info, restarting)
        lifecycleRegistry.handleLifecycleEvent(Lifecycle.Event.ON_START)
        lifecycleRegistry.handleLifecycleEvent(Lifecycle.Event.ON_RESUME)

        // Safety check: Detect password or PIN fields
        isPasswordField = isSensitiveField(info)

        // Reset transient keyboard state; NEVER record on keyboard appearance
        isRecording = false
        timerJob?.cancel()
        interimText = ""
    }

    override fun onFinishInputView(finishingInput: Boolean) {
        super.onFinishInputView(finishingInput)
        lifecycleRegistry.handleLifecycleEvent(Lifecycle.Event.ON_PAUSE)

        // Guarantee zero background capture: halt mic immediately when keyboard collapses
        if (isRecording) {
            stopRecording()
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        lifecycleRegistry.handleLifecycleEvent(Lifecycle.Event.ON_DESTROY)
        stopRecording()
        serviceScope.cancel()
        store.clear()
    }

    // --- InputConnection Text Committing Logic ---

    private fun insertTextIntoApp(text: String) {
        val ic = currentInputConnection ?: return
        val trimmed = text.trim()
        if (trimmed.isEmpty()) return

        // Smart spacing: insert leading space if previous character is not whitespace
        val before = ic.getTextBeforeCursor(1, 0)
        val prefix = if (!before.isNullOrEmpty() && !Character.isWhitespace(before[0])) " " else ""

        // Commit text at current cursor position (preserves existing text & Indic Unicode)
        ic.commitText("$prefix$trimmed ", 1)

        // Clean preview buffer so user is ready for next input
        transcriptManager.reset()
        finalText = ""
        interimText = ""
    }

    private fun deleteBackward() {
        val ic = currentInputConnection ?: return
        // Check if there is an active selection
        val selectedText = ic.getSelectedText(0)
        if (!selectedText.isNullOrEmpty()) {
            ic.commitText("", 1)
        } else {
            ic.deleteSurroundingText(1, 0)
        }
    }

    private fun insertSpace() {
        currentInputConnection?.commitText(" ", 1)
    }

    private fun performEnter() {
        val ic = currentInputConnection ?: return
        val info = currentInputEditorInfo

        if (info != null && (info.imeOptions and EditorInfo.IME_FLAG_NO_ENTER_ACTION) == 0) {
            val action = info.imeOptions and EditorInfo.IME_MASK_ACTION
            if (action != EditorInfo.IME_ACTION_NONE && action != EditorInfo.IME_ACTION_UNSPECIFIED) {
                ic.performEditorAction(action)
                return
            }
        }

        // Default to newline
        ic.sendKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_ENTER))
        ic.sendKeyEvent(KeyEvent(KeyEvent.ACTION_UP, KeyEvent.KEYCODE_ENTER))
    }

    private fun switchIme() {
        val imm = getSystemService(Context.INPUT_METHOD_SERVICE) as? InputMethodManager
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            switchToNextInputMethod(false)
        } else {
            imm?.showInputMethodPicker()
        }
    }

    private fun isSensitiveField(info: EditorInfo?): Boolean {
        return SensitiveFieldDetector.isSensitive(info)
    }

    // --- Safe Microphone Workflow ---

    private fun handleRecordingToggle() {
        if (isRecording) {
            stopRecording()
        } else {
            checkPermissionAndStart()
        }
    }

    private fun checkPermissionAndStart() {
        val hasPermission = ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.RECORD_AUDIO
        ) == PackageManager.PERMISSION_GRANTED

        if (hasPermission) {
            startRecording()
        } else {
            // Launch transparent activity to request permission without crashing Service
            val intent = Intent(this, KeyboardPermissionActivity::class.java).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
            }
            startActivity(intent)
        }
    }

    private fun startRecording() {
        transcriptManager.reset()
        isRecording = true
        recordingSeconds = 0L
        interimText = ""

        timerJob?.cancel()
        timerJob = serviceScope.launch {
            while (isActive && isRecording) {
                delay(1000L)
                recordingSeconds++
            }
        }

        activeSpeechProvider?.startRecognition(currentLanguage.code, object : RecognitionCallback {
            override fun onReady() {}

            override fun onSpeechStart() {}

            override fun onPartialTranscript(transcript: String) {
                transcriptManager.updateInterim(transcript)
                interimText = transcript
            }

            override fun onFinalTranscript(transcript: String) {
                val accepted = transcriptManager.addFinalChunk(transcript)
                if (accepted) {
                    finalText = transcriptManager.getFullFinalText()
                }
                interimText = ""
            }

            override fun onError(error: SpeechError) {
                isRecording = false
                timerJob?.cancel()
            }

            override fun onComplete() {
                isRecording = false
                timerJob?.cancel()
                if (currentMode == AppMode.FORMAL && finalText.isNotBlank()) {
                    requestFormalRewrite()
                }
            }
        })
    }

    private fun stopRecording() {
        isRecording = false
        timerJob?.cancel()
        activeSpeechProvider?.stopRecognition()

        if (currentMode == AppMode.FORMAL && finalText.isNotBlank()) {
            requestFormalRewrite()
        }
    }

    private fun requestFormalRewrite(instruction: String = "") {
        val transcript = finalText.trim()
        if (transcript.isEmpty()) return

        isRewriting = true
        serviceScope.launch {
            val result = rewriterRepository.rewriteMessage(
                transcript = transcript,
                sourceLanguage = currentLanguage.code,
                outputLanguage = formalOutputLanguage.code,
                instruction = instruction,
                currentMessage = finalText
            )

            result.onSuccess { response ->
                finalText = response.message
                isRewriting = false
            }.onFailure {
                isRewriting = false
            }
        }
    }

    private fun applyRefinement(ref: RefinementType) {
        requestFormalRewrite(ref.promptInstruction)
    }
}
