import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:smartattend/l10n/app_localizations.dart';
import 'history_provider.dart';

class HistoryFilter {
  final String? status;
  final String? group;
  final DateTimeRange? dateRange;
  final int? minScore;

  const HistoryFilter({this.status, this.group, this.dateRange, this.minScore});

  HistoryFilter copyWith({
    Object? status = _sentinel,
    Object? group = _sentinel,
    Object? dateRange = _sentinel,
    Object? minScore = _sentinel,
  }) =>
      HistoryFilter(
        status: status == _sentinel ? this.status : status as String?,
        group: group == _sentinel ? this.group : group as String?,
        dateRange: dateRange == _sentinel ? this.dateRange : dateRange as DateTimeRange?,
        minScore: minScore == _sentinel ? this.minScore : minScore as int?,
      );

  bool get hasActiveFilters =>
      status != null || group != null || dateRange != null || minScore != null;

  List<AttendanceRecord> apply(List<AttendanceRecord> records) {
    var result = records;
    if (status != null) {
      result = result.where((r) => r.status == status).toList();
    }
    if (group != null && group!.isNotEmpty) {
      final q = group!.toLowerCase();
      result = result.where((r) => r.group.toLowerCase().contains(q)).toList();
    }
    if (dateRange != null) {
      result = result.where((r) {
        try {
          final d = DateTime.parse(r.sessionDate);
          return !d.isBefore(dateRange!.start) &&
              !d.isAfter(dateRange!.end.add(const Duration(days: 1)));
        } catch (_) {
          return false;
        }
      }).toList();
    }
    if (minScore != null) {
      result = result.where((r) => r.verificationScore >= minScore!).toList();
    }
    return result;
  }
}

const _sentinel = Object();

final _filterProv = StateProvider.autoDispose<HistoryFilter>((_) => const HistoryFilter());

class HistoryScreen extends ConsumerWidget {
  const HistoryScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final history = ref.watch(historyProvider);
    final filter = ref.watch(_filterProv);

    return Scaffold(
      appBar: AppBar(
        title: Text(l10n.attendanceHistory,
            style: const TextStyle(fontWeight: FontWeight.bold)),
        actions: [
          IconButton(
            icon: Badge(
              isLabelVisible: filter.hasActiveFilters,
              child: const Icon(Icons.filter_list),
            ),
            onPressed: () => _showFilterSheet(context, ref, filter, history.valueOrNull?.records ?? []),
          ),
        ],
      ),
      body: history.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(child: Text('Error: $e')),
        data: (data) {
          final filtered = filter.apply(data.records);

          return Column(
            children: [
              if (data.cached)
                Container(
                  width: double.infinity,
                  color: Colors.amber.shade100,
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                  child: Row(
                    children: [
                      Icon(Icons.wifi_off, size: 16, color: Colors.amber.shade800),
                      const SizedBox(width: 8),
                      Text(
                        'بيانات محفوظة مؤقتاً',
                        style: TextStyle(
                            fontSize: 12,
                            color: Colors.amber.shade900,
                            fontWeight: FontWeight.w500),
                      ),
                    ],
                  ),
                ),
              _StatusChips(filter: filter),
              if (filter.hasActiveFilters)
                _ActiveFilterBanner(filter: filter, total: data.records.length, filtered: filtered.length),
              Expanded(
                child: filtered.isEmpty
                    ? Center(
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(Icons.event_note_outlined,
                                size: 64,
                                color: Theme.of(context)
                                    .colorScheme
                                    .onSurfaceVariant
                                    .withValues(alpha: 0.4)),
                            const SizedBox(height: 16),
                            Text(l10n.noHistory,
                                style: TextStyle(
                                    color: Theme.of(context)
                                        .colorScheme
                                        .onSurfaceVariant)),
                          ],
                        ),
                      )
                    : RefreshIndicator(
                        onRefresh: () async => ref.invalidate(historyProvider),
                        child: _GroupedList(records: filtered, l10n: l10n),
                      ),
              ),
            ],
          );
        },
      ),
    );
  }

  void _showFilterSheet(BuildContext context, WidgetRef ref, HistoryFilter current, List<AttendanceRecord> allRecords) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (_) => UncontrolledProviderScope(
        container: ProviderScope.containerOf(context),
        child: _FilterSheet(allRecords: allRecords),
      ),
    );
  }
}

class _ActiveFilterBanner extends ConsumerWidget {
  final HistoryFilter filter;
  final int total;
  final int filtered;
  const _ActiveFilterBanner({required this.filter, required this.total, required this.filtered});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      width: double.infinity,
      color: scheme.primaryContainer.withValues(alpha: 0.4),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
      child: Row(
        children: [
          Text('$filtered من $total سجل', style: TextStyle(fontSize: 12, color: scheme.onSurfaceVariant)),
          const Spacer(),
          TextButton(
            style: TextButton.styleFrom(padding: EdgeInsets.zero, minimumSize: const Size(0, 0)),
            onPressed: () => ref.read(_filterProv.notifier).state = const HistoryFilter(),
            child: Text('مسح الفلاتر', style: TextStyle(fontSize: 12, color: scheme.primary)),
          ),
        ],
      ),
    );
  }
}

