import { useMemo, useState, type ReactNode } from 'react';
import ar, { getLocale } from '../lib/ar.js';
import { Spinner } from './ui.js';

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  width?: string;
  align?: 'left' | 'right';
  sortable?: boolean;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  loading?: boolean;
  emptyMessage?: string;
  page?: number;
  pages?: number;
  total?: number;
  onPageChange?: (page: number) => void;
  onSort?: (key: string, dir: 'asc' | 'desc') => void;
}

function PagerButtons({ page, pages, onPageChange }: { page: number; pages: number; onPageChange: (p: number) => void }) {
  const isRtl = getLocale() === 'ar';
  const windowSize = 5;
  const half = Math.floor(windowSize / 2);
  let start = Math.max(1, page - half);
  let end = Math.min(pages, start + windowSize - 1);
  if (end - start < windowSize - 1) start = Math.max(1, end - windowSize + 1);

  const pagesArr: (number | '...')[] = [];
  for (let i = start; i <= end; i++) pagesArr.push(i);

  if (start > 1) pagesArr.unshift('...');
  if (end < pages) pagesArr.push('...');

  return (
    <div className="data-table-pager-buttons">
      <button className="btn btn-secondary" disabled={page <= 1} onClick={() => onPageChange(page - 1)} aria-label={isRtl ? 'الصفحة السابقة' : 'Previous page'}>
        {isRtl ? '›' : '‹'}
      </button>
      {pagesArr.map((p, i) =>
        p === '...' ? (
          <span key={`e${i}`} style={{ padding: '0 4px', color: 'var(--sa-fg-3)', fontSize: 13 }}>…</span>
        ) : (
          <button
            key={p}
            className={`btn ${p === page ? 'btn-primary' : 'btn-secondary'}`}
            style={{ minWidth: 36, padding: '0 8px', fontSize: 12.5 }}
            onClick={() => onPageChange(p as number)}
            aria-label={isRtl ? `صفحة ${p}` : `Page ${p}`}
            aria-current={p === page ? 'page' : undefined}
          >
            {p}
          </button>
        )
      )}
      <button className="btn btn-secondary" disabled={page >= pages} onClick={() => onPageChange(page + 1)} aria-label={isRtl ? 'الصفحة التالية' : 'Next page'}>
        {isRtl ? '‹' : '›'}
      </button>
    </div>
  );
}

export default function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading,
  emptyMessage = ar.noData,
  page,
  pages,
  total,
  onPageChange,
  onSort,
}: DataTableProps<T>) {
  const hasPagination = typeof page === 'number' && typeof pages === 'number' && onPageChange;
  const isRtl = getLocale() === 'ar';
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const textAlign = (align?: 'left' | 'right') => {
    if (!align) return undefined;
    return isRtl ? (align === 'right' ? 'left' : 'right') : align;
  };

  const handleSort = (key: string) => {
    if (!columns.find((c) => c.key === key)?.sortable && !onSort) return;
    const nextDir = sortKey === key && sortDir === 'asc' ? 'desc' : 'asc';
    setSortKey(key);
    setSortDir(nextDir);
    onSort?.(key, nextDir);
  };

  const thClass = (c: Column<T>) => {
    if (!c.sortable && !onSort) return '';
    if (sortKey !== c.key) return 'sortable';
    return `sortable ${sortDir}`;
  };

  return (
    <div className="data-table-wrap">
      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} className={thClass(c)} style={{ width: c.width, textAlign: textAlign(c.align) }} onClick={() => handleSort(c.key)}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length} style={{ textAlign: 'center', padding: 32 }}>
                  <Spinner />
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} style={{ textAlign: 'center', padding: 32 }}>
                  <div className="empty-state" style={{ padding: '32px 16px' }}>
                    <div className="empty-state-icon">📋</div>
                    <div className="empty-state-title">{emptyMessage}</div>
                  </div>
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={rowKey(row)}>
                  {columns.map((c) => (
                    <td key={c.key} style={{ textAlign: textAlign(c.align) }}>
                      {c.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {hasPagination && (
        <div className="data-table-pager">
          <span className="data-table-pager-info">
            {ar.page} {page} {ar.of} {Math.max(1, pages!)} {typeof total === 'number' && `· ${total} ${ar.total}`}
          </span>
          <PagerButtons page={page!} pages={pages!} onPageChange={onPageChange!} />
        </div>
      )}
    </div>
  );
}
