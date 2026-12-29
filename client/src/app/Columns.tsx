import { Children, isValidElement, useCallback, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { WIDE_SCREEN } from '@/app/wideScreen';

const GAP = 24;
/** Cards stay where they are unless moving them evens out the two sides by at least this much. */
const WORTH_MOVING = 64;

const wideScreen = () => window.matchMedia(WIDE_SCREEN);
const watchWidth = (changed: () => void) => {
  const query = wideScreen();
  query.addEventListener('change', changed);
  return () => query.removeEventListener('change', changed);
};

/** Whether the screen has room for two columns, as on a phone turned sideways. */
export const useWideScreen = () => useSyncExternalStore(watchWidth, () => wideScreen().matches);

type Side = 0 | 1;

const difference = (sides: Side[], heights: number[]) =>
  Math.abs(sides.reduce<number>((sum, side, index) => sum + (heights[index] ? (side ? -1 : 1) * (heights[index] + GAP) : 0), 0));

/** Tries every way to share the cards out. The first card stays top left, and near ties go to the one that reads most in order. */
function balance(heights: number[]): Side[] {
  let best: Side[] = heights.map(() => 0);
  let bestCost = Infinity;
  for (let choice = 0; choice < 2 ** Math.max(0, heights.length - 1); choice++) {
    const sides = heights.map((_, index): Side => (index > 0 && (choice >> (index - 1)) & 1 ? 1 : 0));
    const filled = [0, 0];
    const tops = heights.map((height, index) => {
      const top = filled[sides[index]];
      if (height) filled[sides[index]] += height + GAP;
      return top;
    });
    let outOfOrder = 0;
    tops.forEach((top, index) => tops.slice(index + 1).forEach((later) => { outOfOrder += Math.max(0, top - later); }));
    const cost = Math.abs(filled[0] - filled[1]) + outOfOrder * 0.05;
    if (cost < bestCost) {
      best = sides;
      bestCost = cost;
    }
  }
  return best;
}

/**
 * One column on an upright phone. On a wide screen the cards are measured and shared between two columns
 * so both sides end at about the same height. Cards are only moved by CSS, so they keep what's typed or open in them.
 */
export function Columns({ children }: { children: ReactNode }) {
  const wide = useWideScreen();
  const cards = Children.toArray(children);
  const keys = cards.map((card, index) => (isValidElement(card) && card.key != null ? String(card.key) : String(index))).join('|');
  const grid = useRef<HTMLDivElement>(null);
  // Once someone taps a card, opening or closing it mustn't send cards to the other side.
  const settled = useRef(false);
  const [layout, setLayout] = useState<{ keys: string; heights: number[]; sides: Side[] }>({ keys: '', heights: [], sides: [] });

  const measure = useCallback(() => {
    const heights = Array.from(grid.current?.children ?? [], (card) => Math.ceil(card.getBoundingClientRect().height));
    setLayout((current) => {
      const sameCards = current.keys === keys && current.sides.length === heights.length;
      if (sameCards && heights.every((height, index) => height === current.heights[index])) return current;
      if (sameCards && settled.current) return { ...current, heights };
      const sides = balance(heights);
      const keep = sameCards && difference(current.sides, heights) - difference(sides, heights) < WORTH_MOVING;
      return { keys, heights, sides: keep ? current.sides : sides };
    });
  }, [keys]);

  useLayoutEffect(() => {
    if (!wide || !grid.current) return;
    settled.current = false;
    measure();
    const observer = new ResizeObserver(measure);
    Array.from(grid.current.children).forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [wide, measure]);

  return (
    <div ref={grid} className="card-columns" onPointerDownCapture={() => { settled.current = true; }}>
      {cards.map((card, index) => {
        const height = layout.heights[index] ?? 0;
        return (
          <div
            key={isValidElement(card) && card.key != null ? card.key : index}
            className="min-w-0 empty:hidden"
            style={wide ? { gridColumn: (layout.sides[index] ?? 0) + 1, gridRow: `span ${height ? height + GAP : 1}` } : undefined}
          >
            {card}
          </div>
        );
      })}
    </div>
  );
}
