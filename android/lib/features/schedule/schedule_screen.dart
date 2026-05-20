import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../groups/groups_provider.dart';

const _kDays = ['SAT', 'SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI'];

const _kDayLabels = {
  'SAT': 'السبت',
  'SUN': 'الأحد',
  'MON': 'الاثنين',
  'TUE': 'الثلاثاء',
  'WED': 'الأربعاء',
  'THU': 'الخميس',
  'FRI': 'الجمعة',
};

// One color per course slot (cycling)
const _kColors = [
  Color(0xFF1B3A5C),
  Color(0xFF7C3AED),
  Color(0xFF059669),
  Color(0xFFD97706),
  Color(0xFFDC2626),
  Color(0xFF0284C7),
  Color(0xFF9D174D),
  Color(0xFF065F46),
];

class ScheduleScreen extends ConsumerStatefulWidget {
  const ScheduleScreen({super.key});

  @override
  ConsumerState<ScheduleScreen> createState() => _ScheduleScreenState();
}

class _ScheduleScreenState extends ConsumerState<ScheduleScreen>
    with SingleTickerProviderStateMixin {
  late final TabController _tabs;
  late int _initialDay;

  @override
  void initState() {
    super.initState();
    // Show today's tab first (SAT=6, SUN=7→0, MON=1, TUE=2, WED=3, THU=4, FRI=5)
    final weekday = DateTime.now().weekday; // Mon=1…Sun=7
    const dartToDay = {
      6: 'SAT', 7: 'SUN', 1: 'MON', 2: 'TUE', 3: 'WED', 4: 'THU', 5: 'FRI',
    };
    final todayKey = dartToDay[weekday] ?? 'SAT';
    final idx = _kDays.indexOf(todayKey);
    _initialDay = idx < 0 ? 0 : idx;
    _tabs = TabController(length: _kDays.length, vsync: this, initialIndex: _initialDay);
  }

  @override
  void dispose() {
    _tabs.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final groups = ref.watch(groupsProvider);
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      body: NestedScrollView(
        headerSliverBuilder: (ctx, _) => [
          SliverAppBar(
            expandedHeight: 110,
            pinned: true,
            flexibleSpace: FlexibleSpaceBar(
              background: Container(
                decoration: const BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [Color(0xFF1B3A5C), Color(0xFF8B6A3E)],
                  ),
                ),
                padding: const EdgeInsetsDirectional.fromSTEB(20, 0, 20, 56),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.end,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'الجدول الأسبوعي',
                      style: TextStyle(
                          color: Colors.white,
                          fontSize: 20,
                          fontWeight: FontWeight.bold),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      'مواعيد المحاضرات والدروس',
                      style: TextStyle(
                          color: Colors.white.withValues(alpha: 0.75),
                          fontSize: 12),
                    ),
                  ],
                ),
              ),
            ),
            bottom: TabBar(
              controller: _tabs,
              isScrollable: true,
              tabAlignment: TabAlignment.start,
              indicatorColor: Colors.white,
              indicatorWeight: 3,
              labelColor: Colors.white,
              unselectedLabelColor: Colors.white60,
              labelStyle: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
              unselectedLabelStyle: const TextStyle(fontSize: 12),
              padding: const EdgeInsets.only(bottom: 4),
              tabs: _kDays.map((d) {
                final isToday = d == _todayKey();
                return Tab(
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(_kDayLabels[d] ?? d),
                      if (isToday) ...[
                        const SizedBox(width: 4),
                        Container(
                          width: 6, height: 6,
                          decoration: const BoxDecoration(
                            color: Color(0xFFFBBF24),
                            shape: BoxShape.circle,
                          ),
                        ),
                      ],
                    ],
                  ),
                );
              }).toList(),
            ),
          ),
        ],
        body: groups.when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (e, _) => _ErrorView(
              message: e.toString(),
              onRetry: () => ref.invalidate(groupsProvider)),
          data: (data) {
            // Build color map: groupId → color
            final colorMap = <String, Color>{};
            for (var i = 0; i < data.groups.length; i++) {
              colorMap[data.groups[i].groupId] = _kColors[i % _kColors.length];
            }

            return TabBarView(
              controller: _tabs,
              children: _kDays.map((day) {
                // Collect all slots for this day across all groups
                final slots = <_DaySlot>[];
                for (final g in data.groups) {
                  for (final s in g.schedules) {
                    if (s.dayOfWeek == day) {
                      slots.add(_DaySlot(group: g, schedule: s,
                          color: colorMap[g.groupId] ?? _kColors[0]));
                    }
                  }
                }
                slots.sort((a, b) => a.schedule.startTime.compareTo(b.schedule.startTime));

                return RefreshIndicator(
                  onRefresh: () async => ref.invalidate(groupsProvider),
                  child: slots.isEmpty
                      ? ListView(
                          children: [
                            SizedBox(
                              height: 340,
                              child: Center(
                                child: Column(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Icon(Icons.event_available_outlined,
                                        size: 56,
                                        color: scheme.onSurfaceVariant.withValues(alpha: 0.35)),
                                    const SizedBox(height: 14),
                                    Text('لا توجد محاضرات هذا اليوم',
                                        style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 14)),
                                  ],
                                ),
                              ),
                            ),
                          ],
                        )
                      : ListView.separated(
                          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
                          itemCount: slots.length,
                          separatorBuilder: (ctx2, i2) => const SizedBox(height: 12),
                          itemBuilder: (ctx, i) => _SlotCard(slot: slots[i]),
                        ),
                );
              }).toList(),
            );
          },
        ),
      ),
    );
  }

  String _todayKey() {
    const dartToDay = {
      6: 'SAT', 7: 'SUN', 1: 'MON', 2: 'TUE', 3: 'WED', 4: 'THU', 5: 'FRI',
    };
    return dartToDay[DateTime.now().weekday] ?? 'SAT';
  }
}

