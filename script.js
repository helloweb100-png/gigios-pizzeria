/* ==========================================================================
   Gigio's Pizzeria · script.js
   Orden: constantes → utilidades → cargador → encabezado/menú/progreso →
   generador de pizza → hero + brasas → revelados → manifiesto → anatomía →
   tamaños/tilt/contadores → bento → carta abierta + dialog → sabores →
   armador → ruta moto → odómetro → formulario → enlaces WhatsApp → cursor → tick()
   ========================================================================== */

/* ---------- 1. Constantes ---------- */
const WHATSAPP_NUMERO = "523317163161"; // Único lugar donde vive el número. Vacío = se oculta todo lo de WhatsApp.

/* ---------- 2. Utilidades ---------- */
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const map = (v, a, b) => clamp((v - a) / (b - a));
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const root = document.documentElement;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE = matchMedia('(pointer:fine)').matches;
const NS = 'http://www.w3.org/2000/svg';
let vw = innerWidth, vh = innerHeight;
let forzar = true;

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);
/** Progreso de un elemento al cruzar la ventana (0 al entrar por abajo, 1 al salir por arriba). */
function prog(el) { const r = el.getBoundingClientRect(); return clamp((vh - r.top) / (vh + r.height)); }
/** Progreso de un contenedor con escenario sticky (0 al fijarse, 1 al soltarse). */
function progPin(el) { const r = el.getBoundingClientRect(); const d = r.height - vh; return d <= 0 ? 0 : clamp(-r.top / d); }
function tween(from, to, ms, cb) {
  if (RM) { cb(to); return; }
  const t0 = performance.now();
  (function paso(now) {
    const k = clamp((now - t0) / ms);
    cb(Math.round(lerp(from, to, easeOut(k))));
    if (k < 1) requestAnimationFrame(paso);
  })(t0);
}

/** Modos de la página: scrub (pins) y pin (sabores horizontales). Sin ellos todo queda en layout estático. */
function modos() {
  const est = RM || innerHeight < 360;
  const antes = root.classList.contains('scrub');
  root.classList.toggle('scrub', !est);
  root.classList.toggle('pin', !est && innerWidth >= 900);
  if (antes && est) limpiarScrub();
}

