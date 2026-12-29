/** Tabs: arrow keys, Home and End, links that open a tab, and a marker that slides to the open one. */
import { animate } from 'motion';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export function slide(list: HTMLElement, to: HTMLElement) {
  list.style.setProperty('--x', `${to.offsetLeft}px`); list.style.setProperty('--y', `${to.offsetTop}px`); list.style.setProperty('--w', `${to.offsetWidth}px`); list.style.setProperty('--h', `${to.offsetHeight}px`);
  list.classList.add('live');
}
document.querySelectorAll<HTMLElement>('[data-tablist]').forEach((list) => {
  const tabs = [...list.querySelectorAll<HTMLElement>('[role=tab]')], panel = (t: HTMLElement) => document.getElementById(t.getAttribute('aria-controls')!)!;
  let open = tabs.find((t) => t.getAttribute('aria-selected') === 'true') ?? tabs[0];
  const pick = (t: HTMLElement, how: 'load' | 'user') => {
    const dir = tabs.indexOf(t) >= tabs.indexOf(open) ? 1 : -1, same = t === open; open = t;
    tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; panel(x).hidden = !on; });
    slide(list, t);
    if (list.scrollWidth > list.clientWidth) list.scrollTo({ left: t.offsetLeft - 40, behavior: how === 'user' && !calm ? 'smooth' : 'instant' });
    if (how === 'user' && !same && !calm) animate(panel(t), { opacity: [0, 1], x: [26 * dir, 0] }, { duration: .38, ease: [.2, .8, .2, 1] }).then(() => { panel(t).style.transform = ''; });
  };
  tabs.forEach((t, k) => {
    const p = panel(t); p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', t.id);
    t.addEventListener('click', () => { pick(t, 'user'); history.replaceState(null, '', `${location.pathname}${location.search}#${p.id}`); });
    t.addEventListener('keydown', (e) => { const to = { ArrowRight: k + 1, ArrowDown: k + 1, ArrowLeft: k - 1, ArrowUp: k - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (to === undefined) return; e.preventDefault(); const n = tabs[(to + tabs.length) % tabs.length]; n.focus(); pick(n, 'user'); });
  });
  const fromLink = () => {
    const goal = location.hash.length > 1 ? document.getElementById(location.hash.slice(1)) : null, t = goal && tabs.find((x) => panel(x) === goal || panel(x).contains(goal));
    if (!t) return false; pick(t, 'load'); if (panel(t) !== goal) requestAnimationFrame(() => goal!.scrollIntoView({ block: 'center' })); return true;
  };
  if (!fromLink()) pick(open, 'load');
  addEventListener('hashchange', fromLink);
  new ResizeObserver(() => slide(list, open)).observe(list); document.fonts.ready.then(() => slide(list, open));
});
document.querySelectorAll<HTMLElement>('.tabs').forEach((t) => { const more = () => t.classList.toggle('more', t.scrollWidth - t.clientWidth - t.scrollLeft > 8); t.addEventListener('scroll', more, { passive: true }); new ResizeObserver(more).observe(t); more(); });
/** The bar under the header on the home page: shows which section is on screen. */
const spy = document.querySelector<HTMLElement>('[data-spy]');
if (spy) {
  const links = [...spy.querySelectorAll<HTMLAnchorElement>('a')], parts = links.map((a) => document.querySelector<HTMLElement>(a.hash)!);
  let now = -1;
  const look = () => {
    let k = 0; parts.forEach((p, i) => { if (p.getBoundingClientRect().top < innerHeight * .42) k = i; });
    if (k === now) return; now = k;
    links.forEach((a, i) => (i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    slide(spy, links[k]); if (spy.scrollWidth > spy.clientWidth) spy.scrollTo({ left: links[k].offsetLeft - 40, behavior: 'smooth' });
  };
  addEventListener('scroll', look, { passive: true }); new ResizeObserver(() => { now = -1; look(); }).observe(spy); document.fonts.ready.then(() => { now = -1; look(); });
}
