// TeacherScreens.jsx — teacher web screens
const { useState, useEffect } = React;

function TeacherLogin({ onLogin }) {
  return (
    <div style={{
      minHeight: '100%', width: '100%',
      background: 'linear-gradient(135deg, #1B3F7A 0%, #0EA5A0 140%)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40,
      fontFamily: SA.font,
    }}>
      <div style={{
        background: '#fff', borderRadius: 16, padding: '40px 44px', width: 420,
        boxShadow: SA.shadow2, textAlign: 'center',
      }}>
        <img src="../../assets/logo.svg" width="48" height="48" style={{ margin: '0 auto 14px', display: 'block' }}/>
        <div style={{ fontFamily: SA.display, fontSize: 22, fontWeight: 600, color: SA.fg1 }}>International Sham University</div>
        <div style={{ fontSize: 13, color: SA.fg2, marginTop: 2, marginBottom: 28 }}>Teacher portal</div>

        <div style={{ textAlign: 'left' }}>
          <label style={{ fontSize: 12, fontWeight: 500, color: SA.fg1, display: 'block', marginBottom: 6 }}>Email</label>
          <input defaultValue="haddad@sham.edu" style={{
            width: '100%', height: 44, padding: '0 12px', border: `1px solid ${SA.borderStrong}`,
            borderRadius: 6, fontSize: 14, fontFamily: SA.font, boxSizing: 'border-box', marginBottom: 14,
          }}/>
          <label style={{ fontSize: 12, fontWeight: 500, color: SA.fg1, display: 'block', marginBottom: 6 }}>Password</label>
          <input type="password" defaultValue="password" style={{
            width: '100%', height: 44, padding: '0 12px', border: `1px solid ${SA.borderStrong}`,
            borderRadius: 6, fontSize: 14, fontFamily: SA.font, boxSizing: 'border-box', marginBottom: 20,
          }}/>
        </div>

        <WBtn onClick={onLogin} style={{ width: '100%', height: 44 }}>Sign In as Teacher</WBtn>
        <div style={{ fontSize: 11, color: SA.fg3, marginTop: 20 }}>v2.1.0 · SmartAttend</div>
      </div>
    </div>
  );
}

function MyGroupsScreen({ onStartSession, onNav }) {
  const groups = [
    { subj: 'Data Structures', code: 'CS-204', students: 38, pct: 82, live: true },
    { subj: 'Algorithms', code: 'CS-305', students: 32, pct: 77 },
    { subj: 'Database Systems II', code: 'CS-412', students: 28, pct: 88 },
    { subj: 'Intro to Programming', code: 'CS-101', students: 52, pct: 74 },
    { subj: 'Operating Systems', code: 'CS-310', students: 35, pct: 81 },
    { subj: 'Capstone Seminar', code: 'CS-499', students: 12, pct: 93 },
  ];
  return (
    <Shell
      role="teacher" active="groups" onNav={onNav}
      userName="Dr. Haddad" userSub="Computer Science"
      subtitle="Teacher"
      title="My Groups"
      actions={<WBtn variant="accent" onClick={() => onStartSession(groups[0])}>+ New Session</WBtn>}
    >
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 28 }}>
        <StatCard label="Total groups" value="6"/>
        <StatCard label="Total students" value="197"/>
        <StatCard label="Sessions this week" value="8" delta="+2 vs last" tone="up"/>
        <StatCard label="Avg attendance" value="82%" delta="+3%" tone="up"/>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
        {groups.map((g, i) => (
          <div key={i} style={{
            background: '#fff', border: `1px solid ${g.live ? SA.accent : SA.border}`,
            borderRadius: 12, padding: 20,
            boxShadow: g.live ? SA.shadow2 : SA.shadow1,
            position: 'relative',
          }}>
            {g.live && (
              <div style={{ position: 'absolute', top: 16, right: 16 }}>
                <WPill tone="live">LIVE</WPill>
              </div>
            )}
            <div style={{ fontFamily: SA.mono, fontSize: 11, color: SA.fg2, fontWeight: 500 }}>{g.code}</div>
            <div style={{ fontFamily: SA.display, fontSize: 18, fontWeight: 600, color: SA.fg1, marginTop: 4 }}>{g.subj}</div>
            <div style={{ fontSize: 13, color: SA.fg2, marginTop: 4 }}>{g.students} students</div>

            <div style={{ marginTop: 16, marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12 }}>
                <span style={{ color: SA.fg2 }}>Attendance rate</span>
                <span style={{ fontFamily: SA.mono, fontWeight: 600, color: SA.fg1 }}>{g.pct}%</span>
              </div>
              <div style={{ height: 6, background: SA.border, borderRadius: 999, overflow: 'hidden' }}>
                <div style={{
                  height: '100%', width: g.pct + '%',
                  background: g.pct >= 80 ? SA.success : g.pct >= 60 ? SA.warning : SA.danger,
                  borderRadius: 999,
                }}/>
              </div>
            </div>

            <WBtn variant={g.live ? 'accent' : 'primary'} onClick={() => onStartSession(g)} style={{ width: '100%' }}>
              {g.live ? 'View Active Session' : 'Start Session'}
            </WBtn>
          </div>
        ))}
      </div>
    </Shell>
  );
}

