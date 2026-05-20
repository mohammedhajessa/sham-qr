import { useEffect, useRef } from 'react';
import QRCode from 'qrcode';

interface Props {
  value: string | null;
  size?: number;
}

export default function QRCanvas({ value, size = 320 }: Props) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !value) return;
    QRCode.toCanvas(canvas, value, {
      width: size,
      margin: 1,
      errorCorrectionLevel: 'M',
    }).catch((e) => console.error('qr render', e));
  }, [value, size]);

  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      style={{ width: size, height: size, display: 'block' }}
    />
  );
}
