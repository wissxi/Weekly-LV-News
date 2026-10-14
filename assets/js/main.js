// Точка входа выпуска: подстановка имён, рендер, кадры, скролл-эффекты, 3D-карта.

import content from '../../content/case.js';
import { renderPage, intro, dossierContent } from './render.js';
import { svgDefs } from './svg.js';
import { hydrateFrames, heroRain, frameAspect } from './frames.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
const hasGsap = !!(gsap && ScrollTrigger);

/* ── 1. Токены имён: {author}, {director}, {@akane}, {@akane.nick} … ─── */

function applyTokens(data) {
    const nick = (name) => String(name || '').trim().replace(/\s+/g, '_');
    const m = data.meta;
    const map = {
        author: m.author?.name, author_nick: m.author?.nick || nick(m.author?.name),
        director: m.director?.name, director_nick: m.director?.nick || nick(m.director?.name),
        paper: m.paper, state: m.state, city: m.city,
    };
    const people = Object.fromEntries((data.cast || []).map((p) => [p.id, p]));
    const sub = (s) => s.replace(/\{(@?)([a-z_]+)(\.nick)?\}/gi, (all, at, key, dotNick) => {
        if (at) {
            const p = people[key];
            if (!p) return all;
            return dotNick ? (p.nick && p.nick !== '—' ? p.nick : p.name) : p.name;
        }
        return map[key] ?? all;
    });
    const walk = (v) => {
        if (typeof v === 'string') return sub(v);
        if (Array.isArray(v)) return v.map(walk);
        if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
        return v;
    };
    // cast сначала без подстановки ссылок на себя — затем всё целиком
    return walk(data);
}

const c = applyTokens(content);

/* ── 2. Рендер ────────────────────────────────────────────────────────── */

document.title = `${c.meta.title} | ${c.meta.paper}`;
const app = document.getElementById('app');
app.innerHTML = svgDefs() + (reduceMotion ? '' : intro(c)) + renderPage(c) + '<div class="grain" aria-hidden="true"></div>';
if (hasGsap && !reduceMotion) document.documentElement.classList.add('js-anim');

hydrateFrames(app);

// Обложка: пока нет кадра F01 — неоновая заглушка с дождём
const heroFrame = app.querySelector('.hero .frame');
if (heroFrame) {
    const cv = document.createElement('canvas');
    cv.className = 'hero__rain';
    cv.setAttribute('aria-hidden', 'true');
    heroFrame.appendChild(cv);
    heroRain(cv);
}

/* ── 3. Плавный скролл ────────────────────────────────────────────────── */

let lenis = null;
if (hasGsap) gsap.registerPlugin(ScrollTrigger);
if (window.Lenis && !reduceMotion) {
    lenis = new window.Lenis({ lerp: 0.11, smoothWheel: true, wheelMultiplier: 0.95 });
    if (hasGsap) {
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add((t) => lenis.raf(t * 1000));
        gsap.ticker.lagSmoothing(0);
    } else {
        const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
        requestAnimationFrame(raf);
    }
}

function scrollToEl(target) {
    if (!target) return;
    if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.4 });
    else target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
}

document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    const target = id === 'top' ? document.body : document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    closeToc();
    scrollToEl(id === 'top' ? document.documentElement : target);
});
document.getElementById('to-top')?.addEventListener('click', () => scrollToEl(document.documentElement));

/* ── 4. Интро-печать ──────────────────────────────────────────────────── */

const introEl = document.getElementById('intro');
let introDone = !introEl;
function finishIntro() {
    if (introDone) return;
    introDone = true;
    introEl.classList.add('is-done');
    lenis?.start();
    playHero();
}
if (introEl) {
    lenis?.stop();
    introEl.addEventListener('click', finishIntro);
    window.addEventListener('keydown', finishIntro, { once: true });
    window.addEventListener('wheel', finishIntro, { once: true, passive: true });
    window.addEventListener('touchstart', finishIntro, { once: true, passive: true });
    const seal = introEl.querySelector('.stamp-intro');
    if (hasGsap) {
        gsap.fromTo(seal, { scale: 2.4, rotate: -14, opacity: 0 }, { scale: 1, rotate: -4, opacity: 1, duration: 0.55, ease: 'power4.in', delay: 0.25 });
        gsap.fromTo(introEl.querySelector('.intro__line'), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.5, delay: 0.85 });
    }
    setTimeout(finishIntro, hasGsap ? 1900 : 300);
} else {
    requestAnimationFrame(() => playHero());
}

