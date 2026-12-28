import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';

const ROTATION_MS = 8000;

type Photo = { src: string; food: string; message: string; position?: string };

/** Only foods we'd encourage people to eat. `position` is the part to keep in view on a narrow phone. */
const PHOTOS: Photo[] = [
  { src: new URL('@assets/apple-3313209_1920_1753859530078-BJW4vFlt.jpg', import.meta.url).href, food: 'Apple', message: 'Reach for some fruit' },
  { src: new URL('@assets/blueberry-3357568_1280_1755903678475.jpg', import.meta.url).href, food: 'Blueberries', message: 'Reach for some fruit' },
  { src: new URL('@assets/new-years-eve-518032_1920_1753859794689-DPPW0W6m.jpg', import.meta.url).href, food: 'Grilled salmon and salad', message: 'Put fish on your plate' },
  { src: new URL('@assets/vegetable-2924245_1920_1753859477807-CZELXr6Z.jpg', import.meta.url).href, food: 'Savoy cabbage', message: 'Fill up on vegetables' },
  { src: new URL('@assets/mango-2360551_1280_1755903678481.jpg', import.meta.url).href, food: 'Mango', message: 'Reach for some fruit', position: '35%' },
  { src: new URL('@assets/oatmeal-1839515_1920_1753859530080-Cf--RV4v.jpg', import.meta.url).href, food: 'Oatmeal with strawberries', message: 'Start with whole grains' },
  { src: new URL('@assets/tomatoes-1238255_1920_1753859477803-BBxmQtT1.jpg', import.meta.url).href, food: 'Tomatoes', message: 'Fill up on vegetables' },
  { src: new URL('@assets/pistachios-3223610_1280_1755903678482.jpg', import.meta.url).href, food: 'Pistachios', message: 'Snack on a few nuts' },
  { src: new URL('@assets/cherries-1845053_1280_1755903678472.jpg', import.meta.url).href, food: 'Cherries', message: 'Reach for some fruit' },
  { src: new URL('@assets/bread-1836411_1280_1755903678472.jpg', import.meta.url).href, food: 'Egg on toast', message: 'Make time for breakfast' },
  { src: new URL('@assets/plums-1898196_1920_1753859477809-C44a7c3I.jpg', import.meta.url).href, food: 'Plums', message: 'Reach for some fruit' },
  { src: new URL('@assets/noodles-2150181_1280_1755903678477.jpg', import.meta.url).href, food: 'Tomatoes, basil and fresh pasta', message: 'Cook something fresh', position: '22%' },
  { src: new URL('@assets/strawberries-823782_1280_1755903678482.jpg', import.meta.url).href, food: 'Strawberries', message: 'Reach for some fruit' },
  { src: new URL('@assets/sushi-5885530_1280_1755903678470.jpg', import.meta.url).href, food: 'Sushi', message: 'Put fish on your plate' },
  { src: new URL('@assets/pomegranates-7859172_1280_1755903678476.jpg', import.meta.url).href, food: 'Pomegranates', message: 'Reach for some fruit' },
  { src: new URL('@assets/blueberries-9450130_1920_1753859477806-DQeN0M4j.jpg', import.meta.url).href, food: 'Blueberries', message: 'Reach for some fruit' },
  { src: new URL('@assets/grapes-2032838_1920_1753859477808-CXmP7soY.jpg', import.meta.url).href, food: 'Grapes', message: 'Reach for some fruit' },
  { src: new URL('@assets/strawberry-7224875_1920_1753859477810-CXpGW8lN.jpg', import.meta.url).href, food: 'Strawberries', message: 'Reach for some fruit' },
  { src: new URL('@assets/mango-1534061_1920_1753859530079-BEyrLl3D.jpg', import.meta.url).href, food: 'Mango', message: 'Reach for some fruit' },
];

// Shared by every screen, so moving between them always brings a new photo.
let nextPhoto = Math.floor(Math.random() * PHOTOS.length);
const takeNext = () => {
  nextPhoto = (nextPhoto + 1) % PHOTOS.length;
  return PHOTOS[nextPhoto];
};

/** A full-screen food photo that opens a screen. The screen's own content follows underneath. */
export function FoodPhoto({ action, onAction }: { action: string; onAction: () => void }) {
  const [photo, setPhoto] = useState(takeNext);
  const [previous, setPrevious] = useState<Photo | null>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let current = true;
    const timer = window.setTimeout(() => {
      const next = takeNext();
      const image = new Image();
      // Change only once the new photo is ready, so there's never a blank screen.
      image.onload = () => {
        if (!current) return;
        setPrevious(photo);
        setPhoto(next);
      };
      // Offline, keep this photo and try again later.
      image.onerror = () => current && setPhoto({ ...photo });
      image.src = next.src;
    }, ROTATION_MS);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [photo]);

  return (
    <section className="relative h-[var(--screen-height,100svh)] min-h-[26rem] overflow-hidden bg-ink text-white" data-testid="food-photo" aria-label="Food idea">
      {previous && <Picture key={`previous-${previous.src}`} photo={previous} />}
      <Picture key={photo.src} photo={photo} fade={!!previous} />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 via-40% to-black/30" aria-hidden />
      {/* An iPhone Duo keeps its black clock at one side. Other phones held sideways have equal space on both. */}
      <div className="absolute inset-y-0 right-0 w-[max(0px,calc(env(safe-area-inset-right,0px)-env(safe-area-inset-left,0px)))] bg-brand" aria-hidden />
      <div className="safe-x absolute inset-x-0 bottom-0">
        <div className="mx-auto w-full max-w-3xl px-5 pb-[calc(var(--nav-height)+2.25rem)] min-[880px]:max-w-5xl">
          <p className="text-base font-semibold">{photo.food}</p>
          <p className="font-display mt-2 max-w-[9em] text-[3.5rem] font-bold leading-[0.9] tracking-[-0.03em] sm:text-7xl">{photo.message}</p>
          <button
            type="button"
            onClick={onAction}
            className="mt-6 inline-flex h-12 items-center gap-2 rounded-xl bg-brand px-5 text-base font-semibold text-ink active:scale-[0.98]"
            data-testid="button-see-content"
          >
            {action} <ChevronDown className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </div>
    </section>
  );
}

function Picture({ photo, fade = false }: { photo: Photo; fade?: boolean }) {
  return (
    <img
      src={photo.src}
      alt=""
      decoding="async"
      className={`absolute inset-0 h-full w-full object-cover ${fade ? 'animate-in fade-in duration-700' : ''}`}
      style={{ objectPosition: photo.position && `${photo.position} center` }}
    />
  );
}
