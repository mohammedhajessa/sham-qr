import 'dart:convert';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class User {
  final String id;
  final String email;
  final String fullName;
  final String role;

  User({
    required this.id,
    required this.email,
    required this.fullName,
    required this.role,
  });

  factory User.fromJson(Map<String, dynamic> j) => User(
        id: j['id'] as String,
        email: j['email'] as String,
        fullName: j['fullName'] as String,
        role: j['role'] as String,
      );

  Map<String, dynamic> toJson() =>
      {'id': id, 'email': email, 'fullName': fullName, 'role': role};
}

class AuthStore {
  static const _keyToken = 'sa_access_token';
  static const _keyUser = 'sa_user';

  static const _storage = FlutterSecureStorage(
    aOptions: AndroidOptions(encryptedSharedPreferences: true),
  );

  Future<String?> getToken() => _storage.read(key: _keyToken);

  Future<void> setToken(String t) => _storage.write(key: _keyToken, value: t);

  Future<User?> getUser() async {
    final raw = await _storage.read(key: _keyUser);
    if (raw == null) return null;
    return User.fromJson(jsonDecode(raw) as Map<String, dynamic>);
  }

  Future<void> setUser(User u) =>
      _storage.write(key: _keyUser, value: jsonEncode(u.toJson()));

  Future<void> clear() => _storage.deleteAll();
}
