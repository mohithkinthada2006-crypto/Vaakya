package com.vaakya.data.api

import com.vaakya.core.model.RewriteRequest
import com.vaakya.core.model.RewriteResponse
import retrofit2.Response
import retrofit2.http.Body
import retrofit2.http.POST

/**
 * Retrofit API definition connecting to the existing Vaakya backend rewriter.
 */
interface RewriterApi {

    @POST("api/rewrite")
    suspend fun rewrite(
        @Body request: RewriteRequest
    ): Response<RewriteResponse>
}
