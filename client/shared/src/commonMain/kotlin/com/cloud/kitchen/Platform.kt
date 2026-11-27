package com.cloud.kitchen

interface Platform {
    val name: String
}

expect fun getPlatform(): Platform