class _StatusChips extends ConsumerWidget {
  final HistoryFilter filter;
  const _StatusChips({required this.filter});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final options = <(String?, String)>[
      (null, l10n.filterAll),
      ('PRESENT', l10n.present),
      ('FLAGGED', l10n.flagged),
      ('ABSENT', l10n.absent),
    ];

    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      child: Row(
        children: options.map((opt) {
          final selected = filter.status == opt.$1;
          return Padding(
            padding: const EdgeInsetsDirectional.only(end: 8),
            child: FilterChip(
              label: Text(opt.$2),
              selected: selected,
              onSelected: (_) => ref.read(_filterProv.notifier).update(
                    (f) => f.copyWith(status: opt.$1),
                  ),
            ),
          );
        }).toList(),
      ),
    );
  }
}

class _FilterSheet extends ConsumerStatefulWidget {
  final List<AttendanceRecord> allRecords;
  const _FilterSheet({required this.allRecords});

  @override
  ConsumerState<_FilterSheet> createState() => _FilterSheetState();
}

class _FilterSheetState extends ConsumerState<_FilterSheet> {
  late TextEditingController _groupCtrl;
  DateTimeRange? _dateRange;
  int? _minScore;

  @override
  void initState() {
    super.initState();
    final current = ref.read(_filterProv);
    _groupCtrl = TextEditingController(text: current.group ?? '');
    _dateRange = current.dateRange;
    _minScore = current.minScore;
  }

  @override
  void dispose() {
    _groupCtrl.dispose();
    super.dispose();
  }

  List<String> get _groupNames {
    final names = widget.allRecords.map((r) => r.group).toSet().toList()..sort();
    return names;
  }

  void _apply() {
    ref.read(_filterProv.notifier).update((f) => f.copyWith(
          group: _groupCtrl.text.trim().isEmpty ? null : _groupCtrl.text.trim(),
          dateRange: _dateRange,
          minScore: _minScore,
        ));
    Navigator.pop(context);
  }

  void _reset() {
    setState(() {
      _groupCtrl.clear();
      _dateRange = null;
      _minScore = null;
    });
    ref.read(_filterProv.notifier).update((f) => f.copyWith(
          group: null,
          dateRange: null,
          minScore: null,
        ));
    Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return Padding(
      padding: EdgeInsets.only(
        left: 24, right: 24, top: 24,
        bottom: MediaQuery.viewInsetsOf(context).bottom + 24,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Center(
            child: Container(
              width: 40, height: 4,
              decoration: BoxDecoration(
                color: scheme.outlineVariant,
                borderRadius: BorderRadius.circular(2),
              ),
            ),
          ),
          const SizedBox(height: 20),
          Text('فلاتر متقدمة',
              style: TextStyle(fontSize: 17, fontWeight: FontWeight.bold, color: scheme.onSurface)),
          const SizedBox(height: 20),

          // Group filter
          Autocomplete<String>(
            initialValue: TextEditingValue(text: _groupCtrl.text),
            optionsBuilder: (value) {
              if (value.text.isEmpty) return _groupNames;
              return _groupNames.where((g) => g.toLowerCase().contains(value.text.toLowerCase()));
            },
            onSelected: (v) => _groupCtrl.text = v,
            fieldViewBuilder: (ctx, ctrl, focusNode, onSubmit) {
              _groupCtrl = ctrl;
              return TextFormField(
                controller: ctrl,
                focusNode: focusNode,
                decoration: const InputDecoration(
                  labelText: 'اسم المجموعة',
                  prefixIcon: Icon(Icons.group_outlined),
                  border: OutlineInputBorder(),
                ),
              );
            },
          ),
          const SizedBox(height: 16),

          // Date range
          InkWell(
            onTap: () async {
              final range = await showDateRangePicker(
                context: context,
                firstDate: DateTime(2020),
                lastDate: DateTime.now(),
                initialDateRange: _dateRange,
                locale: const Locale('ar'),
              );
              if (range != null) setState(() => _dateRange = range);
            },
            child: InputDecorator(
              decoration: const InputDecoration(
                labelText: 'نطاق التاريخ',
                prefixIcon: Icon(Icons.date_range_outlined),
                border: OutlineInputBorder(),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    _dateRange == null
                        ? 'اختر نطاق'
                        : '${_formatDate(_dateRange!.start)} → ${_formatDate(_dateRange!.end)}',
                    style: TextStyle(
                      fontSize: 13,
                      color: _dateRange == null ? scheme.onSurfaceVariant : scheme.onSurface,
                    ),
                  ),
                  if (_dateRange != null)
                    GestureDetector(
                      onTap: () => setState(() => _dateRange = null),
                      child: Icon(Icons.close, size: 16, color: scheme.onSurfaceVariant),
                    ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),

          // Min score slider
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'الحد الأدنى للنقاط: ${_minScore ?? 0}',
                style: TextStyle(fontSize: 13, color: scheme.onSurfaceVariant),
              ),
              Slider(
                value: (_minScore ?? 0).toDouble(),
                min: 0,
                max: 100,
                divisions: 10,
                label: '${_minScore ?? 0}',
                onChanged: (v) => setState(() => _minScore = v.toInt() == 0 ? null : v.toInt()),
              ),
            ],
          ),
          const SizedBox(height: 20),

          Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  onPressed: _reset,
                  child: const Text('مسح الكل'),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                flex: 2,
                child: FilledButton(
                  onPressed: _apply,
                  child: const Text('تطبيق'),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  String _formatDate(DateTime dt) =>
      '${dt.day}/${dt.month}/${dt.year}';
}

class _GroupedList extends StatelessWidget {
  final List<AttendanceRecord> records;
  final AppLocalizations l10n;
  const _GroupedList({required this.records, required this.l10n});

  @override
  Widget build(BuildContext context) {
    // Group by year-month
    final grouped = <String, List<AttendanceRecord>>{};
    for (final r in records) {
      final key = _monthKey(r.sessionDate);
      grouped.putIfAbsent(key, () => []).add(r);
    }

    final sections = grouped.entries.toList();

    return ListView.builder(
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
      itemCount: sections.fold<int>(0, (sum, e) => sum + 1 + e.value.length),
      itemBuilder: (ctx, globalIndex) {
        int offset = 0;
        for (final section in sections) {
          if (globalIndex == offset) {
            return _MonthHeader(label: section.key);
          }
          offset++;
          final localIndex = globalIndex - offset;
          if (localIndex < section.value.length) {
            final record = section.value[localIndex];
            return _HistoryTile(record: record, l10n: l10n);
          }
          offset += section.value.length;
        }
        return const SizedBox.shrink();
      },
    );
  }

  String _monthKey(String iso) {
    try {
      final dt = DateTime.parse(iso).toLocal();
      const months = [
        '', 'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
        'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
      ];
      return '${months[dt.month]} ${dt.year}';
    } catch (_) {
      return iso.substring(0, 7);
    }
  }
}

class _MonthHeader extends StatelessWidget {
  final String label;
  const _MonthHeader({required this.label});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 16, bottom: 6),
      child: Text(
        label,
        style: TextStyle(
          fontWeight: FontWeight.bold,
          fontSize: 13,
          color: Theme.of(context).colorScheme.primary,
        ),
      ),
    );
  }
}

