import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Bell, BookOpen, House, Plus, Timer, UserRound, X, type LucideIcon } from 'lucide-react';
import { AppTour, startAppTour, TOUR_STORAGE_KEY } from '@/components/AppTour';
import { ConfettiCelebration } from '@/components/ConfettiCelebration';
import { ProfileCompletionModal } from '@/components/ProfileCompletionModal';
import { SaveAccountPrompt } from '@/components/SaveAccountPrompt';
import { Button } from '@/components/ui/button';
import { useGoals, useMeals, useRunningFast, useToday, useWater } from '@/app/data';
import { FoodPhoto } from '@/app/FoodPhoto';
import { useKeepPlace } from '@/app/useKeepPlace';
import { SnackProvider, useSnack } from '@/app/snack';
import { FullSheet, Panel } from '@/app/ui';
import { useNotifications, type AppNotification, type Notify } from '@/app/useNotifications';
import type { Slot } from '@/features/food/food';
import { useAuth } from '@/hooks/useAuth';
import { FRIENDS_QUERY_KEY, useFriendUpdates } from '@/hooks/useFriendUpdates';
import { clearProfileCompletionPrompt, shouldShowProfileCompletion } from '@/lib/authActions';
import { clearGuestNutritionStorage } from '@/lib/guestStorage';
import { saveUserProfile, type LoggedMeal } from '@/lib/mealsApi';
import { queryClient } from '@/lib/queryClient';
import { AddFoodSheet } from '@/screens/AddFood';
import { EditMealSheet } from '@/screens/EditMeal';
import { FastingScreen } from '@/screens/Fasting';
import { JournalScreen } from '@/screens/Journal';
import { ProfileScreen, type ProfileSection } from '@/screens/Profile';
import { TodayScreen } from '@/screens/Today';
import {
  areOsNotificationsEnabled, OS_NOTIFICATIONS_PREF_EVENT, syncDailyReminders, watchLocalNotificationTaps,
} from '@/services/localNotifications';
import { refreshPushIfPermitted, registerForPush } from '@/services/pushNotifications';
import { getMealTypeByTime } from '@/utils/dateUtils';
import { planMealReminders } from '@/utils/mealReminders';

/** Notification taps, the tour and other components use these names, so they stay as they were. */
type Tab = 'home' | 'daily' | 'fasting' | 'profile';

const TABS: Array<{ id: Tab; label: string; icon: LucideIcon; testId: string }> = [
  { id: 'home', label: 'Today', icon: House, testId: 'nav-dashboard' },
  { id: 'daily', label: 'Journal', icon: BookOpen, testId: 'nav-journal' },
  { id: 'fasting', label: 'Fasting', icon: Timer, testId: 'nav-fasting' },
  { id: 'profile', label: 'Profile', icon: UserRound, testId: 'nav-profile' },
];

const PHOTO_ACTION: Record<Tab, string> = {
  home: 'See your day',
  daily: 'See your week',
  fasting: 'See your fast',
  profile: 'See your profile',
};

export default function AppShell() {
  return (
    <SnackProvider>
      <Shell />
    </SnackProvider>
  );
}