function playHero() {
    if (!hasGsap || reduceMotion) return;
    const chars = app.querySelectorAll('.hero__title .ch');
    gsap.fromTo(chars, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.1, ease: 'expo.out', stagger: 0.05 });
    gsap.fromTo(app.querySelectorAll('.hero__deck, .hero__by'), { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: 'power3.out', stagger: 0.1, delay: 0.35 });
    gsap.fromTo(app.querySelector('.hero__kanji'), { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 1.4, ease: 'power3.out', delay: 0.5 });
}

/* ── 5. Верхняя панель: прогресс, текущая глава, скрытие ─────────────── */

const bar = document.getElementById('bar');
const barProgress = document.getElementById('bar-progress');
const barChapter = document.getElementById('bar-chapter');
let lastY = window.scrollY;
function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    barProgress.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    const goingDown = y > lastY + 4;
    const goingUp = y < lastY - 4;
    if (goingDown && y > window.innerHeight * 0.8) bar.classList.add('is-hidden');
    else if (goingUp || y < 80) bar.classList.remove('is-hidden');
    lastY = y;
}
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

const chapters = [...app.querySelectorAll('[data-chapter]')];
const centerIO = (cb) => new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && cb(e.target)), { rootMargin: '-50% 0px -50% 0px' });
const chapterIO = centerIO((el) => {
    barChapter.textContent = el.dataset.title || '';
    document.querySelectorAll('[data-toc]').forEach((a) => a.classList.toggle('is-current', a.dataset.toc === el.id));
});
chapters.forEach((el) => chapterIO.observe(el));
const heroIO = new IntersectionObserver(([e]) => { if (e.isIntersecting) barChapter.textContent = ''; }, { rootMargin: '-50% 0px -50% 0px' });
heroIO.observe(app.querySelector('.hero'));

/* ── 6. Оглавление ────────────────────────────────────────────────────── */

const tocEl = document.getElementById('toc');
const tocOpenBtn = document.getElementById('toc-open');
function openToc() { tocEl.classList.add('is-open'); lenis?.stop(); tocEl.querySelector('.toc__close').focus(); }
function closeToc() { if (!tocEl.classList.contains('is-open')) return; tocEl.classList.remove('is-open'); lenis?.start(); tocOpenBtn.focus({ preventScroll: true }); }
tocOpenBtn.addEventListener('click', openToc);
tocEl.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeToc(); });

/* ── 7. Липкие фоны глав: смена кадров по мере чтения ────────────────── */

app.querySelectorAll('.chapter').forEach((sec) => {
    const stack = sec.querySelector('[data-bgstack]');
    if (!stack) return;
    const frames = [...stack.querySelectorAll('.frame')];
    if (frames.length < 2) return;
    const io = centerIO((el) => {
        const id = el.dataset.bg;
        if (!id) return;
        frames.forEach((f) => f.classList.toggle('is-active', f.dataset.frame === id));
    });
    sec.querySelectorAll('[data-bg]').forEach((el) => io.observe(el));
});

/* ── 8. Анимации появления, чат, печати, щель, фокус ─────────────────── */