class _HistoryTile extends StatelessWidget {
  final AttendanceRecord record;
  final AppLocalizations l10n;
  const _HistoryTile({required this.record, required this.l10n});

  @override
  Widget build(BuildContext context) {
    final statusColor = _statusColor(record.status);
    final date = _relativeDate(record.sessionDate);

    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      child: ListTile(
        contentPadding:
            const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
        leading: Container(
          width: 44,
          height: 44,
          decoration: BoxDecoration(
            color: statusColor.withValues(alpha: 0.1),
            borderRadius: BorderRadius.circular(10),
          ),
          child: Center(
            child: Icon(_statusIcon(record.status),
                color: statusColor, size: 22),
          ),
        ),
        title: Text(record.group,
            style: const TextStyle(
                fontWeight: FontWeight.w600, fontSize: 14)),
        subtitle: Text('${record.classroom} · $date',
            style: const TextStyle(fontSize: 12)),
        trailing: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            Container(
              padding:
                  const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
              decoration: BoxDecoration(
                color: statusColor.withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Text(
                _localizedStatus(record.status),
                style: TextStyle(
                    color: statusColor,
                    fontSize: 11,
                    fontWeight: FontWeight.bold),
              ),
            ),
            const SizedBox(height: 4),
            Text(l10n.scoreLabel(record.verificationScore),
                style: const TextStyle(fontSize: 11, color: Colors.grey)),
          ],
        ),
      ),
    );
  }

  String _localizedStatus(String status) {
    switch (status) {
      case 'PRESENT':
        return 'حاضر';
      case 'FLAGGED':
        return 'مُعلَّق';
      case 'ABSENT':
        return 'غائب';
      default:
        return status;
    }
  }

  Color _statusColor(String status) {
    switch (status) {
      case 'PRESENT':
        return const Color(0xFF22C55E);
      case 'FLAGGED':
        return const Color(0xFFF59E0B);
      case 'ABSENT':
        return const Color(0xFFEF4444);
      default:
        return Colors.grey;
    }
  }

  IconData _statusIcon(String status) {
    switch (status) {
      case 'PRESENT':
        return Icons.check_circle_outline;
      case 'FLAGGED':
        return Icons.warning_amber_outlined;
      case 'ABSENT':
        return Icons.cancel_outlined;
      default:
        return Icons.help_outline;
    }
  }

  String _relativeDate(String iso) {
    try {
      final dt = DateTime.parse(iso).toLocal();
      final today = DateTime.now();
      final diff = DateTime(today.year, today.month, today.day)
          .difference(DateTime(dt.year, dt.month, dt.day))
          .inDays;
      if (diff == 0) return 'اليوم';
      if (diff == 1) return 'أمس';
      const months = [
        '', 'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
        'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
      ];
      return '${dt.day} ${months[dt.month]}';
    } catch (_) {
      return iso;
    }
  }
}
