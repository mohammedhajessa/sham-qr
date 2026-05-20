import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:smartattend/l10n/app_localizations.dart';
import 'package:go_router/go_router.dart';
import 'package:percent_indicator/percent_indicator.dart';
import '../auth/auth_provider.dart';
import 'groups_provider.dart';

class GroupsScreen extends ConsumerWidget {
  const GroupsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final user = ref.watch(authProvider).user;
    final groups = ref.watch(groupsProvider);
    final scheme = Theme.of(context).colorScheme;
    final now = DateTime.now();

    return Scaffold(
      body: CustomScrollView(
        slivers: [
          SliverAppBar(
            expandedHeight: 120,
            pinned: true,
            flexibleSpace: FlexibleSpaceBar(
              background: Container(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [const Color(0xFF1B3A5C), const Color(0xFF8B6A3E)],
                  ),
                ),
                padding: const EdgeInsetsDirectional.fromSTEB(20, 0, 20, 16),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.end,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      l10n.greeting(user?.fullName.split(' ').first ?? ''),
                      style: const TextStyle(
                          color: Colors.white,
                          fontSize: 20,
                          fontWeight: FontWeight.bold),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      _formatDate(now),
                      style: TextStyle(
                          color: Colors.white.withValues(alpha: 0.8),
                          fontSize: 13),
                    ),
                  ],
                ),
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: groups.when(
              loading: () => const SizedBox(
                  height: 300,
                  child: Center(child: CircularProgressIndicator())),
              error: (e, _) => _ErrorView(
                  message: e.toString(),
                  onRetry: () => ref.invalidate(groupsProvider)),
              data: (data) {
                final list = data.groups;
                return Column(
                  children: [
                    if (data.cached)
                      _CacheBanner(cachedAt: data.cachedAt),
                    if (list.isEmpty)
                      SizedBox(
                        height: 300,
                        child: Center(
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(Icons.school_outlined,
                                  size: 64,
                                  color: scheme.onSurfaceVariant.withValues(
                                      alpha: 0.4)),
                              const SizedBox(height: 16),
                              Text(l10n.noGroups,
                                  style: TextStyle(
                                      color: scheme.onSurfaceVariant)),
                            ],
                          ),
                        ),
                      )
                    else
                      RefreshIndicator(
                        onRefresh: () async => ref.invalidate(groupsProvider),
                        child: ListView.separated(
                          physics: const NeverScrollableScrollPhysics(),
                          shrinkWrap: true,
                          padding: const EdgeInsets.all(16),
                          itemCount: list.length,
                          separatorBuilder: (_, i) => const SizedBox(height: 10),
                          itemBuilder: (ctx, i) => _GroupCard(group: list[i])
                              .animate(delay: Duration(milliseconds: i * 80))
                              .fadeIn(duration: 300.ms)
                              .slideY(begin: 0.2, end: 0, duration: 300.ms),
                        ),
                      ),
                  ],
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  String _formatDate(DateTime dt) {
    const months = [
      '', 'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
      'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
    ];
    return '${dt.day} ${months[dt.month]} ${dt.year}';
  }
}

class _CacheBanner extends StatelessWidget {
  final DateTime? cachedAt;
  const _CacheBanner({this.cachedAt});

  @override
  Widget build(BuildContext context) {
    final timeStr = cachedAt != null
        ? '${cachedAt!.hour.toString().padLeft(2, '0')}:${cachedAt!.minute.toString().padLeft(2, '0')}'
        : '';
    return Container(
      width: double.infinity,
      color: Colors.amber.shade100,
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      child: Row(
        children: [
          Icon(Icons.wifi_off, size: 16, color: Colors.amber.shade800),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              'بيانات محفوظة مؤقتاً${timeStr.isNotEmpty ? ' · آخر تحديث: $timeStr' : ''}',
              style: TextStyle(
                  fontSize: 12,
                  color: Colors.amber.shade900,
                  fontWeight: FontWeight.w500),
            ),
          ),
        ],
      ),
    );
  }
}

class _GroupCard extends ConsumerWidget {
  final GroupSummary group;
  const _GroupCard({required this.group});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final pct = group.attendancePercent;
    final scheme = Theme.of(context).colorScheme;

    final Color progressColor = pct >= 75
        ? const Color(0xFF22C55E)
        : pct >= 50
            ? const Color(0xFFF59E0B)
            : const Color(0xFFEF4444);