function ActiveSessionScreen({ group, onEnd, onNav, onFullscreen }) {
  const [countdown, setCountdown] = useState(7);
  useEffect(() => {
    const t = setInterval(() => setCountdown(c => c <= 0 ? 10 : c - 1), 1000);
    return () => clearInterval(t);
  }, []);
  const pct = countdown / 10;
  const barColor = countdown < 3 ? SA.warning : SA.accent;

  const students = [
    { name: 'Sara Al-Hakim', time: '9:31', score: 95, qr: true, sound: true },
    { name: 'Ahmad Khoury', time: '9:31', score: 88, qr: true, sound: true },
    { name: 'Layla Nassar', time: '9:32', score: 92, qr: true, sound: true },
    { name: 'Omar Tlass', time: '9:32', score: 76, qr: true, sound: true },
    { name: 'Rania Jaber', time: '9:33', score: 64, qr: true, sound: false },
    { name: 'Yousef Deeb', time: '9:33', score: 90, qr: true, sound: true },
    { name: 'Maya Shahin', time: '9:34', score: 71, qr: true, sound: true },
    { name: 'Karim Atrash', time: '9:34', score: 85, qr: true, sound: true },
  ];

  return (
    <Shell
      role="teacher" active="groups" onNav={onNav}
      userName="Dr. Haddad" userSub="Computer Science"
      subtitle="Active Session · CS-204"
      title={group?.subj || 'Data Structures'}
      actions={<>
        <WBtn variant="secondary" onClick={onFullscreen}>⛶ Fullscreen QR</WBtn>
        <WBtn variant="dangerSolid" onClick={onEnd}>End Session</WBtn>
      </>}
    >
      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 24 }}>
        {/* Left — QR */}
        <div style={{
          background: '#fff', border: `1px solid ${SA.border}`, borderRadius: 12, padding: 28, boxShadow: SA.shadow1,
        }}>
          <div style={{ display: 'flex', gap: 12, marginBottom: 20, alignItems: 'center' }}>
            <WPill tone="live">LIVE</WPill>
            <div style={{ fontFamily: SA.font, fontSize: 13, color: SA.fg2 }}>
              Room C-203 · Started 9:30 AM
            </div>
          </div>
          <div style={{ display: 'flex', gap: 28, alignItems: 'center' }}>
            <div style={{ padding: 14, background: '#fff', border: `1px solid ${SA.border}`, borderRadius: 12, flexShrink: 0 }}>
              <FakeQR size={260} seed={'QR-' + countdown}/>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: SA.fg2, textTransform: 'uppercase', letterSpacing: 0.5 }}>Session Code</div>
              <div style={{ fontFamily: SA.mono, fontSize: 24, fontWeight: 600, color: SA.fg1, letterSpacing: 1, marginTop: 4 }}>SES-9F4A2B</div>

              <div style={{ marginTop: 28 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
                  <span style={{ fontSize: 11, fontWeight: 600, color: SA.fg2, textTransform: 'uppercase', letterSpacing: 0.5 }}>Refreshes in</span>
                  <span style={{ fontFamily: SA.mono, fontSize: 22, fontWeight: 600, color: barColor }}>00:{String(countdown).padStart(2, '0')}</span>
                </div>
                <div style={{ height: 6, background: SA.border, borderRadius: 999, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: (pct * 100) + '%', background: barColor, borderRadius: 999, transition: 'width 1s linear' }}/>
                </div>
              </div>

              <div style={{ marginTop: 28, padding: 14, background: SA.accentSoft, borderRadius: 8, display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 32, height: 32, borderRadius: 999, background: SA.accent, color: '#fff',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0,
                }}>🔊</div>
                <div style={{ fontSize: 12.5, color: SA.fg1 }}>
                  <div style={{ fontWeight: 600 }}>Ultrasonic token broadcasting</div>
                  <div style={{ color: SA.fg2, marginTop: 2 }}>Classroom speakers active · inaudible range</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right — attendance feed */}
        <div style={{ background: '#fff', border: `1px solid ${SA.border}`, borderRadius: 12, padding: 20, boxShadow: SA.shadow1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
            <div style={{ fontFamily: SA.display, fontSize: 16, fontWeight: 600, color: SA.fg1 }}>Attendance</div>
            <div style={{ fontFamily: SA.mono, fontSize: 13, color: SA.fg2 }}>{students.length} / 38</div>
          </div>
          <div style={{ height: 6, background: SA.border, borderRadius: 999, overflow: 'hidden', marginBottom: 16 }}>
            <div style={{ height: '100%', width: (students.length / 38 * 100) + '%', background: SA.success, borderRadius: 999 }}/>
          </div>

          <div style={{ display: 'flex', gap: 6, padding: 3, background: SA.surface, borderRadius: 999, marginBottom: 12 }}>
            <button style={{
              flex: 1, height: 28, background: '#fff', color: SA.fg1, border: 'none', borderRadius: 999,
              fontFamily: SA.font, fontWeight: 600, fontSize: 12, cursor: 'pointer',
              boxShadow: '0 1px 2px rgba(15,23,42,0.05)',
            }}>Present ({students.length})</button>
            <button style={{
              flex: 1, height: 28, background: 'transparent', color: SA.fg2, border: 'none', borderRadius: 999,
              fontFamily: SA.font, fontWeight: 600, fontSize: 12, cursor: 'pointer',
            }}>Absent (14)</button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', margin: '0 -6px' }}>
            {students.map((s, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '10px 6px',
                borderBottom: i < students.length - 1 ? `1px solid ${SA.border}` : 'none',
              }}>
                <WAvatar name={s.name} size={30}/>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: SA.fg1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.name}</div>
                  <div style={{ fontSize: 11, color: SA.fg2, fontFamily: SA.mono, marginTop: 1 }}>
                    {s.time} · {s.qr ? '✅' : '❌'}QR {s.sound ? '✅' : '❌'}Sound
                  </div>
                </div>
                <WScore value={s.score}/>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Shell>
  );
}

function FullscreenQR({ onExit }) {
  const [countdown, setCountdown] = useState(7);
  useEffect(() => {
    const t = setInterval(() => setCountdown(c => c <= 0 ? 10 : c - 1), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div onClick={onExit} style={{
      width: '100%', height: '100%', background: '#fff', display: 'flex',
      flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 24,
    }}>
      <div style={{ fontFamily: SA.display, fontSize: 26, fontWeight: 600, color: SA.fg1, marginBottom: 8 }}>Data Structures · CS-204</div>
      <div style={{ fontFamily: SA.mono, fontSize: 18, color: SA.fg2, marginBottom: 24 }}>SES-9F4A2B</div>
      <div style={{ padding: 20, border: `2px solid ${SA.border}`, borderRadius: 20 }}>
        <FakeQR size={420} seed={'QR-' + countdown}/>
      </div>
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginTop: 28 }}>
        <div style={{ fontFamily: SA.mono, fontSize: 32, fontWeight: 700, color: countdown < 3 ? SA.warning : SA.accent }}>
          00:{String(countdown).padStart(2, '0')}
        </div>
        <div style={{ width: 280, height: 8, background: SA.border, borderRadius: 999, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: (countdown / 10 * 100) + '%', background: countdown < 3 ? SA.warning : SA.accent, borderRadius: 999, transition: 'width 1s linear' }}/>
        </div>
      </div>
      <div style={{ marginTop: 20, fontSize: 13, color: SA.fg3 }}>Click anywhere to exit fullscreen</div>
    </div>
  );
}

function SessionHistoryScreen({ onNav }) {
  const rows = [
    { date: 'Apr 14', group: 'Data Structures · CS-204', room: 'C-203', dur: '55m', present: '34/38', avg: 89 },
    { date: 'Apr 12', group: 'Algorithms · CS-305', room: 'C-108', dur: '50m', present: '26/32', avg: 82 },
    { date: 'Apr 10', group: 'Data Structures · CS-204', room: 'C-203', dur: '60m', present: '32/38', avg: 86 },
    { date: 'Apr 09', group: 'Database Systems II · CS-412', room: 'D-105', dur: '45m', present: '27/28', avg: 94 },
    { date: 'Apr 08', group: 'Intro to Programming · CS-101', room: 'E-220', dur: '55m', present: '40/52', avg: 74 },
    { date: 'Apr 07', group: 'Operating Systems · CS-310', room: 'C-312', dur: '50m', present: '29/35', avg: 81 },
  ];
  return (
    <Shell role="teacher" active="sessions" onNav={onNav} userName="Dr. Haddad" userSub="Computer Science"
      title="Session History"
      actions={<>
        <WBtn variant="secondary">Filter</WBtn>
        <WBtn variant="secondary">↓ Export</WBtn>
      </>}>
      <div style={{ background: '#fff', border: `1px solid ${SA.border}`, borderRadius: 12, overflow: 'hidden', boxShadow: SA.shadow1 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: SA.font }}>
          <thead>
            <tr style={{ background: SA.surface }}>
              {['Date', 'Group', 'Classroom', 'Duration', 'Present', 'Avg Score', ''].map(h => (
                <th key={h} style={{
                  textAlign: 'left', padding: '12px 16px', fontSize: 11, fontWeight: 600, color: SA.fg2,
                  textTransform: 'uppercase', letterSpacing: 0.5, borderBottom: `1px solid ${SA.border}`,
                }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} style={{ borderBottom: i < rows.length - 1 ? `1px solid ${SA.border}` : 'none' }}>
                <td style={{ padding: '14px 16px', fontSize: 13, color: SA.fg1, fontFamily: SA.mono }}>{r.date}</td>
                <td style={{ padding: '14px 16px', fontSize: 13, color: SA.fg1, fontWeight: 500 }}>{r.group}</td>
                <td style={{ padding: '14px 16px', fontSize: 13, color: SA.fg2 }}>{r.room}</td>
                <td style={{ padding: '14px 16px', fontSize: 13, color: SA.fg2 }}>{r.dur}</td>
                <td style={{ padding: '14px 16px', fontSize: 13, color: SA.fg1, fontFamily: SA.mono }}>{r.present}</td>
                <td style={{ padding: '14px 16px' }}><WScore value={r.avg}/></td>
                <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                  <button style={{ background: 'transparent', border: 'none', color: SA.primary, cursor: 'pointer', fontFamily: SA.font, fontSize: 13, fontWeight: 500 }}>View →</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Shell>
  );
}

Object.assign(window, { TeacherLogin, MyGroupsScreen, ActiveSessionScreen, FullscreenQR, SessionHistoryScreen });
