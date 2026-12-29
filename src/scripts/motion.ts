/** Entrances and small responses. Everything is visible without this file; it only adds movement. */
import { animate, inView, stagger } from 'motion';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!calm) {
  document.querySelectorAll<HTMLElement>('[data-rise]').forEach((box) => {
    if (box.getBoundingClientRect().top < innerHeight * .92) return;
    const parts = box.dataset.rise === 'each' ? [...box.children] as HTMLElement[] : [box];
    parts.forEach((e) => { e.style.opacity = '0'; });
    inView(box, () => { animate(parts, { opacity: [0, 1], y: [34, 0] }, { delay: stagger(.07), type: 'spring', stiffness: 120, damping: 21 }).then(() => parts.forEach((e) => { e.style.transform = ''; e.style.opacity = ''; })); }, { amount: .12 });
  });
  document.querySelectorAll<HTMLElement>('[data-count]').forEach((e) => {
    const to = Number(e.dataset.count);
    inView(e, () => { animate(0, to, { duration: 1.1, ease: [.2, .8, .2, 1], onUpdate: (v) => { e.textContent = String(Math.round(v)); } }); });
  });
  if (innerWidth > 620) document.querySelectorAll<HTMLElement>('.cells').forEach((t) => {
    const marks = [...t.querySelectorAll<HTMLElement>('.missing b')]; if (t.getBoundingClientRect().top < innerHeight * .7) return;
    marks.forEach((m) => { m.style.transform = 'scaleY(0)'; });
    inView(t, () => { animate(marks, { scaleY: [0, 1] }, { delay: stagger(.035, { startDelay: .25 }), type: 'spring', stiffness: 260, damping: 17 }).then(() => marks.forEach((m) => { m.style.transform = ''; })); }, { amount: .3 });
  });
}
addEventListener('pointermove', (e) => {
  const p = (e.target as Element).closest?.<HTMLElement>('.panel'); if (!p) return;
  const r = p.getBoundingClientRect(); p.style.setProperty('--mx', `${e.clientX - r.left}px`); p.style.setProperty('--my', `${e.clientY - r.top}px`);
}, { passive: true });
