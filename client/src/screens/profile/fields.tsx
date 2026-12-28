import type { ComponentProps, ReactNode } from 'react';
import { Input } from '@/components/ui/input';

/** A labelled input. `unit` sits inside the field on the right. */
export function Field({ label, unit, hint, ...input }: { label: string; unit?: string; hint?: ReactNode } & ComponentProps<typeof Input>) {
  return (
    <label className="block text-sm font-medium text-soft">
      {label}
      <span className="relative mt-1 block">
        <Input {...input} className={unit ? 'pr-14' : ''} />
        {unit && <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[15px] font-normal" aria-hidden>{unit}</span>}
      </span>
      {hint && <span className="mt-1 block font-normal">{hint}</span>}
    </label>
  );
}

/** apiRequest throws "500: {json}"; this is the server's own message, when there is one. */
export function errorText(error: unknown, fallback: string): string {
  const raw = error instanceof Error ? error.message : String(error);
  const json = raw.indexOf('{');
  if (json >= 0) {
    try {
      return JSON.parse(raw.slice(json)).message || fallback;
    } catch {
      return fallback;
    }
  }
  return raw && !/^\d{3}:|failed to fetch|load failed/i.test(raw) ? raw : fallback;
}
