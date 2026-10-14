// Кадры выпуска: поиск файла в frames/, ленивое подключение, оформленные заглушки.
// Пользователь кладёт картинку как frames/F04.webp (или .jpg / .png) — она подхватывается сама.

const EXTS = ['webp', 'jpg', 'jpeg', 'png'];
const BASE = 'frames/';
const cache = new Map();

// Цветовой тон заглушки по умолчанию (в кадре ещё нет картинки)
const DEFAULT_TONE = {
    F01: 'yakuza', F02: 'neutral', F03: 'neutral', F04: 'yakuza', F05: 'yakuza', F06: 'rusmafia',
    F07: 'medic', F08: 'yakuza', F09: 'police', F10: 'fbi', F11: 'army', F12: 'gov', F13: 'emergency',
    F14: 'gov', F15: 'neutral', F16: 'yakuza',
    P1: 'yakuza', P2: 'rusmafia', P3: 'police', P4: 'fbi', P5: 'army', P6: 'gov', P7: 'medic',
};

const isNarrow = () => window.matchMedia('(max-width: 760px)').matches;

function tryImage(url) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img.naturalWidth > 0 ? url : null);
        img.onerror = () => resolve(null);
        img.src = url;
    });
}

async function tryVideo(url) {
    try {
        const res = await fetch(url, { method: 'HEAD' });
        const type = res.headers.get('content-type') || '';
        return res.ok && !type.includes('text/html') ? url : null;
    } catch {
        return null;
    }
}

async function findImage(name) {
    for (const ext of EXTS) {
        const url = await tryImage(`${BASE}${name}.${ext}`);
        if (url) return url;
    }
    return null;
}