/* ---------- 3. Cargador ---------- */
function cargador() {
  const c = $('#cargador');
  let hecho = false;
  const fin = () => {
    if (hecho) return; hecho = true;
    if (c) c.hidden = true;
    root.classList.remove('cargando');
    root.classList.add('listo');
    forzar = true;
    setTimeout(() => { setupSab(); setupRuta(); forzar = true; }, 100);
  };
  if (!c) { fin(); return; }
  const cunas = $('#cg-cunas');
  const ps = [];
  for (let i = 0; i < 8; i++) {
    const a0 = ((i * 45 - 90 + 4) * Math.PI) / 180, a1 = (((i + 1) * 45 - 90 - 4) * Math.PI) / 180;
    const P = (r, a) => `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('class', 'cg-c');
    p.setAttribute('d', `M${P(100, a0)} A100 100 0 0 1 ${P(100, a1)} L${P(82, a1)} A82 82 0 0 0 ${P(82, a0)} Z`);
    cunas.appendChild(p); ps.push(p);
  }
  const num = $('#cg-num'), anillo = $('#cg-anillo');
  const dur = RM ? 400 : 1500, t0 = performance.now();
  (function paso(now) {
    const t = now - t0, k = clamp(t / dur), e = 1 - Math.pow(1 - k, 3);
    num.textContent = String(Math.round(e * 100)).padStart(3, '0');
    anillo.style.strokeDashoffset = 440 * (1 - e);
    ps.forEach((p, i) => p.classList.toggle('on', t > 150 + i * 140));
    if (k < 1) requestAnimationFrame(paso);
    else { c.classList.add('salida'); setTimeout(fin, RM ? 100 : 520); }
  })(t0);
  setTimeout(fin, 2300); // respaldo
}

/* ---------- 4. Encabezado, menú y progreso ---------- */
const enc = $('#encabezado'), barra = $('#progreso');
function menu() {
  const b = $('#burger'), m = $('#menu');
  const set = open => {
    m.classList.toggle('open', open);
    b.setAttribute('aria-expanded', open);
    m.setAttribute('aria-hidden', !open);
    b.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    root.classList.toggle('menu-open', open);
  };
  b.addEventListener('click', () => set(!m.classList.contains('open')));
  $$('a', m).forEach(a => a.addEventListener('click', () => set(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && m.classList.contains('open')) { set(false); b.focus(); } });
  addEventListener('resize', () => { if (innerWidth >= 900) set(false); });
}

/* ---------- 5. Generador de pizza procedural ---------- */
const ING = {
  salami:    { n: 'salami', c: '#A8423F', sep: 38, f: R => `<circle r="20" fill="#A8423F" stroke="#7E2C2A" stroke-width="2"/>${pts(R, 6, 12, 2.2, 'rgba(255,220,210,.65)')}` },
  salchicha: { n: 'salchicha', c: '#C98A5B', sep: 34, f: () => `<circle r="17" fill="#C98A5B" stroke="#9C6238" stroke-width="2"/><circle r="9" fill="none" stroke="#9C6238" stroke-width="3"/>` },
  peperoni:  { n: 'peperoni', c: '#C0301F', sep: 42, f: R => `<circle r="22" fill="#C0301F" stroke="#8E1E12" stroke-width="2"/>${pts(R, 5, 14, 2.6, '#E85D45')}` },
  jamon:     { n: 'jamón', c: '#F0A0A5', sep: 40, f: () => `<rect x="-19" y="-15" width="38" height="30" rx="9" fill="#F0A0A5" stroke="#D77E86" stroke-width="2"/>` },
  tocino:    { n: 'tocino', c: '#A63A2A', sep: 44, f: () => `<path d="M-26 0q6.5-12 13 0t13 0 13 0 13 0" fill="none" stroke="#A63A2A" stroke-width="9" stroke-linecap="round"/><path d="M-26 -1q6.5-12 13 0t13 0 13 0 13 0" fill="none" stroke="#E07A5F" stroke-width="3" stroke-linecap="round"/>` },
  chorizo:   { n: 'chorizo', c: '#D2541E', sep: 40, f: R => [[0, 0], [10, 4], [-9, 6], [4, -9], [-4, -8]].map(([x, y]) => `<circle cx="${x + (R() - .5) * 3}" cy="${y + (R() - .5) * 3}" r="8" fill="#D2541E" stroke="#A33C12" stroke-width="1.2"/>`).join('') },
  pina:      { n: 'piña', c: '#FFD84A', sep: 38, f: () => `<path d="M0 12L-13-10.5A26 26 0 0 1 13-10.5Z" fill="#FFD84A" stroke="#E8A91B" stroke-width="2.5" stroke-linejoin="round"/>` },
  cebolla:   { n: 'cebolla', c: '#F3E4F0', sep: 40, f: () => `<path d="M-22 6A22 22 0 0 1 22 6" fill="none" stroke="#B07DB8" stroke-width="7" stroke-linecap="round"/><path d="M-22 6A22 22 0 0 1 22 6" fill="none" stroke="#F3E4F0" stroke-width="3.6" stroke-linecap="round"/>` },
  pimiento:  { n: 'pimiento', c: '#2E9E48', sep: 40, f: () => `<path d="M-20 8A22 22 0 0 1 20 8" fill="none" stroke="#1F7A35" stroke-width="9" stroke-linecap="round"/><path d="M-20 8A22 22 0 0 1 20 8" fill="none" stroke="#2E9E48" stroke-width="5" stroke-linecap="round"/>` },
  champinon: { n: 'champiñón', c: '#F1E7D3', sep: 42, f: () => `<rect x="-7" y="2" width="14" height="16" rx="4" fill="#F1E7D3" stroke="#BFA98A" stroke-width="2"/><path d="M-22 4C-22-22 22-22 22 4Z" fill="#F1E7D3" stroke="#BFA98A" stroke-width="2.4" stroke-linejoin="round"/>` },
  jalapeno:  { n: 'jalapeño', c: '#4FB04A', sep: 34, f: R => `<circle r="13" fill="none" stroke="#4FB04A" stroke-width="6"/><circle r="13" fill="none" stroke="#2F7A2C" stroke-width="1" stroke-dasharray="3 5"/>${pts(R, 3, 5, 1.4, '#CFE9A0')}` },
  aceituna:  { n: 'aceituna negra', c: '#1B1B1B', sep: 30, f: () => `<circle r="11" fill="none" stroke="#1B1B1B" stroke-width="7"/>` }
};
const ING_ORDER = ['salami', 'salchicha', 'peperoni', 'jamon', 'tocino', 'chorizo', 'pina', 'cebolla', 'pimiento', 'champinon', 'jalapeno', 'aceituna'];
function pts(R, n, rad, sz, col) {
  let s = '';
  for (let i = 0; i < n; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * rad; s += `<circle cx="${(Math.cos(a) * d).toFixed(1)}" cy="${(Math.sin(a) * d).toFixed(1)}" r="${sz}" fill="${col}"/>`; }
  return s;
}
let PID = 0;
const PZ = {};

function crearPizza(svg, o = {}) {
  const id = 'pz' + (++PID), sem = o.semilla || 1, caps = o.capas || null, deco = !!o.decorativa;
  const has = n => !caps || caps.includes(n);
  const R = mulberry32(sem * 7919 + 13);
  let s = `<defs>
    <radialGradient id="${id}m"><stop offset="0" stop-color="#F5CD7C"/><stop offset="1" stop-color="#D99A3C"/></radialGradient>
    <radialGradient id="${id}s"><stop offset="0" stop-color="#E8523A"/><stop offset="1" stop-color="#B92E1C"/></radialGradient>
    <radialGradient id="${id}q"><stop offset="0" stop-color="#FFE08A"/><stop offset="1" stop-color="#F6C453"/></radialGradient></defs>`;
  if (has('masa')) s += `<g class="masa"><circle r="285" fill="url(#${id}m)" stroke="#B8741F" stroke-width="3"/><circle r="252" fill="rgba(255,238,184,.3)"/></g>`;
  if (has('salsa')) s += `<g class="salsa"><circle r="246" fill="url(#${id}s)"/></g>`;
  if (has('queso')) {
    let b = '';
    for (let i = 0; i < 14; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * 190; b += `<ellipse cx="${(Math.cos(a) * d).toFixed(0)}" cy="${(Math.sin(a) * d).toFixed(0)}" rx="${20 + R() * 22}" ry="${12 + R() * 16}" transform="rotate(${(R() * 180).toFixed(0)} ${(Math.cos(a) * d).toFixed(0)} ${(Math.sin(a) * d).toFixed(0)})" fill="rgba(255,244,205,.5)"/>`; }
    s += `<g class="queso"><circle r="236" fill="url(#${id}q)"/>${b}</g>`;
  }
  if (has('tuesta')) {
    let b = '';
    for (let i = 0; i < 18; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * 210; b += `<ellipse cx="${(Math.cos(a) * d).toFixed(0)}" cy="${(Math.sin(a) * d).toFixed(0)}" rx="${14 + R() * 20}" ry="${9 + R() * 14}" fill="#C98A2B"/>`; }
    s += `<g class="tuesta">${b}</g>`;
  }
  if (has('ings')) s += `<g class="ings"></g>`;
  if (deco && has('albahaca')) {
    let b = '';
    for (let i = 0; i < 7; i++) { const a = R() * 6.283, d = 40 + Math.sqrt(R()) * 150; b += `<g transform="translate(${(Math.cos(a) * d).toFixed(0)} ${(Math.sin(a) * d).toFixed(0)}) rotate(${(R() * 360).toFixed(0)})"><path d="M0 0C8-16 24-16 32 0 24 16 8 16 0 0Z" fill="#2F8F46" stroke="#1F6B33" stroke-width="1.5"/><path d="M2 0H28" stroke="#1F6B33" stroke-width="1.5"/></g>`; }
    s += `<g class="albahaca">${b}</g>`;
  }
  if (has('cortes')) {
    let b = '';
    for (let i = 0; i < 8; i++) { const a = (i * 45 + 22.5) * Math.PI / 180; b += `<path d="M0 0L${(Math.cos(a) * 285).toFixed(1)} ${(Math.sin(a) * 285).toFixed(1)}" stroke="rgba(80,40,0,.35)" stroke-width="2"/>`; }
    s += `<g class="cortes">${b}</g>`;
  }
  svg.setAttribute('viewBox', '-300 -300 600 600');
  svg.innerHTML = s;
  const ingsG = $('.ings', svg);
  const act = new Map();
  let cache = null, idx = 0;

  function construir(n) {
    const def = ING[n], Rn = mulberry32(sem * 131 + hash(n)), cnt = 8 + Math.floor(Rn() * 7), puntos = [];
    let h = '';
    for (let k = 0; k < cnt; k++) {
      let x = 0, y = 0;
      for (let t = 0; t < 14; t++) {
        const a = Rn() * 6.283, r = Math.sqrt(Rn()) * 205;
        x = Math.cos(a) * r; y = Math.sin(a) * r;
        if (puntos.every(p => (p[0] - x) ** 2 + (p[1] - y) ** 2 > def.sep ** 2)) break;
      }
      puntos.push([x, y]);
      h += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(Rn() * 360).toFixed(0)})"><g class="pe"><g class="pz" style="--i:${idx++}">${def.f(Rn)}</g></g></g>`;
    }
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'ing-' + n);
    g.innerHTML = h;
    return g;
  }
  function setIngredientes(lista, anim = true) {
    if (!ingsG) return;
    anim = anim && !RM;
    [...act.keys()].filter(n => !lista.includes(n)).forEach(n => {
      const g = act.get(n); act.delete(n);
      if (anim) { $$('.pe', g).forEach(pe => pe.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.6)' }], { duration: 200, fill: 'forwards' })); setTimeout(() => g.remove(), 210); }
      else g.remove();
    });
    let j = 0;
    lista.filter(n => !act.has(n) && ING[n]).forEach(n => {
      const g = construir(n); ingsG.appendChild(g); act.set(n, g);
      if (anim) $$('.pe', g).forEach(pe => { pe.animate([
        { opacity: 0, transform: 'translateY(-90px) scale(1.5)' },
        { opacity: 1, transform: 'translateY(6px) scale(.94)', offset: .7 },
        { opacity: 1, transform: 'none' }], { duration: 520, delay: Math.min(700, (j++) * 30), easing: 'cubic-bezier(.3,.9,.4,1)', fill: 'backwards' }); });
    });
    cache = null;
  }
  function piezas() { return cache || (cache = ingsG ? $$('.pe', ingsG) : []); }
  function progresoIng(q) {
    const ps = piezas(), N = ps.length || 1;
    ps.forEach((pe, k) => {
      const qi = clamp(q * 1.6 - (k / N) * .6), e = easeOut(qi);
      if (qi >= 1) { pe.style.transform = ''; pe.style.opacity = ''; }
      else { pe.style.transform = `translateY(${(-(1 - e) * 80).toFixed(1)}px) scale(${(1 + (1 - e) * .6).toFixed(3)})`; pe.style.opacity = qi.toFixed(2); }
    });
  }
  function hornear(v) { svg.style.setProperty('--tuesta', v); }
  setIngredientes(o.ingredientes || [], false);
  const api = { svg, setIngredientes, progresoIng, hornear, capa: n => $('.' + n, svg), get activos() { return [...act.keys()]; } };
  return api;
}

