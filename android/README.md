# SmartAttend Android (Student App)

Kotlin + MVVM. To be scaffolded in Phase 4.

## Planned stack

- Kotlin 2.x, AGP 8.x, minSdk 24, targetSdk 34
- Hilt for DI
- Retrofit 2 + OkHttp for the API (`http://<lan-ip>:4000`)
- Room for offline attendance queue + cached groups
- DataStore for auth tokens
- ML Kit Barcode Scanning for QR
- ggwave (JNI wrapper) for ultrasonic decode
- AudioRecord (UNPROCESSED source) at 48 kHz mono

## Screens

1. Login (email + password)
2. My Groups — attendance % per group
3. Scan — simultaneous QR + microphone capture, shows accepted/rejected
4. History — past attendance with scores
5. Device Compatibility Test — emits a test tone via test endpoint and verifies capture

## Submission payload

```
POST /attendance/submit
{
  "sessionId": "<from QR payload>",
  "qrPayload": "<raw scanned QR text>",
  "soundToken": "<16 hex chars decoded from ggwave>",
  "deviceFingerprint": "<SHA-256 of AndroidID + Build.MODEL>"
}
```

## Offline queue

Persist unsent submissions in Room `pending_submissions` table; flush on connectivity change via WorkManager.
