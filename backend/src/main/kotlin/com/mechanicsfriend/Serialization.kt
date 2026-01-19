package com.mechanicsfriend

import kotlinx.serialization.json.Json

val json: Json = Json {
    ignoreUnknownKeys = true
    encodeDefaults = true
    classDiscriminator = "type"
}

