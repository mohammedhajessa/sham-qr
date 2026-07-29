import Chip from '@mui/material/Chip';

export default function ScoreChip({ value }: { value: number }) {
  const color: 'success' | 'warning' | 'error' =
    value >= 80 ? 'success' : value >= 60 ? 'warning' : 'error';
  return (
    <Chip
      size="small"
      label={value}
      color={color}
      variant="outlined"
      sx={{
        fontFamily: "'IBM Plex Mono', 'Roboto Mono', monospace",
        fontWeight: 600,
        fontSize: '0.75rem',
        minWidth: 38,
        borderRadius: '8px',
      }}
    />
  );
}
