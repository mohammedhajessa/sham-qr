import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import QRCanvas from '../../components/QRCanvas.js';
import { useBroadcaster } from '../../hooks/useBroadcaster.js';
import { useSoundSettings } from '../../hooks/useSoundSettings.js';
import { useQrStream } from '../../hooks/useQrStream.js';
import { useLiveAttendance } from '../../hooks/useLiveAttendance.js';
import { activateSession, endSession, getSession } from '../../lib/api/sessions.js';
import { ApiError } from '../../lib/api/client.js';
import type { SessionDetail } from '../../lib/api/types.js';
import { Btn, Pill, Avatar, Score, statusPill } from '../../components/ui.js';
import * as Icons from '../../components/Icons.js';
import ar from '../../lib/ar.js';

export default function LiveSessionPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [session, setSession] = useState<SessionDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [emitterOn, setEmitterOn] = useState(false);
  const [ending, setEnding] = useState(false);
  const [attendTab, setAttendTab] = useState<'present' | 'all' | 'rejected'>('present');
  const [countdown, setCountdown] = useState(10);
  const [fullscreen, setFullscreen] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const broadcaster = useBroadcaster();
  const sound = useSoundSettings();
  const [soundOpen, setSoundOpen] = useState(false);
  const active = session?.state === 'ACTIVE';
  const qr = useQrStream(id, active);
  const live = useLiveAttendance(id, active);

  // Load + auto-activate session
  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    (async () => {
      try {
        let s = await getSession(id);
        if (s.state === 'CREATED') {
          await activateSession(id);
          s = await getSession(id);
        }
        if (!cancelled) setSession(s);
      } catch (err) {
        if (!cancelled) setError(err instanceof ApiError ? err.message : ar.loadFailed);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  // Keep broadcaster in sync with sound settings whenever they change.
  useEffect(() => {
    broadcaster.setVolume(sound.volume);
    broadcaster.setShiftHz(sound.shiftHz);
  }, [sound.volume, sound.shiftHz, broadcaster]);

  // Drive broadcaster from qr-stream token
  useEffect(() => {
    if (!qr.token) return;
    try { broadcaster.setToken(qr.token.soundToken); } catch { /* ignore */ }
  }, [qr.token, broadcaster]);

  // Countdown timer synced to token window
  useEffect(() => {
    if (!qr.token) return;
    const expiresAt = qr.token.expiresAt;
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
      setCountdown(remaining);
    }, 250);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [qr.token]);

  const startEmit = async () => {
    try { await broadcaster.start(); setEmitterOn(true); }
    catch (err) { setError(err instanceof Error ? err.message : 'خطأ في الصوت'); }
  };

  const end = async () => {
    if (!id) return;
    setEnding(true);
    try {
      const result = await endSession(id);
      broadcaster.stop();
      alert(`تم إنهاء الجلسة. تم تسجيل ${result.absentMarked} طالب كغائب.`);
      navigate('/teacher/sessions');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'فشل إنهاء الجلسة');
      setEnding(false);
    }
  };

  const stats = useMemo(() => {
    const present = live.records.filter((r) => r.status === 'PRESENT').length;
    const flagged = live.records.filter((r) => r.status === 'FLAGGED').length;
    const total   = live.records.length;
    const rejected = live.rejected.length;
    return { present, flagged, total, rejected };
  }, [live.records, live.rejected]);

  // Fullscreen ESC handling
  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setFullscreen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [fullscreen]);

  const visibleRecords = attendTab === 'present'
    ? live.records.filter((r) => r.status === 'PRESENT' || r.status === 'FLAGGED')
    : live.records;

  const cntWarn = countdown <= 3;

  if (error && !session) return (
    <div className="shell-body"><p className="form-error">{error}</p></div>
  );
  if (!session) return (
    <div className="shell-body"><p className="text-muted">جارٍ تحميل الجلسة…</p></div>
  );
  if (session.state === 'ENDED') return (
    <>
      <div className="shell-header">
        <div><div className="shell-subtitle">الجلسة</div><h1>انتهت الجلسة</h1></div>
      </div>
      <div className="shell-body">
        <div className="sa-card sa-card-form">
          <p>{session.group?.name} · {session.classroom?.name}</p>
          <p className="text-muted">هذه الجلسة لم تعد نشطة.</p>
          <Btn variant="secondary" onClick={() => navigate('/teacher/sessions')}>
            <Icons.ArrowLeft size={14} /> الرجوع إلى الجلسات
          </Btn>
        </div>
      </div>
    </>
  );

  return (
    <>
      <div className="shell-header">
        <div>
          <div className="shell-subtitle">جلسة نشطة</div>
          <h1>{session.group?.name}</h1>
        </div>
        <div className="shell-actions">
          <Btn variant="secondary" onClick={() => setFullscreen(true)}>
            <Icons.Maximize size={14} /> ملء الشاشة
          </Btn>
          {!emitterOn
            ? <Btn variant="accent" onClick={startEmit}>
                <Icons.Volume2 size={14} /> تفعيل الصوت
              </Btn>
            : <Btn variant="secondary" onClick={() => { broadcaster.stop(); setEmitterOn(false); }}>
                <Icons.VolumeX size={14} /> كتم
              </Btn>
          }
          <Btn variant="danger-solid" onClick={end} disabled={ending}>
            <Icons.Square size={14} />
            {ending ? ar.endingDots : ar.endSession}
          </Btn>
        </div>
      </div>

      <div className="shell-body">
        {error && <p className="form-error" style={{ marginBottom: 12 }}>{error}</p>}

        <div className="live-layout">
          {/* QR panel */}
          <div className={`qr-card ${qr.connected ? 'qr-card-live' : ''}`}>
            <div className="qr-card-header">
              {qr.connected
                ? <Pill tone="live">مباشر</Pill>
                : <Pill tone="neutral">جارٍ الاتصال…</Pill>
              }
              <span>{session.classroom?.name} · بدأ {new Date(session.startAt).toLocaleTimeString('ar-SY', { hour: '2-digit', minute: '2-digit' })}</span>
            </div>

            <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
              <div className="qr-canvas-wrap">
                {qr.token
                  ? <QRCanvas value={qr.token.qrPayload} size={240} />
                  : <div style={{ width: 240, height: 240, background: 'var(--sa-surface)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--sa-fg-3)', fontSize: 13 }}>بانتظار البث…</div>
                }
              </div>

              <div style={{ flex: 1, minWidth: 180 }}>
                <div style={{ marginBottom: 4, fontSize: 11, fontWeight: 600, color: 'var(--sa-fg-2)', textTransform: 'uppercase', letterSpacing: '.5px' }}>رمز الصوت</div>
                <div className="text-mono" style={{ fontSize: 18, fontWeight: 600, color: 'var(--sa-fg-1)', marginBottom: 20, letterSpacing: 1 }}>
                  {qr.token?.soundToken ?? '—'}
                </div>

                <div className="qr-refresh">
                  <div className="qr-refresh-row">
                    <span className="qr-refresh-label">يتجدد خلال</span>
                    <span className={`qr-timer${cntWarn ? ' warn' : ''}`}>
                      00:{String(countdown).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="qr-bar">
                    <div
                      className={`qr-bar-fill${cntWarn ? ' warn' : ''}`}
                      style={{ width: `${(countdown / 10) * 100}%` }}
                    />
                  </div>
                </div>

                {/* Sound badge + settings panel */}
                <div style={{ marginTop: 20 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className={`sound-badge${emitterOn ? '' : ' sound-muted'}`} style={{ flex: 1 }}>
                      <div className="sound-badge-icon">
                        {emitterOn ? <Icons.Volume2 size={16} /> : <Icons.VolumeX size={16} />}
                      </div>
                      <div>
                        <div className="sound-badge-label">
                          {emitterOn ? ar.broadcastingUltrasonic : ar.ultrasonicMuted}
                        </div>
                        <div className="sound-badge-sub">
                          {emitterOn
                            ? `غير مسموع · ${sound.carrierRange}`
                            : ar.enableSound}
                        </div>
                      </div>
                    </div>
                    <button
                      title={ar.speakerSettings}
                      onClick={() => setSoundOpen((o) => !o)}
                      style={{
                        background: soundOpen ? 'var(--sa-primary-soft)' : 'var(--sa-glass)',
                        border: '1px solid var(--sa-border)',
                        borderRadius: 'var(--sa-radius-sm)',
                        color: soundOpen ? 'var(--sa-primary)' : 'var(--sa-fg-2)',
                        width: 32, height: 32,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        cursor: 'pointer', flexShrink: 0,
                      }}
                    >
                      <Icons.Settings size={14} />
                    </button>
                  </div>

                  {soundOpen && (
                    <div style={{
                      marginTop: 10,
                      padding: '14px 16px',
                      background: 'var(--sa-glass)',
                      border: '1px solid var(--sa-border)',
                      borderRadius: 'var(--sa-radius-md)',
                      display: 'flex', flexDirection: 'column', gap: 12,
                    }}>
                      {/* Preset pills */}
                      <div>
                        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--sa-fg-3)', textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: 8 }}>
                          نوع السماعة
                        </div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {sound.presets.map((p) => (
                            <button
                              key={p.id}
                              onClick={() => sound.applyPreset(p.id)}
                              style={{
                                padding: '5px 12px',
                                borderRadius: 'var(--sa-radius-sm)',
                                border: '1px solid',
                                fontSize: 12,
                                fontWeight: 600,
                                cursor: 'pointer',
                                background: sound.presetId === p.id ? 'var(--sa-primary)' : 'var(--sa-surface)',
                                borderColor: sound.presetId === p.id ? 'var(--sa-primary)' : 'var(--sa-border)',
                                color: sound.presetId === p.id ? '#fff' : 'var(--sa-fg-2)',
                              }}
                            >
                              {p.id === 'laptop' ? 'حاسوب محمول' : p.id === 'external' ? 'سماعة خارجية' : p.id === 'hifi' ? 'عالية الدقة' : p.label}
                              <span style={{ opacity: .65, fontWeight: 400, marginLeft: 4 }}>{p.carrierRange}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Volume slider */}
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                          <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--sa-fg-3)', textTransform: 'uppercase', letterSpacing: '.5px' }}>
                            مستوى الصوت
                          </span>
                          <span style={{ fontSize: 12, fontFamily: 'var(--sa-font-mono)', color: 'var(--sa-fg-1)' }}>
                            {sound.volume} / 50
                          </span>
                        </div>
                        <input
                          type="range"
                          min={1} max={50}
                          value={sound.volume}
                          onChange={(e) => sound.setVolume(Number(e.target.value))}
                          style={{ width: '100%', accentColor: 'var(--sa-primary)' }}
                        />
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--sa-fg-3)', marginTop: 2 }}>
                          <span>أهدأ (سماعات قوية)</span>
                          <span>أعلى (سماعات ضعيفة)</span>
                        </div>
                      </div>

                      {/* Carrier shift slider */}
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                          <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--sa-fg-3)', textTransform: 'uppercase', letterSpacing: '.5px' }}>
                            إزاحة الحامل
                          </span>
                          <span style={{ fontSize: 12, fontFamily: 'var(--sa-font-mono)', color: 'var(--sa-fg-1)' }}>
                            {sound.carrierRange}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={1000} max={4000} step={500}
                          value={sound.shiftHz}
                          onChange={(e) => sound.setShiftHz(Number(e.target.value))}
                          style={{ width: '100%', accentColor: 'var(--sa-primary)' }}
                        />
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--sa-fg-3)', marginTop: 2 }}>
                          <span>توافق أعلى (سماعات الحاسوب)</span>
                          <span>خفاء أعلى (سماعات جيدة)</span>
                        </div>
                      </div>

                      <p style={{ margin: 0, fontSize: 11, color: 'var(--sa-fg-3)', lineHeight: 1.5 }}>
                        تُحفظ الإعدادات تلقائياً. إذا توقفت الهواتف عن الالتقاط، خفّض الإزاحة أو ارفع الصوت.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Attendance feed */}
          <div className="attendance-card">
            <div className="attendance-head">
              <h2>الحضور</h2>
              <span className="attendance-count">{stats.present} / {stats.total}</span>
            </div>
            <div className="attendance-progress">
              <div className="attendance-progress-fill" style={{ width: `${stats.total > 0 ? (stats.present / stats.total) * 100 : 0}%` }} />
            </div>

            <div className="attendance-tabs">
              <button
                className={`attendance-tab${attendTab === 'present' ? ' active' : ''}`}
                onClick={() => setAttendTab('present')}
              >
                حاضر ({stats.present}{stats.flagged > 0 ? `+${stats.flagged}` : ''})
              </button>
              <button
                className={`attendance-tab${attendTab === 'all' ? ' active' : ''}`}
                onClick={() => setAttendTab('all')}
              >
                الكل ({stats.total})
              </button>
              <button
                className={`attendance-tab${attendTab === 'rejected' ? ' active' : ''}`}
                onClick={() => setAttendTab('rejected')}
              >
                المرفوضة ({stats.rejected})
              </button>
            </div>

            <div className="student-list">
              {attendTab === 'rejected'
                ? live.rejected.length === 0
                  ? <p className="text-muted" style={{ paddingTop: 8, fontSize: 13 }}>لا توجد محاولات مرفوضة.</p>
                  : live.rejected.map((r, i) => (
                    <div key={`${r.studentId}-${i}`} className="student-row row-rejected">
                      <Avatar name={r.fullName} size={30} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="student-name">{r.fullName}</div>
                        <div className="student-meta">
                          {new Date(r.timestamp).toLocaleTimeString('ar-SY', { hour: '2-digit', minute: '2-digit' })}
                          {' · '}{r.universityNumber}
                        </div>
                        <div className="reason-tag">{r.code} — {r.reason}</div>
                      </div>
                    </div>
                  ))
                : visibleRecords.length === 0
                  ? <p className="text-muted" style={{ paddingTop: 8, fontSize: 13 }}>بانتظار تسجيل الطلاب…</p>
                  : visibleRecords
                      .slice()
                      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
                      .map((r) => (
                        <div key={r.id} className={`student-row${r.status === 'FLAGGED' ? ' row-flagged' : ''}`}>
                          <Avatar name={r.fullName} size={30} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div className="student-name">{r.fullName}</div>
                            <div className="student-meta">
                              {new Date(r.submittedAt).toLocaleTimeString('ar-SY', { hour: '2-digit', minute: '2-digit' })}
                              {' · '}
                              {r.qrValid ? '✓QR' : '✗QR'}
                              {' '}
                              {r.soundValid ? '✓Sound' : '✗Sound'}
                              {typeof r.distanceMeters === 'number' && ` · ${Math.round(r.distanceMeters)}m`}
                            </div>
                            {r.reason && <div className="reason-tag reason-tag-flag">{r.reason}</div>}
                          </div>
                          <Score value={r.verificationScore} />
                        </div>
                      ))
              }
            </div>
          </div>
        </div>
      </div>

      {fullscreen && qr.token && (
        <div className="qr-fullscreen">
          <button className="qr-fullscreen-close" onClick={() => setFullscreen(false)}>✕ خروج</button>
          <div className="qr-fullscreen-canvas">
            <QRCanvas value={qr.token.qrPayload} size={560} />
          </div>
          <div className={`qr-fullscreen-timer${cntWarn ? ' warn' : ''}`}>
            00:{String(countdown).padStart(2, '0')}
          </div>
          <div className="qr-fullscreen-token">{qr.token.soundToken}</div>
          <div style={{ fontSize: 13, opacity: .7 }}>
            {session.group?.name} · {session.classroom?.name} · {emitterOn ? 'بث الصوت مفعل' : 'الصوت مكتوم'}
          </div>
        </div>
      )}
    </>
  );
}
