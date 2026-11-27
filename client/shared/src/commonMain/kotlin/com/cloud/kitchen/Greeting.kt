package com.cloud.kitchen

class Greeting {
    private val platform = getPlatform()

    fun greet(): String = sayHello(platform.name)
}
