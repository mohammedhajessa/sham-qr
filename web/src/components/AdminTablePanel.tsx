import Box from '@mui/material/Box';
import type { ReactNode } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';

export type AdminTablePanelProps = {
  children: ReactNode;
  /** Filter controls rendered in the top toolbar row */
  filters?: ReactNode;
  /** CSS grid columns for the filter toolbar (Courses-style) */
  filterColumns?: string | { xs?: string; sm?: string; md?: string; lg?: string };
  /** Optional row below filters (e.g. active filter chips) */
  belowFilters?: ReactNode;
  sx?: SxProps<Theme>;
};

const panelSx = {
  bgcolor: 'background.paper',
  borderRadius: 2,
  border: '1px solid',
  borderColor: 'divider',
  overflow: 'hidden',
} as const;

const toolbarSx = {
  display: 'grid',
  gap: 2,
  p: 2,
  borderBottom: '1px solid',
  borderColor: 'divider',
} as const;

export default function AdminTablePanel({
  children,
  filters,
  filterColumns = '1fr',
  belowFilters,
  sx,
}: AdminTablePanelProps) {
  return (
    <Box sx={{ ...panelSx, ...sx }}>
      {filters != null && (
        <Box sx={{ ...toolbarSx, gridTemplateColumns: filterColumns }}>
          {filters}
        </Box>
      )}
      {belowFilters != null && (
        <Box
          sx={{
            px: 2,
            py: 1.5,
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          {belowFilters}
        </Box>
      )}
      {children}
    </Box>
  );
}
