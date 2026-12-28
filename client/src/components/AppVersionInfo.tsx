import { APP_BUILD, APP_VERSION } from '@/lib/appVersion';

export function AppVersionInfo() {
  return (
    <p className="text-center text-sm tabular-nums text-soft" data-testid="app-version">
      Version <span data-testid="text-app-version-number">{APP_VERSION}</span>, build <span data-testid="text-app-build-number">{APP_BUILD}</span>
    </p>
  );
}
