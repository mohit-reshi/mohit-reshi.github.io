import { $, on, type Cleanup, type Init } from './util';

/** Phones: the header slides away while you scroll down and returns as soon as you scroll up, reach the top or focus it. */
export const initHeadroom: Init = () => {
  const header = $('.site-header');
  if (!header) return;
  const small = matchMedia('(max-width: 52rem)');
  const root = document.documentElement;
  let last = window.scrollY;
  const show = () => root.classList.remove('header-away');
  const off: Cleanup[] = [
    on(window, 'scroll', () => {
      // iOS reports positions past both ends while the page bounces: ignore that part
      const y = Math.min(Math.max(0, window.scrollY), root.scrollHeight - innerHeight);
      if (!small.matches || y <= header.offsetHeight) { last = y; show(); return; }
      if (Math.abs(y - last) < 8) return;
      if (y > last && !header.contains(document.activeElement)) root.classList.add('header-away'); else if (y < last) show();
      last = y;
    }, { passive: true }),
    on(header, 'focusin', show),
    on(small, 'change', show),
  ];
  return () => { off.forEach((f) => f()); show(); };
};
