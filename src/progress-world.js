/*!
 * Progress Worlds · <progress-world>
 * Progress you can see grow: a circle of ink, a raked garden, a lighthouse beam,
 * a constellation, a path to the summit. One tag, no dependencies.
 * MIT License · made by 79 Elements · https://79elements.com
 */

const WORLDS = new Map();

// Each mood is a palette and a pace. Any colour can be overridden with
// --pw-paper, --pw-ink, --pw-accent and --pw-soft on the element.
const MOODS = {
  calm:    { paper: '#F4EFE4', ink: '#1F2A33', accent: '#B8862B', soft: '#9FB0B7', speed: 1 },
  bright:  { paper: '#FFF3D9', ink: '#2A1A0C', accent: '#E0662A', soft: '#EDB44A', speed: 1.45 },
  low:     { paper: '#1A1D25', ink: '#D9E0E8', accent: '#8EA6C6', soft: '#465063', speed: 0.6 },
  focused: { paper: '#0D1015', ink: '#F1EFEA', accent: '#E2B55C', soft: '#3C424D', speed: 1 },
};

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const n = x => Math.round(x * 100) / 100;
// Small seeded random generator, so every world draws the same way every time.
const seeded = seed => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const hex = c => {
  const h = c.replace('#', '');
  const f = h.length === 3 ? h.split('').map(x => x + x).join('') : h.padEnd(6, '0');
  return [0, 2, 4].map(i => parseInt(f.slice(i, i + 2), 16) || 0);
};
const lum = c => { const [r, g, b] = hex(c); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const mix = (a, b, k) => {
  const A = hex(a), B = hex(b);
  return '#' + A.map((x, i) => Math.round(x + (B[i] - x) * k).toString(16).padStart(2, '0')).join('');
};
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
// Keeps looping animations in phase while the drawing is redrawn.
const phase = period => `animation-delay:-${n((performance.now() / 1000) % period)}s`;

const CSS = `
:host{display:inline-block;width:var(--pw-size,160px);aspect-ratio:1/1;vertical-align:middle;contain:content}
:host([hidden]){display:none}
.w{width:100%;height:100%;border-radius:var(--pw-radius,18%);overflow:hidden;transform-origin:50% 50%}
svg{display:block;width:100%;height:100%}
:host([breathe]) .w{animation:pw-breathe 8s ease-in-out infinite}
@keyframes pw-breathe{0%,100%{transform:scale(1)}50%{transform:scale(1.045)}}
.sweep{transform-box:view-box;animation:pw-sweep calc(7s / var(--_speed,1)) ease-in-out infinite alternate}
@keyframes pw-sweep{from{transform:rotate(-9deg)}to{transform:rotate(11deg)}}
.twinkle{animation:pw-twinkle calc(3.2s / var(--_speed,1)) ease-in-out infinite}
@keyframes pw-twinkle{50%{opacity:.4}}
.drift{animation:pw-drift calc(5s / var(--_speed,1)) ease-in-out infinite alternate}
@keyframes pw-drift{to{transform:translateX(3px)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
`;

export class ProgressWorld extends HTMLElement {
  static observedAttributes = ['world', 'value', 'max', 'mood', 'breathe', 'label'];

  /** Add a world. def = { label, text(v), render(ctx), after?(svg, ctx) } */
  static register(name, def) {
    WORLDS.set(name, def);
    if (typeof document !== 'undefined') {
      document.querySelectorAll('progress-world').forEach(el => el.world === name && el._draw());
    }
  }
  static get worlds() { return [...WORLDS.keys()]; }
  static get moods() { return Object.keys(MOODS); }

  constructor() {
    super();
    this._target = 0;
    this._shown = 0;
    this._ready = false;
    this._id = 'pw' + Math.random().toString(36).slice(2, 8);
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${CSS}</style><div class="w" part="world"><svg viewBox="0 0 200 200" aria-hidden="true" focusable="false"></svg></div>`;
    this._svg = root.querySelector('svg');
  }

  connectedCallback() {
    if (!this.hasAttribute('role')) this.setAttribute('role', 'progressbar');
    this.setAttribute('aria-valuemin', '0');
    this.setAttribute('aria-valuemax', '100');
    this._sync(true);
    this._ready = true;
  }

  disconnectedCallback() { cancelAnimationFrame(this._raf); }

  attributeChangedCallback(name, before, after) {
    if (before === after || !this.isConnected) return;
    this._sync(name !== 'value' && name !== 'max');
  }

  get world() { const w = this.getAttribute('world'); return WORLDS.has(w) ? w : 'enso'; }
  set world(w) { this.setAttribute('world', w); }
  get mood() { const m = this.getAttribute('mood'); return MOODS[m] ? m : 'calm'; }
  set mood(m) { this.setAttribute('mood', m); }
  /** The progress from 0 to 1 (value divided by max). */
  get progress() { return this._target; }
  get value() { return parseFloat(this.getAttribute('value')) || 0; }
  set value(v) { this.setAttribute('value', String(v)); }

  _read() {
    const raw = (this.getAttribute('value') ?? '0').trim();
    const max = parseFloat(this.getAttribute('max') ?? '1') || 1;
    const v = raw.endsWith('%') ? parseFloat(raw) / 100 : parseFloat(raw) / max;
    return clamp(Number.isFinite(v) ? v : 0);
  }

  _sync(instant) {
    const before = this._target;
    this._target = this._read();
    const def = WORLDS.get(this.world);
    this.setAttribute('aria-valuenow', String(Math.round(this._target * 100)));
    this.setAttribute('aria-valuetext', def?.text ? def.text(this._target) : `${Math.round(this._target * 100)}%`);
    if (!this.hasAttribute('aria-label') && !this.hasAttribute('aria-labelledby')) {
      this.setAttribute('aria-label', this.getAttribute('label') || def?.label || 'Progress');
    }
    this.style.setProperty('--_speed', MOODS[this.mood].speed);
    if (instant || !this._ready || reducedMotion()) {
      cancelAnimationFrame(this._raf);
      this._shown = this._target;
      this._draw();
    } else {
      this._tween();
    }
    if (this._ready && before < 1 && this._target >= 1) {
      this.dispatchEvent(new CustomEvent('complete', { bubbles: true, composed: true }));
    }
  }

  _tween() {
    cancelAnimationFrame(this._raf);
    const from = this._shown, to = this._target, t0 = performance.now(), D = 650;
    const step = now => {
      const k = clamp((now - t0) / D);
      this._shown = from + (to - from) * (1 - Math.pow(1 - k, 3));
      this._draw();
      if (k < 1) this._raf = requestAnimationFrame(step);
    };
    this._raf = requestAnimationFrame(step);
  }

  _palette() {
    const m = MOODS[this.mood];
    const cs = getComputedStyle(this);
    const get = k => cs.getPropertyValue('--pw-' + k).trim() || m[k];
    const p = { paper: get('paper'), ink: get('ink'), accent: get('accent'), soft: get('soft'), mood: this.mood };
    const [dark, light] = lum(p.paper) < lum(p.ink) ? [p.paper, p.ink] : [p.ink, p.paper];
    return { ...p, dark, light };
  }

  _draw() {
    const def = WORLDS.get(this.world);
    if (!def) return;
    const ctx = { v: this._shown, p: this._palette(), rand: seeded(79), id: this._id, phase };
    this._svg.innerHTML = def.render(ctx);
    def.after?.(this._svg, ctx);
  }
}

/* ---------------------------------------------------------------- Ensō ---
 * A circle of ink, drawn stroke by stroke. Thick where the brush lands,
 * dry and broken where the ink runs out. A red seal when it is complete. */
ProgressWorld.register('enso', {
  label: 'Ensō',
  text: v => `${Math.round(v * 100)}% of the circle drawn`,
  render({ v, p, rand, id }) {
    const cx = 100, cy = 100, R = 60, a0 = -112 * Math.PI / 180, SWEEP = 336 * Math.PI / 180, N = 240;
    let s = `<rect width="200" height="200" fill="${p.paper}"/>`;
    for (let i = 0; i < 80; i++) {
      s += `<circle cx="${n(rand() * 200)}" cy="${n(rand() * 200)}" r="${n(rand() * 0.7 + 0.2)}" fill="${p.soft}" opacity=".22"/>`;
    }
    // Where the circle is going, very faint.
    s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${p.soft}" stroke-width="1" stroke-dasharray="1.5 4" opacity=".35"/>`;
    // The brush is nine bristle tracks. They taper together, and towards the end
    // the outer ones run dry first and break into gaps, like a real brush.
    const at = t => {
      const a = a0 + SWEEP * t, r = R + Math.sin(t * 9) * 1.8 + Math.sin(t * 23) * 0.7;
      return { a, x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, w: 20 * (1 - 0.58 * t) + 1.6 * Math.sin(t * 31) };
    };
    const hash = k => { const x = Math.sin(k * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); };
    const TRACKS = 9;
    s += `<g fill="none" stroke="${p.ink}" stroke-linecap="round" stroke-linejoin="round">`;
    if (v > 0) {
      // solid body where the brush is full of ink
      const body = [];
      for (let i = 0; i <= N * Math.min(v, 0.5); i++) { const q = at(i / N); body.push(`${n(q.x)},${n(q.y)}`); }
      if (body.length > 1) s += `<polyline points="${body.join(' ')}" stroke-width="${n(at(0).w * 0.72)}" opacity=".96"/>`;
      for (let k = 0; k < TRACKS; k++) {
        const side = k / (TRACKS - 1) - 0.5, edge = Math.abs(side) * 2;
        const ends = 1 - 0.42 * edge * (0.55 + 0.45 * hash(k)), th = 3.4 - 1.5 * edge;
        let seg = [];
        const flush = () => { if (seg.length > 1) s += `<polyline points="${seg.join(' ')}" stroke-width="${n(th)}" opacity="${n(0.92 - 0.25 * edge)}"/>`; seg = []; };
        for (let i = 0; i <= N; i++) {
          const t = i / N;
          if (t > v || t > ends) break;
          const dry = t > 0.48 && Math.sin(t * (38 + k * 5) + k * 1.9) > 1.15 - (t - 0.48) * (0.9 + edge);
          if (dry) { flush(); continue; }
          const q = at(t), o = side * q.w * 0.92;
          seg.push(`${n(q.x + Math.cos(q.a) * o)},${n(q.y + Math.sin(q.a) * o)}`);
        }
        flush();
      }
      // ink pools where the brush first touched the paper
      const q = at(0);
      s += `<ellipse cx="${n(q.x)}" cy="${n(q.y)}" rx="${n(q.w * 0.62)}" ry="${n(q.w * 0.5)}" fill="${p.ink}" stroke="none" transform="rotate(-30 ${n(q.x)} ${n(q.y)})"/>`;
    }
    s += `</g>`;
    if (v >= 1) {
      s += `<g transform="translate(140 148)"><rect width="19" height="19" rx="2.5" fill="#B4372A" opacity=".92"/>`
        + `<rect x="5" y="5" width="9" height="9" rx="1.5" stroke="${p.paper}" stroke-width="1.5" fill="none"/><circle cx="9.5" cy="9.5" r="1.6" fill="${p.paper}"/></g>`;
    }
    return s;
  },
});

