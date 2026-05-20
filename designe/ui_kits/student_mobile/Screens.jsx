// Screens.jsx — student mobile screens
const { useState, useEffect } = React;

function LoginScreen({ onLogin }) {
  const [pwVisible, setPwVisible] = useState(false);
  return (
    <div style={{
      flex: 1, padding: '32px 24px 24px', display: 'flex', flexDirection: 'column',
      background: SA.surface, fontFamily: SA.font,
    }}>
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: 20, marginBottom: 28 }}>
        <img src="../../assets/logo.svg" width="56" height="56"/>
      </div>
      <div style={{ fontFamily: SA.display, fontSize: 26, fontWeight: 600, color: SA.fg1, letterSpacing: -0.3 }}>
        Welcome back
      </div>
      <div style={{ fontSize: 14, color: SA.fg2, marginTop: 4, marginBottom: 28 }}>
        Sign in to your student account
      </div>
      <label style={{ fontSize: 13, fontWeight: 500, color: SA.fg1, marginBottom: 6 }}>Email</label>
      <div style={{ position: 'relative', marginBottom: 16 }}>
        <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: SA.fg3 }}>✉</span>
        <input defaultValue="sara.al-hakim@sham.edu" style={{
          width: '100%', height: 48, paddingLeft: 38, paddingRight: 12, border: `1px solid ${SA.borderStrong}`,
          borderRadius: 6, fontSize: 15, fontFamily: SA.font, background: '#fff', color: SA.fg1, boxSizing: 'border-box', outline: 'none',
        }}/>
      </div>
      <label style={{ fontSize: 13, fontWeight: 500, color: SA.fg1, marginBottom: 6 }}>Password</label>
      <div style={{ position: 'relative', marginBottom: 8 }}>
        <input type={pwVisible ? 'text' : 'password'} defaultValue="password123" style={{
          width: '100%', height: 48, paddingLeft: 12, paddingRight: 44, border: `1px solid ${SA.borderStrong}`,
          borderRadius: 6, fontSize: 15, fontFamily: SA.font, background: '#fff', color: SA.fg1, boxSizing: 'border-box', outline: 'none',
        }}/>
        <button onClick={() => setPwVisible(v => !v)} style={{
          position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
          background: 'transparent', border: 'none', cursor: 'pointer', color: SA.fg2, fontSize: 16, padding: 8,
        }}>{pwVisible ? '🙈' : '👁'}</button>
      </div>
      <button style={{
        alignSelf: 'flex-start', background: 'none', border: 'none', color: SA.primary,
        fontSize: 13, fontWeight: 500, padding: 0, cursor: 'pointer', marginBottom: 24,
      }}>Forgot password?</button>
      <Btn full onClick={onLogin}>Sign In</Btn>
      <div style={{ flex: 1 }}/>
      <div style={{ textAlign: 'center', fontSize: 11, color: SA.fg3, marginTop: 12 }}>
        v2.1.0 · International Sham University
      </div>
    </div>
  );
}

function BottomNav({ active, onChange }) {
  const tabs = [
    { id: 'home', label: 'Home', icon: '⌂' },
    { id: 'scan', label: 'Attendance', icon: '◎' },
    { id: 'hist', label: 'History', icon: '☰' },
    { id: 'prof', label: 'Profile', icon: '◉' },
  ];
  return (
    <div style={{
      height: 64, borderTop: `1px solid ${SA.border}`, background: '#fff',
      display: 'flex', justifyContent: 'space-around', alignItems: 'center', flexShrink: 0,
    }}>
      {tabs.map(t => (
        <button key={t.id} onClick={() => onChange(t.id)} style={{
          background: 'transparent', border: 'none', cursor: 'pointer', padding: '6px 12px',
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
          color: active === t.id ? SA.primary : SA.fg2,
          fontFamily: SA.font, fontSize: 11, fontWeight: 500,
        }}>
          <span style={{ fontSize: 20 }}>{t.icon}</span>
          {t.label}
        </button>
      ))}
    </div>
  );
}

