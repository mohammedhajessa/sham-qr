package com.smartattend.smartattend

class GgwaveDecoder {
    // -1 = uninitialized / init failed. ggwave_Instance IDs are >= 0.
    private var handle: Long = -1

    fun init() {
        if (handle >= 0L) return
        handle = nativeInit()
        if (handle < 0L) error("ggwave_init failed (native returned $handle)")
    }

    fun decode(pcmBytes: ByteArray): ByteArray? {
        if (handle < 0L) return null
        return nativeDecode(handle, pcmBytes)
    }

    fun free() {
        if (handle >= 0L) {
            nativeFree(handle)
            handle = -1
        }
    }

    private external fun nativeInit(): Long
    private external fun nativeDecode(handle: Long, pcmBytes: ByteArray): ByteArray?
    private external fun nativeFree(handle: Long)

    companion object {
        init {
            System.loadLibrary("ggwave_jni")
        }
    }
}
