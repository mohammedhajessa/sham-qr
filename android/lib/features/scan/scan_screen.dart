import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:smartattend/l10n/app_localizations.dart';
import 'sound/sound_listener.dart';
import 'scan_provider.dart';

class ScanScreen extends ConsumerStatefulWidget {
  final String sessionId;
  const ScanScreen({super.key, required this.sessionId});

  @override
  ConsumerState<ScanScreen> createState() => _ScanScreenState();
}

class _ScanScreenState extends ConsumerState<ScanScreen> {
  final MobileScannerController _qr = MobileScannerController();
  final SoundListener _sound = SoundListener();
  bool _soundActive = false;
  bool _soundFailed = false;
  bool _permissionsGranted = false;
  Timer? _elapsedTimer;
  int _elapsedSeconds = 0;
  bool _hapticFired = false;

  @override
  void initState() {
    super.initState();
    _requestPermissions();
  }

  Future<void> _requestPermissions() async {
    final cam = await Permission.camera.request();
    final mic = await Permission.microphone.request();
    if (!mounted) return;
    if (cam.isGranted && mic.isGranted) {
      setState(() => _permissionsGranted = true);
      _startSound();
    } else {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
              content: Text('Camera and microphone permissions are required.')),
        );
      }
    }
  }

  void _startSound() {
    _sound.start((token) {
      if (!mounted) return;
      ref.read(scanProvider(widget.sessionId).notifier).onSoundDecoded(token);
    }).then((_) {
      if (mounted) setState(() => _soundActive = true);
    }).catchError((Object e) {
      if (!mounted) return;
      setState(() => _soundFailed = true);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Microphone error: $e')),
      );
    });
  }

  void _startElapsedTimer(DateTime startAt) {
    _elapsedTimer?.cancel();
    _elapsedSeconds = DateTime.now().difference(startAt).inSeconds;
    _elapsedTimer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (mounted) setState(() => _elapsedSeconds++);
    });
  }

  String _formatElapsed(int secs) {
    final h = secs ~/ 3600;
    final m = (secs % 3600) ~/ 60;
    final s = secs % 60;
    if (h > 0) {
      return '${h.toString().padLeft(2, '0')}:${m.toString().padLeft(2, '0')}:${s.toString().padLeft(2, '0')}';
    }
    return '${m.toString().padLeft(2, '0')}:${s.toString().padLeft(2, '0')}';
  }

  @override
  void dispose() {
    _qr.dispose();
    _sound.dispose();
    _elapsedTimer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final state = ref.watch(scanProvider(widget.sessionId));

    // Start elapsed timer when session start time is known
    if (state.sessionStartAt != null && _elapsedTimer == null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        _startElapsedTimer(state.sessionStartAt!);
      });
    }

    // Fire haptic on result/error (once)
    if (!_hapticFired) {
      if (state.result != null) {
        _hapticFired = true;
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (state.result!.status == 'PRESENT') {
            HapticFeedback.heavyImpact();
          } else {
            HapticFeedback.vibrate();
          }
        });
      } else if (state.error != null) {
        _hapticFired = true;
        WidgetsBinding.instance.addPostFrameCallback((_) {
          HapticFeedback.mediumImpact();
        });
      }
    }

    ref.listen<ScanState>(scanProvider(widget.sessionId), (_, next) {
      if (next.result != null || next.error != null) {
        _qr.stop();
        _elapsedTimer?.cancel();
      }
    });

    return Scaffold(
      backgroundColor: Colors.black,
      appBar: AppBar(
        backgroundColor: Colors.black,
        foregroundColor: Colors.white,
        title: Text(l10n.markAttendance),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
      ),
      body: Stack(
        children: [
          // Camera viewfinder
          if (_permissionsGranted &&
              state.result == null &&
              state.error == null)
            MobileScanner(
              controller: _qr,
              onDetect: (capture) {
                final code = capture.barcodes.firstOrNull?.rawValue;
                if (code != null) {
                  ref
                      .read(scanProvider(widget.sessionId).notifier)
                      .onQrDetected(code);
                }
              },
            ),

          // Elapsed timer top overlay
          if (state.result == null && state.error == null && _elapsedTimer != null)
            Positioned(
              top: 12,
              left: 0,
              right: 0,
              child: Center(
                child: _ElapsedBadge(
                  elapsed: _formatElapsed(_elapsedSeconds),
                  isLong: _elapsedSeconds > 45 * 60,
                ),
              ),
            ),

          // Result overlay
          if (state.result != null)
            _ResultOverlay(
                result: state.result!, onDone: () => context.pop(), l10n: l10n),

          // Error overlay
          if (state.error != null)
            _ErrorOverlay(
                message: state.error!,
                onDone: () => context.pop(),
                l10n: l10n),

          // Bottom status bar
          if (state.result == null && state.error == null)
            Positioned(
              bottom: 0,
              left: 0,
              right: 0,
              child: _StatusBar(
                qrDetected: state.qrPayload != null,
                soundDetected: state.soundToken != null,
                soundActive: _soundActive,
                soundFailed: _soundFailed,
                submitting: state.submitting,
                l10n: l10n,
              ),
            ),

          // Submitting overlay
          if (state.submitting)
            Container(
              color: Colors.black54,
              child: Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const CircularProgressIndicator(color: Colors.white),
                    const SizedBox(height: 16),
                    Text(l10n.submitting,
                        style: const TextStyle(color: Colors.white)),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _ElapsedBadge extends StatelessWidget {
  final String elapsed;
  final bool isLong;

  const _ElapsedBadge({required this.elapsed, required this.isLong});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
      decoration: BoxDecoration(
        color: isLong
            ? Colors.amber.withValues(alpha: 0.85)
            : Colors.black54,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(
          color: isLong ? Colors.amber : Colors.white24,
        ),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.timer_outlined,
              size: 14,
              color: isLong ? Colors.black87 : Colors.white70),
          const SizedBox(width: 6),
          Text(elapsed,
              style: TextStyle(
                  color: isLong ? Colors.black87 : Colors.white,
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                  fontFeatures: const [FontFeature.tabularFigures()])),
        ],
      ),
    );
  }
}

