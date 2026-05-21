import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import type { ReactNode } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';

interface KpiCardProps {
  label: string;
  value: ReactNode;
  delta?: string;
  tone?: 'up' | 'down' | 'neutral';
  icon?: ReactNode;
  iconBg?: string;
  iconColor?: string;
  sx?: SxProps<Theme>;
}

export default function KpiCard({ label, value, delta, tone, icon, iconBg, iconColor, sx }: KpiCardProps) {
  return (
    <Card
      sx={{
        bgcolor: 'background.paper',
        transition: 'transform 150ms ease, box-shadow 150ms ease',
        '&:hover': { transform: 'translateY(-2px)', boxShadow: 3 },
        ...sx as object,
      }}
    >
      <CardContent sx={{ p: '20px !important' }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 0.5 }}>
          <Typography variant="overline" color="text.secondary">
            {label}
          </Typography>
          {icon && (
            <Box
              sx={{
                width: 32,
                height: 32,
                borderRadius: 1,
                bgcolor: iconBg ?? 'primary.light',
                color: iconColor ?? 'primary.dark',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {icon}
            </Box>
          )}
        </Box>
        <Typography variant="h3" component="div" sx={{ fontWeight: 700, fontSize: '1.75rem', letterSpacing: '-0.5px', mt: 1 }}>
          {value}
        </Typography>
        {delta && (
          <Typography
            variant="caption"
            sx={{
              mt: 0.75,
              display: 'block',
              fontWeight: 600,
              color: tone === 'up' ? 'success.main' : tone === 'down' ? 'error.main' : 'text.secondary',
            }}
          >
            {delta}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}
