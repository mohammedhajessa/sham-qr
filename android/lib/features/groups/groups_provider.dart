import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../auth/auth_provider.dart';
import '../../core/cache_service.dart';

class GroupSchedule {
  final String id;
  final String dayOfWeek;
  final String startTime;
  final String endTime;

  const GroupSchedule({
    required this.id,
    required this.dayOfWeek,
    required this.startTime,
    required this.endTime,
  });

  factory GroupSchedule.fromJson(Map<String, dynamic> j) => GroupSchedule(
        id: j['id'] as String,
        dayOfWeek: j['dayOfWeek'] as String,
        startTime: j['startTime'] as String,
        endTime: j['endTime'] as String,
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'dayOfWeek': dayOfWeek,
        'startTime': startTime,
        'endTime': endTime,
      };
}

class GroupSummary {
  final String groupId;
  final String name;
  final String teacher;
  final String? groupType;
  final String? groupNumber;
  final String? courseName;
  final String? courseCode;
  final List<GroupSchedule> schedules;
  final int totalSessions;
  final int attended;
  final int attendancePercent;

  GroupSummary({
    required this.groupId,
    required this.name,
    required this.teacher,
    this.groupType,
    this.groupNumber,
    this.courseName,
    this.courseCode,
    required this.schedules,
    required this.totalSessions,
    required this.attended,
    required this.attendancePercent,
  });

  factory GroupSummary.fromJson(Map<String, dynamic> j) => GroupSummary(
        groupId: j['groupId'] as String,
        name: j['name'] as String,
        teacher: j['teacher'] as String,
        groupType: j['groupType'] as String?,
        groupNumber: j['groupNumber'] as String?,
        courseName: j['courseName'] as String?,
        courseCode: j['courseCode'] as String?,
        schedules: (j['schedules'] as List<dynamic>? ?? [])
            .cast<Map<String, dynamic>>()
            .map(GroupSchedule.fromJson)
            .toList(),
        totalSessions: (j['totalSessions'] as num).toInt(),
        attended: (j['attended'] as num).toInt(),
        attendancePercent: (j['attendancePercent'] as num).toInt(),
      );
}

class ActiveSession {
  final String id;
  final String startAt;
  final String classroomId;

  ActiveSession(
      {required this.id, required this.startAt, required this.classroomId});

  factory ActiveSession.fromJson(Map<String, dynamic> j) => ActiveSession(
        id: j['id'] as String,
        startAt: j['startAt'] as String,
        classroomId: j['classroomId'] as String,
      );
}

class GroupsData {
  final List<GroupSummary> groups;
  final bool cached;
  final DateTime? cachedAt;

  const GroupsData({required this.groups, this.cached = false, this.cachedAt});
}

final groupsProvider = FutureProvider.autoDispose<GroupsData>((ref) async {
  final api = ref.read(apiClientProvider);
  try {
    final raw = await api.get('/me/groups') as List<dynamic>;
    final groups = raw
        .cast<Map<String, dynamic>>()
        .map(GroupSummary.fromJson)
        .toList();
    await CacheService.saveGroups(groups);
    return GroupsData(groups: groups);
  } catch (_) {
    final cached = await CacheService.loadGroups();
    if (cached != null) {
      final cachedAt = await CacheService.groupsLastUpdated();
      return GroupsData(groups: cached, cached: true, cachedAt: cachedAt);
    }
    rethrow;
  }
});

final activeSessionProvider =
    FutureProvider.autoDispose.family<ActiveSession?, String>((ref, groupId) async {
  final api = ref.read(apiClientProvider);
  final raw = await api.get('/me/active-session/$groupId');
  if (raw == null) return null;
  return ActiveSession.fromJson(raw as Map<String, dynamic>);
});