function initPizzas() {
  $$('svg[data-pizza]').forEach(svg => {
    let c = {};
    try { c = JSON.parse(svg.dataset.pizza); } catch (e) { /* datos inválidos */ }
    const p = crearPizza(svg, { semilla: c.s || 1, ingredientes: c.i || [], decorativa: !!c.deco, capas: c.capas || null });
    if (svg.id) PZ[svg.id] = p;
  });
}

/* ---------- 6. Hero + brasas ---------- */
let heroVis = true;
const hero = $('#inicio');
const brasas = (() => {
  const cv = $('#brasas');
  if (!cv || RM) return { size() {}, draw() {} };
  const ctx = cv.getContext('2d');
  const COL = ['#FFD21F', '#FF9A3C', '#FFF1B8'];
  let W = 0, H = 0, dpr = 1, parts = [];
  const nueva = init => ({ x: Math.random() * W, y: init ? Math.random() * H : H + 10, r: .8 + Math.random() * 2.2, v: 16 + Math.random() * 36, ph: Math.random() * 6.28, c: COL[(Math.random() * 3) | 0], dx: (Math.random() - .5) * 10 });
  return {
    size() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.max(1, W * dpr); cv.height = Math.max(1, H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = innerWidth < 768 ? 28 : innerWidth < 1200 ? 52 : 80;
      parts = Array.from({ length: n }, () => nueva(true));
    },
    draw(t, dt) {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      const k = dt / 1000;
      for (const p of parts) {
        p.y -= p.v * k; p.x += (p.dx + Math.sin(t / 900 + p.ph) * 12) * k;
        if (p.y < -10) Object.assign(p, nueva(false));
        const a = .35 + .65 * Math.abs(Math.sin(t / 500 + p.ph));
        ctx.fillStyle = p.c;
        ctx.globalAlpha = a * .18; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 3.2, 0, 6.283); ctx.fill();
        ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  };
})();

const tilt = { x: 0, y: 0, cx: 0, cy: 0 };
function heroPuntero() {
  if (!FINE || RM) return;
  hero.addEventListener('pointermove', e => {
    const r = hero.getBoundingClientRect();
    tilt.x = (e.clientX - r.left) / r.width - .5; tilt.y = (e.clientY - r.top) / r.height - .5;
  });
  hero.addEventListener('pointerleave', () => { tilt.x = 0; tilt.y = 0; });
}
function heroFrame(t) {
  if (RM) return;
  const ht = $('#hp-tilt'), foco = $('#foco');
  let tx = tilt.x, ty = tilt.y;
  if (!FINE) { tx = Math.sin(t / 3200) * .5; ty = Math.cos(t / 4300) * .4; }
  tilt.cx = lerp(tilt.cx, tx, .06); tilt.cy = lerp(tilt.cy, ty, .06);
  ht.style.setProperty('--ry', (tilt.cx * 12).toFixed(2) + 'deg');
  ht.style.setProperty('--rx', (-tilt.cy * 12).toFixed(2) + 'deg');
  foco.style.setProperty('--fx', (50 + tilt.cx * 80).toFixed(1) + '%');
  foco.style.setProperty('--fy', (50 + tilt.cy * 80).toFixed(1) + '%');
}
function scrubHero(y) {
  if (RM || y > vh * 1.3) return;
  const p = clamp(y / vh);
  $('#hp-scroll').style.transform = `translate3d(0,${(p * 12).toFixed(2)}vh,0) scale(${(1 - .28 * p).toFixed(3)})`;
  $('#hero-txt').style.transform = `translate3d(0,${(-10 * p).toFixed(2)}%,0)`;
}

/* ---------- 7. Revelados (IO + geometría + 2 s + 6 s) ---------- */
const pend = new Set();
function reveal(el) {
  if (!pend.has(el)) return;
  pend.delete(el);
  el.classList.add('in');
  $$('[data-cuenta]', el).forEach(cuenta);
}
function cuenta(el) { const to = +el.dataset.cuenta; tween(0, to, 1300, v => { el.textContent = v; }); }
function revealGeo() {
  if (!pend.size) return;
  pend.forEach(el => { const r = el.getBoundingClientRect(); if (r.top < vh * .96 && r.bottom > 0) reveal(el); });
}
function initReveal() {
  $$('[data-stag]').forEach(c => [...c.children].forEach((k, i) => k.style.setProperty('--d', i * (+c.dataset.stag || 80) + 'ms')));
  $$('.wordmark .l').forEach((l, i) => l.firstElementChild.style.setProperty('--k', i));
  $$('.rev').forEach(el => pend.add(el));
  $$('.rev [data-cuenta]').forEach(e => { e.textContent = '0'; });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
    pend.forEach(el => io.observe(el));
  }
  setTimeout(revealGeo, 2000);
  setTimeout(() => { [...pend].forEach(reveal); }, 6000);
}

