/** Cards lean toward the pointer, so the light behind them moves inside the holes. */
export function mountCards() {
  if (matchMedia('(prefers-reduced-motion: reduce), (hover: none)').matches) return;
  document.querySelectorAll<HTMLElement>('.card3d:not([data-live])').forEach((card) => {
    card.dataset.live = '';
    const host = card.closest<HTMLElement>('[data-tilt]') ?? card, tilt = card.querySelector<HTMLElement>('.tilt')!, sheen = card.querySelector('.sheen')!;
    const rest = [9, -15], now = [...rest]; let want = [...rest], raf = 0;
    const step = () => {
      let far = 0;
      for (const a of [0, 1]) { now[a] += (want[a] - now[a]) * .11; far += Math.abs(want[a] - now[a]); }
      tilt.style.setProperty('--rx', `${now[0].toFixed(2)}deg`); tilt.style.setProperty('--ry', `${now[1].toFixed(2)}deg`);
      sheen.setAttribute('gradientTransform', `translate(${((now[1] + 15) * 15).toFixed(1)} ${((now[0] - 9) * -9).toFixed(1)})`);
      raf = far > .02 ? requestAnimationFrame(step) : 0;
    };
    const go = () => { raf ||= requestAnimationFrame(step); };
    host.addEventListener('pointermove', (e) => { const r = card.getBoundingClientRect(); want = [Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - 1)) * -13, Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1)) * 19]; go(); });
    host.addEventListener('pointerleave', () => { want = [...rest]; go(); });
  });
}
