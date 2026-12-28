import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { CheckCircle2, Info, Lightbulb, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { useAiPermission } from '@/components/AiPermission';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { apiRequest } from '@/lib/queryClient';
import { getLocalDateKey } from '@/utils/dateUtils';

type Range = 'today' | 'week';
type Observation = { tone: 'suggestion' | 'positive' | 'info'; title: string; detail: string };
type InsightsResult = {
  range: Range;
  daysLogged: number;
  mealsCount: number;
  summary: string;
  observations: Observation[];
  source: 'ai' | 'rules';
  generatedAt: string;
};

type StoredAnalyzer = {
  dateKey: string;
  results: Partial<Record<Range, InsightsResult>>;
};

const STORAGE_KEY = 'bytewise_nutrition_analyzer';

const TONE_STYLES = {
  suggestion: { icon: Lightbulb, box: 'border-line bg-secondary', iconColor: 'text-ink' },
  positive: { icon: CheckCircle2, box: 'border-line bg-good/10', iconColor: 'text-good' },
  info: { icon: Info, box: 'border-line bg-water/10', iconColor: 'text-water' },
} as const;

function loadStored(dateKey: string): Partial<Record<Range, InsightsResult>> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as StoredAnalyzer;
    if (parsed?.dateKey !== dateKey || !parsed.results) return {};
    return parsed.results;
  } catch {
    return {};
  }
}

function saveStored(dateKey: string, results: Partial<Record<Range, InsightsResult>>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ dateKey, results } satisfies StoredAnalyzer));
  } catch {
    // Ignore quota / private-mode write failures; in-memory results still work.
  }
}

// apiRequest throws "500: {json}"; show the server's message rather than the raw text.
function errorText(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  try {
    return JSON.parse(raw.slice(raw.indexOf('{'))).message || raw;
  } catch {
    return raw;
  }
}