    return Card(
      child: InkWell(
        borderRadius: BorderRadius.circular(12),
        onTap: () => _checkAndNavigate(context, ref),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: scheme.primaryContainer,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Icon(Icons.class_outlined,
                        color: scheme.primary, size: 22),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(group.name,
                            style: const TextStyle(
                                fontWeight: FontWeight.bold, fontSize: 15)),
                        const SizedBox(height: 2),
                        Text(
                          l10n.teacher(group.teacher),
                          style: TextStyle(
                              color: scheme.onSurfaceVariant, fontSize: 12),
                        ),
                      ],
                    ),
                  ),
                  if (group.courseCode != null)
                    Container(
                      margin: const EdgeInsets.only(right: 6),
                      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                      decoration: BoxDecoration(
                        color: scheme.secondaryContainer,
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Text(
                        group.courseCode!,
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.bold,
                          color: scheme.onSecondaryContainer,
                        ),
                      ),
                    ),
                  Container(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: progressColor.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(
                          color: progressColor.withValues(alpha: 0.4)),
                    ),
                    child: Text(
                      '$pct%',
                      style: TextStyle(
                          color: progressColor,
                          fontWeight: FontWeight.bold,
                          fontSize: 13),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              LinearPercentIndicator(
                percent: (pct / 100).clamp(0.0, 1.0),
                lineHeight: 8,
                barRadius: const Radius.circular(4),
                backgroundColor: scheme.surfaceContainerHighest,
                progressColor: progressColor,
                padding: EdgeInsets.zero,
                animation: true,
                animationDuration: 600,
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: Text(
                      l10n.sessionsAttended(group.attended, group.totalSessions),
                      style: TextStyle(fontSize: 12, color: scheme.onSurfaceVariant),
                    ),
                  ),
                  if (group.groupType != null || group.groupNumber != null) ...[
                    if (group.groupType != null)
                      _TypePill(type: group.groupType!),
                    if (group.groupType != null && group.groupNumber != null)
                      const SizedBox(width: 4),
                    if (group.groupNumber != null)
                      _NumberBadge(number: group.groupNumber!),
                  ],
                ],
              ),
              if (group.schedules.isNotEmpty) ...[
                const SizedBox(height: 6),
                Wrap(
                  spacing: 6,
                  runSpacing: 4,
                  children: group.schedules.map((s) {
                    final dayLabel = _GroupCard._dayLabel(s.dayOfWeek);
                    return Container(
                      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                      decoration: BoxDecoration(
                        color: scheme.surfaceContainerHighest,
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Text(
                        '$dayLabel ${s.startTime}–${s.endTime}',
                        style: TextStyle(fontSize: 10, color: scheme.onSurfaceVariant),
                      ),
                    );
                  }).toList(),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }

  static String _dayLabel(String day) => const {
        'SAT': 'السبت',
        'SUN': 'الأحد',
        'MON': 'الاثنين',
        'TUE': 'الثلاثاء',
        'WED': 'الأربعاء',
        'THU': 'الخميس',
        'FRI': 'الجمعة',
      }[day] ??
      day;

  Future<void> _checkAndNavigate(
      BuildContext context, WidgetRef ref) async {
    final session =
        await ref.read(activeSessionProvider(group.groupId).future);
    if (!context.mounted) return;
    if (session == null) {
      final l10n = AppLocalizations.of(context);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(l10n.noActiveSession)),
      );
      return;
    }
    context.push('/scan/${session.id}');
  }
}

class _TypePill extends StatelessWidget {
  final String type;
  const _TypePill({required this.type});

  @override
  Widget build(BuildContext context) {
    final isTheoretical = type.toLowerCase() == 'theoretical';
    final label = isTheoretical ? 'نظري' : 'عملي';
    final color = isTheoretical ? const Color(0xFF3B82F6) : const Color(0xFF8B5CF6);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: color.withValues(alpha: 0.4)),
      ),
      child: Text(label, style: TextStyle(fontSize: 10, color: color, fontWeight: FontWeight.bold)),
    );
  }
}

class _NumberBadge extends StatelessWidget {
  final String number;
  const _NumberBadge({required this.number});

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
      decoration: BoxDecoration(
        color: scheme.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(6),
      ),
      child: Text('مج $number', style: TextStyle(fontSize: 10, color: scheme.onSurfaceVariant, fontWeight: FontWeight.bold)),
    );
  }
}

class _ErrorView extends StatelessWidget {
  final String message;
  final VoidCallback onRetry;
  const _ErrorView({required this.message, required this.onRetry});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return SizedBox(
      height: 300,
      child: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.error_outline, size: 48, color: Colors.red),
            const SizedBox(height: 12),
            Text(message,
                style: const TextStyle(fontSize: 12, color: Colors.grey),
                textAlign: TextAlign.center),
            const SizedBox(height: 16),
            OutlinedButton.icon(
              icon: const Icon(Icons.refresh),
              label: Text(l10n.retry),
              onPressed: onRetry,
            ),
          ],
        ),
      ),
    );
  }
}
