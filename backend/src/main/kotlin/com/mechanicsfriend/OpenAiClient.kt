package com.mechanicsfriend

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.flowOn
import kotlinx.serialization.encodeToString
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody

class OpenAiClient(private val config: OpenAiConfig) {
    private val client: OkHttpClient = OkHttpClient.Builder()
        .connectTimeout(config.requestTimeout)
        .readTimeout(config.requestTimeout)
        .writeTimeout(config.requestTimeout)
        .build()

    private val mediaType = "application/json; charset=utf-8".toMediaType()

    fun streamAnswer(
        question: String,
        vehicleContext: String?
    ): Flow<String> = flow {
        val promptMessages = buildMessages(question, vehicleContext)
        val body = json.encodeToString(
            OpenAiChatRequest(
                model = config.model,
                messages = promptMessages,
                temperature = config.temperature,
                stream = true
            )
        ).toRequestBody(mediaType)

        val request = Request.Builder()
            .url("${config.baseUrl.trimEnd('/')}/v1/chat/completions")
            .header("Authorization", "Bearer ${config.apiKey}")
            .post(body)
            .build()

        client.newCall(request).execute().use { response ->
            if (!response.isSuccessful) {
                throw IllegalStateException("OpenAI call failed: ${response.code} ${response.message}")
            }

            val source = response.body?.source()
                ?: throw IllegalStateException("OpenAI response had no body")

            while (!source.exhausted()) {
                val line = source.readUtf8Line() ?: break
                if (line.isBlank()) continue
                if (!line.startsWith("data:")) continue

                val payload = line.removePrefix("data:").trim()
                if (payload == "[DONE]") break

                val chunk = runCatching { json.decodeFromString(OpenAiStreamChunk.serializer(), payload) }
                    .getOrElse { throwable ->
                        appLogger.warn("Failed to decode OpenAI stream chunk", throwable)
                        null
                    } ?: continue

                val token = chunk.choices.firstOrNull()?.delta?.content
                if (!token.isNullOrBlank()) {
                    emit(token)
                }
            }
        }
    }.flowOn(Dispatchers.IO)

    private fun buildMessages(question: String, vehicleContext: String?): List<OpenAiMessage> {
        val messages = mutableListOf<OpenAiMessage>()
        messages += OpenAiMessage(role = "system", content = config.systemPrompt)
        vehicleContext?.takeIf { it.isNotBlank() }?.let {
            messages += OpenAiMessage(
                role = "user",
                content = "Vehicle context: $it"
            )
        }
        messages += OpenAiMessage(role = "user", content = question)
        return messages
    }
}

