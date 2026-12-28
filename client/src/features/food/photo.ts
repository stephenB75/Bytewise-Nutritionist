import { authFetch } from '@/lib/queryClient';
import { toJpeg } from '@/utils/resizeImage';
import { nutrients, type Food } from './food';

const FAILED = "That photo couldn't be read. Try again, or search for the food instead.";

/** Asks the server which foods a photo shows. The photo isn't stored. */
export async function foodsFromPhoto(file: File): Promise<Food[]> {
  const response = await authFetch('/api/ai/analyze-photo', {
    method: 'POST',
    headers: { 'Content-Type': 'image/jpeg' },
    body: await toJpeg(file),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) throw new Error(body?.message || FAILED);
  return (body.foods ?? []).map((item: any, index: number) => ({
    id: `photo-${index}-${item.name}`,
    name: item.name,
    portion: item.portion || `${item.estimatedGrams} g`,
    nutrients: nutrients(item),
  }));
}
