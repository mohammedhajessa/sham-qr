package com.smartattend.smartattend

import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    private val channelName = "com.smartattend/ggwave"
    private val decoder = GgwaveDecoder()

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)

        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, channelName)
            .setMethodCallHandler { call, result ->
                when (call.method) {
                    "init" -> {
                        try {
                            decoder.init()
                            result.success(null)
                        } catch (e: Exception) {
                            result.error("INIT_FAILED", e.message, null)
                        }
                    }
                    "decode" -> {
                        val bytes = call.arguments as? ByteArray
                        if (bytes == null) {
                            result.error("BAD_ARGS", "Expected ByteArray", null)
                            return@setMethodCallHandler
                        }
                        try {
                            val decoded = decoder.decode(bytes)
                            result.success(decoded)
                        } catch (e: Exception) {
                            result.error("DECODE_ERROR", e.message, null)
                        }
                    }
                    "free" -> {
                        decoder.free()
                        result.success(null)
                    }
                    else -> result.notImplemented()
                }
            }
    }

    override fun onDestroy() {
        decoder.free()
        super.onDestroy()
    }
}
