/** Slow heat seen through ribbed glass. One small shader, used behind the page and behind the quote. */
import { Renderer, Program, Mesh, Triangle } from 'ogl';
const vertex = `attribute vec2 uv; attribute vec2 position; varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position, 0., 1.); }`;
const fragment = /* glsl */ `precision highp float; varying vec2 vUv;
uniform vec2 uRes; uniform float uTime, uLight, uHot, uShift;
float hash(vec2 v){ return fract(sin(dot(v, vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 v){ vec2 i=floor(v), f=fract(v); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
void main(){
  vec2 p = vec2(vUv.x, 1.-vUv.y) * uRes; float w = mix(54., uRes.x < 700. ? 62. : 120., uHot);
  float u = fract(p.x/w) - .5; vec2 q = vec2((floor(p.x/w) + .5 - u*mix(2.6, .9, uHot))*w, p.y + uShift) / mix(720., 980., uHot);
  float t = uTime*.045;
  float a = noise(q*1.15 + vec2(t, -t*.7)), b = noise(q*1.9 + vec2(-t*1.2, t) + a*1.4);
  float rib = pow(abs(u)*2., 5.);
  if(uHot > .5){
    vec3 c = mix(vec3(1.,.86,.55), vec3(1.,.60,.26), smoothstep(.2,.62,b));
    c = mix(c, vec3(1.,.36,.47), smoothstep(.42,.9,a + q.x*.10));
    c += .045*smoothstep(.8,.0,abs(u+.2)*2.) - rib*.035;
    gl_FragColor = vec4(c,1.); return;
  }
  float x = p.x/uRes.x, side = smoothstep(.25,1.,abs(x-.5)*2.);
  float cool = smoothstep(.34,.86,a)*(.35+.65*side), warm = smoothstep(.60,.94,b)*side;
  vec3 dark = vec3(.031,.035,.115) + vec3(.13,.12,.44)*cool*.62 + vec3(.52,.17,.13)*warm*.42;
  dark += vec3(.10,.11,.30)*(.5-abs(u+.2))*.13*(.4+cool*2.) - rib*.012;
  vec3 day = vec3(.953,.949,.988) - vec3(.13,.13,.02)*cool*.9 + vec3(.03,-.07,-.17)*warm*.75;
  day += .016*(.5-abs(u+.2)) - rib*.014;
  gl_FragColor = vec4(mix(dark, day, uLight), 1.);
}`;
export function mountFlute(canvas: HTMLCanvasElement, hot: boolean) {
  const still = matchMedia('(prefers-reduced-motion: reduce), (hover: none)').matches; // one still frame on phones saves battery
  let renderer: Renderer;
  try { renderer = new Renderer({ canvas, dpr: 1, alpha: false, antialias: false }); } catch { return; }
  const gl = renderer.gl; if (!gl) return;
  const light = () => (document.documentElement.dataset.theme === 'light' ? 1 : 0);
  const program = new Program(gl, { vertex, fragment, uniforms: { uRes: { value: [1, 1] }, uTime: { value: 40 }, uLight: { value: light() }, uHot: { value: hot ? 1 : 0 }, uShift: { value: 0 } } });
  const mesh = new Mesh(gl, { geometry: new Triangle(gl), program }), box = hot ? canvas.parentElement! : document.documentElement;
  let seen = true, last = 0, raf = 0;
  const draw = () => { program.uniforms.uShift.value = hot || still ? 0 : scrollY * .22; renderer.render({ scene: mesh }); };
  const size = () => { const w = hot ? box.clientWidth : innerWidth, h = hot ? box.clientHeight : still ? Math.max(innerHeight, screen.height) : innerHeight; // tall enough for when a phone hides its address bar
    renderer.setSize(w, h); program.uniforms.uRes.value = [w, h]; draw(); };
  const frame = (t: number) => { if (t - last > 30) { last = t; program.uniforms.uTime.value = 40 + t / 1000; draw(); } raf = seen && !document.hidden && !still ? requestAnimationFrame(frame) : 0; };
  const go = () => { raf ||= requestAnimationFrame(frame); };
  size();
  if (still && !hot) {
    // Phones: keep one picture of the background and let the graphics chip go idle.
    const paint = () => { draw(); canvas.toBlob((b) => { if (!b) return; const old = pic.src; pic.src = URL.createObjectURL(b); if (old) URL.revokeObjectURL(old); }, 'image/webp', .9); };
    const pic = new Image(); pic.alt = ''; pic.className = 'aura'; pic.style.cssText = 'width:100%;height:100lvh;object-fit:cover'; pic.onload = () => pic.classList.add('on');
    canvas.replaceWith(pic); paint();
    addEventListener('themechange', () => { program.uniforms.uLight.value = light(); paint(); });
    return;
  }
  go(); canvas.classList.add('on');
  hot ? new ResizeObserver(size).observe(box) : addEventListener('resize', size);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) go(); }).observe(canvas);
  document.addEventListener('visibilitychange', go);
  addEventListener('themechange', () => { program.uniforms.uLight.value = light(); draw(); });
}
