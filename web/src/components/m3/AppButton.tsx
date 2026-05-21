import Button, { type ButtonProps } from '@mui/material/Button';

type AppVariant = 'primary' | 'accent' | 'secondary' | 'danger-solid' | 'ghost';

interface AppButtonProps extends Omit<ButtonProps, 'variant'> {
  variant?: AppVariant;
  full?: boolean;
}

const variantMap: Record<AppVariant, { muiVariant: ButtonProps['variant']; color: ButtonProps['color'] }> = {
  primary:      { muiVariant: 'contained', color: 'primary' },
  accent:       { muiVariant: 'contained', color: 'primary' },
  secondary:    { muiVariant: 'outlined',  color: 'inherit' },
  'danger-solid': { muiVariant: 'contained', color: 'error' },
  ghost:        { muiVariant: 'text',      color: 'secondary' },
};

export default function AppButton({ variant = 'primary', full, sx, ...rest }: AppButtonProps) {
  const { muiVariant, color } = variantMap[variant];
  return (
    <Button
      variant={muiVariant}
      color={color}
      fullWidth={full}
      sx={sx}
      {...rest}
    />
  );
}
