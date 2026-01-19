package com.mechanicsfriend

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class ClientChatMessage(
    val message: String,
    val vehicleContext: String? = null
)

@Serializable
sealed interface ChatEvent {
    @Serializable
    @SerialName("hello")
    data class ServerHello(val message: String, val model: String) : ChatEvent

    @Serializable
    @SerialName("start")
    data class StreamStart(val question: String) : ChatEvent

    @Serializable
    @SerialName("token")
    data class Token(val token: String) : ChatEvent

    @Serializable
    @SerialName("done")
    data class Done(val reason: String = "completed") : ChatEvent

    @Serializable
    @SerialName("error")
    data class Error(val code: String, val message: String) : ChatEvent
}

