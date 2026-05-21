import { useState } from 'react';
import { useBroadcaster } from '../hooks/useBroadcaster.js';
import { useListener } from '../hooks/useListener.js';
import { isValidToken, TOKEN_LENGTH } from '../lib/sound/protocol.js';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import { formatTime } from '../lib/formatDate.js';

function randomToken(): string {
  const bytes = new Uint8Array(TOKEN_LENGTH / 2);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export default function UltrasonicTest() {
  const bc = useBroadcaster();
  const ln = useListener();
  const [input, setInput] = useState(() => randomToken());
  const [error, setError] = useState<string | null>(null);

  const apply = async () => {
    setError(null);
    try {
      bc.setToken(input);
      if (!bc.running) await bc.start();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <Box>
      {/* Page header */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h1" component="h1">
          اختبار الصوت فوق السمعي
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
          بث رمز من 16 خانة سداسية عبر ggwave ثم التقاطه من الميكروفون للتحقق من البروتوكول قبل ربطه بالخادم.
        </Typography>
      </Box>

      {/* Broadcast section */}
      <Card sx={{ mb: 2.5 }}>
        <CardContent sx={{ p: '24px !important' }}>
          <Typography variant="h4" sx={{ fontWeight: 600, mb: 2 }}>
            البث
          </Typography>

          <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', mb: 2 }}>
            <TextField
              size="small"
              value={input}
              onChange={(e) => setInput(e.target.value.trim().toLowerCase())}
              placeholder={`رمز سداسي من ${TOKEN_LENGTH} خانة`}
              slotProps={{ htmlInput: { maxLength: TOKEN_LENGTH } }}
              sx={{ flex: 1, '& input': { fontFamily: "'IBM Plex Mono', monospace" } }}
            />
            <Button variant="outlined" onClick={() => setInput(randomToken())}>
              عشوائي
            </Button>
          </Stack>

          <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
            <Button
              variant="contained"
              onClick={apply}
              disabled={!isValidToken(input)}
            >
              {bc.running ? 'تحديث الرمز' : 'بدء البث'}
            </Button>
            <Button
              variant="outlined"
              color="error"
              onClick={bc.stop}
              disabled={!bc.running}
            >
              إيقاف
            </Button>
            <Chip
              label={bc.running ? `يبث ${bc.token}` : 'خامل'}
              color={bc.running ? 'success' : 'default'}
              size="small"
            />
          </Stack>

          {error && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Listener section */}
      <Card>
        <CardContent sx={{ p: '24px !important' }}>
          <Typography variant="h4" sx={{ fontWeight: 600, mb: 2 }}>
            الاستماع
          </Typography>

          <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', mb: 2 }}>
            <Button
              variant="contained"
              onClick={() => void ln.start()}
              disabled={ln.running}
            >
              بدء الاستماع
            </Button>
            <Button
              variant="outlined"
              color="error"
              onClick={ln.stop}
              disabled={!ln.running}
            >
              إيقاف
            </Button>
            <Chip
              label={ln.running ? 'يستمع' : 'خامل'}
              color={ln.running ? 'success' : 'default'}
              size="small"
            />
          </Stack>

          <Typography variant="body2" sx={{ mb: 2 }}>
            آخر رمز ملتقط:{' '}
            <Box component="strong" sx={{ fontFamily: "'IBM Plex Mono', monospace" }}>
              {ln.last?.token ?? '—'}
            </Box>
            {ln.last && ` عند ${formatTime(ln.last.at)}`}
          </Typography>

          <Paper
            variant="outlined"
            sx={{
              p: 2,
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: '0.8rem',
              whiteSpace: 'pre-wrap',
              maxHeight: 240,
              overflow: 'auto',
              bgcolor: 'action.hover',
            }}
          >
            {ln.history.length === 0
              ? '(لا توجد قراءات بعد)'
              : ln.history
                  .map((d) => `${formatTime(d.at)}  ${d.token}`)
                  .join('\n')}
          </Paper>
        </CardContent>
      </Card>
    </Box>
  );
}
