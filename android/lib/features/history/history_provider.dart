import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../auth/auth_provider.dart';
import '../../core/cache_service.dart';

class AttendanceRecord {
  final String id;
  final String sessionId;
  final String group;
  final String classroom;
  final String sessionDate;
  final String submittedAt;
  final String status;
  final int verificationScore;
  final bool qrValid;
  final bool soundValid;
  final String? reason;

  AttendanceRecord({
    required this.id,
    required this.sessionId,
    required this.group,
    required this.classroom,
    required this.sessionDate,
    required this.submittedAt,
    required this.status,
    required this.verificationScore,
    required this.qrValid,
    required this.soundValid,
    this.reason,
  });

  factory AttendanceRecord.fromJson(Map<String, dynamic> j) => AttendanceRecord(
        id: j['id'] as String,
        sessionId: j['sessionId'] as String,
        group: j['group'] as String,
        classroom: j['classroom'] as String,
        sessionDate: j['sessionDate'] as String,
        submittedAt: j['submittedAt'] as String,
        status: j['status'] as String,
        verificationScore: (j['verificationScore'] as num).toInt(),
        qrValid: j['qrValid'] as bool,
        soundValid: j['soundValid'] as bool,
        reason: j['reason'] as String?,
      );
}

class HistoryData {
  final List<AttendanceRecord> records;
  final bool cached;
  final DateTime? cachedAt;

  const HistoryData({required this.records, this.cached = false, this.cachedAt});
}

final historyProvider = FutureProvider.autoDispose<HistoryData>((ref) async {
  final api = ref.read(apiClientProvider);
  try {
    final raw = await api.get('/me/attendance') as List<dynamic>;
    final records = raw
        .cast<Map<String, dynamic>>()
        .map(AttendanceRecord.fromJson)
        .toList();
    await CacheService.saveHistory(records);
    return HistoryData(records: records);
  } catch (_) {
    final cached = await CacheService.loadHistory();
    if (cached != null) {
      final cachedAt = await CacheService.historyLastUpdated();
      return HistoryData(records: cached, cached: true, cachedAt: cachedAt);
    }
    rethrow;
  }
});
