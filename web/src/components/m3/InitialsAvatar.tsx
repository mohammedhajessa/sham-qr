import MuiAvatar from '@mui/material/Avatar';

function hashColor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  const hues = ['primary.main', 'secondary.main', '#7C4DFF', '#0EA5A0', '#1B3F7A', '#A0825A'];
  return hues[Math.abs(h) % hues.length] ?? '#1B3F7A';
}

export default function InitialsAvatar({ name, size = 32 }: { name: string; size?: number }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <MuiAvatar
      sx={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        fontWeight: 600,
        bgcolor: hashColor(name),
        color: '#fff',
      }}
    >
      {initials}
    </MuiAvatar>
  );
}
