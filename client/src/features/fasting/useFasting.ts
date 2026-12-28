/**
 * The running fast, its timer, and past fasts. A fast is kept on this device first and saved to the
 * account when there is one, so the timer works offline.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest, authFetch } from '@/lib/queryClient';
import {
  ACTIVE_FAST_QUERY_KEY,
  completeFastRequest,
  fetchActiveFast,
  isFastEndedHere,
  markFastEndedHere,
} from '@/lib/fastingApi';
import { useToast } from '@/hooks/use-toast';
import { useSnack } from '@/app/snack';
import { useAuth } from '@/hooks/useAuth';
import {
  cancelFastingCompleteNotification,
  cancelFastingMilestoneNotifications,
  scheduleFastingCompleteNotification,
  scheduleFastingMilestoneNotifications,
} from '@/services/localNotifications';
import { fastingOutcome } from './FastingTrendsCard';

export type FastingPlan = {
  id: string;
  name: string;
  fastingHours: number;
  eatingHours: number;
  level: string;
  schedule: string;
};

interface FastingSession {
  id?: string;
  planId: string;
  startTime: Date;
  endTime?: Date;
  targetDuration: number;
  status: 'active' | 'completed' | 'paused';
}

export const FASTING_PLANS: FastingPlan[] = [
  { id: '14-10', name: '14:10 Method', fastingHours: 14, eatingHours: 10, level: 'Gentle start', schedule: 'Fast 7 PM to 9 AM, eat 9 AM to 7 PM' },
  { id: '16-8', name: '16:8 Method', fastingHours: 16, eatingHours: 8, level: 'Most popular', schedule: 'Fast 8 PM to 12 PM, eat 12 PM to 8 PM' },
  { id: '18-6', name: '18:6 Method', fastingHours: 18, eatingHours: 6, level: 'Some experience', schedule: 'Fast 6 PM to 12 PM, eat 12 PM to 6 PM' },
  { id: '20-4', name: '20:4 Warrior', fastingHours: 20, eatingHours: 4, level: 'Advanced', schedule: 'Fast 8 PM to 4 PM, eat 4 PM to 8 PM' },
  { id: '24-0', name: '24 Hour Fast', fastingHours: 24, eatingHours: 0, level: 'Advanced', schedule: 'Dinner to dinner, or lunch to lunch' },
];
const DEFAULT_PLAN = FASTING_PLANS.find(({ id }) => id === '16-8')!;
const PLAN_KEY = 'bytewise_fasting_plan';

// Constants for localStorage keys
const FASTING_SESSION_KEY = 'bytewise_fasting_session';
const FASTING_ACTIVE_KEY = 'bytewise_fasting_active';
const FASTING_HISTORY_KEY = 'bytewise_fasting_history';
const FASTING_MILESTONES_KEY = 'bytewise_fasting_milestones';

// Fasting milestone hours (in hours)
const MILESTONE_HOURS = [8, 12, 16, 18, 20];

function readLocalFastingHistory(): any[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(FASTING_HISTORY_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function normalizeFastingSession(session: any) {
  if (!session || typeof session !== 'object') return session;

  const targetDuration = Number(session.targetDuration ?? session.target_duration ?? 0);
  const actualDuration = Number(session.actualDuration ?? session.actual_duration ?? 0);

  return {
    ...session,
    id: session.id,
    planId: session.planId ?? session.plan_id,
    planName: session.planName ?? session.plan_name,
    startTime: session.startTime ?? session.start_time,
    endTime: session.endTime ?? session.end_time,
    completedAt: session.completedAt ?? session.completed_at ?? session.endTime ?? session.end_time,
    createdAt: session.createdAt ?? session.created_at,
    status: session.status,
    targetDuration,
    actualDuration,
    targetHours: session.targetHours ?? (targetDuration ? targetDuration / (1000 * 60 * 60) : undefined),
    actualHoursFasted: session.actualHoursFasted ?? (actualDuration ? actualDuration / (1000 * 60 * 60) : undefined),
    wasCompleted: session.wasCompleted ?? session.status === 'completed',
  };
}

function isPastFastingSession(session: any): boolean {
  return fastingOutcome(session) !== 'active';
}

/** Saves an ended fast to this device's history (newest first) so it shows before the server syncs. */
function recordLocalFast(session: FastingSession & { planName?: string }, endedAt: Date) {
  const startMs = new Date(session.startTime).getTime();
  if (!Number.isFinite(startMs)) return;
  const actualDuration = Math.max(0, endedAt.getTime() - startMs);
  if (actualDuration < 5000) return;
  const reachedGoal = actualDuration + 60_000 >= session.targetDuration;
  const summary = {
    ...session,
    id: session.id || `local_${startMs}`,
    startTime: new Date(startMs).toISOString(),
    status: reachedGoal ? 'completed' : 'stopped',
    endTime: endedAt.toISOString(),
    completedAt: endedAt.toISOString(),
    actualDuration,
    actualHoursFasted: actualDuration / (1000 * 60 * 60),
    targetHours: session.targetDuration / (1000 * 60 * 60),
    wasCompleted: reachedGoal,
    remainingHours: Math.max(0, (session.targetDuration - actualDuration) / (1000 * 60 * 60)),
  };
  try {
    const history = readLocalFastingHistory();
    // The goal timer and End Fast can both fire for one fast; the first recorded end is the real one.
    if (history.some((s: any) => s.status !== 'active' && new Date(s.startTime).getTime() === startMs)) return;
    const existing = history.filter(
      (s: any) => s.id !== summary.id && new Date(s.startTime).getTime() !== startMs,
    );
    localStorage.setItem(FASTING_HISTORY_KEY, JSON.stringify([summary, ...existing].slice(0, 60)));
  } catch {
    // localStorage may be unavailable.
  }
}

