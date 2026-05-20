import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../features/auth/auth_provider.dart';
import 'notification_service.dart';

class SessionPollerNotifier extends StateNotifier<void> {
  final Ref _ref;
  Timer? _timer;
  final Set<String> _knownActiveIds = {};

  SessionPollerNotifier(this._ref) : super(null) {
    _start();
  }

  void _start() {
    _timer = Timer.periodic(const Duration(seconds: 60), (_) => _poll());
  }

  Future<void> _poll() async {
    try {
      final api = _ref.read(apiClientProvider);
      final raw = await api.get('/me/groups') as List<dynamic>;
      for (final item in raw.cast<Map<String, dynamic>>()) {
        final activeSession = item['activeSession'];
        if (activeSession != null) {
          final sessionId = activeSession['id'] as String;
          if (!_knownActiveIds.contains(sessionId)) {
            _knownActiveIds.add(sessionId);
            final groupName = item['name'] as String? ?? '';
            await NotificationService.notifySessionActive(groupName);
          }
        }
      }
    } catch (_) {
      // Polling errors are silent
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }
}

final sessionPollerProvider = StateNotifierProvider<SessionPollerNotifier, void>((ref) {
  return SessionPollerNotifier(ref);
});
