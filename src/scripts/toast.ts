/** One short message at the bottom of the screen, read out by screen readers. */
let timer = 0;
export function toast(text: string) {
  const t = document.querySelector<HTMLElement>('.toast'); if (!t) return;
  t.textContent = text; void t.offsetWidth; t.classList.add('on'); clearTimeout(timer); timer = window.setTimeout(() => t.classList.remove('on'), 2600);
}
/** Runs a button's job with a spinner, then a short green tick state. */
export async function work(b: HTMLButtonElement, job: () => Promise<string | void>) {
  if (b.getAttribute('aria-busy') === 'true') return;
  b.setAttribute('aria-busy', 'true');
  try { const said = await job(); if (said) toast(said); b.classList.add('did'); setTimeout(() => b.classList.remove('did'), 1500); } finally { b.removeAttribute('aria-busy'); }
}
