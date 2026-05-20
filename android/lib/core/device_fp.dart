import 'dart:io';
import 'dart:convert';
import 'package:crypto/crypto.dart';
import 'package:device_info_plus/device_info_plus.dart';

Future<String> deviceFingerprint() async {
  final plugin = DeviceInfoPlugin();
  String raw;
  if (Platform.isAndroid) {
    final info = await plugin.androidInfo;
    raw = '${info.id}:${info.model}:${info.brand}';
  } else if (Platform.isIOS) {
    final info = await plugin.iosInfo;
    raw = '${info.identifierForVendor ?? ''}:${info.model}';
  } else {
    raw = 'unknown:device';
  }
  return sha256.convert(utf8.encode(raw)).toString().substring(0, 32);
}
