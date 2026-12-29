/**
 * The wall of rule text on the home page. Holes open where the chosen issuer's terms
 * are missing a clause, and the words around each hole bend like light round a mass.
 */
import { Renderer, Program, Mesh, Triangle, Texture } from 'ogl';

export interface Hole { x: number; y: number; r: number }
const MAX = 10;

const vertex = /* glsl */ `attribute vec2 uv; attribute vec2 position; varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position, 0., 1.); }`;

const fragment = /* glsl */ `precision highp float;
varying vec2 vUv;
uniform sampler2D tText; uniform vec2 uRes; uniform vec2 uTex; uniform float uTime; uniform float uFade; uniform float uLight;
uniform vec3 uHole[${MAX}]; uniform vec3 uPointer;
const vec3 GROUND = vec3(.035,.039,.125);
const vec3 INK = vec3(.56,.60,1.);
const vec3 GOLD = vec3(1.,.83,.47);
const vec3 FLARE = vec3(1.,.47,.17);
const vec3 ROSE = vec3(1.,.24,.43);
float hash(vec2 v){ return fract(sin(dot(v, vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 v){ vec2 i=floor(v), f=fract(v); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
void main(){
  vec2 p = vUv * uRes; p.y = uRes.y - p.y;
  vec2 q = p; float core = 1.; float glow = 0.; vec3 fire = vec3(0.);
  for(int i=0;i<${MAX};i++){
    vec3 h = uHole[i]; if(h.z < .5) continue;
    vec2 d = p - h.xy; float l = length(d); vec2 n = d / max(l,.001); float w = h.z;
    q -= n * (w*w*.92) / max(l, w*.8) * smoothstep(w*4.2, w, l);
    core *= smoothstep(w-1., w+1., l);
    float o = max(l-w, 0.) / w; float s = float(i)*7.3;
    float ray = noise(n*3.2 + vec2(s, uTime*.10)) * .65 + noise(n*9. + vec2(-uTime*.07, s)) * .35;
    float lean = .62 + .38*dot(n, normalize(vec2(-.6,-.8)));
    float edge = exp(-o*26.);
    float crown = exp(-o*mix(7.,2.1,ray*ray*1.5)) * lean;
    fire += edge * vec3(1.,.93,.78) * (.55+.6*lean) + crown * mix(ROSE, mix(FLARE, GOLD, exp(-o*3.)), .35+.65*exp(-o*1.7)) * .72;
    glow += exp(-o*1.15) * lean;
  }
  vec2 pd = p - uPointer.xy; float pl = length(pd);
  q -= pd * .22 * uPointer.z * exp(-pl*pl/9000.);
  vec2 st = q / uTex; 
  float t = texture2D(tText, fract(st)).r;
  vec2 g = q/52. + vec2(uTime*.05, -uTime*.03); vec2 gi = floor(g); float h1 = hash(gi); float dust = step(.80,h1) * smoothstep(.055,.0,length(fract(g)-.5-.3*vec2(hash(gi+3.)-.5,hash(gi+9.)-.5))) * (.45+.55*sin(uTime*1.3+h1*60.));
  float left = (uFade < 2. ? 1. : pow(smoothstep(uFade*.72, uFade*1.12, p.x), 1.3));
  float edge = smoothstep(0., 90., p.y) * smoothstep(0., 150., uRes.y - p.y);
  float g1 = abs(sin(length(q - vec2(uRes.x*.86, -uRes.y*.2))*.09 + sin(atan(q.y,q.x-uRes.x*.6)*18.)*1.4));
  float guil = (1.-smoothstep(0.,.16,g1))*.10;
  glow = min(glow, 1.4);
  vec3 c = GROUND + vec3(.03,.03,.11) * (1. - p.y/uRes.y) * left;
  vec3 ink = mix(INK*.62, mix(FLARE,GOLD,.55)*1.25, smoothstep(.10,.75,glow));
  c += ink * t * (.55 + .5*glow) * left * edge;
  c += mix(vec3(.75,.78,1.), GOLD, smoothstep(.1,.6,glow)) * dust * .9 * left * edge;
  c += INK * guil * .7 * left * edge;
  c += fire * mix(.55, 1., edge);
  float lit = clamp(max(fire.r, max(fire.g, fire.b)), 0., 1.);
  vec3 day = mix(vec3(.945,.941,.984), vec3(.87,.86,.97), (1. - p.y/uRes.y) * left * .8);
  day = mix(day, mix(vec3(.33,.35,.72), vec3(.72,.24,.03), smoothstep(.14,.8,glow)), clamp(t * (.55 + .5*glow) + guil*1.4, 0., 1.) * left * edge);
  day = mix(day, clamp(fire / max(lit,.001), 0., 1.) * vec3(1.,.72,.42), lit * .82);
  c = mix(c, day, uLight);
  c = mix(vec3(0.), c, core);
  gl_FragColor = vec4(c,1.);
}`;

