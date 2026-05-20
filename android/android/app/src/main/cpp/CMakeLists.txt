cmake_minimum_required(VERSION 3.22)
project(smartattend_native)

# ggwave is vendored locally — no network access required at build time.
# Source layout mirrors the upstream repository:
#   ggwave.cpp               — core library implementation
#   ggwave/ggwave.h          — public C/C++ API header
#   fft.h                    — inline FFT (included by ggwave.cpp)
#   reed-solomon/{rs,gf,poly}.hpp — Reed-Solomon ECC (header-only)

add_library(ggwave STATIC
    ggwave.cpp
)

target_include_directories(ggwave PUBLIC
    ${CMAKE_CURRENT_SOURCE_DIR}
)

target_compile_options(ggwave PRIVATE
    -std=c++17
    -O2
)

# JNI shared library loaded by GgwaveDecoder.kt via System.loadLibrary("ggwave_jni")
add_library(ggwave_jni SHARED
    ggwave_jni.cpp
)

target_include_directories(ggwave_jni PRIVATE
    ${CMAKE_CURRENT_SOURCE_DIR}
)

target_compile_options(ggwave_jni PRIVATE
    -std=c++17
    -O2
)

target_link_libraries(ggwave_jni
    ggwave
    log
    android
)
