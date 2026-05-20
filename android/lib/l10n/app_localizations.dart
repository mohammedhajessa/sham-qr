import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:intl/intl.dart' as intl;

import 'app_localizations_ar.dart';
import 'app_localizations_en.dart';

// ignore_for_file: type=lint

/// Callers can lookup localized strings with an instance of AppLocalizations
/// returned by `AppLocalizations.of(context)`.
///
/// Applications need to include `AppLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'l10n/app_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: AppLocalizations.localizationsDelegates,
///   supportedLocales: AppLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the AppLocalizations.supportedLocales
/// property.
abstract class AppLocalizations {
  AppLocalizations(String locale)
    : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations)!;
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegate, GlobalCupertinoLocalizations.delegate,
  /// and GlobalWidgetsLocalizations.delegate.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates =
      <LocalizationsDelegate<dynamic>>[
        delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
      ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[
    Locale('ar'),
    Locale('en'),
  ];

  /// No description provided for @appName.
  ///
  /// In ar, this message translates to:
  /// **'حضور شام'**
  String get appName;

  /// No description provided for @signIn.
  ///
  /// In ar, this message translates to:
  /// **'تسجيل الدخول'**
  String get signIn;

  /// No description provided for @email.
  ///
  /// In ar, this message translates to:
  /// **'البريد الإلكتروني'**
  String get email;

  /// No description provided for @password.
  ///
  /// In ar, this message translates to:
  /// **'كلمة المرور'**
  String get password;

  /// No description provided for @myGroups.
  ///
  /// In ar, this message translates to:
  /// **'مجموعاتي'**
  String get myGroups;

  /// No description provided for @markAttendance.
  ///
  /// In ar, this message translates to:
  /// **'تسجيل الحضور'**
  String get markAttendance;

  /// No description provided for @attendanceHistory.
  ///
  /// In ar, this message translates to:
  /// **'سجل الحضور'**
  String get attendanceHistory;

  /// No description provided for @profile.
  ///
  /// In ar, this message translates to:
  /// **'الملف الشخصي'**
  String get profile;

  /// No description provided for @present.
  ///
  /// In ar, this message translates to:
  /// **'حاضر'**
  String get present;

  /// No description provided for @flagged.
  ///
  /// In ar, this message translates to:
  /// **'مُعلَّق'**
  String get flagged;

  /// No description provided for @absent.
  ///
  /// In ar, this message translates to:
  /// **'غائب'**
  String get absent;

  /// No description provided for @noGroups.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد مجموعات مسجلة'**
  String get noGroups;

  /// No description provided for @noHistory.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد سجلات حضور بعد'**
  String get noHistory;

  /// No description provided for @qrCode.
  ///
  /// In ar, this message translates to:
  /// **'رمز QR'**
  String get qrCode;

  /// No description provided for @ultrasound.
  ///
  /// In ar, this message translates to:
  /// **'الصوت فوق السمعي'**
  String get ultrasound;

  /// No description provided for @submitting.
  ///
  /// In ar, this message translates to:
  /// **'جاري الإرسال...'**
  String get submitting;

  /// No description provided for @done.
  ///
  /// In ar, this message translates to:
  /// **'تم'**
  String get done;

  /// No description provided for @goBack.
  ///
  /// In ar, this message translates to:
  /// **'رجوع'**
  String get goBack;

  /// No description provided for @retry.
  ///
  /// In ar, this message translates to:
  /// **'إعادة المحاولة'**
  String get retry;

  /// No description provided for @logout.
  ///
  /// In ar, this message translates to:
  /// **'تسجيل الخروج'**
  String get logout;

  /// No description provided for @studentNo.
  ///
  /// In ar, this message translates to:
  /// **'رقم الطالب'**
  String get studentNo;

  /// No description provided for @universityNumber.
  ///
  /// In ar, this message translates to:
  /// **'الرقم الجامعي'**
  String get universityNumber;

  /// No description provided for @level.
  ///
  /// In ar, this message translates to:
  /// **'المستوى'**
  String get level;

  /// No description provided for @department.
  ///
  /// In ar, this message translates to:
  /// **'القسم'**
  String get department;

  /// No description provided for @college.
  ///
  /// In ar, this message translates to:
  /// **'الكلية'**
  String get college;

  /// No description provided for @activeSession.
  ///
  /// In ar, this message translates to:
  /// **'جلسة نشطة'**
  String get activeSession;

  /// No description provided for @noActiveSession.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد جلسة نشطة الآن'**
  String get noActiveSession;

  /// No description provided for @attendancePercent.
  ///
  /// In ar, this message translates to:
  /// **'نسبة الحضور'**
  String get attendancePercent;

  /// No description provided for @errorNetwork.
  ///
  /// In ar, this message translates to:
  /// **'تعذر الاتصال بالخادم. تحقق من الشبكة.'**
  String get errorNetwork;

  /// No description provided for @errorInvalidCredentials.
  ///
  /// In ar, this message translates to:
  /// **'البريد الإلكتروني أو كلمة المرور غير صحيحة.'**
  String get errorInvalidCredentials;

  /// No description provided for @errorDeviceMismatch.
  ///
  /// In ar, this message translates to:
  /// **'عدم تطابق الجهاز. تواصل مع المدرس.'**
  String get errorDeviceMismatch;

  /// No description provided for @errorQrExpired.
  ///
  /// In ar, this message translates to:
  /// **'انتهت صلاحية رمز QR. اطلب من المدرس التحديث.'**
  String get errorQrExpired;

  /// No description provided for @errorNotEnrolled.
  ///
  /// In ar, this message translates to:
  /// **'أنت غير مسجل في هذه المجموعة.'**
  String get errorNotEnrolled;

  /// No description provided for @language.
  ///
  /// In ar, this message translates to:
  /// **'اللغة'**
  String get language;

  /// No description provided for @arabic.
  ///
  /// In ar, this message translates to:
  /// **'العربية'**
  String get arabic;

  /// No description provided for @english.
  ///
  /// In ar, this message translates to:
  /// **'الإنجليزية'**
  String get english;

  /// No description provided for @greeting.
  ///
  /// In ar, this message translates to:
  /// **'مرحباً، {name}'**
  String greeting(String name);

  /// No description provided for @sessionsAttended.
  ///
  /// In ar, this message translates to:
  /// **'{attended} من {total} جلسة'**
  String sessionsAttended(int attended, int total);

  /// No description provided for @teacher.
  ///
  /// In ar, this message translates to:
  /// **'د. {name}'**
  String teacher(String name);

  /// No description provided for @scanInstruction.
  ///
  /// In ar, this message translates to:
  /// **'وجّه الكاميرا نحو رمز QR المعروض من قبل المدرس'**
  String get scanInstruction;

  /// No description provided for @attendanceRecorded.
  ///
  /// In ar, this message translates to:
  /// **'تم تسجيل الحضور'**
  String get attendanceRecorded;

  /// No description provided for @attendanceFlagged.
  ///
  /// In ar, this message translates to:
  /// **'الحضور قيد المراجعة'**
  String get attendanceFlagged;

  /// No description provided for @markedPresent.
  ///
  /// In ar, this message translates to:
  /// **'لقد تم تسجيلك حاضراً.'**
  String get markedPresent;

  /// No description provided for @flaggedReview.
  ///
  /// In ar, this message translates to:
  /// **'الحضور قيد المراجعة.'**
  String get flaggedReview;

  /// No description provided for @submissionFailed.
  ///
  /// In ar, this message translates to:
  /// **'فشل الإرسال'**
  String get submissionFailed;

  /// No description provided for @micError.
  ///
  /// In ar, this message translates to:
  /// **'خطأ في الميكروفون'**
  String get micError;

  /// No description provided for @micLoading.
  ///
  /// In ar, this message translates to:
  /// **'تهيئة الميك...'**
  String get micLoading;

  /// No description provided for @deviceBound.
  ///
  /// In ar, this message translates to:
  /// **'الجهاز المرتبط: هذا الجهاز ✓'**
  String get deviceBound;

  /// No description provided for @logoutConfirm.
  ///
  /// In ar, this message translates to:
  /// **'هل تريد تسجيل الخروج؟'**
  String get logoutConfirm;

  /// No description provided for @cancel.
  ///
  /// In ar, this message translates to:
  /// **'إلغاء'**
  String get cancel;

  /// No description provided for @filterAll.
  ///
  /// In ar, this message translates to:
  /// **'الكل'**
  String get filterAll;

  /// No description provided for @scoreLabel.
  ///
  /// In ar, this message translates to:
  /// **'{score}/100'**
  String scoreLabel(int score);
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) =>
      <String>['ar', 'en'].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'ar':
      return AppLocalizationsAr();
    case 'en':
      return AppLocalizationsEn();
  }

  throw FlutterError(
    'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
    'an issue with the localizations generation tool. Please file an issue '
    'on GitHub with a reproducible sample app and the gen-l10n configuration '
    'that was used.',
  );
}