function HomeScreen({ onScanNow, onTabChange }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: SA.surface }}>
      <div style={{ flex: 1, overflowY: 'auto', padding: '20px 16px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <div style={{ fontSize: 13, color: SA.fg2, fontFamily: SA.font }}>Good morning,</div>
            <div style={{ fontFamily: SA.display, fontSize: 22, fontWeight: 600, color: SA.fg1 }}>Sara Al-Hakim</div>
          </div>
          <Avatar name="Sara Al-Hakim" size={40}/>
        </div>

        {/* Active banner */}
        <div style={{
          background: SA.primary, color: '#fff', borderRadius: 12, padding: 14,
          display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20,
          boxShadow: '0 8px 24px rgba(27,63,122,0.25)',
        }}>
          <div style={{
            width: 40, height: 40, borderRadius: 999, background: 'rgba(255,255,255,0.18)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20,
          }}>⚡</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: SA.font, fontSize: 13, opacity: 0.85 }}>Active session in</div>
            <div style={{ fontFamily: SA.display, fontSize: 16, fontWeight: 600 }}>Data Structures</div>
          </div>
          <button onClick={onScanNow} style={{
            background: '#fff', color: SA.primary, border: 'none', borderRadius: 8,
            height: 36, padding: '0 14px', fontFamily: SA.font, fontWeight: 600, fontSize: 13, cursor: 'pointer',
          }}>Scan Now</button>
        </div>

        {/* Quick stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 24 }}>
          {[
            { v: '42', l: 'Attended' }, { v: '86%', l: 'Average' }, { v: '5', l: 'This week' },
          ].map((s, i) => (
            <div key={i} style={{
              background: '#fff', border: `1px solid ${SA.border}`, borderRadius: 12, padding: 12,
              boxShadow: '0 1px 2px rgba(15,23,42,0.04)',
            }}>
              <div style={{ fontFamily: SA.display, fontSize: 20, fontWeight: 600, color: SA.fg1 }}>{s.v}</div>
              <div style={{ fontSize: 11, color: SA.fg2, marginTop: 2 }}>{s.l}</div>
            </div>
          ))}
        </div>

        <div style={{ fontFamily: SA.display, fontSize: 15, fontWeight: 600, color: SA.fg1, marginBottom: 10 }}>
          My Subjects
        </div>

        {[
          { subj: 'Data Structures', code: 'CS-204 · Dr. Haddad', pct: 82, live: true, color: SA.primary },
          { subj: 'Linear Algebra', code: 'MA-202 · Dr. Nasrallah', pct: 74, color: '#7C3AED' },
          { subj: 'Database Systems', code: 'CS-302 · Dr. Farouq', pct: 91, color: SA.accent },
          { subj: 'Philosophy of Science', code: 'PH-101 · Dr. Mansour', pct: 55, color: SA.warning },
        ].map((g, i) => (
          <div key={i} style={{
            background: '#fff', border: `1px solid ${g.live ? SA.accent : SA.border}`,
            borderRadius: 12, padding: 14, marginBottom: 10,
            display: 'flex', alignItems: 'center', gap: 14,
            boxShadow: g.live ? '0 0 0 2px rgba(14,165,160,0.25)' : '0 1px 2px rgba(15,23,42,0.04)',
          }}>
            <Ring value={g.pct} size={48}/>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontFamily: SA.display, fontSize: 15, fontWeight: 600, color: SA.fg1 }}>{g.subj}</div>
              <div style={{ fontSize: 12, color: SA.fg2, marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{g.code}</div>
            </div>
            {g.live && <Pill tone="live">LIVE</Pill>}
          </div>
        ))}
      </div>
      <BottomNav active="home" onChange={onTabChange}/>
    </div>
  );
}

function AttendanceScreen({ state = 1, onState, onDone }) {
  // States: 1 ready, 2 QR detected, 3 submitting, 4 success, 5 failed
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#0F172A', color: '#fff', position: 'relative' }}>
      {/* header */}
      <div style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <button onClick={onDone} style={{
          width: 36, height: 36, borderRadius: 999, background: 'rgba(255,255,255,0.1)', border: 'none',
          color: '#fff', fontSize: 20, cursor: 'pointer',
        }}>←</button>
        <div style={{ fontFamily: SA.display, fontSize: 17, fontWeight: 600 }}>Scan Attendance</div>
      </div>

      {state === 1 || state === 2 || state === 3 ? (
        <>
          {/* viewfinder */}
          <div style={{ padding: '12px 20px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div style={{
              aspectRatio: '1/1', background: '#1E293B', borderRadius: 20, position: 'relative',
              overflow: 'hidden', maxHeight: 300, margin: '0 auto', width: '100%',
            }}>
              {/* fake QR preview at state 2+ */}
              {state >= 2 && (
                <div style={{
                  position: 'absolute', inset: '18%', background: '#fff', borderRadius: 8,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <div style={{
                    width: '80%', height: '80%',
                    backgroundImage: 'repeating-linear-gradient(0deg, #0F172A 0, #0F172A 4px, #fff 4px, #fff 8px), repeating-linear-gradient(90deg, #0F172A 0, #0F172A 4px, #fff 4px, transparent 8px)',
                    backgroundBlendMode: 'multiply',
                  }}/>
                </div>
              )}
              {/* corner brackets */}
              {[[0,0,0,0],[0,1,0,0],[1,0,0,0],[1,1,0,0]].map((c, i) => (
                <div key={i} style={{
                  position: 'absolute',
                  [c[0]?'right':'left']: 16, [c[1]?'bottom':'top']: 16,
                  width: 30, height: 30,
                  borderTop: c[1] ? 'none' : `3px solid ${state >= 2 ? SA.success : SA.accent}`,
                  borderBottom: c[1] ? `3px solid ${state >= 2 ? SA.success : SA.accent}` : 'none',
                  borderLeft: c[0] ? 'none' : `3px solid ${state >= 2 ? SA.success : SA.accent}`,
                  borderRight: c[0] ? `3px solid ${state >= 2 ? SA.success : SA.accent}` : 'none',
                  borderRadius: c[0]===c[1] ? '0 0 6px 0' : '0',
                  transition: 'border-color 300ms',
                }}/>
              ))}
              {state === 2 && (
                <div style={{
                  position: 'absolute', top: 12, left: '50%', transform: 'translateX(-50%)',
                  background: SA.success, color: '#fff', padding: '4px 12px', borderRadius: 999,
                  fontFamily: SA.font, fontSize: 12, fontWeight: 600,
                }}>QR verified ✓</div>
              )}
              {state === 3 && (
                <div style={{
                  position: 'absolute', inset: 0, background: 'rgba(22,163,74,0.15)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontFamily: SA.display, fontWeight: 600, fontSize: 18, color: '#fff',
                }}>Submitting…</div>
              )}
            </div>
            <div style={{ textAlign: 'center', marginTop: 20, fontFamily: SA.font, fontSize: 15, color: '#CBD5E1' }}>
              {state === 1 && 'Point at the QR code on the screen'}
              {state === 2 && 'Waiting for sound signal…'}
              {state === 3 && 'Both checks passed!'}
            </div>
          </div>

          {/* Mic status */}
          <div style={{ padding: '16px 20px 24px', display: 'flex', alignItems: 'center', gap: 14, borderTop: '1px solid #1E293B' }}>
            <div style={{
              width: 44, height: 44, borderRadius: 999, background: 'rgba(14,165,160,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20,
              position: 'relative', flexShrink: 0,
            }}>🎤
              <div style={{
                position: 'absolute', inset: -4, borderRadius: 999, border: `2px solid ${SA.accent}`,
                animation: 'sa-pulse 1.8s infinite',
              }}/>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', gap: 3, alignItems: 'end', height: 24, marginBottom: 4 }}>
                {[0.3,0.6,0.9,0.7,0.45,0.75,0.55,0.35,0.6,0.5].map((h, i) => (
                  <div key={i} style={{
                    width: 3, height: h*100+'%', background: state >= 2 ? SA.success : SA.accent, borderRadius: 999,
                    animation: `sa-wave 1.2s ease-in-out ${i*0.07}s infinite`,
                  }}/>
                ))}
              </div>
              <div style={{ fontSize: 12, color: '#94A3B8', fontFamily: SA.font }}>
                {state < 2 ? 'Listening for room signal…' : state === 2 ? 'Analysing frequency…' : 'Sound verified ✓'}
              </div>
            </div>
          </div>

          {/* debug controls (demo only) */}
          <div style={{ padding: '0 20px 16px', display: 'flex', gap: 6, opacity: 0.4 }}>
            {[1,2,3,4,5].map(n => (
              <button key={n} onClick={() => onState(n)} style={{
                flex: 1, height: 28, borderRadius: 6, background: 'transparent',
                border: '1px solid #334155', color: '#94A3B8', fontSize: 11, cursor: 'pointer',
              }}>S{n}</button>
            ))}
          </div>
        </>
      ) : state === 4 ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24, background: '#0F172A' }}>
          <div style={{
            width: 96, height: 96, borderRadius: 999, background: SA.success,
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 52, color: '#fff',
            boxShadow: '0 0 0 12px rgba(22,163,74,0.15)', marginBottom: 20,
          }}>✓</div>
          <div style={{ fontFamily: SA.display, fontSize: 24, fontWeight: 700 }}>Attendance Recorded</div>
          <div style={{ color: '#94A3B8', fontSize: 14, marginTop: 4, marginBottom: 24 }}>Data Structures · 9:35 AM</div>

          <div style={{ background: '#1E293B', borderRadius: 12, padding: 16, width: '100%', maxWidth: 280 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 10 }}>
              <span style={{ color: '#94A3B8' }}>QR Code</span>
              <span style={{ color: SA.success, fontWeight: 600 }}>✓ Verified</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 10 }}>
              <span style={{ color: '#94A3B8' }}>Sound Token</span>
              <span style={{ color: SA.success, fontWeight: 600 }}>✓ Verified</span>
            </div>
            <div style={{ height: 1, background: '#334155', margin: '10px 0' }}/>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: '#94A3B8', fontSize: 13 }}>Score</span>
              <span style={{ fontFamily: SA.mono, fontSize: 18, fontWeight: 600, color: SA.success }}>95/100</span>
            </div>
          </div>

          <div style={{ flex: 1 }}/>
          <Btn variant="accent" full onClick={onDone} style={{ marginTop: 24, maxWidth: 280 }}>Done</Btn>
        </div>
      ) : (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <div style={{
            width: 96, height: 96, borderRadius: 999, background: SA.danger,
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 52, color: '#fff',
            boxShadow: '0 0 0 12px rgba(220,38,38,0.15)', marginBottom: 20,
          }}>✕</div>
          <div style={{ fontFamily: SA.display, fontSize: 22, fontWeight: 700 }}>Attendance Rejected</div>
          <div style={{ color: '#CBD5E1', fontSize: 14, marginTop: 8, textAlign: 'center', maxWidth: 260, lineHeight: 1.45 }}>
            Sound signal not detected — are you inside the classroom?
          </div>
          <div style={{ flex: 1 }}/>
          <Btn variant="accent" full onClick={() => onState(1)} style={{ marginBottom: 10, maxWidth: 280 }}>Try Again</Btn>
          <button style={{
            background: 'transparent', border: 'none', color: SA.accent, fontFamily: SA.font,
            fontSize: 13, fontWeight: 500, padding: 8, cursor: 'pointer',
          }}>Need help?</button>
        </div>
      )}

      <style>{`
        @keyframes sa-pulse { 0% { opacity: 0.8; transform: scale(1);} 100% { opacity: 0; transform: scale(1.5);}}
        @keyframes sa-wave { 0%,100% { transform: scaleY(0.5);} 50% { transform: scaleY(1);}}
      `}</style>
    </div>
  );
}

