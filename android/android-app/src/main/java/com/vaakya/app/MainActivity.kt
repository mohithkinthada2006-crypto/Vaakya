package com.vaakya.app

import android.Manifest
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.core.content.ContextCompat
import com.vaakya.app.ui.MainScreen
import com.vaakya.app.ui.MainViewModel
import com.vaakya.app.ui.theme.VaakyaTheme

/**
 * MainActivity
 *
 * Standalone Android Application for Vaakya.
 * Handles:
 * - Runtime microphone permission requests (RECORD_AUDIO).
 * - Android system Clipboard integration.
 * - Android system ShareSheet integration (sharing directly to WhatsApp, Instagram, Gmail, SMS).
 * - Hardware lifecycle protections (stops microphone immediately when activity stops/pauses).
 */
class MainActivity : ComponentActivity() {

    private val viewModel: MainViewModel by viewModels()

    private val permissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { isGranted ->
        if (isGranted) {
            viewModel.startRecording()
        } else {
            Toast.makeText(
                this,
                getString(R.string.mic_permission_required),
                Toast.LENGTH_LONG
            ).show()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        setContent {
            VaakyaTheme {
                val uiState by viewModel.uiState.collectAsState()

                MainScreen(
                    uiState = uiState,
                    onSelectLanguage = { viewModel.selectLanguage(it) },
                    onSelectMode = { viewModel.selectMode(it) },
                    onSelectFormalOutputLang = { viewModel.selectFormalOutputLanguage(it) },
                    onToggleRecording = { handleRecordingToggle(uiState.isRecording) },
                    onClearAll = { viewModel.clearAll() },
                    onUpdateSpokenText = { viewModel.updateSpokenTranscript(it) },
                    onUpdateFormalText = { viewModel.updateFormalMessage(it) },
                    onApplyRefinement = { viewModel.applyRefinement(it) },
                    onRetryRewrite = { viewModel.requestFormalRewrite() },
                    onCopyText = { copyToClipboard(it) },
                    onShareText = { shareToApps(it) },
                    onOpenKeyboardSettings = { openKeyboardSettings() },
                    onSwitchKeyboard = { showInputMethodPicker() },
                    onOpenPrivacyDialog = { viewModel.setPrivacyDialogVisible(true) },
                    onDismissPrivacyDialog = { viewModel.setPrivacyDialogVisible(false) },
                    onToggleSaveTranscripts = { viewModel.setSaveTranscripts(it) },
                    onToggleAllowAnalytics = { viewModel.setAllowAnalytics(it) },
                    onClearAllUserData = { viewModel.clearAllUserData() }
                )
            }
        }
    }

    private fun openKeyboardSettings() {
        val intent = Intent(android.provider.Settings.ACTION_INPUT_METHOD_SETTINGS)
        startActivity(intent)
    }

    private fun showInputMethodPicker() {
        val imm = getSystemService(Context.INPUT_METHOD_SERVICE) as android.view.inputmethod.InputMethodManager
        imm.showInputMethodPicker()
    }

    private fun handleRecordingToggle(isCurrentlyRecording: Boolean) {
        if (isCurrentlyRecording) {
            viewModel.stopRecording()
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
            viewModel.startRecording()
        } else {
            permissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
        }
    }

    private fun copyToClipboard(text: String) {
        val clipboard = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        val clip = ClipData.newPlainText("Vaakya Message", text)
        clipboard.setPrimaryClip(clip)
        Toast.makeText(this, getString(R.string.copied_toast), Toast.LENGTH_SHORT).show()
    }

    private fun shareToApps(text: String) {
        val sendIntent = Intent().apply {
            action = Intent.ACTION_SEND
            putExtra(Intent.EXTRA_TEXT, text)
            type = "text/plain"
        }
        val shareIntent = Intent.createChooser(sendIntent, "Send Vaakya message via…")
        startActivity(shareIntent)
    }

    override fun onStop() {
        super.onStop()
        // Never keep the microphone open when the user leaves the application
        if (viewModel.uiState.value.isRecording) {
            viewModel.stopRecording()
        }
    }
}
