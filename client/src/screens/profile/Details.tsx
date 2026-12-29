import { useRef, useState, type ChangeEvent } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Camera, Loader2, Trash2 } from 'lucide-react';
import { Columns } from '@/app/Columns';
import { useSnack } from '@/app/snack';
import { Panel } from '@/app/ui';
import { ProfileIcon } from '@/components/ProfileIcon';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { PROFILE_PHOTO_QUERY_KEY, USER_PHOTOS_QUERY_KEY, useProfilePhoto } from '@/hooks/useProfilePhoto';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { errorText, Field } from './fields';

const LB_PER_KG = 2.20462;
type Photo = { id: number; uploadedAt: string; kind: 'profile' | 'analyzer'; isAvatar: boolean; url: string | null };

export function DetailsSection() {

  const { user, supabase } = useAuth();
  const snack = useSnack();
  const u = user as any;
  const info = u?.personalInfo ?? {};
  // Some older accounts have the email address saved as the first name.
  const saved = {
    name: [u?.firstName, u?.lastName].filter((part) => part && !part.includes('@')).join(' '),
    phone: info.phone ?? '',
    location: info.location ?? '',
    birthDate: info.birth_date ?? info.birthDate ?? '',
    height: info.height ?? '',
    // Stored in kilograms, shown in pounds.
    weight: Number(info.weight) > 0 ? String(Math.round(Number(info.weight) * LB_PER_KG)) : '',
  };
  type Key = keyof typeof saved;
  const [typed, setTyped] = useState<Partial<Record<Key, string>>>({});
  const [saving, setSaving] = useState(false);
  const values = { ...saved, ...typed };
  const changed = (Object.keys(typed) as Key[]).some((key) => typed[key] !== saved[key]);
  const field = (key: Key) => ({
    value: values[key],
    onChange: (event: ChangeEvent<HTMLInputElement>) => setTyped({ ...typed, [key]: event.target.value }),
    'data-testid': `input-${key}`,
  });

  const save = async () => {
    setSaving(true);
    const [firstName, ...rest] = values.name.trim().split(/\s+/);
    const lastName = rest.join(' ');
    const personalInfo = {
      ...info,
      phone: values.phone.trim(),
      location: values.location.trim(),
      birth_date: values.birthDate,
      height: values.height.trim(),
      // An untouched weight keeps its stored precision.
      weight: typed.weight === undefined
        ? info.weight ?? ''
        : Number(typed.weight) > 0 ? (Number(typed.weight) / LB_PER_KG).toFixed(1) : '',
    };
    try {
      await apiRequest('PUT', '/api/user/profile', { firstName, lastName, personalInfo });
      // The sign-in record keeps a copy of the name that the app falls back to when offline.
      void supabase.auth.updateUser({ data: { first_name: firstName, last_name: lastName } }).catch(() => undefined);
      queryClient.setQueryData(['/api/auth/user'], (old: any) => (old ? { ...old, firstName, lastName, personalInfo } : old));
      setTyped({});
      snack('Details saved.');
    } catch (error) {
      snack(errorText(error, "Your details couldn't be saved. Try again."), { tone: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (values.name.trim() && changed && !saving) void save();
      }}
    >
      <Columns>
        <PhotoPanel />
        <Panel className="space-y-4 p-4">
          <Field label="Name" autoComplete="name" {...field('name')} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Height" placeholder={`5'8"`} {...field('height')} />
            <Field label="Weight" unit="lb" inputMode="decimal" {...field('weight')} />
          </div>
        </Panel>
        <Panel className="space-y-4 p-4">
          <Field label="Birth date" type="date" {...field('birthDate')} />
          <Field label="Location" autoComplete="address-level2" {...field('location')} />
          <Field label="Phone" type="tel" autoComplete="tel" {...field('phone')} />
          <Button type="submit" disabled={!values.name.trim() || !changed || saving} className="h-12 w-full text-base font-semibold" data-testid="button-save-details">
            {saving && <Loader2 className="animate-spin" />} Save details
          </Button>
        </Panel>
      </Columns>
    </form>
  );
}

function PhotoPanel() {
  const { user } = useAuth();
  const snack = useSnack();
  const { photoUrl, upload, choose, remove } = useProfilePhoto();
  const input = useRef<HTMLInputElement>(null);
  const [showAll, setShowAll] = useState(false);
  const photos = useQuery<{ photos: Photo[] }>({ queryKey: USER_PHOTOS_QUERY_KEY, enabled: showAll });
  const deletePhoto = useMutation({
    mutationFn: (id: number) => apiRequest('DELETE', `/api/user/photos/${id}`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: USER_PHOTOS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: PROFILE_PHOTO_QUERY_KEY });
      snack('Photo deleted.');
    },
    onError: () => snack("That photo couldn't be deleted. Try again.", { tone: 'error' }),
  });
  const failed = (error: unknown) => snack(errorText(error, "Your photo couldn't be changed. Try again."), { tone: 'error' });

  return (
    <Panel data-testid="profile-photo-section">
      <div className="flex items-center gap-4 p-4">
        <ProfileIcon iconNumber={(user as any)?.profileIcon || 1} imageUrl={photoUrl} size="lg" />
        <div className="flex flex-col items-start">
          <Button type="button" onClick={() => input.current?.click()} disabled={upload.isPending} data-testid="button-upload-profile-photo">
            {upload.isPending ? <Loader2 className="animate-spin" /> : <Camera />} {photoUrl ? 'Change photo' : 'Add photo'}
          </Button>
          {photoUrl && (
            <button type="button" className="min-h-[44px] text-[15px] underline underline-offset-4" disabled={remove.isPending}
              onClick={() => remove.mutate(undefined, { onError: failed })} data-testid="button-remove-profile-photo">
              Use the default picture
            </button>
          )}
        </div>
        <input
          ref={input} type="file" accept="image/*" className="hidden" data-testid="input-profile-photo"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) upload.mutate(file, { onSuccess: () => snack('Photo updated.'), onError: failed });
          }}
        />
      </div>
      <button type="button" onClick={() => setShowAll(!showAll)} aria-expanded={showAll} data-testid="button-manage-photos"
        className="min-h-[52px] w-full border-t border-line px-4 text-left text-[15px] font-medium">
        {showAll ? 'Hide uploaded photos' : 'Manage uploaded photos'}
      </button>
      {showAll && (
        <div className="border-t border-line p-4">
          {photos.isPending ? <Loader2 className="h-5 w-5 animate-spin text-soft" aria-label="Loading" />
            : photos.isError ? <p className="text-[15px] text-danger">Your photos couldn't be loaded.</p>
            : photos.data.photos.length === 0 ? <p className="text-[15px] text-soft">No uploaded photos.</p>
            : (
              <ul className="space-y-3">
                {photos.data.photos.map((photo) => (
                  <li key={photo.id} className="flex items-center gap-3" data-testid={`photo-item-${photo.id}`}>
                    {photo.url
                      ? <img src={photo.url} alt="" className="h-14 w-14 rounded-lg object-cover" />
                      : <span className="flex h-14 w-14 items-center justify-center rounded-lg bg-page"><Camera className="h-5 w-5 text-soft" /></span>}
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px]">{photo.kind === 'profile' ? 'Profile photo' : 'Food photo'}</span>
                      <span className="block text-sm text-soft">{new Date(photo.uploadedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                    </span>
                    {photo.isAvatar ? <span className="px-2 text-sm font-medium text-good">In use</span> : photo.kind === 'profile' && (
                      <Button type="button" variant="ghost" onClick={() => choose.mutate(photo.id, { onError: failed })}>Use</Button>
                    )}
                    <button type="button" onClick={() => deletePhoto.mutate(photo.id)} disabled={deletePhoto.isPending}
                      className="flex h-11 w-11 items-center justify-center text-danger" aria-label="Delete photo" data-testid={`button-delete-${photo.id}`}>
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
        </div>
      )}
    </Panel>
  );
}
