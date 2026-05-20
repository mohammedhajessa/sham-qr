// Shell.jsx — web dashboard layout (sidebar + content) shared by teacher & admin
const SA = {
  primary: '#1B3F7A', primaryHover: '#163264', primarySoft: '#E8EEF7',
  accent: '#0EA5A0', accentHover: '#0B8A86', accentSoft: '#E3F7F6',
  success: '#16A34A', successSoft: '#DCFCE7', successFg: '#14532D',
  warning: '#D97706', warningSoft: '#FEF3C7', warningFg: '#78350F',
  danger: '#DC2626', dangerSoft: '#FEE2E2', dangerFg: '#7F1D1D',
  surface: '#F8FAFC', card: '#FFFFFF',
  border: '#E2E8F0', borderStrong: '#CBD5E1',
  fg1: '#1E293B', fg2: '#64748B', fg3: '#94A3B8',
  font: 'Inter, system-ui, sans-serif',
  display: 'Sora, system-ui, sans-serif',
  mono: 'JetBrains Mono, ui-monospace, monospace',
  shadow1: '0 1px 2px rgba(15,23,42,0.04), 0 2px 8px rgba(15,23,42,0.06)',
  shadow2: '0 8px 24px rgba(15,23,42,0.12), 0 2px 6px rgba(15,23,42,0.06)',
};

