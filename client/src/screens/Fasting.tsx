import { useState } from 'react';
import { ChevronRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Columns } from '@/app/Columns';
import { FullSheet, Panel, ScreenBody, ScreenHeader } from '@/app/ui';
import {
  FASTING_OUTCOME_LABEL, FastingTimesCard, FastingTrendsCard, fastingHoursFasted, fastingOutcome, fastingTargetHours,
} from '@/features/fasting/FastingTrendsCard';
import { FASTING_PLANS, useFasting, type FastingPlan } from '@/features/fasting/useFasting';

const HOUR = 3_600_000;
const TIPS = [
  'Start after your last meal of the day, so you sleep through much of the fast.',
  'Drink plenty of water. Black coffee and plain tea are fine too.',
  'Hunger comes in waves. Keeping busy helps it pass.',
  'Break your fast gently, with whole foods.',
  "Stop early if you feel dizzy or unwell. A shorter fast still counts.",
];

const twoDigits = (value: number) => String(value).padStart(2, '0');
function clock(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 3600)}:${twoDigits(Math.floor((seconds % 3600) / 60))}:${twoDigits(seconds % 60)}`;
}
function hoursAndMinutes(hours: number) {
  const minutes = Math.round(hours * 60);
  return minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}
function dayAndTime(date: Date) {
  const time = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  if (date.toDateString() === new Date().toDateString()) return time;
  return `${date.toLocaleDateString('en-US', { weekday: 'short' })} ${time}`;
}

export function FastingScreen() {
  const { plan, choosePlan, session, remaining, starting, start, stop, history, pastSessions, syncing } = useFasting();
  const [ending, setEnding] = useState(false);
  const [tipsOpen, setTipsOpen] = useState(false);
  const [range, setRange] = useState<7 | 30>(7);
  const target = session?.targetDuration ?? plan.fastingHours * HOUR;
  const startedAt = session ? new Date(session.startTime) : null;
  const elapsed = session ? target - remaining : 0;

  return (
    <div data-page="fasting">
      <ScreenHeader title="Fasting" wide>
        <div className="pt-4 wide:grid wide:grid-cols-2 wide:items-end wide:gap-10" data-testid="fasting-tracker">
          <div>
          <p className="flex flex-wrap items-baseline gap-x-2.5">
            <span className="font-display text-[4.5rem] font-bold leading-[0.85] tracking-[-0.03em] tabular-nums" data-testid="text-fast-remaining">
              {session ? clock(remaining) : plan.fastingHours}
            </span>
            <span className="text-lg font-medium">{session ? 'left' : 'hour fast'}</span>
          </p>
          {startedAt ? (
            <>
              <div
                className="mt-4 h-3 overflow-hidden rounded-full bg-ink/15"
                role="progressbar"
                aria-label="Fast progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round((elapsed / target) * 100)}
                data-testid="fasting-progress"
              >
                <div className="h-full rounded-full bg-ink" style={{ width: `${Math.min(100, Math.max(0, (elapsed / target) * 100))}%` }} />
              </div>
              <div className="mt-2 flex justify-between text-sm">
                <span>Started {dayAndTime(startedAt)}</span>
                <span>Goal {dayAndTime(new Date(startedAt.getTime() + target))}</span>
              </div>
            </>
          ) : (
            <p className="mt-2 text-[15px]">
              Start now and you'll finish {dayAndTime(new Date(Date.now() + target))}.
            </p>
          )}
          </div>
          <div className="mt-4 wide:mt-0" data-testid="fasting-controls">
            {!session ? (
              <Button onClick={start} disabled={starting} className="h-[52px] w-full text-base font-semibold" data-testid="button-start-fasting">
                {starting && <Loader2 className="animate-spin" />} Start fasting
              </Button>
            ) : ending && remaining > 60_000 ? (
              <div className="flex items-center gap-2">
                <p className="flex-1 text-[15px] font-medium">End {hoursAndMinutes(remaining / HOUR)} early?</p>
                <Button variant="ghost" className="h-12" onClick={() => setEnding(false)}>Keep going</Button>
                <Button className="h-12" onClick={() => { setEnding(false); stop(); }} data-testid="button-confirm-stop-fasting">End fast</Button>
              </div>
            ) : (
              <Button
                onClick={() => (remaining > 60_000 ? setEnding(true) : stop())}
                className="h-[52px] w-full text-base font-semibold"
                data-testid="button-stop-fasting"
              >
                End fast
              </Button>
            )}
          </div>
        </div>
      </ScreenHeader>

      <ScreenBody wide>
        <Columns>
          <Panel data-testid="fasting-plans">
            <h2 className="font-display px-4 pt-4 text-lg font-semibold">{session ? 'Your plan' : 'Choose a plan'}</h2>
            <div role="radiogroup" aria-label="Fasting plan" className="divide-y divide-line">
              {(session ? FASTING_PLANS.filter(({ id }) => id === session.planId) : FASTING_PLANS).map((option) => (
                <PlanRow key={option.id} plan={option} selected={option.id === plan.id} disabled={!!session} onChoose={() => choosePlan(option)} />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setTipsOpen(true)}
              className="flex min-h-[52px] w-full items-center justify-between border-t border-line px-4 text-left text-[15px] font-medium"
              data-testid="button-fasting-tips"
            >
              Tips and safety <ChevronRight className="h-5 w-5 text-soft" aria-hidden />
            </button>
          </Panel>

          <Panel data-testid="fasting-history">
            <h2 className="font-display flex items-center justify-between px-4 pb-1 pt-4 text-lg font-semibold">
              Recent fasts
              {syncing && <Loader2 className="h-4 w-4 animate-spin text-soft" aria-label="Loading" />}
            </h2>
            {pastSessions.length === 0 ? (
              <p className="px-4 pb-4 text-[15px] text-soft">Fasts you finish will be listed here.</p>
            ) : (
              <ul className="divide-y divide-line">
                {pastSessions.map((past: any, index: number) => <PastFast key={past.id || index} fast={past} />)}
              </ul>
            )}
          </Panel>

          <FastingTrendsCard sessions={history} range={range} onRange={setRange} />
          <FastingTimesCard sessions={history} range={range} />
        </Columns>
      </ScreenBody>

      <FullSheet open={tipsOpen} onClose={() => setTipsOpen(false)} title="Fasting tips and safety">
        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-base">
          <Panel className="p-4">
            <p className="font-semibold">Check with a doctor first</p>
            <p className="mt-1 text-[15px]">
              This matters most if you have a medical condition such as diabetes, take medication, are pregnant or
              breastfeeding, are under 18, or have had an eating disorder.
            </p>
          </Panel>
          <ul className="list-disc space-y-3 pl-5">{TIPS.map((tip) => <li key={tip}>{tip}</li>)}</ul>
        </div>
      </FullSheet>
    </div>
  );
}

function PlanRow({ plan, selected, disabled, onChoose }: { plan: FastingPlan; selected: boolean; disabled: boolean; onChoose: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onChoose}
      className="flex min-h-[64px] w-full items-center gap-3 px-4 py-2.5 text-left"
      data-testid={`plan-card-${plan.id}`}
    >
      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${selected ? 'border-ink' : 'border-ink/30'}`} aria-hidden>
        {selected && <span className="h-3 w-3 rounded-full bg-ink" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-medium">{plan.name}</span>
        <span className="block text-sm text-soft">{plan.schedule}</span>
      </span>
      <span className="shrink-0 text-sm text-soft">{plan.level}</span>
    </button>
  );
}

function PastFast({ fast }: { fast: any }) {
  const outcome = fastingOutcome(fast);
  const target = Math.round((fastingTargetHours(fast) || 16) * 10) / 10;
  const started = new Date(fast.startTime || fast.createdAt || fast.completedAt);
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <span className="min-w-0 flex-1">
        <span className="block text-base">{fast.planName || `${Math.round(target)} hour fast`}</span>
        <span className="block text-sm text-soft">
          {Number.isNaN(started.getTime()) ? '' : started.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
        </span>
      </span>
      <span className="text-right">
        <span className={`block text-[15px] font-medium ${outcome === 'completed' ? 'text-good' : ''}`} data-testid={`fasting-outcome-${outcome}`}>
          {FASTING_OUTCOME_LABEL[outcome]}
        </span>
        <span className="block text-sm tabular-nums text-soft">
          {outcome === 'not-ended' ? `${target}h goal, end not recorded` : `${hoursAndMinutes(fastingHoursFasted(fast) ?? 0)} of ${target}h`}
        </span>
      </span>
    </li>
  );
}
