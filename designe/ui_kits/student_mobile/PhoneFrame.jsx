// PhoneFrame.jsx — SmartAttend phone frame (SmartAttend custom, not MD3).
// A clean, branded Android frame — status bar + content + gesture nav.
// No top app bar (screens render their own headers per design).

function SaStatusBar({ dark = false }) {
  const c = dark ? '#fff' : '#1E293B';
  return (
    <div style={{
      height: 28, display: 'flex', alignItems: 'center',
      justifyContent: 'space-between', padding: '0 20px',
      fontFamily: 'Inter, system-ui', fontSize: 13, fontWeight: 600, color: c,
      position: 'relative', flexShrink: 0,
    }}>
      <span>9:41</span>
      <div style={{
        position: 'absolute', left: '50%', top: 6, transform: 'translateX(-50%)',
        width: 16, height: 16, borderRadius: 100, background: '#0F172A',
      }} />
      <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
        <svg width="14" height="10" viewBox="0 0 14 10" fill={c}>
          <rect x="0" y="6" width="2" height="4" rx="0.5"/><rect x="4" y="4" width="2" height="6" rx="0.5"/>
          <rect x="8" y="2" width="2" height="8" rx="0.5"/><rect x="12" y="0" width="2" height="10" rx="0.5"/>
        </svg>
        <svg width="14" height="10" viewBox="0 0 14 10" fill={c}><path d="M7 1.5 L1 6 L3 6 L3 9 L11 9 L11 6 L13 6 Z"/></svg>
        <svg width="22" height="10" viewBox="0 0 22 10" fill="none">
          <rect x="0.5" y="0.5" width="18" height="9" rx="2" stroke={c}/>
          <rect x="2" y="2" width="15" height="6" rx="1" fill={c}/>
          <rect x="19.5" y="3" width="1.5" height="4" rx="0.5" fill={c}/>
        </svg>
      </div>
    </div>
  );
}

function SaGestureBar({ dark = false }) {
  return (
    <div style={{ height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <div style={{ width: 120, height: 4, borderRadius: 999, background: dark ? '#fff' : '#0F172A', opacity: 0.35 }} />
    </div>
  );
}

function PhoneFrame({ children, dark = false, label, width = 360, height = 720 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{
        width, height, borderRadius: 36, overflow: 'hidden',
        background: dark ? '#0F172A' : '#F8FAFC',
        border: '7px solid #0F172A',
        boxShadow: '0 20px 50px rgba(15,23,42,0.18), 0 2px 8px rgba(15,23,42,0.08)',
        display: 'flex', flexDirection: 'column', boxSizing: 'border-box',
        position: 'relative',
      }}>
        <SaStatusBar dark={dark} />
        <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          {children}
        </div>
        <SaGestureBar dark={dark} />
      </div>
      {label && (
        <div style={{
          marginTop: 12, fontFamily: 'Inter', fontSize: 13, fontWeight: 500,
          color: '#64748B', letterSpacing: 0.2,
        }}>{label}</div>
      )}
    </div>
  );
}

Object.assign(window, { PhoneFrame, SaStatusBar, SaGestureBar });
