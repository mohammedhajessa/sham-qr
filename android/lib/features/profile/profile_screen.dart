import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:smartattend/l10n/app_localizations.dart';
import '../../core/locale_provider.dart' show localeProv, themeModeProv;
import '../../core/api.dart';
import '../auth/auth_provider.dart';
import 'profile_provider.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final user = ref.watch(authProvider).user;
    final profile = ref.watch(profileProvider);
    final locale = ref.watch(localeProv);
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      body: CustomScrollView(
        slivers: [
          SliverAppBar(
            expandedHeight: 180,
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
                child: SafeArea(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const SizedBox(height: 16),
                      CircleAvatar(
                        radius: 36,
                        backgroundColor: Colors.white.withValues(alpha: 0.2),
                        child: Text(
                          _initials(user?.fullName ?? ''),
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 24,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                      const SizedBox(height: 10),
                      Text(
                        user?.fullName ?? '',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 18,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 12, vertical: 3),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.2),
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: const Text(
                          'طالب',
                          style: TextStyle(color: Colors.white, fontSize: 12),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // Academic info section
                  profile.when(
                    loading: () => const Center(
                      child: Padding(
                        padding: EdgeInsets.all(24),
                        child: CircularProgressIndicator(),
                      ),
                    ),
                    error: (e, st) => const SizedBox.shrink(),
                    data: (p) => _AcademicSection(profile: p, l10n: l10n),
                  ),
                  const SizedBox(height: 8),

                  // Edit credentials button
                  OutlinedButton.icon(
                    icon: const Icon(Icons.edit_outlined, size: 18),
                    label: const Text('تعديل البريد أو كلمة المرور'),
                    onPressed: () => _showEditSheet(context, ref),
                  ),
                  const SizedBox(height: 8),

                  // Language switcher
                  _SectionCard(
                    title: l10n.language,
                    icon: Icons.language,
                    child: Row(
                      children: [
                        Expanded(
                          child: _LangButton(
                            label: l10n.arabic,
                            selected: locale.languageCode == 'ar',
                            onTap: () => ref
                                .read(localeProv.notifier)
                                .setLocale(const Locale('ar')),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: _LangButton(
                            label: l10n.english,
                            selected: locale.languageCode == 'en',
                            onTap: () => ref
                                .read(localeProv.notifier)
                                .setLocale(const Locale('en')),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),

                  // Theme switcher
                  _ThemeSection(),
                  const SizedBox(height: 16),

                  // Device binding
                  _SectionCard(
                    title: 'الجهاز',
                    icon: Icons.smartphone,
                    child: Row(
                      children: [
                        Icon(Icons.check_circle,
                            color: scheme.primary, size: 18),
                        const SizedBox(width: 8),
                        Text(l10n.deviceBound,
                            style: TextStyle(
                                color: scheme.onSurfaceVariant, fontSize: 13)),
                      ],
                    ),
                  ),
                  const SizedBox(height: 24),

                  // Logout
                  FilledButton.icon(
                    icon: const Icon(Icons.logout),
                    label: Text(l10n.logout),
                    style: FilledButton.styleFrom(
                      backgroundColor: scheme.error,
                      foregroundColor: scheme.onError,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                    ),
                    onPressed: () => _confirmLogout(context, ref, l10n),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  String _initials(String name) {
    final parts = name.trim().split(' ');
    if (parts.length >= 2) return '${parts[0][0]}${parts[1][0]}'.toUpperCase();
    if (parts.isNotEmpty && parts[0].isNotEmpty) return parts[0][0].toUpperCase();
    return '?';
  }

  Future<void> _showEditSheet(BuildContext context, WidgetRef ref) async {
    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (_) => UncontrolledProviderScope(
        container: ProviderScope.containerOf(context),
        child: const _EditCredentialsSheet(),
      ),
    );
    ref.invalidate(profileProvider);
  }

  Future<void> _confirmLogout(
      BuildContext context, WidgetRef ref, AppLocalizations l10n) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (_) => AlertDialog(
        title: Text(l10n.logout),
        content: Text(l10n.logoutConfirm),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: Text(l10n.cancel),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: Text(l10n.logout),
          ),
        ],
      ),
    );
    if (ok == true) {
      await ref.read(authProvider.notifier).logout();
      if (context.mounted) context.go('/login');
    }
  }
}

class _AcademicSection extends StatelessWidget {
  final StudentProfile profile;
  final AppLocalizations l10n;
  const _AcademicSection({required this.profile, required this.l10n});

  @override
  Widget build(BuildContext context) {
    final rows = <(String, String?)>[
      (l10n.email, profile.email),
      if (profile.universityNumber != null)
        (l10n.universityNumber, profile.universityNumber),
      if (profile.college != null) (l10n.college, profile.college),
      if (profile.department != null) (l10n.department, profile.department),
      if (profile.level != null) (l10n.level, profile.level),
    ];

    if (rows.isEmpty) return const SizedBox.shrink();

    return _SectionCard(
      title: 'المعلومات الأكاديمية',
      icon: Icons.school_outlined,
      child: Column(
        children: rows
            .map((r) => _InfoRow(label: r.$1, value: r.$2 ?? '—'))
            .toList(),
      ),
    );
  }
}

class _InfoRow extends StatelessWidget {
  final String label;
  final String value;
  const _InfoRow({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 120,
            child: Text(label,
                style: TextStyle(
                    color: Theme.of(context).colorScheme.onSurfaceVariant,
                    fontSize: 13)),
          ),
          Expanded(
            child: Text(value,
                style: const TextStyle(
                    fontWeight: FontWeight.w600, fontSize: 13)),
          ),
        ],
      ),
    );
  }
}

class _SectionCard extends StatelessWidget {
  final String title;
  final IconData icon;
  final Widget child;
  const _SectionCard(
      {required this.title, required this.icon, required this.child});

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(icon, size: 18, color: scheme.primary),
                const SizedBox(width: 8),
                Text(title,
                    style: TextStyle(
                        fontWeight: FontWeight.bold,
                        color: scheme.primary,
                        fontSize: 14)),
              ],
            ),
            const SizedBox(height: 12),
            child,
          ],
        ),
      ),
    );
  }
}

