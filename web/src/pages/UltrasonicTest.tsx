import { useState } from 'react';
import { useBroadcaster } from '../hooks/useBroadcaster.js';
import { useListener } from '../hooks/useListener.js';
import { isValidToken, TOKEN_LENGTH } from '../lib/sound/protocol.js';

function randomToken(): string {
  const bytes = new Uint8Array(TOKEN_LENGTH / 2);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export default function UltrasonicTest() {
  const bc = useBroadcaster();
  const ln = useListener();
  const [input, setInput] = useState(() => randomToken());
  const [error, setError] = useState<string | null>(null);

  const apply = async () => {
    setError(null);
    try {
      bc.setToken(input);
      if (!bc.running) await bc.start();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <div>
      <h1>SmartAttend — اختبار الصوت فوق السمعي</h1>
      <p>
        بث رمز من 16 خانة سداسية عبر ggwave ثم التقاطه من الميكروفون للتحقق من البروتوكول قبل ربطه بالخادم.
      </p>

      <section>
        <h2>البث</h2>
        <div className="row">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value.trim().toLowerCase())}
            placeholder={`رمز سداسي من ${TOKEN_LENGTH} خانة`}
            maxLength={TOKEN_LENGTH}
          />
          <button onClick={() => setInput(randomToken())}>عشوائي</button>
        </div>
        <div className="row">
          <button onClick={apply} disabled={!isValidToken(input)}>
            {bc.running ? 'تحديث الرمز' : 'بدء البث'}
          </button>
          <button onClick={bc.stop} disabled={!bc.running}>
            إيقاف
          </button>
          <span className={`status ${bc.running ? 'on' : 'off'}`}>
            {bc.running ? `يبث ${bc.token}` : 'خامل'}
          </span>
        </div>
        {error && <p style={{ color: 'crimson' }}>{error}</p>}
      </section>

      <section>
        <h2>الاستماع</h2>
        <div className="row">
          <button onClick={() => void ln.start()} disabled={ln.running}>
            بدء الاستماع
          </button>
          <button onClick={ln.stop} disabled={!ln.running}>
            إيقاف
          </button>
          <span className={`status ${ln.running ? 'on' : 'off'}`}>
            {ln.running ? 'يستمع' : 'خامل'}
          </span>
        </div>
        <p>
          آخر رمز ملتقط: <strong>{ln.last?.token ?? '—'}</strong>
          {ln.last && ` عند ${new Date(ln.last.at).toLocaleTimeString('ar-SY')}`}
        </p>
        <div className="log">
          {ln.history.length === 0
            ? '(لا توجد قراءات بعد)'
            : ln.history
                .map((d) => `${new Date(d.at).toLocaleTimeString()}  ${d.token}`)
                .join('\n')}
        </div>
      </section>
    </div>
  );
}