/* ---------- 8. Manifiesto ---------- */
let manifW = [];
function initManif() {
  const p = $('#manif-txt');
  if (!p) return;
  const frag = document.createDocumentFragment();
  [...p.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      n.textContent.split(/(\s+)/).forEach(tok => {
        if (!tok) return;
        if (/^\s+$/.test(tok)) frag.append(document.createTextNode(' '));
        else { const s = document.createElement('span'); s.className = 'w'; s.textContent = tok; frag.append(s); manifW.push(s); }
      });
    } else { n.classList.add('w'); frag.append(n); manifW.push(n); }
  });
  p.replaceChildren(frag);
  if (RM) manifW.forEach(w => w.classList.add('on'));
}
function scrubManif() {
  if (RM || !manifW.length) return;
  const sec = $('#idea'), r = sec.getBoundingClientRect();
  if (r.bottom < -vh * .5 || r.top > vh * 1.5) return;
  const pp = map(prog(sec), .2, .56), n = manifW.length;
  manifW.forEach((w, i) => w.classList.toggle('on', pp * (n + 2) > i + 1));
}

/* ---------- 9. Anatomía ---------- */
const anaSt = { paso: -1 };
const ANA_B = [0, .2, .4, .6, .82, 1];
function limpiarScrub() {
  $$('.ana-plano .pl').forEach(e => { e.style.transform = ''; e.style.opacity = ''; });
  const pl = $('#ana-plano'); if (pl) pl.style.transform = '';
  PZ['p-ana-ing'] && PZ['p-ana-ing'].progresoIng(1);
  const a3 = $('#ana-3d'); if (a3) a3.style.filter = '';
  const card = $('#carta-card'); if (card) card.style.transform = '';
  const tk = $('#sab-track'); if (tk) tk.style.transform = '';
  const sb = $('#sabores'); if (sb) sb.style.height = '';
}
function scrubAna() {
  const sec = $('#anatomia'), r = sec.getBoundingClientRect();
  if (!root.classList.contains('scrub') || r.bottom < -vh || r.top > vh * 2) return;
  const p = progPin(sec);
  $('#ana-plano').style.transform = `rotateX(${(58 - p * 8).toFixed(1)}deg) rotateZ(${(-20 + p * 140).toFixed(1)}deg)`;
  const capa = (id, a, b, z, drop, rot, esc) => {
    const el = $('#' + id), q = easeOut(map(p, a, b));
    el.style.opacity = q.toFixed(3);
    el.style.transform = `translateZ(${(z + (1 - q) * drop).toFixed(1)}px) rotate(${((1 - q) * rot).toFixed(1)}deg) scale(${(1 - (1 - q) * esc).toFixed(3)})`;
  };
  capa('p-ana-masa', 0, .2, 0, 0, -40, .4);
  capa('p-ana-salsa', .2, .4, 16, 300, 0, 0);
  capa('p-ana-queso', .4, .6, 30, 300, 0, 0);
  const qi = map(p, .6, .82);
  $('#p-ana-ing').style.opacity = qi > 0 ? 1 : 0;
  PZ['p-ana-ing'].progresoIng(qi);
  const h = map(p, .82, 1);
  $('#ana-3d').style.filter = h > 0 ? `sepia(${(.35 * h).toFixed(2)}) saturate(${(1 + .25 * h).toFixed(2)}) brightness(${(1 + .05 * h).toFixed(2)})` : '';
  PZ['p-ana-tuesta'].hornear((h * .6).toFixed(2));
  $('#ana-halo').style.opacity = (h * .9).toFixed(2);
  $('#ana-sello').classList.toggle('on', h > .35);
  const paso = p < .2 ? 0 : p < .4 ? 1 : p < .6 ? 2 : p < .82 ? 3 : 4;
  if (paso !== anaSt.paso) {
    anaSt.paso = paso;
    $$('.paso').forEach((e, i) => e.classList.toggle('on', i === paso));
    $('#ana-n').textContent = String(paso + 1).padStart(2, '0');
  }
  $$('#riel li').forEach((li, i) => li.style.setProperty('--f', map(p, ANA_B[i], ANA_B[i + 1]).toFixed(3)));
}