/* ------------------------------------------------------------ Sand garden ---
 * A raked garden that comes into order row by row, with rings around the stones. */
ProgressWorld.register('garden', {
  label: 'Sand garden',
  text: v => `${Math.floor(v * 14 + 1e-6)} of 14 rows raked`,
  render({ v, p, rand, id }) {
    const ROWS = 14, x0 = 24, x1 = 176, y0 = 30, y1 = 170, dy = (y1 - y0) / (ROWS - 1);
    const sand = mix(p.paper, p.accent, 0.12);
    const groove = mix(sand, p.ink, 0.35), ridge = mix(sand, '#ffffff', 0.55);
    const stones = [{ x: 126, y: 72, rx: 13, ry: 9 }, { x: 70, y: 126, rx: 10, ry: 7 }, { x: 148, y: 146, rx: 6.5, ry: 4.6 }];
    const k = v * ROWS, full = Math.floor(k + 1e-6), part = k - full, edge = y0 + (k - 0.5) * dy;
    let s = `<rect width="200" height="200" fill="${mix(p.paper, p.ink, 0.08)}"/>`
      + `<rect x="14" y="16" width="172" height="168" rx="10" fill="${sand}" stroke="${mix(sand, p.ink, 0.25)}" stroke-width="1.5"/>`
      + `<mask id="${id}-m"><rect width="200" height="200" fill="#fff"/>`
      + stones.map(o => `<ellipse cx="${o.x}" cy="${o.y}" rx="${o.rx + 15}" ry="${o.ry + 13}" fill="#000"/>`).join('')
      + `</mask>`;
    // Untouched sand: loose grains below the raked edge.
    for (let i = 0; i < 240; i++) {
      const x = 18 + rand() * 164, y = 20 + rand() * 160, r = rand() * 0.8 + 0.3;
      if (y > edge + 4) s += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${groove}" opacity=".45"/>`;
    }
    const row = (i, frac) => {
      const y = y0 + i * dy, pts = [], ltr = i % 2 === 0;
      for (let x = 0; x <= 1.0001; x += 1 / 40) {
        if (x > frac + 1e-6) break;
        const X = ltr ? x0 + (x1 - x0) * x : x1 - (x1 - x0) * x;
        pts.push(`${n(X)},${n(y + Math.sin(X * 0.08 + i * 0.6) * 1.5)}`);
      }
      if (pts.length < 2) return '';
      const d = pts.join(' ');
      return `<polyline points="${d}" fill="none" stroke="${groove}" stroke-width="1.3" stroke-linecap="round"/>`
        + `<polyline points="${d}" fill="none" stroke="${ridge}" stroke-width="1" stroke-linecap="round" transform="translate(0 1.6)"/>`;
    };
    s += `<g mask="url(#${id}-m)">`;
    for (let i = 0; i < full && i < ROWS; i++) s += row(i, 1);
    if (full < ROWS && part > 0) s += row(full, part);
    s += `</g>`;
    stones.forEach(o => {
      for (let j = 0; j < 3; j++) {
        if (edge < o.y - o.ry - 8 + j * 9) continue;
        s += `<ellipse cx="${o.x}" cy="${o.y}" rx="${o.rx + 4 + j * 4.6}" ry="${o.ry + 3.6 + j * 4.2}" fill="none" stroke="${groove}" stroke-width="1.2"/>`;
      }
      s += `<ellipse cx="${o.x + 1.5}" cy="${o.y + 2.5}" rx="${o.rx}" ry="${o.ry}" fill="${p.ink}" opacity=".18"/>`
        + `<ellipse cx="${o.x}" cy="${o.y}" rx="${o.rx}" ry="${o.ry}" fill="${mix(p.ink, p.soft, 0.35)}"/>`
        + `<ellipse cx="${o.x - o.rx * 0.3}" cy="${o.y - o.ry * 0.35}" rx="${o.rx * 0.4}" ry="${o.ry * 0.28}" fill="#fff" opacity=".22"/>`;
    });
    if (v > 0 && v < 1) { // the rake, where the work is
      const i = Math.min(full, ROWS - 1), f = full < ROWS ? part : 1, ltr = i % 2 === 0;
      const X = ltr ? x0 + (x1 - x0) * f : x1 - (x1 - x0) * f, Y = y0 + i * dy;
      s += `<g transform="translate(${n(X)} ${n(Y)})" stroke="${p.accent}" stroke-width="1.6" stroke-linecap="round">`
        + `<path d="M0 -6V6M0 -6h-3M0 -2h-3M0 2h-3M0 6h-3M0 0l10 -10" transform="scale(${ltr ? 1 : -1} 1)"/></g>`;
    }
    return s;
  },
});

