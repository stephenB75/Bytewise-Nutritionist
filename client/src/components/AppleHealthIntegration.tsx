import { Columns } from '@/app/Columns';
import { useState, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { Button } from '@/components/ui/button';
import { Activity, Dumbbell, Flame, Footprints, Loader2, Moon, Timer } from 'lucide-react';
import { healthKitService } from '@/services/healthKit';
import { useSnack } from '@/app/snack';
import { Panel } from '@/app/ui';

const READ_ITEMS = [
  { icon: Footprints, label: 'Steps' },
  { icon: Flame, label: 'Move calories' },
  { icon: Activity, label: 'Walking and running distance' },
  { icon: Timer, label: 'Exercise minutes' },
  { icon: Moon, label: 'Sleep' },
  { icon: Dumbbell, label: 'Workouts' },
];

export function AppleHealthIntegration() {
  const snack = useSnack();
  const isNativeIos = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'ios';
  const [isAvailable, setIsAvailable] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [isChecking, setIsChecking] = useState(isNativeIos);
  const [isLoading, setIsLoading] = useState(false);
  const [nativeReason, setNativeReason] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);

  useEffect(() => {
    if (!isNativeIos) return;
    let cancelled = false;

    const load = async () => {
      await healthKitService.initialize();
      if (cancelled) return;
      setIsAvailable(healthKitService.getAvailability());
      setNativeReason(healthKitService.getUnavailableReason());
      setIsConnected(healthKitService.getAuthorizationStatus());
      setIsChecking(false);
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [isNativeIos]);

  const handleConnect = async () => {
    setIsLoading(true);
    setLastError(null);

    try {
      const result = await healthKitService.requestPermissions();

      if (result.ok) {
        setIsConnected(true);
        window.dispatchEvent(new CustomEvent('apple-health-changed'));
        snack('Connected. Your activity now shows on Today.');
      } else {
        setLastError(result.reason);
      }
    } catch (error) {
      console.error('Apple Health connection error:', error);
      setLastError("Apple Health couldn't be opened. Try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDisconnect = async () => {
    try {
      await healthKitService.disconnect();
      setIsConnected(false);
      window.dispatchEvent(new CustomEvent('apple-health-changed'));
      snack('Disconnected. To remove access too, open the Health app.');
    } catch (error) {
      console.error('Apple Health disconnection error:', error);
    }
  };

  const unavailableReason = !isNativeIos
    ? 'Open the Bytewise app on your iPhone to connect Apple Health.'
    : !isChecking && !isAvailable
      ? nativeReason || "Apple Health isn't available on this device."
      : null;

  const openHealth = (
    <Button variant="outline" onClick={() => healthKitService.openHealthApp()} className="h-12 w-full text-base">Open the Health app</Button>
  );

  return (
    <Columns>
      <Panel data-testid="apple-health-section" className="space-y-4 p-4">
        <div>
          <h2 className="font-display text-lg font-semibold">{isConnected ? 'Connected' : 'Not connected'}</h2>
          <p className="text-[15px] text-soft">
            {isConnected ? 'Your activity shows on Today.' : unavailableReason ?? 'Your iPhone will ask which of these to share.'}
          </p>
        </div>
        {isConnected ? (
          <>
            <p className="text-[15px] text-soft">
              If a number stays at 0, open the Health app, tap your picture, then Apps, then Bytewise, and turn it on.
            </p>
            {openHealth}
            <Button variant="outline" onClick={handleDisconnect} className="h-12 w-full text-base">Disconnect</Button>
          </>
        ) : !unavailableReason && (
          <>
            <Button onClick={handleConnect} disabled={isChecking || isLoading} className="h-12 w-full text-base font-semibold" data-testid="button-connect-apple-health">
              {(isLoading || isChecking) && <Loader2 className="animate-spin" />} Connect Apple Health
            </Button>
            {lastError && (
              <>
                <p className="text-[15px] text-danger" role="alert">{lastError}</p>
                <p className="text-[15px] text-soft">
                  Your iPhone asks only once. If you've already answered, open the Health app, tap your picture, then Apps, then Bytewise.
                </p>
                {openHealth}
              </>
            )}
          </>
        )}
      </Panel>
      <section>
        <h2 className="font-display px-1 pb-2 text-lg font-semibold">What Bytewise reads</h2>
        <Panel>
          <ul className="divide-y divide-line">
            {READ_ITEMS.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-3 px-4 py-3 text-base"><Icon className="h-5 w-5 text-soft" aria-hidden /> {label}</li>
            ))}
          </ul>
        </Panel>
        <p className="px-1 pt-2 text-sm text-soft">It stays on your iPhone unless you share it with friends or in a day's summary.</p>
      </section>
    </Columns>
  );
}