function Sidebar({ role = 'teacher', active, onNav, userName = 'Dr. Haddad', userSub = 'Computer Science' }) {
  const items = role === 'teacher' ? [
    { id: 'groups', label: 'My Groups', icon: '◫' },
    { id: 'sessions', label: 'Session History', icon: '⟲' },
    { id: 'stats', label: 'Statistics', icon: '∿' },
  ] : [
    { id: 'dashboard', label: 'Dashboard', icon: '⌂' },
    { id: 'users', label: 'Users', icon: '◉◉' },
    { id: 'classrooms', label: 'Classrooms', icon: '▦' },
    { id: 'groups', label: 'Groups', icon: '◫' },
    { id: 'import', label: 'Import', icon: '↑' },
    { id: 'reports', label: 'Reports', icon: '▤' },
  ];
  return (
    <aside style={{
      width: 240, background: '#fff', borderRight: `1px solid ${SA.border}`,
      display: 'flex', flexDirection: 'column', flexShrink: 0, height: '100%',
    }}>
      <div style={{ padding: '22px 20px 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
        <img src="../../assets/logo.svg" width="32" height="32"/>
        <div>
          <div style={{ fontFamily: SA.display, fontSize: 16, fontWeight: 700, color: SA.primary, letterSpacing: -0.3 }}>SmartAttend</div>
          <div style={{ fontFamily: SA.font, fontSize: 10, fontWeight: 500, color: SA.fg2, textTransform: 'uppercase', letterSpacing: 0.1 }}>
            {role === 'teacher' ? 'Teacher' : 'Admin'}
          </div>
        </div>
      </div>
      <nav style={{ padding: '8px 12px', flex: 1 }}>
        {items.map(it => (
          <button key={it.id} onClick={() => onNav && onNav(it.id)} style={{
            display: 'flex', alignItems: 'center', gap: 12, width: '100%',
            height: 40, padding: '0 12px', borderRadius: 8,
            background: active === it.id ? SA.primarySoft : 'transparent',
            color: active === it.id ? SA.primary : SA.fg1,
            border: 'none', cursor: 'pointer', textAlign: 'left',
            fontFamily: SA.font, fontSize: 14, fontWeight: active === it.id ? 600 : 500, marginBottom: 2,
          }}>
            <span style={{ fontSize: 14, width: 20, textAlign: 'center', color: active === it.id ? SA.primary : SA.fg2 }}>{it.icon}</span>
            {it.label}
          </button>
        ))}
      </nav>
      <div style={{ padding: 12, borderTop: `1px solid ${SA.border}`, display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          width: 36, height: 36, borderRadius: 999, background: SA.primary, color: '#fff',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: SA.font, fontWeight: 600, fontSize: 13,
        }}>{userName.split(' ').map(n=>n[0]).slice(0,2).join('')}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: SA.font, fontSize: 13, fontWeight: 600, color: SA.fg1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{userName}</div>
          <div style={{ fontSize: 11, color: SA.fg2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{userSub}</div>
        </div>
        <button style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: SA.fg2, fontSize: 16, padding: 4 }} title="Log out">⎋</button>
      </div>
    </aside>
  );
}

function Shell({ role = 'teacher', active, onNav, userName, userSub, title, subtitle, actions, children, pad = 32 }) {
  return (
    <div style={{
      display: 'flex', height: '100%', background: SA.surface, overflow: 'hidden',
      fontFamily: SA.font, color: SA.fg1,
    }}>
      <Sidebar role={role} active={active} onNav={onNav} userName={userName} userSub={userSub}/>
      <main style={{ flex: 1, overflowY: 'auto' }}>
        <div style={{ padding: `${pad}px ${pad}px 8px`, display: 'flex', alignItems: 'start', justifyContent: 'space-between', gap: 16 }}>
          <div>
            {subtitle && <div style={{ fontSize: 12, color: SA.fg2, fontWeight: 500, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 }}>{subtitle}</div>}
            <h1 style={{ fontFamily: SA.display, fontSize: 26, fontWeight: 600, color: SA.fg1, margin: 0, letterSpacing: -0.3 }}>{title}</h1>
          </div>
          {actions && <div style={{ display: 'flex', gap: 8 }}>{actions}</div>}
        </div>
        <div style={{ padding: `20px ${pad}px ${pad}px` }}>
          {children}
        </div>
      </main>
    </div>
  );
}

// Shared web atoms
function WBtn({ children, variant = 'primary', onClick, style = {}, ...rest }) {
  const v = {
    primary:   { background: SA.primary, color: '#fff', border: 'none' },
    accent:    { background: SA.accent,  color: '#fff', border: 'none' },
    secondary: { background: '#fff',     color: SA.fg1, border: `1px solid ${SA.borderStrong}` },
    danger:    { background: '#fff',     color: SA.danger, border: '1px solid #FECACA' },
    dangerSolid:{background: SA.danger,  color: '#fff', border: 'none' },
    ghost:     { background: 'transparent', color: SA.primary, border: 'none' },
  }[variant];
  return <button onClick={onClick} style={{
    ...v, height: 38, padding: '0 16px', borderRadius: 8,
    fontFamily: SA.font, fontWeight: 600, fontSize: 13.5,
    cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6,
    ...style,
  }} {...rest}>{children}</button>;
}

function StatCard({ label, value, delta, tone }) {
  return (
    <div style={{
      background: '#fff', border: `1px solid ${SA.border}`, borderRadius: 12,
      padding: 20, boxShadow: SA.shadow1,
    }}>
      <div style={{ fontSize: 12, fontWeight: 500, color: SA.fg2, textTransform: 'uppercase', letterSpacing: 0.4 }}>{label}</div>
      <div style={{ fontFamily: SA.display, fontSize: 30, fontWeight: 700, color: SA.fg1, marginTop: 8, letterSpacing: -0.5 }}>{value}</div>
      {delta && <div style={{ fontSize: 12, fontWeight: 600, color: tone === 'up' ? SA.success : tone === 'down' ? SA.danger : SA.fg2, marginTop: 6 }}>{delta}</div>}
    </div>
  );
}

function WPill({ tone = 'present', children }) {
  const m = {
    present: { bg: SA.successSoft, fg: SA.successFg, dot: SA.success },
    late:    { bg: SA.warningSoft, fg: SA.warningFg, dot: SA.warning },
    absent:  { bg: SA.dangerSoft,  fg: SA.dangerFg,  dot: SA.danger },
    live:    { bg: SA.accentSoft,  fg: '#0B8A86',    dot: SA.accent },
    neutral: { bg: '#F1F5F9',      fg: SA.fg2,       dot: SA.fg3 },
  }[tone];
  return <span style={{
    display: 'inline-flex', alignItems: 'center', gap: 5,
    background: m.bg, color: m.fg, padding: '3px 9px', borderRadius: 999,
    fontFamily: SA.font, fontWeight: 600, fontSize: 10.5, letterSpacing: 0.06,
  }}>
    <span style={{ width: 6, height: 6, borderRadius: 999, background: m.dot }}/>
    {children}
  </span>;
}

function WScore({ value }) {
  const bg = value >= 80 ? SA.successSoft : value >= 60 ? SA.warningSoft : SA.dangerSoft;
  const fg = value >= 80 ? SA.successFg   : value >= 60 ? SA.warningFg   : SA.dangerFg;
  return <span style={{
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    minWidth: 38, padding: '3px 8px', borderRadius: 6,
    fontFamily: SA.mono, fontWeight: 600, fontSize: 12,
    background: bg, color: fg,
  }}>{value}</span>;
}

function WAvatar({ name, size = 32, color = SA.primary }) {
  const initials = name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
  return <div style={{
    width: size, height: size, borderRadius: 999, background: color, color: '#fff',
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    fontFamily: SA.font, fontWeight: 600, fontSize: size * 0.38, flexShrink: 0,
  }}>{initials}</div>;
}

// Decorative QR generator (static pattern, not a real QR)
function FakeQR({ size = 240, seed = 'SES-9F4A2B' }) {
  const n = 25;
  const cell = size / n;
  const bits = [];
  let s = 1;
  for (let i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) >>> 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    s = (s * 1103515245 + 12345) >>> 0;
    const onFinder = (x < 7 && y < 7) || (x > n - 8 && y < 7) || (x < 7 && y > n - 8);
    if (!onFinder) bits.push([x, y, (s % 100) < 46]);
  }
  return (
    <svg width={size} height={size} viewBox={`0 0 ${n} ${n}`} shapeRendering="crispEdges" style={{ display: 'block' }}>
      <rect width={n} height={n} fill="#fff"/>
      <g fill="#0F172A">
        {bits.filter(([,,b]) => b).map(([x,y], i) => <rect key={i} x={x} y={y} width="1" height="1"/>)}
        {[[0,0],[n-7,0],[0,n-7]].map(([x,y], i) => (
          <g key={i}>
            <rect x={x} y={y} width="7" height="7"/>
            <rect x={x+1} y={y+1} width="5" height="5" fill="#fff"/>
            <rect x={x+2} y={y+2} width="3" height="3"/>
          </g>
        ))}
      </g>
    </svg>
  );
}

Object.assign(window, { SA, Sidebar, Shell, WBtn, StatCard, WPill, WScore, WAvatar, FakeQR });
