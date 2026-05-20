import 'package:fl_chart/fl_chart.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../groups/groups_provider.dart';
import '../history/history_provider.dart';

class StatsScreen extends ConsumerWidget {
  const StatsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final groupsAsync = ref.watch(groupsProvider);
    final historyAsync = ref.watch(historyProvider);
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(
        title: const Text('الإحصائيات',
            style: TextStyle(fontWeight: FontWeight.bold)),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Risk / success summary card
            groupsAsync.when(
              loading: () => const SizedBox.shrink(),
              error: (e, s) => const SizedBox.shrink(),
              data: (data) => _RiskCard(groups: data.groups, theme: theme),
            ),
            const SizedBox(height: 20),
            // Per-group bar chart
            Text('الحضور لكل مجموعة',
                style: theme.textTheme.titleMedium
                    ?.copyWith(fontWeight: FontWeight.bold)),
            const SizedBox(height: 12),
            groupsAsync.when(
              loading: () =>
                  const Center(child: CircularProgressIndicator()),
              error: (e, _) =>
                  Center(child: Text('خطأ: $e')),
              data: (data) => data.groups.isEmpty
                  ? _emptyState(context, 'لا توجد مجموعات بعد')
                  : _GroupBarChart(groups: data.groups),
            ),
            const SizedBox(height: 28),
            // Monthly trend
            Text('التوجه الشهري',
                style: theme.textTheme.titleMedium
                    ?.copyWith(fontWeight: FontWeight.bold)),
            const SizedBox(height: 12),
            historyAsync.when(
              loading: () =>
                  const Center(child: CircularProgressIndicator()),
              error: (e, _) =>
                  Center(child: Text('خطأ: $e')),
              data: (data) => data.records.isEmpty
                  ? _emptyState(context, 'لا يوجد سجل حضور بعد')
                  : _MonthlyTrendChart(records: data.records),
            ),
          ],
        ),
      ),
    );
  }

  Widget _emptyState(BuildContext context, String msg) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 24),
        child: Center(
          child: Text(msg,
              style: TextStyle(
                  color: Theme.of(context).colorScheme.onSurfaceVariant)),
        ),
      );
}

// ── Risk / success card ──────────────────────────────────────────────────────

class _RiskCard extends StatelessWidget {
  final List<GroupSummary> groups;
  final ThemeData theme;

  const _RiskCard({required this.groups, required this.theme});

  @override
  Widget build(BuildContext context) {
    final atRisk = groups.where((g) => g.attendancePercent < 75).toList();

    if (atRisk.isEmpty) {
      return _card(
        color: Colors.green.shade50,
        border: Colors.green.shade200,
        icon: Icons.check_circle_outline,
        iconColor: Colors.green.shade700,
        text: 'أداء ممتاز! جميع المجموعات بنسبة مقبولة ✓',
        textColor: Colors.green.shade800,
      );
    }

    return Column(
      children: atRisk
          .map((g) => Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: _card(
                  color: Colors.amber.shade50,
                  border: Colors.amber.shade200,
                  icon: Icons.warning_amber_outlined,
                  iconColor: Colors.amber.shade700,
                  text:
                      'تحذير: نسبة حضورك في "${g.name}" أقل من 75% (${g.attendancePercent}%)',
                  textColor: Colors.amber.shade900,
                ),
              ))
          .toList(),
    );
  }

  Widget _card({
    required Color color,
    required Color border,
    required IconData icon,
    required Color iconColor,
    required String text,
    required Color textColor,
  }) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: color,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: border),
      ),
      child: Row(
        children: [
          Icon(icon, color: iconColor, size: 22),
          const SizedBox(width: 10),
          Expanded(
            child: Text(text,
                style: TextStyle(
                    color: textColor,
                    fontSize: 13,
                    fontWeight: FontWeight.w600)),
          ),
        ],
      ),
    );
  }
}

// ── Per-group bar chart ──────────────────────────────────────────────────────

class _GroupBarChart extends StatelessWidget {
  final List<GroupSummary> groups;

  const _GroupBarChart({required this.groups});

  Color _barColor(int pct) {
    if (pct >= 75) return Colors.green.shade400;
    if (pct >= 50) return Colors.amber.shade400;
    return Colors.red.shade400;
  }

  @override
  Widget build(BuildContext context) {
    final bars = groups.asMap().entries.map((e) {
      return BarChartGroupData(
        x: e.key,
        barRods: [
          BarChartRodData(
            toY: e.value.attendancePercent.toDouble(),
            color: _barColor(e.value.attendancePercent),
            width: 22,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(6)),
          ),
        ],
      );
    }).toList();