function Shell() {
  const { user, isLoading: authLoading, refetch: refetchUser } = useAuth();
  const snack = useSnack();
  const today = useToday();
  const goals = useGoals();
  const { meals, isLoading: mealsLoading, failed: mealsFailed, retry: retryMeals } = useMeals();
  const { notifications, notify, dismiss, clear } = useNotifications();
  const fast = useRunningFast();
  const water = useWater(today, useCallback(
    () => snack("Water is saved on this phone, but it couldn't reach your account.", { tone: 'error' }),
    [snack],
  ));

  const [tab, setTab] = useState<Tab>('home');
  const [date, setDate] = useState(today);
  const [adding, setAdding] = useState<Slot | null>(null);
  // Kept while the sheet closes, so its content doesn't jump.
  const [editing, setEditing] = useState<LoggedMeal | null>(null);
  const [section, setSection] = useState<ProfileSection | null>(null);
  const [bellOpen, setBellOpen] = useState(false);
  const [accountPrompt, setAccountPrompt] = useState(false);
  const [tourOffer, setTourOffer] = useState(() => localStorage.getItem(TOUR_STORAGE_KEY) !== 'true');

  // The menu opens a screen on its photo. Links to something on a screen go straight to it.
  const [jump, setJump] = useState<{ to: 'photo' | 'content' }>({ to: 'photo' });
  const contentRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const top = jump.to === 'photo' ? 0 : (contentRef.current?.getBoundingClientRect().top ?? 0) + window.scrollY;
    window.scrollTo(0, top);
  }, [jump]);
  useKeepPlace(contentRef);

  const openTab = useCallback((next: Tab, profileSection: ProfileSection | null = null, to: 'photo' | 'content' = 'content') => {
    setTab(next);
    setSection(profileSection);
    setAdding(null);
    setJump({ to });
  }, []);
  const openByName = useCallback((name: string, profileSection: ProfileSection | null = null) => {
    if (name === 'nutrition') {
      setTab('home');
      setAdding(getMealTypeByTime());
    } else if (TABS.some(({ id }) => id === name)) {
      openTab(name as Tab, profileSection);
    }
  }, [openTab]);

  // Someone looking at today sees the new day after midnight; an older day stays open.
  const previousToday = useRef(today);
  useEffect(() => {
    const was = previousToday.current;
    previousToday.current = today;
    setDate((current) => (current === was ? today : current));
  }, [today]);

  useEffect(() => {
    if (!authLoading && !user) clearGuestNutritionStorage();
  }, [authLoading, user]);

  useEffect(() => {
    const onNavigate = (event: Event) => {
      const { tab: name, accordionTarget } = (event as CustomEvent).detail ?? {};
      if (name) openByName(name, accordionTarget ?? null);
    };
    const hideTourOffer = () => setTourOffer(false);
    window.addEventListener('navigate-to-tab', onNavigate);
    window.addEventListener('tour-completed', hideTourOffer);
    void watchLocalNotificationTaps((name) => name && openByName(name));
    return () => {
      window.removeEventListener('navigate-to-tab', onNavigate);
      window.removeEventListener('tour-completed', hideTourOffer);
    };
  }, [openByName]);

  const celebration = useCelebrations(notify);
  useGoalNotices(notify, today, meals, goals.calories, water.glasses);
  useReminders(user?.id, meals, water.glasses);
  const friendsStatus = useFriends(user?.id, notify, () => openTab('profile', 'friends'));

  const bell = <BellButton count={notifications.length} onClick={() => setBellOpen(true)} />;
  const startAdding = (slot: Slot) => setAdding(slot);

  return (
    <div data-testid="app-container" className="min-h-[100dvh] pb-[var(--nav-height)]">
      {/* Where the page runs under the clock, this keeps scrolled content from showing through it. */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-40 h-[env(safe-area-inset-top,0px)] bg-brand" aria-hidden />
      {!(tab === 'profile' && section && user) && (
        <FoodPhoto
          key={tab}
          action={tab === 'profile' && !user ? 'Sign in or create an account' : PHOTO_ACTION[tab]}
          onAction={() => contentRef.current?.scrollIntoView({ behavior: 'smooth' })}
        />
      )}
      {/* As tall as the screen, so even a short screen can scroll clear of the photo. */}
      <div ref={contentRef} className="min-h-[var(--screen-height,100svh)]">
        {tab === 'home' && (
          <TodayScreen
            today={today}
            date={date}
            onDateChange={setDate}
            meals={meals}
            mealsLoading={mealsLoading}
            mealsFailed={mealsFailed}
            onRetryMeals={() => void retryMeals()}
            goals={goals}
            water={water}
            fast={fast}
            bell={bell}
            onAdd={startAdding}
            onEdit={setEditing}
            onOpenFasting={() => openTab('fasting')}
            onConnectHealth={() => openTab('profile', 'apple-health')}
            notice={
              !authLoading && !user ? (
                <Panel className="flex items-center justify-between gap-3 p-4" data-testid="guest-notice">
                  <p className="text-[15px]">You're looking around as a guest. Create an account to save meals.</p>
                  <Button onClick={() => openTab('profile')} data-testid="guest-create-account-link">Create account</Button>
                </Panel>
              ) : user && tourOffer ? (
                <Panel className="flex items-center gap-2 py-2 pl-4 pr-2" data-testid="welcome-tour-banner">
                  <p className="flex-1 text-[15px]">New here? Take a one-minute tour.</p>
                  <Button variant="ghost" onClick={startAppTour} data-testid="welcome-start-tour">Start tour</Button>
                  <button
                    type="button"
                    className="flex h-11 w-11 items-center justify-center"
                    aria-label="Dismiss"
                    onClick={() => {
                      localStorage.setItem(TOUR_STORAGE_KEY, 'true');
                      setTourOffer(false);
                    }}
                    data-testid="welcome-dismiss-tour"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </Panel>
              ) : null
            }
          />
        )}
        {tab === 'daily' && (
          <JournalScreen
            today={today}
            meals={meals}
            goals={goals}
            waterGlasses={water.glasses}
            signedIn={!!user}
            onEdit={setEditing}
            onOpenDay={(day) => {
              setDate(day);
              openTab('home');
            }}
            onCreateAccount={() => openTab('profile')}
          />
        )}
        {tab === 'fasting' && <FastingScreen />}
        {tab === 'profile' && (
          <ProfileScreen
            section={section}
            onSection={(next) => {
              setSection(next);
              setJump({ to: 'content' });
            }}
            friendsStatus={friendsStatus}
          />
        )}
      </div>

      <nav
        data-testid="navigation-tabs"
        aria-label="Main"
        className="safe-x fixed inset-x-0 bottom-0 z-40 border-t portrait:px-0 border-line bg-surface pb-[env(safe-area-inset-bottom,0px)] [.keyboard-open_&]:hidden"
      >
        <div className="mx-auto grid h-16 max-w-lg grid-cols-5">
          {TABS.slice(0, 2).map((item) => <NavButton key={item.id} {...item} active={tab === item.id} onClick={() => openTab(item.id, null, 'photo')} />)}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => startAdding(getMealTypeByTime())}
              className="flex h-14 w-14 -translate-y-2 items-center justify-center rounded-full bg-brand shadow-md ring-4 ring-surface active:scale-95"
              aria-label="Add food"
              data-testid="nav-calculator"
            >
              <Plus className="h-7 w-7" strokeWidth={2.5} />
            </button>
          </div>
          {TABS.slice(2).map((item) => <NavButton key={item.id} {...item} active={tab === item.id} onClick={() => openTab(item.id, null, 'photo')} />)}
        </div>
      </nav>

      <AddFoodSheet
        open={!!adding}
        onClose={() => setAdding(null)}
        slot={adding ?? 'snack'}
        // From another tab, "add" means today even if an older day was open before.
        date={tab === 'home' ? date : today}
        today={today}
        meals={meals}
        signedIn={!!user}
        onNeedAccount={() => setAccountPrompt(true)}
      />
      <EditMealSheet meal={editing} today={today} onClose={() => setEditing(null)} />
      <BellSheet open={bellOpen} onClose={() => setBellOpen(false)} notifications={notifications} onDismiss={dismiss} onClear={clear} />

      {celebration.current && (
        <ConfettiCelebration achievement={celebration.current} isOpen onClose={celebration.close} />
      )}
      <ProfileCompletion userId={user?.id} onSaved={refetchUser} />
      <SaveAccountPrompt
        isOpen={accountPrompt}
        onCreateAccount={() => {
          sessionStorage.setItem('open-signup', 'true');
          setAccountPrompt(false);
          openTab('profile');
        }}
        onDismiss={() => setAccountPrompt(false)}
      />
      <AppTour />
    </div>
  );
}

