import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/api.dart';
import '../../core/auth_store.dart';

final authStoreProvider = Provider<AuthStore>((_) => AuthStore());

final apiClientProvider = Provider<ApiClient>((ref) {
  return ApiClient(ref.read(authStoreProvider));
});

final apiInitProvider = FutureProvider<void>((ref) async {
  await ref.read(apiClientProvider).init();
});

// ---------------------------------------------------------------------------

class AuthState {
  final bool loading;
  final User? user;
  final String? error;

  const AuthState({this.loading = false, this.user, this.error});

  bool get isLoggedIn => user != null;
}

class AuthNotifier extends StateNotifier<AuthState> {
  final AuthStore _store;
  final ApiClient _api;

  AuthNotifier(this._store, this._api) : super(const AuthState()) {
    _restore();
  }

  Future<void> _restore() async {
    final user = await _store.getUser();
    if (user != null) state = AuthState(user: user);
  }

  Future<void> login(String email, String password) async {
    state = const AuthState(loading: true);
    try {
      final data = await _api.post('/auth/login',
          data: {'email': email, 'password': password}) as Map<String, dynamic>;
      final token = data['accessToken'] as String;
      final user = User.fromJson(data['user'] as Map<String, dynamic>);
      await _store.setToken(token);
      await _store.setUser(user);
      state = AuthState(user: user);
    } on Exception catch (e) {
      state = AuthState(error: e.toString());
    }
  }

  Future<void> logout() async {
    await _store.clear();
    state = const AuthState();
  }
}

final authProvider = StateNotifierProvider<AuthNotifier, AuthState>((ref) {
  final api = ref.read(apiClientProvider);
  final store = ref.read(authStoreProvider);
  return AuthNotifier(store, api);
});
