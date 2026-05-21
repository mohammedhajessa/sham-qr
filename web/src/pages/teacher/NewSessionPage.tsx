import { Navigate, useSearchParams } from 'react-router-dom';

/** Legacy route — create session lives on My Sessions page. */
export default function NewSessionPage() {
  const [searchParams] = useSearchParams();
  const groupId = searchParams.get('groupId');
  const qs = groupId ? `?groupId=${encodeURIComponent(groupId)}` : '';
  return <Navigate to={`/teacher/sessions${qs}`} replace />;
}
