import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import type { IScannerControls } from '@zxing/browser';
import { Loader2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

function barcodeAcceptedHaptic() {
  if (!Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable('Haptics')) return;
  void Haptics.notification({ type: NotificationType.Success }).catch(() => {
    void Haptics.impact({ style: ImpactStyle.Medium });
  });
}

export function BarcodeCamera({ onDetected, onClose }: { onDetected: (code: string) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [starting, setStarting] = useState(true);
  const [manualCode, setManualCode] = useState('');

  useEffect(() => {
    let controls: IScannerControls | null = null;
    let cancelled = false;
    let detected = false;

    (async () => {
      try {
        if (Capacitor.isNativePlatform()) {
          const { Camera } = await import('@capacitor/camera');
          const current = await Camera.checkPermissions();
          const camera = current.camera === 'granted'
            ? current.camera
            : (await Camera.requestPermissions({ permissions: ['camera'] })).camera;
          if (camera !== 'granted') {
            const err = new Error('camera-denied');
            (err as { name: string }).name = 'NotAllowedError';
            throw err;
          }
        }
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
        const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([
          import('@zxing/browser'),
          import('@zxing/library'),
        ]);
        const hints = new Map();
        hints.set(DecodeHintType.TRY_HARDER, true);
        hints.set(DecodeHintType.POSSIBLE_FORMATS, [
          BarcodeFormat.UPC_A,
          BarcodeFormat.UPC_E,
          BarcodeFormat.EAN_13,
          BarcodeFormat.EAN_8,
        ]);
        const reader = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 80 });
        if (cancelled || !videoRef.current) return;
        const onScan = (result: { getText: () => string } | undefined, _error: unknown, scanControls: IScannerControls) => {
          if (!result || detected) return;
          detected = true;
          scanControls.stop();
          barcodeAcceptedHaptic();
          onDetected(result.getText());
        };
        try {
          controls = await reader.decodeFromConstraints(
            { video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } },
            videoRef.current,
            onScan,
          );
        } catch {
          if (cancelled || !videoRef.current) return;
          controls = await reader.decodeFromConstraints({ video: true }, videoRef.current, onScan);
        }
        if (cancelled) controls.stop();
      } catch (error) {
        if (cancelled) return;
        const name = (error as { name?: string })?.name;
        setCameraError(
          name === 'NotAllowedError'
            ? 'Camera access is turned off. Allow camera access for ByteWise in Settings, or type the barcode below.'
            : 'The camera is not available on this device. Type the numbers under the barcode below.',
        );
      } finally {
        if (!cancelled) setStarting(false);
      }
    })();

    return () => {
      cancelled = true;
      controls?.stop();
    };
  }, [onDetected]);

  const submitManual = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = manualCode.replace(/\D/g, '');
    if (digits.length >= 8) onDetected(digits);
  };

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-black" role="dialog" aria-modal="true" aria-label="Scan a barcode" data-testid="barcode-scanner">
      <div className="flex items-center justify-between px-4 pb-3 pt-[max(env(safe-area-inset-top),16px)]">
        <p className="text-white text-base font-semibold">Scan a barcode</p>
        <button
          type="button"
          onClick={onClose}
          className="flex text-white h-10 w-10 items-center justify-center rounded-full bg-white/15"
          aria-label="Close scanner"
          data-testid="button-close-scanner"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="relative flex-1 overflow-hidden">
        <video ref={videoRef} className="h-full w-full object-cover" playsInline muted autoPlay />
        {!cameraError && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-40 w-[78%] max-w-sm rounded-2xl ring-4 ring-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
          </div>
        )}
        {starting && !cameraError && (
          <div className="absolute inset-0 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-white" />
          </div>
        )}
        {cameraError && (
          <div className="absolute inset-0 flex items-center justify-center p-6">
            <p className="text-white text-center text-sm leading-relaxed">{cameraError}</p>
          </div>
        )}
      </div>

      <form onSubmit={submitManual} className="space-y-2 bg-black px-4 pt-3 pb-[max(env(safe-area-inset-bottom),16px)]">
        {!cameraError && <p className="text-white text-center text-xs opacity-80">Line up the barcode inside the box. It scans automatically.</p>}
        <div className="flex gap-2">
          <Input
            inputMode="numeric"
            placeholder="Or type the barcode numbers"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            className="text-left"
            data-testid="input-manual-barcode"
          />
          <Button type="submit" disabled={manualCode.replace(/\D/g, '').length < 8} className="bg-brand text-ink hover:bg-brand/90">
            Look up
          </Button>
        </div>
      </form>
    </div>
  );
}
