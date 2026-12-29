/** Draws a 1200x630 result card in the browser and shares or downloads it. */
export async function shareCard(s: { name: string; n: number; v: string[] }): Promise<string> {
  await document.fonts.ready;
  const c = document.createElement('canvas'); c.width = 1200; c.height = 630; const x = c.getContext('2d')!;
  x.fillStyle = '#090a20'; x.fillRect(0, 0, 1200, 630);
  x.fillStyle = '#f6f5ff'; x.textBaseline = 'alphabetic';
  let size = 78; const line = `${s.name}`; const d = '"Mona Sans Variable", sans-serif', b = '"Mona Sans Variable", sans-serif';
  do { x.font = `650 ${size}px ${d}`; size -= 2; } while (x.measureText(line).width > 1060);
  x.fillText(line, 70, 140);
  x.font = `650 58px ${d}`; x.fillStyle = '#ff8238'; x.fillText(`leaves out ${s.n} of 10`, 70, 214);
  x.fillStyle = '#f0effb'; x.beginPath(); x.roundRect(70, 262, 1060, 196, 14); x.fill();
  s.v.forEach((v, i) => {
    const px = 110 + i * 101; x.beginPath(); x.roundRect(px, 290, 50, 140, 25);
    if (v === 'missing') { x.fillStyle = '#090a20'; x.fill(); x.lineWidth = 5; x.strokeStyle = '#ff8238'; x.stroke(); }
    else if (v === 'partial') { x.lineWidth = 4; x.strokeStyle = '#a5abf8'; x.stroke(); x.save(); x.clip(); x.fillStyle = '#a5abf8'; x.fillRect(px, 360, 50, 80); x.restore(); }
    else { x.fillStyle = '#a5abf8'; x.fill(); }
  });
  x.fillStyle = '#f6f5ff'; x.font = `500 30px ${b}`; x.fillText('RBI points missing from its credit card terms (MITC)', 70, 522);
  x.fillStyle = '#b0b4e0'; x.font = `500 26px ${b}`; x.fillText(`Lacuna  ${location.host}`, 70, 572);
  const blob = await new Promise<Blob>((r) => c.toBlob((z) => r(z!), 'image/png'));
  const file = new File([blob], `lacuna-${s.name.toLowerCase().replace(/\W+/g, '-')}.png`, { type: 'image/png' });
  const data = { files: [file], text: `${s.name}’s card terms leave out ${s.n} of 10 RBI points. ${location.href}` };
  if (navigator.canShare?.(data) && matchMedia('(pointer: coarse)').matches) { try { await navigator.share(data); return 'Shared'; } catch { return 'Not shared'; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return 'Image saved to your downloads';
}