class _DaySlot {
  final GroupSummary group;
  final GroupSchedule schedule;
  final Color color;
  const _DaySlot({required this.group, required this.schedule, required this.color});
}

class _SlotCard extends StatelessWidget {
  final _DaySlot slot;
  const _SlotCard({required this.slot});

  @override
  Widget build(BuildContext context) {
    final g = slot.group;
    final s = slot.schedule;
    final scheme = Theme.of(context).colorScheme;
    final color = slot.color;
    final start = _formatTime(s.startTime);
    final end   = _formatTime(s.endTime);
    final durationMins = _durationMins(s.startTime, s.endTime);

    return Container(
      decoration: BoxDecoration(
        color: scheme.surface,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: scheme.outlineVariant),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: IntrinsicHeight(
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Color bar
            Container(
              width: 5,
              decoration: BoxDecoration(
                color: color,
                borderRadius: const BorderRadius.only(
                  topRight: Radius.circular(14),
                  bottomRight: Radius.circular(14),
                ),
              ),
            ),
            const SizedBox(width: 14),
            // Time column
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 14),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Text(start,
                      style: TextStyle(
                          fontWeight: FontWeight.bold,
                          fontSize: 15,
                          color: color)),
                  Container(
                    width: 1,
                    height: 20,
                    margin: const EdgeInsets.symmetric(vertical: 4),
                    color: color.withValues(alpha: 0.3),
                  ),
                  Text(end,
                      style: TextStyle(
                          fontSize: 13,
                          color: color.withValues(alpha: 0.7))),
                  const SizedBox(height: 4),
                  Text('$durationMins د',
                      style: TextStyle(
                          fontSize: 10,
                          color: scheme.onSurfaceVariant)),
                ],
              ),
            ),
            const SizedBox(width: 14),
            // Divider
            VerticalDivider(width: 1, thickness: 1, color: scheme.outlineVariant),
            const SizedBox(width: 14),
            // Content
            Expanded(
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Course name / group name
                    Text(
                      g.courseName ?? g.name,
                      style: const TextStyle(
                          fontWeight: FontWeight.bold, fontSize: 15),
                    ),
                    if (g.courseName != null && g.courseName != g.name) ...[
                      const SizedBox(height: 2),
                      Text(g.name,
                          style: TextStyle(
                              fontSize: 12, color: scheme.onSurfaceVariant)),
                    ],
                    const SizedBox(height: 6),
                    // Teacher
                    Row(
                      children: [
                        Icon(Icons.person_outline,
                            size: 13, color: scheme.onSurfaceVariant),
                        const SizedBox(width: 4),
                        Expanded(
                          child: Text(g.teacher,
                              style: TextStyle(
                                  fontSize: 12,
                                  color: scheme.onSurfaceVariant)),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    // Tags row
                    Wrap(
                      spacing: 6,
                      runSpacing: 4,
                      children: [
                        if (g.courseCode != null)
                          _Tag(label: g.courseCode!, color: color),
                        if (g.groupType != null)
                          _Tag(
                            label: g.groupType == 'theoretical' ? 'نظري' : 'عملي',
                            color: g.groupType == 'theoretical'
                                ? const Color(0xFF2563EB)
                                : const Color(0xFF7C3AED),
                          ),
                        if (g.groupNumber != null)
                          _Tag(label: 'مج ${g.groupNumber}', color: const Color(0xFF64748B)),
                      ],
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(width: 14),
          ],
        ),
      ),
    );
  }

  String _formatTime(String t) {
    final parts = t.split(':');
    final h = int.tryParse(parts[0]) ?? 0;
    final m = int.tryParse(parts.length > 1 ? parts[1] : '0') ?? 0;
    final ampm = h < 12 ? 'ص' : 'م';
    final displayH = h == 0 ? 12 : (h > 12 ? h - 12 : h);
    return '$displayH:${m.toString().padLeft(2, '0')} $ampm';
  }

  int _durationMins(String start, String end) {
    int toMins(String t) {
      final p = t.split(':');
      return (int.tryParse(p[0]) ?? 0) * 60 + (int.tryParse(p.length > 1 ? p[1] : '0') ?? 0);
    }
    return (toMins(end) - toMins(start)).abs();
  }
}

class _Tag extends StatelessWidget {
  final String label;
  final Color color;
  const _Tag({required this.label, required this.color});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: color.withValues(alpha: 0.35)),
      ),
      child: Text(label,
          style: TextStyle(
              fontSize: 10,
              color: color,
              fontWeight: FontWeight.bold)),
    );
  }
}

class _ErrorView extends StatelessWidget {
  final String message;
  final VoidCallback onRetry;
  const _ErrorView({required this.message, required this.onRetry});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(Icons.error_outline, size: 48, color: Colors.red),
          const SizedBox(height: 12),
          Text(message, style: const TextStyle(fontSize: 12, color: Colors.grey)),
          const SizedBox(height: 16),
          OutlinedButton.icon(
            icon: const Icon(Icons.refresh),
            label: const Text('إعادة المحاولة'),
            onPressed: onRetry,
          ),
        ],
      ),
    );
  }
}
