package com.mechanicsfriend

import io.ktor.server.application.*
import io.ktor.server.engine.*
import io.ktor.server.netty.*
import io.ktor.server.response.*
import io.ktor.server.routing.*
import io.ktor.server.websocket.*
import io.ktor.websocket.*
import kotlinx.coroutines.CancellationException
import kotlinx.serialization.encodeToString
import kotlinx.serialization.serializer
import java.time.Duration
import java.util.UUID

fun main() {
    val config = OpenAiConfig.fromEnv()
    val aiClient = OpenAiClient(config)
    val port = System.getenv("PORT")?.toIntOrNull() ?: 8080

    embeddedServer(Netty, port = port) {
        install(WebSockets) {
            pingPeriod = Duration.ofSeconds(30)
            timeout = Duration.ofSeconds(120)
            maxFrameSize = Long.MAX_VALUE
            masking = false
        }

        routing {
            get("/health") {
                call.respondText("ok")
            }

            webSocket("/ws/chat") {
                val connectionId = UUID.randomUUID().toString().take(8)
                appLogger.info("WebSocket connection opened: $connectionId")

                try {
                    val hello: ChatEvent = ChatEvent.ServerHello(
                        message = "Mechanics Friend AI ready",
                        model = config.model
                    )
                    outgoing.send(Frame.Text(json.encodeToString(serializer<ChatEvent>(), hello)))
                    appLogger.debug("Sent hello message to connection $connectionId")
                } catch (e: Throwable) {
                    appLogger.error("Failed to send hello message to connection $connectionId", e)
                    throw e
                }

                try {
                    for (frame in incoming) {
                        val text = (frame as? Frame.Text)?.readText() ?: continue
                        val clientMessage = runCatching {
                            json.decodeFromString(ClientChatMessage.serializer(), text)
                        }.getOrElse { ClientChatMessage(message = text.trim()) }

                        if (clientMessage.message.isBlank()) continue

                        val startEvent: ChatEvent = ChatEvent.StreamStart(question = clientMessage.message)
                        outgoing.send(
                            Frame.Text(
                                json.encodeToString(serializer<ChatEvent>(), startEvent)
                            )
                        )

                        aiClient.streamAnswer(
                            question = clientMessage.message,
                            vehicleContext = clientMessage.vehicleContext
                        ).collect { token ->
                            val tokenEvent: ChatEvent = ChatEvent.Token(token = token)
                            outgoing.send(Frame.Text(json.encodeToString(serializer<ChatEvent>(), tokenEvent)))
                        }

                        val doneEvent: ChatEvent = ChatEvent.Done()
                        outgoing.send(Frame.Text(json.encodeToString(serializer<ChatEvent>(), doneEvent)))
                    }
                } catch (e: CancellationException) {
                    throw e
                } catch (e: Throwable) {
                    appLogger.error("WebSocket error for connection $connectionId", e)
                    val errorEvent: ChatEvent = ChatEvent.Error(code = "server_error", message = e.message ?: "unknown error")
                    outgoing.send(
                        Frame.Text(
                            json.encodeToString(serializer<ChatEvent>(), errorEvent)
                        )
                    )
                } finally {
                    close(
                        CloseReason(
                            CloseReason.Codes.NORMAL,
                            "session ended"
                        )
                    )
                    appLogger.info("WebSocket connection closed: $connectionId")
                }
            }
        }
    }.start(wait = true)
}