class _LangButton extends StatelessWidget {
  final String label;
  final bool selected;
  final VoidCallback onTap;
  const _LangButton(
      {required this.label, required this.selected, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: const EdgeInsets.symmetric(vertical: 10),
        decoration: BoxDecoration(
          color: selected ? scheme.primary : scheme.surfaceContainerHighest,
          borderRadius: BorderRadius.circular(8),
        ),
        child: Center(
          child: Text(
            label,
            style: TextStyle(
              color: selected ? scheme.onPrimary : scheme.onSurfaceVariant,
              fontWeight: FontWeight.w600,
              fontSize: 14,
            ),
          ),
        ),
      ),
    );
  }
}

class _EditCredentialsSheet extends ConsumerStatefulWidget {
  const _EditCredentialsSheet();

  @override
  ConsumerState<_EditCredentialsSheet> createState() => _EditCredentialsSheetState();
}

class _EditCredentialsSheetState extends ConsumerState<_EditCredentialsSheet> {
  final _formKey = GlobalKey<FormState>();
  final _emailCtrl = TextEditingController();
  final _currentPwCtrl = TextEditingController();
  final _newPwCtrl = TextEditingController();
  bool _loading = false;
  String? _error;
  bool _showCurrentPw = false;
  bool _showNewPw = false;

