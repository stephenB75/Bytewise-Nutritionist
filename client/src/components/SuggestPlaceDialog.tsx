import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import { CUISINE_LABELS, type FoodCuisine } from '@/data/fastFoodMenu';
import { Loader2, MapPinPlus } from 'lucide-react';

export type PlaceSuggestion = {
  id: string;
  name: string;
  city: string;
  state: string;
  cuisine: string | null;
  address?: string | null;
  website?: string | null;
  popularItems: string | null;
  status?: 'pending' | 'approved' | 'rejected';
  reviewNote?: string | null;
  createdAt?: string;
};

const STATUS_STYLE: Record<NonNullable<PlaceSuggestion['status']>, { label: string; className: string }> = {
  pending: { label: 'Waiting for review', className: 'bg-amber-100 text-amber-900' },
  approved: { label: 'Added', className: 'bg-green-100 text-green-900' },
  rejected: { label: 'Not added', className: 'bg-gray-200 text-gray-800' },
};

const EMPTY_FORM = { name: '', city: '', state: '', cuisine: '', address: '', website: '', popularItems: '' };

/** Server errors arrive as "409: {"message":"…"}"; show just the message. */
function errorMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  const json = raw.replace(/^\d{3}:\s*/, '');
  try {
    return JSON.parse(json).message || json;
  } catch {
    return json;
  }
}

export function useApprovedPlaces() {
  return useQuery<PlaceSuggestion[]>({
    queryKey: ['/api/place-suggestions/approved'],
    staleTime: 10 * 60 * 1000,
  });
}

export function SuggestPlaceDialog({
  open,
  onOpenChange,
  initialName = '',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialName?: string;
}) {
  const { isAuthenticated } = useAuth();
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    if (open) setForm({ ...EMPTY_FORM, name: initialName.trim() });
  }, [open, initialName]);

  const mine = useQuery<PlaceSuggestion[]>({
    queryKey: ['/api/place-suggestions/mine'],
    enabled: open && isAuthenticated,
  });

  const submit = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/place-suggestions', {
        ...form,
        state: form.state.trim().toUpperCase(),
      });
      return res.json() as Promise<PlaceSuggestion>;
    },
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ['/api/place-suggestions/mine'] });
      setForm(EMPTY_FORM);
      toast({
        title: 'Thanks for the suggestion',
        description: `${saved.name} in ${saved.city} is waiting for review. Once approved it shows up in Popular Food Choices.`,
      });
    },
    onError: (error) => {
      toast({ title: 'Could not send suggestion', description: errorMessage(error), variant: 'destructive' });
    },
  });

  const set = (key: keyof typeof EMPTY_FORM) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));
  const canSubmit = form.name.trim().length >= 2 && form.city.trim().length >= 2 && /^[A-Za-z]{2}$/.test(form.state.trim());

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-[calc(100vw-1.5rem)] overflow-y-auto bg-white sm:max-w-md" data-testid="suggest-place-dialog">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl text-gray-950">
            <MapPinPlus className="h-5 w-5 text-[#1f4aa6]" aria-hidden />
            Suggest a place
          </DialogTitle>
          <DialogDescription className="text-sm text-gray-700">
            Tell us about a restaurant near you that isn't listed. We review every suggestion before adding it.
          </DialogDescription>
        </DialogHeader>

        {!isAuthenticated ? (
          <p className="rounded-lg bg-amber-50 p-3 text-sm text-gray-800" data-testid="suggest-place-signin">
            Create an account or sign in on Profile to suggest places, so we can let you know when yours is added.
          </p>
        ) : (
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (canSubmit && !submit.isPending) submit.mutate();
            }}
          >
            <div className="space-y-1">
              <Label htmlFor="suggest-name" className="text-gray-900">Place name</Label>
              <Input id="suggest-name" value={form.name} onChange={set('name')} maxLength={120} required className="bg-white text-gray-900" data-testid="suggest-place-name" />
            </div>
            <div className="grid grid-cols-[1fr_5rem] gap-2">
              <div className="space-y-1">
                <Label htmlFor="suggest-city" className="text-gray-900">City</Label>
                <Input id="suggest-city" value={form.city} onChange={set('city')} maxLength={80} required className="bg-white text-gray-900" data-testid="suggest-place-city" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="suggest-state" className="text-gray-900">State</Label>
                <Input
                  id="suggest-state"
                  value={form.state}
                  onChange={set('state')}
                  maxLength={2}
                  placeholder="FL"
                  required
                  className="bg-white uppercase text-gray-900"
                  data-testid="suggest-place-state"
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="suggest-cuisine" className="text-gray-900">Food style (optional)</Label>
              <select
                id="suggest-cuisine"
                value={form.cuisine}
                onChange={set('cuisine')}
                className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm text-gray-900"
                data-testid="suggest-place-cuisine"
              >
                <option value="">Choose one</option>
                {(Object.entries(CUISINE_LABELS) as [FoodCuisine, string][]).map(([id, label]) => (
                  <option key={id} value={label}>{label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="suggest-address" className="text-gray-900">Address (optional)</Label>
              <Input id="suggest-address" value={form.address} onChange={set('address')} maxLength={200} className="bg-white text-gray-900" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="suggest-website" className="text-gray-900">Website or menu link (optional)</Label>
              <Input id="suggest-website" type="url" value={form.website} onChange={set('website')} maxLength={300} placeholder="https://" className="bg-white text-gray-900" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="suggest-items" className="text-gray-900">Popular dishes (optional)</Label>
              <Textarea
                id="suggest-items"
                value={form.popularItems}
                onChange={set('popularItems')}
                maxLength={500}
                rows={2}
                placeholder="Oxtail dinner, jerk chicken plate…"
                className="bg-white text-gray-900"
              />
            </div>
            <button
              type="submit"
              disabled={!canSubmit || submit.isPending}
              className="inline-flex h-11 w-full items-center justify-center gap-2 on-color rounded-md bg-[#1f4aa6] text-sm font-semibold text-white hover:bg-[#0f2f75] disabled:opacity-60"
              data-testid="suggest-place-submit"
            >
              {submit.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Send suggestion
            </button>
          </form>
        )}

        {isAuthenticated && (mine.data?.length ?? 0) > 0 && (
          <div className="mt-2 border-t border-gray-200 pt-3" data-testid="suggest-place-mine">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-700">Your suggestions</p>
            <ul className="space-y-1.5">
              {mine.data!.map((suggestion) => {
                const status = STATUS_STYLE[suggestion.status || 'pending'];
                return (
                  <li key={suggestion.id} className="flex items-start justify-between gap-2 text-sm">
                    <span className="min-w-0 text-gray-900">
                      <span className="font-medium">{suggestion.name}</span>
                      <span className="text-gray-700"> · {suggestion.city}, {suggestion.state}</span>
                      {suggestion.reviewNote && <span className="block text-xs text-gray-700">{suggestion.reviewNote}</span>}
                    </span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${status.className}`}>{status.label}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
