package com.vaakya.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val LightColorScheme = lightColorScheme(
    primary = VaakyaGreen,
    onPrimary = Color.White,
    primaryContainer = VaakyaGreenLight,
    onPrimaryContainer = VaakyaGreenDeep,
    secondary = VaakyaGreenDark,
    onSecondary = Color.White,
    background = Color.White,
    onBackground = VaakyaTextDark,
    surface = Color.White,
    onSurface = VaakyaTextDark,
    surfaceVariant = VaakyaGrayBg,
    onSurfaceVariant = VaakyaTextMuted,
    outline = VaakyaGreenBorder,
    error = VaakyaRed,
    onError = Color.White,
    errorContainer = VaakyaRedLight,
    onErrorContainer = VaakyaRed
)

@Composable
fun VaakyaTheme(
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = LightColorScheme,
        content = content
    )
}
