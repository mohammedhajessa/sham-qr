import { useMemo } from 'react';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs, { type Dayjs } from 'dayjs';
import 'dayjs/locale/ar';
import 'dayjs/locale/en';
import { getLocale } from '../../lib/ar.js';
import * as Icons from '../Icons.js';

export interface DateFieldProps {
  label: string;
  value: string;
  onChange: (isoDate: string) => void;
  minWidth?: number;
  maxDate?: string;
  minDate?: string;
}

function parseDay(iso: string): Dayjs | null {
  if (!iso) return null;
  const d = dayjs(iso);
  return d.isValid() ? d : null;
}

export default function DateField({
  label,
  value,
  onChange,
  minWidth = 168,
  maxDate,
  minDate,
}: DateFieldProps) {
  const locale = getLocale() === 'ar' ? 'ar' : 'en';
  const format = locale === 'ar' ? 'DD/MM/YYYY' : 'MM/DD/YYYY';

  const pickerValue = useMemo(() => parseDay(value), [value]);

  return (
    <DatePicker
      label={label}
      format={format}
      value={pickerValue}
      onChange={(d) => onChange(d?.isValid() ? d.format('YYYY-MM-DD') : '')}
      maxDate={maxDate ? parseDay(maxDate) ?? undefined : undefined}
      minDate={minDate ? parseDay(minDate) ?? undefined : undefined}
      slotProps={{
        field: { clearable: true },
        textField: {
          size: 'small',
          fullWidth: true,
          sx: { minWidth, maxWidth: { xs: '100%', sm: minWidth } },
        },
        openPickerButton: {
          'aria-label': label,
        },
        openPickerIcon: {
          component: Icons.CalendarMonth,
          sx: { fontSize: 20, color: 'text.secondary' },
        },
        desktopPaper: {
          sx: { borderRadius: 3, boxShadow: 3 },
        },
        mobilePaper: {
          sx: { borderRadius: '28px 28px 0 0' },
        },
      }}
    />
  );
}
