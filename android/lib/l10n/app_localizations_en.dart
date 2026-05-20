// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for English (`en`).
class AppLocalizationsEn extends AppLocalizations {
  AppLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get appName => 'Sham Attendance';

  @override
  String get signIn => 'Sign In';

  @override
  String get email => 'Email';

  @override
  String get password => 'Password';

  @override
  String get myGroups => 'My Groups';

  @override
  String get markAttendance => 'Mark Attendance';

  @override
  String get attendanceHistory => 'Attendance History';

  @override
  String get profile => 'Profile';

  @override
  String get present => 'Present';

  @override
  String get flagged => 'Flagged';

  @override
  String get absent => 'Absent';

  @override
  String get noGroups => 'No groups enrolled';

  @override
  String get noHistory => 'No attendance records yet';

  @override
  String get qrCode => 'QR Code';

  @override
  String get ultrasound => 'Ultrasound';

  @override
  String get submitting => 'Submitting...';

  @override
  String get done => 'Done';

  @override
  String get goBack => 'Go Back';

  @override
  String get retry => 'Retry';

  @override
  String get logout => 'Sign Out';

  @override
  String get studentNo => 'Student No.';

  @override
  String get universityNumber => 'University No.';

  @override
  String get level => 'Level';

  @override
  String get department => 'Department';

  @override
  String get college => 'College';

  @override
  String get activeSession => 'Active Session';

  @override
  String get noActiveSession => 'No active session right now';

  @override
  String get attendancePercent => 'Attendance';

  @override
  String get errorNetwork => 'Cannot reach server. Check your network.';

  @override
  String get errorInvalidCredentials => 'Incorrect email or password.';

  @override
  String get errorDeviceMismatch => 'Device mismatch. Contact your teacher.';

  @override
  String get errorQrExpired => 'QR code expired. Ask teacher to refresh.';

  @override
  String get errorNotEnrolled => 'You are not enrolled in this group.';

  @override
  String get language => 'Language';

  @override
  String get arabic => 'Arabic';

  @override
  String get english => 'English';

  @override
  String greeting(String name) {
    return 'Hello, $name';
  }

  @override
  String sessionsAttended(int attended, int total) {
    return '$attended of $total sessions';
  }

  @override
  String teacher(String name) {
    return 'Prof. $name';
  }

  @override
  String get scanInstruction =>
      'Point camera at the QR code displayed by your teacher';

  @override
  String get attendanceRecorded => 'Attendance Recorded';

  @override
  String get attendanceFlagged => 'Attendance Flagged';

  @override
  String get markedPresent => 'You have been marked PRESENT.';

  @override
  String get flaggedReview => 'Attendance flagged for review.';

  @override
  String get submissionFailed => 'Submission Failed';

  @override
  String get micError => 'Mic Error';

  @override
  String get micLoading => 'Mic...';

  @override
  String get deviceBound => 'Bound device: This device ✓';

  @override
  String get logoutConfirm => 'Sign out?';

  @override
  String get cancel => 'Cancel';

  @override
  String get filterAll => 'All';

  @override
  String scoreLabel(int score) {
    return '$score/100';
  }
}
