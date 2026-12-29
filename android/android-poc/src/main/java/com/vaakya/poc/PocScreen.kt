package com.vaakya.poc

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.vaakya.core.speech.SpeechError
import com.vaakya.data.speech.SpeechProviderFactory

// Vaakya Signature Palette
val VaakyaGreen = Color(0xFF16A34A)
val VaakyaGreenDark = Color(0xFF15803D)
val VaakyaGreenLight = Color(0xFFDCFCE7)
val VaakyaRed = Color(0xFFDC2626)
val VaakyaGrayBg = Color(0xFFF9FAFB)
val VaakyaBorder = Color(0xFF86EFAC)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PocScreen(
    providers: List<SpeechProviderFactory.ProviderDescriptor>,
    selectedProviderId: String,
    onProviderSelected: (String) -> Unit,
    selectedLanguage: String,
    onLanguageSelected: (String) -> Unit,
    isRecording: Boolean,
    recordingDurationSeconds: Long,
    interimTranscript: String,
    finalTranscript: String,
    speechError: SpeechError?,
    onStartRecording: () -> Unit,
    onStopRecording: () -> Unit,
    onClearTranscript: () -> Unit
) {
    val scrollState = rememberScrollState()

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text("🎙️ ", fontSize = 22.sp)
                        Text(
                            "వాక్య (Vaakya) ASR Proof of Concept",
                            fontWeight = FontWeight.Bold,
                            color = Color(0xFF14532D)
                        )
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = VaakyaGreenLight
                )
            )
        }
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .background(Color.White)
                .padding(16.dp)
                .verticalScroll(scrollState),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            // Card 1: Provider & Language Configuration
            Card(
                colors = CardDefaults.cardColors(containerColor = VaakyaGreenLight),
                border = androidx.compose.foundation.BorderStroke(1.dp, VaakyaBorder),
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(
                        "1. SPEECH RECOGNITION ENGINE",
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 13.sp,
                        color = VaakyaGreenDark
                    )

                    providers.forEach { provider ->
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            RadioButton(
                                selected = (provider.id == selectedProviderId),
                                onClick = { onProviderSelected(provider.id) },
                                colors = RadioButtonDefaults.colors(selectedColor = VaakyaGreen)
                            )
                            Column(modifier = Modifier.padding(start = 4.dp)) {
                                Text(provider.name, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                                Text(
                                    "${provider.costDescription} • ${if (provider.supportsCodeMixing) "Supports Code-Mixing" else "Single-Language"}",
                                    fontSize = 12.sp,
                                    color = Color.DarkGray
                                )
                            }
                        }
                    }

                    Divider(color = Color(0xFFBBF7D0))

                    Text(
                        "2. TARGET LANGUAGE",
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 13.sp,
                        color = VaakyaGreenDark
                    )

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        val languages = listOf(
                            "te-IN" to "తెలుగు (Telugu)",
                            "hi-IN" to "हिन्दी (Hindi)",
                            "en-IN" to "English (India)"
                        )
                        languages.forEach { (code, label) ->
                            FilterChip(
                                selected = (selectedLanguage == code),
                                onClick = { onLanguageSelected(code) },
                                label = { Text(label, fontSize = 12.sp, fontWeight = FontWeight.SemiBold) },
                                colors = FilterChipDefaults.filterChipColors(
                                    selectedContainerColor = VaakyaGreen,
                                    selectedLabelColor = Color.White
                                )
                            )
                        }
                    }
                }
            }

            // Card 2: Safe Recording Controls
            Card(
                colors = CardDefaults.cardColors(containerColor = Color.White),
                border = androidx.compose.foundation.BorderStroke(
                    2.dp,
                    if (isRecording) VaakyaRed else VaakyaBorder
                ),
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    horizontalAlignment = Alignment.CenterVertically,
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    // Status Badge
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(12.dp)
                                .clip(CircleShape)
                                .background(if (isRecording) VaakyaRed else Color.Gray)
                        )
                        Text(
                            if (isRecording) "RECORDING IN PROGRESS (${recordingDurationSeconds}s)" else "MICROPHONE IDLE (OFF)",
                            fontWeight = FontWeight.Bold,
                            color = if (isRecording) VaakyaRed else Color.Gray,
                            fontSize = 13.sp
                        )
                    }

                    // Large Mic Action Button
                    Button(
                        onClick = {
                            if (isRecording) onStopRecording() else onStartRecording()
                        },
                        colors = ButtonDefaults.buttonColors(
                            containerColor = if (isRecording) VaakyaRed else VaakyaGreen
                        ),
                        shape = CircleShape,
                        modifier = Modifier.size(76.dp)
                    ) {
                        Text(
                            if (isRecording) "⏹" else "🎙️",
                            fontSize = 28.sp,
                            color = Color.White
                        )
                    }

                    Text(
                        if (isRecording) "Tap to STOP Recording" else "Tap to START Recording",
                        fontWeight = FontWeight.Bold,
                        fontSize = 14.sp,
                        color = if (isRecording) VaakyaRed else VaakyaGreenDark
                    )

                    // Error Alert (if any)
                    speechError?.let { err ->
                        Surface(
                            color = Color(0xFFFEF2F2),
                            shape = RoundedCornerShape(8.dp),
                            border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFFFCA5A5)),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                "⚠️ [${err.code}]: ${err.message}",
                                color = Color(0xFF991B1B),
                                fontSize = 12.sp,
                                modifier = Modifier.padding(10.dp)
                            )
                        }
                    }
                }
            }

            // Card 3: Live & Final Transcript Display
            Card(
                colors = CardDefaults.cardColors(containerColor = VaakyaGrayBg),
                border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFFE5E7EB)),
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            "LIVE RECOGNITION OUTPUT",
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 12.sp,
                            color = Color.DarkGray
                        )
                        TextButton(onClick = onClearTranscript) {
                            Text("🗑️ Clear", color = Color.Red, fontSize = 12.sp)
                        }
                    }

                    // Final Transcript Box
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(1.dp, Color(0xFFD1D5DB), RoundedCornerShape(8.dp))
                            .background(Color.White)
                            .padding(12.dp)
                    ) {
                        Text("Finalized Text:", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = Color.Gray)
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = finalTranscript.ifEmpty { "(No final text yet. Speak naturally into the microphone...)" },
                            fontSize = 16.sp,
                            fontWeight = FontWeight.Medium,
                            color = if (finalTranscript.isNotEmpty()) Color.Black else Color.Gray,
                            lineHeight = 22.sp
                        )
                    }

                    // Interim Transcript Box
                    if (isRecording && interimTranscript.isNotEmpty()) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .border(1.dp, VaakyaBorder, RoundedCornerShape(8.dp))
                                .background(VaakyaGreenLight)
                                .padding(10.dp)
                        ) {
                            Text("Interim Partial Stream:", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = VaakyaGreenDark)
                            Spacer(modifier = Modifier.height(2.dp))
                            Text(
                                text = interimTranscript,
                                fontSize = 15.sp,
                                color = Color(0xFF14532D)
                            )
                        }
                    }
                }
            }
        }
    }
}