function NavButton({ label, icon: Icon, active, onClick, testId }: (typeof TABS)[number] & { active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      data-testid={testId}
      className={`flex flex-col items-center justify-center gap-1 text-xs ${active ? 'font-semibold text-ink' : 'text-soft'}`}
    >
      <Icon className="h-6 w-6" strokeWidth={active ? 2.5 : 1.9} aria-hidden />
      {label}
    </button>
  );
}

function BellButton({ count, onClick }: { count: number; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative -mr-2 flex h-11 w-11 shrink-0 items-center justify-center"
      aria-label={count ? `Notifications, ${count} new` : 'Notifications'}
      data-testid="button-notifications"
    >
      <Bell className="h-6 w-6" />
      {count > 0 && (
        <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-xs font-semibold text-white" aria-hidden>
          {count > 9 ? '9+' : count}
        </span>
      )}
    </button>
  );
}

function BellSheet({
  open, onClose, notifications, onDismiss, onClear,
}: { open: boolean; onClose: () => void; notifications: AppNotification[]; onDismiss: (id: string) => void; onClear: () => void }) {
  return (
    <FullSheet open={open} onClose={onClose} title="Notifications" testId="notifications">
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {notifications.length === 0 ? (
          <p className="text-[15px] text-soft">Nothing new. Goals, awards, fasting and friend updates show up here.</p>
        ) : (
          <>
            <Panel>
              <ul className="divide-y divide-line">
                {notifications.map((item) => (
                  <li key={item.id} className="flex items-start gap-2 py-3 pl-4 pr-1">
                    <div className="min-w-0 flex-1">
                      <p className="text-base font-medium">{item.title}</p>
                      <p className="text-[15px]">{item.message}</p>
                      <p className="mt-0.5 text-sm text-soft">
                        {item.timestamp.toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                      </p>
                    </div>
                    <button type="button" onClick={() => onDismiss(item.id)} className="flex h-11 w-11 shrink-0 items-center justify-center text-soft" aria-label={`Dismiss ${item.title}`}>
                      <X className="h-5 w-5" />
                    </button>
                  </li>
                ))}
              </ul>
            </Panel>
            <Button variant="ghost" onClick={onClear}>Clear all</Button>
          </>
        )}
      </div>
    </FullSheet>
  );
}

function ProfileCompletion({ userId, onSaved }: { userId?: string; onSaved: () => Promise<unknown> }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    // Only after a new sign-up, never on later sign-ins.
    if (userId) setOpen(shouldShowProfileCompletion());
  }, [userId]);
  const close = () => {
    clearProfileCompletionPrompt();
    setOpen(false);
  };
  return (
    <ProfileCompletionModal
      isOpen={open}
      onDismiss={close}
      onComplete={async ({ firstName, lastName, profileIcon }) => {
        await saveUserProfile({ firstName, lastName, profileIcon });
        close();
        await onSaved();
      }}
    />
  );
}

