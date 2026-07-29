import { useSyncExternalStore } from 'react';
import * as Icons from './Icons.js';
import ar, { getLocale } from '../lib/ar.js';
import AppShellLayout, { type ShellNavItem } from './AppShellLayout.js';

function subscribeLocale(cb: () => void) {
  window.addEventListener('localechange', cb);
  return () => window.removeEventListener('localechange', cb);
}

export default function AdminLayout() {
  useSyncExternalStore(subscribeLocale, getLocale, () => 'ar' as const);

  const nav: ShellNavItem[] = [
    { to: '/admin',            label: ar.nav.dashboard,  icon: Icons.Dashboard,    end: true },
    { to: '/admin/users',      label: ar.nav.users,      icon: Icons.Users },
    { to: '/admin/students',   label: ar.nav.students,   icon: Icons.GraduationCap },
    { to: '/admin/colleges',   label: ar.nav.colleges,   icon: Icons.Building },
    { to: '/admin/departments',label: ar.nav.departments,icon: Icons.Layers },
    { to: '/admin/classrooms', label: ar.nav.classrooms, icon: Icons.Building },
    { to: '/admin/courses',    label: ar.nav.courses,    icon: Icons.GraduationCap },
    { to: '/admin/groups',     label: ar.nav.groups,     icon: Icons.Layers },
    { to: '/admin/import',     label: ar.nav.import,     icon: Icons.Upload },
    { to: '/admin/reports',    label: ar.nav.reports,    icon: Icons.BarChart },
    { to: '/admin/audit',      label: ar.nav.audit,      icon: Icons.FileText },
    { to: '/admin/profile',    label: ar.nav.profile,    icon: Icons.User },
  ];

  return <AppShellLayout nav={nav} roleLabel={ar.appRole} />;
}
