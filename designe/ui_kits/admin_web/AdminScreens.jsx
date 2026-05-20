// AdminScreens.jsx — admin dashboard screens
const { useState } = React;

function AdminDashboard({ onNav }) {
  return (
    <Shell role="admin" active="dashboard" onNav={onNav} userName="A. Farah" userSub="System Admin"
      subtitle="Overview" title="Dashboard"
      actions={<>
        <WBtn variant="secondary">+ User</WBtn>
        <WBtn variant="primary">+ Import Students</WBtn>
      </>}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 16, marginBottom: 24 }}>
        <StatCard label="Total users" value="1,847" delta="+12 this week" tone="up"/>
        <StatCard label="Classrooms" value="62"/>
        <StatCard label="Groups" value="184"/>
        <StatCard label="Sessions today" value="47" delta="12 active" tone="up"/>
        <StatCard label="Avg attendance" value="79%" delta="+2%" tone="up"/>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
        <div style={{ background: '#fff', border: `1px solid ${SA.border}`, borderRadius: 12, padding: 20, boxShadow: SA.shadow1 }}>
          <div style={{ fontFamily: SA.display, fontSize: 16, fontWeight: 600, color: SA.fg1, marginBottom: 16 }}>Attendance · last 14 days</div>
          <svg viewBox="0 0 600 200" style={{ width: '100%', height: 200 }}>
            <g stroke={SA.border} strokeWidth="1">
              {[40, 80, 120, 160].map((y,i)=><line key={i} x1="30" x2="580" y1={y} y2={y}/>)}
            </g>
            <path d="M30,130 L70,110 L110,125 L150,95 L190,85 L230,100 L270,75 L310,90 L350,70 L390,85 L430,55 L470,65 L510,45 L550,60 L580,50"
                  fill="none" stroke={SA.primary} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M30,130 L70,110 L110,125 L150,95 L190,85 L230,100 L270,75 L310,90 L350,70 L390,85 L430,55 L470,65 L510,45 L550,60 L580,50 L580,180 L30,180 Z"
                  fill="url(#g1)" opacity="0.25"/>
            <defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={SA.primary}/><stop offset="1" stopColor={SA.primary} stopOpacity="0"/>
            </linearGradient></defs>
            {['Apr 1','Apr 5','Apr 9','Apr 13','Apr 17'].map((l,i) => (
              <text key={i} x={40+i*135} y="195" fill={SA.fg2} fontSize="10" fontFamily="JetBrains Mono">{l}</text>
            ))}
          </svg>
        </div>
        <div style={{ background: '#fff', border: `1px solid ${SA.border}`, borderRadius: 12, padding: 20, boxShadow: SA.shadow1 }}>
          <div style={{ fontFamily: SA.display, fontSize: 16, fontWeight: 600, color: SA.fg1, marginBottom: 12 }}>Recent activity</div>
          {[
            { t: 'Session ended', s: 'CS-204 · Dr. Haddad', time: '2m ago', tone: SA.success },
            { t: 'Import completed', s: '48 students · CS dept.', time: '18m ago', tone: SA.accent },
            { t: 'User deactivated', s: 'O. Saleem (Student)', time: '1h ago', tone: SA.warning },
            { t: 'Session started', s: 'MA-202 · Dr. Nasrallah', time: '1h ago', tone: SA.success },
            { t: 'Low-score alert', s: 'CS-101 · 4 entries flagged', time: '3h ago', tone: SA.danger },
          ].map((a,i) => (
            <div key={i} style={{ display: 'flex', gap: 10, padding: '10px 0', borderBottom: i < 4 ? `1px solid ${SA.border}` : 'none' }}>
              <div style={{ width: 8, height: 8, borderRadius: 999, background: a.tone, marginTop: 6, flexShrink: 0 }}/>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 500, color: SA.fg1 }}>{a.t}</div>
                <div style={{ fontSize: 12, color: SA.fg2, marginTop: 2 }}>{a.s}</div>
              </div>
              <div style={{ fontSize: 11, color: SA.fg3, fontFamily: SA.mono, flexShrink: 0 }}>{a.time}</div>
            </div>
          ))}
        </div>
      </div>
    </Shell>
  );
}