type Celebration = React.ComponentProps<typeof ConfettiCelebration>['achievement'];

function useCelebrations(notify: Notify) {
  const [current, setCurrent] = useState<Celebration | null>(null);
  useEffect(() => {
    const onAchievement = (event: Event) => {
      const { title, message, type } = (event as CustomEvent).detail ?? {};
      if (!title) return;
      setCurrent({ type: type || 'milestone', title, message: message || title, confetti: true, trophy: true } as Celebration);
      notify('achievement', title, message || title);
    };
    const onFastDone = (event: Event) => {
      const { message } = (event as CustomEvent).detail ?? {};
      if (message) notify('success', 'Fasting complete', message);
    };
    const onFastMilestone = (event: Event) => {
      const { hours, title, message } = (event as CustomEvent).detail ?? {};
      if (hours >= 12) notify('achievement', title, message);
    };
    window.addEventListener('achievement-unlocked', onAchievement);
    window.addEventListener('fasting-completed', onFastDone);
    window.addEventListener('fasting-milestone', onFastMilestone);
    return () => {
      window.removeEventListener('achievement-unlocked', onAchievement);
      window.removeEventListener('fasting-completed', onFastDone);
      window.removeEventListener('fasting-milestone', onFastMilestone);
    };
  }, [notify]);
  return { current, close: () => setCurrent(null) };
}

