import { useMemo } from 'react';

export interface TrendPoint {
  date: string;
  presentCount: number;
  totalExpected: number;
  pct: number;
}

interface Props {
  data: TrendPoint[];
  height?: number;
}

export default function AttendanceTrendChart({ data, height = 220 }: Props) {
  const { path, area, points, labels } = useMemo(() => {
    if (data.length === 0) return { path: '', area: '', points: [], labels: [] };
    const width = 800;
    const padX = 32;
    const padY = 20;
    const innerW = width - padX * 2;
    const innerH = height - padY * 2;
    const step = data.length > 1 ? innerW / (data.length - 1) : 0;
    const pts = data.map((p, i) => ({
      x: padX + i * step,
      y: padY + innerH - (p.pct / 100) * innerH,
      pct: p.pct,
      date: p.date,
    }));
    const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const last = pts[pts.length - 1];
    const first = pts[0];
    const areaPath =
      pts.length > 1 && last && first
        ? `${d} L ${last.x.toFixed(1)} ${padY + innerH} L ${first.x.toFixed(1)} ${padY + innerH} Z`
        : '';
    const lbls = pts.map((p) => ({ x: p.x, label: p.date.slice(5) }));
    return { path: d, area: areaPath, points: pts, labels: lbls };
  }, [data, height]);

  if (data.length === 0) {
    return <div className="text-muted" style={{ padding: 20 }}>لا توجد بيانات حضور.</div>;
  }

  return (
    <svg viewBox={`0 0 800 ${height}`} className="trend-chart" preserveAspectRatio="none" role="img" aria-label="اتجاه الحضور">
      {[0, 25, 50, 75, 100].map((g) => {
        const y = 20 + (height - 40) - (g / 100) * (height - 40);
        return (
          <g key={g}>
            <line className="chart-grid" x1={32} x2={768} y1={y} y2={y} />
            <text className="chart-label-y" x={4} y={y + 3}>{g}%</text>
          </g>
        );
      })}
      {area && <path className="chart-area" d={area} />}
      <path className="chart-line" d={path} />
      {points.map((p) => (
        <circle className="chart-dot" key={p.date} cx={p.x} cy={p.y} r={3}>
          <title>{p.date}: {p.pct}%</title>
        </circle>
      ))}
      {labels.map((l, i) =>
        i % Math.max(1, Math.ceil(labels.length / 7)) === 0 ? (
          <text className="chart-label-x" key={l.label + i} x={l.x} y={height - 4}>
            {l.label}
          </text>
        ) : null,
      )}
    </svg>
  );
}