/* ---------- 10. Tamaños: tilt, brillo, contadores ---------- */
function initTilt() {
  if (!FINE || RM) return;
  $$('.tilt').forEach(el => {
    const max = +el.dataset.tilt || 6;
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width, ny = (e.clientY - r.top) / r.height;
      el.style.setProperty('--ry', ((nx - .5) * 2 * max).toFixed(2) + 'deg');
      el.style.setProperty('--rx', (-(ny - .5) * 2 * max).toFixed(2) + 'deg');
      el.style.setProperty('--mx', (nx * 100).toFixed(1) + '%');
      el.style.setProperty('--my', (ny * 100).toFixed(1) + '%');
      el.classList.add('hov');
    });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); el.classList.remove('hov'); });
  });
}
function initMagnet() {
  if (!FINE || RM) return;
  $$('.btn').forEach(b => {
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      b.style.setProperty('--bx', clamp(((e.clientX - r.left) / r.width - .5) * 20, -10, 10).toFixed(1) + 'px');
      b.style.setProperty('--by', clamp(((e.clientY - r.top) / r.height - .5) * 20, -10, 10).toFixed(1) + 'px');
    });
    b.addEventListener('pointerleave', () => { b.style.setProperty('--bx', '0px'); b.style.setProperty('--by', '0px'); });
  });
}

/* ---------- 11. Bento ---------- */
function scrubBento() {
  if (RM) return;
  $$('.bcard .mask img').forEach(img => {
    const c = img.closest('.bcard'), r = c.getBoundingClientRect();
    if (r.bottom < -100 || r.top > vh + 100) return;
    img.style.setProperty('--py', ((.5 - prog(c)) * 8).toFixed(2));
  });
}
function initMarquees() {
  if (RM) return;
  $$('.mq-track').forEach(t => { const h = t.innerHTML; t.insertAdjacentHTML('beforeend', h + h + h); t.parentElement.classList.add('dup'); });
  $$('.cinta').forEach(c => { const tr = $('.tr', c); tr.after(tr.cloneNode(true), tr.cloneNode(true)); c.classList.add('dup'); });
}

