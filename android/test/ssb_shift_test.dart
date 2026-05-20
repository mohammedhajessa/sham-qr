import 'dart:math' as math;
import 'dart:typed_data';
import 'package:flutter_test/flutter_test.dart';
import 'package:smartattend/features/scan/sound/ssb_shift.dart';

const int _kSr = 48000;

Float32List _tone(double freq, int n) {
  final out = Float32List(n);
  for (var i = 0; i < n; i++) {
    out[i] = math.cos(2 * math.pi * freq * i / _kSr);
  }
  return out;
}

/// Estimate dominant frequency via naive DFT peak (good enough for tests).
double _dominantFreq(Float32List samples) {
  final N = samples.length;
  var peakK = 0;
  var peakP = 0.0;
  for (var k = 1; k < N ~/ 2; k++) {
    var re = 0.0, im = 0.0;
    for (var n = 0; n < N; n++) {
      final phi = 2 * math.pi * k * n / N;
      re += samples[n] * math.cos(phi);
      im -= samples[n] * math.sin(phi);
    }
    final p = re * re + im * im;
    if (p > peakP) {
      peakP = p;
      peakK = k;
    }
  }
  return peakK * _kSr / N;
}

void main() {
  group('SsbShift constants', () {
    test('group delay is 32', () => expect(SsbShift.groupDelay, 32));
    test('num taps is 65', () => expect(SsbShift.numTaps, 65));
  });

  group('SsbShift.shiftDown', () {
    test('moves 18.5 kHz tone back to 16 kHz when shiftHz=2500', () {
      const N = 1024;
      final settle = SsbShift.groupDelay * 4;
      final sh = SsbShift(2500);
      final input = _tone(18500, N + settle);
      final out = sh.shiftDown(input);
      final tail = Float32List.fromList(out.sublist(settle));
      final f = _dominantFreq(tail);
      expect((f - 16000).abs(), lessThan(200),
          reason: 'expected ~16000 Hz, got $f Hz');
    });

    test('phase is continuous across two consecutive chunks', () {
      const N = 2048;
      final input = _tone(18500, N);

      // Single call
      final single = SsbShift(2500);
      final whole = single.shiftDown(input);

      // Two half-calls
      final split = SsbShift(2500);
      final a = split.shiftDown(Float32List.fromList(input.sublist(0, N ~/ 2)));
      final b = split.shiftDown(Float32List.fromList(input.sublist(N ~/ 2)));

      // Compare settled portion (skip filter transient at start of each chunk)
      for (var n = 100; n < N ~/ 2; n++) {
        expect((b[n] - whole[N ~/ 2 + n]).abs(), lessThan(1e-4),
            reason: 'split[1][$n] diverged from whole[${N ~/ 2 + n}]');
        expect((a[n] - whole[n]).abs(), lessThan(1e-4),
            reason: 'split[0][$n] diverged from whole[$n]');
      }
    });

    test('reset() reproduces identical output on same input', () {
      const N = 1024;
      final input = _tone(18500, N);
      final sh = SsbShift(2500);

      final first = sh.shiftDown(input);
      sh.reset();
      final again = sh.shiftDown(input);

      for (var n = 0; n < N; n++) {
        expect(again[n], closeTo(first[n], 1e-6),
            reason: 'sample $n differs after reset');
      }
    });
  });
}