  @override
  void dispose() {
    _emailCtrl.dispose();
    _currentPwCtrl.dispose();
    _newPwCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    final email = _emailCtrl.text.trim();
    final currentPw = _currentPwCtrl.text;
    final newPw = _newPwCtrl.text;
    if (email.isEmpty && newPw.isEmpty) return;

    setState(() { _loading = true; _error = null; });
    try {
      final body = <String, dynamic>{};
      if (email.isNotEmpty) body['email'] = email;
      if (newPw.isNotEmpty) {
        body['currentPassword'] = currentPw;
        body['newPassword'] = newPw;
      }
      final api = ref.read(apiClientProvider);
      await api.patch('/auth/profile', data: body);
      if (mounted) Navigator.pop(context);
    } on ApiError catch (e) {
      setState(() { _error = e.message; });
    } catch (e) {
      setState(() { _error = e.toString(); });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Padding(
      padding: EdgeInsets.only(
        left: 24, right: 24, top: 24,
        bottom: MediaQuery.viewInsetsOf(context).bottom + 24,
      ),
      child: Form(
        key: _formKey,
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
            Text('تعديل بيانات الحساب',
                style: TextStyle(fontSize: 17, fontWeight: FontWeight.bold, color: scheme.onSurface)),
            const SizedBox(height: 20),
            TextFormField(
              controller: _emailCtrl,
              keyboardType: TextInputType.emailAddress,
              decoration: const InputDecoration(
                labelText: 'البريد الإلكتروني الجديد',
                prefixIcon: Icon(Icons.email_outlined),
                border: OutlineInputBorder(),
              ),
              validator: (v) {
                if (v != null && v.isNotEmpty && !v.contains('@')) {
                  return 'بريد إلكتروني غير صالح';
                }
                return null;
              },
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: _currentPwCtrl,
              obscureText: !_showCurrentPw,
              decoration: InputDecoration(
                labelText: 'كلمة المرور الحالية',
                prefixIcon: const Icon(Icons.lock_outline),
                border: const OutlineInputBorder(),
                suffixIcon: IconButton(
                  icon: Icon(_showCurrentPw ? Icons.visibility_off : Icons.visibility),
                  onPressed: () => setState(() => _showCurrentPw = !_showCurrentPw),
                ),
              ),
              validator: (v) {
                if (_newPwCtrl.text.isNotEmpty && (v == null || v.isEmpty)) {
                  return 'مطلوب لتغيير كلمة المرور';
                }
                return null;
              },
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: _newPwCtrl,
              obscureText: !_showNewPw,
              decoration: InputDecoration(
                labelText: 'كلمة المرور الجديدة',
                prefixIcon: const Icon(Icons.lock_reset_outlined),
                border: const OutlineInputBorder(),
                suffixIcon: IconButton(
                  icon: Icon(_showNewPw ? Icons.visibility_off : Icons.visibility),
                  onPressed: () => setState(() => _showNewPw = !_showNewPw),
                ),
              ),
              validator: (v) {
                if (v != null && v.isNotEmpty && v.length < 6) {
                  return 'كلمة المرور يجب أن تكون 6 أحرف على الأقل';
                }
                return null;
              },
            ),
            if (_error != null) ...[
              const SizedBox(height: 12),
              Text(_error!, style: TextStyle(color: scheme.error, fontSize: 13)),
            ],
            const SizedBox(height: 20),
            FilledButton(
              onPressed: _loading ? null : _submit,
              child: _loading
                  ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))
                  : const Text('حفظ التغييرات'),
            ),
          ],
        ),
      ),
    );
  }
}

class _ThemeSection extends ConsumerWidget {
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final current = ref.watch(themeModeProv);
    final scheme = Theme.of(context).colorScheme;

    final options = <(ThemeMode, IconData, String)>[
      (ThemeMode.light,  Icons.light_mode_outlined, 'فاتح'),
      (ThemeMode.dark,   Icons.dark_mode_outlined,  'داكن'),
      (ThemeMode.system, Icons.brightness_auto,     'تلقائي'),
    ];

    return _SectionCard(
      title: 'المظهر',
      icon: Icons.palette_outlined,
      child: Row(
        children: options.map((opt) {
          final selected = current == opt.$1;
          return Expanded(
            child: Padding(
              padding: const EdgeInsetsDirectional.only(end: 6),
              child: GestureDetector(
                onTap: () => ref.read(themeModeProv.notifier).setMode(opt.$1),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 200),
                  padding: const EdgeInsets.symmetric(vertical: 10),
                  decoration: BoxDecoration(
                    color: selected
                        ? const Color(0xFF1B3A5C)
                        : scheme.surfaceContainerHighest,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Column(
                    children: [
                      Icon(opt.$2,
                          size: 18,
                          color: selected ? Colors.white : scheme.onSurfaceVariant),
                      const SizedBox(height: 4),
                      Text(opt.$3,
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                            color: selected ? Colors.white : scheme.onSurfaceVariant,
                          )),
                    ],
                  ),
                ),
              ),
            ),
          );
        }).toList(),
      ),
    );
  }
}
