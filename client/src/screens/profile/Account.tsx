import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Columns } from '@/app/Columns';
import { useSnack } from '@/app/snack';
import { FullSheet, Panel } from '@/app/ui';
import { AI_PERMISSION_KEY } from '@/components/AiPermission';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { apiRequest } from '@/lib/queryClient';
import { unregisterPush } from '@/services/pushNotifications';
import { errorText, Field } from './fields';

const MIN_PASSWORD = 8;

export function AccountSection() {
  const { user, supabase } = useAuth();
  const [deleting, setDeleting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const signOut = async () => {
    setSigningOut(true);
    // Needs the session, so it comes before signing out.
    await unregisterPush().catch(() => undefined);
    await supabase.auth.signOut().catch(() => undefined);
    ['supabase.auth.token', 'bytewise-auth', 'weeklyMeals', 'dailyStats', 'fastingStatus', AI_PERMISSION_KEY].forEach((key) => localStorage.removeItem(key));
    sessionStorage.clear();
    window.location.href = '/';
  };

  return (
    <Columns>
      <Panel className="p-4">
        <p className="text-sm font-medium text-soft">Email</p>
        <p className="break-all text-base">{user?.email}</p>
        <Button variant="outline" onClick={() => void signOut()} disabled={signingOut} className="mt-4 h-12 w-full text-base" data-testid="button-sign-out">
          {signingOut && <Loader2 className="animate-spin" />} Sign out
        </Button>
      </Panel>
      <PasswordForm />
      <Panel className="p-4">
        <h2 className="font-display text-lg font-semibold">Delete account</h2>
        <p className="mt-1 text-[15px] text-soft">Removes your login and everything saved with it. This can't be undone.</p>
        <Button variant="outline" onClick={() => setDeleting(true)} className="mt-4 h-12 w-full text-base text-danger" data-testid="button-delete-account">
          Delete account
        </Button>
      </Panel>
      <FullSheet open={deleting} onClose={() => setDeleting(false)} title="Delete account" testId="delete-account-sheet">
        <DeleteAccount />
      </FullSheet>
    </Columns>
  );
}

function DeleteAccount() {
  const { supabase } = useAuth();
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const ready = typed.trim().toUpperCase() === 'DELETE';

  const remove = async () => {
    setBusy(true);
    setError('');
    try {
      await apiRequest('DELETE', '/api/user/account', { confirm: 'DELETE' });
    } catch (problem) {
      setError(errorText(problem, "Your account couldn't be deleted. Check your connection and try again."));
      setBusy(false);
      return;
    }
    // The login no longer exists, so only this phone needs clearing.
    await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
    localStorage.clear();
    sessionStorage.clear();
    window.location.href = '/';
  };

  return (
    <form
      className="flex-1 space-y-5 overflow-y-auto p-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (ready && !busy) void remove();
      }}
    >
      <p className="text-base">
        This permanently deletes your login, meals, water, fasts, recipes, awards, photos, friends and anything you've shared.
        It can't be undone.
      </p>
      <p className="text-[15px] text-soft">Want a copy first? Go back and choose Your data to download a report.</p>
      <Field label="Type DELETE to confirm" value={typed} onChange={(event) => setTyped(event.target.value)} autoCapitalize="characters" autoComplete="off" data-testid="input-confirm-delete" />
      {error && <p className="text-[15px] text-danger" role="alert">{error}</p>}
      <Button type="submit" disabled={!ready || busy} className="h-12 w-full bg-danger text-base font-semibold text-white hover:bg-danger/90" data-testid="button-confirm-delete">
        {busy && <Loader2 className="animate-spin" />} Delete my account
      </Button>
    </form>
  );
}

function PasswordForm() {
  const { user, supabase } = useAuth();
  const snack = useSnack();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const change = async () => {
    setBusy(true);
    setError('');
    try {
      const signIn = await supabase.auth.signInWithPassword({ email: user!.email!, password: current });
      if (signIn.error) throw new Error('Your current password is wrong.');
      const update = await supabase.auth.updateUser({ password: next });
      if (update.error) throw update.error;
      setCurrent('');
      setNext('');
      snack('Password changed.');
    } catch (problem) {
      setError(errorText(problem, "Your password couldn't be changed. Try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (current && next.length >= MIN_PASSWORD && !busy) void change();
      }}
    >
      <Panel className="space-y-4 p-4">
        <h2 className="font-display text-lg font-semibold">Change password</h2>
        <Field label="Current password" type="password" autoComplete="current-password" value={current} onChange={(event) => setCurrent(event.target.value)} />
        <Field label="New password" type="password" autoComplete="new-password" value={next} onChange={(event) => setNext(event.target.value)}
          hint={`At least ${MIN_PASSWORD} characters, with upper and lower case letters, a number and a symbol.`} />
        {error && <p className="text-[15px] text-danger" role="alert">{error}</p>}
        <Button type="submit" variant="outline" disabled={!current || next.length < MIN_PASSWORD || busy} className="h-12 w-full text-base">
          {busy && <Loader2 className="animate-spin" />} Change password
        </Button>
      </Panel>
    </form>
  );
}