if (hasGsap && !reduceMotion) {
    ScrollTrigger.batch('[data-reveal]', {
        start: 'top 88%',
        once: true,
        onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.08, overwrite: true }),
    });

    app.querySelectorAll('.chat[data-typing]').forEach((chatEl) => {
        const lines = chatEl.querySelectorAll('.chat__line');
        ScrollTrigger.create({
            trigger: chatEl, start: 'top 78%', once: true,
            onEnter: () => gsap.to(lines, { opacity: 1, x: 0, duration: 0.35, ease: 'power2.out', stagger: 0.14 }),
        });
    });

    app.querySelectorAll('.stamp-in').forEach((st) => {
        const holder = st.closest('.doc, .ledger, .verdict__status') || st;
        ScrollTrigger.create({
            trigger: holder, start: 'top 55%', once: true,
            onEnter: () => {
                const base = Number(getComputedStyle(st).getPropertyValue('--r')) || (st.classList.contains('bigseal') ? -8 : -12);
                gsap.fromTo(st, { scale: 2.3, opacity: 0, rotate: base - 18 }, {
                    scale: 1, opacity: st.classList.contains('bigseal') ? 1 : 0.86, rotate: base, duration: 0.42, ease: 'power4.in', delay: 0.35,
                    onComplete: () => gsap.fromTo(holder, { x: -3 }, { x: 0, duration: 0.35, ease: 'elastic.out(1.2, 0.3)' }),
                });
            },
        });
    });

    // буквбокс: кадр раскрывается из щели
    app.querySelectorAll('[data-letterbox]').forEach((sec) => {
        gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom bottom', scrub: 0.6 } })
            .fromTo(sec, { '--lb': '46%' }, { '--lb': '0%', ease: 'none', duration: 0.62 })
            .fromTo(sec, { '--cap': 0 }, { '--cap': 1, ease: 'none', duration: 0.18 }, 0.66)
            .to({}, { duration: 0.2 });
    });

    // наводка фокуса: кадр увольнения проявляется из размытия
    app.querySelectorAll('[data-focuspull]').forEach((beat) => {
        const id = beat.dataset.focuspull;
        const sec = beat.closest('.chapter');
        const target = id && sec?.querySelector(`[data-bgstack] .frame[data-frame="${id}"]`);
        if (!target) return;
        gsap.fromTo(target, { filter: 'blur(16px) brightness(0.55)' }, {
            filter: 'blur(0px) brightness(1)', ease: 'none',
            scrollTrigger: { trigger: beat, start: 'top bottom', end: 'center center', scrub: 0.5 },
        });
    });

    // параллакс обложки
    gsap.to('.hero__inner', { yPercent: -18, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero__bg', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

    // цитата
    app.querySelectorAll('.quote .frame').forEach((f) => {
        gsap.fromTo(f, { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: f.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
} else {
    app.querySelectorAll('[data-letterbox]').forEach((sec) => { sec.style.setProperty('--lb', '0%'); sec.style.setProperty('--cap', '1'); sec.style.height = 'auto'; });
}

/* ── 9. Фигуранты: досье ─────────────────────────────────────────────── */

const dossier = document.getElementById('dossier');
let dossierReturn = null;
function openDossier(id, from) {
    const p = (c.cast || []).find((x) => x.id === id);
    if (!p) return;
    const d = dossierContent(p, c);
    const card = dossier.querySelector('.dossier__card');
    card.dataset.tone = d.tone;
    dossier.querySelector('.dossier__media').innerHTML = d.media;
    dossier.querySelector('.dossier__body').innerHTML = d.body;
    hydrateFrames(dossier);
    mountViewer(dossier.querySelector('[data-viewer]'), d.tone);
    dossierReturn = from || null;
    dossier.classList.add('is-open');
    lenis?.stop();
    dossier.querySelector('.dossier__close').focus();
}
// 3D-модели скина и машины из клиента Evolve (assets/models)
const RIM = { yakuza: '#d9412b', rusmafia: '#6f9ccf', police: '#3d6bff', fbi: '#e8c547', army: '#8f9b6a', gov: '#c8b07a', medic: '#5cc2b4' };
let viewer = null;
async function mountViewer(host, tone) {
    viewer?.dispose(); viewer = null;
    if (!host) return;
    let mod;
    try { mod = await import('./viewer.js'); } catch { return; }
    if (!dossier.classList.contains('is-open')) return;
    const v = mod.createViewer(host, { rim: RIM[tone] || '#d9412b' });
    viewer = v;
    const urls = { skin: `assets/models/skins/${host.dataset.skin}.glb`, car: `assets/models/cars/${host.dataset.car}.glb` };
    const show = async (kind) => {
        host.querySelectorAll('[data-model]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.model === kind)));
        const ok = await v.load(urls[kind], { car: kind === 'car' });
        if (viewer === v) host.classList.toggle('has-3d', ok);
    };
    host.querySelector('.viewer__tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-model]'); if (b) show(b.dataset.model); });
    show('skin');
}

function closeDossier() {
    if (!dossier.classList.contains('is-open')) return;
    viewer?.dispose(); viewer = null;
    dossier.classList.remove('is-open');
    lenis?.start();
    dossierReturn?.focus({ preventScroll: true });
}
app.addEventListener('click', (e) => {
    const b = e.target.closest('[data-person]');
    if (b) openDossier(b.dataset.person, b);
});
dossier.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeDossier(); });
window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    closeDossier();
    closeToc();
});
// простая ловушка фокуса в модальных окнах
[dossier, tocEl].forEach((modal) => modal.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = [...modal.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])')].filter((x) => x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}));

/* ── 10. Улики: раскладка меток поверх кадра (object-fit: cover) ─────── */

function spotGeom(media) {
    const frame = media.querySelector('.frame');
    const W = media.clientWidth, H = media.clientHeight;
    const ar = frameAspect(frame);
    let w, h;
    if (W / H > ar) { w = W; h = W / ar; } else { h = H; w = H * ar; }
    const [px, py] = (getComputedStyle(frame).getPropertyValue('--pos') || '50% 50%').trim().split(/\s+/).map((v) => parseFloat(v) / 100);
    return { W, H, w, h, ox: (W - w) * (isNaN(px) ? 0.5 : px), oy: (H - h) * (isNaN(py) ? 0.5 : py) };
}

