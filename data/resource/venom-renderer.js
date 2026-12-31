/*
Adapted from https://github.com/SiddDevZ/theme-fx/tree/1e4bc8b27f0e9c7e1ba8c450c3d0b3049199e0b0

MIT License

Copyright (c) 2026 Siddharth Meena

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

// Adapted from src/gl.js

function program(gl, vs, fs) {
  const make = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, make(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, make(gl.FRAGMENT_SHADER, fs));
  gl.bindAttribLocation(p, 0, "a_pos");
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));

  const info = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const u = gl.getActiveUniform(p, i);
    info[u.name] = { type: u.type, loc: gl.getUniformLocation(p, u.name) };
  }
  return {
    use(values) {
      gl.useProgram(p);
      let unit = 0;
      for (const [k, v] of Object.entries(values)) {
        const u = info[k];
        if (!u) continue;
        if (u.type === gl.SAMPLER_2D) {
          gl.activeTexture(gl.TEXTURE0 + unit);
          gl.bindTexture(gl.TEXTURE_2D, v);
          gl.uniform1i(u.loc, unit++);
        } else if (u.type === gl.FLOAT) {
          if (v.length) gl.uniform1fv(u.loc, v);
          else gl.uniform1f(u.loc, v);
        } else if (u.type === gl.FLOAT_VEC2) gl.uniform2fv(u.loc, v);
        else if (u.type === gl.FLOAT_VEC3) gl.uniform3fv(u.loc, v);
        else if (u.type === gl.FLOAT_VEC4) gl.uniform4fv(u.loc, v);
      }
    },
  };
}

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const hash = (x, y) => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const noise = (x, y) => {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const f = x - i;
  const g = y - j;
  const u = f * f * (3 - 2 * f);
  const v = g * g * (3 - 2 * g);
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v);
};

// Adapted from src/live.js

function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

// Adapted from src/page.js

const isDark = (root = document.documentElement) => root.classList.contains("dark");

function paintTheme(root, dark) {
  root.classList.toggle("dark", dark);
  root.classList.toggle("light", !dark);
  if (root.style.colorScheme) root.style.colorScheme = dark ? "dark" : "light";
}

const clearColour = (c) => c === "transparent" || /[,/]\s*0\)$/.test(c);

// reads something from the page as it looks in the other theme, without anybody seeing it
function lookAs(dark, read) {
  const root = document.documentElement;
  const was = isDark();
  if (was === dark) return read();
  const before = [root.className, root.style.colorScheme];
  const still = document.createElement("style");
  still.textContent = "*,*::before,*::after{transition:none!important}";
  document.head.append(still);
  paintTheme(root, dark);
  try {
    return read();
  } finally {
    root.className = before[0];
    root.style.colorScheme = before[1];
    void root.offsetWidth;
    still.remove();
  }
}

// the colour of the bare page in a theme, as css and as 0..1 numbers
const dot = () => {
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  return c.getContext("2d", { willReadFrequently: true });
};
function ground(dark) {
  const css = lookAs(dark, () => {
    for (const el of [document.body, document.documentElement]) {
      const c = getComputedStyle(el).backgroundColor;
      if (!clearColour(c)) return c;
    }
    return dark ? "#0a0a0a" : "#ffffff";
  });
  const ctx = dot();
  ctx.fillStyle = css;
  ctx.fillRect(0, 0, 1, 1);
  return { css, rgb: [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v / 255) };
}

// Adapted from src/capture.js

const XHTML = "http://www.w3.org/1999/xhtml";
const dataUrls = new Map();
let cssCache = null;

function toDataUrl(url) {
  if (!url || url.startsWith("data:")) return Promise.resolve(url);
  if (!dataUrls.has(url)) {
    dataUrls.set(
      url,
      fetch(url)
        .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(url))))
        .then(
          (blob) =>
            new Promise((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result);
              reader.onerror = reject;
              reader.readAsDataURL(blob);
            })
        )
        .catch(() => null)
    );
  }
  return dataUrls.get(url);
}

const bare = (s) => s.replace(/["']/g, "").trim();

async function pageCss() {
  if (cssCache) return cssCache;
  const loaded = new Set();
  document.fonts.forEach((f) => {
    if (f.status === "loaded") loaded.add(`${bare(f.family)}|${f.unicodeRange}`);
  });

  const parts = [];
  for (const sheet of document.styleSheets) {
    let rules;
    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }
    for (const rule of rules) {
      if (!(rule instanceof CSSFontFaceRule)) {
        parts.push(rule.cssText);
        continue;
      }
      const family = bare(rule.style.getPropertyValue("font-family"));
      const range = rule.style.getPropertyValue("unicode-range") || "U+0-10FFFF";
      const remote = rule.cssText.match(/url\("?([^")]+)"?\)/);
      if (!remote) {
        parts.push(rule.cssText);
        continue;
      }
      if (![...loaded].some((k) => k === `${family}|${range}`)) continue;
      const abs = new URL(remote[1], sheet.href || location.href).href;
      const data = await toDataUrl(abs);
      if (data) parts.push(rule.cssText.replace(remote[0], `url("${data}")`));
    }
  }
  // the clone is a nested <html>, so :root would match the svg instead
  cssCache = parts.join("\n").replace(/:root/g, "html");
  return cssCache;
}

async function capturePage(dpr, dark = null) {
  const root = document.documentElement;
  const width = root.clientWidth;
  const height = window.innerHeight;
  const css = await pageCss();

  const body = document.body.cloneNode(true);
  const liveImgs = [...document.body.querySelectorAll("img")];
  const imgs = [...body.querySelectorAll("img")];
  const liveCanvases = [...document.body.querySelectorAll("canvas:not([data-theme-fx])")];
  body
    .querySelectorAll("script,noscript,link,iframe,video,nextjs-portal,vite-error-overlay,[data-theme-fx]")
    .forEach((n) => n.remove());

  // Glass canvases contain the live theme. Let the clone paint its own themed CSS fills.
  for (const host of body.querySelectorAll("[data-glass-host]")) {
    host.removeAttribute("data-glass-ready");
    host.removeAttribute("data-glass-tone");
  }

  // src-based filter rules stop matching once the src is inlined, so read them first
  const looks = [];
  const read = () => liveImgs.forEach((n, i) => { const cs = getComputedStyle(n); looks[i] = [cs.filter, cs.opacity]; });
  if (dark === null) read();
  else lookAs(dark, read);
  await Promise.all(
    imgs.map(async (img, i) => {
      const live = liveImgs[i];
      img.style.setProperty("filter", looks[i][0], "important");
      img.style.setProperty("opacity", looks[i][1], "important");
      img.removeAttribute("srcset");
      img.removeAttribute("loading");
      const r = live.getBoundingClientRect();
      if (r.bottom < 0 || r.top > height) {
        img.style.width = `${r.width}px`;
        img.style.height = `${r.height}px`;
        img.removeAttribute("src");
        return;
      }
      const data = await toDataUrl(live.currentSrc || live.src);
      if (data) img.setAttribute("src", data);
      else img.removeAttribute("src");
    })
  );
  body.querySelectorAll("canvas").forEach((c, i) => {
    if (c.parentElement?.hasAttribute("data-glass-host") && c.getAttribute("aria-hidden") === "true") {
      c.remove();
      return;
    }
    const img = document.createElement("img");
    img.className = c.className;
    img.style.cssText = c.style.cssText;
    try {
      img.src = liveCanvases[i].toDataURL();
    } catch {}
    c.replaceWith(img);
  });

  const html = document.createElementNS(XHTML, "html");
  for (const a of root.attributes) html.setAttribute(a.name, a.value);
  if (dark !== null) paintTheme(html, dark);
  const style = document.createElement("style");
  style.textContent = `${css}
*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}
*,*::before,*::after{backdrop-filter:none!important}
html,body{background:transparent!important}
html{display:block;height:${height}px;overflow:hidden!important}
body{position:relative;margin:0;top:${-window.scrollY}px}`;
  html.append(style, body);

  const markup = new XMLSerializer().serializeToString(html);
  const bg = dark === null ? getComputedStyle(document.body).backgroundColor : ground(dark).css;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="${bg}"/><foreignObject width="100%" height="100%">${markup}</foreignObject></svg>`;

  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

// Adapted from src/words.js

// what there is on the page to grab: real words, pictures and icons, as rects on screen

const SEEN = "img,svg,canvas,h1,h2,h3,h4,p,button,a,span,li,time,label";

function pieces({ w, h, unit, avoid, max }) {
  const wide = 330 * unit;
  const found = [];
  const add = (x, y, x2, y2, rank) => {
    x = Math.max(4, x);
    y = Math.max(4, y);
    x2 = Math.min(w - 4, x2);
    y2 = Math.min(h - 4, y2);
    if (x2 - x < 10 || y2 - y < 8 || (x2 - x) * (y2 - y) < 260) return;
    if (y2 - y > h * 0.34) return;
    // a long line comes off in a few scraps, not as one plank
    const n = Math.max(1, Math.round((x2 - x) / wide));
    for (let i = 0; i < n; i++) {
      const a = x + ((x2 - x) * i) / n;
      const b = x + ((x2 - x) * (i + 1)) / n;
      found.push({ x: (a + b) / 2, y: (y + y2) / 2, hx: (b - a) / 2, hy: (y2 - y) / 2, rank });
    }
  };
  const loose = (el) => {
    for (let n = el; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).position === "fixed") return true;
    return false;
  };
  const walk = (el) => {
    if (el.closest("[data-theme-fx]") || avoid?.contains(el)) return;
    const b = el.getBoundingClientRect();
    if (b.width < 2 || b.height < 2 || b.bottom < 0 || b.top > h || b.right < 0 || b.left > w) return;
    const kids = [...el.children].filter((c) => !["SCRIPT", "STYLE", "BR"].includes(c.tagName));
    const words = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const many = kids.length > 40;
    if (el !== avoid && !el.contains(avoid) && (words || many || !kids.length || el.tagName.toLowerCase() === "svg")) {
      if (!many && !el.matches(SEEN) && !words) return;
      if (loose(el)) return;
      let r = b;
      if (words) {
        const range = document.createRange();
        range.selectNodeContents(el);
        r = range.getBoundingClientRect();
      }
      const tag = el.tagName;
      add(r.left, r.top, r.right, r.bottom, tag === "IMG" ? 3 : /^H[12]$/.test(tag) ? 4 : tag === "P" ? 2.4 : many ? 2 : 1);
      return;
    }
    if (el !== avoid) kids.forEach(walk);
  };
  walk(document.body);

  // the best known things first, then whatever is furthest from what is already taken
  const out = [];
  const hit = (a, b) => Math.abs(a.x - b.x) < a.hx + b.hx + 6 && Math.abs(a.y - b.y) < a.hy + b.hy + 6;
  while (out.length < max) {
    let best = null;
    let top = -1;
    for (const p of found) {
      if (p.used || out.some((q) => hit(p, q))) continue;
      const near = out.length ? Math.min(...out.map((q) => Math.hypot(p.x - q.x, (p.y - q.y) * 1.3))) : 300;
      const score = p.rank * 90 * unit + Math.min(near, 420 * unit);
      if (score > top) {
        top = score;
        best = p;
      }
    }
    if (!best) break;
    best.used = true;
    out.push(best);
  }
  return out.map(({ x, y, hx, hy }) => ({ x, y, hx, hy }));
}

// Adapted from src/venom-gl.js

const SKIN_VS = `#version 300 es
in vec2 a_pos; layout(location=1) in vec4 a_side; layout(location=2) in vec4 a_look;
uniform vec2 u_size; uniform vec3 u_cast;
out vec2 v_side; out float v_v,v_r; out vec4 v_look;
void main(){
  float r=a_side.w, grow=r+1.+u_cast.z;
  vec2 p=a_pos+a_side.xy*a_side.z*grow+u_cast.xy;
  v_side=a_side.xy; v_v=a_side.z*grow; v_r=r; v_look=a_look;
  gl_Position=vec4(p.x/u_size.x*2.-1.,1.-p.y/u_size.y*2.,0.,1.);
}`;

// the drawing half of the creature. it has no idea what is going on, it only draws:
// the light page as a sheet, the dark page wherever the black has got to, torn paper, wet limbs

const F = 10;
const MAX = 60000;
const RAYS = 256;
const MASS_AT = 0.5;
const PF = 12;
const PAPER_MAX = 9000;
const SHEET = [36, 24];

const NOISE = `
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
`;
const HEAD = `#version 300 es
precision highp float; precision highp sampler2D; out vec4 o;
`;
const AT = "gl_Position=vec4(p.x/u_size.x*2.-1.,1.-p.y/u_size.y*2.,0.,1.);";

const FULL_VS = `#version 300 es
in vec2 a_pos; out vec2 v_uv; void main(){ v_uv=vec2(a_pos.x*.5+.5,.5-a_pos.y*.5); gl_Position=vec4(a_pos,0.,1.); }`;

// how far inside the black a point is. everything adds up in log space, so things that come close grow together like goo
const SOFT = "uniform float u_k; vec4 put(float d){ return vec4(exp(u_k*clamp(d,-90.,60./(u_k*14.))),0.,0.,0.); }";
const BODY_FS = `${HEAD}${SOFT} in vec2 v_uv; uniform sampler2D u_rim; uniform vec2 u_size,u_from;
void main(){
  vec2 d=v_uv*u_size-u_from; float a=atan(d.y,d.x)/6.2831853; a=(a<0.?a+1.:a)*${RAYS}.; float i=floor(a);
  float rim=mix(texelFetch(u_rim,ivec2(int(i)%${RAYS},0),0).r,texelFetch(u_rim,ivec2((int(i)+1)%${RAYS},0),0).r,a-i);
  o=put((rim-length(d))*.85);
}`;
const LIMB_FS = `${HEAD}${SOFT} in vec2 v_side; in float v_v,v_r; in vec4 v_look;
void main(){ if(v_r<1.6) discard; o=vec4(0.,0.,0.,put(v_r*.95-abs(v_v)-1.5).r)*step(.01,v_look.x)*step(v_look.x,.93); }`;
const BLOT_VS = `#version 300 es
in vec2 a_pos; layout(location=1) in vec3 a_blot; uniform vec2 u_size; out vec2 v_d; out float v_r;
void main(){ v_r=a_blot.z; v_d=a_pos*(a_blot.z+70.); vec2 p=a_blot.xy+v_d; ${AT} }`;
const BLOT_FS = `${HEAD}${SOFT} in vec2 v_d; in float v_r; void main(){ o=put(v_r-length(v_d)); }`;

// the black does not spread evenly. it runs along cracks in the page and leaves bits behind
const MASS_FS = `${HEAD}${NOISE} in vec2 v_uv; uniform sampler2D u_sum; uniform vec2 u_size; uniform float u_k,u_rough,u_all,u_unit;
void main(){
  vec2 p=v_uv*u_size/u_unit;
  vec4 sum=texture(u_sum,vec2(v_uv.x,1.-v_uv.y)); float d=log(max(sum.r+sum.a*1.6,1e-7))/u_k;
  vec2 w=vec2(noise(p*.009),noise(p*.009+31.))*95.;
  float a=1.-abs(noise((p+w)*.0165)*2.-1.), b=1.-abs(noise((p+w*.6)*.036+7.)*2.-1.), c=noise(p*.09);
  float vein=pow(a,2.2)*.74+pow(b,2.4)*.26+c*.05;
  o=vec4(d+u_rough*(vein-.45)+u_all,0.,0.,1.);
}`;

const PAGE_FS = `${HEAD} in vec2 v_uv; uniform sampler2D u_page,u_mass; uniform vec2 u_size; uniform vec3 u_plain; uniform float u_known,u_unit,u_flash;
float at(vec2 p){ return texture(u_mass,vec2(p.x/u_size.x,1.-p.y/u_size.y)).r; }
void main(){
  vec2 p=v_uv*u_size; float e=1.5;
  float m=at(p); vec2 g=vec2(at(p+vec2(e,0.))-at(p-vec2(e,0.)),at(p+vec2(0.,e))-at(p-vec2(0.,e)))/(2.*e);
  float gl=length(g), d=m/clamp(gl,.55,3.), in_=clamp(d*1.6+.5,0.,1.);
  float under=smoothstep(-6.*u_unit,5.*u_unit,at(p-vec2(0.,5.*u_unit))/clamp(gl,.9,3.))*.3*smoothstep(-26.*u_unit,-8.*u_unit,m);
  // a fat wet lip along the edge, then the dark page
  float w=17.*u_unit, t=clamp(d/w,0.,1.);
  vec2 s=-g/max(gl,.001); float lean=1.-t; vec3 n=normalize(vec3(s*lean,sqrt(max(.02,1.-lean*lean)))), r=vec3(2.*n.z*n.xy,2.*n.z*n.z-1.);
  float key=smoothstep(.80,.97,dot(r,normalize(vec3(-.52,-.7,.42)))), low=smoothstep(.88,.99,dot(r,normalize(vec3(.8,.45,.2))));
  vec3 lip=vec3(.012,.012,.016)+vec3(.8,.87,1.)*key*.62+vec3(.32,.42,.75)*low*.34;
  vec3 page=mix(u_plain,texture(u_page,v_uv).rgb,u_known);
  vec3 c=mix(lip,page,smoothstep(.75,1.7,d/w));
  o=vec4(c*in_,in_+under*(1.-in_));
}`;

const SHEET_VS = `#version 300 es
in vec2 a_pos; layout(location=1) in vec2 a_uv; uniform vec2 u_size; out vec2 v_uv; void main(){ v_uv=a_uv; vec2 p=a_pos; ${AT} }`;
const SHEET_FS = `${HEAD} in vec2 v_uv; uniform sampler2D u_page; void main(){ o=vec4(texture(u_page,v_uv).rgb,1.); }`;

// torn paper. kind 0 is the hole it leaves, kind 1 the scrap. both share one ragged outline
const PAPER_VS = `#version 300 es
in vec2 a_pos; layout(location=1) in vec4 a_in; layout(location=2) in vec4 a_look; layout(location=3) in vec2 a_shade;
uniform vec2 u_size; out vec4 v_in; out vec4 v_look; out vec2 v_shade;
void main(){ v_in=a_in; v_look=a_look; v_shade=a_shade; vec2 p=a_pos; ${AT} }`;
const PAPER_FS = `${HEAD}${NOISE} in vec4 v_in; in vec4 v_look; in vec2 v_shade; uniform sampler2D u_light,u_dark; uniform vec2 u_size; uniform float u_unit;
void main(){
  // v_in: place in the scrap, half its size. v_look: where it sat on the page, seed, kind
  vec2 l=v_in.xy, h=v_in.zw, s=l/u_unit+v_look.z*61.;
  vec2 q=abs(l)-h+vec2(9.*u_unit); float box=-(length(max(q,0.))+min(max(q.x,q.y),0.)-9.*u_unit);
  float cut=box-u_unit*(noise(s*.055)*13.+noise(s*.21+9.)*5.+noise(s*.7)*1.6-2.);
  float a=clamp(cut*1.4+.5,0.,1.);
  vec2 uv=v_look.xy/u_size;
  if(v_look.w<.5){
    vec3 c=texture(u_dark,uv).rgb;
    float lit=smoothstep(3.2*u_unit,0.,cut);
    c=mix(c,vec3(.80,.79,.77)*(.82+.18*noise(s*1.7)),lit*.95);
    c*=1.-.6*smoothstep(9.*u_unit,2.5*u_unit,cut)*(1.-lit);
    o=vec4(c,1.)*a*v_shade.y; return;
  }
  vec3 c=texture(u_light,uv).rgb;
  c=mix(c,vec3(.90,.895,.885)*(.93+.07*noise(s*1.3)),smoothstep(4.5*u_unit,1.*u_unit,cut));
  c*=clamp(v_shade.x,.12,1.12);
  float shade=smoothstep(-13.*u_unit,3.*u_unit,cut)*.36;
  o=vec4(min(c,1.)*a,a+shade*(1.-a))*v_shade.y;
}`;

// wet black, but sinew under it and not a clean tube
const SKIN_FS = `${HEAD}
in vec2 v_side; in float v_v,v_r; in vec4 v_look;
uniform vec3 u_cast; uniform sampler2D u_mass; uniform vec2 u_px; uniform float u_unit;
float hash(float n){ return fract(sin(n*91.7)*43758.5453); }
float n1(float x){ float i=floor(x),f=fract(x); return mix(hash(i),hash(i+1.),f*f*(3.-2.*f)); }
void main(){
  float d=abs(v_v), u=v_look.x, keep=v_look.y, seed=v_look.z;
  float deep=texture(u_mass,gl_FragCoord.xy/u_px).r;
  float sunk=mix(1.-smoothstep(10.*u_unit,38.*u_unit,deep),1.,keep*(keep>1.5?.5:smoothstep(.42,.8,u)));
  if(u_cast.z>0.){
    float k=1.-clamp((d-v_r*.4)/(v_r*.6+u_cast.z),0.,1.);
    o=vec4(0.,0.,0.,k*k*.32*min(1.,.25+v_r*.12)*smoothstep(0.,.1,u)*smoothstep(1.,.86,u)*(1.-smoothstep(-6.,6.,deep)*(1.-min(keep,1.)*.4))); return;
  }
  float cov=clamp(v_r+.5-d,0.,1.)*min(1.,v_r*1.6)*sunk;
  float v=clamp(v_v/max(v_r,.001),-1.,1.);
  float cord=sin(v*5.+u*17.+seed*40.)*.34+sin(v*9.-u*31.+seed*11.)*.18;
  float w=clamp(v+cord*(1.-v*v)*smoothstep(3.,9.,v_r),-1.,1.);
  float z=sqrt(max(0.,1.-w*w)); vec3 n=vec3(v_side*w,z), r=vec3(2.*z*n.xy,2.*z*z-1.);
  float wob=.45+.75*n1(u*13.+seed*50.);
  float key=smoothstep(.80,.96,dot(r,normalize(vec3(-.52,-.7,.42))))*wob;
  float fill=smoothstep(.86,.99,dot(r,normalize(vec3(.8,.45,.2))));
  vec3 c=vec3(.012,.012,.016)+vec3(.80,.87,1.)*key*.6+vec3(.32,.42,.75)*fill*.3+vec3(.12,.14,.2)*pow(1.-z,2.5)*.5;
  c=mix(vec3(.012),c,smoothstep(.6,2.4,v_r));
  o=vec4(c,1.)*cov;
}`;

let st = null;

function stage() {
  if (st && !st.gl.isContextLost()) return st;
  const canvas = document.createElement("canvas");
  canvas.dataset.themeFx = "venom";
  canvas.dataset.glassSkip = "";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" });
  if (!gl) throw new Error("no webgl2");
  if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) throw new Error("no float targets");

  const stream = (floats, stride, parts, usage = gl.DYNAMIC_DRAW) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, floats, usage);
    parts.forEach(([n, off], i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, off * 4);
    });
    return { vao, buffer, data: floats };
  };
  const skin = stream(new Float32Array(MAX * F), F, [[2, 0], [4, 2], [4, 6]]);
  const paper = stream(new Float32Array(PAPER_MAX * PF), PF, [[2, 0], [4, 2], [4, 6], [2, 10]]);
  const [sx, sy] = SHEET;
  const sheet = stream(new Float32Array((sx + 1) * (sy + 1) * 4), 4, [[2, 0], [2, 2]]);
  const idx = new Uint16Array(sx * sy * 6);
  for (let y = 0, k = 0; y < sy; y++)
    for (let x = 0; x < sx; x++) {
      const a = y * (sx + 1) + x;
      const c = a + sx + 1;
      idx.set([a, c, a + 1, a + 1, c, c + 1], k);
      k += 6;
    }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  const full = stream(new Float32Array([-1, -1, 3, -1, -1, 3]), 2, [[2, 0]], gl.STATIC_DRAW);
  const blot = stream(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 2, [[2, 0]], gl.STATIC_DRAW);
  const blots = new Float32Array(400 * 3);
  const blotBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, blotBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, blots, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(1, 1);
  gl.bindVertexArray(null);

  const rimTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, rimTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, RAYS, 1, 0, gl.RED, gl.FLOAT, null);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
  gl.enable(gl.BLEND);
  st = {
    canvas, gl, skin, paper, sheet, full, blot, blots, blotBuffer, rimTex, n: 0, pn: 0, bn: 0, soft: [],
    use: {
      body: program(gl, FULL_VS, BODY_FS),
      limb: program(gl, SKIN_VS, LIMB_FS),
      blot: program(gl, BLOT_VS, BLOT_FS),
      mass: program(gl, FULL_VS, MASS_FS),
      page: program(gl, FULL_VS, PAGE_FS),
      sheet: program(gl, SHEET_VS, SHEET_FS),
      paper: program(gl, PAPER_VS, PAPER_FS),
      skin: program(gl, SKIN_VS, SKIN_FS),
    },
  };
  return st;
}

function fit(s, { w, h, dpr }) {
  const { gl, canvas } = s;
  const W = Math.round(w * dpr);
  const H = Math.round(h * dpr);
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const mw = Math.ceil(w * MASS_AT);
  const mh = Math.ceil(h * MASS_AT);
  if (s.soft[0]?.w === mw && s.soft[0]?.h === mh) return;
  for (let i = 0; i < 2; i++) {
    const t = s.soft[i] || { tex: gl.createTexture(), fbo: gl.createFramebuffer() };
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, mw, mh, 0, gl.RGBA, gl.HALF_FLOAT, null);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
    t.w = mw;
    t.h = mh;
    s.soft[i] = t;
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}

// ---- filling the buffers ----

function clear(s) {
  s.n = s.pn = s.bn = 0;
}

const line = [];
const point = (i, x, y, r) => {
  const q = (line[i] ||= [0, 0, 0]);
  q[0] = x;
  q[1] = y;
  q[2] = r;
};

function strip(s, m, seed, keep) {
  const { data } = s.skin;
  if (m < 2 || s.n + m * 2 + 2 >= MAX) return;
  for (let i = 0; i < m; i++) {
    const a = line[i ? i - 1 : 0];
    const b = line[i < m - 1 ? i + 1 : i];
    let dx = b[0] - a[0];
    let dy = b[1] - a[1];
    const e = Math.hypot(dx, dy) || 1;
    dx /= e;
    dy /= e;
    const q = line[i];
    const u = i / (m - 1);
    for (let k = i === 0 ? 0 : 1; k < (i === m - 1 ? 4 : 3); k++) {
      let o = s.n++ * F;
      data[o++] = q[0];
      data[o++] = q[1];
      data[o++] = -dy;
      data[o++] = dx;
      data[o++] = k === 0 || k === 1 ? -1 : 1;
      data[o++] = q[2];
      data[o++] = u;
      data[o++] = keep;
      data[o++] = seed;
      data[o] = 1;
    }
  }
}

function blob(s, x, y, r) {
  if (r < 0.5 || s.bn >= 400) return;
  s.blots.set([x, y, r], s.bn++ * 3);
}

// a scrap or a hole, as a small cloth. `at` says where a point of it is now
const GX = 9;
const GY = 5;
const net = new Float32Array((GX + 1) * (GY + 1) * 3);
function patch(s, g, kind, alpha, at) {
  const { data } = s.paper;
  if (s.pn + GX * GY * 6 >= PAPER_MAX) return;
  const pad = 15 * g.unit;
  for (let j = 0, k = 0; j <= GY; j++)
    for (let i = 0; i <= GX; i++, k += 3) {
      const r = at((i / GX * 2 - 1) * (g.hx + pad), (j / GY * 2 - 1) * (g.hy + pad));
      net[k] = r[0];
      net[k + 1] = r[1];
      net[k + 2] = r[2];
    }
  const vert = (i, j) => {
    const k = (j * (GX + 1) + i) * 3;
    const lx = (i / GX * 2 - 1) * (g.hx + pad);
    const ly = (j / GY * 2 - 1) * (g.hy + pad);
    let o = s.pn++ * PF;
    data[o++] = net[k];
    data[o++] = net[k + 1];
    data[o++] = lx;
    data[o++] = ly;
    data[o++] = g.hx;
    data[o++] = g.hy;
    data[o++] = g.x + lx;
    data[o++] = g.y + ly;
    data[o++] = g.seed;
    data[o++] = kind;
    data[o++] = net[k + 2];
    data[o] = alpha;
  };
  for (let j = 0; j < GY; j++)
    for (let i = 0; i < GX; i++) {
      vert(i, j);
      vert(i, j + 1);
      vert(i + 1, j);
      vert(i + 1, j);
      vert(i, j + 1);
      vert(i + 1, j + 1);
    }
}

function bend(s, w, h, move) {
  const { data } = s.sheet;
  const [sx, sy] = SHEET;
  for (let j = 0, k = 0; j <= sy; j++)
    for (let i = 0; i <= sx; i++, k += 4) {
      // past the screen on every side, so a jolt never shows what is behind the sheet
      const x = (w * i) / sx + (i === 0 ? -60 : i === sx ? 60 : 0);
      const y = (h * j) / sy + (j === 0 ? -60 : j === sy ? 60 : 0);
      const d = move(x, y);
      data[k] = x + d[0];
      data[k + 1] = y + d[1];
      data[k + 2] = x / w;
      data[k + 3] = y / h;
    }
}

// ---- one frame ----

function paint(s, { w, h, unit, ox, oy, rim, rough, all, dark, light, plain, known, holes }) {
  const { gl, use, canvas } = s;
  const size = [w, h];
  const k = 0.085 / unit;
  gl.bindBuffer(gl.ARRAY_BUFFER, s.skin.buffer);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.skin.data, 0, s.n * F);
  gl.bindBuffer(gl.ARRAY_BUFFER, s.blotBuffer);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.blots, 0, s.bn * 3);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, s.rimTex);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, RAYS, 1, gl.RED, gl.FLOAT, rim);

  // where the black is
  gl.bindFramebuffer(gl.FRAMEBUFFER, s.soft[0].fbo);
  gl.viewport(0, 0, s.soft[0].w, s.soft[0].h);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  // a limb crosses itself where it bends, so limbs take the most and not the sum
  gl.blendEquationSeparate(gl.FUNC_ADD, gl.MAX);
  use.body.use({ u_rim: s.rimTex, u_size: size, u_from: [ox, oy], u_k: k });
  gl.bindVertexArray(s.full.vao);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  use.limb.use({ u_size: size, u_cast: [0, 0, 60 * unit], u_k: k });
  gl.bindVertexArray(s.skin.vao);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, s.n);
  if (s.bn) {
    use.blot.use({ u_size: size, u_k: k });
    gl.bindVertexArray(s.blot.vao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, s.bn);
  }
  gl.blendEquation(gl.FUNC_ADD);
  gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER, s.soft[1].fbo);
  use.mass.use({ u_sum: s.soft[0].tex, u_size: size, u_k: k, u_rough: rough, u_all: all, u_unit: unit });
  gl.bindVertexArray(s.full.vao);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.BLEND);

  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  if (light) {
    use.sheet.use({ u_page: light, u_size: size });
    gl.bindVertexArray(s.sheet.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, s.sheet.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.sheet.data);
    gl.drawElements(gl.TRIANGLES, SHEET[0] * SHEET[1] * 6, gl.UNSIGNED_SHORT, 0);
  }
  const scraps = (from, to) => {
    if (to <= from) return;
    use.paper.use({ u_light: light, u_dark: dark, u_size: size, u_unit: unit });
    gl.bindVertexArray(s.paper.vao);
    gl.drawArrays(gl.TRIANGLES, from, to - from);
  };
  if (s.pn) {
    gl.bindBuffer(gl.ARRAY_BUFFER, s.paper.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.paper.data, 0, s.pn * PF);
  }
  scraps(0, holes);
  use.page.use({ u_page: dark || s.soft[1].tex, u_mass: s.soft[1].tex, u_size: size, u_plain: plain, u_known: dark ? known : 0, u_unit: unit });
  gl.bindVertexArray(s.full.vao);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  scraps(holes, s.pn);
  gl.bindVertexArray(s.skin.vao);
  const px = [canvas.width, canvas.height];
  use.skin.use({ u_size: size, u_cast: [0, 5 * unit, 12 * unit], u_mass: s.soft[1].tex, u_px: px, u_unit: unit });
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, s.n);
  use.skin.use({ u_size: size, u_cast: [0, 0, 0], u_mass: s.soft[1].tex, u_px: px, u_unit: unit });
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, s.n);
}

// Adapted from src/venom.js

const TAU = Math.PI * 2;
let ink = [0.03, 0.03, 0.035];
// how fast the story runs. the limbs keep more of their own speed, so it takes its time but still snaps
const TEMPO = 0.5;
const SNAP = 0.78;

const unitOf = (v) => clamp(Math.min(v.h, v.w * 1.25) / 900, 0.55, 1.35);

// ---- what is going to happen ----

// a shove: there in two or three frames, too far, then back
const shove = (x, tau = 0.042, w = 40) => (x <= 0 ? 0 : 1 - Math.exp(-x / tau) * Math.cos(x * w));
const ring = (x, tau, w) => (x <= 0 ? 0 : Math.exp(-x / tau) * Math.sin(x * w));

function plan({ w, h, ox, oy, unit, list }) {
  const r = rng(7717);
  const far = Math.max(...[[0, 0], [w, 0], [0, h], [w, h]].map(([x, y]) => Math.hypot(x - ox, y - oy)));
  // roughly near to far, but it is an animal and not a sweep
  const order = list
    .map((p) => ({ ...p, d: Math.hypot(p.x - ox, p.y - oy) }))
    .sort((a, b) => a.d - b.d)
    .map((p, i) => ({ ...p, rank: i + (r() - 0.5) * 5 }))
    .sort((a, b) => a.rank - b.rank);
  let t = 0.05;
  const grabs = order.map((p, i) => {
    // two or three go together, then a beat
    t += i % 3 === 0 ? 0.05 + 0.025 * r() : 0.01 + 0.012 * r();
    const t0 = i === 0 ? 0.04 : t;
    const th = t0 + 0.055 + (p.d / far) * 0.06;
    const tr = th + 0.055 + 0.06 * r();
    const te = tr + 0.15 + (p.d / far) * 0.1;
    const a = Math.atan2(p.y - oy, p.x - ox);
    return {
      ...p, unit, a, t0, th, tr, te,
      seed: r(),
      side: r() > 0.5 ? 1 : -1,
      arc: 0.1 + 0.2 * r(),
      spin: (r() - 0.5) * 1.9,
      gx: -Math.cos(a) * p.hx * 0.3,
      gy: -Math.sin(a) * p.hy * 0.3,
      pull: (16 + 16 * r()) * unit,
      fat: (9 + 7 * r()) * unit,
      wet: Array.from({ length: 9 }, () => ({ a: a + (r() - 0.5) * 2.6, d: (26 + 105 * r() ** 1.6) * unit, r: (1.6 + 7.5 * r() ** 2.4) * unit })),
      claws: Array.from({ length: 9 }, (_, k) => ({ a: (k / 9) * TAU + (r() - 0.5) * 1.3, len: 0.3 + 1.05 * r() ** 1.4, curl: (r() - 0.5) * 4.4, fat: (1.6 + 4.2 * r() ** 1.6) * unit, seed: r() })),
      // the hole goes on bleeding once the scrap is gone, in jerks
      gush: [0, 0.1 + 0.05 * r(), 0.2 + 0.08 * r(), 0.32 + 0.08 * r()],
      size: (0.75 + 0.5 * r()) * Math.min(270 * unit, far * 0.3),
      rope: null,
    };
  });
  const last = grabs.length ? Math.max(...grabs.map((g) => g.te)) : 0.55;
  const D = last + (grabs.length ? 0.05 : 0.4);

  // the body only grows in lunges. every scrap it swallows is another one, thrown towards the next thing it wants
  const lunges = [
    { t: 0, by: 40 * unit, a: 0, wide: 9 },
    { t: 0.055, by: 46 * unit, a: Math.PI * 0.8, wide: 2.2 },
    { t: 0.1, by: 60 * unit, a: Math.PI * 0.62, wide: 1.1 },
  ];
  const fed = [...grabs].sort((p, q) => p.te - q.te);
  fed.forEach((g, i) => {
    const next = fed[(i + 4) % fed.length];
    lunges.push({ t: g.te - 0.012, by: far * 0.055, a: next.a + (r() - 0.5) * 0.5, wide: 0.5 + 0.5 * r() });
    lunges.push({ t: g.te - 0.012, by: far * 0.022, a: 0, wide: 9 });
  });
  [0.25, 0.13, 0.05].forEach((back, i) => lunges.push({ t: D - back, by: far * (0.13 + 0.06 * i), a: 0, wide: 9 }, { t: D - back + 0.03, by: far * 0.14, a: Math.PI * (0.55 + 0.3 * r()), wide: 0.6 }));

  const limbs = [];
  const N = 30;
  for (let i = 0; i < N; i++) {
    const big = i % 2 === 0;
    limbs.push(limb(r, ((i + (r() - 0.5) * 1.1) / N) * TAU, { len: (big ? 220 + 300 * r() ** 1.5 : 110 + 190 * r()) * unit, fat: (big ? 14 + 13 * r() ** 1.5 : 6 + 6 * r()) * unit, nodes: big ? 13 : 9, unit }));
  }
  // and a few that crawl out of every hole
  for (const g of grabs) for (let i = 0; i < 5; i++) limbs.push({ ...limb(r, g.a + ((i + r() * 0.8) / 5) * TAU, { len: (90 + 170 * r()) * unit, fat: (6 + 8 * r()) * unit, nodes: 10, unit }), from: g });
  const dirs = Array.from({ length: RAYS }, (_, i) => ({ a: (i / RAYS) * TAU, c: Math.cos((i / RAYS) * TAU), s: Math.sin((i / RAYS) * TAU) }));
  for (const l of lunges) l.at = dirs.map((q) => (l.wide > 5 ? 1 : Math.exp(-((Math.atan2(Math.sin(q.a - l.a), Math.cos(q.a - l.a)) / l.wide) ** 2))));
  // the hits you feel
  const knocks = grabs.flatMap((g) => [{ t: g.th, a: g.a, by: 3.2 * unit }, { t: g.tr, a: g.a + Math.PI, by: 5 * unit }]);
  const stops = grabs.filter((_, i) => i % 4 === 1).map((g) => g.th + 0.004);
  return { D, far, grabs, lunges, limbs, dirs, knocks, stops, rim: new Float32Array(RAYS) };
}

function limb(r, a, o) {
  const l = {
    a: ((a % TAU) + TAU) % TAU, len: o.len, fat: o.fat, n: o.nodes,
    lean: (r() - 0.5) * 1.5, bend: (r() - 0.5) * 3, hook: (r() - 0.5) * 4, kink: 0.5 + 0.9 * r(),
    beat: 2.2 + 2.6 * r(), seed: r() * 90, stiff: 0.5 + 0.6 * r(),
    p: new Float32Array(o.nodes * 2), v: new Float32Array(o.nodes * 2), born: false, kids: [],
  };
  const many = o.fat > 9 * o.unit ? 2 : r() < 0.5 ? 1 : 0;
  for (let k = 0; k < many; k++)
    l.kids.push({ at: Math.round(o.nodes * (0.25 + 0.4 * r())), side: k ? -1 : 1, open: 0.5 + 0.8 * r(), n: 7, len: o.len * (0.25 + 0.4 * r()), fat: o.fat * (0.2 + 0.16 * r()), bend: (r() - 0.5) * 4, hook: 0, kink: 0.6, stiff: 0.5, seed: r() * 90, p: new Float32Array(14), v: new Float32Array(14), born: false });
  return l;
}

// where a tip is, at any time. the strike gets faster until it hits, the tear sticks and slips, the haul is a yank
const tipAt = (me, g, t, out) => {
  const tx = g.x + g.gx;
  const ty = g.y + g.gy;
  const bx = Math.cos(g.a);
  const by = Math.sin(g.a);
  if (t <= g.th) {
    const u = clamp((t - g.t0) / (g.th - g.t0)) ** 1.5;
    const side = Math.sin(u * Math.PI) * g.arc * 0.5 * g.side * g.d;
    out[0] = lerp(me.ox, tx, u) - by * side;
    out[1] = lerp(me.oy, ty, u) + bx * side;
  } else if (t <= g.tr) {
    const u = (t - g.th) / (g.tr - g.th);
    const slip = (Math.floor(u * 3) + clamp((u * 3 % 1) * 4)) / 4 + 0.25 * u;
    const e = g.pull * slip + ring(t - g.th, 0.02, 120) * 5 * g.unit;
    out[0] = tx - bx * e;
    out[1] = ty - by * e;
  } else {
    const u = clamp((t - g.tr) / (g.te - g.tr));
    const k = u ** 1.7;
    const side = Math.sin(Math.min(1, u * 1.05) * Math.PI) * g.arc * -g.side * g.d * 0.8;
    out[0] = lerp(tx - bx * g.pull, me.ox, k) - by * side;
    out[1] = lerp(ty - by * g.pull, me.oy, k) + bx * side;
  }
  return out;
};

const tip = [0, 0];
function move(me, dt) {
  const { body, unit, ox, oy } = me;
  const { D, grabs, lunges, limbs, rim, dirs, stops } = body;
  me.sec += dt;
  me.pace += ((me.dir > 0 ? 0.88 : -1) - me.pace) * (1 - Math.exp(-dt / (me.sec < 0.02 ? 0.001 : 0.035)));
  let step = (me.pace * dt * TEMPO) / SNAP;
  // a hit stops the world for two frames
  if (me.stop > 0) {
    me.stop -= dt;
    step *= 0.12;
  }
  const was = me.T;
  me.T = clamp(me.T + step, 0, D);
  for (const x of stops) {
    if ((was < x) !== (me.T < x) && !me.stops.has(x)) {
      me.stop = 0.02;
      me.stops.add(x);
    }
  }

  const T = me.T;
  const live = lunges.filter((l) => T > l.t);
  let mean = 0;
  for (let i = 0; i < RAYS; i++) {
    const q = dirs[i];
    let d = 0;
    for (const l of live) d += l.by * l.at[i] * shove(T - l.t);
    // it never holds still
    d *= 1 + (noise(q.c * 1.8 + 9 + me.sec * 2.4, q.s * 1.8 + 5) - 0.5) * 0.34;
    rim[i] = d;
    mean += d / RAYS;
  }
  const kick = mean - me.R;
  me.R = mean;

  const size = clamp(mean / (300 * unit), 0, 1) ** 0.62;
  for (const l of limbs) {
    let x, y, k;
    if (l.from) {
      const g = l.from;
      const R = bleed(g, T, D);
      k = clamp(R / (90 * unit), 0, 1);
      x = g.x + Math.cos(l.a) * R * 0.8;
      y = g.y + Math.sin(l.a) * R * 0.8;
    } else {
      const i = Math.floor((l.a / TAU) * RAYS) % RAYS;
      k = size;
      x = ox + dirs[i].c * rim[i];
      y = oy + dirs[i].s * rim[i];
    }
    if (k < 0.04) {
      l.born = false;
      continue;
    }
    // twitches: mostly it hangs there, then it whips
    const n = noise(me.sec * l.beat + l.seed, l.seed) - 0.5;
    l.dir = l.a + l.lean * 0.5 + n * Math.abs(n) * 9;
    const jolt = Math.abs(kick) > 3 * unit ? kick * 30 : 0;
    chain(l, dt, x, y, l.dir, (l.len * k) / (l.n - 1), k, jolt);
    for (const c of l.kids) {
      const i = c.at * 2;
      const h = Math.atan2(l.p[i + 1] - l.p[i - 1], l.p[i] - l.p[i - 2]);
      chain(c, dt, l.p[i], l.p[i + 1], h + c.side * c.open + (noise(me.sec * 4 + c.seed, 3) - 0.5) * 1.6, (c.len * k) / (c.n - 1), k, 0);
    }
  }
  for (const g of grabs) rope(me, g, dt);
}

const bleed = (g, T, D) => {
  if (T <= g.tr) return 0;
  let k = 0;
  for (const x of g.gush) k += 0.13 * shove(T - g.tr - x, 0.03, 34);
  return g.size * (k + 0.75 * clamp((T - g.tr) / (D - g.tr)) ** 1.8);
};

// joints with weight, on springs that want a crooked shape. loose enough to be thrown
function chain(l, dt, x, y, dir, seg, k, jolt) {
  const { p, v, n } = l;
  const mx = x - p[0];
  const my = y - p[1];
  const swell = l.born ? k / l.k : 1;
  l.k = k;
  p[0] = x;
  p[1] = y;
  let rx = x;
  let ry = y;
  for (let j = 1; j < n; j++) {
    const s = j / (n - 1);
    const h = dir + l.bend * s * s * 0.7 + l.hook * s * s * s * 0.5 + (noise(j * 1.7 + l.seed, 7) - 0.5) * 2 * l.kink;
    rx += Math.cos(h) * seg;
    ry += Math.sin(h) * seg;
    const i = j * 2;
    if (!l.born) {
      p[i] = rx;
      p[i + 1] = ry;
      v[i] = v[i + 1] = 0;
      continue;
    }
    const stiff = lerp(1300, 190, Math.sqrt(s)) * l.stiff;
    const damp = 2 * 0.3 * Math.sqrt(stiff);
    const ride = 1 - 0.3 * s * k;
    p[i] = x + (p[i] + mx * ride - x) * swell;
    p[i + 1] = y + (p[i + 1] + my * ride - y) * swell;
    const throw_ = jolt * (noise(j + l.seed, l.k * 40) - 0.5) * s;
    v[i] += ((rx - p[i]) * stiff - v[i] * damp) * dt - Math.sin(h) * throw_;
    v[i + 1] += ((ry - p[i + 1]) * stiff - v[i + 1] * damp) * dt + Math.cos(h) * throw_;
    p[i] += v[i] * dt;
    p[i + 1] += v[i + 1] * dt;
    const dx = p[i] - p[i - 2];
    const dy = p[i + 1] - p[i - 1];
    const e = Math.hypot(dx, dy) || 1e-3;
    const ok = clamp(e, seg * 0.7, seg * 1.45);
    if (ok !== e) {
      p[i] = p[i - 2] + (dx / e) * ok;
      p[i + 1] = p[i - 1] + (dy / e) * ok;
    }
  }
  l.born = true;
}

// the arm that has hold of something: a rope between the mouth and the tip. slack when thrown, a bar when it pulls
const JOINTS = 17;
function rope(me, g, dt) {
  const T = me.T;
  if (T <= g.t0 || T >= g.te + 0.05) {
    g.rope = null;
    return;
  }
  tipAt(me, g, T, tip);
  const [x, y] = tip;
  const { unit } = me;
  const from = g.a + g.side * (0.25 + g.arc * 2);
  const out = Math.min(me.R * 0.62, Math.hypot(x - me.ox, y - me.oy) * 0.5);
  const ox = me.ox + Math.cos(from) * out;
  const oy = me.oy + Math.sin(from) * out;
  const dx = x - ox;
  const dy = y - oy;
  const d = Math.hypot(dx, dy) || 1;
  const nx = -dy / d;
  const ny = dx / d;
  const taut = T > g.th && T < g.tr ? 1 : T >= g.tr ? 0.25 : 0;
  const curl = (1 - taut) * d * g.arc * 0.55 * g.side * (T < g.th ? 1 : -1.3);
  const hum = ring(T - g.th, 0.05, 190) * 11 * unit + ring(T - g.tr, 0.07, 90) * 30 * unit;
  const fresh = !g.rope;
  g.rope ||= { p: new Float32Array(JOINTS * 2), v: new Float32Array(JOINTS * 2) };
  const { p, v } = g.rope;
  for (let j = 0; j < JOINTS; j++) {
    const s = j / (JOINTS - 1);
    const b = Math.sin(s * Math.PI);
    const w = (noise(s * 5 + g.seed * 50, me.sec * 3) - 0.5) * 2 * Math.min(d * 0.16, 50 * unit) * b * (1 - taut * 0.72);
    const off = curl * b * (0.6 + 0.8 * s) + w + hum * Math.sin(s * TAU);
    const rx = ox + dx * s + nx * off;
    const ry = oy + dy * s + ny * off;
    const i = j * 2;
    if (fresh || j === 0 || j === JOINTS - 1) {
      p[i] = rx;
      p[i + 1] = ry;
      v[i] = v[i + 1] = 0;
      continue;
    }
    const k = lerp(2600, 14000, taut);
    const damp = 2 * 0.34 * Math.sqrt(k);
    v[i] += ((rx - p[i]) * k - v[i] * damp) * dt;
    v[i + 1] += ((ry - p[i + 1]) * k - v[i + 1] * damp) * dt;
    p[i] += v[i] * dt;
    p[i + 1] += v[i + 1] * dt;
  }
}

// ---- turning that into shapes ----

// knots: a limb is never an even taper
const knot = (u, seed) => 0.72 + 0.62 * noise(u * 7 + seed, seed * 3.1) + 0.25 * noise(u * 19 + seed, 4);

function curve(s, p, n, sub, shape, seed, keep, lead) {
  let m = 0;
  const all = (n - 1) * sub + (lead ? 4 : 0);
  if (lead)
    for (let i = 0; i < 4; i++, m++) point(m, p[0] - lead[0] * (1 - i / 4), p[1] - lead[1] * (1 - i / 4), shape(m / all));
  for (let j = 0; j < n - 1; j++) {
    const a = Math.max(0, j - 1) * 2;
    const b = j * 2;
    const c = (j + 1) * 2;
    const d = Math.min(n - 1, j + 2) * 2;
    for (let k = 0; k < sub; k++, m++) {
      const t = k / sub;
      const t2 = t * t;
      const t3 = t2 * t;
      const w0 = -0.5 * t3 + t2 - 0.5 * t;
      const w1 = 1.5 * t3 - 2.5 * t2 + 1;
      const w2 = -1.5 * t3 + 2 * t2 + 0.5 * t;
      const w3 = 0.5 * t3 - 0.5 * t2;
      point(m, p[a] * w0 + p[b] * w1 + p[c] * w2 + p[d] * w3, p[a + 1] * w0 + p[b + 1] * w1 + p[c + 1] * w2 + p[d + 1] * w3, shape(m / all));
    }
  }
  point(m, p[(n - 1) * 2], p[(n - 1) * 2 + 1], shape(1));
  strip(s, m + 1, seed, keep);
}

// where one point of a torn scrap is. the held end goes first and the rest is dragged after it
const spot = [0, 0, 1];
const pose = [0, 0];
function scrapAt(me, g, lx, ly) {
  const qx = lx - g.gx;
  const qy = ly - g.gy;
  const q = Math.hypot(qx, qy);
  const reach = q / Math.hypot(g.hx, g.hy);
  const t = me.T - 0.016 * reach * (me.dir > 0 ? 1 : -1) * clamp((me.T - g.tr) / 0.03);
  tipAt(me, g, t, pose);
  const held = Math.exp(-q / (55 * me.unit));
  const lift = clamp((t - g.tr) / 0.028);
  const hx = g.x + lx + (pose[0] - g.x - g.gx) * held;
  const hy = g.y + ly + (pose[1] - g.y - g.gy) * held;
  spot[2] = 1 - 0.1 * (1 - held) * (1 - lift);
  if (lift <= 0) {
    spot[0] = hx;
    spot[1] = hy;
    return spot;
  }
  const u = clamp((t - g.tr) / (g.te - g.tr));
  const near = Math.hypot(pose[0] - me.ox, pose[1] - me.oy);
  const scale = clamp(near / (170 * me.unit) + 0.04, 0.04, 1) ** 0.8;
  const a = g.spin * u + Math.sin(u * 9 + g.seed * 9) * 0.12;
  // it folds as it goes
  const fold = Math.sin(qx * 0.035 / me.unit + t * 46 + g.seed * 20) * Math.min(1, u * 5);
  const c = Math.cos(a) * scale * (1 - 0.1 * Math.abs(fold));
  const s = Math.sin(a) * scale;
  const x = pose[0] + c * qx - s * qy;
  const y = pose[1] + s * qx + c * qy + fold * 7 * me.unit * scale;
  spot[0] = lerp(hx, x, lift);
  spot[1] = lerp(hy, y, lift);
  spot[2] = lerp(spot[2], (0.9 + fold * 0.17) * clamp(near / (120 * me.unit) + 0.15), lift);
  return spot;
}

const hung = [0, 0];
function draw(s, me) {
  const { body, unit, w, h, T, ox, oy } = me;
  const { D, grabs, limbs, knocks, rim } = body;
  clear(s);
  const out = 380 * unit;

  let jx = 0;
  let jy = 0;
  for (const k of knocks) {
    const x = T - k.t;
    if (x <= 0 || x > 0.3) continue;
    const e = k.by * Math.exp(-x / 0.045) * Math.cos(x * 85);
    jx += Math.cos(k.a) * e;
    jy += Math.sin(k.a) * e;
  }
  const busy = grabs.filter((g) => T > g.th && T < g.tr + 0.25);
  if (me.light) {
    for (const g of busy) {
      if (T < g.tr) {
        tipAt(me, g, T, tip);
        g.mx = tip[0] - g.x - g.gx;
        g.my = tip[1] - g.y - g.gy;
      } else {
        const e = -g.pull * Math.exp(-(T - g.tr) / 0.05) * Math.cos((T - g.tr) * 70);
        g.mx = Math.cos(g.a) * e;
        g.my = Math.sin(g.a) * e;
      }
    }
    // the whole sheet jolts, and is dragged along round every grip
    bend(s, w, h, (x, y) => {
      hung[0] = jx;
      hung[1] = jy;
      for (const g of busy) {
        const dx = (x - g.x) / (g.hx + 90 * unit);
        const dy = (y - g.y) / (g.hy + 70 * unit);
        const e = Math.exp(-(dx * dx + dy * dy)) * 0.8;
        hung[0] += g.mx * e;
        hung[1] += g.my * e;
      }
      return hung;
    });
    for (const g of grabs) if (T > g.th) patch(s, g, 0, 1, (x, y) => ((spot[0] = g.x + x + jx), (spot[1] = g.y + y + jy), (spot[2] = 1), spot));
  }
  const holes = s.pn;
  if (me.light) for (const g of grabs) if (T > g.th && T < g.te) patch(s, g, 1, 1, (x, y) => scrapAt(me, g, x, y));

  for (const g of grabs) {
    const hit = shove(T - g.th, 0.016, 60);
    if (hit > 0 && T < g.te + 0.3) for (const b of g.wet) blob(s, g.x + Math.cos(b.a) * b.d * (0.6 + 0.4 * hit), g.y + Math.sin(b.a) * b.d * (0.6 + 0.4 * hit), b.r * hit);
    const R = bleed(g, T, D);
    if (R > 1) {
      blob(s, g.x, g.y, R);
      // wide things bleed all along
      if (g.hx > 70 * unit) {
        blob(s, g.x - g.hx * 0.6, g.y, R * 0.72);
        blob(s, g.x + g.hx * 0.6, g.y, R * 0.8);
      }
    }
  }
  for (const l of limbs) {
    if (!l.born || l.p[0] < -out || l.p[1] < -out || l.p[0] > w + out || l.p[1] > h + out) continue;
    const fat = l.fat * lerp(0.3, 1, l.k);
    for (const c of l.kids) curve(s, c.p, c.n, 3, (u) => Math.max(0.2, c.fat * lerp(0.4, 1, l.k) * (1 - u) ** 1.1 * knot(u, c.seed)), c.seed, 0);
    const back = Math.min(fat * 2.6, me.R * 0.8);
    curve(s, l.p, l.n, 3, (u) => Math.max(0.2, fat * (u < 0.16 ? Math.sin((u / 0.16) * 1.5708) : (1 - (u - 0.16) / 0.84) ** 1.35) * knot(u, l.seed)), l.seed, 0, [Math.cos(l.a) * back, Math.sin(l.a) * back]);
  }
  for (const g of grabs) {
    if (!g.rope) continue;
    const on = clamp((T - g.t0) / 0.02) * clamp((g.te + 0.05 - T) / 0.05);
    const { p } = g.rope;
    const thin = T > g.th && T < g.tr ? 0.78 : 1;
    const fat = g.fat * on * thin;
    // a second cord wound round the first
    const q = (g.cord ||= new Float32Array(JOINTS * 2));
    for (let j = 0; j < JOINTS; j++) {
      const a = Math.max(0, j - 1) * 2;
      const b = Math.min(JOINTS - 1, j + 1) * 2;
      const e = Math.hypot(p[b] - p[a], p[b + 1] - p[a + 1]) || 1;
      const off = Math.sin(j * 1.15 + g.seed * 20 + me.sec * 9) * fat * 0.95;
      q[j * 2] = p[j * 2] - ((p[b + 1] - p[a + 1]) / e) * off;
      q[j * 2 + 1] = p[j * 2 + 1] + ((p[b] - p[a]) / e) * off;
    }
    curve(s, q, JOINTS, 3, (u) => Math.max(0.2, fat * 0.34 * knot(u, g.seed * 7 + 3)), g.seed + 0.3, 1);
    curve(s, p, JOINTS, 3, (u) => Math.max(0.3, fat * lerp(1.25, 0.42, u ** 0.7) * knot(u, g.seed * 40)), g.seed, 1);
    claws(s, me, g, on);
  }

  const dark = me.dark;
  me.known = dark ? Math.min(1, me.known + (me.sec < 0.03 ? 1 : 0.12)) : 0;
  paint(s, {
    w, h, unit, ox, oy, rim, holes, dark, light: me.light, plain: ink, known: me.known,
    rough: unit * (5 + 40 * clamp((T - 0.03) / 0.3)),
    all: 420 * unit * clamp((T - (D - 0.06)) / 0.055) ** 2,
  });
}

// splayed out as it comes, shut on what it hits
const claw = new Float32Array(10);
function claws(s, me, g, on) {
  const { T, unit } = me;
  const { p } = g.rope;
  const e = (JOINTS - 1) * 2;
  const head = Math.atan2(p[e + 1] - p[e - 3], p[e] - p[e - 4]);
  const shut = clamp((T - g.th + 0.012) / 0.02);
  const near = Math.hypot(p[e] - me.ox, p[e + 1] - me.oy);
  const scale = T > g.tr ? clamp(near / (170 * unit) + 0.1, 0.1, 1) ** 0.8 : 1;
  const turn = T > g.tr ? g.spin * clamp((T - g.tr) / (g.te - g.tr)) : 0;
  for (const c of g.claws) {
    const wrap = Math.min(Math.abs(g.hx / (Math.cos(c.a) || 0.01)), Math.abs(g.hy / (Math.sin(c.a) || 0.01)), 78 * unit) + 12 * unit;
    const open = Math.atan2(Math.sin(c.a - head), Math.cos(c.a - head)) * 0.42;
    const a = lerp(head + open, c.a + turn, shut);
    const len = lerp(34 * unit, wrap, shut) * c.len * scale * on;
    let x = p[e];
    let y = p[e + 1];
    for (let j = 0; j < 5; j++) {
      claw[j * 2] = x;
      claw[j * 2 + 1] = y;
      const k = a + c.curl * (j / 4) * (shut > 0.5 ? 1 : 0.3) + (noise(j * 2 + c.seed * 30, me.sec * 5) - 0.5) * 0.9;
      x += (Math.cos(k) * len) / 4;
      y += (Math.sin(k) * len) / 4;
    }
    curve(s, claw, 5, 4, (u) => Math.max(0.2, c.fat * scale * on * 1.5 * (1 - u) ** 0.8 * knot(u, c.seed * 9)), c.seed, 2);
  }
}

// Theme Flow owns theme state and calls this once per accepted click.
export async function playVenomEffect(control, toDark, flip, speed, signal) {
  const s = stage();
  const { canvas, gl } = s;
  const w = document.documentElement.clientWidth;
  const h = innerHeight;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const unit = unitOf({ w, h });
  const bounds = control.getBoundingClientRect();
  const ox = clamp(bounds.left + bounds.width / 2, 0, w);
  const oy = clamp(bounds.top + bounds.height / 2, 0, h);
  const textures = [];
  try {
    // Capture at click time so snapshots match current scroll and visible content.
    const [light, dark] = await Promise.all([capturePage(dpr, false), capturePage(dpr, true)]);
    if (signal.aborted || gl.isContextLost()) return;
    for (const picture of [light, dark]) {
      const texture = gl.createTexture();
      if (!texture) throw new Error('Venom could not allocate a page texture');
      textures.push(texture);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    }
    const list = pieces({ w, h, unit, avoid: control, max: w < 640 ? 9 : 13 });
    const body = plan({ w, h, ox, oy, unit, list });
    const me = { w, h, body, ox, oy, unit, sec: 0, T: toDark ? 0.012 : body.D - 0.05, pace: toDark ? 1 : -1, dir: toDark ? 1 : -1, stop: 0, stops: new Set(), last: null, known: 0, light: textures[0], dark: textures[1], R: 0 };
    ink = ground(true).rgb;
    fit(s, { w, h, dpr });
    canvas.style.cssText = 'position:fixed;inset:0;width:' + w + 'px;height:' + h + 'px;z-index:2147483000;pointer-events:none';
    document.body.append(canvas);
    await new Promise((resolve, reject) => {
      let request = 0;
      const finish = () => {
        cancelAnimationFrame(request);
        signal.removeEventListener('abort', finish);
        canvas.removeEventListener('webglcontextlost', finish);
        resolve();
      };
      const frame = (time) => {
        try {
          const dt = me.last === null ? 0.008 : clamp((time - me.last) / 1000, 0.001, 0.06);
          me.last = time;
          const steps = Math.max(1, Math.round(dt / 0.0042));
          for (let i = 0; i < steps; i++) move(me, (dt / steps) * SNAP * speed);
          if (toDark ? me.T >= body.D : me.T <= 0.004) return finish();
          draw(s, me);
          request = requestAnimationFrame(frame);
        } catch (error) {
          reject(error);
          finish();
        }
      };
      signal.addEventListener('abort', finish, { once: true });
      canvas.addEventListener('webglcontextlost', finish, { once: true });
      frame(performance.now());
    });
    flip();
  } finally {
    canvas.remove();
    for (const texture of textures) gl.deleteTexture(texture);
  }
}
