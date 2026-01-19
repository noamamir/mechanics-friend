package com.mechanicsfriend

import java.time.Duration

data class OpenAiConfig(
    val apiKey: String,
    val model: String,
    val baseUrl: String = "https://api.openai.com",
    val temperature: Double = 0.2,
    val requestTimeout: Duration = Duration.ofSeconds(60),
    val systemPrompt: String = DEFAULT_SYSTEM_PROMPT
) {
    companion object {
        private const val DEFAULT_SYSTEM_PROMPT =
            "You are Mechanics Friend, a helpful AI mechanic. Give concise, step-by-step " +
                    "guidance to help a DIY user diagnose and fix car issues. Avoid unsafe advice. " +
                    "Ask clarifying questions when needed before proposing repairs."

        fun fromEnv(): OpenAiConfig {
            val apiKey = System.getenv("OPENAI_API_KEY") ?: error("Missing OPENAI_API_KEY env var.")
            val model = System.getenv("OPENAI_MODEL") ?: "gpt-4o-mini"
            val baseUrl = System.getenv("OPENAI_BASE_URL") ?: "https://api.openai.com"
            val temperature = System.getenv("OPENAI_TEMPERATURE")?.toDoubleOrNull() ?: 0.2
            val timeoutSeconds = System.getenv("OPENAI_TIMEOUT_SECONDS")?.toLongOrNull() ?: 60L

            return OpenAiConfig(
                apiKey = apiKey,
                model = model,
                baseUrl = baseUrl,
                temperature = temperature,
                requestTimeout = Duration.ofSeconds(timeoutSeconds)
            )
        }
    }
}

