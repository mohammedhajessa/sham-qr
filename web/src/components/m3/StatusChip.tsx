import Chip from '@mui/material/Chip';
import Box from '@mui/material/Box';
import ar from '../../lib/ar.js';

type PillTone =
  | 'present' | 'absent' | 'flagged' | 'late'
  | 'live' | 'neutral' | 'created' | 'ended' | 'active';

const toneColors: Record<PillTone, { bg: string; fg: string; dot: string }> = {
  present: { bg: 'success.light',  fg: 'success.dark',  dot: 'success.main' },
  absent:  { bg: 'error.light',    fg: 'error.dark',    dot: 'error.main' },
  flagged: { bg: 'warning.light',  fg: 'warning.dark',  dot: 'warning.main' },
  late:    { bg: 'warning.light',  fg: 'warning.dark',  dot: 'warning.main' },
  live:    { bg: 'primary.main',   fg: '#FFFFFF',       dot: '#FFFFFF' },
  active:  { bg: 'primary.light',  fg: 'primary.dark',  dot: 'primary.main' },
  neutral: { bg: 'action.hover',   fg: 'text.secondary', dot: 'text.disabled' },
  created: { bg: 'primary.light',  fg: 'primary.dark',  dot: 'primary.main' },
  ended:   { bg: 'action.hover',   fg: 'text.disabled',  dot: 'text.disabled' },
};

function DotIcon({ color }: { color: string }) {
  return (
    <Box
      sx={{
        width: 6,
        height: 6,
        borderRadius: '50%',
        bgcolor: color,
        flexShrink: 0,
        ...(color === '#FFFFFF' ? {
          '@keyframes pulseDot': {
            '0%, 100%': { transform: 'scale(1)', opacity: 1 },
            '50%': { transform: 'scale(1.6)', opacity: 0.4 },
          },
          animation: 'pulseDot 2s ease-in-out infinite',
        } : {}),
      }}
    />
  );
}

interface StatusChipProps {
  tone: PillTone;
  children: React.ReactNode;
}

export default function StatusChip({ tone, children }: StatusChipProps) {
  const c = toneColors[tone];
  return (
    <Chip
      size="small"
      icon={<DotIcon color={c.dot} />}
      label={children}
      sx={{
        bgcolor: c.bg,
        color: c.fg,
        fontWeight: 600,
        fontSize: '0.68rem',
        letterSpacing: '0.04em',
        borderRadius: '9999px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '70px',
        height: '26px',
        '& .MuiChip-icon': {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          ml: 0.5,
          mr: -0.25,
          my: 0,
        },
        '& .MuiChip-label': {
          display: 'flex',
          alignItems: 'center',
          lineHeight: 1,
          py: 0,
        },
      }}
    />
  );
}

export function statusPill(state: string) {
  const map: Record<string, PillTone> = {
    ACTIVE: 'active', CREATED: 'created', ENDED: 'ended',
    PRESENT: 'present', ABSENT: 'absent', FLAGGED: 'flagged',
  };
  const labels: Record<string, string> = {
    ACTIVE: ar.active,
    CREATED: 'قيد الإنشاء',
    ENDED: 'منتهية',
    PRESENT: ar.present,
    ABSENT: ar.absent,
    FLAGGED: ar.flagged,
  };
  return <StatusChip tone={map[state] ?? 'neutral'}>{labels[state] ?? state}</StatusChip>;
}
