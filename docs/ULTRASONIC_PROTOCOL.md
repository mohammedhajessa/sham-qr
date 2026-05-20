# SmartAttend Ultrasonic Protocol

Single source of truth for the audio side-channel. Web emitter, Android listener, and backend token service all conform to this doc. Changing any value here is a breaking change — bump the version.

**Protocol version: 1**

## Stack

| Layer           | Choice                                                    |
| --------------- | --------------------------------------------------------- |
| Library         | `ggwave` (WASM on web, native JNI on Android)             |
| ggwave protocol | `GGWAVE_PROTOCOL_ULTRASOUND_FAST` (id `6`)                |
| Carrier band    | ~15–17 kHz (inaudible to most adults, speaker-reachable)  |
| Sample rate     | 48 000 Hz (capture and playback)                          |
| Sample format   | 32-bit float, mono                                        |

## Payload

The emitter transmits the **16-hex-character `soundToken`** exactly as returned by the backend:

```
soundToken = tokenFor(sessionSecret, sessionId, now).slice(0, 16)
```

- ASCII only (`0-9a-f`), 16 bytes on the wire.
- No framing, no checksum — ggwave's own error-correction is the integrity layer.

## Emission cadence

- Backend window is **10 000 ms**.
- Emitter must broadcast the *current* token continuously while a session is active.
- One ggwave "fast ultrasound" emission is ~1.5 s. Re-emit on a **3 s** cadence so any student joining mid-window catches the token within one window.
- When the backend rotates the token (new SSE `token` event), the emitter must pick it up on the next cadence tick — do not interrupt an in-flight emission.

## Verification (student side)

- Listener decodes continuously while the submit screen is open.
- The most recent decoded token is attached to `POST /attendance/submit` as `soundToken`.
- Backend accepts the token if it matches the current window OR the previous window (1-window tolerance for clock skew and emission latency).

## Known constraints

- Browser autoplay policy: emitter requires a user gesture to `resume()` the `AudioContext`.
- Android mic must use `MediaRecorder.AudioSource.UNPROCESSED` to bypass voice-band filtering that would strip the 15–17 kHz carrier.
- Laptop speakers vary; demo setup assumes the teacher's device has usable >15 kHz response.