/* ---------- 12. Carta abierta + diálogo ---------- */
function scrubCarta() {
  const sec = $('#carta-abierta'), r = sec.getBoundingClientRect();
  if (!root.classList.contains('scrub') || r.bottom < -vh || r.top > vh * 2) return;
  const p = progPin(sec);
  const e = easeOut(map(p, 0, .45)), f = easeInOut(map(p, .62, .9));
  $('#carta-card').style.transform = `rotateX(${(25 * (1 - e)).toFixed(2)}deg) rotateZ(${(-8 * (1 - e)).toFixed(2)}deg) scale(${lerp(.42, 1, e).toFixed(3)}) rotateY(${(f * 180).toFixed(2)}deg)`;
  $('#cab-glow').style.setProperty('--g', (.15 + .85 * e).toFixed(2));
  $$('.llam').forEach((c, i) => c.style.setProperty('--co', map(p, .35 + i * .03, .5 + i * .03).toFixed(2)));
  sec.classList.toggle('flip', p > .7);
}
function initDialog() {
  const d = $('#dlg-carta'), b = $('#abrir-carta');
  if (!d || !b || typeof d.showModal !== 'function') { if (b) b.hidden = true; return; }
  b.addEventListener('click', () => d.showModal());
  $('#dlg-x').addEventListener('click', () => d.close());
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
}

/* ---------- 13. Sabores ---------- */
let sabMax = 0;
function setupSab() {
  const sab = $('#sabores'), tk = $('#sab-track');
  if (!sab || !tk) return;
  if (!root.classList.contains('pin')) { sab.style.height = ''; tk.style.transform = ''; return; }
  sabMax = Math.max(0, tk.offsetWidth - innerWidth);
  sab.style.height = (sabMax + innerHeight) + 'px';
}
let vel = 0;
function scrubSab() {
  const sab = $('#sabores'), tk = $('#sab-track'), r = sab.getBoundingClientRect();
  if (!root.classList.contains('pin') || r.bottom < -vh || r.top > vh * 2) return;
  const p = progPin(sab);
  tk.style.transform = `translate3d(${(-p * sabMax).toFixed(1)}px,0,0)`;
  tk.style.setProperty('--sk', clamp(vel * .12, -4, 4).toFixed(2) + 'deg');
  sabUI(p);
}
function sabUI(p) {
  $('#sab-n').textContent = String(Math.round(p * 5) + 1).padStart(2, '0');
  $('#sab-barra').style.setProperty('--sp', (1 / 6 + p * 5 / 6).toFixed(3));
}
function initSabCarril() {
  const c = $('#sab-carril');
  if (!c) return;
  c.addEventListener('scroll', () => {
    if (root.classList.contains('pin')) return;
    const max = c.scrollWidth - c.clientWidth;
    sabUI(max > 0 ? clamp(c.scrollLeft / max) : 0);
  }, { passive: true });
}

/* ---------- 14. Armador ---------- */
const TAMS = { chica: { n: 'Chica', cm: 25, p: 120, s: .78 }, mediana: { n: 'Mediana', cm: 35, p: 180, s: .9 }, grande: { n: 'Grande', cm: 41, p: 220, s: 1 } };
const ARM = { tam: 'grande', sel: new Set(['peperoni']), rot: 0, precio: 220 };
function armTexto() {
  const t = TAMS[ARM.tam], lista = ING_ORDER.filter(k => ARM.sel.has(k)).map(k => ING[k].n);
  return { t, lista };
}
function armRender(cambio) {
  const pz = PZ['p-armador']; if (!pz) return;
  const { t, lista } = armTexto();
  pz.setIngredientes(ING_ORDER.filter(k => ARM.sel.has(k)));
  $('#arm-escala').style.transform = `scale(${t.s})`;
  $$('.ing-chip').forEach(b => b.setAttribute('aria-pressed', ARM.sel.has(b.dataset.k)));
  $('#res-t').textContent = `Tu pizza: ${t.n} · ${t.cm} cm · $${t.p} — ${lista.length ? lista.join(', ') : 'elige al menos un ingrediente'}.`;
  tween(ARM.precio, t.p, 600, v => { $('#res-precio').textContent = v; });
  ARM.precio = t.p;
  $('#arm-nb').textContent = lista.length;
  if (cambio) {
    ARM.rot += 25; $('#arm-giro').style.transform = `rotate(${ARM.rot}deg)`;
    const b = $('#arm-badge'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
  }
}
function rafaga() {
  if (RM) return;
  const v = $('.arm-vis');
  for (let i = 0; i < 12; i++) {
    const s = document.createElement('i'); s.className = 'chispa'; v.appendChild(s);
    const a = (i / 12) * 6.283 + Math.random() * .4, d = 90 + Math.random() * 110;
    s.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d - 5}px,${Math.sin(a) * d - 5}px) scale(.2)`, opacity: 0 }], { duration: 750 + Math.random() * 250, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => s.remove();
  }
}
function initArmador() {
  const cont = $('#ing-chips');
  if (!cont || !PZ['p-armador']) return;
  cont.innerHTML = ING_ORDER.map(k => `<button type="button" class="ing-chip" data-k="${k}" aria-pressed="false"><i style="--c:${ING[k].c}"></i>${ING[k].n.charAt(0).toUpperCase() + ING[k].n.slice(1)}</button>`).join('');
  cont.addEventListener('click', e => {
    const b = e.target.closest('.ing-chip'); if (!b) return;
    ARM.sel.has(b.dataset.k) ? ARM.sel.delete(b.dataset.k) : ARM.sel.add(b.dataset.k);
    armRender(true);
  });
  $$('input[name="tam"]').forEach(i => i.addEventListener('change', () => { ARM.tam = i.value; armRender(true); }));
  $('#arm-sorp').addEventListener('click', () => {
    const n = 3 + Math.floor(Math.random() * 2);
    ARM.sel = new Set([...ING_ORDER].sort(() => Math.random() - .5).slice(0, n));
    armRender(true); rafaga();
  });
  $('#arm-limpiar').addEventListener('click', () => { ARM.sel.clear(); armRender(true); });
  $('#arm-pedir').addEventListener('click', () => {
    const { t, lista } = armTexto();
    abrirWA(`Hola Gigio's 👋 Quiero armar mi pizza:\n• Tamaño: ${t.n} (${t.cm} cm) — $${t.p}\n• Ingredientes: ${lista.length ? lista.join(', ') : 'por definir'}\n¿Me confirman el total y el tiempo de entrega? Gracias.`);
  });
  ARM.precio = 220;
  armRender(false);
}