function paint(lines: string, dpr: number) {
  const w = 2048, h = 1024, c = document.createElement('canvas');
  c.width = w * dpr; c.height = h * dpr;
  const x = c.getContext('2d')!;
  x.scale(dpr, dpr); x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#fff'; x.font = '520 15px "Mona Sans Variable", sans-serif'; x.textBaseline = 'top';
  const words = lines.split(/\s+/); let i = 0;
  for (let y = 4; y < h - 12; y += 25.6) {
    let s = '';
    while (x.measureText(s + words[i % words.length] + ' ').width < w - 6) s += words[i++ % words.length] + ' ';
    const gap = (w - 6 - x.measureText(s.trim()).width) / Math.max(1, s.trim().split(' ').length);
    let px = 0;
    for (const word of s.trim().split(' ')) { x.fillText(word, px, y); px += x.measureText(word + ' ').width + gap; }
  }
  return { c, w, h };
}

const isLight = () => (document.documentElement.dataset.theme === 'light' ? 1 : 0);

export async function mountVoid(canvas: HTMLCanvasElement, text: string) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer: Renderer;
  try { renderer = new Renderer({ canvas, dpr: Math.min(devicePixelRatio, innerWidth < 700 ? 1.5 : 2), alpha: false, antialias: false }); }
  catch { return null; }
  const gl = renderer.gl; if (!gl) return null;
  await document.fonts.ready;
  const art = paint(text, 2);
  const tText = new Texture(gl, { image: art.c, generateMipmaps: true, minFilter: gl.LINEAR_MIPMAP_LINEAR, wrapS: gl.REPEAT, wrapT: gl.REPEAT, flipY: false });
  const now = Array.from({ length: MAX }, () => [0, 0, 0] as [number, number, number]);
  let want: Hole[] = [];
  const pointer = [0, 0, 0]; let press = 0; const aim = [0, 0], lean = [0, 0], shown = now.map(() => [0, 0, 0] as [number, number, number]);
  const api = { set(h: Hole[]) { want = h; go(); }, lean: undefined as undefined | ((x: number, y: number) => void) };
  const program = new Program(gl, { vertex, fragment, uniforms: {
    tText: { value: tText }, uRes: { value: [1, 1] }, uTex: { value: [art.w, art.h] }, uTime: { value: 0 }, uFade: { value: 1 }, uLight: { value: isLight() },
    uHole: { value: shown }, uPointer: { value: pointer } } });
  const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });
  const size = () => {
    const r = canvas.getBoundingClientRect();
    renderer.setSize(r.width, r.height);
    program.uniforms.uRes.value = [r.width, r.height];
    program.uniforms.uFade.value = r.width > 900 ? r.width * .46 : 1;
  };
  const host = canvas.parentElement!;
  host.addEventListener('pointermove', (e) => { const r = host.getBoundingClientRect(); pointer[0] = e.clientX - r.left; pointer[1] = e.clientY - r.top; press = 1; aim[0] = (pointer[0] / r.width - .5) * -.34; aim[1] = (pointer[1] / r.height - .5) * -.34; });
  host.addEventListener('pointerleave', () => { press = 0; aim[0] = aim[1] = 0; });
  let raf = 0, seen = true, last = 0;
  const frame = (t: number) => {
    const dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
    const k = still ? 1 : 1 - Math.exp(-dt * 5);
    pointer[2] += (press - pointer[2]) * k;
    for (let i = 0; i < MAX; i++) {
      const w = want[i], n = now[i];
      if (w) { if (n[2] < 1) { n[0] = w.x; n[1] = w.y; } n[0] += (w.x - n[0]) * k; n[1] += (w.y - n[1]) * k; n[2] += (w.r - n[2]) * k; }
      else n[2] += (0 - n[2]) * k;
    }
    if (!still) for (const a of [0, 1]) lean[a] += (aim[a] - lean[a]) * k * .7;
    now.forEach((n, i) => { shown[i][0] = n[0] + lean[0] * n[2]; shown[i][1] = n[1] + lean[1] * n[2]; shown[i][2] = n[2]; });
    api.lean?.(lean[0], lean[1]);
    program.uniforms.uTime.value = still ? 0 : t / 1000;
    renderer.render({ scene: mesh });
    if (seen && !document.hidden && !still) raf = requestAnimationFrame(frame);
  };
  const go = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); };
  size(); go();
  new ResizeObserver(() => { size(); go(); }).observe(host);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) go(); }).observe(host);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) go(); });
  addEventListener('themechange', () => { program.uniforms.uLight.value = isLight(); renderer.render({ scene: mesh }); go(); });
  return api;
}
