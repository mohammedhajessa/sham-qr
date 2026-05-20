import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

/// Method channel bridge to the native ggwave decoder (Android JNI / iOS C++).
///
/// Usage:
///   final bridge = GgwaveBridge();
///   await bridge.init();  // once
///   final token = await bridge.decode(float32Pcm);
class GgwaveBridge {
  static const _channel = MethodChannel('com.smartattend/ggwave');

  bool _ready = false;
  // Set when init fails so we don't retry on every decode call.
  String? _initError;

  Future<void> init() async {
    if (_ready) return;
    if (_initError != null) throw StateError(_initError!);
    try {
      await _channel.invokeMethod<void>('init');
      _ready = true;
      debugPrint('[GgwaveBridge] init ok');
    } on PlatformException catch (e) {
      _initError = '${e.code}: ${e.message}';
      debugPrint('[GgwaveBridge] init FAILED: $_initError');
      rethrow;
    }
  }

  /// Returns the init error message if init failed, otherwise null.
  String? get initError => _initError;

  /// Decode [samples] (Float32 PCM, 48 kHz, already SSB-downshifted).
  /// Returns decoded token string, or null if no signal in this chunk.
  /// Never throws — returns null and logs on error.
  Future<String?> decode(Float32List samples) async {
    if (!_ready) {
      try {
        await init();
      } catch (_) {
        return null; // init error already logged in init()
      }
    }
    try {
      final bytes = await _channel.invokeMethod<Uint8List>(
        'decode',
        samples.buffer.asUint8List(samples.offsetInBytes, samples.lengthInBytes),
      );
      if (bytes == null || bytes.isEmpty) return null;
      final text = String.fromCharCodes(bytes).replaceAll('\x00', '');
      return text.isEmpty ? null : text;
    } on PlatformException catch (e) {
      debugPrint('[GgwaveBridge] decode error: ${e.code} ${e.message}');
      return null;
    }
  }

  Future<void> dispose() async {
    if (!_ready) return;
    try {
      await _channel.invokeMethod<void>('free');
    } on PlatformException catch (e) {
      debugPrint('[GgwaveBridge] free error: ${e.code}');
    }
    _ready = false;
    _initError = null;
  }
}
