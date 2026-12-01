/** Quatro superfícies de espelho geradas em SVG (sem fotos). Determinísticas: mesmo resultado no servidor e no cliente. */
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export const MIRRORS: Record<"monolith" | "corridor" | "chrome" | "facade", () => string> = {
  monolith() {
    let bands = '';
    for (let i = 0; i < 26; i++) {
      const x = 380 + i * 9, o = (0.08 + rnd() * 0.5).toFixed(2);
      bands += `<rect x="${x}" y="70" width="${4 + rnd() * 6}" height="760" fill="#fff" opacity="${(+o * 0.25).toFixed(3)}"/>`;
    }
    let sky = '';
    for (let i = 0; i < 40; i++) {
      const x = rnd() * 1600, h = 20 + rnd() * 120, w = 14 + rnd() * 40;
      sky += `<rect x="${x}" y="${620 - h}" width="${w}" height="${h}" fill="#1a1d22"/>`;
    }
    return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="m1" x1="0" x2="1"><stop offset="0" stop-color="#2a2e35"/><stop offset=".45" stop-color="#d9dde3"/><stop offset=".5" stop-color="#ffffff"/><stop offset=".58" stop-color="#8d939c"/><stop offset="1" stop-color="#15171b"/></linearGradient>
        <linearGradient id="fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d0f12"/><stop offset="1" stop-color="#050607"/></linearGradient>
        <linearGradient id="rf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></linearGradient>
      </defs>
      <rect width="1600" height="900" fill="#07080a"/>${sky}
      <rect y="620" width="1600" height="280" fill="url(#fl)"/>
      <rect x="560" y="70" width="300" height="550" fill="url(#m1)"/>
      <polygon points="860,70 940,110 940,640 860,620" fill="#0f1115"/>
      ${bands.replace(/x="(\d+(\.\d+)?)"/g, (_m: string, x: string) => `x="${(+x) + 180}"`)}
      <rect x="560" y="620" width="300" height="280" fill="url(#m1)" opacity=".25"/>
      <rect x="560" y="620" width="300" height="280" fill="url(#rf)"/>
      <line x1="0" y1="620" x2="1600" y2="620" stroke="#2a2e35"/>
    </svg>`;
  },
  corridor() {
    let f = '';
    for (let i = 0; i < 16; i++) {
      const k = Math.pow(0.82, i), w = 800 * k, h = 1000 * k, x = 400 - w / 2, y = 470 - h / 2;
      f += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="none" stroke="#e9ebee" stroke-opacity="${(0.55 * k + 0.04).toFixed(2)}" stroke-width="${(2.2 * k + 0.4).toFixed(2)}"/>`;
    }
    return `<svg viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><radialGradient id="c1" cx=".5" cy=".47" r=".6"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset=".25" stop-color="#9aa3ad" stop-opacity=".18"/><stop offset="1" stop-color="#07080a" stop-opacity="0"/></radialGradient>
      <linearGradient id="c2" x1="0" x2="1"><stop offset="0" stop-color="#101216"/><stop offset=".5" stop-color="#1d2026"/><stop offset="1" stop-color="#0b0c0f"/></linearGradient></defs>
      <rect width="800" height="1000" fill="url(#c2)"/>
      <polygon points="0,0 400,470 0,1000" fill="#000" opacity=".35"/>
      <polygon points="800,0 400,470 800,1000" fill="#fff" opacity=".03"/>
      ${f}<rect width="800" height="1000" fill="url(#c1)"/>
    </svg>`;
  },
  chrome() {
    return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <filter id="liq" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".0016 .0045" numOctaves="3" seed="11"/><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .2 1 .15 .9 .1 0"/></feComponentTransfer><feGaussianBlur stdDeviation="2"/></filter>
        <linearGradient id="ch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0b0d"/><stop offset=".48" stop-color="#3c424b"/><stop offset=".52" stop-color="#f2f4f7"/><stop offset=".6" stop-color="#5d646e"/><stop offset="1" stop-color="#08090b"/></linearGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#ch)"/>
      <rect width="1600" height="900" fill="#ffffff" filter="url(#liq)" opacity=".55" style="mix-blend-mode:overlay"/>
      <rect width="1600" height="900" fill="#000" filter="url(#liq)" opacity=".35" transform="translate(40 18)"/>
    </svg>`;
  },
  facade() {
    let panes = '';
    const cols = 9, rows = 12, W = 600, H = 800, pw = W / cols, ph = H / rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const tone = 0.15 + 0.55 * Math.max(0, 1 - Math.abs(c - 6 + r * 0.35) / 4) + rnd() * 0.08;
      const g = Math.round(20 + tone * 200);
      panes += `<rect x="${(c * pw + 2).toFixed(1)}" y="${(r * ph + 2).toFixed(1)}" width="${(pw - 4).toFixed(1)}" height="${(ph - 4).toFixed(1)}" fill="rgb(${g},${g + 3},${g + 8})"/>`;
    }
    return `<svg viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id="f1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".22"/><stop offset=".56" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
      <rect width="600" height="800" fill="#050607"/>${panes}
      <rect width="600" height="800" fill="url(#f1)"/>
    </svg>`;
  }
};

export function mirror(name: keyof typeof MIRRORS) {
  seed = 7;
  return MIRRORS[name]();
}