/* ---------- 15. Ruta con moto ---------- */
const ruta = { L: 0, svg: null, path: null, trazo: null, sx: 1, sy: 1, ok: false, pop: false };
function setupRuta() {
  const box = $('#ruta-box'); if (!box) return;
  const h = innerWidth >= 768;
  const svg = $(h ? '#ruta-h' : '#ruta-v');
  const path = $('.camino', svg), trazo = $('.trazo', svg);
  const L = path.getTotalLength(), vb = svg.viewBox.baseVal, r = svg.getBoundingClientRect();
  Object.assign(ruta, { L, svg, path, trazo, h, vb, sx: r.width / vb.width, sy: r.height / vb.height, ok: r.width > 0 });
  trazo.style.strokeDasharray = L;
  $$('.nodo').forEach(n => {
    const pt = path.getPointAtLength(L * +n.dataset.f);
    n.style.setProperty('--x', (pt.x * ruta.sx).toFixed(1) + 'px');
    n.style.setProperty('--y', (pt.y * ruta.sy).toFixed(1) + 'px');
  });
}
function chispas(host) {
  if (RM) return;
  for (let i = 0; i < 10; i++) {
    const s = document.createElement('i'); s.className = 'spark'; host.appendChild(s);
    const a = (i / 10) * 6.283, d = 40 + Math.random() * 40;
    s.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - 30}px) scale(.2)`, opacity: 0 }], { duration: 800, easing: 'ease-out' }).onfinish = () => s.remove();
  }
}
function scrubRuta() {
  const box = $('#ruta-box'); if (!box || !ruta.ok) return;
  const r = box.getBoundingClientRect();
  if (r.bottom < -100 || r.top > vh + 100) return;
  const t = RM || !root.classList.contains('scrub') ? 1 : clamp((vh * .78 - r.top) / (r.height * .9 + vh * .12));
  const { L, path, trazo, sx, sy } = ruta;
  trazo.style.strokeDashoffset = L * (1 - t);
  const l = L * t, p0 = path.getPointAtLength(clamp(l - 2, 0, L)), p1 = path.getPointAtLength(clamp(l + 2, 0, L)), p = path.getPointAtLength(l);
  let ang = Math.atan2((p1.y - p0.y) * sy, (p1.x - p0.x) * sx) * 180 / Math.PI;
  if (!ruta.h) ang *= .25;
  const m = $('#moto');
  m.style.transform = `translate3d(${(p.x * sx).toFixed(1)}px,${(p.y * sy).toFixed(1)}px,0) rotate(${ang.toFixed(1)}deg)`;
  m.classList.toggle('on', t > .005 || RM);
  $$('.nodo').forEach(n => n.classList.toggle('on', t >= +n.dataset.f - .03));
  const n3 = $('.nodo:last-child');
  if (t > .97 && !ruta.pop) { ruta.pop = true; n3.classList.add('pop'); chispas(n3); }
}

/* ---------- 16. Números (odómetro) ---------- */
function initOdo() {
  $$('.odo').forEach(o => {
    const s = o.dataset.n;
    o.innerHTML = [...s].map((d, i) => `<span class="dg" aria-hidden="true" style="--k:${i};--t:${10 + +d}"><span class="col">${Array.from({ length: 20 }, (_, j) => `<span>${j % 10}</span>`).join('')}</span></span>`).join('');
  });
}
function scrubNums() {
  if (RM) return;
  const s = $('#numeros'), r = s.getBoundingClientRect();
  if (r.bottom < -100 || r.top > vh + 100) return;
  $('#fantasma').style.setProperty('--gx', lerp(8, -50, prog(s)).toFixed(1) + '%');
}

/* ---------- 17. Formulario y WhatsApp ---------- */
const WA = String(WHATSAPP_NUMERO || '').replace(/\D/g, '');
function waUrl(msg) { return `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`; }
function abrirWA(msg) { if (WA) window.open(waUrl(msg), '_blank', 'noopener'); }
function initWA() {
  if (!WA) {
    $$('[data-wa],[data-wa-js]').forEach(e => { e.hidden = true; });
    const f = $('#wa-flot'); if (f) f.hidden = true;
    return;
  }
  $$('[data-wa]').forEach(a => { a.href = waUrl(a.dataset.msg || "Hola Gigio's, quiero hacer un pedido"); a.target = '_blank'; a.rel = 'noopener'; });
  setTimeout(() => {
    const g = $('#wa-globo'); if (!g) return;
    g.classList.add('show'); setTimeout(() => g.classList.remove('show'), 6000);
  }, 5000);
}
function initForm() {
  const f = $('#contacto'); if (!f) return;
  const dom = $('#f-dom'), fd = $('#fld-dir');
  dom.addEventListener('change', () => { fd.hidden = !dom.checked; });
  f.addEventListener('submit', e => {
    e.preventDefault();
    const nombre = $('#f-nombre').value.trim(), antojo = $('#f-antojo').value.trim();
    const mal = (id, ok, txt) => { const fl = $('#' + id).closest('.fld'); fl.classList.toggle('mal', !ok); $('#e-' + id.slice(2)).textContent = ok ? '' : txt; return ok; };
    const a = mal('f-nombre', !!nombre, 'Dinos tu nombre para atenderte.');
    const b = mal('f-antojo', !!antojo, 'Cuéntanos qué se te antoja.');
    if (!a || !b) { (a ? $('#f-antojo') : $('#f-nombre')).focus(); return; }
    const tam = $('#f-tam').value, dir = $('#f-dir').value.trim();
    const ent = dom.checked ? (dir ? `a domicilio en ${dir}` : 'a domicilio (dirección por confirmar)') : 'por confirmar';
    $('#f-estado').textContent = 'Abriendo WhatsApp…';
    abrirWA(`Hola Gigio's, soy ${nombre}. Quiero: ${antojo}. Tamaño: ${tam}. Entrega: ${ent}.`);
  });
}

