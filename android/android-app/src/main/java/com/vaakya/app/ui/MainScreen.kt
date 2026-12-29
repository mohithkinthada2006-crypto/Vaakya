package com.vaakya.app.ui

import androidx.compose.animation.*
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.vaakya.app.ui.theme.*
import com.vaakya.core.model.*

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MainScreen(
    uiState: MainUiState,
    onSelectLanguage: (Language) -> Unit,
    onSelectMode: (AppMode) -> Unit,
    onSelectFormalOutputLang: (FormalOutputLanguage) -> Unit,
    onToggleRecording: () -> Unit,
    onClearAll: () -> Unit,
    onUpdateSpokenText: (String) -> Unit,
    onUpdateFormalText: (String) -> Unit,
    onApplyRefinement: (RefinementType) -> Unit,
    onRetryRewrite: () -> Unit,
    onCopyText: (String) -> Unit,
    onShareText: (String) -> Unit,
    onOpenKeyboardSettings: () -> Unit = {},
    onSwitchKeyboard: () -> Unit = {},
    onOpenPrivacyDialog: () -> Unit = {},
    onDismissPrivacyDialog: () -> Unit = {},
    onToggleSaveTranscripts: (Boolean) -> Unit = {},
    onToggleAllowAnalytics: (Boolean) -> Unit = {},
    onClearAllUserData: () -> Unit = {}
) {
    val scrollState = rememberScrollState()

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Text("🎙️", fontSize = 24.sp)
                        Column {
                            Text(
                                "వాక్య (Vaakya)",
                                fontWeight = FontWeight.ExtraBold,
                                fontSize = 20.sp,
                                color = VaakyaGreenDeep
                            )
                            Text(
                                "Voice Typing & Formal Messages",
                                fontSize = 12.sp,
                                color = VaakyaGreenDark
                            )
                        }
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = VaakyaGreenLight
                ),
                actions = {
                    IconButton(onClick = onOpenPrivacyDialog) {
                        Icon(
                            imageVector = Icons.Default.Shield,
                            contentDescription = "Privacy & Security",
                            tint = VaakyaGreenDeep
                        )
                    }
                }
            )
        },
        bottomBar = {
            // Bottom Action Bar: Clear, Copy, Share
            Surface(
                color = Color.White,
                shadowElevation = 8.dp,
                border = androidx.compose.foundation.BorderStroke(1.dp, VaakyaGrayBorder)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(12.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    OutlinedButton(
                        onClick = onClearAll,
                        modifier = Modifier.weight(1f),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = Color.Red),
                        border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFFFCA5A5))
                    ) {
                        Icon(Icons.Default.Delete, contentDescription = "Clear", modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("క్లియర్")
                    }

                    OutlinedButton(
                        onClick = {
                            val textToCopy = if (uiState.mode == AppMode.FORMAL && uiState.formalMessage.isNotBlank()) {
                                uiState.formalMessage
                            } else {
                                uiState.spokenTranscript
                            }
                            if (textToCopy.isNotBlank()) onCopyText(textToCopy)
                        },
                        modifier = Modifier.weight(1f),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = VaakyaGreenDeep),
                        border = androidx.compose.foundation.BorderStroke(1.dp, VaakyaGreenBorder)
                    ) {
                        Icon(Icons.Default.ContentCopy, contentDescription = "Copy", modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("కాపీ")
                    }

                    Button(
                        onClick = {
                            val textToShare = if (uiState.mode == AppMode.FORMAL && uiState.formalMessage.isNotBlank()) {
                                uiState.formalMessage
                            } else {
                                uiState.spokenTranscript
                            }
                            if (textToShare.isNotBlank()) onShareText(textToShare)
                        },
                        modifier = Modifier.weight(1.3f),
                        colors = ButtonDefaults.buttonColors(containerColor = VaakyaGreen)
                    ) {
                        Icon(Icons.Default.Share, contentDescription = "Share", modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("షేర్ (Share)", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    ) { paddingValues ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues)
                .background(Color.White)
                .verticalScroll(scrollState)
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            // 1. Mode Selector Segmented Bar
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(VaakyaGreenLight, RoundedCornerShape(24.dp))
                    .padding(4.dp)
            ) {
                AppMode.entries.forEach { mode ->
                    val isSelected = (uiState.mode == mode)
                    Button(
                        onClick = { onSelectMode(mode) },
                        modifier = Modifier.weight(1f),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = if (isSelected) VaakyaGreen else Color.Transparent,
                            contentColor = if (isSelected) Color.White else VaakyaGreenDeep
                        ),
                        elevation = if (isSelected) ButtonDefaults.buttonElevation(defaultElevation = 2.dp) else ButtonDefaults.buttonElevation(defaultElevation = 0.dp),
                        shape = RoundedCornerShape(20.dp)
                    ) {
                        Text(
                            "${mode.nativeLabelTelugu} (${mode.englishLabel})",
                            fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium,
                            fontSize = 13.sp
                        )
                    }
                }
            }

            // 2. Language Selector Row
            Card(
                colors = CardDefaults.cardColors(containerColor = VaakyaGrayBg),
                border = androidx.compose.foundation.BorderStroke(1.dp, VaakyaGrayBorder),
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        "మాట్లాడే భాష (Spoken Language):",
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                        color = VaakyaTextMuted
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Language.entries.forEach { lang ->
                            val isSelected = (uiState.language == lang)
                            FilterChip(
                                selected = isSelected,
                                onClick = { onSelectLanguage(lang) },
                                label = {
                                    Text(
                                        "${lang.nativeLabel} (${lang.code})",
                                        fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal,
                                        fontSize = 12.sp
                                    )
                                },
                                colors = FilterChipDefaults.filterChipColors(
                                    selectedContainerColor = VaakyaGreen,
                                    selectedLabelColor = Color.White
                                )
                            )
                        }
                    }

                    // Formal Output Language dropdown if Formal Mode is selected
                    if (uiState.mode == AppMode.FORMAL) {
                        Divider(color = VaakyaGrayBorder)
                        Text(
                            "ఫార్మల్ అవుట్‌పుట్ భాష (Formal Output Language):",
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                            color = VaakyaGreenDeep
                        )
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            FormalOutputLanguage.entries.forEach { outLang ->
                                val isSelected = (uiState.formalOutputLanguage == outLang)
                                FilterChip(
                                    selected = isSelected,
                                    onClick = { onSelectFormalOutputLang(outLang) },
                                    label = { Text(outLang.label, fontSize = 11.sp) },
                                    colors = FilterChipDefaults.filterChipColors(
                                        selectedContainerColor = VaakyaGreenDark,
                                        selectedLabelColor = Color.White
                                    )
                                )
                            }
                        }
                    }
                }
            }

            // 3. Large Microphone & Recording Status Card
            Card(
                colors = CardDefaults.cardColors(containerColor = Color.White),
                border = androidx.compose.foundation.BorderStroke(
                    2.dp,
                    if (uiState.isRecording) VaakyaRed else VaakyaGreenBorder
                ),
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    horizontalAlignment = Alignment.CenterVertically,
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    // Recording Status Badge
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(12.dp)
                                .clip(CircleShape)
                                .background(if (uiState.isRecording) VaakyaRed else Color.Gray)
                        )
                        Text(
                            if (uiState.isRecording) "వింటున్నాను… RECORDING (${uiState.recordingDurationSeconds}s)" else "మైక్ సిద్ధంగా ఉంది (MIC OFF)",
                            fontWeight = FontWeight.Bold,
                            color = if (uiState.isRecording) VaakyaRed else Color.Gray,
                            fontSize = 13.sp
                        )
                    }

                    // Big Mic FAB Button
                    Button(
                        onClick = onToggleRecording,
                        colors = ButtonDefaults.buttonColors(
                            containerColor = if (uiState.isRecording) VaakyaRed else VaakyaGreen
                        ),
                        shape = CircleShape,
                        modifier = Modifier.size(76.dp),
                        elevation = ButtonDefaults.buttonElevation(defaultElevation = 6.dp)
                    ) {
                        Icon(
                            imageVector = if (uiState.isRecording) Icons.Default.Stop else Icons.Default.Mic,
                            contentDescription = if (uiState.isRecording) "Stop Recording" else "Start Recording",
                            tint = Color.White,
                            modifier = Modifier.size(36.dp)
                        )
                    }

                    Text(
                        if (uiState.isRecording) "నొక్కండి ఆపడానికి (Tap to STOP)" else "మాట్లాడటానికి నొక్కండి (Tap to SPEAK)",
                        fontWeight = FontWeight.Bold,
                        color = if (uiState.isRecording) VaakyaRed else VaakyaGreenDeep,
                        fontSize = 14.sp
                    )

                    // Interim streaming preview
                    if (uiState.isRecording && uiState.interimTranscript.isNotEmpty()) {
                        Surface(
                            color = VaakyaGreenLight,
                            shape = RoundedCornerShape(8.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                "Live: \"${uiState.interimTranscript}\"",
                                color = VaakyaGreenDeep,
                                fontSize = 14.sp,
                                modifier = Modifier.padding(8.dp)
                            )
                        }
                    }

                    // Error indicator if any
                    uiState.speechError?.let { err ->
                        Surface(
                            color = VaakyaRedLight,
                            shape = RoundedCornerShape(8.dp),
                            border = androidx.compose.foundation.BorderStroke(1.dp, VaakyaRedBorder),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                "⚠️ ${err.message}",
                                color = VaakyaRed,
                                fontSize = 12.sp,
                                modifier = Modifier.padding(8.dp)
                            )
                        }
                    }
                }
            }

            // 4. Spoken Speech Card (Editable Text Field)
            Card(
                colors = CardDefaults.cardColors(containerColor = VaakyaGrayBg),
                border = androidx.compose.foundation.BorderStroke(1.dp, VaakyaGrayBorder),
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            "మాటలు (SPOKEN SPEECH)",
                            fontSize = 12.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = VaakyaGreenDark
                        )
                        if (uiState.spokenTranscript.isNotBlank()) {
                            IconButton(
                                onClick = { onCopyText(uiState.spokenTranscript) },
                                modifier = Modifier.size(24.dp)
                            ) {
                                Icon(Icons.Default.ContentCopy, contentDescription = "Copy", tint = VaakyaGreenDark, modifier = Modifier.size(16.dp))
                            }
                        }
                    }

                    OutlinedTextField(
                        value = uiState.spokenTranscript,
                        onValueChange = onUpdateSpokenText,
                        placeholder = { Text("Recognized text will appear here. You can also edit directly…") },
                        modifier = Modifier.fillMaxWidth(),
                        minLines = 3,
                        maxLines = 6,
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedContainerColor = Color.White,
                            unfocusedContainerColor = Color.White,
                            focusedBorderColor = VaakyaGreen,
                            unfocusedBorderColor = Color(0xFFD1D5DB)
                        )
                    )
                }
            }

            // 5. Formal Polished Message Card (Only visible in Formal Mode)
            if (uiState.mode == AppMode.FORMAL) {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color(0xFFF0FDF4)),
                    border = androidx.compose.foundation.BorderStroke(1.5.dp, VaakyaGreenBorder),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                Text(
                                    "ఫార్మల్ సందేశం (FORMAL MESSAGE)",
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.ExtraBold,
                                    color = VaakyaGreenDeep
                                )
                                if (uiState.isRewriting) {
                                    CircularProgressIndicator(
                                        modifier = Modifier.size(14.dp),
                                        strokeWidth = 2.dp,
                                        color = VaakyaGreen
                                    )
                                }
                            }

                            IconButton(
                                onClick = onRetryRewrite,
                                modifier = Modifier.size(24.dp)
                            ) {
                                Icon(Icons.Default.Refresh, contentDescription = "Retry", tint = VaakyaGreenDeep, modifier = Modifier.size(18.dp))
                            }
                        }

                        // Refinement Chips
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            RefinementType.entries.forEach { ref ->
                                AssistChip(
                                    onClick = { onApplyRefinement(ref) },
                                    label = { Text(ref.displayLabelTelugu, fontSize = 11.sp, fontWeight = FontWeight.Bold) },
                                    colors = AssistChipDefaults.assistChipColors(
                                        containerColor = VaakyaGreenLight,
                                        labelColor = VaakyaGreenDeep
                                    ),
                                    border = androidx.compose.foundation.BorderStroke(1.dp, VaakyaGreenBorder)
                                )
                            }
                        }

                        OutlinedTextField(
                            value = uiState.formalMessage,
                            onValueChange = onUpdateFormalText,
                            placeholder = { Text("Generated polite, formal message will appear here…") },
                            modifier = Modifier.fillMaxWidth(),
                            minLines = 4,
                            maxLines = 8,
                            colors = OutlinedTextFieldDefaults.colors(
                                focusedContainerColor = Color.White,
                                unfocusedContainerColor = Color.White,
                                focusedBorderColor = VaakyaGreenDark,
                                unfocusedBorderColor = VaakyaGreenBorder
                            )
                        )

                        // Status note
                        uiState.statusMessage?.let { msg ->
                            Text(
                                "ℹ️ $msg",
                                fontSize = 11.sp,
                                color = if (uiState.aiUsed) VaakyaGreenDark else Color(0xFFB45309),
                                fontWeight = FontWeight.Medium
                            )
                        }
                    }
                }
            }

            // 5. Vaakya Keyboard Setup Section
            Card(
                colors = CardDefaults.cardColors(containerColor = VaakyaGreenLight),
                border = androidx.compose.foundation.BorderStroke(1.dp, VaakyaGreenBorder),
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier.padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Text("⌨️", fontSize = 20.sp)
                        Column {
                            Text(
                                "వాక్య కీబోర్డ్ (Vaakya Keyboard)",
                                fontWeight = FontWeight.Bold,
                                fontSize = 14.sp,
                                color = VaakyaGreenDeep
                            )
                            Text(
                                "WhatsApp, Instagram, Gmail మరియు SMS లలో నేరుగా మాట్లాడి టైప్ చేయండి.",
                                fontSize = 11.sp,
                                color = VaakyaGreenDark
                            )
                        }
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        OutlinedButton(
                            onClick = onOpenKeyboardSettings,
                            modifier = Modifier.weight(1f),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = VaakyaGreenDeep),
                            border = androidx.compose.foundation.BorderStroke(1.dp, VaakyaGreenDark)
                        ) {
                            Text("1. సెట్టింగ్స్ లో Enable చేయండి", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                        }

                        Button(
                            onClick = onSwitchKeyboard,
                            modifier = Modifier.weight(1f),
                            colors = ButtonDefaults.buttonColors(containerColor = VaakyaGreenDeep)
                        ) {
                            Text("2. కీబోర్డ్ మార్చండి", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }

            Spacer(Modifier.height(40.dp))
        }

        // Privacy & Security Dialog
        if (uiState.isPrivacyDialogVisible) {
            AlertDialog(
                onDismissRequest = onDismissPrivacyDialog,
                title = {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Icon(Icons.Default.Shield, contentDescription = null, tint = VaakyaGreenDeep)
                        Text("గోప్యత & భద్రత (Privacy & Security)", fontWeight = FontWeight.Bold, fontSize = 16.sp)
                    }
                },
                text = {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .verticalScroll(rememberScrollState()),
                        verticalArrangement = Arrangement.spacedBy(14.dp)
                    ) {
                        // Core Privacy Guarantee
                        Card(
                            colors = CardDefaults.cardColors(containerColor = VaakyaGreenLight),
                            shape = RoundedCornerShape(8.dp)
                        ) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Text("🔒 జీరో ఆడియో నిల్వ (Zero Raw Audio Storage)", fontWeight = FontWeight.Bold, fontSize = 13.sp, color = VaakyaGreenDeep)
                                Text(
                                    "మీ మైక్రోఫోన్ వాయిస్ కేవలం టెక్స్ట్‌గా మార్చడానికి మాత్రమే వాడబడుతుంది. మీ ఆడియో ఫైల్స్ ఎక్కడా సేవ్ చేయబడవు.",
                                    fontSize = 11.sp,
                                    color = VaakyaGreenDark
                                )
                            }
                        }

                        // Toggle: Save transcripts locally
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("వచన చరిత్రను నిల్వ చేయండి", fontWeight = FontWeight.Medium, fontSize = 13.sp)
                                Text("Save previous transcripts locally on device", fontSize = 10.sp, color = VaakyaTextMuted)
                            }
                            Switch(
                                checked = uiState.saveTranscripts,
                                onCheckedChange = onToggleSaveTranscripts,
                                colors = SwitchDefaults.colors(checkedThumbColor = VaakyaGreen)
                            )
                        }

                        Divider(color = VaakyaGrayBorder)

                        // Toggle: Anonymous diagnostics
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("అజ్ఞాత నాణ్యత నివేదికలు", fontWeight = FontWeight.Medium, fontSize = 13.sp)
                                Text("Share anonymous crash/quality diagnostics", fontSize = 10.sp, color = VaakyaTextMuted)
                            }
                            Switch(
                                checked = uiState.allowAnalytics,
                                onCheckedChange = onToggleAllowAnalytics,
                                colors = SwitchDefaults.colors(checkedThumbColor = VaakyaGreen)
                            )
                        }

                        Divider(color = VaakyaGrayBorder)

                        // Permanent Data Wipe
                        OutlinedButton(
                            onClick = {
                                onClearAllUserData()
                                onDismissPrivacyDialog()
                            },
                            modifier = Modifier.fillMaxWidth(),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = Color.Red),
                            border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFFFCA5A5))
                        ) {
                            Icon(Icons.Default.DeleteForever, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("మొత్తం డేటాను తొలగించండి (Wipe All Data)", fontSize = 12.sp)
                        }
                    }
                },
                confirmButton = {
                    TextButton(onClick = onDismissPrivacyDialog) {
                        Text("పూర్తయింది (Close)", fontWeight = FontWeight.Bold, color = VaakyaGreenDeep)
                    }
                }
            )
        }
    }
}
