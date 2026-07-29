import { useSyncExternalStore } from 'react';
import * as Icons from './Icons.js';
import ar, { getLocale } from '../lib/ar.js';
import AppShellLayout, { type ShellNavItem } from './AppShellLayout.js';

function subscribeLocale(cb: () => void) {
  window.addEventListener('localechange', cb);
  return () => window.removeEventListener('localechange', cb);
}

export default function TeacherLayout() {
  useSyncExternalStore(subscribeLocale, getLocale, () => 'ar' as const);

  const nav: ShellNavItem[] = [
    { to: '/teacher',               label: ar.teacherHome.title,  icon: Icons.Layers,    end: true },
    { to: '/teacher/sessions',      label: ar.mySessionsTitle,  icon: Icons.Clock },
    { to: '/teacher/reports',       label: ar.nav.reports,      icon: Icons.FileText },
    { to: '/ultrasonic-test',       label: 'اختبار الصوت',      icon: Icons.Radio },
    { to: '/teacher/profile',       label: ar.nav.profile,         icon: Icons.User },
  ];

  return <AppShellLayout nav={nav} roleLabel={ar.users.roles.TEACHER} />;
}
