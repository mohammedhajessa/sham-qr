import CircularProgress from '@mui/material/CircularProgress';

const sizes = { sm: 24, md: 36, lg: 48 } as const;

export default function Spinner({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  return <CircularProgress size={sizes[size]} color="primary" role="status" aria-label="Loading" />;
}