function HistoryScreen({ onTabChange }) {
  const [filter, setFilter] = useState('all');
  const items = [
    { subj: 'Data Structures', date: 'Mon · Apr 14 · 9:30 AM', status: 'present', qr: true, sound: true },
    { subj: 'Linear Algebra', date: 'Mon · Apr 14 · 11:00 AM', status: 'late', qr: true, sound: true },
    { subj: 'Database Systems', date: 'Sun · Apr 13 · 1:30 PM', status: 'present', qr: true, sound: true },
    { subj: 'Philosophy of Science', date: 'Sun · Apr 13 · 3:00 PM', status: 'absent', qr: false, sound: false },
    { subj: 'Data Structures', date: 'Thu · Apr 10 · 9:30 AM', status: 'present', qr: true, sound: false },
  ];
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: SA.surface }}>
      <div style={{ padding: '16px 16px 12px' }}>
        <div style={{ fontFamily: SA.display, fontSize: 22, fontWeight: 600, color: SA.fg1, marginBottom: 12 }}>History</div>
        <div style={{ display: 'flex', gap: 6, background: '#fff', border: `1px solid ${SA.border}`, borderRadius: 999, padding: 4 }}>
          {['all', 'present', 'late', 'absent'].map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{
              flex: 1, height: 32, borderRadius: 999, border: 'none', cursor: 'pointer',
              background: filter === f ? SA.primary : 'transparent',
              color: filter === f ? '#fff' : SA.fg2,
              fontFamily: SA.font, fontSize: 12, fontWeight: 600, textTransform: 'capitalize',
            }}>{f}</button>
          ))}
        </div>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', padding: '0 16px 24px' }}>
        <div style={{ fontSize: 11, color: SA.fg2, fontFamily: SA.font, fontWeight: 500, margin: '8px 0', letterSpacing: 0.5, textTransform: 'uppercase' }}>
          April · 8 of 10 attended (80%)
        </div>
        {items.map((it, i) => (
          <div key={i} style={{
            background: '#fff', border: `1px solid ${SA.border}`, borderRadius: 12, padding: 14,
            marginBottom: 8, boxShadow: '0 1px 2px rgba(15,23,42,0.04)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 6 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: SA.display, fontSize: 14, fontWeight: 600, color: SA.fg1 }}>{it.subj}</div>
                <div style={{ fontSize: 12, color: SA.fg2, marginTop: 2 }}>{it.date}</div>
              </div>
              <Pill tone={it.status}>{it.status.toUpperCase()}</Pill>
            </div>
            <VerifyBadge qr={it.qr} sound={it.sound}/>
          </div>
        ))}
      </div>
      <BottomNav active="hist" onChange={onTabChange}/>
    </div>
  );
}