const WATER_GOAL_GLASSES = 8;

/** Announces a goal only when it is crossed while the app is open, not when saved data loads. */
function useGoalNotices(notify: Notify, today: string, meals: LoggedMeal[], calorieGoal: number, glasses: number) {
  const calories = useMemo(
    () => meals.reduce((sum, meal) => sum + (meal.date === today ? meal.calories : 0), 0),
    [meals, today],
  );
  const before = useRef({ day: today, calories: 0, glasses });
  useEffect(() => {
    const last = before.current;
    before.current = { day: today, calories, glasses };
    if (last.day !== today) return;
    if (last.calories > 0 && last.calories < calorieGoal && calories >= calorieGoal) {
      notify('success', 'Daily calorie goal reached', `You've eaten your ${calorieGoal.toLocaleString('en-US')} calories for today.`);
    }
    if (last.glasses > 0 && last.glasses < WATER_GOAL_GLASSES && glasses >= WATER_GOAL_GLASSES) {
      notify('success', 'Water goal reached', "You've had 64 oz of water today.");
    }
  }, [notify, today, calories, calorieGoal, glasses]);
}

/** Schedules the phone's own water and meal reminders, which show while the app is closed. */
function useReminders(userId: string | undefined, meals: LoggedMeal[], waterGlasses: number) {
  const planned = JSON.stringify(useMemo(() => planMealReminders(meals), [meals]));
  useEffect(() => {
    const sync = () => {
      void syncDailyReminders({ waterGlasses, mealReminders: JSON.parse(planned) }).then(() => {
        if (userId && areOsNotificationsEnabled()) void refreshPushIfPermitted();
      });
    };
    sync();
    window.addEventListener(OS_NOTIFICATIONS_PREF_EVENT, sync);
    return () => window.removeEventListener(OS_NOTIFICATIONS_PREF_EVENT, sync);
  }, [waterGlasses, planned, userId]);
}

function useFriends(userId: string | undefined, notify: Notify, openFriends: () => void): string | undefined {
  const { data } = useFriendUpdates(userId, notify);
  const open = useRef(openFriends);
  open.current = openFriends;
  const connected = !!data && data.friends.length + data.incoming.length + data.outgoing.length > 0;

  // iOS asks to allow push only once friends are involved. After that the token is refreshed quietly.
  useEffect(() => {
    if (!userId || !areOsNotificationsEnabled()) return;
    void registerForPush({
      prompt: connected,
      onReceived: () => queryClient.invalidateQueries({ queryKey: FRIENDS_QUERY_KEY }),
      onOpened: (type) => {
        queryClient.invalidateQueries({ queryKey: FRIENDS_QUERY_KEY });
        if (type === 'friend_request' || type === 'friend_accepted') open.current();
      },
    });
  }, [userId, connected]);

  if (!data) return undefined;
  const { incoming, outgoing, friends } = data;
  return [
    incoming.length && `${incoming.length} request${incoming.length === 1 ? '' : 's'} for you`,
    outgoing.length && `${outgoing.length} waiting to accept`,
    friends.length && `${friends.length} connected`,
  ].filter(Boolean).join(', ') || undefined;
}
