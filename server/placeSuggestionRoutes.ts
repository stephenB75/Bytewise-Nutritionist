import type { Express, Response } from 'express';
import { z } from 'zod';
import { isAuthenticated, supabaseAdmin } from './supabaseAuth';

const MAX_PENDING_PER_USER = 10;

/** Admins are the accounts listed in ADMIN_EMAILS (comma separated). */
export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const admins = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  return admins.includes(email.trim().toLowerCase());
}

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().transform((value) => value || null);

const suggestionSchema = z.object({
  name: z.string().trim().min(2).max(120),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().regex(/^[A-Za-z]{2}$/, 'Use the 2-letter state code').transform((value) => value.toUpperCase()),
  cuisine: optionalText(60),
  address: optionalText(200),
  website: z
    .string()
    .trim()
    .max(300)
    .optional()
    .transform((value) => value || null)
    .refine((value) => !value || /^https?:\/\/\S+$/i.test(value), 'Website must start with http:// or https://'),
  popularItems: optionalText(500),
});

const reviewSchema = z.object({
  status: z.enum(['approved', 'rejected']),
  note: optionalText(300),
});

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

const PUBLIC_COLUMNS = 'id, name, city, state, cuisine, popular_items';

function toClient(row: any) {
  return {
    id: row.id,
    name: row.name,
    city: row.city,
    state: row.state,
    cuisine: row.cuisine,
    address: row.address,
    website: row.website,
    popularItems: row.popular_items,
    status: row.status,
    reviewNote: row.review_note,
    reviewedAt: row.reviewed_at,
    createdAt: row.created_at,
  };
}

export function requireAdmin(req: any, res: Response, next: () => void) {
  if (!isAdminEmail(req.user?.email)) return res.status(403).json({ message: 'Admins only' });
  next();
}

export function registerPlaceSuggestionRoutes(app: Express) {
  app.get('/api/place-suggestions/approved', async (_req, res: Response) => {
    try {
      const { data, error } = await supabaseAdmin
        .from('place_suggestions')
        .select(PUBLIC_COLUMNS)
        .eq('status', 'approved')
        .order('name');
      if (error) throw error;
      res.json((data || []).map(toClient));
    } catch (error: any) {
      console.error('❌ Failed to load approved places:', error?.message || error);
      res.status(500).json({ message: 'Failed to load community places' });
    }
  });

  app.get('/api/place-suggestions/mine', isAuthenticated, async (req: any, res: Response) => {
    try {
      const { data, error } = await supabaseAdmin
        .from('place_suggestions')
        .select('*')
        .eq('user_id', req.user.id)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      res.json((data || []).map(toClient));
    } catch (error: any) {
      console.error('❌ Failed to load place suggestions:', error?.message || error);
      res.status(500).json({ message: 'Failed to load your suggestions' });
    }
  });

  app.post('/api/place-suggestions', isAuthenticated, async (req: any, res: Response) => {
    const parsed = suggestionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid suggestion' });
    }
    const suggestion = parsed.data;

    try {
      const { count, error: countError } = await supabaseAdmin
        .from('place_suggestions')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', req.user.id)
        .eq('status', 'pending');
      if (countError) throw countError;
      if ((count || 0) >= MAX_PENDING_PER_USER) {
        return res.status(429).json({ message: 'You have several suggestions waiting for review. Try again once they are reviewed.' });
      }

      const { data: existing, error: existingError } = await supabaseAdmin
        .from('place_suggestions')
        .select('id, status')
        .ilike('name', escapeLike(suggestion.name))
        .ilike('city', escapeLike(suggestion.city))
        .eq('state', suggestion.state)
        .in('status', ['pending', 'approved'])
        .limit(1);
      if (existingError) throw existingError;
      if (existing?.length) {
        return res.status(409).json({
          message: existing[0].status === 'approved'
            ? 'That place has already been added.'
            : 'That place has already been suggested and is waiting for review.',
        });
      }

      const { data, error } = await supabaseAdmin
        .from('place_suggestions')
        .insert({
          user_id: req.user.id,
          name: suggestion.name,
          city: suggestion.city,
          state: suggestion.state,
          cuisine: suggestion.cuisine,
          address: suggestion.address,
          website: suggestion.website,
          popular_items: suggestion.popularItems,
        })
        .select('*')
        .single();
      if (error) throw error;
      res.status(201).json(toClient(data));
    } catch (error: any) {
      console.error('❌ Failed to save place suggestion:', error?.message || error);
      res.status(500).json({ message: 'Failed to save your suggestion' });
    }
  });

  app.get('/api/admin/status', isAuthenticated, (req: any, res: Response) => {
    res.json({ isAdmin: isAdminEmail(req.user?.email) });
  });

  app.get('/api/admin/place-suggestions', isAuthenticated, requireAdmin, async (req: any, res: Response) => {
    const status = ['pending', 'approved', 'rejected'].includes(req.query.status) ? req.query.status : 'pending';
    try {
      const { data, error } = await supabaseAdmin
        .from('place_suggestions')
        .select('*')
        .eq('status', status)
        .order('created_at', { ascending: status === 'pending' })
        .limit(200);
      if (error) throw error;
      res.json((data || []).map(toClient));
    } catch (error: any) {
      console.error('❌ Failed to load place suggestions for review:', error?.message || error);
      res.status(500).json({ message: 'Failed to load suggestions' });
    }
  });

  app.patch('/api/admin/place-suggestions/:id', isAuthenticated, requireAdmin, async (req: any, res: Response) => {
    const parsed = reviewSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: 'Invalid review' });

    try {
      const { data, error } = await supabaseAdmin
        .from('place_suggestions')
        .update({
          status: parsed.data.status,
          review_note: parsed.data.note,
          reviewed_by: req.user.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', req.params.id)
        .select('*')
        .maybeSingle();
      if (error) throw error;
      if (!data) return res.status(404).json({ message: 'Suggestion not found' });
      res.json(toClient(data));
    } catch (error: any) {
      console.error('❌ Failed to review place suggestion:', error?.message || error);
      res.status(500).json({ message: 'Failed to save the review' });
    }
  });
}