function layoutSpot(spot) {
    const media = spot.querySelector('[data-spot-media]');
    const g = spotGeom(media);
    if (!g.W || !g.H) return;
    media.querySelectorAll('.hotspot').forEach((hs) => {
        const x = (g.ox + Number(hs.dataset.x) * g.w) / g.W;
        const y = (g.oy + Number(hs.dataset.y) * g.h) / g.H;
        hs.style.setProperty('--x', x.toFixed(4));
        hs.style.setProperty('--y', y.toFixed(4));
        hs.hidden = x < 0.02 || x > 0.98 || y < 0.04 || y > 0.99;
        hs.classList.toggle('hotspot--below', y < 0.3);
        hs.classList.toggle('hotspot--left', x > 0.78);
        hs.classList.toggle('hotspot--right', x < 0.22);
    });
}

// Режим разметки: ?hotspots в адресе — клик по кадру показывает координаты для content/case.js
if (new URLSearchParams(location.search).has('hotspots')) {
    const toast = document.createElement('div');
    toast.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:99;padding:10px 14px;border-radius:8px;background:#e8c547;color:#111;font:600 13px/1.3 "JetBrains Mono",monospace;box-shadow:0 10px 30px rgba(0,0,0,.5)';
    toast.textContent = 'Режим разметки улик: кликните по кадру F07 или F10';
    document.body.appendChild(toast);
    app.addEventListener('click', (e) => {
        const media = e.target.closest('[data-spot-media]');
        if (!media || e.target.closest('.hotspot')) return;
        const r = media.getBoundingClientRect();
        const g = spotGeom(media);
        const x = ((e.clientX - r.left - g.ox) / g.w).toFixed(3);
        const y = ((e.clientY - r.top - g.oy) / g.h).toFixed(3);
        const txt = `x: ${x}, y: ${y}`;
        toast.textContent = `${media.querySelector('.frame').dataset.frame} → ${txt} (скопировано)`;
        navigator.clipboard?.writeText(txt).catch(() => {});
    });
}

const spots = [...app.querySelectorAll('[data-spot]')];
spots.forEach((spot) => {
    layoutSpot(spot);
    new ResizeObserver(() => layoutSpot(spot)).observe(spot);
    spot.addEventListener('frame:loaded', () => layoutSpot(spot));
    const setActive = (i) => spot.querySelectorAll('[data-hs]').forEach((x) => x.classList.toggle('is-active', x.dataset.hs === String(i)));
    spot.addEventListener('mouseover', (e) => { const t = e.target.closest('[data-hs]'); if (t) setActive(t.dataset.hs); });
    spot.addEventListener('mouseleave', () => setActive(-1));
    spot.addEventListener('focusin', (e) => { const t = e.target.closest('[data-hs]'); if (t) setActive(t.dataset.hs); });
    spot.addEventListener('click', (e) => {
        const t = e.target.closest('[data-hs]');
        if (!t) return;
        const on = !t.classList.contains('is-active');
        setActive(on ? t.dataset.hs : -1);
    });
    spot.addEventListener('keydown', (e) => {
        const t = e.target.closest('li[data-hs]');
        if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setActive(t.dataset.hs); }
    });
    if (hasGsap && !reduceMotion) {
        const tents = spot.querySelectorAll('.hotspot');
        gsap.set(tents, { opacity: 0, y: -14 });
        ScrollTrigger.create({
            trigger: spot, start: 'top 55%', once: true,
            onEnter: () => gsap.to(tents, { opacity: 1, y: 0, duration: 0.5, ease: 'back.out(2)', stagger: 0.12 }),
        });
    }
});

/* ── 11. Хроника: 3D-карта войны ─────────────────────────────────────── */