function UsersScreen({ onNav }) {
  const [tab, setTab] = useState('all');
  const users = [
    { n: 'Sara Al-Hakim', e: 'sara.al-hakim@sham.edu', r: 'Student', s: true, c: '#7C3AED' },
    { n: 'Dr. Haddad', e: 'haddad@sham.edu', r: 'Teacher', s: true, c: SA.primary },
    { n: 'Ahmad Khoury', e: 'a.khoury@sham.edu', r: 'Student', s: true, c: SA.accent },
    { n: 'Dr. Nasrallah', e: 'nasrallah@sham.edu', r: 'Teacher', s: true, c: SA.primary },
    { n: 'Layla Nassar', e: 'l.nassar@sham.edu', r: 'Student', s: true, c: SA.warning },
    { n: 'Omar Saleem', e: 'o.saleem@sham.edu', r: 'Student', s: false, c: SA.fg3 },
    { n: 'Dr. Farouq', e: 'farouq@sham.edu', r: 'Teacher', s: true, c: SA.primary },
    { n: 'Rania Jaber', e: 'r.jaber@sham.edu', r: 'Student', s: true, c: SA.danger },
  ];
  const filtered = tab === 'all' ? users : users.filter(u => u.r.toLowerCase().startsWith(tab.slice(0,-1)));
  return (
    <Shell role="admin" active="users" onNav={onNav} userName="A. Farah" userSub="System Admin"
      title="Users"
      actions={<WBtn variant="primary">+ Add User</WBtn>}>
      <div style={{ display: 'flex', gap: 12, marginBottom: 16, alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 4, background: '#fff', border: `1px solid ${SA.border}`, borderRadius: 999, padding: 4 }}>
          {['all', 'teachers', 'students'].map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              height: 32, padding: '0 18px', border: 'none', borderRadius: 999, cursor: 'pointer',
              background: tab === t ? SA.primary : 'transparent',
              color: tab === t ? '#fff' : SA.fg2,
              fontFamily: SA.font, fontSize: 13, fontWeight: 600, textTransform: 'capitalize',
            }}>{t}</button>
          ))}
        </div>
        <input placeholder="Search users..." style={{
          flex: 1, height: 38, padding: '0 14px', border: `1px solid ${SA.border}`, borderRadius: 8,
          background: '#fff', fontSize: 13, fontFamily: SA.font, color: SA.fg1, outline: 'none',
        }}/>
      </div>

      <div style={{ background: '#fff', border: `1px solid ${SA.border}`, borderRadius: 12, overflow: 'hidden', boxShadow: SA.shadow1 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: SA.surface }}>
              {['User', 'Email', 'Role', 'Status', ''].map(h => (
                <th key={h} style={{
                  textAlign: 'left', padding: '12px 16px', fontSize: 11, fontWeight: 600, color: SA.fg2,
                  textTransform: 'uppercase', letterSpacing: 0.5, borderBottom: `1px solid ${SA.border}`,
                }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((u, i) => (
              <tr key={i} style={{ borderBottom: i < filtered.length-1 ? `1px solid ${SA.border}` : 'none' }}>
                <td style={{ padding: '12px 16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <WAvatar name={u.n} color={u.c} size={32}/>
                    <span style={{ fontSize: 13, fontWeight: 500, color: SA.fg1 }}>{u.n}</span>
                  </div>
                </td>
                <td style={{ padding: '12px 16px', fontSize: 13, color: SA.fg2, fontFamily: SA.mono }}>{u.e}</td>
                <td style={{ padding: '12px 16px' }}>
                  <WPill tone={u.r === 'Teacher' ? 'live' : 'neutral'}>{u.r}</WPill>
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <WPill tone={u.s ? 'present' : 'absent'}>{u.s ? 'Active' : 'Inactive'}</WPill>
                </td>
                <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                  <button style={{ background: 'transparent', border: 'none', color: SA.fg2, cursor: 'pointer', padding: 8, fontSize: 16 }}>⋯</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Shell>
  );
}

function ImportScreen({ onNav }) {
  const [step, setStep] = useState(1);
  const Steps = () => (
    <div style={{ display: 'flex', gap: 8, marginBottom: 28 }}>
      {[['1', 'Upload'], ['2', 'Preview'], ['3', 'Confirm'], ['4', 'Done']].map(([n, l], i) => {
        const isActive = step === i+1;
        const isDone = step > i+1;
        return (
          <React.Fragment key={n}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{
                width: 28, height: 28, borderRadius: 999,
                background: isDone ? SA.success : isActive ? SA.primary : SA.border,
                color: isDone || isActive ? '#fff' : SA.fg2,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: SA.font, fontSize: 13, fontWeight: 600,
              }}>{isDone ? '✓' : n}</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: isActive || isDone ? SA.fg1 : SA.fg2 }}>{l}</div>
            </div>
            {i < 3 && <div style={{ flex: 1, height: 1, background: SA.border, alignSelf: 'center' }}/>}
          </React.Fragment>
        );
      })}
    </div>
  );

  return (
    <Shell role="admin" active="import" onNav={onNav} userName="A. Farah" userSub="System Admin"
      subtitle="Bulk operation" title="Import Students">
      <div style={{ background: '#fff', border: `1px solid ${SA.border}`, borderRadius: 12, padding: 28, boxShadow: SA.shadow1 }}>
        <Steps/>

        {step === 1 && (
          <div>
            <div style={{
              border: `2px dashed ${SA.borderStrong}`, borderRadius: 12, padding: '48px 24px',
              textAlign: 'center', background: SA.surface,
            }}>
              <div style={{ fontSize: 38, marginBottom: 12 }}>📄</div>
              <div style={{ fontFamily: SA.display, fontSize: 18, fontWeight: 600, color: SA.fg1, marginBottom: 6 }}>Drop Excel file here</div>
              <div style={{ fontSize: 13, color: SA.fg2, marginBottom: 20 }}>or click to browse · .xlsx / .csv up to 5 MB</div>
              <WBtn variant="primary">Browse files</WBtn>
              <div style={{ marginTop: 20 }}>
                <a style={{ fontSize: 12, color: SA.primary, fontWeight: 500 }} href="#">Download template →</a>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20 }}>
              <WBtn variant="primary" onClick={() => setStep(2)}>Continue (demo) →</WBtn>
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div style={{ fontSize: 13, color: SA.fg2 }}>Parsed <b style={{ color: SA.fg1 }}>48 students</b> · 2 rows flagged</div>
              <WPill tone="late">2 warnings</WPill>
            </div>
            <div style={{ border: `1px solid ${SA.border}`, borderRadius: 8, overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: SA.font }}>
                <thead><tr style={{ background: SA.surface }}>
                  {['Code', 'Name', 'Email', 'Group'].map(h => (
                    <th key={h} style={{ textAlign: 'left', padding: '10px 12px', fontSize: 11, fontWeight: 600, color: SA.fg2, textTransform: 'uppercase', letterSpacing: 0.4 }}>{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {[
                    ['2024-CS-0137', 'Sara Al-Hakim', 'sara.al-hakim@sham.edu', 'CS-204'],
                    ['2024-CS-0138', 'Ahmad Khoury', 'a.khoury@sham.edu', 'CS-204'],
                    ['2024-CS-0139', 'Layla Nassar', 'l.nassar@sham.edu', 'CS-204'],
                    ['2024-CS-0140', 'Omar Tlass', 'INVALID-EMAIL', 'CS-204', true],
                    ['2024-CS-0141', 'Rania Jaber', 'r.jaber@sham.edu', 'CS-204'],
                  ].map((r, i) => (
                    <tr key={i} style={{ background: r[4] ? '#FEF7F7' : '#fff', borderTop: `1px solid ${SA.border}` }}>
                      {r.slice(0,4).map((c, j) => (
                        <td key={j} style={{
                          padding: '10px 12px', fontSize: 13,
                          fontFamily: j < 2 ? SA.font : SA.mono,
                          color: r[4] && j === 2 ? SA.danger : j === 0 ? SA.fg2 : SA.fg1,
                          fontWeight: j === 1 ? 500 : 400,
                        }}>{c}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 20 }}>
              <WBtn variant="secondary" onClick={() => setStep(1)}>← Back</WBtn>
              <WBtn variant="primary" onClick={() => setStep(3)}>Continue →</WBtn>
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <div style={{ padding: 20, background: SA.primarySoft, borderRadius: 8, marginBottom: 20 }}>
              <div style={{ fontFamily: SA.display, fontSize: 16, fontWeight: 600, color: SA.primary, marginBottom: 6 }}>Ready to import</div>
              <div style={{ fontSize: 13, color: SA.fg1 }}>
                46 students will be added to <b>CS-204 · Data Structures</b>. 2 invalid rows will be skipped.
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <WBtn variant="secondary" onClick={() => setStep(2)}>← Back</WBtn>
              <WBtn variant="accent" onClick={() => setStep(4)}>Import 46 Students</WBtn>
            </div>
          </div>
        )}

        {step === 4 && (
          <div style={{ textAlign: 'center', padding: '32px 0' }}>
            <div style={{
              width: 72, height: 72, borderRadius: 999, background: SA.success, margin: '0 auto 18px',
              display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 36,
              boxShadow: '0 0 0 10px rgba(22,163,74,0.15)',
            }}>✓</div>
            <div style={{ fontFamily: SA.display, fontSize: 22, fontWeight: 600, color: SA.fg1 }}>Import complete</div>
            <div style={{ fontSize: 14, color: SA.fg2, marginTop: 6 }}>46 students added to CS-204</div>
            <div style={{ marginTop: 24, display: 'flex', gap: 10, justifyContent: 'center' }}>
              <WBtn variant="secondary" onClick={() => setStep(1)}>Import another</WBtn>
              <WBtn variant="primary">View Students</WBtn>
            </div>
          </div>
        )}
      </div>
    </Shell>
  );
}

Object.assign(window, { AdminDashboard, UsersScreen, ImportScreen });