/* -------------------------------------------------------------- Lighthouse ---
 * The beam reaches further, the stars come out, and at the end a boat is home. */
ProgressWorld.register('lighthouse', {
  label: 'Lighthouse',
  text: v => `the beam reaches ${Math.round(v * 100)}% of the way`,
  render({ v, p, rand, id, phase }) {
    const night = mix(p.dark, '#0a1830', 0.25), horizon = mix(night, p.accent, 0.28);
    const sea = mix(night, p.soft, 0.25), land = mix(night, '#000000', 0.35);
    const lx = 60, ly = 74, L = 14 + v * 190, half = Math.tan(8.5 * Math.PI / 180) * L;
    let s = `<defs><linearGradient id="${id}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${night}"/><stop offset="1" stop-color="${horizon}"/></linearGradient>`
      + `<linearGradient id="${id}-beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${p.light}" stop-opacity=".85"/><stop offset="1" stop-color="${p.light}" stop-opacity="0"/></linearGradient>`
      + `<radialGradient id="${id}-glow"><stop offset="0" stop-color="${p.accent}" stop-opacity=".9"/><stop offset="1" stop-color="${p.accent}" stop-opacity="0"/></radialGradient></defs>`
      + `<rect width="200" height="200" fill="url(#${id}-sky)"/>`;
    const STARS = 36;
    for (let i = 0; i < STARS; i++) {
      const x = 8 + rand() * 184, y = 6 + rand() * 120, r = rand() * 0.8 + 0.4, d = rand() * 3;
      if (i < v * STARS) s += `<circle class="twinkle" style="animation-delay:-${n(d)}s" cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${p.light}"/>`;
    }
    s += `<rect y="150" width="200" height="50" fill="${sea}"/>`;
    for (let i = 0; i < 7; i++) {
      const y = 156 + i * 6.5, x = 90 + ((i * 37) % 80);
      s += `<path class="drift" style="${phase(5)}" d="M${x} ${y}h${14 + (i % 3) * 8}" stroke="${p.light}" stroke-opacity=".18" stroke-width="1.2" stroke-linecap="round"/>`;
    }
    if (v > 0.35) s += `<ellipse cx="${n(lx + L * 0.62)}" cy="160" rx="${n(10 + v * 16)}" ry="2.2" fill="${p.light}" opacity="${n((v - 0.35) * 0.5)}"/>`;
    // The beam sweeps from the lamp.
    s += `<g class="sweep" style="transform-origin:${lx}px ${ly}px;${phase(14)}">`
      + `<path d="M${lx} ${ly - 1.5}L${n(lx + L)} ${n(ly + 10 - half)}L${n(lx + L)} ${n(ly + 10 + half)}L${lx} ${ly + 1.5}Z" fill="url(#${id}-beam)"/></g>`;
    s += `<path d="M0 200V132l26-6 24 12 34 2 16 60Z" fill="${land}"/>`
      + `<path d="M${lx - 10} 140L${lx - 6} 80h12l4 60Z" fill="${p.light}"/>`
      + `<path d="M${lx - 8.6} 120h17.2l.9 9h-19ZM${lx - 7.3} 99h14.6l.8 8.5h-16.2Z" fill="${p.accent}"/>`
      + `<rect x="${lx - 7}" y="${ly - 4}" width="14" height="7" fill="${mix(p.light, p.dark, 0.35)}"/>`
      + `<path d="M${lx - 8} ${ly - 4}L${lx} ${ly - 11}L${lx + 8} ${ly - 4}Z" fill="${p.accent}"/>`
      + `<circle cx="${lx}" cy="${ly}" r="${n(5 + v * 12)}" fill="url(#${id}-glow)"/>`
      + `<circle cx="${lx}" cy="${ly - 0.5}" r="2.4" fill="${p.light}"/>`;
    if (v >= 1) { // home
      s += `<g transform="translate(150 151)"><path d="M-11 0h22l-4 5h-14Z" fill="${p.light}"/><path d="M0 -15V0M0 -14L9 -2H0Z" stroke="${p.light}" stroke-width="1" fill="${p.light}" fill-opacity=".85"/></g>`;
    }
    return s;
  },
});

