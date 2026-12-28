import { Capacitor } from '@capacitor/core';

const KEYBOARD_OPEN_CLASS = 'keyboard-open';
const KEYBOARD_HEIGHT_VAR = '--keyboard-height';

const isKeyboardOpen = () => document.body.classList.contains(KEYBOARD_OPEN_CLASS);

/**
 * iOS shrinks the page while the keyboard is up, and `svh` shrinks with it. Screen-tall sections use
 * this height instead, so nothing below them moves when the keyboard opens or closes.
 */
function trackScreenHeight(): void {
  let width = 0;
  let height = 0;
  const update = () => {
    const typing = isKeyboardOpen() || isTextField(document.activeElement);
    if (typing && window.innerWidth === width && window.innerHeight < height) return;
    width = window.innerWidth;
    height = window.innerHeight;
    document.documentElement.style.setProperty('--screen-height', `${height}px`);
  };
  update();
  window.addEventListener('resize', update);
}

/** `px` is how much of the page the keyboard covers, which is 0 where the page shrinks to make room. */
function setKeyboardHeight(px: number, open = px > 0): void {
  document.documentElement.style.setProperty(KEYBOARD_HEIGHT_VAR, `${Math.max(0, Math.round(px))}px`);
  document.documentElement.classList.toggle(KEYBOARD_OPEN_CLASS, open);
  document.body.classList.toggle(KEYBOARD_OPEN_CLASS, open);
}

function clearKeyboardHeight(): void {
  setKeyboardHeight(0);
}

function isTextField(el: Element | null): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  return (
    tag === 'INPUT'
    || tag === 'TEXTAREA'
    || tag === 'SELECT'
    || el.isContentEditable
    || el.getAttribute('role') === 'textbox'
    || el.getAttribute('role') === 'searchbox'
  );
}

function onTextFieldFocus(handler: (field: HTMLElement) => void): void {
  document.addEventListener(
    'focusin',
    (event) => {
      if (!(event.target instanceof HTMLElement) || !isTextField(event.target)) return;
      handler(event.target);
    },
    true,
  );
}

/** Null when the field sits in a fixed layer, such as a sheet: scrolling the page behind it wouldn't move it. */
function nearestScroller(el: HTMLElement): HTMLElement | Window | null {
  let parent = el.parentElement;
  while (parent && parent !== document.body) {
    const style = window.getComputedStyle(parent);
    const canScroll = /(auto|scroll|overlay)/.test(style.overflowY);
    if (canScroll && parent.scrollHeight > parent.clientHeight + 8) {
      return parent;
    }
    if (style.position === 'fixed') return null;
    parent = parent.parentElement;
  }
  return window;
}

/** How many layout pixels the keyboard covers at the bottom. Prefer visualViewport; fall back to the CSS var. */
function visibleKeyboardCover(reportedHeight = 0): number {
  const vv = window.visualViewport;
  const fromViewport = vv ? Math.max(0, window.innerHeight - (vv.offsetTop + vv.height)) : 0;
  if (fromViewport > 60) return fromViewport;
  const css = Number.parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue(KEYBOARD_HEIGHT_VAR),
  ) || 0;
  return Math.max(fromViewport, css, reportedHeight > 60 ? reportedHeight : 0);
}

/** Keep the focused field visible above the keyboard. */
function revealFocusedField(keyboardHeight = 0): void {
  const el = document.activeElement;
  if (!isTextField(el)) return;

  const run = () => {
    if (document.activeElement !== el) return;
    const rect = el.getBoundingClientRect();
    // Keep the field's label in view too.
    const label = (el as HTMLInputElement).labels?.[0]?.getBoundingClientRect();
    const top = Math.min(rect.top, label?.top ?? rect.top);
    const cover = visibleKeyboardCover(keyboardHeight);
    const bottomLimit = window.innerHeight - cover - 20;
    const topLimit = 12;
    if (rect.bottom <= bottomLimit && top >= topLimit) return;

    const overflowBottom = rect.bottom - bottomLimit;
    const overflowTop = topLimit - top;
    const delta = overflowBottom > 0 ? overflowBottom + 28 : -(overflowTop + 16);
    const scroller = nearestScroller(el);
    scroller?.scrollBy({ top: delta, left: 0, behavior: 'smooth' });
  };

  // Two frames: the caller often just set --keyboard-height / .keyboard-open.
  // One rAF can still read the pre-keyboard layout; the 280ms/350ms retries
  // then correct after the keyboard finishes, but the first scroll should not
  // run against stale geometry.
  requestAnimationFrame(() => requestAnimationFrame(run));
}

