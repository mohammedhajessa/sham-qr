import 'package:flutter_local_notifications/flutter_local_notifications.dart';

class NotificationService {
  static final _plugin = FlutterLocalNotificationsPlugin();

  static Future<void> init() async {
    const android = AndroidInitializationSettings('@mipmap/ic_launcher');
    const ios = DarwinInitializationSettings();
    await _plugin.initialize(
      const InitializationSettings(android: android, iOS: ios),
    );
  }

  static Future<void> notifySessionActive(String groupName) async {
    const androidDetails = AndroidNotificationDetails(
      'session_active',
      'Active Sessions',
      channelDescription: 'Notifies when a class session becomes active',
      importance: Importance.high,
      priority: Priority.high,
    );
    const details = NotificationDetails(
      android: androidDetails,
      iOS: DarwinNotificationDetails(),
    );
    await _plugin.show(
      0,
      'جلسة نشطة الآن',
      'ابدأ تسجيل حضورك في $groupName',
      details,
    );
  }
}
