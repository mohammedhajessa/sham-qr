import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks.js';
import { authActions } from '../store/authSlice.js';
import { updateProfile } from '../lib/api/auth.js';
import { useToast } from '../hooks/useToast.js';
import { Avatar, Btn, Pill } from '../components/ui.js';
import * as Icons from '../components/Icons.js';
import type { Role } from '../lib/api/types.js';
import i18n from '../lib/ar.js';

const ROLE_TONE: Record<Role, 'present' | 'live' | 'neutral'> = {
  ADMIN: 'present',
  TEACHER: 'live',
  STUDENT: 'neutral',
};

export default function ProfilePage() {
  const user = useAppSelector((s) => s.auth.user);
  const accessToken = useAppSelector((s) => s.auth.accessToken);
  const dispatch = useAppDispatch();
  const toast = useToast();

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [savingInfo, setSavingInfo] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  if (!user || !accessToken) return null;

  const saveInfo = async () => {
    setSavingInfo(true);
    try {
      const updated = await updateProfile({ fullName, email });
      dispatch(authActions.authed({ user: updated, accessToken }));
      toast(i18n.profileUpdated, 'success');
    } catch (e) {
      toast(e instanceof Error ? e.message : i18n.updateFailed, 'error');
    } finally {
      setSavingInfo(false);
    }
  };

  const savePw = async () => {
    setPwErr(null);
    if (newPassword !== confirmPassword) {
      setPwErr(i18n.passwordsDoNotMatch);
      return;
    }
    setSavingPw(true);
    try {
      await updateProfile({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast(i18n.passwordChanged, 'success');
    } catch (e) {
      setPwErr(e instanceof Error ? e.message : i18n.passwordChangeFailed);
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <>
      <div className="shell-header">
        <div>
          <div className="shell-subtitle">{i18n.account}</div>
          <h1>{i18n.profile.title}</h1>
        </div>
      </div>
      <div className="shell-body" style={{ maxWidth: 640 }}>

        {/* Identity card */}
        <div className="sa-card" style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 20 }}>
          <Avatar name={user.fullName} size={64} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--sa-fg-1)', letterSpacing: '-.3px' }}>
              {user.fullName}
            </div>
            <div style={{ fontSize: 13, color: 'var(--sa-fg-2)', marginTop: 2 }}>{user.email}</div>
            <div style={{ marginTop: 8 }}>
              <Pill tone={ROLE_TONE[user.role]}>{user.role}</Pill>
            </div>
          </div>
          <div style={{
            padding: '8px 14px',
            background: 'var(--sa-glass)',
            border: '1px solid var(--sa-border)',
            borderRadius: 'var(--sa-radius-md)',
            fontSize: 11,
            color: 'var(--sa-fg-3)',
            fontFamily: 'var(--sa-font-mono)',
            letterSpacing: '.3px',
            flexShrink: 0,
          }}>
            ID ···{user.id.slice(-8)}
          </div>
        </div>

        {/* Update info */}
        <div className="sa-card" style={{ marginBottom: 20 }}>
          <div className="section-title">
            <div className="section-title-icon accent"><Icons.User size={14} /></div>
            {i18n.personalInformation}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }} className="form-2col">
            <div className="form-field">
              <label className="form-label">{i18n.profile.fullName}</label>
              <input
                className="form-input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={i18n.yourFullName}
              />
            </div>
            <div className="form-field">
              <label className="form-label">{i18n.emailAddress}</label>
              <input
                className="form-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={i18n.youAtExample}
              />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
            <Btn
              variant="primary"
              onClick={saveInfo}
              disabled={savingInfo || !fullName.trim() || !email.trim()}
            >
              {savingInfo ? i18n.savingDots : i18n.saveChanges}
            </Btn>
          </div>
        </div>

        {/* Change password */}
        <div className="sa-card">
          <div className="section-title">
            <div className="section-title-icon"><Icons.Lock size={14} /></div>
            {i18n.profile.changePass}
          </div>
          <p style={{ fontSize: 13, color: 'var(--sa-fg-2)', marginBottom: 16 }}>
            {i18n.requiresCurrentPassword}
          </p>
          <div className="form-field">
            <label className="form-label">{i18n.profile.currentPass}</label>
            <input
              className="form-input"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }} className="form-2col">
            <div className="form-field">
              <label className="form-label">{i18n.profile.newPass}</label>
              <input
                className="form-input"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
              />
            </div>
            <div className="form-field">
              <label className="form-label">{i18n.confirmPassword}</label>
              <input
                className="form-input"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
              />
            </div>
          </div>
          {pwErr && <p className="form-error">{pwErr}</p>}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
            <Btn
              variant="primary"
              onClick={savePw}
              disabled={savingPw || !currentPassword || !newPassword || !confirmPassword}
            >
              {savingPw ? i18n.updatingDots : i18n.profile.changePass}
            </Btn>
          </div>
        </div>

      </div>
    </>
  );
}
