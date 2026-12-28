import { useState } from 'react';
import { FullSheet } from '@/app/ui';
import { PrivacyPolicyLink } from '@/components/PrivacyPolicy';
import { Button } from '@/components/ui/button';

/** Cleared on sign-out, so the next person on this phone is asked too. */
export const AI_PERMISSION_KEY = 'bytewise_ai_permission';

export const hasAiPermission = () => localStorage.getItem(AI_PERMISSION_KEY) === 'yes';
export const withdrawAiPermission = () => localStorage.removeItem(AI_PERMISSION_KEY);

/** Apple requires permission before personal data goes to another company's AI. Asks once, then runs the action. */
export function useAiPermission() {
  const [waiting, setWaiting] = useState<(() => void) | null>(null);

  const withPermission = (action: () => void) => {
    if (hasAiPermission()) action();
    else setWaiting(() => action);
  };

  const allow = () => {
    localStorage.setItem(AI_PERMISSION_KEY, 'yes');
    // Runs inside the tap, because phones only open the camera in answer to one.
    waiting?.();
    setWaiting(null);
  };

  const permissionSheet = (
    <FullSheet open={waiting !== null} onClose={() => setWaiting(null)} title="Use Google's AI?" testId="ai-permission">
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-[max(env(safe-area-inset-bottom,0px),1.5rem)] pt-2 text-[15px]">
        <p>To use this, Bytewise sends information to Google Gemini, an AI service run by Google:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Food photos you choose, to find the foods in them</li>
          <li>Your logged meals, totals and goals, when you ask AI about your meals</li>
        </ul>
        <p>Your name, email and Apple Health information aren't included. This is for people aged 18 and over. You can change this later in Profile, under Your data.</p>
        <Button onClick={allow} className="h-12 w-full text-base font-semibold" data-testid="button-allow-ai">Allow</Button>
        <Button variant="outline" onClick={() => setWaiting(null)} className="h-12 w-full text-base" data-testid="button-decline-ai">Not now</Button>
        <p className="text-center"><PrivacyPolicyLink /></p>
      </div>
    </FullSheet>
  );

  return { withPermission, permissionSheet };
}
