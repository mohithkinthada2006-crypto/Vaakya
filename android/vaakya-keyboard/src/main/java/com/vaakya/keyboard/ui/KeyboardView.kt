package com.vaakya.keyboard.ui

import androidx.compose.animation.*
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.vaakya.core.model.AppMode
import com.vaakya.core.model.Language
import com.vaakya.core.model.RefinementType

val KbdGreen = Color(0xFF16A34A)
val KbdGreenDark = Color(0xFF15803D)
val KbdGreenLight = Color(0xFFDCFCE7)
val KbdRed = Color(0xFFDC2626)
val KbdRedLight = Color(0xFFFEE2E2)
val KbdGrayBg = Color(0xFFF3F4F6)
val KbdBorder = Color(0xFFBBF7D0)

@Composable
fun KeyboardView(
    currentLanguage: Language,
    currentMode: AppMode,
    isRecording: Boolean,
    recordingSeconds: Long,
    interimText: String,
    finalText: String,
    isRewriting: Boolean,
    isPasswordField: Boolean,
    onToggleRecording: () -> Unit,
    onSelectLanguage: (Language) -> Unit,
    onSelectMode: (AppMode) -> Unit,
    onInsertText: (String) -> Unit,
    onDeleteBack: () -> Unit,
    onInsertSpace: () -> Unit,
    onPerformEnter: () -> Unit,
    onClearPreview: () -> Unit,
    onApplyRefinement: (RefinementType) -> Unit,
    onSwitchIme: () -> Unit,
    onCloseKeyboard: () -> Unit
) {
    Surface(
        color = Color(0xFFF9FAFB),
        shadowElevation = 12.dp,
        border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFFE5E7EB)),
        modifier = Modifier
            .fillMaxWidth()
            .wrapContentHeight()
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 8.dp, vertical = 6.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            // ROW 1: Quick Toolbar (Language, Mode, IME Switcher, Dismiss)
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                // Language selection chips
                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    Language.entries.forEach { lang ->
                        val isSelected = (currentLanguage == lang)
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = if (isSelected) KbdGreen else KbdGreenLight,
                            border = androidx.compose.foundation.BorderStroke(1.dp, if (isSelected) KbdGreenDark else KbdBorder),
                            modifier = Modifier.padding(1.dp),
                            onClick = { onSelectLanguage(lang) }
                        ) {
                            Text(
                                text = lang.nativeLabel,
                                fontSize = 11.sp,
                                fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium,
                                color = if (isSelected) Color.White else KbdGreenDark,
                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                            )
                        }
                    }
                }

                // Mode toggle
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = if (currentMode == AppMode.FORMAL) Color(0xFF14532D) else Color(0xFFE5E7EB),
                    onClick = {
                        val next = if (currentMode == AppMode.DICTATION) AppMode.FORMAL else AppMode.DICTATION
                        onSelectMode(next)
                    }
                ) {
                    Text(
                        text = if (currentMode == AppMode.FORMAL) "✨ ఫార్మల్" else "🎙️ డిక్టేషన్",
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                        color = if (currentMode == AppMode.FORMAL) Color.White else Color.Black,
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                    )
                }

                // Keyboard utility buttons: Switch IME & Dismiss
                Row(horizontalArrangement = Arrangement.spacedBy(2.dp)) {
                    IconButton(onClick = onSwitchIme, modifier = Modifier.size(28.dp)) {
                        Icon(Icons.Default.Language, contentDescription = "Switch Keyboard", tint = Color.DarkGray, modifier = Modifier.size(18.dp))
                    }
                    IconButton(onClick = onCloseKeyboard, modifier = Modifier.size(28.dp)) {
                        Icon(Icons.Default.KeyboardHide, contentDescription = "Hide Keyboard", tint = Color.DarkGray, modifier = Modifier.size(18.dp))
                    }
                }
            }

            // ROW 2: Transcript Preview & Refinement Strip
            if (isPasswordField) {
                Surface(
                    color = Color(0xFFFEF2F2),
                    shape = RoundedCornerShape(8.dp),
                    border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFFFCA5A5)),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(modifier = Modifier.padding(8.dp), verticalAlignment = Alignment.CenterVertically) {
                        Text("🔒 ", fontSize = 14.sp)
                        Text(
                            "పాస్‌వర్డ్ ఫీల్డ్: భద్రత కోసం వాయిస్ ఇన్పుట్ నిలిపివేయబడింది.",
                            color = Color(0xFF991B1B),
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            } else {
                Surface(
                    color = Color.White,
                    shape = RoundedCornerShape(10.dp),
                    border = androidx.compose.foundation.BorderStroke(
                        1.dp,
                        if (isRecording) KbdRed else KbdBorder
                    ),
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(min = 44.dp, max = 80.dp)
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(8.dp)
                    ) {
                        // Header line inside preview
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                Box(
                                    modifier = Modifier
                                        .size(8.dp)
                                        .clip(CircleShape)
                                        .background(if (isRecording) KbdRed else KbdGreen)
                                )
                                Text(
                                    if (isRecording) "వింటున్నాను… (${recordingSeconds}s)" else if (isRewriting) "పాలిష్ చేస్తోంది…" else "లైవ్ ప్రివ్యూ",
                                    fontSize = 10.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = if (isRecording) KbdRed else KbdGreenDark
                                )
                            }

                            if (finalText.isNotBlank()) {
                                Text(
                                    "క్లియర్ 🗑️",
                                    fontSize = 10.sp,
                                    color = Color.Gray,
                                    fontWeight = FontWeight.SemiBold,
                                    modifier = Modifier.padding(horizontal = 4.dp),
                                    onClick = onClearPreview
                                )
                            }
                        }

                        Spacer(Modifier.height(2.dp))

                        val displayText = when {
                            isRecording && interimText.isNotBlank() -> interimText
                            finalText.isNotBlank() -> finalText
                            else -> "మైక్ నొక్కి సహజంగా తెలుగులో మాట్లాడండి…"
                        }

                        Text(
                            text = displayText,
                            fontSize = 13.sp,
                            fontWeight = if (finalText.isNotBlank()) FontWeight.Medium else FontWeight.Normal,
                            color = if (finalText.isNotBlank() || isRecording) Color.Black else Color.Gray,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }
            }

            // Formal Mode Refinement Row
            if (currentMode == AppMode.FORMAL && finalText.isNotBlank() && !isRecording) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    RefinementType.entries.forEach { ref ->
                        Surface(
                            shape = RoundedCornerShape(8.dp),
                            color = KbdGreenLight,
                            border = androidx.compose.foundation.BorderStroke(1.dp, KbdBorder),
                            onClick = { onApplyRefinement(ref) }
                        ) {
                            Text(
                                text = ref.displayLabelTelugu,
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Bold,
                                color = KbdGreenDark,
                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                            )
                        }
                    }
                }
            }

            // ROW 3: Keyboard Controls & Big Action Bar
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 2.dp),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                // Delete Backspace Key
                FilledTonalButton(
                    onClick = onDeleteBack,
                    modifier = Modifier
                        .weight(1f)
                        .height(48.dp),
                    shape = RoundedCornerShape(10.dp),
                    colors = ButtonDefaults.filledTonalButtonColors(containerColor = Color(0xFFE5E7EB))
                ) {
                    Icon(Icons.Default.Backspace, contentDescription = "Backspace", tint = Color.DarkGray, modifier = Modifier.size(20.dp))
                }

                // Space Key
                FilledTonalButton(
                    onClick = onInsertSpace,
                    modifier = Modifier
                        .weight(1.3f)
                        .height(48.dp),
                    shape = RoundedCornerShape(10.dp),
                    colors = ButtonDefaults.filledTonalButtonColors(containerColor = Color(0xFFE5E7EB))
                ) {
                    Text("Space", fontSize = 12.sp, color = Color.DarkGray)
                }

                // Big Centered Mic Button
                Button(
                    onClick = onToggleRecording,
                    enabled = !isPasswordField,
                    modifier = Modifier
                        .size(52.dp),
                    shape = CircleShape,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = if (isRecording) KbdRed else KbdGreen
                    ),
                    elevation = ButtonDefaults.buttonElevation(defaultElevation = 4.dp),
                    contentPadding = PaddingValues(0.dp)
                ) {
                    Icon(
                        imageVector = if (isRecording) Icons.Default.Stop else Icons.Default.Mic,
                        contentDescription = if (isRecording) "Stop" else "Mic",
                        tint = Color.White,
                        modifier = Modifier.size(26.dp)
                    )
                }

                // Enter Key
                FilledTonalButton(
                    onClick = onPerformEnter,
                    modifier = Modifier
                        .weight(1f)
                        .height(48.dp),
                    shape = RoundedCornerShape(10.dp),
                    colors = ButtonDefaults.filledTonalButtonColors(containerColor = Color(0xFFE5E7EB))
                ) {
                    Icon(Icons.Default.KeyboardReturn, contentDescription = "Enter", tint = Color.DarkGray, modifier = Modifier.size(20.dp))
                }

                // Main Text Insert Button (Commits recognized text into active app)
                Button(
                    onClick = {
                        val textToCommit = finalText.trim()
                        if (textToCommit.isNotEmpty()) {
                            onInsertText(textToCommit)
                        }
                    },
                    enabled = finalText.isNotBlank(),
                    modifier = Modifier
                        .weight(1.5f)
                        .height(48.dp),
                    shape = RoundedCornerShape(10.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = KbdGreen,
                        disabledContainerColor = Color(0xFFD1D5DB)
                    )
                ) {
                    Text("చేర్చు (Insert)", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = Color.White)
                }
            }
        }
    }
}
