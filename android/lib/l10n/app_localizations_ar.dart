// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Arabic (`ar`).
class AppLocalizationsAr extends AppLocalizations {
  AppLocalizationsAr([String locale = 'ar']) : super(locale);

  @override
  String get appName => 'حضور شام';

  @override
  String get signIn => 'تسجيل الدخول';

  @override
  String get email => 'البريد الإلكتروني';

  @override
  String get password => 'كلمة المرور';

  @override
  String get myGroups => 'مجموعاتي';

  @override
  String get markAttendance => 'تسجيل الحضور';

  @override
  String get attendanceHistory => 'سجل الحضور';

  @override
  String get profile => 'الملف الشخصي';

  @override
  String get present => 'حاضر';

  @override
  String get flagged => 'مُعلَّق';

  @override
  String get absent => 'غائب';

  @override
  String get noGroups => 'لا توجد مجموعات مسجلة';

  @override
  String get noHistory => 'لا توجد سجلات حضور بعد';

  @override
  String get qrCode => 'رمز QR';

  @override
  String get ultrasound => 'الصوت فوق السمعي';

  @override
  String get submitting => 'جاري الإرسال...';

  @override
  String get done => 'تم';

  @override
  String get goBack => 'رجوع';

  @override
  String get retry => 'إعادة المحاولة';

  @override
  String get logout => 'تسجيل الخروج';

  @override
  String get studentNo => 'رقم الطالب';

  @override
  String get universityNumber => 'الرقم الجامعي';

  @override
  String get level => 'المستوى';

  @override
  String get department => 'القسم';

  @override
  String get college => 'الكلية';

  @override
  String get activeSession => 'جلسة نشطة';

  @override
  String get noActiveSession => 'لا توجد جلسة نشطة الآن';

  @override
  String get attendancePercent => 'نسبة الحضور';

  @override
  String get errorNetwork => 'تعذر الاتصال بالخادم. تحقق من الشبكة.';

  @override
  String get errorInvalidCredentials =>
      'البريد الإلكتروني أو كلمة المرور غير صحيحة.';

  @override
  String get errorDeviceMismatch => 'عدم تطابق الجهاز. تواصل مع المدرس.';

  @override
  String get errorQrExpired => 'انتهت صلاحية رمز QR. اطلب من المدرس التحديث.';

  @override
  String get errorNotEnrolled => 'أنت غير مسجل في هذه المجموعة.';

  @override
  String get language => 'اللغة';

  @override
  String get arabic => 'العربية';

  @override
  String get english => 'الإنجليزية';

  @override
  String greeting(String name) {
    return 'مرحباً، $name';
  }

  @override
  String sessionsAttended(int attended, int total) {
    return '$attended من $total جلسة';
  }

  @override
  String teacher(String name) {
    return 'د. $name';
  }

  @override
  String get scanInstruction =>
      'وجّه الكاميرا نحو رمز QR المعروض من قبل المدرس';

  @override
  String get attendanceRecorded => 'تم تسجيل الحضور';

  @override
  String get attendanceFlagged => 'الحضور قيد المراجعة';

  @override
  String get markedPresent => 'لقد تم تسجيلك حاضراً.';

  @override
  String get flaggedReview => 'الحضور قيد المراجعة.';

  @override
  String get submissionFailed => 'فشل الإرسال';

  @override
  String get micError => 'خطأ في الميكروفون';

  @override
  String get micLoading => 'تهيئة الميك...';

  @override
  String get deviceBound => 'الجهاز المرتبط: هذا الجهاز ✓';

  @override
  String get logoutConfirm => 'هل تريد تسجيل الخروج؟';

  @override
  String get cancel => 'إلغاء';

  @override
  String get filterAll => 'الكل';

  @override
  String scoreLabel(int score) {
    return '$score/100';
  }
}