export function useFasting() {
  const [selectedPlan, setSelectedPlan] = useState<FastingPlan>(
    () => FASTING_PLANS.find(({ id }) => id === localStorage.getItem(PLAN_KEY)) ?? DEFAULT_PLAN,
  );
  const [currentSession, setCurrentSession] = useState<FastingSession | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [isActive, setIsActive] = useState(false);
  const [completedMilestones, setCompletedMilestones] = useState<number[]>([]);
  
  const { toast } = useToast();
  const snack = useSnack();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [localHistory, setLocalHistory] = useState<any[]>(() => readLocalFastingHistory());

  const refreshLocalHistory = useCallback(() => {
    setLocalHistory(readLocalFastingHistory());
  }, []);

  // Pull-to-refresh / app-wide sync
  useEffect(() => {
    const onAppRefresh = () => {
      refreshLocalHistory();
      void queryClient.invalidateQueries({ queryKey: ['/api/fasting/history'] });
      void queryClient.invalidateQueries({ queryKey: ACTIVE_FAST_QUERY_KEY });
    };
    window.addEventListener('app-data-refresh', onAppRefresh);
    return () => window.removeEventListener('app-data-refresh', onAppRefresh);
  }, [queryClient, refreshLocalHistory]);

  const { data: serverHistory, isFetching: isSyncingHistory } = useQuery({
    queryKey: ['/api/fasting/history'],
    enabled: !!user,
    retry: false,
    staleTime: 30000,
    queryFn: async () => {
      try {
        const response = await apiRequest('GET', '/api/fasting/history');
        return await response.json();
      } catch {
        return [];
      }
    },
  });
  
  const fastingHistory = useMemo(() => {
    const serverData = (Array.isArray(serverHistory) ? serverHistory : []).map(normalizeFastingSession);
    const localData = localHistory.map(normalizeFastingSession);

    const combined = [...localData, ...serverData];
    const seen = new Set<string>();

    const unique = combined.filter((session: any) => {
      const key = session.id
        ? String(session.id)
        : `${session.planId}_${session.startTime}_${session.status}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    return unique.sort((a: any, b: any) => {
      const dateA = new Date(a.completedAt || a.endTime || a.createdAt || a.startTime || 0).getTime();
      const dateB = new Date(b.completedAt || b.endTime || b.createdAt || b.startTime || 0).getTime();
      return dateB - dateA;
    });
  }, [serverHistory, localHistory]);

  const pastSessions = useMemo(
    () => fastingHistory.filter(isPastFastingSession).slice(0, 4),
    [fastingHistory],
  );

  const { data: activeFastingSession, isSuccess: activeFastingLoaded, dataUpdatedAt: activeFastingUpdatedAt } = useQuery({
    queryKey: ACTIVE_FAST_QUERY_KEY,
    enabled: !!user,
    retry: false,
    staleTime: 10000,
    queryFn: fetchActiveFast,
  });

  // Fasts ended on this device. The active-fast query can still return one of these until the
  // server finishes saving the end, and it must not be restored as a running fast.
  const endedFastIdsRef = useRef<Set<string>>(new Set());
  // End tapped before the server returned the new fast's id: finish it as soon as the id arrives.
  const pendingEndRef = useRef<Date | null>(null);

  const completeFastingMutation = useMutation({
    mutationFn: ({ sessionId, endTime }: { sessionId: string; endTime: Date }) =>
      completeFastRequest(sessionId, endTime),
    onSuccess: () => {
      authFetch('/api/achievements/check', { method: 'POST' })
        .then(res => res.json())
        .then(data => {
          if (data.newAchievements && data.newAchievements.length > 0) {
            window.dispatchEvent(new CustomEvent('achievement-unlocked', {
              detail: data.newAchievements[0]
            }));
          }
        })
        .catch(() => {
          // Achievement check is non-critical.
        });
    },
    onError: () => {
      toast({
        title: "Saved on this device",
        description: "We couldn't reach your account to save the end of this fast. It's in your history here.",
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/fasting/history'] });
      queryClient.invalidateQueries({ queryKey: ACTIVE_FAST_QUERY_KEY });
      window.dispatchEvent(new CustomEvent('fasting-status-changed'));
    },
  });

  const endFastOnServer = useCallback((sessionId: string, endTime: Date) => {
    if (endedFastIdsRef.current.has(sessionId)) return;
    endedFastIdsRef.current.add(sessionId);
    markFastEndedHere(sessionId, endTime);
    // An active-fast request already in flight would answer with the fast still running.
    void queryClient.cancelQueries({ queryKey: ACTIVE_FAST_QUERY_KEY });
    queryClient.setQueryData(ACTIVE_FAST_QUERY_KEY, (previous: any) =>
      previous && previous.id === sessionId ? null : previous,
    );
    completeFastingMutation.mutate({ sessionId, endTime });
  }, [completeFastingMutation, queryClient]);

  // Start fasting session mutation
  const startFastingMutation = useMutation({
    mutationFn: (session: Omit<FastingSession, 'id'> & { planName?: string }) =>
      apiRequest('POST', '/api/fasting/start', session).then(res => res.json()),
    onSuccess: (data, variables) => {
      const pendingEnd = pendingEndRef.current;
      if (pendingEnd) {
        pendingEndRef.current = null;
        if (data?.id) endFastOnServer(String(data.id), pendingEnd);
        return;
      }
      // Attach the server id to the fast started by this request. Reading state here (not the
      // render-time `currentSession`) keeps its start time and goal.
      setCurrentSession(previous => {
        const startedAt = new Date(variables.startTime).getTime();
        if (!previous || new Date(previous.startTime).getTime() !== startedAt) return previous;
        const updated = { ...previous, id: data?.id };
        localStorage.setItem(FASTING_SESSION_KEY, JSON.stringify(updated));
        return updated;
      });

      snack('Fast started.');
      queryClient.invalidateQueries({ queryKey: ['/api/fasting/history'] });
      queryClient.invalidateQueries({ queryKey: ACTIVE_FAST_QUERY_KEY });
    },
    onError: (error) => {
      pendingEndRef.current = null;
      // Keep the timer running even if API fails - it's stored locally
      toast(navigator.onLine
        ? {
            title: "Timer started on this device",
            description: `Couldn't save to your account (${error instanceof Error ? error.message : 'server error'}). Your timer is still running.`,
          }
        : {
            title: "Offline Mode",
            description: "Timer started locally. We'll sync when you're back online.",
          });
    }
  });

  // Load fasting session from localStorage on mount and sync with server
  useEffect(() => {
    const loadStoredSession = () => {
      try {
        const storedSession = localStorage.getItem(FASTING_SESSION_KEY);
        if (storedSession) {
          const session = JSON.parse(storedSession) as FastingSession;
          if (isFastEndedHere(session.id)) {
            localStorage.removeItem(FASTING_SESSION_KEY);
            localStorage.removeItem(FASTING_ACTIVE_KEY);
            return;
          }
          const startTime = new Date(session.startTime).getTime();
          const now = Date.now();
          const elapsed = now - startTime;
          const remaining = session.targetDuration - elapsed;
          
          if (remaining > 0) {
            // Session is still valid
            setCurrentSession(session);
            setTimeRemaining(remaining);
            // Earlier versions had a Pause that hid the timer while the fast kept counting.
            setIsActive(true);
            localStorage.setItem(FASTING_ACTIVE_KEY, 'true');
            
            // Restore milestone tracking
            const storedMilestones = localStorage.getItem(FASTING_MILESTONES_KEY);
            if (storedMilestones) {
              try {
                const milestones = JSON.parse(storedMilestones);
                setCompletedMilestones(milestones);
              } catch (e) {
                setCompletedMilestones([]);
              }
            }
            
            // Find and set the corresponding plan
            const plan = FASTING_PLANS.find(p => p.id === session.planId);
            if (plan) {
              setSelectedPlan(plan);
            }
          } else {
            // The goal passed while the app was closed: the timer ends the fast at its goal.
            localStorage.removeItem(FASTING_SESSION_KEY);
            localStorage.removeItem(FASTING_ACTIVE_KEY);
            localStorage.removeItem(FASTING_MILESTONES_KEY);

            if (Number.isFinite(startTime)) {
              const goalReachedAt = new Date(startTime + session.targetDuration);
              const planName = FASTING_PLANS.find((p) => p.id === session.planId)?.name;
              recordLocalFast({ ...session, planName }, goalReachedAt);
              refreshLocalHistory();
              if (session.id) endFastOnServer(session.id, goalReachedAt);
              toast({
                title: 'Fast completed while you were away',
                description: `Your ${planName ? `${planName} ` : ''}fast ended on schedule at ${goalReachedAt.toLocaleString([], {
                  weekday: 'short',
                  hour: 'numeric',
                  minute: '2-digit',
                })} and was saved to your history.`,
                duration: 6000,
              });
            }
          }
        }
      } catch (error) {
        // Clear corrupt data
        localStorage.removeItem(FASTING_SESSION_KEY);
        localStorage.removeItem(FASTING_ACTIVE_KEY);
      }
    };
    
    loadStoredSession();
  }, []);

  // A fast this device saved to the account is gone from the server: it was ended on another device.
  useEffect(() => {
    if (!activeFastingLoaded || !currentSession?.id || startFastingMutation.isPending) return;
    if (Date.now() - new Date(currentSession.startTime).getTime() < 60_000) return;
    const serverFast = activeFastingSession && activeFastingSession.id === currentSession.id
      ? activeFastingSession
      : null;
    if (serverFast) return;
    // Another device started a different fast that is still running: follow that one.
    // A refresh that finds no server fast must leave this device's session in place.
    if (activeFastingSession && activeFastingSession.id !== currentSession.id) {
      const serverRemaining =
        activeFastingSession.targetDuration - (Date.now() - new Date(activeFastingSession.startTime).getTime());
      if (serverRemaining > 0) {
        setCurrentSession(null);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFastingUpdatedAt, activeFastingLoaded]);

  // Sync with server active session if localStorage is empty
  useEffect(() => {
    if (activeFastingSession && !currentSession && !endedFastIdsRef.current.has(activeFastingSession.id)) {
      const startTime = new Date(activeFastingSession.startTime).getTime();
      const now = Date.now();
      const elapsed = now - startTime;
      const remaining = activeFastingSession.targetDuration - elapsed;
      
      if (remaining > 0) {
        // Restore session from server
        const session: FastingSession = {
          id: activeFastingSession.id,
          planId: activeFastingSession.planId,
          startTime: new Date(activeFastingSession.startTime),
          targetDuration: activeFastingSession.targetDuration,
          status: activeFastingSession.status
        };
        
        // Store in localStorage for persistence
        localStorage.setItem(FASTING_SESSION_KEY, JSON.stringify(session));
        localStorage.setItem(FASTING_ACTIVE_KEY, 'true');
        
        // Update state
        setCurrentSession(session);
        setTimeRemaining(remaining);
        setIsActive(true);
        
        // Find and set the corresponding plan
        const plan = FASTING_PLANS.find(p => p.id === session.planId);
        if (plan) {
          setSelectedPlan(plan);
        }
      }
    }
  }, [activeFastingSession, currentSession]);

  // Keep OS fasting alerts in step with the running fast (start, pause/resume,
  // stop, completion, and sessions restored on reopen). Works on iOS and Android.
  const fastEndsAt = isActive && currentSession
    ? new Date(currentSession.startTime).getTime() + currentSession.targetDuration
    : null;
  const fastStartsAt = isActive && currentSession ? new Date(currentSession.startTime).getTime() : null;
  useEffect(() => {
    if (fastEndsAt && fastStartsAt && currentSession) {
      void scheduleFastingCompleteNotification(new Date(fastEndsAt), selectedPlan.name);
      void scheduleFastingMilestoneNotifications(new Date(fastStartsAt), currentSession.targetDuration);
    } else {
      void cancelFastingCompleteNotification();
      void cancelFastingMilestoneNotifications();
    }
  }, [fastEndsAt, fastStartsAt, currentSession, selectedPlan.name]);

  // Check for milestone achievements
  const checkMilestones = (elapsed: number, milestones: number[]) => {
    const reached = MILESTONE_HOURS.filter((hours) => elapsed >= hours * 3_600_000);
    const latest = reached[reached.length - 1];
    if (latest === undefined || milestones.includes(latest)) return;
    setCompletedMilestones(reached);
    localStorage.setItem(FASTING_MILESTONES_KEY, JSON.stringify(reached));
    celebrateMilestone(latest);
  };

  const celebrateMilestone = (hours: number) => {
    const title = `${hours} hours fasted`;
    const goalHours = currentSession ? currentSession.targetDuration / 3_600_000 : hours;
    const description = goalHours > hours
      ? `${goalHours - hours} to go. Keep drinking water, and stop if you feel unwell.`
      : 'You reached your goal.';

    // Show celebratory toast
    toast({
      title,
      description,
      duration: 6000,
    });

    // Trigger celebration event for other components
    window.dispatchEvent(new CustomEvent('fasting-milestone', {
      detail: {
        hours,
        title,
        description,
        message: description
      }
    }));

    // Check for achievements
    authFetch('/api/achievements/check', { method: 'POST' })
      .then(res => res.json())
      .then(data => {
        if (data.newAchievements && data.newAchievements.length > 0) {
          window.dispatchEvent(new CustomEvent('achievement-unlocked', {
            detail: data.newAchievements[0]
          }));
        }
      })
      .catch(() => {
        // Achievement check failed - non-critical
      });
  };

  // Timer effect with localStorage persistence and milestone tracking
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isActive && currentSession) {
      interval = setInterval(() => {
        // Calculate time remaining based on actual elapsed time
        const startTime = new Date(currentSession.startTime).getTime();
        const now = Date.now();
        const elapsed = now - startTime;
        const remaining = currentSession.targetDuration - elapsed;
        
        // Only check milestones every 30 seconds to reduce performance impact
        if (Math.floor(elapsed / 1000) % 30 === 0) {
          checkMilestones(elapsed, completedMilestones);
        }
        
        if (remaining <= 0) {
          // Fast complete - celebrate the final achievement
          const targetHours = currentSession.targetDuration / (1000 * 60 * 60);
          if (targetHours >= 8) {
            toast({
              title: `${Math.round(targetHours)}-hour fast complete`,
              description: 'You reached your goal. Break your fast with something balanced.',
              duration: 8000,
            });
          }

          // Clear local session first so dashboard cards read inactive immediately.
          setTimeRemaining(0);
          setIsActive(false);
          setCurrentSession(null);
          localStorage.removeItem(FASTING_SESSION_KEY);
          localStorage.removeItem(FASTING_ACTIVE_KEY);
          localStorage.removeItem(FASTING_MILESTONES_KEY);
          setCompletedMilestones([]);

          window.dispatchEvent(new CustomEvent('fasting-completed', {
            detail: {
              planName: selectedPlan.name,
              duration: Math.round(targetHours),
              message: `You completed a ${Math.round(targetHours)}-hour ${selectedPlan.name} fast. Break it with something balanced.`
            }
          }));
          window.dispatchEvent(new CustomEvent('fasting-status-changed'));

          const goalReachedAt = new Date(startTime + currentSession.targetDuration);
          recordLocalFast({ ...currentSession, planName: selectedPlan.name }, goalReachedAt);
          refreshLocalHistory();
          if (currentSession.id) {
            endFastOnServer(currentSession.id, goalReachedAt);
          } else if (startFastingMutation.isPending) {
            pendingEndRef.current ??= goalReachedAt;
          }
        } else {
          setTimeRemaining(remaining);
        }
      }, 1000);
    }
    
    return () => clearInterval(interval);
  }, [isActive, currentSession, completedMilestones]);

  const startFasting = () => {
    if (startFastingMutation.isPending || currentSession) return;
    const targetDuration = selectedPlan.fastingHours * 60 * 60 * 1000; // Convert to milliseconds
    const session: Omit<FastingSession, 'id'> = {
      planId: selectedPlan.id,
      startTime: new Date(),
      targetDuration,
      status: 'active'
    };
    
    // Reset milestone tracking for new session
    setCompletedMilestones([]);
    localStorage.removeItem(FASTING_MILESTONES_KEY);
    
    // Store session in localStorage immediately
    localStorage.setItem(FASTING_SESSION_KEY, JSON.stringify(session));
    localStorage.setItem(FASTING_ACTIVE_KEY, 'true');
    
    // Set timer immediately for visual feedback
    setTimeRemaining(targetDuration);
    setCurrentSession(session as FastingSession);
    setIsActive(true);
    
    // Start the session via API (this will update with the ID when successful)
    startFastingMutation.mutate({
      ...session,
      planName: selectedPlan.name
    });
  };

  const stopFasting = () => {
    if (!currentSession) return;

    // Calculate actual time fasted and remaining time
    const startTime = new Date(currentSession.startTime).getTime();
    const endedAt = new Date();
    const now = endedAt.getTime();
    const actualTimeFasted = now - startTime;
    const actualHoursFasted = actualTimeFasted / (1000 * 60 * 60);
    const remainingTime = currentSession.targetDuration - actualTimeFasted;
    const remainingHours = Math.max(0, remainingTime / (1000 * 60 * 60));
    const isCompleted = remainingTime <= 60_000;
    
    // Format time for display
    const formatHours = (hours: number) => {
      const h = Math.floor(hours);
      const m = Math.floor((hours - h) * 60);
      return h > 0 ? `${h}h ${m}m` : `${m}m`;
    };
    
    recordLocalFast({ ...currentSession, planName: selectedPlan.name }, endedAt);
    refreshLocalHistory();

    // Save the end first so the cached active fast is cleared before any refetch can restore it.
    if (currentSession.id) {
      endFastOnServer(currentSession.id, endedAt);
    } else if (startFastingMutation.isPending) {
      pendingEndRef.current ??= endedAt;
    }
    
    // Clear current session localStorage
    localStorage.removeItem(FASTING_SESSION_KEY);
    localStorage.removeItem(FASTING_ACTIVE_KEY);
    localStorage.removeItem(FASTING_MILESTONES_KEY);
    
    // Reset local state
    setCurrentSession(null);
    setIsActive(false);
    setTimeRemaining(0);
    setCompletedMilestones([]);

    // Notify dashboard the Today screen and trends immediately (don't wait on API).
    if (isCompleted) {
      window.dispatchEvent(new CustomEvent('fasting-completed', {
        detail: {
          planName: selectedPlan.name,
          duration: Math.round(actualHoursFasted),
          message: `You completed a ${formatHours(actualHoursFasted)} ${selectedPlan.name} fast!`,
        },
      }));
    }
    window.dispatchEvent(new CustomEvent('fasting-status-changed'));
    
    snack(isCompleted
      ? `Fast complete: ${formatHours(actualHoursFasted)}.`
      : `Fast ended after ${formatHours(actualHoursFasted)}, ${formatHours(remainingHours)} before your goal.`);
  };

  const choosePlan = (plan: FastingPlan) => {
    // The running fast keeps the goal it started with.
    if (currentSession) return;
    setSelectedPlan(plan);
    localStorage.setItem(PLAN_KEY, plan.id);
  };

  return {
    plan: selectedPlan,
    choosePlan,
    session: currentSession,
    remaining: timeRemaining,
    starting: startFastingMutation.isPending,
    start: startFasting,
    stop: stopFasting,
    history: fastingHistory,
    pastSessions,
    syncing: isSyncingHistory && !!user,
  };
}