function formatGeneratedAt(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function AINutritionAnalyzer({ isSignedIn, onCreateAccount }: { isSignedIn: boolean; onCreateAccount: () => void }) {
  const [dateKey, setDateKey] = useState(() => getLocalDateKey());
  const [range, setRange] = useState<Range>('today');
  const [results, setResults] = useState<Partial<Record<Range, InsightsResult>>>(() => loadStored(getLocalDateKey()));
  const [stale, setStale] = useState(false);

  // Keep today's analysis across tab switches; roll over when the calendar day changes.
  useEffect(() => {
    const syncDay = () => {
      const today = getLocalDateKey();
      if (today === dateKey) return;
      setDateKey(today);
      setResults(loadStored(today));
      setStale(false);
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') syncDay();
    };
    window.addEventListener('focus', syncDay);
    document.addEventListener('visibilitychange', onVisible);
    const timer = window.setInterval(syncDay, 60_000);
    return () => {
      window.removeEventListener('focus', syncDay);
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(timer);
    };
  }, [dateKey]);

  // Meals can change the underlying data, but do not overwrite today's saved analysis
  // until the user chooses to update.
  useEffect(() => {
    const markStale = () => {
      if (results.today || results.week) setStale(true);
    };
    const events = ['refresh-meals', 'calories-logged', 'meals-updated'];
    events.forEach(name => window.addEventListener(name, markStale));
    return () => events.forEach(name => window.removeEventListener(name, markStale));
  }, [results.today, results.week]);

  const analyze = useMutation({
    mutationFn: async (selected: Range): Promise<InsightsResult> =>
      (await apiRequest('POST', '/api/ai/nutrition-insights', { today: getLocalDateKey(), range: selected })).json(),
    onSuccess: (data, selected) => {
      const today = getLocalDateKey();
      setDateKey(today);
      setResults(prev => {
        const next = { ...prev, [selected]: data };
        saveStored(today, next);
        return next;
      });
      setStale(false);
    },
  });

  const { withPermission, permissionSheet } = useAiPermission();
  const result = results[range];
  const generatedLabel = result?.generatedAt ? formatGeneratedAt(result.generatedAt) : '';

  return (
    <Card className="rounded-2xl border-line bg-surface p-4 shadow-none" data-testid="ai-nutrition-analyzer">
      <div className="flex items-center justify-between gap-2 mb-1">
        <h3 className="font-display text-lg font-semibold text-ink flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-ink" />
          Ask AI about your meals
        </h3>
        <div className="flex shrink-0 rounded-md bg-secondary p-0.5" role="group" aria-label="Meals to analyze">
          {(['today', 'week'] as const).map(option => (
            <button
              key={option}
              type="button"
              onClick={() => setRange(option)}
              className={`shrink-0 whitespace-nowrap rounded-md px-3 py-1 text-xs font-semibold ${range === option ? 'bg-ink on-color' : 'bg-secondary text-soft'}`}
              aria-pressed={range === option}
              data-testid={`button-analyzer-${option}`}
            >
              {option === 'today' ? 'Today' : '7 days'}
            </button>
          ))}
        </div>
      </div>
      <p className="text-sm text-soft mb-3">
        Get a few observations on what you've logged. Your meals and totals go to Google Gemini.
      </p>

      {!isSignedIn ? (
        <div className="rounded-lg bg-page p-3 text-sm text-soft">
          Create a free account so your meals are saved, then the analyzer can look at them.
          <Button size="sm" className="on-color mt-2 w-full bg-ink hover:bg-ink/90" onClick={onCreateAccount}>
            Create account
          </Button>
        </div>
      ) : (
        <>
          {!result && (
            <Button
              onClick={() => withPermission(() => analyze.mutate(range))}
              disabled={analyze.isPending}
              className="on-color w-full bg-ink hover:bg-ink/90 disabled:opacity-75"
              data-testid="button-analyze-meals"
            >
              {analyze.isPending ? (
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Analyzing…</>
              ) : (
                <><Sparkles className="h-4 w-4 mr-2" /> Analyze {range === 'today' ? "today's" : "this week's"} meals</>
              )}
            </Button>
          )}

          {analyze.isError && (
            <p className="mt-3 text-sm text-danger" role="alert">{errorText(analyze.error)}</p>
          )}

          {result && (
            <div className="mt-1 space-y-2" data-testid="analyzer-results">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-soft">
                  Saved for today{generatedLabel ? ` · ${generatedLabel}` : ''}
                </p>
                <Button
                  size="sm"
                  variant={stale ? 'default' : 'outline'}
                  onClick={() => withPermission(() => analyze.mutate(range))}
                  disabled={analyze.isPending}
                  className={stale ? 'on-color h-8 bg-ink hover:bg-ink/90 text-xs' : 'h-8 text-xs border-line bg-page'}
                  data-testid="button-analyze-meals"
                >
                  {analyze.isPending ? (
                    <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Updating…</>
                  ) : (
                    <><RefreshCw className="h-3.5 w-3.5 mr-1.5" /> {stale ? 'Update from meals' : 'Update analysis'}</>
                  )}
                </Button>
              </div>

              {stale && (
                <div className="text-xs font-medium text-ink bg-secondary rounded-md px-2 py-1.5" data-testid="analyzer-stale-banner">
                  You've logged food since this was saved. Tap "Update from meals" for a new one.
                </div>
              )}

              <p className="text-sm font-semibold text-ink" data-testid="text-analyzer-summary">{result.summary}</p>
              {result.observations.map((obs, index) => {
                const style = TONE_STYLES[obs.tone] || TONE_STYLES.info;
                const Icon = style.icon;
                return (
                  <div key={index} className={`flex gap-2.5 rounded-lg border p-3 ${style.box}`} data-testid={`analyzer-observation-${index}`}>
                    <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${style.iconColor}`} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">{obs.title}</p>
                      <p className="text-sm text-soft">{obs.detail}</p>
                    </div>
                  </div>
                );
              })}
              <p className="text-xs text-soft">
                {result.source === 'ai' ? 'Written by AI' : 'Quick check'} from {result.mealsCount} meal{result.mealsCount === 1 ? '' : 's'}
                {result.range === 'week' ? ` over ${result.daysLogged} day${result.daysLogged === 1 ? '' : 's'}` : ''}.
                General guidance only, not medical advice.
              </p>
            </div>
          )}
        </>
      )}
      {permissionSheet}
    </Card>
  );
}
