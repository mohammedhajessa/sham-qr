import { useEffect, useState } from 'react';
import { Btn, Pill } from '../../components/ui.js';
import { useToast } from '../../hooks/useToast.js';
import {
  previewImport,
  commitImport,
  fileToBase64,
  type PreviewRow,
  type CommitResponse,
} from '../../lib/api/import.js';
import { listGroups, type AdminGroup } from '../../lib/api/admin.js';
import ar from '../../lib/ar.js';

type Step = 1 | 2 | 3 | 4;

export default function ImportPage() {
  const [step, setStep] = useState<Step>(1);
  const [file, setFile] = useState<File | null>(null);
  const [rows, setRows] = useState<PreviewRow[]>([]);
  const [validCount, setValidCount] = useState(0);
  const [groupId, setGroupId] = useState('');
  const [groups, setGroups] = useState<AdminGroup[]>([]);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CommitResponse | null>(null);
  const toast = useToast();

  useEffect(() => {
    listGroups().then((r) => setGroups(r.data)).catch(() => setGroups([]));
  }, []);

  const upload = async () => {
    if (!file) return;
    setBusy(true);
    try {
      const b64 = await fileToBase64(file);
      const r = await previewImport(b64);
      setRows(r.rows);
      setValidCount(r.validCount);
      setStep(2);
    } catch (e) {
      toast(e instanceof Error ? e.message : ar.parseFailed, 'error');
    } finally {
      setBusy(false);
    }
  };

  const commit = async () => {
    setBusy(true);
    try {
      const valid = rows
        .filter((r) => r.valid)
        .map((r) => ({ universityNumber: r.universityNumber, fullName: r.fullName, email: r.email, password: r.password }));
      const r = await commitImport(valid, groupId || undefined);
      setResult(r);
      setStep(4);
      toast(ar.import.done(r.created), 'success');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'فشل الاستيراد', 'error');
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setStep(1); setFile(null); setRows([]); setValidCount(0); setGroupId(''); setResult(null);
  };

  return (
    <>
      <div className="shell-header">
        <div><div className="shell-subtitle">عمليات جماعية</div><h1>{ar.import.title}</h1></div>
      </div>
      <div className="shell-body">
        <div className="wizard-steps">
          <WizardStep num={1} label="رفع" step={step} />
          <WizardStep num={2} label={ar.import.preview} step={step} />
          <WizardStep num={3} label={ar.confirm} step={step} />
          <WizardStep num={4} label="تم" step={step} />
        </div>

        {step === 1 && (
          <div className="sa-card sa-card-form">
            <p>
              ارفع ملف Excel (<code>.xlsx</code>) يحتوي على الأعمدة{' '}
              <code>universityNumber</code>, <code>fullName</code>, <code>email</code>, <code>password</code>.
            </p>
            <input
              type="file"
              accept=".xlsx"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            <Btn variant="primary" onClick={upload} disabled={!file || busy}>
              {busy ? ar.parsingDots : 'التالي: المعاينة ←'}
            </Btn>
          </div>
        )}

        {step === 2 && (
          <div className="sa-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2>{ar.import.preview} — {rows.length} صف</h2>
              <Pill tone={validCount === rows.length ? 'present' : 'flagged'}>
                {validCount} صالح · {rows.length - validCount} يحتاج مراجعة
              </Pill>
            </div>
            <div style={{ maxHeight: 360, overflowY: 'auto', border: '1px solid var(--sa-border)', borderRadius: 8 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>{ar.import.univNo}</th>
                    <th>{ar.import.name}</th>
                    <th>{ar.users.email}</th>
                    <th>{ar.import.status}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.row} style={r.valid ? undefined : { background: 'var(--sa-warning-soft)' }}>
                      <td className="td-mono">{r.row}</td>
                      <td>{r.universityNumber || <span className="td-muted">—</span>}</td>
                      <td>{r.fullName || <span className="td-muted">—</span>}</td>
                      <td>{r.email || <span className="td-muted">—</span>}</td>
                      <td>
                        {r.valid
                          ? <Pill tone="present">صالح</Pill>
                          : <span style={{ fontSize: 11, color: 'var(--sa-warning-fg)' }}>
                            {r.warnings.join('; ')}
                          </span>
                        }
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
              <Btn variant="secondary" onClick={reset}>→ رجوع</Btn>
              <Btn variant="primary" onClick={() => setStep(3)} disabled={validCount === 0}>
                التالي: التأكيد ←
              </Btn>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="sa-card sa-card-form">
            <h2>تأكيد الاستيراد</h2>
            <p>
              سيتم إنشاء {validCount} صف صالح.
              {rows.length - validCount > 0 && ` سيتم تخطي ${rows.length - validCount} صف يحتاج مراجعة.`}
            </p>
            <div className="form-field">
              <label className="form-label">التسجيل في مجموعة (اختياري)</label>
              <select className="form-input" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
                <option value="">— بدون —</option>
                {groups.map((g) => <option key={g.id} value={g.id}>{g.name} ({g.teacher.fullName})</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Btn variant="secondary" onClick={() => setStep(2)}>→ رجوع</Btn>
              <Btn variant="primary" onClick={commit} disabled={busy || validCount === 0}>
                {busy ? 'جارٍ الاستيراد…' : `استيراد ${validCount}`}
              </Btn>
            </div>
          </div>
        )}

        {step === 4 && result && (
          <div className="sa-card sa-card-form">
            <h2>تم</h2>
            <p>
              تم الإنشاء: <b>{result.created}</b> · تم التخطي: <b>{result.skipped}</b>
            </p>
            {result.errors.length > 0 && (
              <div style={{ maxHeight: 160, overflowY: 'auto' }}>
                <h2 style={{ fontSize: 13 }}>الأخطاء</h2>
                {result.errors.map((e, i) => (
                  <div key={i} className="td-muted" style={{ fontSize: 12 }}>
                    {e.universityNumber}: {e.reason}
                  </div>
                ))}
              </div>
            )}
            <Btn variant="primary" onClick={reset}>بدء استيراد جديد</Btn>
          </div>
        )}
      </div>
    </>
  );
}

function WizardStep({ num, label, step }: { num: number; label: string; step: number }) {
  const state = step === num ? 'active' : step > num ? 'done' : '';
  return (
    <div className={`wizard-step ${state}`}>
      <div className="wizard-step-num">{step > num ? '✓' : num}</div>
      {label}
    </div>
  );
}
