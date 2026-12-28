import type { Express, Response } from 'express';
import { isAuthenticated, supabaseAdmin } from './supabaseAuth';
import { supabaseStorageService } from './supabaseStorage';

const BUCKET = supabaseStorageService.bucketName;

/** Uploaded files aren't covered by the database cascade, so they are found and removed separately. */
async function deleteUploadedFiles(userId: string) {
  const folder = `avatars/${userId}`;
  const [tracked, listed] = await Promise.all([
    supabaseAdmin.from('user_photos').select('storage_path').eq('user_id', userId),
    supabaseAdmin.storage.from(BUCKET).list(folder, { limit: 1000 }),
  ]);
  if (tracked.error) throw tracked.error;
  if (listed.error) throw listed.error;
  const paths = Array.from(new Set([
    ...(tracked.data ?? []).map((row) => row.storage_path as string),
    ...(listed.data ?? []).map((file) => `${folder}/${file.name}`),
  ].filter(Boolean)));
  if (paths.length === 0) return;
  const { error } = await supabaseAdmin.storage.from(BUCKET).remove(paths);
  if (error) throw error;
}

export function registerAccountRoutes(app: Express) {
  /**
   * Deletes the caller's login. Every table that holds a person's data references it with
   * ON DELETE CASCADE, so meals, fasts, friends, photos and tokens go in the same transaction.
   */
  app.delete('/api/user/account', isAuthenticated, async (req: any, res: Response) => {
    if (req.body?.confirm !== 'DELETE') {
      return res.status(400).json({ message: 'Type DELETE to confirm.' });
    }
    const userId: string = req.user.id;
    try {
      // Files first: once the account is gone there is no signed-in person left to try again.
      await deleteUploadedFiles(userId);
      const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
      if (error) throw error;
      res.json({ success: true });
    } catch (error: any) {
      console.error('Account deletion failed:', error?.message || error);
      res.status(500).json({ message: "Your account couldn't be deleted. Please try again." });
    }
  });
}
