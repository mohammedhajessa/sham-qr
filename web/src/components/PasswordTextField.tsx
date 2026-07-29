import { useState } from 'react';
import TextField, { type TextFieldProps } from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Tooltip from '@mui/material/Tooltip';
import * as Icons from './Icons.js';
import i18n from '../lib/ar.js';

type PasswordTextFieldProps = Omit<TextFieldProps, 'type'>;

export default function PasswordTextField(props: PasswordTextFieldProps) {
  const [visible, setVisible] = useState(false);
  const toggleLabel = visible ? i18n.profile.hidePassword : i18n.profile.showPassword;

  return (
    <TextField
      {...props}
      type={visible ? 'text' : 'password'}
      slotProps={{
        ...props.slotProps,
        input: {
          ...props.slotProps?.input,
          endAdornment: (
            <InputAdornment position="end">
              <Tooltip title={toggleLabel}>
                <IconButton
                  type="button"
                  edge="end"
                  size="small"
                  onClick={() => setVisible((v) => !v)}
                  aria-label={toggleLabel}
                  tabIndex={-1}
                >
                  {visible ? (
                    <Icons.EyeOff sx={{ fontSize: 20 }} />
                  ) : (
                    <Icons.Eye sx={{ fontSize: 20 }} />
                  )}
                </IconButton>
              </Tooltip>
            </InputAdornment>
          ),
        },
      }}
    />
  );
}
