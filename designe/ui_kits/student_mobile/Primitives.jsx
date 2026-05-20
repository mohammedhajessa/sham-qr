// Primitives.jsx — shared tiny UI atoms for the student mobile kit
const SA = {
  primary: '#1B3F7A', primaryHover: '#163264',
  accent: '#0EA5A0', accentSoft: '#E3F7F6',
  success: '#16A34A', successSoft: '#DCFCE7', successFg: '#14532D',
  warning: '#D97706', warningSoft: '#FEF3C7', warningFg: '#78350F',
  danger: '#DC2626', dangerSoft: '#FEE2E2', dangerFg: '#7F1D1D',
  surface: '#F8FAFC', card: '#FFFFFF',
  border: '#E2E8F0', borderStrong: '#CBD5E1',
  fg1: '#1E293B', fg2: '#64748B', fg3: '#94A3B8',
  font: 'Inter, system-ui, sans-serif',
  display: 'Sora, system-ui, sans-serif',
  mono: 'JetBrains Mono, ui-monospace, monospace',
};

function Btn({ children, variant = 'primary', onClick, full, style = {}, ...rest }) {
  const v = {
    primary:   { background: SA.primary, color: '#fff', border: 'none' },
    accent:    { background: SA.accent,  color: '#fff', border: 'none' },
    secondary: { background: '#fff',     color: SA.fg1, border: `1px solid ${SA.borderStrong}` },
    danger:    { background: '#fff',     color: SA.danger, border: '1px solid #FECACA' },
    ghost:     { background: 'transparent', color: SA.primary, border: 'none' },
  }[variant];
  return (
    <button onClick={onClick} style={{
      ...v, height: 48, padding: '0 20px', borderRadius: 8,
      fontFamily: SA.font, fontWeight: 600, fontSize: 15,
      width: full ? '100%' : 'auto', cursor: 'pointer',
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
      ...style,
    }} {...rest}>{children}</button>
  );
}

function Pill({ tone = 'present', children }) {
  const m = {
    present: { bg: SA.successSoft, fg: SA.successFg, dot: SA.success },
    late:    { bg: SA.warningSoft, fg: SA.warningFg, dot: SA.warning },
    absent:  { bg: SA.dangerSoft,  fg: SA.dangerFg,  dot: SA.danger },
    live:    { bg: SA.accentSoft,  fg: '#0B8A86',    dot: SA.accent },
  }[tone];
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      background: m.bg, color: m.fg, padding: '4px 10px', borderRadius: 999,
      fontFamily: SA.font, fontWeight: 600, fontSize: 10, letterSpacing: 0.06,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: 999, background: m.dot }} />
      {children}
    </span>
  );
}

function Score({ value }) {
  const bg = value >= 80 ? SA.successSoft : value >= 60 ? SA.warningSoft : SA.dangerSoft;
  const fg = value >= 80 ? SA.successFg   : value >= 60 ? SA.warningFg   : SA.dangerFg;
  return <span style={{
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    minWidth: 38, padding: '3px 8px', borderRadius: 6,
    fontFamily: SA.mono, fontWeight: 600, fontSize: 12,
    background: bg, color: fg,
  }}>{value}</span>;
}

function Ring({ value, size = 48, stroke = 4 }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const color = value >= 80 ? SA.success : value >= 60 ? SA.warning : SA.danger;
  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size/2} cy={size/2} r={r} stroke={SA.border} strokeWidth={stroke} fill="none"/>
        <circle cx={size/2} cy={size/2} r={r} stroke={color} strokeWidth={stroke} fill="none"
                strokeDasharray={c} strokeDashoffset={c * (1 - value/100)} strokeLinecap="round"/>
      </svg>
      <div style={{
        position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: SA.mono, fontSize: size < 50 ? 11 : 13, fontWeight: 600, color: SA.fg1,
      }}>{value}%</div>
    </div>
  );
}

function Avatar({ name, size = 40, color = SA.primary }) {
  const initials = name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
  return (
    <div style={{
      width: size, height: size, borderRadius: 999, background: color, color: '#fff',
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: SA.font, fontWeight: 600, fontSize: size * 0.38,
    }}>{initials}</div>
  );
}

function VerifyBadge({ qr = true, sound = true }) {
  return (
    <div style={{ display: 'inline-flex', gap: 4, fontSize: 11, fontFamily: SA.font, color: SA.fg2 }}>
      <span>{qr ? '✅' : '❌'} QR</span>
      <span>{sound ? '✅' : '❌'} Sound</span>
    </div>
  );
}

Object.assign(window, { SA, Btn, Pill, Score, Ring, Avatar, VerifyBadge });
