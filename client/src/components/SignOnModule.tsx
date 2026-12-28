import { useEffect, useState, type FormEvent } from 'react';
import { Check, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useSnack } from '@/app/snack';
import { PrivacyPolicyLink } from '@/components/PrivacyPolicy';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { resendVerificationEmail, resetPasswordForEmail, signInWithEmail, signUpWithEmail } from '@/lib/authActions';

type Mode = 'signin' | 'signup' | 'reset' | 'verify';

const TITLES: Record<Mode, string> = {
  signin: 'Sign in',
  signup: 'Create an account',
  reset: 'Reset your password',
  verify: 'Check your email',
};

const PASSWORD_RULES: Array<{ label: string; test: RegExp }> = [
  { label: '8 characters', test: /.{8}/ },
  { label: 'An upper case letter', test: /[A-Z]/ },
  { label: 'A lower case letter', test: /[a-z]/ },
  { label: 'A number', test: /\d/ },
  { label: 'A symbol', test: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/ },
];

const wantsSignup = () => sessionStorage.getItem('open-signup') === 'true';

export function SignOnModule() {
  const { refetch } = useAuth();
  const snack = useSnack();
  const [mode, setMode] = useState<Mode>(() => (wantsSignup() ? 'signup' : 'signin'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [adult, setAdult] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const go = (next: Mode, message = '') => {
    setMode(next);
    setError('');
    setNotice(message);
    setPassword('');
  };

  // "Create an account" buttons elsewhere in the app open this form on sign up.
  useEffect(() => {
    sessionStorage.removeItem('open-signup');
    const openSignup = () => {
      sessionStorage.removeItem('open-signup');
      go('signup');
    };
    window.addEventListener('open-signup', openSignup);
    return () => window.removeEventListener('open-signup', openSignup);
  }, []);

  const passwordReady = PASSWORD_RULES.every(({ test }) => test.test(password));

  const enter = async () => {
    const result = mode === 'signup' ? await signUpWithEmail(email, password) : await signInWithEmail(email, password);
    if (result.ok && result.kind === 'signed_in') {
      window.dispatchEvent(new CustomEvent('auth-state-change'));
      await refetch();
      snack("You're signed in.");
    } else if (result.ok || result.code === 'EMAIL_NOT_VERIFIED' || result.code === 'VERIFICATION_REQUIRED') {
      if (result.email) setEmail(result.email);
      go('verify');
    } else if (result.code === 'ACCOUNT_EXISTS') {
      go('signin', 'You already have an account with this email. Sign in instead.');
    } else if (result.code === 'ACCOUNT_NOT_FOUND') {
      go('signup', "There's no account with this email yet. Choose a password to create one.");
    } else {
      setError(result.message || 'Something went wrong. Try again.');
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (mode === 'signin' || mode === 'signup') {
        await enter();
      } else {
        const result = mode === 'reset' ? await resetPasswordForEmail(email) : await resendVerificationEmail(email);
        if (result.ok) setNotice(mode === 'reset' ? 'Reset link sent. It can take a few minutes, so check your spam folder too.' : 'We sent it again.');
        else setError(result.message);
      }
    } catch (problem) {
      console.error('Authentication error:', problem);
      setError('Something went wrong. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const action = { signin: 'Sign in', signup: 'Create account', reset: 'Email me a link', verify: 'Send it again' }[mode];
  const ready = !!email.trim() && (mode === 'signin' ? !!password : mode === 'signup' ? passwordReady && adult : true);

  return (
    <form onSubmit={submit} className="space-y-4">
      <h2 className="font-display text-2xl font-bold">{TITLES[mode]}</h2>
      {mode === 'reset' && <p className="text-[15px] text-soft">Enter your account's email and we'll send you a link.</p>}
      {mode === 'verify' && (
        <p className="text-[15px]" data-testid="verification-required">
          We sent a link to <strong className="break-all">{email}</strong>. Open it to finish setting up your account, then come back and sign in.
          If it isn't there, look in your spam folder.
        </p>
      )}
      {notice && <p className="rounded-xl bg-ink/[0.06] p-3 text-[15px]" role="status">{notice}</p>}

      {mode !== 'verify' && (
        <label className="block text-sm font-medium text-soft">
          Email
          <Input id="email" type="email" inputMode="email" autoCapitalize="none" autoComplete="email" required
            value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1" />
        </label>
      )}

      {(mode === 'signin' || mode === 'signup') && (
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-soft">Password</label>
          <div className="relative mt-1">
            <Input id="password" type={showPassword ? 'text' : 'password'} required className="pr-12"
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password} onChange={(event) => setPassword(event.target.value)} />
            <button type="button" onClick={() => setShowPassword(!showPassword)} data-testid="button-toggle-password-visibility"
              className="absolute right-0 top-0 flex h-full w-12 items-center justify-center text-soft"
              aria-label={showPassword ? 'Hide password' : 'Show password'}>
              {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
          {mode === 'signup' && (
            <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-sm" aria-label="Your password needs">
              {PASSWORD_RULES.map(({ label, test }) => {
                const met = test.test(password);
                return (
                  <li key={label} className={`flex items-center gap-1.5 ${met ? 'text-good' : 'text-soft'}`}>
                    {met ? <Check className="h-4 w-4 shrink-0" aria-label="Done" /> : <span className="mx-[5px] h-1.5 w-1.5 shrink-0 rounded-full bg-current" aria-hidden />}
                    {label}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {mode === 'signup' && (
        <label className="flex min-h-[44px] items-center gap-3 text-[15px]">
          <input type="checkbox" checked={adult} onChange={(event) => setAdult(event.target.checked)} className="h-5 w-5 shrink-0 accent-ink" data-testid="checkbox-adult" />
          I'm 18 or older
        </label>
      )}

      {error && <p className="text-[15px] text-danger" role="alert" data-testid="auth-error">{error}</p>}

      <Button type="submit" disabled={busy || !ready} variant={mode === 'verify' ? 'outline' : 'default'}
        className="h-12 w-full text-base font-semibold" data-testid="button-submit">
        {busy && <Loader2 className="animate-spin" />} {action}
      </Button>

      <div className="flex flex-wrap justify-between gap-x-4 text-[15px]">
        {mode === 'signin' && (
          <>
            <TextButton onClick={() => go('signup')} testId="link-toggle-signup">Create an account</TextButton>
            <TextButton onClick={() => go('reset')} testId="link-forgot-password">Forgot password?</TextButton>
          </>
        )}
        {mode === 'signup' && <TextButton onClick={() => go('signin')} testId="link-toggle-signup">I already have an account</TextButton>}
        {(mode === 'reset' || mode === 'verify') && <TextButton onClick={() => go('signin')} testId="link-back-to-signin">Back to sign in</TextButton>}
      </div>

      <div className="border-t border-line pt-4 text-sm text-soft">
        Friends only see what you choose to share. Food photos and AI questions are sent to Google's Gemini to be analyzed.
        You can delete your account at any time in Profile. <PrivacyPolicyLink />
      </div>
    </form>
  );
}

function TextButton({ children, onClick, testId }: { children: string; onClick: () => void; testId: string }) {
  return (
    <button type="button" onClick={onClick} className="min-h-[44px] underline underline-offset-4" data-testid={testId}>
      {children}
    </button>
  );
}
