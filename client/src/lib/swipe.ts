import { useLayoutEffect, useRef, type RefObject } from 'react';

// Safari on iPhone and iPad has its own back swipe at the screen edge, but shows an empty page underneath: ours replaces it there.
const APPLE = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const EDGE = 30;
const MOUSE_EDGE = 64; // a mouse drags from the side margin only, so text on the page can still be selected
const PARALLAX = 0.3; // the page underneath starts this far off, as on iOS

/** Drag the page aside to see the previous one underneath, and let go to return to it.
    `box` holds the open page first, then the ones behind it, then the shade. `top` changes when another page is open.
    Styles are written straight to the elements: a React render on every finger move would drop frames. */
export function useSwipeBack(box: RefObject<HTMLDivElement | null>, top: number) {
  const reset = useRef(() => {});
  // Same frame as the page change, so the page never moves between the end of the drag and the real one
  useLayoutEffect(() => reset.current(), [top]);

  useLayoutEffect(() => {
    const el = box.current!, shade = el.lastElementChild as HTMLElement;
    let page: HTMLElement, under: HTMLElement;
    let state: 'idle' | 'maybe' | 'scroll' | 'drag' | 'settle' = 'idle';
    let held = false; // the browser was told to leave this touch to us
    let id = 0, x0 = 0, y0 = 0, width = 1, dir = 1, at = 0, timer = 0;
    let trail: Array<[t: number, x: number]> = [];
    let running: Animation[] = [];

    const look = (p: number): Array<[HTMLElement, Keyframe]> => [
      [page, { transform: `translate3d(${dir * p * width}px,0,0)` }],
      [under, { transform: `translate3d(${-dir * (1 - p) * PARALLAX * width}px,0,0)` }],
      [shade, { opacity: 0.18 * (1 - p) }],
    ];
    const paint = (p: number) => { at = p; for (const [node, style] of look(p)) Object.assign(node.style, style); };

    reset.current = () => {
      clearTimeout(timer);
      running.forEach((a) => a.cancel());
      running = [];
      if (state === 'drag' || state === 'settle') {
        el.classList.remove('swiping');
        for (const node of [page, under, shade]) { node.style.transform = ''; node.style.opacity = ''; }
      }
      state = 'idle';
    };

    /** Carry on from the finger's place and speed to the end (back) or to the start (stay). */
    const settle = (back: boolean, speed: number) => {
      state = 'settle';
      const from = look(at), end = back ? 1 : 0, left = Math.abs(end - at) * width;
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const duration = calm ? 1 : Math.min(380, Math.max(160, (left / Math.max(Math.abs(speed), 0.9)) * 1.6));
      paint(end);
      running = look(end).map(([node, to], i) => node.animate([from[i][1], to], { duration, easing: 'cubic-bezier(.22,.8,.3,1)' }));
      running[0].onfinish = () => {
        if (!back) return reset.current();
        history.back(); // the router then opens the page underneath and resets this
        timer = window.setTimeout(reset.current, 1500);
      };
    };

    const down = (e: PointerEvent) => {
      if (state !== 'idle') { if (state === 'drag' && e.pointerId !== id) settle(false, 0); return; }
      const t = e.target as HTMLElement;
      const [a, b] = el.children;
      const mouse = e.pointerType === 'mouse';
      if (e.pointerType === 'pen' || !e.isPrimary || e.button !== 0 || !b.classList.contains('past') || !(a.contains(t) || t.closest('header'))) return;
      if (mouse && e.clientX > MOUSE_EDGE && e.clientX < innerWidth - MOUSE_EDGE) return;
      if ((visualViewport?.scale ?? 1) > 1.01 || document.body.style.overflow === 'hidden') return; // zoomed in, or the menu is open
      if (t.closest('dialog') || t === document.activeElement && t.matches('input,textarea')) return; // photo viewer; moving the text cursor
      for (let n: HTMLElement | null = t; n && n !== a; n = n.parentElement) {
        if (n.scrollWidth > n.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return; // the tab bar scrolls sideways itself
      }
      page = a as HTMLElement; under = b as HTMLElement;
      id = e.pointerId; x0 = e.clientX; y0 = e.clientY; trail = [[e.timeStamp, x0]]; state = 'maybe';
    };

    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      // shortcut: scrolling that starts on the very edge of an iPhone has no momentum, until Safari can turn its own gesture off
      if (state === 'scroll') { window.scrollBy({ top: y0 - e.clientY, behavior: 'instant' }); y0 = e.clientY; return; }
      if (state !== 'maybe' && state !== 'drag') return;
      const dx = e.clientX - x0;
      if (state === 'maybe') {
        const far = Math.abs(dx), down = Math.abs(e.clientY - y0);
        if (down > 10 && down >= far) { state = held ? 'scroll' : 'idle'; y0 = e.clientY; return; }
        if (far < 10 || far < down * 1.3) return;
        // Back is to the right, as on every phone. Arabic pages also accept the mirrored direction of an Arabic iPhone.
        if (dx < 0 && document.documentElement.dir !== 'rtl') { state = 'idle'; return; }
        dir = Math.sign(dx); width = innerWidth; x0 += dir * 10; state = 'drag'; // not from the first touch, so the page does not jump by those 10px
        el.classList.add('swiping');
        if (e.pointerType === 'mouse') page.setPointerCapture(id); // keep following outside the window
      }
      trail.push([e.timeStamp, e.clientX]);
      while (trail.length > 2 && e.timeStamp - trail[0][0] > 90) trail.shift();
      paint(Math.min(1, Math.max(0, (dir * (e.clientX - x0)) / width)));
    };

    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      if (state === 'maybe' || state === 'scroll') state = 'idle';
      if (state !== 'drag') return;
      if (e.pointerType === 'mouse') { // letting go over a link is not a click on it
        const stop = (c: Event) => { c.preventDefault(); c.stopPropagation(); };
        addEventListener('click', stop, { capture: true, once: true });
        setTimeout(() => removeEventListener('click', stop, true));
      }
      const [t, x] = trail[0];
      const speed = (dir * (e.clientX - x)) / Math.max(16, e.timeStamp - t); // px per ms, towards back
      settle(e.type === 'pointerup' && (speed > 0.35 || (at > 0.5 && speed > -0.2)), speed);
    };

    // Keep Safari's own back and forward swipes away from both edges. That also cancels the tap, so a tap is passed on by hand.
    const touch = (e: TouchEvent) => {
      const x = e.touches[0].clientX, t = e.target as HTMLElement;
      held = e.touches.length === 1 && (x < EDGE || x > innerWidth - EDGE) && el.children[1].classList.contains('past')
        && !t.closest('input,select,textarea,video');
      if (!held) return;
      e.preventDefault();
      const from = [x, e.touches[0].clientY];
      t.addEventListener('touchend', (u) => {
        const f = u.changedTouches[0];
        if (Math.hypot(f.clientX - from[0], f.clientY - from[1]) < 10) t.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
      }, { once: true });
    };
    const own = (e: TouchEvent) => { if (state === 'drag' && e.cancelable) e.preventDefault(); };
    if (APPLE) {
      document.addEventListener('touchstart', touch, { passive: false });
      document.addEventListener('touchmove', own, { passive: false });
    }
    // A mouse would select text or pick up a photo while dragging the page
    const still = (e: Event) => { if (state === 'maybe' || state === 'drag') e.preventDefault(); };
    document.addEventListener('selectstart', still);
    document.addEventListener('dragstart', still);
    addEventListener('pointerdown', down);
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
    return () => {
      reset.current();
      document.removeEventListener('touchstart', touch);
      document.removeEventListener('touchmove', own);
      document.removeEventListener('selectstart', still);
      document.removeEventListener('dragstart', still);
      removeEventListener('pointerdown', down);
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
    };
  }, [box]);
}
