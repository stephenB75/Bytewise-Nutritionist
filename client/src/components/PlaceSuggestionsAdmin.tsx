import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { toast } from '@/hooks/use-toast';
import type { PlaceSuggestion } from '@/components/SuggestPlaceDialog';
import { Check, ExternalLink, Loader2, ShieldCheck, X } from 'lucide-react';

type ReviewStatus = 'pending' | 'approved' | 'rejected';

const TABS: { id: ReviewStatus; label: string }[] = [
  { id: 'pending', label: 'Pending' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
];

/** Review queue for places users suggested. Renders nothing for non-admin accounts. */
export function PlaceSuggestionsAdmin() {
  const [tab, setTab] = useState<ReviewStatus>('pending');
  const admin = useQuery<{ isAdmin: boolean }>({ queryKey: ['/api/admin/status'], staleTime: Infinity });
  const isAdmin = admin.data?.isAdmin === true;

  const suggestions = useQuery<PlaceSuggestion[]>({
    queryKey: [`/api/admin/place-suggestions?status=${tab}`],
    enabled: isAdmin,
  });

  const review = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'approved' | 'rejected' }) => {
      const res = await apiRequest('PATCH', `/api/admin/place-suggestions/${id}`, { status });
      return res.json() as Promise<PlaceSuggestion>;
    },
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ predicate: (query) => String(query.queryKey[0]).startsWith('/api/admin/place-suggestions') });
      queryClient.invalidateQueries({ queryKey: ['/api/place-suggestions/approved'] });
      toast({ title: saved.status === 'approved' ? 'Place approved' : 'Suggestion rejected', description: saved.name });
    },
    onError: () => toast({ title: 'Could not save the review', variant: 'destructive' }),
  });

  if (!isAdmin) return null;

  return (
    <Card className="rounded-2xl border-[#1f4aa6]/20 bg-white/95 p-4 sm:p-6" data-testid="admin-place-suggestions">
      <div className="mb-3 flex items-center gap-2">
        <ShieldCheck className="h-5 w-5 text-[#1f4aa6]" aria-hidden />
        <h3 className="text-lg font-bold text-gray-950">Place suggestions</h3>
        <span className="ml-auto rounded-full bg-[#1f4aa6]/10 px-2 py-0.5 text-[11px] font-semibold text-[#0f2f75]">Admin</span>
      </div>
      <div className="mb-3 flex gap-4 border-b border-gray-200">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            aria-pressed={tab === item.id}
            className={`-mb-px border-b-2 bg-[transparent] px-0 pb-2 text-sm ${
              tab === item.id ? 'border-[#1f4aa6] font-bold text-[#0f2f75]' : 'border-transparent font-medium text-gray-700'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {suggestions.isLoading ? (
        <p className="flex items-center gap-2 py-4 text-sm text-gray-700"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</p>
      ) : !suggestions.data?.length ? (
        <p className="py-4 text-sm text-gray-700">No {tab} suggestions.</p>
      ) : (
        <ul className="space-y-3">
          {suggestions.data.map((place) => {
            const busy = review.isPending && review.variables?.id === place.id;
            return (
              <li key={place.id} className="rounded-lg border border-gray-200 p-3" data-testid="admin-place-suggestion">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-950">{place.name}</p>
                    <p className="text-sm text-gray-700">
                      {place.city}, {place.state}{place.cuisine ? ` · ${place.cuisine}` : ''}
                    </p>
                    {place.address && <p className="text-xs text-gray-700">{place.address}</p>}
                    {place.popularItems && <p className="mt-1 text-xs text-gray-800">Known for: {place.popularItems}</p>}
                    {place.website && (
                      <a
                        href={place.website}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#1f4aa6] underline"
                      >
                        Website <ExternalLink className="h-3 w-3" aria-hidden />
                      </a>
                    )}
                    {place.createdAt && (
                      <p className="mt-1 text-[11px] text-gray-600">Suggested {new Date(place.createdAt).toLocaleDateString()}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    {tab !== 'approved' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => review.mutate({ id: place.id, status: 'approved' })}
                        className="inline-flex h-9 items-center gap-1 on-color rounded-md bg-green-700 px-3 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-60"
                        data-testid="admin-approve-place"
                      >
                        <Check className="h-4 w-4" aria-hidden /> Approve
                      </button>
                    )}
                    {tab !== 'rejected' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => review.mutate({ id: place.id, status: 'rejected' })}
                        className="inline-flex h-9 items-center gap-1 rounded-md border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-800 hover:bg-gray-100 disabled:opacity-60"
                        data-testid="admin-reject-place"
                      >
                        <X className="h-4 w-4" aria-hidden /> Reject
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
