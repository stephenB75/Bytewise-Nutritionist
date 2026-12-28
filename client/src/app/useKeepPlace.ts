import { useEffect, type RefObject } from 'react';

/**
 * Opening, closing or turning a phone changes the width, which moves everything on the page.
 * This puts whatever was at the top of the screen back there.
 */
export function useKeepPlace(content: RefObject<HTMLElement>) {
  useEffect(() => {
    let width = window.innerWidth;
    let settling = 0;
    // Where the page was put back to, until the person scrolls away from it.
    let restoredTo = -1;
    let anchor: { element: Element; top: number } | null = null;

    const remember = () => {
      // Behind an open sheet, only iOS moves the page.
      if (document.querySelector('[role="dialog"]')) return;
      if (settling || window.innerWidth !== width || Math.abs(window.scrollY - restoredTo) < 2) return;
      restoredTo = -1;
      anchor = null;
      const top = content.current?.getBoundingClientRect().top ?? 0;
      // Still on the photo, which fills the screen at any size.
      if (top > window.innerHeight / 2) return;
      const element = Array.from(content.current?.querySelectorAll('header, section, li') ?? [])
        .find((candidate) => candidate.getBoundingClientRect().bottom > 40);
      if (element) anchor = { element, top: element.getBoundingClientRect().top };
    };
    const restore = () => {
      if (!settling) return;
      if (!anchor) window.scrollTo(0, 0);
      else if (anchor.element.isConnected) window.scrollBy(0, anchor.element.getBoundingClientRect().top - anchor.top);
    };
    const finish = () => {
      window.clearTimeout(settling);
      settling = 0;
      width = window.innerWidth;
    };
    const onResize = () => {
      if (window.innerWidth === width && !settling) return;
      width = window.innerWidth;
      window.clearTimeout(settling);
      // Cards redraw and iOS can lay the page out again for a moment afterwards.
      settling = window.setTimeout(() => {
        restore();
        restoredTo = window.scrollY;
        finish();
      }, 1200);
      requestAnimationFrame(restore);
    };

    let scrolled = 0;
    const onScroll = () => {
      window.clearTimeout(scrolled);
      scrolled = window.setTimeout(remember, 120);
    };
    // The person's own scroll wins.
    const onTouch = () => settling && finish();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('touchmove', onTouch, { passive: true });
    window.addEventListener('wheel', onTouch, { passive: true });
    return () => {
      window.clearTimeout(settling);
      window.clearTimeout(scrolled);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('touchmove', onTouch);
      window.removeEventListener('wheel', onTouch);
    };
  }, [content]);
}
