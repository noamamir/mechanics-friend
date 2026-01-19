# Mechanics Friend Backend (Kotlin + Ktor)

Minimal Ktor server that exposes a WebSocket endpoint to stream answers from an OpenAI model for car-repair questions.

## Quick start

1. Install JDK 17 and Gradle (or use the Gradle wrapper if you add it later).
2. Set environment variables:
   - `OPENAI_API_KEY` (required)
   - `OPENAI_MODEL` (optional, defaults to `gpt-4o-mini`)
   - `OPENAI_BASE_URL` (optional, defaults to `https://api.openai.com`)
3. Run the server:
   ```bash
   gradle run
   ```
4. Connect a client WebSocket to `ws://localhost:8080/ws/chat` and send JSON:
   ```json
   { "message": "My 2015 Civic makes a rattling noise at idle", "vehicleContext": "2015 Honda Civic LX 1.8L" }
   ```

## Protocol

- Server sends a `hello` event on connect, then for each user message streams:
  - `start` (acknowledge question)
  - multiple `token` events with incremental text
  - `done` when complete
- On failure, an `error` event is emitted.
