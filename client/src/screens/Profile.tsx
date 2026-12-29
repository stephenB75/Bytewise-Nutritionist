import type { ReactNode } from 'react';
import {
  Bell, ChevronLeft, ChevronRight, Compass, Database, HeartPulse, KeyRound, Loader2, Target, Trophy, UserRound, Users, Utensils, type LucideIcon,
} from 'lucide-react';
import { AppVersionInfo } from '@/components/AppVersionInfo';
import { AppleHealthIntegration } from '@/components/AppleHealthIntegration';
import { FriendsPanel } from '@/components/FriendsPanel';
import { NotificationPreferences } from '@/components/NotificationPreferences';
import { PlaceSuggestionsAdmin } from '@/components/PlaceSuggestionsAdmin';
import { PrivacyPolicyLink } from '@/components/PrivacyPolicy';
import { ProfileIcon } from '@/components/ProfileIcon';
import { SignOnModule } from '@/components/SignOnModule';
import { startAppTour } from '@/components/AppTour';
import { Panel, ScreenBody, ScreenHeader } from '@/app/ui';
import { AccountSection } from '@/screens/profile/Account';
import { AwardsSection, useAwardsSummary } from '@/screens/profile/Awards';
import { DetailsSection } from '@/screens/profile/Details';
import { GoalsSection } from '@/screens/profile/Goals';
import { RecipesSection } from '@/screens/profile/Recipes';
import { YourDataSection } from '@/screens/profile/YourData';
import { useAuth } from '@/hooks/useAuth';
import { useProfilePhoto } from '@/hooks/useProfilePhoto';

export type ProfileSection =
  | 'profile' | 'goals' | 'account' | 'friends' | 'achievements' | 'recipes' | 'apple-health' | 'notifications' | 'data';

const SECTIONS: Array<{ id: ProfileSection; title: string; icon: LucideIcon; content: () => ReactNode }> = [
  { id: 'profile', title: 'Your details', icon: UserRound, content: () => <DetailsSection /> },
  { id: 'goals', title: 'Goals', icon: Target, content: () => <GoalsSection /> },
  { id: 'friends', title: 'Friends and family', icon: Users, content: () => <FriendsPanel /> },
  { id: 'achievements', title: 'Awards', icon: Trophy, content: () => <AwardsSection /> },
  { id: 'recipes', title: 'Recipes', icon: Utensils, content: () => <RecipesSection /> },
  { id: 'apple-health', title: 'Apple Health', icon: HeartPulse, content: () => <AppleHealthIntegration /> },
  { id: 'notifications', title: 'Notifications', icon: Bell, content: () => <NotificationPreferences /> },
  { id: 'data', title: 'Your data', icon: Database, content: () => <YourDataSection /> },
  { id: 'account', title: 'Account', icon: KeyRound, content: () => <AccountSection /> },
];

const spinner = <Loader2 className="mx-auto my-10 h-6 w-6 animate-spin text-soft" aria-label="Loading" />;

export function ProfileScreen({
  section, onSection, friendsStatus,
}: { section: ProfileSection | null; onSection: (section: ProfileSection | null) => void; friendsStatus?: string }) {
  const { user, isLoading } = useAuth();
  const { photoUrl } = useProfilePhoto();
  const awards = useAwardsSummary();
  const open = user ? SECTIONS.find(({ id }) => id === section) : undefined;

  if (open) {
    return (
      <div data-page="profile">
        <ScreenHeader
          wide
          title={
            <div className="-ml-3 flex items-center">
              <button type="button" onClick={() => onSection(null)} className="flex h-11 w-11 items-center justify-center" aria-label="Back to Profile" data-testid="button-back-to-profile">
                <ChevronLeft className="h-6 w-6" />
              </button>
              <h1 className="font-display pt-1 text-2xl font-bold leading-none">{open.title}</h1>
            </div>
          }
        />
        <ScreenBody wide>
          <div data-testid={`profile-section-${open.id}`}>
            {open.content()}
          </div>
        </ScreenBody>
      </div>
    );
  }

  return (
    <div data-page="profile">
      <ScreenHeader title={user ? 'Profile' : 'Your account'} wide={!!user}>
        {user ? (
          <div className="flex items-center gap-4 pt-2">
            <ProfileIcon iconNumber={(user as any).profileIcon || 1} imageUrl={photoUrl} size="md" />
            <div className="min-w-0">
              <p className="font-display truncate pt-1 text-xl font-semibold leading-tight">
                {[(user as any).firstName, (user as any).lastName].filter(Boolean).join(' ') || user.email?.split('@')[0]}
              </p>
              <p className="truncate text-sm">{user.email}</p>
            </div>
          </div>
        ) : (
          <p className="max-w-md pt-1 text-[15px]">With an account your meals are saved and follow you to any phone.</p>
        )}
      </ScreenHeader>
      <ScreenBody wide={!!user}>
        {isLoading ? spinner : user ? (
          <>
            <Panel data-testid="profile-content">
              <ul className="divide-y divide-line wide:grid wide:grid-flow-col wide:grid-cols-2 wide:grid-rows-5 wide:[&>li:nth-child(6)]:!border-t-0 wide:[&>li:nth-child(-n+5)]:border-r">
                {SECTIONS.map(({ id, title, icon }) => (
                  <li key={id}>
                    <Row icon={icon} title={title} detail={id === 'friends' ? friendsStatus : id === 'achievements' ? awards : undefined} onClick={() => onSection(id)} testId={`profile-row-${id}`} />
                  </li>
                ))}
                <li>
                  <Row icon={Compass} title="Take the tour" onClick={startAppTour} testId="tour-launch-button" />
                </li>
              </ul>
            </Panel>
            <PlaceSuggestionsAdmin />
            <div className="text-center text-[15px]"><PrivacyPolicyLink /></div>
            <AppVersionInfo />
          </>
        ) : (
          <Panel className="p-5" data-testid="profile-content">
            <SignOnModule />
          </Panel>
        )}
      </ScreenBody>
    </div>
  );
}

function Row({ icon: Icon, title, detail, onClick, testId }: { icon: LucideIcon; title: string; detail?: string; onClick: () => void; testId: string }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-[60px] w-full items-center gap-4 px-4 text-left active:bg-ink/5" data-testid={testId}>
      <Icon className="h-5 w-5 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block text-base">{title}</span>
        {detail && <span className="block truncate text-sm text-soft">{detail}</span>}
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-soft" aria-hidden />
    </button>
  );
}
