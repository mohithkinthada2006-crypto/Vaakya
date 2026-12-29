package com.vaakya.data.speech

import android.content.Context
import com.vaakya.core.speech.SpeechRecognitionProvider

/**
 * SpeechProviderFactory
 *
 * Provides centralized provider discovery, instantiation, and dynamic switching.
 * The UI consumes the [SpeechRecognitionProvider] interface and is completely agnostic
 * of whether the backing engine is on-device Android Speech, Bhashini, or Google Cloud.
 */
class SpeechProviderFactory(
    private val context: Context,
    private val serverBaseUrl: String = "http://10.0.2.2:3000"
) {

    /** Returns all registered provider descriptors */
    fun getAvailableProviders(): List<ProviderDescriptor> {
        return listOf(
            ProviderDescriptor(
                id = "android_system",
                name = "Android System (Google On-Device / Cloud)",
                isPaid = false,
                costDescription = "Free (Built into Android OS)",
                privacyDescription = "Processed by Android Speech Services or on-device model",
                supportsCodeMixing = false
            ),
            ProviderDescriptor(
                id = "bhashini_indic",
                name = "Bhashini (AI4Bharat IndicConformer)",
                isPaid = false,
                costDescription = "Free tier via Govt. of India National Language Translation Mission",
                privacyDescription = "Processed by MeitY / Bhashini Indian server infrastructure",
                supportsCodeMixing = true
            ),
            ProviderDescriptor(
                id = "google_cloud",
                name = "Google Cloud Speech-to-Text v2 (Chirp)",
                isPaid = true,
                costDescription = "$0.016 / minute (~$0.96 / hour)",
                privacyDescription = "Processed by Google Cloud Platform enterprise endpoints",
                supportsCodeMixing = true
            )
        )
    }

    /**
     * Creates an instance of the requested speech recognition provider.
     * @param providerId "android_system" | "bhashini_indic" | "google_cloud"
     */
    fun createProvider(providerId: String): SpeechRecognitionProvider {
        return when (providerId) {
            "bhashini_indic" -> BhashiniSpeechProvider(
                proxyEndpoint = "$serverBaseUrl/api/speech/bhashini"
            )
            "google_cloud" -> GoogleCloudSpeechProvider(
                proxyEndpoint = "$serverBaseUrl/api/speech/google"
            )
            "android_system" -> AndroidSystemSpeechProvider(context)
            else -> AndroidSystemSpeechProvider(context)
        }
    }

    data class ProviderDescriptor(
        val id: String,
        val name: String,
        val isPaid: Boolean,
        val costDescription: String,
        val privacyDescription: String,
        val supportsCodeMixing: Boolean
    )
}