function ProfileScreen({ onTabChange, onLogout }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: SA.surface }}>
      <div style={{ flex: 1, overflowY: 'auto', padding: '20px 16px 24px', textAlign: 'center' }}>
        <Avatar name="Sara Al-Hakim" size={80} color={SA.primary}/>
        <div style={{ fontFamily: SA.display, fontSize: 20, fontWeight: 600, color: SA.fg1, marginTop: 12 }}>Sara Al-Hakim</div>
        <div style={{ fontFamily: SA.mono, fontSize: 12, color: SA.fg2, marginTop: 2 }}>2024-CS-0137</div>
        <div style={{ fontSize: 12, color: SA.fg2 }}>sara.al-hakim@sham.edu</div>

        <div style={{ display: 'flex', gap: 8, marginTop: 20, marginBottom: 24 }}>
          {[{v:'6', l:'Subjects'}, {v:'48', l:'Sessions'}, {v:'86%', l:'Attendance'}].map((s,i) => (
            <div key={i} style={{
              flex: 1, background: '#fff', border: `1px solid ${SA.border}`, borderRadius: 12, padding: 12,
            }}>
              <div style={{ fontFamily: SA.display, fontSize: 18, fontWeight: 600, color: SA.fg1 }}>{s.v}</div>
              <div style={{ fontSize: 11, color: SA.fg2, marginTop: 2 }}>{s.l}</div>
            </div>
          ))}
        </div>

        <div style={{ textAlign: 'left' }}>
          <div style={{ fontSize: 11, color: SA.fg2, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, margin: '0 4px 8px' }}>Settings</div>
          {[
            { t: 'Notifications', d: 'Session reminders on' },
            { t: 'Language', d: 'English · العربية' },
            { t: 'Device compatibility test', d: 'Check ultrasonic support' },
          ].map((r,i) => (
            <div key={i} style={{
              background: '#fff', border: `1px solid ${SA.border}`, borderRadius: 10, padding: 12,
              marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 500, color: SA.fg1 }}>{r.t}</div>
                <div style={{ fontSize: 12, color: SA.fg2, marginTop: 2 }}>{r.d}</div>
              </div>
              <span style={{ color: SA.fg3 }}>›</span>
            </div>
          ))}
        </div>

        <button onClick={onLogout} style={{
          marginTop: 16, width: '100%', height: 44, borderRadius: 8, background: '#fff',
          border: '1px solid #FECACA', color: SA.danger, fontFamily: SA.font, fontWeight: 600, fontSize: 14,
          cursor: 'pointer',
        }}>Log out</button>
      </div>
      <BottomNav active="prof" onChange={onTabChange}/>
    </div>
  );
}

Object.assign(window, { LoginScreen, HomeScreen, AttendanceScreen, HistoryScreen, ProfileScreen, BottomNav });