    return SizedBox(
      height: 220,
      child: BarChart(
        BarChartData(
          maxY: 100,
          barGroups: bars,
          gridData: FlGridData(
            drawVerticalLine: false,
            horizontalInterval: 25,
            getDrawingHorizontalLine: (_) =>
                FlLine(color: Colors.grey.shade200, strokeWidth: 1),
          ),
          borderData: FlBorderData(show: false),
          titlesData: FlTitlesData(
            leftTitles: AxisTitles(
              sideTitles: SideTitles(
                showTitles: true,
                interval: 25,
                reservedSize: 32,
                getTitlesWidget: (v, _) => Text('${v.toInt()}%',
                    style:
                        const TextStyle(fontSize: 10, color: Colors.grey)),
              ),
            ),
            bottomTitles: AxisTitles(
              sideTitles: SideTitles(
                showTitles: true,
                getTitlesWidget: (v, _) {
                  final i = v.toInt();
                  if (i >= groups.length) return const SizedBox.shrink();
                  final name = groups[i].name;
                  final short = name.length > 8 ? '${name.substring(0, 8)}…' : name;
                  return Padding(
                    padding: const EdgeInsets.only(top: 6),
                    child: Text(short,
                        style:
                            const TextStyle(fontSize: 9, color: Colors.grey)),
                  );
                },
              ),
            ),
            topTitles:
                const AxisTitles(sideTitles: SideTitles(showTitles: false)),
            rightTitles:
                const AxisTitles(sideTitles: SideTitles(showTitles: false)),
          ),
          barTouchData: BarTouchData(
            touchTooltipData: BarTouchTooltipData(
              getTooltipItem: (group, groupIdx, rod, rodIdx) {
                final g = groups[group.x];
                return BarTooltipItem(
                  '${g.name}\n${rod.toY.toInt()}%',
                  const TextStyle(
                      color: Colors.white,
                      fontSize: 12,
                      fontWeight: FontWeight.bold),
                );
              },
            ),
          ),
        ),
      ),
    );
  }
}

// ── Monthly trend line chart ─────────────────────────────────────────────────

class _MonthlyTrendChart extends StatelessWidget {
  final List<AttendanceRecord> records;

  const _MonthlyTrendChart({required this.records});

  static const _navy = Color(0xFF1B3A5C);

  @override
  Widget build(BuildContext context) {
    // Build month → {total, present} map for last 6 months
    final now = DateTime.now();
    final months = List.generate(6, (i) {
      final d = DateTime(now.year, now.month - (5 - i));
      return '${d.year}-${d.month.toString().padLeft(2, '0')}';
    });

    final totals = <String, int>{for (final m in months) m: 0};
    final presents = <String, int>{for (final m in months) m: 0};

    for (final r in records) {
      try {
        final d = DateTime.parse(r.sessionDate);
        final key = '${d.year}-${d.month.toString().padLeft(2, '0')}';
        if (totals.containsKey(key)) {
          totals[key] = totals[key]! + 1;
          if (r.status == 'PRESENT') presents[key] = presents[key]! + 1;
        }
      } catch (_) {}
    }

    final spots = months.asMap().entries.map((e) {
      final t = totals[e.value] ?? 0;
      final p = presents[e.value] ?? 0;
      final pct = t == 0 ? 0.0 : (p / t * 100);
      return FlSpot(e.key.toDouble(), pct);
    }).toList();

    final arabicMonths = ['يناير','فبراير','مارس','أبريل','مايو','يونيو',
                          'يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];

    return SizedBox(
      height: 200,
      child: LineChart(
        LineChartData(
          minY: 0,
          maxY: 100,
          gridData: FlGridData(
            drawVerticalLine: false,
            horizontalInterval: 25,
            getDrawingHorizontalLine: (_) =>
                FlLine(color: Colors.grey.shade200, strokeWidth: 1),
          ),
          borderData: FlBorderData(show: false),
          titlesData: FlTitlesData(
            leftTitles: AxisTitles(
              sideTitles: SideTitles(
                showTitles: true,
                interval: 25,
                reservedSize: 32,
                getTitlesWidget: (v, _) => Text('${v.toInt()}%',
                    style:
                        const TextStyle(fontSize: 10, color: Colors.grey)),
              ),
            ),
            bottomTitles: AxisTitles(
              sideTitles: SideTitles(
                showTitles: true,
                getTitlesWidget: (v, _) {
                  final i = v.toInt();
                  if (i >= months.length) return const SizedBox.shrink();
                  final parts = months[i].split('-');
                  final monthNum = int.tryParse(parts[1]) ?? 1;
                  return Padding(
                    padding: const EdgeInsets.only(top: 6),
                    child: Text(arabicMonths[monthNum - 1],
                        style:
                            const TextStyle(fontSize: 9, color: Colors.grey)),
                  );
                },
              ),
            ),
            topTitles:
                const AxisTitles(sideTitles: SideTitles(showTitles: false)),
            rightTitles:
                const AxisTitles(sideTitles: SideTitles(showTitles: false)),
          ),
          lineBarsData: [
            LineChartBarData(
              spots: spots,
              isCurved: true,
              color: _navy,
              barWidth: 3,
              dotData: FlDotData(
                getDotPainter: (spot, xPct, bar, idx) => FlDotCirclePainter(
                  radius: 4,
                  color: _navy,
                  strokeColor: Colors.white,
                  strokeWidth: 2,
                ),
              ),
              belowBarData: BarAreaData(
                show: true,
                color: _navy.withValues(alpha: 0.08),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