/** Ищет файл кадра. Возвращает { type: 'image'|'video', url } или null. */
export function resolveFrame(id, { video = false } = {}) {
    const key = `${id}|${video ? 'v' : ''}|${isNarrow() ? 'm' : ''}`;
    if (cache.has(key)) return cache.get(key);
    const p = (async () => {
        if (video) {
            const v = await tryVideo(`${BASE}${id}.mp4`);
            if (v) return { type: 'video', url: v };
        }
        if (isNarrow()) {
            const m = await findImage(`${id}-m`);
            if (m) return { type: 'image', url: m };
        }
        const url = await findImage(id);
        return url ? { type: 'image', url } : null;
    })();
    cache.set(key, p);
    return p;
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Служебный режим: ?frames в адресе показывает на заглушках номер кадра и что на нём должно быть
const SHOW_IDS = typeof location !== 'undefined' && new URLSearchParams(location.search).has('frames');

/**
 * Разметка кадра. Картинка подставится позже (hydrateFrames), до этого видна заглушка.
 * opts: { cls, tone, video = false, eager = false }
 */
export function frameHTML(id, meta = {}, opts = {}) {
    const info = meta[id] || {};
    const tone = opts.tone || info.tone || DEFAULT_TONE[id] || 'neutral';
    const pos = info.pos || '50% 50%';
    const title = info.title || '';
    const aspect = info.aspect || (id.startsWith('P') ? '2:3' : '16:9');
    const cls = ['frame', 'frame--graded', opts.cls || ''].join(' ').trim();
    const tag = SHOW_IDS ? `<span class="frame__id" aria-hidden="true"><b>${esc(id)}</b> ${esc(title)}</span>` : '';
    return `<figure class="${cls}" data-frame="${esc(id)}" data-tone="${esc(tone)}" data-aspect="${esc(aspect)}"${opts.video ? ' data-video' : ''}${opts.eager ? ' data-eager' : ''} style="--pos:${esc(pos)}">
  <div class="frame__ph" aria-hidden="true"></div>${tag}
  <img class="frame__img" alt="${esc(title)}" decoding="async">
</figure>`;
}

async function load(el) {
    if (el.dataset.state) return;
    el.dataset.state = 'loading';
    const found = await resolveFrame(el.dataset.frame, { video: 'video' in el.dataset });
    if (!found) { el.dataset.state = 'empty'; return; }
    if (found.type === 'video') {
        const v = document.createElement('video');
        Object.assign(v, { muted: true, loop: true, autoplay: true, playsInline: true, src: found.url });
        v.className = 'frame__video';
        v.setAttribute('aria-hidden', 'true');
        el.querySelector('.frame__img')?.remove();
        el.appendChild(v);
        v.addEventListener('loadeddata', () => el.classList.add('is-loaded'), { once: true });
        v.play().catch(() => {});
    } else {
        const img = el.querySelector('.frame__img');
        img.addEventListener('load', () => {
            el.classList.add('is-loaded');
            el.dispatchEvent(new CustomEvent('frame:loaded', { bubbles: true }));
        }, { once: true });
        img.src = found.url;
    }
    el.dataset.state = 'ready';
}

/** Подключает кадры по мере приближения к экрану. */
export function hydrateFrames(root = document) {
    const els = [...root.querySelectorAll('.frame[data-frame]')];
    els.filter((el) => 'eager' in el.dataset).forEach(load);
    if (!('IntersectionObserver' in window)) { els.forEach(load); return; }
    const io = new IntersectionObserver((entries) => {
        for (const e of entries) {
            if (e.isIntersecting) { io.unobserve(e.target); load(e.target); }
        }
    }, { rootMargin: '150% 0px 150% 0px' });
    els.forEach((el) => io.observe(el));
}

/** Пропорции кадра (для раскладки «улик» поверх картинки). */
export function frameAspect(el) {
    const img = el.querySelector('.frame__img');
    if (el.classList.contains('is-loaded') && img?.naturalWidth) return img.naturalWidth / img.naturalHeight;
    const [w, h] = (el.dataset.aspect || '16:9').split(':').map(Number);
    return w && h ? w / h : 16 / 9;
}

/**
 * Атмосферная заглушка для обложки, пока нет кадра F01: неоновые огни и дождь.
 * Рисуется на canvas, останавливается вне экрана.
 */
export function heroRain(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, raf = 0, running = false;
    const DPR = Math.min(window.devicePixelRatio || 1, 1.5);

    const palette = ['217,65,43', '255,90,63', '240,163,48', '111,156,207', '255,60,120', '92,194,180'];
    const lights = Array.from({ length: 34 }, (_, i) => ({
        x: Math.random(), y: 0.25 + Math.random() * 0.55,
        r: 18 + Math.random() * 70,
        c: palette[i % palette.length],
        a: 0.1 + Math.random() * 0.32,
        s: (Math.random() - 0.5) * 0.00006,
        f: Math.random() * Math.PI * 2,
    }));
    // вертикальные «вывески» казино
    const signs = Array.from({ length: 9 }, (_, i) => ({
        x: 0.48 + i * 0.06 + Math.random() * 0.03, y: 0.22 + Math.random() * 0.25,
        w: 6 + Math.random() * 10, hgt: 60 + Math.random() * 160,
        c: palette[(i * 2) % palette.length], f: Math.random() * 6,
    }));
    const drops = Array.from({ length: 260 }, () => ({ x: Math.random(), y: Math.random(), l: 8 + Math.random() * 22, v: 0.6 + Math.random() * 0.9 }));

    function resize() {
        const r = canvas.getBoundingClientRect();
        w = Math.max(1, r.width); h = Math.max(1, r.height);
        canvas.width = Math.round(w * DPR); canvas.height = Math.round(h * DPR);
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }

    function draw(t) {
        ctx.clearRect(0, 0, w, h);
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#0b0b0e'); g.addColorStop(0.6, '#120d10'); g.addColorStop(1, '#0a0a0b');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

        ctx.globalCompositeOperation = 'lighter';
        for (const s of signs) {
            const flick = 0.55 + 0.45 * Math.sin(t * 0.002 + s.f) * Math.sin(t * 0.0137 + s.f * 3);
            const x = s.x * w, y = s.y * h;
            const grd = ctx.createLinearGradient(x, y, x + s.w, y);
            grd.addColorStop(0, `rgba(${s.c},0)`); grd.addColorStop(0.5, `rgba(${s.c},${0.35 * flick})`); grd.addColorStop(1, `rgba(${s.c},0)`);
            ctx.fillStyle = grd; ctx.fillRect(x - s.w, y, s.w * 3, s.hgt);
            // отражение на мокром асфальте
            const ry = h * 0.86;
            const rg = ctx.createLinearGradient(0, ry, 0, h);
            rg.addColorStop(0, `rgba(${s.c},${0.16 * flick})`); rg.addColorStop(1, `rgba(${s.c},0)`);
            ctx.fillStyle = rg; ctx.fillRect(x - 2, ry, s.w * 0.6 + 4, h - ry);
        }
        for (const L of lights) {
            L.x += L.s * 16;
            if (L.x < -0.1) L.x = 1.1; if (L.x > 1.1) L.x = -0.1;
            const a = L.a * (0.75 + 0.25 * Math.sin(t * 0.0011 + L.f));
            const x = (0.35 + L.x * 0.75) * w, y = L.y * h;
            const rg = ctx.createRadialGradient(x, y, 0, x, y, L.r);
            rg.addColorStop(0, `rgba(${L.c},${a})`); rg.addColorStop(0.45, `rgba(${L.c},${a * 0.35})`); rg.addColorStop(1, `rgba(${L.c},0)`);
            ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, L.r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';

        ctx.strokeStyle = 'rgba(210,220,235,0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (const d of drops) {
            if (!reduce) { d.y += d.v * 0.016; d.x += d.v * 0.0035; if (d.y > 1.05) { d.y = -0.05; d.x = Math.random(); } }
            const x = d.x * w, y = d.y * h;
            ctx.moveTo(x, y); ctx.lineTo(x + d.l * 0.22, y + d.l);
        }
        ctx.stroke();
    }

    function loop(t) { draw(t); if (running) raf = requestAnimationFrame(loop); }
    const io = new IntersectionObserver(([e]) => {
        if (e.isIntersecting && !reduce) { if (!running) { running = true; raf = requestAnimationFrame(loop); } }
        else { running = false; cancelAnimationFrame(raf); }
    });
    resize(); draw(0);
    io.observe(canvas);
    const ro = new ResizeObserver(() => { resize(); draw(performance.now()); });
    ro.observe(canvas);
    return () => { running = false; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); };
}
