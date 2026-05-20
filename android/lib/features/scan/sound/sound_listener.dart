import 'dart:async';
import 'package:flutter/foundation.dart';
import 'package:record/record.dart';
import 'ssb_shift.dart';
import 'ggwave_bridge.dart';

const int _kSampleRate = 48000;
// Buffer 4096 Int16 samples (8192 bytes) per decode call. ggwave's internal
// samplesPerFrame is 1024; it loops over the 4 sub-frames internally.
const int _kFrameSamples = 4096;
const double _kDefaultShiftHz = 3000.0; // matches web 'external' preset (18–20 kHz)

bool _isValidToken(String s) =>
    s.length == 16 && RegExp(r'^[0-9a-f]{16}$').hasMatch(s);

/// Captures mic audio, applies SSB downshift, and decodes via ggwave.
class SoundListener {
  final SsbShift _shifter = SsbShift(_kDefaultShiftHz);
  final GgwaveBridge _bridge = GgwaveBridge();
  final AudioRecorder _recorder = AudioRecorder();

  StreamSubscription<Uint8List>? _sub;
  final List<int> _buf = [];
  String? _startError;

  bool get isRunning => _sub != null;
  /// Non-null if start() failed (for UI to display).
  String? get startError => _startError;

  Future<void> start(void Function(String token) onToken) async {
    if (_sub != null) return;
    _startError = null;

    await _bridge.init(); // throws on failure; caught by caller
    _shifter.reset();
    _buf.clear();

    final stream = await _recorder.startStream(
      const RecordConfig(
        encoder: AudioEncoder.pcm16bits,
        sampleRate: _kSampleRate,
        numChannels: 1,
      ),
    );

    debugPrint('[SoundListener] mic stream started (shift=${_kDefaultShiftHz}Hz)');

    const bytesPerFrame = _kFrameSamples * 2; // Int16 = 2 bytes/sample

    _sub = stream.listen(
      (chunk) async {
        _buf.addAll(chunk);
        while (_buf.length >= bytesPerFrame) {
          final frameBytes =
              Uint8List.fromList(_buf.sublist(0, bytesPerFrame));
          _buf.removeRange(0, bytesPerFrame);

          try {
            // Int16 LE → Float32 normalised
            final int16 = frameBytes.buffer.asInt16List();
            final float32 =
                Float32List.fromList(int16.map((s) => s / 32768.0).toList());

            // SSB downshift: moves 18–20 kHz signal back to ggwave's 15–17 kHz
            final baseband = _shifter.shiftDown(float32);

            // ggwave decode (never throws — returns null on silence)
            final token = await _bridge.decode(baseband);
            if (token != null && _isValidToken(token)) {
              debugPrint('[SoundListener] decoded token: $token');
              onToken(token);
            }
          } catch (e, st) {
            debugPrint('[SoundListener] frame error: $e\n$st');
          }
        }
      },
      onError: (Object e) {
        debugPrint('[SoundListener] stream error: $e');
      },
    );
  }

  Future<void> stop() async {
    await _sub?.cancel();
    _sub = null;
    _buf.clear();
    try {
      await _recorder.stop();
    } catch (_) {}
  }

  Future<void> dispose() async {
    await stop();
    await _bridge.dispose();
  }
}
