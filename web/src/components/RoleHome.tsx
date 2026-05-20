import { Navigate } from 'react-router-dom';
import { useAppSelector } from '../store/hooks.js';

export default function RoleHome() {
  const auth = useAppSelector((s) => s.auth);
  if (auth.status !== 'authed' || !auth.user) return <Navigate to="/login" replace />;
  if (auth.user.role === 'ADMIN') return <Navigate to="/admin" replace />;
  return <Navigate to="/teacher" replace />;
}
