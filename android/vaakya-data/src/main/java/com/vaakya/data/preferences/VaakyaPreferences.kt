package com.vaakya.data.preferences

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.vaakya.core.model.AppMode
import com.vaakya.core.model.FormalOutputLanguage
import com.vaakya.core.model.Language
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.dataStore by preferencesDataStore(name = "vaakya_preferences")

/**
 * Reactive settings repository backed by AndroidX DataStore.
 * Shared seamlessly across the standalone app and custom keyboard.
 * Covers user preferences, speech provider, output format, and privacy settings.
 */
class VaakyaPreferences(private val context: Context) {

    private object Keys {
        val LANGUAGE = stringPreferencesKey("key_language")
        val MODE = stringPreferencesKey("key_mode")
        val FORMAL_OUTPUT_LANG = stringPreferencesKey("key_formal_output_lang")
        val SPEECH_PROVIDER = stringPreferencesKey("key_speech_provider")
        val ALLOW_ANALYTICS = booleanPreferencesKey("key_allow_analytics")
        val SAVE_TRANSCRIPTS = booleanPreferencesKey("key_save_transcripts")
        val BACKEND_URL = stringPreferencesKey("key_backend_url")
    }

    val selectedLanguageFlow: Flow<Language> = context.dataStore.data.map { prefs ->
        val code = prefs[Keys.LANGUAGE] ?: Language.DEFAULT.code
        Language.fromCode(code)
    }

    val selectedModeFlow: Flow<AppMode> = context.dataStore.data.map { prefs ->
        val id = prefs[Keys.MODE] ?: AppMode.DICTATION.id
        AppMode.fromId(id)
    }

    val formalOutputLanguageFlow: Flow<FormalOutputLanguage> = context.dataStore.data.map { prefs ->
        val code = prefs[Keys.FORMAL_OUTPUT_LANG] ?: FormalOutputLanguage.ENGLISH.code
        FormalOutputLanguage.fromCode(code)
    }

    val speechProviderIdFlow: Flow<String> = context.dataStore.data.map { prefs ->
        prefs[Keys.SPEECH_PROVIDER] ?: "android_system"
    }

    val allowAnalyticsFlow: Flow<Boolean> = context.dataStore.data.map { prefs ->
        prefs[Keys.ALLOW_ANALYTICS] ?: false
    }

    val saveTranscriptsFlow: Flow<Boolean> = context.dataStore.data.map { prefs ->
        prefs[Keys.SAVE_TRANSCRIPTS] ?: false
    }

    val backendUrlFlow: Flow<String> = context.dataStore.data.map { prefs ->
        prefs[Keys.BACKEND_URL] ?: "http://10.0.2.2:3000/"
    }

    suspend fun setLanguage(language: Language) {
        context.dataStore.edit { prefs ->
            prefs[Keys.LANGUAGE] = language.code
        }
    }

    suspend fun setMode(mode: AppMode) {
        context.dataStore.edit { prefs ->
            prefs[Keys.MODE] = mode.id
        }
    }

    suspend fun setFormalOutputLanguage(lang: FormalOutputLanguage) {
        context.dataStore.edit { prefs ->
            prefs[Keys.FORMAL_OUTPUT_LANG] = lang.code
        }
    }

    suspend fun setSpeechProviderId(providerId: String) {
        context.dataStore.edit { prefs ->
            prefs[Keys.SPEECH_PROVIDER] = providerId
        }
    }

    suspend fun setAllowAnalytics(allowed: Boolean) {
        context.dataStore.edit { prefs ->
            prefs[Keys.ALLOW_ANALYTICS] = allowed
        }
    }

    suspend fun setSaveTranscripts(save: Boolean) {
        context.dataStore.edit { prefs ->
            prefs[Keys.SAVE_TRANSCRIPTS] = save
        }
    }

    suspend fun setBackendUrl(url: String) {
        context.dataStore.edit { prefs ->
            prefs[Keys.BACKEND_URL] = url
        }
    }

    suspend fun clearAllData() {
        context.dataStore.edit { prefs ->
            prefs.clear()
        }
    }
}