/* ----------------------------------------------------------- Constellation ---
 * Each step lights a star and draws the line to it. */
const SKY = [[34, 152], [58, 120], [46, 86], [80, 66], [112, 84], [128, 52], [160, 44], [150, 94], [170, 132]];
ProgressWorld.register('constellation', {
  label: 'Constellation',
  text: v => `${Math.floor(v * SKY.length + 1e-6)} of ${SKY.length} stars lit`,
  render({ v, p, rand, id }) {
    const night = mix(p.dark, '#0b1026', 0.3);
    const k = v * SKY.length, lit = Math.floor(k + 1e-6), frac = k - lit;
    let s = `<defs><radialGradient id="${id}-bg" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="${mix(night, p.accent, 0.12)}"/><stop offset="1" stop-color="${night}"/></radialGradient>`
      + `<radialGradient id="${id}-g"><stop offset="0" stop-color="${p.accent}" stop-opacity=".75"/><stop offset="1" stop-color="${p.accent}" stop-opacity="0"/></radialGradient></defs>`
      + `<rect width="200" height="200" fill="url(#${id}-bg)"/>`;
    for (let i = 0; i < 70; i++) {
      s += `<circle cx="${n(rand() * 200)}" cy="${n(rand() * 200)}" r="${n(rand() * 0.6 + 0.2)}" fill="${p.light}" opacity="${n(rand() * 0.35 + 0.1)}"/>`;
    }
    s += `<g stroke="${p.light}" stroke-width="1.1" stroke-linecap="round" opacity=".7">`;
    for (let i = 1; i < lit; i++) s += `<line x1="${SKY[i - 1][0]}" y1="${SKY[i - 1][1]}" x2="${SKY[i][0]}" y2="${SKY[i][1]}"/>`;
    if (lit >= 1 && lit < SKY.length && frac > 0) {
      const [ax, ay] = SKY[lit - 1], [bx, by] = SKY[lit];
      s += `<line x1="${ax}" y1="${ay}" x2="${n(ax + (bx - ax) * frac)}" y2="${n(ay + (by - ay) * frac)}" stroke-dasharray="2 2"/>`;
    }
    s += `</g>`;
    SKY.forEach(([x, y], i) => {
      if (i < lit) {
        s += `<circle cx="${x}" cy="${y}" r="${v >= 1 ? 11 : 8}" fill="url(#${id}-g)" class="twinkle" style="animation-delay:-${n(i * 0.37)}s"/>`
          + `<circle cx="${x}" cy="${y}" r="2.7" fill="${p.light}"/>`;
      } else {
        s += `<circle cx="${x}" cy="${y}" r="1.7" fill="${p.light}" opacity=".28"/>`;
      }
    });
    return s;
  },
});