const chron = app.querySelector('.chron');
if (chron) {
    const chronCh = (c.chapters || []).find((x) => x.type === 'chronicle');
    const states = (chronCh?.days || []).map((d) => d.state).filter(Boolean);
    const mapEl = document.getElementById('warmap');
    const caption = document.getElementById('map-caption');
    let map = null;
    let current = 0;
    let fallbackDraw = null;

    const insets = () => (window.matchMedia('(max-width: 900px)').matches ? { left: 0, right: 0, top: 0.16, bottom: 0.5 } : { left: 0.42, right: 0, top: 0.08, bottom: 0 });

    function setDay(i) {
        current = i;
        const st = states[i];
        if (!st) return;
        caption.querySelector('span').textContent = st.caption || '';
        caption.classList.toggle('is-emergency', !!st.emergency);
        if (map) map.setState(i);
        else fallbackDraw?.(st);
    }

    async function initMap() {
        try {
            const mod = await import('./warmap.js');
            map = mod.createWarMap(mapEl, { states, labels: true, interactive: !reduceMotion });
        } catch (err) {
            console.warn('3D-карта недоступна:', err);
            map = null;
        }
        if (map) {
            map.setInsets(insets());
            map.setState(current, { instant: true });
            window.addEventListener('resize', () => map.setInsets(insets()));
        } else {
            fallbackDraw = flatMap(mapEl);
            fallbackDraw(states[current]);
        }
    }

    const lazy = new IntersectionObserver(([e]) => { if (e.isIntersecting) { lazy.disconnect(); initMap(); } }, { rootMargin: '120% 0px' });
    lazy.observe(chron);

    const dayIO = centerIO((el) => setDay(Number(el.dataset.day)));
    chron.querySelectorAll('[data-day]').forEach((el) => dayIO.observe(el));
}

/** Плоская 2D-схема на случай, если WebGL недоступен. */
function flatMap(host) {
    const GRID = [
        'YB YB PP PP PP PP SB SB SB KA KA KA', 'WW WW RW RW RW EM EM RE RE RO KA KA', 'WW WW RW RW RW EM EM RE RE RO RO CR',
        'BF BF AP AP VI ST ST OV OV OV RO CR', 'BF BF AP AP VI ST ST OV OV OV CR CR', 'BF BF AP AP RC ST ST CA CA PG PG CR',
        'GG GG AP AP RC ST ST CA CA PG PG SR', 'GG GG AP AP FD ST ST CL CL LS LS SR', 'GG GG FR FR FD ST ST CL CL LS LS SR',
        'GG FR FR RI RI RI RS RS RS RS LS SR',
    ].map((r) => r.split(' '));
    const ID = { YB: 'yellow-bell', PP: 'prickle-pine', SB: 'spinybed', KA: 'kacc', WW: 'whitewood', RW: 'redsands-west', EM: 'emerald-isle', RE: 'redsands-east', RO: 'roca-escalante', CR: 'creek', BF: 'blackfield', AP: 'airport', VI: 'visage', ST: 'strip', OV: 'old-strip', RC: 'royal-casino', CA: 'caligulas', PG: 'pilgrim', GG: 'greenglass', FD: 'four-dragons', CL: 'come-a-lot', LS: 'linden-side', SR: 'sobell', FR: 'freight-depot', RI: 'randolph', RS: 'rockshore' };
    const COL = { yakuza: '#d9412b', rusmafia: '#6f9ccf', third: '#b7b2a8' };
    const wrap = document.createElement('div');
    wrap.className = 'chron__fallback';
    const cv = document.createElement('canvas');
    cv.width = 1200; cv.height = 1000;
    wrap.appendChild(cv);
    host.appendChild(wrap);
    const ctx = cv.getContext('2d');
    return (st) => {
        if (!st) return;
        const contested = new Map((st.contested || []).map((x) => [x.at, x.by]));
        ctx.clearRect(0, 0, cv.width, cv.height);
        const s = 92, ox = 48, oy = 40;
        GRID.forEach((row, r) => row.forEach((code, col) => {
            const id = ID[code];
            const x = ox + col * s, y = oy + r * s;
            ctx.fillStyle = '#15171b'; ctx.fillRect(x + 3, y + 3, s - 6, s - 6);
            const by = contested.get(id);
            const own = st.owners?.[id];
            if (by) {
                ctx.fillStyle = COL[by[0]] || '#888'; ctx.globalAlpha = 0.5; ctx.fillRect(x + 3, y + 3, (s - 6) / 2, s - 6);
                ctx.fillStyle = COL[by[1]] || '#888'; ctx.fillRect(x + s / 2, y + 3, (s - 6) / 2, s - 6); ctx.globalAlpha = 1;
            } else if (own && COL[own]) {
                ctx.fillStyle = COL[own]; ctx.globalAlpha = 0.42; ctx.fillRect(x + 3, y + 3, s - 6, s - 6); ctx.globalAlpha = 1;
            }
            if (st.emergency) { ctx.strokeStyle = 'rgba(240,163,48,0.35)'; ctx.strokeRect(x + 3.5, y + 3.5, s - 7, s - 7); }
        }));
    };
}