async function initKeyboardHandling(): Promise<void> {
  const { Keyboard, KeyboardResize } = await import('@capacitor/keyboard');

  // Native resizes the WKWebView on iOS. Android uses body. "ionic" is a no-op without <ion-app>.
  const isIos = Capacitor.getPlatform() === 'ios';
  const mode = isIos ? KeyboardResize.Native : KeyboardResize.Body;
  await Keyboard.setResizeMode({ mode });
  await Keyboard.setAccessoryBarVisible({ isVisible: true });
  await Keyboard.setScroll({ isDisabled: false });

  // iOS shrinks the page by the keyboard's height, so none of what's left is covered.
  const coveredBy = (keyboardHeight: number) => (isIos ? 0 : keyboardHeight);
  let pageScroll: number | null = null;

  await Keyboard.addListener('keyboardWillShow', (info) => {
    const covered = coveredBy(info.keyboardHeight);
    // iOS can still move the page behind an open sheet, so remember where it was.
    if (pageScroll === null && document.activeElement?.closest('[role="dialog"]')) pageScroll = window.scrollY;
    setKeyboardHeight(covered, true);
    if (!isIos) revealFocusedField(covered);
  });
  await Keyboard.addListener('keyboardDidShow', (info) => {
    const covered = coveredBy(info.keyboardHeight);
    setKeyboardHeight(covered, true);
    revealFocusedField(covered);
    window.setTimeout(() => revealFocusedField(covered), 280);
  });
  await Keyboard.addListener('keyboardWillHide', () => {
    clearKeyboardHeight();
  });
  await Keyboard.addListener('keyboardDidHide', () => {
    clearKeyboardHeight();
    if (pageScroll !== null) window.scrollTo(0, pageScroll);
    pageScroll = null;
  });

  onTextFieldFocus(() => {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(KEYBOARD_HEIGHT_VAR);
    const height = Number.parseFloat(raw) || 0;
    if (height > 0 || document.body.classList.contains(KEYBOARD_OPEN_CLASS)) {
      revealFocusedField(height);
    } else {
      window.setTimeout(() => {
        const cover = visibleKeyboardCover(0);
        if (cover > 0 || document.body.classList.contains(KEYBOARD_OPEN_CLASS)) {
          revealFocusedField(cover);
        }
      }, 350);
    }
  });
}

function initBrowserKeyboardHandling(): void {
  if (typeof window === 'undefined' || !window.visualViewport) return;

  const onViewport = () => {
    const covered = Math.max(0, window.innerHeight - window.visualViewport!.height - window.visualViewport!.offsetTop);
    setKeyboardHeight(covered > 80 ? covered : 0);
    if (covered > 80) revealFocusedField(covered);
  };
  window.visualViewport.addEventListener('resize', onViewport);
  window.visualViewport.addEventListener('scroll', onViewport);

  // Only scroll the field when a soft keyboard is actually covering the viewport.
  onTextFieldFocus(() => {
    const covered = visibleKeyboardCover(0);
    if (covered > 80) {
      revealFocusedField(covered);
      return;
    }
    window.setTimeout(() => {
      const later = visibleKeyboardCover(0);
      if (later > 80) revealFocusedField(later);
    }, 350);
  });
}

export async function initNativeApp(): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    initBrowserKeyboardHandling();
    return;
  }

  trackScreenHeight();

  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setStyle({ style: Style.Light });
    await StatusBar.setBackgroundColor({ color: '#ffc81e' });
  } catch {
    // Optional plugin
  }

  try {
    await initKeyboardHandling();
  } catch {
    // Optional plugin
  }
}
