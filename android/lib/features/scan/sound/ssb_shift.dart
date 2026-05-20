import 'dart:math' as math;
import 'dart:typed_data';

const int _kNumTaps = 65;
const int _kGroupDelay = 32; // (HILBERT_NUM_TAPS - 1) / 2

final Float64List _hilbertTaps = _buildHilbertTaps();

Float64List _buildHilbertTaps() {
  final taps = Float64List(_kNumTaps);
  const pi = math.pi;
  for (var i = 0; i < _kNumTaps; i++) {
    final k = i - _kGroupDelay;
    if (k == 0 || k % 2 == 0) continue;
    final w = 0.54 - 0.46 * math.cos(2 * pi * i / (_kNumTaps - 1));
    taps[i] = (2.0 / (pi * k)) * w;
  }
  return taps;
}

/// Streaming FIR Hilbert convolution.
///
/// `tail` holds the last (_kNumTaps-1)=64 samples from the previous call.
/// Mutates `tail` in place for the next call (overlap-save).
Float64List _applyHilbertStreaming(Float32List samples, Float64List tail) {
  final N = samples.length;
  const T = _kNumTaps;
  final out = Float64List(N);

  for (var n = 0; n < N; n++) {
    var acc = 0.0;
    for (var k = 0; k < T; k++) {
      final idx = n + (T - 1) - k;
      final sample = idx < T - 1 ? tail[idx] : samples[idx - (T - 1)].toDouble();
      acc += _hilbertTaps[k] * sample;
    }
    out[n] = acc;
  }

  // Update tail with the last T-1 samples of `samples` for the next call
  const tailLen = T - 1; // 64
  if (N >= tailLen) {
    for (var i = 0; i < tailLen; i++) {
      tail[i] = samples[N - tailLen + i].toDouble();
    }
  } else {
    // Short chunk — shift existing tail left, append samples at end
    for (var i = 0; i < tailLen - N; i++) {
      tail[i] = tail[i + N];
    }
    for (var i = 0; i < N; i++) {
      tail[tailLen - N + i] = samples[i].toDouble();
    }
  }
  return out;
}

/// Streaming pure-delay line of length [delay.length].
Float64List _applyDelayStreaming(Float32List samples, Float64List delay) {
  final N = samples.length;
  final D = delay.length;
  final out = Float64List(N);

  for (var n = 0; n < N; n++) {
    out[n] = n < D ? delay[n] : samples[n - D].toDouble();
  }

  // Update delay to hold the last D samples of `samples`
  if (N >= D) {
    for (var i = 0; i < D; i++) {
      delay[i] = samples[N - D + i].toDouble();
    }
  } else {
    for (var i = 0; i < D - N; i++) {
      delay[i] = delay[i + N];
    }
    for (var i = 0; i < N; i++) {
      delay[D - N + i] = samples[i].toDouble();
    }
  }
  return out;
}

/// Stateful SSB (single-sideband) frequency downshifter.
///
/// Mirrors web/src/lib/ggwave/shift.ts faithfully. Must produce identical
/// output so the mobile listener undoes the broadcaster's +shiftHz upshift.
class SsbShift {
  double _shiftHz;
  final int _sampleRate;

  int _phaseSamples = 0;
  late Float64List _tail;      // length = _kNumTaps - 1 = 64
  late Float64List _realDelay; // length = _kGroupDelay = 32

  SsbShift(double shiftHz, {int sampleRate = 48000})
      : _shiftHz = shiftHz,
        _sampleRate = sampleRate {
    _tail = Float64List(_kNumTaps - 1);
    _realDelay = Float64List(_kGroupDelay);
  }

  void setShiftHz(double hz) {
    _shiftHz = hz;
    reset();
  }

  double getShiftHz() => _shiftHz;

  void reset() {
    _phaseSamples = 0;
    _tail = Float64List(_kNumTaps - 1);
    _realDelay = Float64List(_kGroupDelay);
  }

  /// Apply SSB downshift to [samples] (Float32 PCM at [_sampleRate]).
  /// Phase accumulates across consecutive calls — do not reset between chunks.
  Float32List shiftDown(Float32List samples) => _shift(samples, -1);

  /// Apply SSB upshift (used by broadcaster; exposed for testing round-trips).
  Float32List shiftUp(Float32List samples) => _shift(samples, 1);

  Float32List _shift(Float32List samples, int sign) {
    final N = samples.length;
    final xH = _applyHilbertStreaming(samples, _tail);
    final xDelayed = _applyDelayStreaming(samples, _realDelay);

    final w = (2 * math.pi * _shiftHz) / _sampleRate;
    final out = Float32List(N);

    for (var n = 0; n < N; n++) {
      final tn = (_phaseSamples + n) % _sampleRate;
      final cosPhi = math.cos(w * tn);
      final sinPhi = math.sin(w * tn);
      // sign=+1 → up-shift (subtract), sign=−1 → down-shift (add)
      out[n] = (xDelayed[n] * cosPhi - sign * xH[n] * sinPhi);
    }

    _phaseSamples = (_phaseSamples + N) % _sampleRate;
    return out;
  }

  // Exposed for testing
  static int get groupDelay => _kGroupDelay;
  static int get numTaps => _kNumTaps;
}
