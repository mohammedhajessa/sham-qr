#include <jni.h>
#include <android/log.h>
#include "ggwave/ggwave.h"

#define LOG_TAG "GgwaveJNI"
#define LOGI(...) __android_log_print(ANDROID_LOG_INFO,  LOG_TAG, __VA_ARGS__)
#define LOGE(...) __android_log_print(ANDROID_LOG_ERROR, LOG_TAG, __VA_ARGS__)

extern "C" {

JNIEXPORT jlong JNICALL
Java_com_smartattend_smartattend_GgwaveDecoder_nativeInit(JNIEnv*, jobject) {
    // Configure global Rx protocol list BEFORE calling ggwave_init.
    // ggwave_rxToggleProtocol only affects instances created after this call;
    // it has no effect on already-existing instances.
    for (int i = 0; i < GGWAVE_PROTOCOL_COUNT; i++) {
        ggwave_rxToggleProtocol((ggwave_ProtocolId) i, 0);
    }
    ggwave_rxToggleProtocol(GGWAVE_PROTOCOL_ULTRASOUND_FAST, 1);

    auto params = ggwave_getDefaultParameters();
    params.sampleRateInp   = 48000;
    params.sampleRateOut   = 48000;
    params.sampleRate      = 48000;
    // samplesPerFrame must be <= kMaxSamplesPerFrame (1024). Use the default.
    // The Dart side buffers 4096 samples then calls decode; ggwave processes
    // them internally in 1024-sample chunks via its own while-loop.
    params.sampleFormatInp = GGWAVE_SAMPLE_FORMAT_F32;
    params.sampleFormatOut = GGWAVE_SAMPLE_FORMAT_F32;
    params.operatingMode   = GGWAVE_OPERATING_MODE_RX;

    ggwave_Instance inst = ggwave_init(params);
    // ggwave_Instance is a plain int. Valid IDs are >= 0; -1 means error.
    // Do NOT use !inst — that would wrongly reject the first valid ID (0).
    if (inst < 0) {
        LOGE("ggwave_init failed");
        return -1;
    }

    LOGI("ggwave_init ok, instance=%d", inst);
    return (jlong) inst;
}

JNIEXPORT jbyteArray JNICALL
Java_com_smartattend_smartattend_GgwaveDecoder_nativeDecode(
        JNIEnv* env, jobject, jlong handle, jbyteArray pcmBytes) {

    // handle < 0 means init failed; 0 is a valid ggwave instance ID.
    if (handle < 0) return nullptr;

    jsize len = env->GetArrayLength(pcmBytes);
    jbyte* data = env->GetByteArrayElements(pcmBytes, nullptr);
    if (data == nullptr) return nullptr; // OOM / exception already pending

    char output[256] = {};
    int n = ggwave_decode(
        (ggwave_Instance) handle,
        (const char*) data,
        (int) len,
        output
    );

    env->ReleaseByteArrayElements(pcmBytes, data, JNI_ABORT);

    if (n <= 0) return nullptr;

    jbyteArray result = env->NewByteArray(n);
    env->SetByteArrayRegion(result, 0, n, (const jbyte*) output);
    return result;
}

JNIEXPORT void JNICALL
Java_com_smartattend_smartattend_GgwaveDecoder_nativeFree(
        JNIEnv*, jobject, jlong handle) {
    if (handle >= 0) {
        ggwave_free((ggwave_Instance) handle);
        LOGI("ggwave_free ok");
    }
}

} // extern "C"