/* ------------------------------------------------------------------ Summit ---
 * A contour map. The walked part of the path glows; a flag waits at the top. */
const TRAIL = 'M26 182C58 172 44 142 78 136S122 128 104 104S118 82 132 64';
ProgressWorld.register('summit', {
  label: 'Summit',
  text: v => `${Math.round(v * 100)}% of the way to the summit`,
  render({ v, p, id }) {
    const px = 132, py = 64;
    const line = mix(p.paper, p.ink, 0.32);
    let s = `<rect width="200" height="200" fill="${p.paper}"/>`;
    for (let k = 0; k < 9; k++) {
      const base = 10 + k * 16, pts = [];
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        const r = base * (1 + 0.13 * Math.sin(3 * a + k * 0.7) + 0.07 * Math.sin(5 * a - k * 0.4));
        pts.push(`${n(px + Math.cos(a) * r * 1.18)},${n(py + Math.sin(a) * r * 0.92)}`);
      }
      s += `<polygon points="${pts.join(' ')}" fill="none" stroke="${line}" stroke-width="${k % 4 === 0 ? 1.3 : 0.7}" opacity="${k % 4 === 0 ? 0.75 : 0.5}"/>`;
    }
    s += `<path d="${TRAIL}" fill="none" stroke="${p.ink}" stroke-opacity=".35" stroke-width="1.4" stroke-dasharray="2 3" stroke-linecap="round"/>`
      + `<path data-trail d="${TRAIL}" pathLength="1" fill="none" stroke="${p.accent}" stroke-width="3" stroke-linecap="round" stroke-dasharray="${n(v)} 2"${v <= 0 ? ' opacity="0"' : ''}/>`;
    if (v >= 1) {
      s += `<path d="M${px} ${py}V${py - 17}" stroke="${p.ink}" stroke-width="1.4"/><path d="M${px} ${py - 17}l13 4.5-13 4.5Z" fill="${p.accent}"/>`;
    } else {
      s += `<path d="M${px - 4} ${py + 1}l4-6 4 6Z" fill="${p.ink}" opacity=".55"/>`;
    }
    s += `<circle id="${id}-me" cx="26" cy="182" r="4.6" fill="${p.accent}" stroke="${p.paper}" stroke-width="1.6"/>`;
    return s;
  },
  after(svg, { v, id }) {
    const path = svg.querySelector('[data-trail]'), me = svg.querySelector(`#${id}-me`);
    if (!path || !me || !path.getTotalLength) return;
    try {
      const pt = path.getPointAtLength(path.getTotalLength() * v);
      me.setAttribute('cx', n(pt.x)); me.setAttribute('cy', n(pt.y));
    } catch { /* not laid out yet */ }
  },
});

if (typeof customElements !== 'undefined' && !customElements.get('progress-world')) {
  customElements.define('progress-world', ProgressWorld);
}
if (typeof window !== 'undefined') window.ProgressWorld = ProgressWorld;
