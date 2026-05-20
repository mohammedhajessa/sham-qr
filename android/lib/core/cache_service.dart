import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import '../features/groups/groups_provider.dart';
import '../features/history/history_provider.dart';

const _kGroups     = 'cache_groups';
const _kHistory    = 'cache_history';
const _kGroupsAt   = 'cache_groups_at';
const _kHistoryAt  = 'cache_history_at';

class CacheService {
  static Future<void> saveGroups(List<GroupSummary> groups) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_kGroups, jsonEncode(groups.map(_groupToJson).toList()));
    await prefs.setString(_kGroupsAt, DateTime.now().toIso8601String());
  }

  static Future<List<GroupSummary>?> loadGroups() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_kGroups);
    if (raw == null) return null;
    return (jsonDecode(raw) as List)
        .cast<Map<String, dynamic>>()
        .map(GroupSummary.fromJson)
        .toList();
  }

  static Future<DateTime?> lastUpdated(String key) async {
    final prefs = await SharedPreferences.getInstance();
    final s = prefs.getString(key);
    if (s == null) return null;
    return DateTime.tryParse(s);
  }

  static Future<DateTime?> groupsLastUpdated() => lastUpdated(_kGroupsAt);

  static Future<void> saveHistory(List<AttendanceRecord> records) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_kHistory, jsonEncode(records.map(_recordToJson).toList()));
    await prefs.setString(_kHistoryAt, DateTime.now().toIso8601String());
  }

  static Future<List<AttendanceRecord>?> loadHistory() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_kHistory);
    if (raw == null) return null;
    return (jsonDecode(raw) as List)
        .cast<Map<String, dynamic>>()
        .map(AttendanceRecord.fromJson)
        .toList();
  }

  static Future<DateTime?> historyLastUpdated() => lastUpdated(_kHistoryAt);

  static Map<String, dynamic> _groupToJson(GroupSummary g) => {
        'groupId': g.groupId,
        'name': g.name,
        'teacher': g.teacher,
        'groupType': g.groupType,
        'groupNumber': g.groupNumber,
        'courseName': g.courseName,
        'courseCode': g.courseCode,
        'schedules': g.schedules.map((s) => s.toJson()).toList(),
        'totalSessions': g.totalSessions,
        'attended': g.attended,
        'attendancePercent': g.attendancePercent,
      };

  static Map<String, dynamic> _recordToJson(AttendanceRecord r) => {
        'id': r.id,
        'sessionId': r.sessionId,
        'group': r.group,
        'classroom': r.classroom,
        'sessionDate': r.sessionDate,
        'submittedAt': r.submittedAt,
        'status': r.status,
        'verificationScore': r.verificationScore,
        'qrValid': r.qrValid,
        'soundValid': r.soundValid,
        'reason': r.reason,
      };
}