/* ---------- 18. Cursor ---------- */
const cur = { x: -100, y: -100, tx: -100, ty: -100, el: null };
function initCursor() {
  if (!FINE || RM) return;
  cur.el = $('#cursor');
  addEventListener('pointermove', e => {
    cur.tx = e.clientX; cur.ty = e.clientY; cur.el.classList.add('vis');
    cur.el.classList.toggle('big', !!(e.target.closest && e.target.closest('a,button,.btn,input,select,textarea,label,summary')));
  });
  document.addEventListener('pointerleave', () => cur.el.classList.remove('vis'));
}
function cursorFrame() {
  if (!cur.el) return;
  cur.x = lerp(cur.x, cur.tx, .2); cur.y = lerp(cur.y, cur.ty, .2);
  cur.el.style.transform = `translate3d(${cur.x.toFixed(1)}px,${cur.y.toFixed(1)}px,0) translate(-50%,-50%)`;
}

/* ---------- 19. Bucle único ---------- */
let last = 0, lastY = -1;
function onScroll(y) {
  const max = root.scrollHeight - vh;
  barra.style.transform = `scaleX(${max > 0 ? clamp(y / max).toFixed(4) : 0})`;
  enc.classList.toggle('sc', y > 40);
  scrubHero(y);
  scrubManif();
  scrubAna();
  scrubBento();
  scrubCarta();
  scrubSab();
  scrubRuta();
  scrubNums();
  revealGeo();
}
function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min(50, t - last || 16); last = t;
  const y = scrollY;
  vel = lerp(vel, lastY < 0 ? 0 : y - lastY, .18);
  if (y !== lastY || forzar || Math.abs(vel) > .05) { lastY = y; forzar = false; onScroll(y); }
  if (heroVis && !RM) { brasas.draw(t, dt); heroFrame(t); }
  cursorFrame();
}
function onResize() {
  vw = innerWidth; vh = innerHeight;
  modos(); setupSab(); setupRuta(); brasas.size(); forzar = true;
}
let rz = 0;
addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(onResize); });
addEventListener('scroll', () => { /* el bucle detecta el cambio; esto solo lo despierta tras pausas */ forzar = true; }, { passive: true });

/* ---------- 20. Arranque ---------- */
function init() {
  modos();
  cargador();
  menu();
  initPizzas();
  initManif();
  initOdo();
  initMarquees();
  initReveal();
  initTilt();
  initMagnet();
  initDialog();
  initSabCarril();
  initArmador();
  initForm();
  initWA();
  initCursor();
  heroPuntero();
  brasas.size();
  setupSab(); setupRuta();
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => { heroVis = es[0].isIntersecting; hero.classList.toggle('pausa', !heroVis); }, { threshold: 0 }).observe(hero);
  }
  $('#arriba').addEventListener('click', e => { e.preventDefault(); scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { setupSab(); setupRuta(); forzar = true; });
  addEventListener('load', () => { setupSab(); setupRuta(); forzar = true; });
  requestAnimationFrame(loop);
}
init();
