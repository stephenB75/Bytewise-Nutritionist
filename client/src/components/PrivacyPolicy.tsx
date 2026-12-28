import { useState, type ReactNode } from 'react';
import { FullSheet, ScreenBody, ScreenHeader } from '@/app/ui';

const UPDATED = 'December 28, 2026';
const EMAIL = 'privacy@bytewisenutritionist.com';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function List({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-2 pl-5">{children}</ul>;
}

/** Keep this in step with what the app really collects and sends; the App Store listing links to it. */
export function PrivacyPolicyText() {
  return (
    <div className="space-y-6 text-[15px] leading-relaxed" data-testid="privacy-policy">
      <p className="text-soft">Last updated {UPDATED}</p>
      <p>
        This explains what Bytewise Nutritionist saves about you, why, who else handles it, and how to delete it.
        We don't sell your information, show ads, or track you across other apps and websites.
      </p>
      <Section title="What we save">
        <List>
          <li><strong>Your account:</strong> your email address, and your name and profile photo if you add them. Your password is stored scrambled, so we can't read it.</li>
          <li><strong>Your details and goals:</strong> things you enter such as age, height, weight, activity level, and calorie and nutrient goals.</li>
          <li><strong>What you log:</strong> meals and their nutrients, recipes, water, fasting and awards.</li>
          <li><strong>Friends and family:</strong> the email addresses you invite, your connections, and the updates you share with them.</li>
          <li><strong>Notifications:</strong> if you turn them on, a code from Apple that lets us send them to your phone.</li>
          <li><strong>Restaurants you suggest,</strong> which may be added for everyone to see, without your name.</li>
        </List>
        <p>We use this to run the app, work out your totals and trends, and keep your account safe. Our servers also keep technical logs, which can include your email and internet address, to fix problems and prevent misuse.</p>
      </Section>
      <Section title="Apple Health">
        <p>
          If you connect Apple Health, the app reads steps, calories, distance, sleep, workouts, exercise minutes and blood pressure to show them to you. It never writes to Apple Health.
          These stay on your phone, with one exception: when you share a day with friends, that day's steps, calories burned, distance, exercise minutes and workouts can be included, and those are saved on our servers so your friends can see them.
          Apple Health information is never used for advertising or sent to AI.
        </p>
      </Section>
      <Section title="AI features">
        <p>Some features send information to Google Gemini. The app asks for your permission before it sends photos or your logged meals.</p>
        <List>
          <li><strong>Food photos:</strong> the photo is sent so the foods in it can be named. We don't keep it.</li>
          <li><strong>Ask AI about your meals:</strong> the names of your meals, your totals and your goals are sent.</li>
          <li><strong>Foods we don't recognize:</strong> the food and portion you typed are sent to estimate the nutrition.</li>
        </List>
        <p>We don't include your name or email. Google handles what it receives under its own terms. You can withdraw permission in Profile, under Your data.</p>
      </Section>
      <Section title="Camera, photos and barcodes">
        <p>The camera is used only when you scan a barcode or take a photo. Barcodes are read on your phone. The barcode number, or the words you search for, are looked up in USDA FoodData Central and Open Food Facts without your name or email.</p>
      </Section>
      <Section title="Who handles it for us">
        <List>
          <li>Supabase stores accounts, logs and profile photos, and handles sign-in.</li>
          <li>Railway runs our servers.</li>
          <li>Google provides the Gemini AI features and the fonts the app loads.</li>
          <li>Apple delivers notifications.</li>
        </List>
        <p>They may use it only to provide their service to us and must protect it to at least the standard described here. We may also share information if the law requires it.</p>
      </Section>
      <Section title="Keeping and deleting it">
        <p>We keep your information while you have an account. In Profile you can:</p>
        <List>
          <li>delete your meals, water, fasts, recipes and awards, under Your data</li>
          <li>delete your account and everything saved with it, under Account</li>
          <li>turn off notifications, or stop sharing with a friend</li>
        </List>
        <p>Deletion can't be undone. Backups and technical logs may hold copies for a limited time afterward. You can turn off Apple Health access in the Health app.</p>
      </Section>
      <Section title="Adults only">
        <p>Bytewise Nutritionist is for people aged 18 and over. We don't knowingly collect information from anyone younger, and will delete it if we learn that we have.</p>
      </Section>
      <Section title="Changes and questions">
        <p>If this policy changes, we'll update this page and the date at the top. To ask a question, or to see, correct or delete your information, write to <a className="underline underline-offset-4" href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>
      </Section>
    </div>
  );
}

/** The public page the App Store listing links to. */
export default function PrivacyPolicyPage() {
  return (
    <>
      <ScreenHeader title="Privacy policy">
        <p className="pt-1 text-[15px]">Bytewise Nutritionist</p>
      </ScreenHeader>
      <ScreenBody><PrivacyPolicyText /></ScreenBody>
    </>
  );
}

export function PrivacyPolicyLink() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="min-h-[44px] underline underline-offset-4" data-testid="link-privacy-policy">
        Privacy policy
      </button>
      <FullSheet open={open} onClose={() => setOpen(false)} title="Privacy policy" testId="privacy-sheet">
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-[max(env(safe-area-inset-bottom,0px),1.5rem)] pt-2">
          <PrivacyPolicyText />
        </div>
      </FullSheet>
    </>
  );
}
