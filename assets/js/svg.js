// SVG-графика выпуска: печати (ханко и круглые), подписи, силуэты, иконки.
// Всё рисуется кодом — никаких картинок, чётко на любом экране.

let uid = 0;
const nextId = (p) => `${p}-${++uid}`;

/** Глобальные фильтры «чернильной» фактуры — вставляются один раз. */
export function svgDefs() {
    return `
<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
  <defs>
    <filter id="ink-rough" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="9" result="blot"/>
      <feColorMatrix in="blot" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 1.75" result="mask"/>
      <feComposite in="d" in2="mask" operator="in"/>
    </filter>
    <filter id="ink-soft" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="1" seed="2" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="1.4" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
  </defs>
</svg>`;
}

/**
 * Квадратная печать-ханко: белые иероглифы на красном (хакубун).
 * text — 1–4 знака, пишутся столбцами справа налево.
 */
export function hanko(text, { className = 'seal', color = '#d9412b', title = '' } = {}) {
    const chars = [...text];
    const cols = chars.length <= 2 ? 1 : 2;
    const perCol = Math.ceil(chars.length / cols);
    const size = 100;
    const pad = 13;
    const cellW = (size - pad * 2) / cols;
    const cellH = (size - pad * 2) / perCol;
    const fs = Math.min(cellW, cellH) * 0.86;
    let glyphs = '';
    chars.forEach((ch, i) => {
        const col = Math.floor(i / perCol);
        const row = i % perCol;
        const x = size - pad - cellW * (col + 0.5);
        const y = pad + cellH * (row + 0.5);
        glyphs += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${fs.toFixed(1)}" text-anchor="middle" dominant-baseline="central">${ch}</text>`;
    });
    return `
<svg class="${className}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${title || 'Печать ' + text}">
  <g filter="url(#ink-rough)">
    <rect x="3" y="3" width="94" height="94" rx="7" fill="${color}"/>
    <rect x="8.5" y="8.5" width="83" height="83" rx="3.5" fill="none" stroke="#f6efe4" stroke-width="2.2"/>
    <g fill="#f6efe4" font-family="'Shippori Mincho B1', 'Noto Serif JP', serif" font-weight="800">${glyphs}</g>
  </g>
</svg>`;
}

/** Круглая печать (синие чернила) с текстом по окружности. */
export function roundSeal({ top = '', bottom = '', center = '', sub = '', color = '#3b47a6', className = 'seal' } = {}) {
    const a = nextId('arc-t');
    const b = nextId('arc-b');
    return `
<svg class="${className}" viewBox="0 0 120 120" role="img" aria-label="Печать: ${top} ${bottom}">
  <defs>
    <path id="${a}" d="M 16 60 A 44 44 0 0 1 104 60"/>
    <path id="${b}" d="M 12 60 A 48 48 0 0 0 108 60"/>
  </defs>
  <g filter="url(#ink-rough)" fill="none" stroke="${color}">
    <circle cx="60" cy="60" r="56" stroke-width="2.6"/>
    <circle cx="60" cy="60" r="51.5" stroke-width="1"/>
    <circle cx="60" cy="60" r="33" stroke-width="1.4"/>
    <g fill="${color}" stroke="none" font-family="'JetBrains Mono', monospace" font-weight="700">
      <text font-size="8.6" letter-spacing="1.3"><textPath href="#${a}" startOffset="50%" text-anchor="middle">${top}</textPath></text>
      <text font-size="8.2" letter-spacing="1.3"><textPath href="#${b}" startOffset="50%" text-anchor="middle" dominant-baseline="hanging">${bottom}</textPath></text>
      <text x="60" y="${sub ? 58 : 63}" font-size="${center.length > 7 ? 9.5 : 12.5}" text-anchor="middle" font-family="'Dela Gothic One', sans-serif" font-weight="400">${center}</text>
      ${sub ? `<text x="60" y="71" font-size="6.4" text-anchor="middle" letter-spacing="0.8">${sub}</text>` : ''}
      <path d="M60 22 l2.2 4.6 5 .7 -3.6 3.5 .9 5 -4.5 -2.4 -4.5 2.4 .9 -5 -3.6 -3.5 5 -.7z"/>
      <path d="M60 86 l1.6 3.3 3.6 .5 -2.6 2.5 .6 3.6 -3.2 -1.7 -3.2 1.7 .6 -3.6 -2.6 -2.5 3.6 -.5z"/>
    </g>
  </g>
</svg>`;
}

function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}

function rng(seed) {
    let s = seed || 1;
    return () => {
        s ^= s << 13; s >>>= 0;
        s ^= s >>> 17;
        s ^= s << 5; s >>>= 0;
        return (s >>> 0) / 4294967296;
    };
}

/** Росчерк-подпись: стабильный для одного и того же имени. */
export function signature(name = '') {
    const r = rng(hash(name) || 7);
    const pts = [];
    let x = 6;
    const base = 36;
    const n = 7 + Math.floor(r() * 4);
    for (let i = 0; i < n; i++) {
        x += 9 + r() * 12;
        const up = i % 2 === 0;
        pts.push([x, base + (up ? -14 - r() * 16 : 4 + r() * 10)]);
    }
    let d = `M 4 ${base + 6} C 14 ${base - 30}, 22 ${base + 18}, ${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) {
        const [px, py] = pts[i - 1];
        const [cx, cy] = pts[i];
        d += ` S ${(px + cx) / 2 + r() * 6} ${py + (cy - py) * 1.4}, ${cx} ${cy}`;
    }
    const last = pts[pts.length - 1];
    d += ` C ${last[0] + 18} ${last[1] + 26}, ${last[0] - 70} ${base + 22}, 10 ${base + 10}`;
    return `<svg class="signature" viewBox="0 0 ${Math.max(140, last[0] + 30)} 64" aria-hidden="true">
  <path d="${d}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" filter="url(#ink-soft)"/>
</svg>`;
}

/** Силуэт человека в полный рост для пустой ячейки линейки. */
export function silhouette() {
    return `<svg class="suspect__sil" viewBox="0 0 100 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
  <path fill="currentColor" d="M50 6c-11 0-19 9-19 21 0 9 4 16 9 20l-1 7c-15 3-25 9-28 22L6 140c-1 6 2 10 7 10s7-3 8-8l8-50 3 70-6 128c0 6 4 9 9 9s9-3 9-8l6-110h0l6 110c0 5 4 8 9 8s9-3 9-9l-6-128 3-70 8 50c1 5 3 8 8 8s8-4 7-10L88 76c-3-13-13-19-28-22l-1-7c5-4 9-11 9-20 0-12-8-21-18-21z"/>
</svg>`;
}

export const icons = {
    close: `<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M1 1l12 12M13 1L1 13" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    toc: `<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M1 3h12M1 7h12M1 11h8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`,
    plus: `<svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true"><path d="M7 1v12M1 7h12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`,
    up: `<svg viewBox="0 0 14 14" width="12" height="12" aria-hidden="true"><path d="M7 13V1M2 6l5-5 5 5" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};
