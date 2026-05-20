import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/api.dart';
import '../../core/device_fp.dart';
import '../auth/auth_provider.dart';

class ScanState {
  final String? qrPayload;
  final String? soundToken;
  final bool submitting;
  final SubmitResult? result;
  final String? error;
  final DateTime? sessionStartAt;

  const ScanState({
    this.qrPayload,
    this.soundToken,
    this.submitting = false,
    this.result,
    this.error,
    this.sessionStartAt,
  });

  ScanState copyWith({
    String? qrPayload,
    String? soundToken,
    bool? submitting,
    SubmitResult? result,
    String? error,
    bool clearResult = false,
    DateTime? sessionStartAt,
  }) {
    return ScanState(
      qrPayload: qrPayload ?? this.qrPayload,
      soundToken: soundToken ?? this.soundToken,
      submitting: submitting ?? this.submitting,
      result: clearResult ? null : (result ?? this.result),
      error: error ?? this.error,
      sessionStartAt: sessionStartAt ?? this.sessionStartAt,
    );
  }
}

class SubmitResult {
  final String status; // PRESENT | FLAGGED
  final int verificationScore;
  final bool qrValid;
  final bool soundValid;
  final bool geofenceValid;
  final String? reason;

  SubmitResult({
    required this.status,
    required this.verificationScore,
    required this.qrValid,
    required this.soundValid,
    required this.geofenceValid,
    this.reason,
  });

  factory SubmitResult.fromJson(Map<String, dynamic> j) => SubmitResult(
        status: j['status'] as String,
        verificationScore: (j['verificationScore'] as num).toInt(),
        qrValid: j['qrValid'] as bool,
        soundValid: j['soundValid'] as bool,
        geofenceValid: j['geofenceValid'] as bool,
        reason: j['reason'] as String?,
      );
}

class ScanNotifier extends StateNotifier<ScanState> {
  final String sessionId;
  final ApiClient _api;
  Timer? _soundTimeout;

  ScanNotifier(this.sessionId, this._api) : super(const ScanState()) {
    _loadSessionInfo();
  }

  Future<void> _loadSessionInfo() async {
    try {
      final data = await _api.get('/sessions/$sessionId') as Map<String, dynamic>?;
      if (data != null && data['startAt'] != null) {
        final startAt = DateTime.tryParse(data['startAt'] as String);
        if (startAt != null) {
          state = state.copyWith(sessionStartAt: startAt);
        }
      }
    } catch (_) {
      // Non-critical — elapsed timer just won't show
    }
  }

  void onQrDetected(String rawValue) {
    if (state.result != null || state.submitting || state.error != null) return;
    if (!rawValue.contains('.')) return;
    state = state.copyWith(qrPayload: rawValue);
    if (state.soundToken != null) {
      _submit();
    } else {
      _soundTimeout?.cancel();
      _soundTimeout = Timer(const Duration(seconds: 5), _submit);
    }
  }

  void onSoundDecoded(String token) {
    if (state.result != null || state.submitting || state.error != null) return;
    _soundTimeout?.cancel();
    state = state.copyWith(soundToken: token);
    if (state.qrPayload != null) {
      _submit();
    }
  }

  Future<void> _submit() async {
    final qr = state.qrPayload;
    if (qr == null) return;
    if (state.submitting) return;

    state = state.copyWith(submitting: true);
    try {
      final fp = await deviceFingerprint();
      final body = <String, dynamic>{
        'sessionId': sessionId,
        'qrPayload': qr,
        'deviceFingerprint': fp,
      };
      if (state.soundToken != null) body['soundToken'] = state.soundToken;
      final data =
          await _api.post('/attendance/submit', data: body) as Map<String, dynamic>;
      state = state.copyWith(
        submitting: false,
        result: SubmitResult.fromJson(data),
      );
    } on Exception catch (e) {
      String message = 'فشل الإرسال.';
      final str = e.toString();
      if (str.contains('DUPLICATE')) {
        message = 'تم تسجيل حضورك مسبقاً.';
      } else if (str.contains('QR_INVALID')) {
        message = 'انتهت صلاحية رمز QR. اطلب من المدرس التحديث.';
      } else if (str.contains('DEVICE_MISMATCH')) {
        message = 'خطأ في الجهاز. تواصل مع المدرس.';
      } else if (str.contains('NOT_ENROLLED')) {
        message = 'أنت غير مسجل في هذه المجموعة.';
      } else if (str.contains('SESSION_INACTIVE')) {
        message = 'انتهت الجلسة.';
      } else if (str.contains('AUTH_REPLAY')) {
        message = 'الرمز مستخدم. انتظر النافذة التالية.';
      }
      state = state.copyWith(submitting: false, error: message);
    }
  }

  @override
  void dispose() {
    _soundTimeout?.cancel();
    super.dispose();
  }
}

final scanProvider = StateNotifierProvider.autoDispose
    .family<ScanNotifier, ScanState, String>((ref, sessionId) {
  final api = ref.read(apiClientProvider);
  return ScanNotifier(sessionId, api);
});
