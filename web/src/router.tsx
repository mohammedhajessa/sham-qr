import { createBrowserRouter, Navigate } from 'react-router-dom';
import RequireAuth from './components/RequireAuth.js';
import TeacherLayout from './components/TeacherLayout.js';
import AdminLayout from './components/AdminLayout.js';
import LoginPage from './pages/LoginPage.js';
import UltrasonicTest from './pages/UltrasonicTest.js';
import SessionsPage from './pages/teacher/SessionsPage.js';
import NewSessionPage from './pages/teacher/NewSessionPage.js';
import LiveSessionPage from './pages/teacher/LiveSessionPage.js';
import TeacherGroupsPage from './pages/teacher/GroupsPage.js';
import SessionHistoryPage from './pages/teacher/SessionHistoryPage.js';
import SessionDetailPage from './pages/teacher/SessionDetailPage.js';
import TeacherReportsPage from './pages/teacher/ReportsPage.js';
import DashboardPage from './pages/admin/DashboardPage.js';
import UsersPage from './pages/admin/UsersPage.js';
import StudentsPage from './pages/admin/StudentsPage.js';
import CollegesPage from './pages/admin/CollegesPage.js';
import DepartmentsPage from './pages/admin/DepartmentsPage.js';
import ClassroomsPage from './pages/admin/ClassroomsPage.js';
import AdminGroupsPage from './pages/admin/GroupsPage.js';
import CoursesPage from './pages/admin/CoursesPage.js';
import ImportPage from './pages/admin/ImportPage.js';
import ReportsPage from './pages/admin/ReportsPage.js';
import AuditPage from './pages/admin/AuditPage.js';
import StudentSchedulePage from './pages/admin/StudentSchedulePage.js';
import RoleHome from './components/RoleHome.js';
import ProfilePage from './pages/ProfilePage.js';

export const router = createBrowserRouter([
  { path: '/', element: <RoleHome /> },
  { path: '/login', element: <LoginPage /> },
  {
    element: (
      <RequireAuth roles={['TEACHER', 'ADMIN']}>
        <TeacherLayout />
      </RequireAuth>
    ),
    children: [
      { path: '/teacher', element: <TeacherGroupsPage /> },
      { path: '/teacher/groups', element: <TeacherGroupsPage /> },
      { path: '/teacher/sessions', element: <SessionHistoryPage /> },
      { path: '/teacher/sessions/active', element: <SessionsPage /> },
      { path: '/teacher/sessions/new', element: <NewSessionPage /> },
      { path: '/teacher/sessions/:id', element: <SessionDetailPage /> },
      { path: '/teacher/sessions/:id/live', element: <LiveSessionPage /> },
      { path: '/teacher/reports', element: <TeacherReportsPage /> },
      { path: '/teacher/profile', element: <ProfilePage /> },
      { path: '/ultrasonic-test', element: <UltrasonicTest /> },
    ],
  },
  {
    element: (
      <RequireAuth roles={['ADMIN']}>
        <AdminLayout />
      </RequireAuth>
    ),
    children: [
      { path: '/admin', element: <DashboardPage /> },
      { path: '/admin/users', element: <UsersPage /> },
      { path: '/admin/students', element: <StudentsPage /> },
      { path: '/admin/students/:id/schedule', element: <StudentSchedulePage /> },
      { path: '/admin/colleges', element: <CollegesPage /> },
      { path: '/admin/departments', element: <DepartmentsPage /> },
      { path: '/admin/classrooms', element: <ClassroomsPage /> },
      { path: '/admin/courses', element: <CoursesPage /> },
      { path: '/admin/groups', element: <AdminGroupsPage /> },
      { path: '/admin/import', element: <ImportPage /> },
      { path: '/admin/reports', element: <ReportsPage /> },
      { path: '/admin/audit', element: <AuditPage /> },
      { path: '/admin/profile', element: <ProfilePage /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);
