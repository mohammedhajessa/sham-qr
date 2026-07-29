import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Grid from '@mui/material/Grid';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Alert from '@mui/material/Alert';
import LinearProgress from '@mui/material/LinearProgress';
import Table from '@mui/material/Table';
import TableHead from '@mui/material/TableHead';
import TableBody from '@mui/material/TableBody';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import InputAdornment from '@mui/material/InputAdornment';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Collapse from '@mui/material/Collapse';
import { alpha, useTheme } from '@mui/material/styles';
import * as XLSX from 'xlsx';
import * as Icons from './Icons.js';
import { Btn, Pill } from './ui.js';
import { useToast } from '../hooks/useToast.js';
import {
  previewImport,
  commitImport,
  fileToBase64,
  type PreviewRow,
  type CommitResponse,
} from '../lib/api/import.js';
import { listGroups, type AdminGroup } from '../lib/api/admin.js';
import ar from '../lib/ar.js';

type Step = 0 | 1 | 2 | 3;
type RowFilter = 'all' | 'valid' | 'invalid';

const REQUIRED_COLUMNS = [
  { key: 'universityNumber', label: () => ar.import.wizard.colUniv },
  { key: 'fullName', label: () => ar.import.wizard.colName },
  { key: 'email', label: () => ar.import.wizard.colEmail },
  { key: 'password', label: () => ar.import.wizard.colPass },
] as const;

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function downloadTemplate() {
  const ws = XLSX.utils.aoa_to_sheet([
    ['universityNumber', 'fullName', 'email', 'password'],
    ['U202001', 'أحمد محمد', 'ahmad@university.edu', 'ChangeMe123!'],
    ['U202002', 'Sara Ali', 'sara@university.edu', 'ChangeMe123!'],
  ]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Students');
  XLSX.writeFile(wb, 'smartattend-students-template.xlsx');
}

export default function StudentImportWizard() {
  const theme = useTheme();
  const navigate = useNavigate();
  const toast = useToast();
  const wz = ar.import.wizard;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<Step>(0);
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [rows, setRows] = useState<PreviewRow[]>([]);
  const [validCount, setValidCount] = useState(0);
  const [groupId, setGroupId] = useState('');
  const [groups, setGroups] = useState<AdminGroup[]>([]);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CommitResponse | null>(null);
  const [rowFilter, setRowFilter] = useState<RowFilter>('all');
  const [search, setSearch] = useState('');
  const [errorsOpen, setErrorsOpen] = useState(true);

  useEffect(() => {
    listGroups().then((r) => setGroups(r.data)).catch(() => setGroups([]));
  }, []);

  const invalidCount = rows.length - validCount;
  const validationPct = rows.length > 0 ? Math.round((validCount / rows.length) * 100) : 0;

  const selectedGroup = useMemo(
    () => groups.find((g) => g.id === groupId),
    [groups, groupId],
  );

  const filteredRows = useMemo(() => {
    let list = rows;
    if (rowFilter === 'valid') list = list.filter((r) => r.valid);
    if (rowFilter === 'invalid') list = list.filter((r) => !r.valid);
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (r) =>
          r.universityNumber.toLowerCase().includes(q) ||
          r.fullName.toLowerCase().includes(q) ||
          r.email.toLowerCase().includes(q),
      );
    }
    return list;
  }, [rows, rowFilter, search]);

  const steps = useMemo(
    () => [
      { label: wz.stepUpload, desc: wz.uploadDesc, icon: Icons.Upload },
      { label: wz.stepPreview, desc: wz.previewDesc, icon: Icons.Eye },
      { label: wz.stepConfirm, desc: wz.confirmDesc, icon: Icons.ConfirmStep },
      { label: wz.stepDone, desc: wz.doneDesc, icon: Icons.TaskDone },
    ],
    [wz],
  );

  const pickFile = useCallback((f: File | null) => {
    if (!f) return;
    if (!f.name.toLowerCase().endsWith('.xlsx')) {
      toast(ar.xlsxFileOnly, 'error');
      return;
    }
    setFile(f);
  }, [toast]);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      pickFile(e.dataTransfer.files?.[0] ?? null);
    },
    [pickFile],
  );

  const upload = async () => {
    if (!file) return;
    setBusy(true);
    try {
      const b64 = await fileToBase64(file);
      const r = await previewImport(b64);
      setRows(r.rows);
      setValidCount(r.validCount);
      setRowFilter('all');
      setSearch('');
      setStep(1);
    } catch (e) {
      toast(e instanceof Error ? e.message : ar.parseFailed, 'error');
    } finally {
      setBusy(false);
    }
  };

  const commit = async () => {
    setBusy(true);
    try {
      const valid = rows
        .filter((r) => r.valid)
        .map((r) => ({
          universityNumber: r.universityNumber,
          fullName: r.fullName,
          email: r.email,
          password: r.password,
        }));
      const r = await commitImport(valid, groupId || undefined);
      setResult(r);
      setStep(3);
      toast(ar.import.done(r.created), 'success');
    } catch (e) {
      toast(e instanceof Error ? e.message : ar.enrollFailed, 'error');
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setStep(0);
    setFile(null);
    setRows([]);
    setValidCount(0);
    setGroupId('');
    setResult(null);
    setRowFilter('all');
    setSearch('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <Box>
      {/* Header */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="overline" color="text.secondary">
          {wz.bulkOps}
        </Typography>
        <Typography variant="h1">{ar.import.title}</Typography>
      </Box>

      <Grid container spacing={3}>
        {/* Sidebar stepper */}
        <Grid size={{ xs: 12, md: 3 }} sx={{ minWidth: { md: 200 } }}>
          <Paper
            variant="outlined"
            sx={{
              borderRadius: 3,
              p: 2,
              height: { xs: 'auto', md: 500 },
              minHeight: { md: 500 },
              display: 'flex',
              flexDirection: 'column',
              position: { md: 'sticky' },
              top: 88,
              boxSizing: 'border-box',
            }}
          >
            {/* Steps — equal share of container height */}
            <Box
              sx={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                minHeight: 0,
              }}
            >
              {steps.map((s, i) => {
                const Icon = s.icon;
                const active = step === i;
                const done = step > i;
                return (
                  <Box
                    key={s.label}
                    sx={{
                      flex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1.25,
                      minHeight: 0,
                      py: { xs: 1.25, md: 0 },
                      opacity: step < i ? 0.45 : 1,
                      borderBottom: i < steps.length - 1 ? 1 : 0,
                      borderColor: 'divider',
                    }}
                  >
                    <Box
                      sx={{
                        width: 36,
                        height: 36,
                        borderRadius: 2,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        bgcolor: active
                          ? 'primary.main'
                          : done
                            ? alpha(theme.palette.success.main, 0.12)
                            : 'action.hover',
                        color: active ? 'primary.contrastText' : done ? 'success.main' : 'text.secondary',
                      }}
                    >
                      {done ? <Icons.CheckCircle sx={{ fontSize: 20 }} /> : <Icon sx={{ fontSize: 20 }} />}
                    </Box>
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Typography
                        variant="subtitle2"
                        sx={{
                          fontWeight: 700,
                          fontSize: '0.8rem',
                          color: active ? 'primary.main' : 'text.primary',
                          lineHeight: 1.25,
                        }}
                      >
                        {i + 1}. {s.label}
                      </Typography>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{
                          display: 'block',
                          lineHeight: 1.35,
                          mt: 0.25,
                          fontSize: '0.7rem',
                        }}
                      >
                        {s.desc}
                      </Typography>
                    </Box>
                  </Box>
                );
              })}
            </Box>

            {/* Progress — fixed footer band inside container */}
            {step < 3 && (
              <Box
                sx={{
                  flex: '0 0 40px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'flex-end',
                  pt: 1.5,
                  mt: 0.5,
                  borderTop: 1,
                  borderColor: 'divider',
                  boxSizing: 'border-box',
                }}
              >
                <LinearProgress
                  variant="determinate"
                  value={((step + 1) / 4) * 100}
                  sx={{ width: '100%', borderRadius: 1, height: 6 }}
                />
              </Box>
            )}
          </Paper>
        </Grid>

        {/* Main panel */}
        <Grid size={{ xs: 12, md: 9 }}>
          <Paper
            variant="outlined"
            sx={{
              borderRadius: 3,
              overflow: 'hidden',
              minHeight: { md: 500 },
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {busy && (
              <LinearProgress
                variant="indeterminate"
                sx={{ flexShrink: 0, height: 4 }}
              />
            )}

            {/* Step 0: Upload */}
            {step === 0 && (
              <Box sx={{ p: { xs: 2, sm: 3 }, flex: 1 }}>
                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, lg: 7 }}>
                    <Box
                      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                      onDragLeave={() => setDragOver(false)}
                      onDrop={onDrop}
                      onClick={() => fileInputRef.current?.click()}
                      sx={{
                        border: 2,
                        borderStyle: 'dashed',
                        borderColor: dragOver ? 'primary.main' : 'divider',
                        borderRadius: 3,
                        p: 4,
                        textAlign: 'center',
                        cursor: 'pointer',
                        bgcolor: dragOver ? alpha(theme.palette.primary.main, 0.06) : alpha(theme.palette.primary.main, 0.02),
                        transition: 'border-color 0.2s, background-color 0.2s',
                      }}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".xlsx"
                        hidden
                        onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
                      />
                      <Icons.Upload sx={{ fontSize: 48, color: 'primary.main', mb: 1, opacity: 0.85 }} />
                      <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
                        {ar.import.dropzone}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {ar.import.dropzoneHint}
                      </Typography>
                    </Box>

                    {file && (
                      <Paper
                        variant="outlined"
                        sx={{
                          mt: 2,
                          p: 2,
                          borderRadius: 2,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 2,
                        }}
                      >
                        <Box
                          sx={{
                            width: 48,
                            height: 48,
                            borderRadius: 2,
                            bgcolor: alpha(theme.palette.success.main, 0.1),
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Icons.Spreadsheet sx={{ color: 'success.main', fontSize: 28 }} />
                        </Box>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 700 }} noWrap>
                            {file.name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {formatFileSize(file.size)}
                          </Typography>
                        </Box>
                        <Btn variant="secondary" onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}>
                          {wz.replaceFile}
                        </Btn>
                      </Paper>
                    )}
                  </Grid>

                  <Grid size={{ xs: 12, lg: 5 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5 }}>
                      {wz.columnsTitle}
                    </Typography>
                    <Stack spacing={1}>
                      {REQUIRED_COLUMNS.map((col) => (
                        <Paper
                          key={col.key}
                          variant="outlined"
                          sx={{
                            px: 1.5,
                            py: 1,
                            borderRadius: 2,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1,
                          }}
                        >
                          <Icons.CheckCircle sx={{ fontSize: 18, color: 'success.main' }} />
                          <Typography
                            component="code"
                            variant="body2"
                            sx={{ fontFamily: "'IBM Plex Mono', monospace", fontWeight: 600 }}
                          >
                            {col.label()}
                          </Typography>
                        </Paper>
                      ))}
                    </Stack>
                    <Btn
                      variant="secondary"
                      sx={{ mt: 2, width: '100%' }}
                      onClick={downloadTemplate}
                    >
                      <Icons.Download sx={{ fontSize: 18, mr: 0.75 }} />
                      {wz.downloadTemplate}
                    </Btn>
                  </Grid>
                </Grid>

                <Stack direction="row" spacing={1} sx={{ mt: 3, justifyContent: 'flex-end' }}>
                  <Btn variant="primary" onClick={upload} disabled={!file || busy}>
                    {busy ? wz.parsingFile : wz.nextPreview}
                  </Btn>
                </Stack>
              </Box>
            )}

            {/* Step 1: Preview */}
            {step === 1 && (
              <Box sx={{ p: { xs: 2, sm: 3 }, flex: 1 }}>
                <Grid container spacing={2} sx={{ mb: 3 }}>
                  <Grid size={{ xs: 6, sm: 3 }}>
                    <StatCard label={wz.rowsTotal(rows.length)} value={String(rows.length)} color="text.primary" />
                  </Grid>
                  <Grid size={{ xs: 6, sm: 3 }}>
                    <StatCard label={ar.import.valid} value={String(validCount)} color="success.main" />
                  </Grid>
                  <Grid size={{ xs: 6, sm: 3 }}>
                    <StatCard label={ar.import.invalid} value={String(invalidCount)} color="warning.main" />
                  </Grid>
                  <Grid size={{ xs: 6, sm: 3 }}>
                    <StatCard label={wz.validationRate} value={`${validationPct}%`} color="primary.main" />
                  </Grid>
                </Grid>

                <Box sx={{ mb: 2 }}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1 }}>
                    <Typography variant="caption" color="text.secondary" sx={{ minWidth: 72 }}>
                      {wz.validationRate}
                    </Typography>
                    <LinearProgress
                      variant="determinate"
                      value={validationPct}
                      color={validationPct === 100 ? 'success' : validationPct >= 70 ? 'primary' : 'warning'}
                      sx={{ flex: 1, height: 8, borderRadius: 1 }}
                    />
                  </Stack>
                  <Pill tone={validCount === rows.length ? 'present' : 'flagged'}>
                    {wz.validSummary(validCount, invalidCount)}
                  </Pill>
                </Box>

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 2 }}>
                  <TextField
                    size="small"
                    placeholder={wz.searchPlaceholder}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    sx={{ flex: 1 }}
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <Icons.Eye sx={{ fontSize: 18, opacity: 0.5 }} />
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                  <ToggleButtonGroup
                    size="small"
                    exclusive
                    value={rowFilter}
                    onChange={(_, v) => v && setRowFilter(v)}
                  >
                    <ToggleButton value="all">{wz.filterAll}</ToggleButton>
                    <ToggleButton value="valid">{wz.filterValid}</ToggleButton>
                    <ToggleButton value="invalid">{wz.filterInvalid}</ToggleButton>
                  </ToggleButtonGroup>
                </Stack>

                <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 400, borderRadius: 2 }}>
                  <Table size="small" stickyHeader>
                    <TableHead>
                      <TableRow>
                        <TableCell>{ar.import.row}</TableCell>
                        <TableCell>{ar.import.univNo}</TableCell>
                        <TableCell>{ar.import.name}</TableCell>
                        <TableCell>{ar.users.email}</TableCell>
                        <TableCell>{ar.import.status}</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {filteredRows.map((r) => (
                        <TableRow
                          key={r.row}
                          sx={{
                            bgcolor: r.valid ? undefined : alpha(theme.palette.warning.main, 0.08),
                          }}
                        >
                          <TableCell sx={{ fontFamily: "'IBM Plex Mono', monospace" }}>{r.row}</TableCell>
                          <TableCell>{r.universityNumber || '—'}</TableCell>
                          <TableCell>{r.fullName || '—'}</TableCell>
                          <TableCell>{r.email || '—'}</TableCell>
                          <TableCell>
                            {r.valid ? (
                              <Pill tone="present">{ar.import.valid}</Pill>
                            ) : (
                              <Typography variant="caption" color="warning.dark" sx={{ display: 'block', maxWidth: 200 }}>
                                {r.warnings.join(' · ')}
                              </Typography>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                      {filteredRows.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={5} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                            {ar.noData}
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>

                {validCount === 0 && (
                  <Alert severity="warning" sx={{ mt: 2, borderRadius: 2 }}>
                    {wz.noValid}
                  </Alert>
                )}

                <Stack direction="row" spacing={1} sx={{ mt: 3, justifyContent: 'space-between' }}>
                  <Btn variant="secondary" onClick={reset}>{wz.back}</Btn>
                  <Btn variant="primary" onClick={() => setStep(2)} disabled={validCount === 0}>
                    {wz.nextConfirm}
                  </Btn>
                </Stack>
              </Box>
            )}

            {/* Step 2: Confirm */}
            {step === 2 && (
              <Box sx={{ p: { xs: 2, sm: 3 }, flex: 1 }}>
                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
                      {ar.import.commit}
                    </Typography>
                    <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, mb: 2 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5 }}>
                        {wz.confirmChecklist}
                      </Typography>
                      <List dense disablePadding>
                        <ListItem disableGutters>
                          <ListItemIcon sx={{ minWidth: 36 }}>
                            <Icons.CheckCircle color="success" fontSize="small" />
                          </ListItemIcon>
                          <ListItemText primary={wz.checkValid(validCount)} />
                        </ListItem>
                        {invalidCount > 0 && (
                          <ListItem disableGutters>
                            <ListItemIcon sx={{ minWidth: 36 }}>
                              <Icons.AlertTriangle color="warning" fontSize="small" />
                            </ListItemIcon>
                            <ListItemText primary={wz.checkSkip(invalidCount)} />
                          </ListItem>
                        )}
                        <ListItem disableGutters>
                          <ListItemIcon sx={{ minWidth: 36 }}>
                            <Icons.Layers color="primary" fontSize="small" />
                          </ListItemIcon>
                          <ListItemText
                            primary={
                              selectedGroup
                                ? wz.checkGroup(selectedGroup.name)
                                : wz.checkNoGroup
                            }
                          />
                        </ListItem>
                      </List>
                    </Paper>
                    <Alert severity="info" sx={{ borderRadius: 2 }}>
                      {wz.willCreate(validCount)}
                      {invalidCount > 0 && <> · {wz.willSkip(invalidCount)}</>}
                    </Alert>
                  </Grid>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      select
                      label={ar.import.groupLabel}
                      value={groupId}
                      onChange={(e) => setGroupId(e.target.value)}
                    >
                      <MenuItem value="">{ar.import.noGroup}</MenuItem>
                      {groups.map((g) => (
                        <MenuItem key={g.id} value={g.id}>
                          {g.name} — {g.teacher.fullName}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                </Grid>

                <Stack direction="row" spacing={1} sx={{ mt: 3, justifyContent: 'space-between' }}>
                  <Btn variant="secondary" onClick={() => setStep(1)}>{wz.back}</Btn>
                  <Btn variant="primary" onClick={commit} disabled={busy || validCount === 0}>
                    {busy ? ar.import.committing : wz.importCount(validCount)}
                  </Btn>
                </Stack>
              </Box>
            )}

            {/* Step 3: Done */}
            {step === 3 && result && (
              <Box sx={{ p: { xs: 2, sm: 3 }, textAlign: 'center', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <Box
                  sx={{
                    width: 72,
                    height: 72,
                    borderRadius: '50%',
                    bgcolor: alpha(theme.palette.success.main, 0.12),
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    mx: 'auto',
                    mb: 2,
                  }}
                >
                  <Icons.TaskDone sx={{ fontSize: 40, color: 'success.main' }} />
                </Box>
                <Typography variant="h5" sx={{ fontWeight: 800, mb: 1 }}>
                  {wz.successTitle}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  {ar.import.done(result.created)}
                </Typography>

                <Grid container spacing={2} sx={{ maxWidth: 480, mx: 'auto', mb: 3 }}>
                  <Grid size={6}>
                    <StatCard label={wz.created} value={String(result.created)} color="success.main" large />
                  </Grid>
                  <Grid size={6}>
                    <StatCard label={wz.skipped} value={String(result.skipped)} color="text.secondary" large />
                  </Grid>
                </Grid>

                {result.errors.length > 0 && (
                  <Paper variant="outlined" sx={{ textAlign: 'start', borderRadius: 2, mb: 3, maxWidth: 520, mx: 'auto' }}>
                    <Box
                      sx={{
                        px: 2,
                        py: 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        cursor: 'pointer',
                      }}
                      onClick={() => setErrorsOpen((o) => !o)}
                    >
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <Icons.ErrorOutline color="error" fontSize="small" />
                        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                          {wz.errorsTitle} ({result.errors.length})
                        </Typography>
                      </Stack>
                    </Box>
                    <Collapse in={errorsOpen}>
                      <Box sx={{ px: 2, pb: 2, maxHeight: 160, overflowY: 'auto' }}>
                        {result.errors.map((e, i) => (
                          <Typography key={i} variant="caption" color="text.secondary" sx={{ display: 'block', py: 0.25 }}>
                            <strong>{e.universityNumber}</strong>: {e.reason}
                          </Typography>
                        ))}
                      </Box>
                    </Collapse>
                  </Paper>
                )}

                <Stack direction="row" spacing={1} sx={{ justifyContent: 'center', flexWrap: 'wrap' }}>
                  <Btn variant="primary" onClick={reset}>{wz.newImport}</Btn>
                  <Btn variant="secondary" onClick={() => navigate('/admin/students')}>{wz.viewStudents}</Btn>
                </Stack>
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}

function StatCard({
  label,
  value,
  color,
  large,
}: {
  label: string;
  value: string;
  color: string;
  large?: boolean;
}) {
  return (
    <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, height: '100%' }}>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
        {label}
      </Typography>
      <Typography variant={large ? 'h4' : 'h5'} sx={{ fontWeight: 800, color }}>
        {value}
      </Typography>
    </Paper>
  );
}
