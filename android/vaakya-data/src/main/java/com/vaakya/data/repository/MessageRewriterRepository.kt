package com.vaakya.data.repository

import com.jakewharton.retrofit2.converter.kotlinx.serialization.asConverterFactory
import com.vaakya.core.model.RewriteRequest
import com.vaakya.core.model.RewriteResponse
import com.vaakya.data.api.RewriterApi
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import java.util.concurrent.TimeUnit

/**
 * MessageRewriterRepository
 *
 * Dispatches formal rewriting and refinement requests to the Vaakya backend (/api/rewrite).
 * Features:
 * - 8-second connect and read timeout.
 * - Graceful fallback: If the backend is unreachable or LLM_API_KEY is not configured,
 *   returns original transcript without breaking the UI.
 */
class MessageRewriterRepository(
    baseUrl: String = "http://10.0.2.2:3000/" // 10.0.2.2 maps to host localhost in Android Emulator
) {
    private val json = Json {
        ignoreUnknownKeys = true
        coerceInputValues = true
    }

    private val okHttpClient = OkHttpClient.Builder()
        .connectTimeout(8, TimeUnit.SECONDS)
        .readTimeout(8, TimeUnit.SECONDS)
        .writeTimeout(8, TimeUnit.SECONDS)
        .addInterceptor(HttpLoggingInterceptor().apply {
            level = HttpLoggingInterceptor.Level.BASIC
        })
        .build()

    private val api: RewriterApi = Retrofit.Builder()
        .baseUrl(baseUrl)
        .client(okHttpClient)
        .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
        .build()
        .create(RewriterApi::class.java)

    /**
     * Sends a formal rewriting request to the server.
     */
    suspend fun rewriteMessage(
        transcript: String,
        sourceLanguage: String = "te-IN",
        outputLanguage: String = "en",
        instruction: String = "",
        currentMessage: String = ""
    ): Result<RewriteResponse> = withContext(Dispatchers.IO) {
        val trimmed = transcript.trim()
        if (trimmed.isEmpty()) {
            return@withContext Result.failure(IllegalArgumentException("Transcript cannot be empty."))
        }

        try {
            val response = api.rewrite(
                RewriteRequest(
                    transcript = trimmed,
                    sourceLanguage = sourceLanguage,
                    outputLanguage = outputLanguage,
                    instruction = instruction,
                    currentMessage = currentMessage
                )
            )

            if (response.isSuccessful && response.body() != null) {
                Result.success(response.body()!!)
            } else {
                val errorMsg = response.errorBody()?.string() ?: "HTTP ${response.code()}"
                Result.success(
                    RewriteResponse(
                        success = false,
                        message = trimmed,
                        original = trimmed,
                        aiUsed = false,
                        error = "Server response: $errorMsg"
                    )
                )
            }
        } catch (e: Exception) {
            // Network fallback: return the original spoken text so the user's speech is never lost
            Result.success(
                RewriteResponse(
                    success = false,
                    message = trimmed,
                    original = trimmed,
                    aiUsed = false,
                    error = "Could not reach backend rewriter: ${e.message}"
                )
            )
        }
    }
}
