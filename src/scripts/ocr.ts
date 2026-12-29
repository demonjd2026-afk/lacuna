/**
 * Second reading. Some PDFs draw words as shapes, so a program that reads the file
 * misses them. This turns each page into a picture and reads that, inside the browser.
 */
const LIB = '/vendor/tesseract/tesseract.esm.min.js';

/** Pages where far more is drawn than written: the sign of text saved as shapes. */
export async function drawnPages(pdf: any, texts: string[]): Promise<number[]> {
  const out: number[] = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n), ops = await page.getOperatorList();
    let bytes = 0;
    for (const a of ops.argsArray) { const part = Array.isArray(a) ? a.flat(1) : []; for (const x of part) if (x && typeof x === 'object' && typeof x.length === 'number') bytes += x.length; }
    const letters = texts[n - 1].replace(/\s/g, '').length;
    if (bytes > 20000 && bytes > letters * 6) out.push(n);
  }
  return out;
}

export async function readAsPictures(pdf: any, tell: (done: number, of: number) => void): Promise<string[]> {
  const mod = await import(/* @vite-ignore */ LIB), T = mod.default ?? mod;
  const size = Math.min(4, Math.max(1, Math.floor((navigator.hardwareConcurrency || 2) / 2)));
  const team = await Promise.all(Array.from({ length: size }, () => T.createWorker('eng', 1, { workerPath: new URL('/vendor/tesseract/worker.min.js', location.href).href, corePath: new URL('/vendor/tesseract', location.href).href, langPath: new URL('/vendor/tesseract', location.href).href, workerBlobURL: false })));
  const out: string[] = Array(pdf.numPages).fill(''); let next = 1, done = 0;
  tell(0, pdf.numPages);
  try {
    await Promise.all(team.map(async (w: any) => {
      while (next <= pdf.numPages) {
        const n = next++, page = await pdf.getPage(n), v0 = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: Math.min(2.4, 2600 / Math.max(v0.width, v0.height)) });
        const canvas = document.createElement('canvas'); canvas.width = viewport.width; canvas.height = viewport.height;
        await page.render({ canvas, canvasContext: canvas.getContext('2d')!, viewport }).promise;
        out[n - 1] = (await w.recognize(canvas)).data.text; canvas.width = 0;
        tell(++done, pdf.numPages);
      }
    }));
  } finally { team.forEach((w: any) => w.terminate()); }
  return out;
}
