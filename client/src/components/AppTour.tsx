import { useCallback, useEffect, useRef, useState } from 'react';
import Joyride, { ACTIONS, EVENTS, STATUS, type CallBackProps, type Step } from 'react-joyride';

type AppTourStep = Step & { tab?: string };

const TOUR_COMPLETED_KEY = 'bytewise-tour-completed';

const TOUR_STEPS: AppTourStep[] = [
  {
    tab: 'home',
    target: '[data-testid="daily-progress"]',
    title: 'Your day',
    content: 'What you have left today, and how your protein, carbs and fat are doing. Use the arrows to look at other days.',
    disableBeacon: true,
    placement: 'bottom',
  },
  {
    tab: 'home',
    target: '[data-testid="meal-history"]',
    title: 'Your meals',
    content: 'Tap + next to a meal to add food to it. Tap a food to change or delete it.',
    disableBeacon: true,
    placement: 'top',
  },
  {
    tab: 'home',
    target: '[data-testid="nav-calculator"]',
    title: 'Add food',
    content: 'Search, scan a barcode, take a photo, or pick from a restaurant menu. Foods you eat often are one tap away.',
    disableBeacon: true,
    disableScrolling: true,
    placement: 'top',
  },
  {
    tab: 'home',
    target: '[data-testid="water-consumption-card"]',
    title: 'Water',
    content: 'Tap the size you drank.',
    disableBeacon: true,
    placement: 'top',
  },
  {
    tab: 'daily',
    target: '[data-testid="weekly-progress"]',
    title: 'Journal',
    content: 'See your week at a glance, open any day, and search everything you have logged.',
    disableBeacon: true,
    placement: 'bottom',
  },
  {
    tab: 'fasting',
    target: '[data-testid="fasting-tracker"]',
    title: 'Fasting',
    content: 'Pick a plan and start the timer. It also shows on Today.',
    disableBeacon: true,
    placement: 'bottom',
  },
  {
    tab: 'profile',
    target: '[data-testid="nav-profile"]',
    title: 'Profile',
    content: 'Set your goals, connect Apple Health, and add friends and family.',
    disableBeacon: true,
    disableScrolling: true,
    placement: 'top',
  },
];

function goToTab(tab?: string) {
  if (!tab) return;
  window.dispatchEvent(new CustomEvent('navigate-to-tab', { detail: { tab } }));
}

export function AppTour() {
  const [run, setRun] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const retriesRef = useRef(0);

  useEffect(() => {
    const start = () => {
      retriesRef.current = 0;
      setStepIndex(0);
      goToTab(TOUR_STEPS[0].tab || 'home');
      window.setTimeout(() => setRun(true), 400);
    };
    window.addEventListener('start-app-tour', start);
    return () => window.removeEventListener('start-app-tour', start);
  }, []);

  const handleCallback = useCallback((data: CallBackProps) => {
    const { action, index, status, type } = data;

    if (status === STATUS.FINISHED || status === STATUS.SKIPPED) {
      setRun(false);
      setStepIndex(0);
      retriesRef.current = 0;
      localStorage.setItem(TOUR_COMPLETED_KEY, 'true');
      window.dispatchEvent(new CustomEvent('tour-completed'));
      return;
    }

    if (type === EVENTS.TARGET_NOT_FOUND && retriesRef.current < 3) {
      retriesRef.current += 1;
      goToTab(TOUR_STEPS[index]?.tab);
      window.setTimeout(() => setStepIndex(index), 550);
      return;
    }

    if (type === EVENTS.STEP_AFTER || type === EVENTS.TARGET_NOT_FOUND) {
      const next = index + (action === ACTIONS.PREV ? -1 : 1);
      if (next < 0 || next >= TOUR_STEPS.length) return;
      retriesRef.current = 0;
      goToTab(TOUR_STEPS[next].tab);
      window.setTimeout(() => setStepIndex(next), 450);
    }
  }, []);

  return (
    <Joyride
      steps={TOUR_STEPS}
      run={run}
      stepIndex={stepIndex}
      continuous
      showSkipButton
      showProgress={false}
      scrollToFirstStep
      disableOverlayClose
      spotlightClicks
      spotlightPadding={8}
      callback={handleCallback}
      locale={{
        back: 'Back',
        close: 'Close',
        last: 'Done',
        next: 'Next',
        skip: 'Skip',
      }}
      styles={{
        options: {
          primaryColor: '#181a1d',
          zIndex: 10000,
          arrowColor: '#ffffff',
          backgroundColor: '#ffffff',
          textColor: '#181a1d',
        },
        tooltip: {
          borderRadius: 16,
          padding: 16,
          maxWidth: 360,
        },
        tooltipTitle: {
          fontSize: 16,
          fontWeight: 700,
          color: '#181a1d',
        },
        tooltipContent: {
          fontSize: 14,
          padding: '8px 0 4px',
        },
        buttonNext: {
          backgroundColor: '#181a1d',
          borderRadius: 999,
          fontSize: 13,
          padding: '8px 16px',
        },
        buttonBack: {
          color: '#181a1d',
          fontSize: 13,
        },
        buttonSkip: {
          color: '#5b6169',
          fontSize: 13,
        },
        beacon: {
          display: 'none',
        },
      }}
    />
  );
}

export function startAppTour() {
  localStorage.removeItem(TOUR_COMPLETED_KEY);
  window.dispatchEvent(new CustomEvent('start-app-tour'));
}

export const TOUR_STORAGE_KEY = TOUR_COMPLETED_KEY;
