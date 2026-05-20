import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { listSessions } from '../../lib/api/sessions.js';
import { listMyGroups } from '../../lib/api/teacher.js';
import type { SessionListItem, TeacherGroup } from '../../lib/api/types.js';
import { Btn, statusPill } from '../../components/ui.js';
import DataTable, { type Column } from '../../components/DataTable.js';
import * as Icons from '../../components/Icons.js';
import ar from '../../lib/ar.js';

export default function SessionHistoryPage() {
  const [sessions, setSessions] = useState<SessionListItem[] | null>(null);
  const [groups, setGroups] = useState<TeacherGroup[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [groupFilter, setGroupFilter] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  useEffect(() => {
    Promise.all([listSessions(), listMyGroups()])
      .then(([s, g]) => { setSessions(s); setGroups(g); })
      .catch((e) => setErr(e instanceof Error ? e.message : ar.loadFailed));
  }, []);

  const filtered = useMemo(() => {
    if (!sessions) return [];
    return sessions.filter((s) => {
      if (groupFilter && s.groupId !== groupFilter) return false;
      if (from && s.startAt < from) return false;
      if (to && s.startAt > new Date(new Date(to).getTime() + 86400000).toISOString()) return false;
      return true;
    });
  }, [sessions, groupFilter, from, to]);

  const columns: Column<SessionListItem>[] = [
    { key: 'group', header: ar.groups.title, render: (s) => <b>{s.group.name}</b> },
    { key: 'room', header: ar.classrooms.title, render: (s) => <span className="td-muted">{s.classroom.name}</span> },
    { key: 'state', header: ar.classrooms.status, render: (s) => statusPill(s.state) },
    { key: 'start', header: 'وقت البدء', render: (s) => <span className="td-mono">{new Date(s.startAt).toLocaleString('ar-SY')}</span> },
    { key: 'records', header: 'السجلات', render: (s) => s._count.records },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (s) => s.state === 'ENDED'
        ? <Link className="td-link" to={`/teacher/sessions/${s.id}`}>التفاصيل ←</Link>
        : <Link className="td-link" to={`/teacher/sessions/${s.id}/live`}>فتح ←</Link>,
    },
  ];

  return (
    <>
      <div className="shell-header">
        <div><div className="shell-subtitle">{ar.users.roles.TEACHER}</div><h1>سجل الجلسات</h1></div>
        <Link to="/teacher/sessions/new">
          <Btn variant="accent"><Icons.Plus size={15} /> جلسة جديدة</Btn>
        </Link>
      </div>
      <div className="shell-body">
        {err && <p className="form-error">{err}</p>}
        <div className="search-bar">
          <select className="form-input" value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)}>
            <option value="">كل المجموعات</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
          <input className="form-input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <input className="form-input" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <DataTable
          columns={columns}
          rows={filtered}
          rowKey={(s) => s.id}
          loading={sessions === null}
          emptyMessage={ar.noSessionsMatch}
        />
      </div>
    </>
  );
}