class _StatusBar extends StatelessWidget {
  final bool qrDetected;
  final bool soundDetected;
  final bool soundActive;
  final bool soundFailed;
  final bool submitting;
  final AppLocalizations l10n;

  const _StatusBar({
    required this.qrDetected,
    required this.soundDetected,
    required this.soundActive,
    required this.soundFailed,
    required this.submitting,
    required this.l10n,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      color: Colors.black87,
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 20),
      child: SafeArea(
        top: false,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              l10n.scanInstruction,
              style: const TextStyle(color: Colors.white70, fontSize: 13),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 16),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceEvenly,
              children: [
                _Indicator(
                  label: l10n.qrCode,
                  icon: Icons.qr_code,
                  active: qrDetected,
                ),
                _Indicator(
                  label: soundFailed
                      ? l10n.micError
                      : (soundActive ? l10n.ultrasound : l10n.micLoading),
                  icon: Icons.graphic_eq,
                  active: soundDetected,
                  loading: !soundActive && !soundFailed,
                  failed: soundFailed,
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _Indicator extends StatelessWidget {
  final String label;
  final IconData icon;
  final bool active;
  final bool loading;
  final bool failed;

  const _Indicator({
    required this.label,
    required this.icon,
    required this.active,
    this.loading = false,
    this.failed = false,
  });

  @override
  Widget build(BuildContext context) {
    final color = active
        ? Colors.greenAccent
        : (failed
            ? Colors.redAccent
            : (loading ? Colors.amber : Colors.white38));
    return Column(
      children: [
        Icon(icon, color: color, size: 32),
        const SizedBox(height: 4),
        Text(label, style: TextStyle(color: color, fontSize: 12)),
        const SizedBox(height: 2),
        Icon(
          active ? Icons.check_circle : Icons.radio_button_unchecked,
          color: color,
          size: 14,
        ),
      ],
    );
  }
}

class _ResultOverlay extends StatelessWidget {
  final SubmitResult result;
  final VoidCallback onDone;
  final AppLocalizations l10n;

  const _ResultOverlay(
      {required this.result, required this.onDone, required this.l10n});

  @override
  Widget build(BuildContext context) {
    final isPresent = result.status == 'PRESENT';
    final color = isPresent ? Colors.green : Colors.orange;
    final icon = isPresent ? Icons.check_circle : Icons.warning_amber_rounded;
    final title = isPresent ? l10n.attendanceRecorded : l10n.attendanceFlagged;
    final subtitle =
        isPresent ? l10n.markedPresent : (result.reason ?? l10n.flaggedReview);

    return Container(
      decoration: isPresent
          ? const BoxDecoration(
              gradient: RadialGradient(
                center: Alignment.center,
                radius: 1.2,
                colors: [Color(0xFF0D3D1A), Colors.black],
              ),
            )
          : const BoxDecoration(color: Colors.black),
      child: SafeArea(
        child: Center(
          child: Padding(
            padding: const EdgeInsets.all(32),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(icon, color: color, size: 80)
                    .animate()
                    .scale(
                      begin: const Offset(0.2, 0.2),
                      duration: 500.ms,
                      curve: Curves.elasticOut,
                    )
                    .fadeIn(),
                const SizedBox(height: 24),
                Text(title,
                    style: TextStyle(
                        color: color,
                        fontSize: 24,
                        fontWeight: FontWeight.bold))
                    .animate()
                    .fadeIn(delay: 200.ms)
                    .slideY(begin: 0.3, duration: 300.ms),
                const SizedBox(height: 12),
                Text(subtitle,
                    style:
                        const TextStyle(color: Colors.white70, fontSize: 15),
                    textAlign: TextAlign.center)
                    .animate()
                    .fadeIn(delay: 300.ms),
                const SizedBox(height: 24),
                _ScoreRow(result: result, l10n: l10n)
                    .animate()
                    .fadeIn(delay: 400.ms),
                const SizedBox(height: 40),
                FilledButton(
                  onPressed: onDone,
                  style: FilledButton.styleFrom(
                    backgroundColor: color,
                    padding: const EdgeInsets.symmetric(
                        horizontal: 48, vertical: 14),
                  ),
                  child: Text(l10n.done,
                      style: const TextStyle(fontSize: 16)),
                ).animate().fadeIn(delay: 500.ms),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _ScoreRow extends StatelessWidget {
  final SubmitResult result;
  final AppLocalizations l10n;
  const _ScoreRow({required this.result, required this.l10n});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        _ScorePill(l10n.qrCode, result.qrValid),
        const SizedBox(width: 8),
        _ScorePill(l10n.ultrasound, result.soundValid),
        const SizedBox(width: 8),
        Container(
          padding:
              const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
          decoration: BoxDecoration(
            color: Colors.white12,
            borderRadius: BorderRadius.circular(20),
          ),
          child: Text(l10n.scoreLabel(result.verificationScore),
              style: const TextStyle(
                  color: Colors.white,
                  fontWeight: FontWeight.bold,
                  fontSize: 13)),
        ),
      ],
    );
  }
}

class _ScorePill extends StatelessWidget {
  final String label;
  final bool valid;
  const _ScorePill(this.label, this.valid);

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: valid
            ? Colors.green.withValues(alpha: 0.2)
            : Colors.red.withValues(alpha: 0.2),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(
            color: valid ? Colors.greenAccent : Colors.redAccent),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(valid ? Icons.check : Icons.close,
              size: 12,
              color: valid ? Colors.greenAccent : Colors.redAccent),
          const SizedBox(width: 4),
          Text(label,
              style: TextStyle(
                  fontSize: 11,
                  color: valid ? Colors.greenAccent : Colors.redAccent)),
        ],
      ),
    );
  }
}

class _ErrorOverlay extends StatelessWidget {
  final String message;
  final VoidCallback onDone;
  final AppLocalizations l10n;

  const _ErrorOverlay(
      {required this.message, required this.onDone, required this.l10n});

  @override
  Widget build(BuildContext context) {
    return Container(
      color: Colors.black,
      child: SafeArea(
        child: Center(
          child: Padding(
            padding: const EdgeInsets.all(32),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(Icons.error_outline, color: Colors.red, size: 80)
                    .animate()
                    .scale(
                      begin: const Offset(0.3, 0.3),
                      duration: 400.ms,
                      curve: Curves.elasticOut,
                    )
                    .fadeIn(),
                const SizedBox(height: 24),
                Text(l10n.submissionFailed,
                    style: const TextStyle(
                        color: Colors.red,
                        fontSize: 22,
                        fontWeight: FontWeight.bold))
                    .animate()
                    .fadeIn(delay: 200.ms)
                    .slideY(begin: 0.3, duration: 300.ms),
                const SizedBox(height: 12),
                Text(message,
                    style: const TextStyle(
                        color: Colors.white70, fontSize: 15),
                    textAlign: TextAlign.center)
                    .animate()
                    .fadeIn(delay: 300.ms),
                const SizedBox(height: 40),
                OutlinedButton(
                  onPressed: onDone,
                  style: OutlinedButton.styleFrom(
                    foregroundColor: Colors.white,
                    side: const BorderSide(color: Colors.white30),
                    padding: const EdgeInsets.symmetric(
                        horizontal: 48, vertical: 14),
                  ),
                  child: Text(l10n.goBack,
                      style: const TextStyle(fontSize: 16)),
                ).animate().fadeIn(delay: 400.ms),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
