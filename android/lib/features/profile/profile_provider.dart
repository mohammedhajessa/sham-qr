import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../auth/auth_provider.dart';

class StudentProfile {
  final String fullName;
  final String email;
  final String? universityNumber;
  final String? level;
  final String? department;
  final String? college;

  StudentProfile({
    required this.fullName,
    required this.email,
    this.universityNumber,
    this.level,
    this.department,
    this.college,
  });

  factory StudentProfile.fromJson(Map<String, dynamic> j) => StudentProfile(
        fullName: j['fullName'] as String? ?? '',
        email: j['email'] as String? ?? '',
        universityNumber: j['universityNumber'] as String?,
        level: j['level'] as String?,
        department: j['department'] as String?,
        college: j['college'] as String?,
      );
}

final profileProvider = FutureProvider.autoDispose<StudentProfile>((ref) async {
  final api = ref.read(apiClientProvider);
  try {
    final data = await api.get('/me/profile') as Map<String, dynamic>;
    return StudentProfile.fromJson(data);
  } catch (_) {
    // Fallback to data from auth state if profile endpoint not yet available
    final user = ref.read(authProvider).user;
    return StudentProfile(
      fullName: user?.fullName ?? '',
      email: user?.email ?? '',
    );
  }
});
