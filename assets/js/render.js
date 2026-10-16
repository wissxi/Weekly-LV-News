// Шаблоны разделов выпуска. Весь текст берётся из content/case.js.

import { frameHTML } from './frames.js';
import { hanko, roundSeal, signature, silhouette, icons } from './svg.js';
import { skins, vehicles } from '../../content/wiki.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Экранирование + **жирный** и *курсив*. */
export function md(s) {
    return esc(s)
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<em>$2</em>')
        // слова через дефис (Come-A-Lot, S.W.A.T.-группа) не рвём при переносе
        .replace(/[\p{L}\d.]+(?:-[\p{L}\d.]+)+/gu, (w) => `<span class="nw">${w}</span>`);
}

const list = (v) => (Array.isArray(v) ? v : v ? [v] : []);
const paras = (arr) => list(arr).map((p) => `<p>${md(p)}</p>`).join('');
const lowerFirst = (t) => { const s = String(t || ''); return s.charAt(0).toLowerCase() + s.slice(1); };
const longest = (t) => Math.max(...String(t || '').split(/\s+/).map((w) => [...w].length), 1);

export const FACTION_TONE = {
    yakuza: 'yakuza', rusmafia: 'rusmafia', police: 'police', fbi: 'fbi', army: 'army', gov: 'gov', medic: 'medic',
};

const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
/** 14.10.2026 → 14 октября 2026 */
const humanDate = (d) => {
    const m = String(d || '').match(/^(\d{1,2})\.(\d{1,2})(?:\.(\d{4}))?$/);
    return m ? `${+m[1]} ${MONTHS[+m[2] - 1]}${m[3] ? ' ' + m[3] : ''}` : String(d || '');
};

/* ── Общие куски ─────────────────────────────────────────────────────── */

function chapterAttrs(ch) {
    return `id="${esc(ch.id)}" data-chapter data-title="${esc(ch.title)}" data-jp="${esc(ch.kanji || '')}"`;
}

function chapterHead(ch, { intro = true } = {}) {
    return `<header class="chead">
  <div class="chead__row">
    ${ch.kanji ? `<div class="chead__jp" aria-hidden="true" data-reveal>${esc(ch.kanji)}</div>` : '<div></div>'}
    <div>
      <h2 class="chead__title" style="--len:${longest(ch.title)}" data-reveal>${esc(ch.title)}</h2>
      ${intro && ch.intro ? `<div class="chead__intro" data-reveal>${paras(ch.intro)}</div>` : ''}
    </div>
  </div>
</header>`;
}

function castByNick(cast) {
    const m = new Map();
    for (const p of cast) if (p.nick) m.set(p.nick, p);
    return m;
}

function chatLine(l, byNick) {
    const who = esc(l.who || '');
    const t = md(l.text || '');
    const p = byNick.get(l.who);
    const female = p && skins[p.skin]?.gender === 'Женский';
    switch (l.k) {
        case 'me': return `<p class="chat__line chat__line--me"><span class="nick">${who}</span> ${t}</p>`;
        case 'do': return `<p class="chat__line chat__line--do">${t} | <span class="nick">${who}</span></p>`;
        case 'todo': return `<p class="chat__line chat__line--say">«${t}», ${female ? 'сказала' : 'сказал'} <span class="nick">${who}</span>${l.action ? `, <span class="act">${md(l.action)}</span>` : ''}</p>`;
        case 'whisper': return `<p class="chat__line chat__line--whisper"><span class="nick">${who}</span> шепчет: ${t}</p>`;
        case 'sys': return `<p class="chat__line chat__line--sys">${t}</p>`;
        default: return `<p class="chat__line chat__line--say"><span class="nick">${who}</span> говорит: ${t}</p>`;
    }
}

function chat(lines, byNick) {
    if (!lines?.length) return '';
    return `<div class="chat" data-typing role="log" aria-label="Игровой чат">${lines.map((l) => chatLine(l, byNick)).join('')}</div>`;
}

function documentHTML(doc, { kind = 'order', state = 'Saint-Louis', city = 'Las Venturas' } = {}) {
    if (!doc) return '';
    const seal = kind === 'decree'
        ? roundSeal({ top: `ПРАВИТЕЛЬСТВО ШТАТА ${state.toUpperCase()}`, bottom: 'КАНЦЕЛЯРИЯ ГУБЕРНАТОРА', center: 'ГЕРБ', sub: 'ШТАТ ' + state.toUpperCase(), className: 'seal stamp-in' })
        : roundSeal({ top: 'LAS VENTURAS NEWS', bottom: 'ОТДЕЛ КАДРОВ', center: 'LV NEWS', sub: 'ДЛЯ ПРИКАЗОВ', className: 'seal stamp-in' });
    const sig = doc.signature || {};
    return `<article class="doc doc--${kind}" data-reveal>
  <div class="doc__org">${esc(doc.org || '')}</div>
  <div class="doc__rule"></div>
  <h3 class="doc__title">${esc(doc.title || '')}</h3>
  ${doc.subtitle ? `<div class="doc__sub">${esc(doc.subtitle)}</div>` : ''}
  <div class="doc__when"><span>${esc(city)}</span><span>${esc(humanDate(doc.date))}</span></div>
  <div class="doc__body">${paras(doc.body)}</div>
  <div class="doc__sign">
    <div class="role">${esc(sig.role || '')}</div>
    ${signature(sig.name || '')}
    <div class="name">${esc(sig.name || '')}</div>
  </div>
  ${seal}
</article>`;
}

/* ── Шапка, оглавление, интро ────────────────────────────────────────── */

export function topBar(c) {
    return `<header class="bar" id="bar">
  <a class="logo" href="#top" aria-label="${esc(c.meta.paperFull)}, в начало">
    <img class="logo__mark" src="assets/img/logo.svg" alt="" width="19" height="22">
    <span class="logo__word">${esc(c.meta.paper)}</span>
    <span class="logo__sub">${esc(c.meta.rubric)}</span>
  </a>
  <div class="bar__chapter" id="bar-chapter" aria-live="polite"></div>
  <button class="bar__toc" type="button" id="toc-open" aria-haspopup="dialog" aria-controls="toc">${icons.toc}<span>Оглавление</span></button>
</header>
<div class="progress" aria-hidden="true"><div class="progress__fill" id="bar-progress"></div></div>`;
}

export function toc(c) {
    const items = c.chapters.filter((ch) => ch.kanji).map((ch) => `<li><a href="#${esc(ch.id)}" data-toc="${esc(ch.id)}">
      <span class="toc__name">${esc(ch.title)}</span><span class="toc__jp" aria-hidden="true">${esc(ch.kanji)}</span></a></li>`).join('');
    return `<div class="toc" id="toc" role="dialog" aria-modal="true" aria-label="Оглавление">
  <div class="toc__scrim" data-close></div>
  <nav class="toc__panel">
    <button class="toc__close" type="button" data-close aria-label="Закрыть">${icons.close}</button>
    <div class="toc__title">${esc(c.meta.title)}</div>
    <ol class="toc__list">${items}</ol>
  </nav>
</div>`;
}

export function intro(c) {
    return `<div class="intro" id="intro" aria-hidden="true">
  <div class="intro__inner">
    ${hanko('調査', { className: 'intro__seal stamp-intro', title: 'Печать: расследование' })}
    <div class="intro__line">${esc(c.meta.paper)}. ${esc(c.meta.rubric)}</div>
  </div>
</div>`;
}

/* ── Обложка и лид ───────────────────────────────────────────────────── */

export function hero(c) {
    const m = c.meta;
    const title = [...m.title].map((ch) => `<span class="ch">${esc(ch)}</span>`).join('');
    return `<header class="hero" id="top">
  <div class="hero__bg">
    ${frameHTML(c.hero?.frame || 'F01', c.frames, { video: true, eager: true })}
  </div>
  <div class="hero__inner">
    <div>
      <div class="hero__kanji" aria-hidden="true">${esc(m.kanji)}</div>
      <h1 class="hero__title" style="--len:${longest(m.title)}" aria-label="${esc(m.title)}">${title}</h1>
      <p class="hero__deck">${md(m.deck)}</p>
      <p class="hero__by"><b>${esc(m.author.name)}</b>, ${esc(lowerFirst(m.author.role))}<br><span>${esc(humanDate(m.date))}${m.readTime ? `, ${esc(m.readTime)} чтения` : ''}</span></p>
    </div>
  </div>
</header>`;
}

export function lead(c) {
    return `<section class="lead" aria-label="Вступление">
  <div class="wrap--text"><div class="lead__text" data-reveal>${paras(c.lead?.paragraphs)}</div></div>
</section>`;
}

/* ── Глава 1: поручение и увольнение ─────────────────────────────────── */

function briefing(ch, c, ctx) {
    const d = ch.dismissal || {};
    const frame = ch.frame || 'F02';
    const intro = [ch.occasion?.text, ...list(ch.intro)].filter(Boolean);
    return `<section class="chapter" ${chapterAttrs(ch)}>
  <div class="chapter__bg chapter__bg--dim" data-bgstack>
    ${frameHTML(frame, c.frames, { cls: 'is-active' })}
    ${d.frame ? frameHTML(d.frame, c.frames) : ''}
  </div>
  <div class="chapter__fg">
    <div data-bg="${esc(frame)}">${chapterHead({ ...ch, intro })}</div>
    <div class="beat beat--wide" data-bg="${esc(frame)}">${chat(ch.chat, ctx.byNick)}</div>
    ${d.frame || d.chat ? `<div class="beat" data-bg="${esc(d.frame || frame)}" data-focuspull="${esc(d.frame || '')}">
      <div class="card" data-reveal>
        ${d.intro ? `<div class="prose">${paras(d.intro)}</div>` : ''}
        ${d.chat ? `<div class="card__chat">${chat(d.chat, ctx.byNick)}</div>` : ''}
      </div>
    </div>` : ''}
    ${d.document ? `<div class="docwrap" data-bg="${esc(d.frame || frame)}">${documentHTML(d.document, { kind: 'order', state: c.meta.state, city: c.meta.city })}</div>` : ''}
  </div>
</section>`;
}

/* ── Сцены (вход в фракцию) ─────────────────────────────────────────── */

function scenes(ch, c, ctx) {
    const steps = list(ch.steps);
    const frames = [...new Set(steps.map((s) => s.frame).filter(Boolean))];
    const first = frames[0] || '';
    const lb = ch.letterbox;
    return `<section class="chapter" ${chapterAttrs(ch)}>
  <div class="chapter__bg" data-bgstack>
    ${frames.map((f, i) => frameHTML(f, c.frames, { cls: i === 0 ? 'is-active' : '' })).join('')}
  </div>
  <div class="chapter__fg">
    <div data-bg="${esc(first)}">${chapterHead(ch)}</div>
    ${steps.map((s) => `<div class="beat beat--${esc(s.align || 'left')}" data-bg="${esc(s.frame || first)}">
      <div class="card" data-reveal>
        ${s.heading ? `<h3>${md(s.heading)}</h3>` : ''}
        <div class="prose">${paras(s.text)}</div>
        ${s.chat ? `<div class="card__chat">${chat(s.chat, ctx.byNick)}</div>` : ''}
      </div>
    </div>`).join('')}
  </div>
</section>
${lb ? `<section class="letterbox" data-letterbox aria-label="${esc(c.frames?.[lb.frame]?.title || 'Кадр')}">
  <div class="letterbox__stick">
    <div class="letterbox__frame">${frameHTML(lb.frame, c.frames)}</div>
    <div class="letterbox__bars" aria-hidden="true"></div>
    <div class="letterbox__cap"><p>${md(lb.caption || '')}</p></div>
  </div>
</section>` : ''}`;
}

/* ── Фигуранты: линейка + досье ─────────────────────────────────────── */

function lineup(ch, c) {
    const cast = list(c.cast);
    const TOP = 210; // см, верх шкалы
    const ticks = [];
    for (let cm = 100; cm <= 200; cm += 10) {
        const y = 100 - (cm / TOP) * 100;
        const label = cm >= 140 ? `<span>${cm}</span><span>${cm}</span>` : '';
        ticks.push(`<div class="tick${cm % 50 === 0 ? ' major' : ''}" style="top:${y.toFixed(2)}%">${label}</div>`);
    }
    const figs = cast.map((p, i) => {
        const h = Math.min(104, ((p.height || 175) / TOP / 0.92) * 100);
        const tone = FACTION_TONE[p.factionKey] || 'neutral';
        return `<button class="suspect" type="button" data-person="${esc(p.id)}" data-tone="${tone}" aria-label="Досье: ${esc(p.name)}, ${esc(p.role)}">
        <div class="suspect__fig" style="--h:${h.toFixed(1)}%">
          ${frameHTML(p.portrait, c.frames, { tone })}
          ${silhouette()}
        </div>
        <span class="suspect__glow" aria-hidden="true"></span>
        <span class="suspect__plate" aria-hidden="true">${i + 1}</span>
      </button>`;
    }).join('');
    const names = cast.map((p) => `<button type="button" data-person="${esc(p.id)}" data-tone="${FACTION_TONE[p.factionKey] || 'neutral'}"><b>${esc(p.name)}</b><span>${esc(p.faction)}, ${esc(lowerFirst(p.role))}</span></button>`).join('');
    return `<section class="chapter lineup-sec" ${chapterAttrs(ch)}>
  <div class="chapter__fg">${chapterHead(ch)}
    <div class="lineup-scroll" data-reveal>
      <div>
        <div class="lineup" style="--n:${cast.length}">
          <div class="lineup__wall">
            <div class="lineup__chart" aria-hidden="true">${ticks.join('')}</div>
            <div class="lineup__floor" aria-hidden="true"></div>
            <div class="lineup__row" style="--n:${cast.length}">${figs}</div>
          </div>
        </div>
        <div class="lineup__names" style="--n:${cast.length}">${names}</div>
      </div>
    </div>
    <p class="lineup__hint">Нажмите на человека, чтобы открыть досье</p>
  </div>
</section>`;
}

export function dossierShell() {
    return `<div class="dossier" id="dossier" role="dialog" aria-modal="true" aria-labelledby="dossier-name">
  <div class="dossier__scrim" data-close></div>
  <article class="dossier__card" data-tone="neutral">
    <button class="dossier__close" type="button" data-close aria-label="Закрыть досье">${icons.close}</button>
    <div class="dossier__media"></div>
    <div class="dossier__body"></div>
  </article>
</div>`;
}

export function dossierContent(p, c) {
    const tone = FACTION_TONE[p.factionKey] || 'neutral';
    const s = skins[p.skin];
    const v = vehicles[p.vehicle];
    const nick = p.nick && p.nick !== '—' ? p.nick : null;
    return {
        tone,
        media: `<div class="viewer" data-viewer data-skin="${esc(p.skin)}" data-car="${esc(p.vehicle)}">
          ${frameHTML(p.portrait, c.frames, { tone, eager: true })}${silhouette()}
          <div class="viewer__tabs" role="group" aria-label="Модель">
            <button type="button" data-model="skin" aria-pressed="true">Скин</button>
            <button type="button" data-model="car" aria-pressed="false">Машина</button>
          </div>
          <p class="viewer__hint">Модели из клиента Evolve RP. Потяните, чтобы повернуть</p>
        </div>`,
        body: `<div class="dossier__faction"><span class="dot"></span>${esc(p.faction)}</div>
      <h3 class="dossier__name" id="dossier-name">${esc(p.name)}</h3>
      <div class="dossier__nick">${nick ? esc(nick) + ', ' : 'Имя не раскрывается, '}рост ${esc(p.height || '?')} см</div>
      <div class="dossier__role">${md(p.role)}</div>
      <div class="dossier__bio">${paras(p.bio)}</div>
      ${p.detail ? `<div class="dossier__detail">${md(p.detail)}</div>` : ''}
      <div class="wiki-chips">
        ${s ? `<div class="wiki-chip"><img src="assets/img/skins/${esc(p.skin)}.png" alt="" width="26" height="72"><div><span>Скин в игре</span><b>${esc(s.name)}</b><small>ID ${esc(p.skin)}</small></div></div>` : ''}
        ${v ? `<div class="wiki-chip"><img class="veh" src="assets/img/vehicles/${esc(p.vehicle)}.png" alt="" width="72" height="47"><div><span>Машина</span><b>${esc(v.name)}</b><small>${esc(v.speed || '')}</small></div></div>` : ''}
      </div>`,
    };
}

/* ── Хроника с картой ────────────────────────────────────────────────── */

const LEGEND = [
    ['yakuza', 'Yakuza'], ['rusmafia', 'Русская мафия'], ['third', 'Другие группировки'],
    ['police', 'LVPD и S.W.A.T.', true], ['fbi', 'FBI', true], ['army', 'LV Army', true], ['medic', 'Medics', true],
];

function dayTone(d) {
    if (d.state?.emergency) return 'emergency';
    const t = { F06: 'rusmafia', F07: 'medic', F08: 'yakuza', F09: 'police', F10: 'fbi', F11: 'army', F12: 'gov', F13: 'emergency' }[d.frame];
    return t || 'yakuza';
}

function chronicle(ch, c) {
    const days = list(ch.days);
    return `<section class="chapter chron" ${chapterAttrs(ch)}>
  <div class="chron__stage" aria-hidden="true">
    <div class="chron__map" id="warmap"></div>
    <div class="chron__hud">
      <div class="chron__caption" id="map-caption"><i></i><span>${esc(days[0]?.state?.caption || '')}</span></div>
      <div class="legend">${LEGEND.map(([k, n, unit]) => `<span data-tone="${k}"${unit ? ' class="is-unit"' : ''}>${esc(n)}</span>`).join('')}</div>
    </div>
  </div>
  <div class="chron__days">
    <div class="chron__intro">${chapterHead(ch, { intro: false })}
      ${ch.intro ? `<div class="card" data-reveal><div class="prose">${paras(ch.intro)}</div></div>` : ''}
    </div>
    ${days.map((d, i) => `<article class="day" data-day="${i}" data-tone="${dayTone(d)}">
      <div class="card day__card${d.frame ? '' : ' day__card--plain'}" data-reveal>
        ${d.frame ? `<div class="day__media">${frameHTML(d.frame, c.frames, { tone: dayTone(d) })}</div>` : ''}
        <div class="day__body">
          <div class="day__date"><b>${esc(d.date)}</b><span>${esc(d.weekday || '')}${d.time ? ', ' + esc(d.time) : ''}</span></div>
          <h3 class="day__title">${md(d.title)}</h3>
          <div class="day__text">${paras(d.text)}</div>
        </div>
      </div>
    </article>`).join('')}
  </div>
</section>`;
}

/* ── Цитата ──────────────────────────────────────────────────────────── */

function quote(ch, c) {
    return `<section class="quote" id="${esc(ch.id)}" aria-label="Цитата">
  ${frameHTML(ch.frame, c.frames)}
  <blockquote data-reveal>
    <p>${md(ch.text)}</p>
    <footer><b>${esc(ch.who || '')}</b>${ch.role ? `, ${esc(ch.role)}` : ''}</footer>
  </blockquote>
</section>`;
}

/* ── Улики ───────────────────────────────────────────────────────────── */

function evidence(ch, c) {
    const spots = list(ch.spotlights);
    return `<section class="chapter" ${chapterAttrs(ch)}>
  <div class="chapter__fg">${chapterHead(ch)}</div>
  ${spots.map((s) => `<section class="spot" data-spot aria-label="${esc(s.title)}">
    <div class="spot__media" data-spot-media>
      ${frameHTML(s.frame, c.frames, { tone: 'fbi' })}
      ${list(s.hotspots).map((h, i) => `<button class="hotspot" type="button" data-hs="${i}" style="--x:${+h.x || 0.5};--y:${+h.y || 0.5}" data-x="${+h.x || 0.5}" data-y="${+h.y || 0.5}" aria-label="Улика ${i + 1}: ${esc(h.label)}">
        <span class="hotspot__tent">${i + 1}</span>
        <span class="hotspot__tip" role="tooltip"><b>${esc(h.label)}</b>${md(h.text)}</span>
      </button>`).join('')}
    </div>
    <div class="spot__head"><h3>${md(s.title)}</h3>${s.caption ? `<p>${md(s.caption)}</p>` : ''}</div>
    <ol class="spot__list" style="--n:${list(s.hotspots).length}">${list(s.hotspots).map((h, i) => `<li data-hs="${i}" tabindex="0"><span>${i + 1}</span><div><b>${esc(h.label)}</b><span class="hs-text">${md(h.text)}</span></div></li>`).join('')}</ol>
  </section>`).join('')}
</section>`;
}

/* ── Чрезвычайное положение ─────────────────────────────────────────── */

function decree(ch, c) {
    const words = ['Чрезвычайное положение', `Штат ${c.meta.state}`, 'Комендантский час с 23:00 до 06:00', 'Блокпосты LV Army'];
    const run = words.map((w) => `<span>${esc(w)}</span>`).join('');
    return `<section class="chapter emerg" ${chapterAttrs(ch)} data-tone="emergency">
  <div class="chapter__bg" data-bgstack>${frameHTML(ch.frame || 'F13', c.frames, { cls: 'is-active', tone: 'emergency' })}</div>
  <div class="chapter__fg">
    <div class="ticker" aria-hidden="true"><div class="ticker__track">${run}${run}${run}${run}</div></div>
    ${chapterHead(ch)}
    ${ch.alert || ch.text ? `<div class="beat beat--short beat--right"><div class="card alert-card" data-reveal>
      ${ch.alert ? `<h3>${md(ch.alert)}</h3>` : ''}
      <div class="prose">${paras(ch.text)}</div>
    </div></div>` : ''}
  </div>
</section>
<section class="decree-sec wrap" aria-label="Указ губернатора">
  ${ch.press ? `<figure class="wideframe" data-reveal>${frameHTML(ch.press.frame, c.frames, { tone: 'gov' })}<figcaption>${md(ch.press.caption || '')}</figcaption></figure>` : ''}
  <div class="docwrap">${documentHTML(ch.document, { kind: 'decree', state: c.meta.state, city: c.meta.city })}</div>
</section>`;
}

/* ── Интервью ────────────────────────────────────────────────────────── */

function interview(ch, c) {
    const p = list(c.cast).find((x) => x.id === ch.with) || {};
    return `<section class="chapter" ${chapterAttrs(ch)}>
  <div class="chapter__bg chapter__bg--dim" data-bgstack>${frameHTML(ch.frame || 'F14', c.frames, { cls: 'is-active', tone: 'gov' })}</div>
  <div class="chapter__fg">
    ${chapterHead(ch)}
    <div class="iv">
      <aside class="iv__who" data-reveal>
        <div class="iv__portrait">${p.portrait ? frameHTML(p.portrait, c.frames, { tone: 'gov' }) : ''}${silhouette()}</div>
        <div>
          <h3>${esc(p.name || '')}</h3>
          <p>${esc(p.role || '')}</p>
          <p class="iv__where">${esc(ch.place || '')}${ch.time ? `<br>${esc(ch.time)}` : ''}</p>
        </div>
      </aside>
      <div class="card" data-reveal>
        <div class="qa">${list(ch.qa).map((x) => `<div class="qa__item"><p class="qa__q">${md(x.q)}</p><p class="qa__a">${md(x.a)}</p></div>`).join('')}</div>
        ${list(ch.requests).length ? `<div class="requests">${list(ch.requests).map((r) => `<div class="request">
          <h4>Ответ: ${esc(r.to)}</h4>
          <p>${md(r.answer || '')}</p>
        </div>`).join('')}</div>` : ''}
      </div>
    </div>
  </div>
</section>`;
}

/* ── Возвращение ─────────────────────────────────────────────────────── */

function ret(ch, c, ctx) {
    const reg = ch.registry;
    return `<section class="chapter" ${chapterAttrs(ch)}>
  <div class="chapter__bg" data-bgstack>${frameHTML(ch.frame || 'F15', c.frames, { cls: 'is-active' })}</div>
  <div class="chapter__fg">
    ${chapterHead(ch)}
    <div class="beat beat--right"><div class="card" data-reveal>
      <div class="prose">${paras(ch.text)}</div>
      ${ch.chat ? `<div class="card__chat">${chat(ch.chat, ctx.byNick)}</div>` : ''}
    </div></div>
    ${reg ? `<div class="docwrap"><div class="ledger" data-reveal>
      <h3>${esc(reg.title)}</h3>
      <table>
        <thead><tr><th>Дата</th><th>Сотрудник</th><th>Перемещение</th><th>Основание</th><th>Внёс</th></tr></thead>
        <tbody>${list(reg.rows).map((r) => `<tr><td>${esc(r.date)}</td><td>${esc(r.name)}</td><td>${md(r.action)}</td><td>${esc(r.basis || '')}</td><td>${esc(r.by || '')}</td></tr>`).join('')}</tbody>
      </table>
      ${roundSeal({ top: 'LAS VENTURAS NEWS', bottom: 'ОТДЕЛ КАДРОВ', center: 'LV NEWS', sub: 'РЕЕСТР', className: 'seal stamp-in' })}
    </div></div>` : ''}
  </div>
</section>`;
}

/* ── Итог ────────────────────────────────────────────────────────────── */

function verdict(ch, c) {
    const st = ch.status || {};
    return `<section class="chapter" ${chapterAttrs(ch)}>
  <div class="chapter__bg chapter__bg--dim" data-bgstack>${frameHTML(ch.frame || 'F16', c.frames, { cls: 'is-active' })}</div>
  <div class="chapter__fg">
    ${chapterHead(ch)}
    <div class="verdict">
      ${ch.summary ? `<div class="card verdict__summary" data-reveal><div class="prose">${paras(ch.summary)}</div></div>` : ''}
      <div class="verdict__status" data-reveal>
        ${hanko('未決', { className: 'bigseal stamp-in', title: 'Печать: дело не закрыто' })}
        <div><h3>${esc(st.label || '')}</h3><p>${md(st.note || '')}</p></div>
      </div>
      ${ch.closing ? `<div class="closing wrap--text" data-reveal>${paras(ch.closing)}
        <div class="signoff">${signature(c.meta.author.name)}<div><b>${esc(c.meta.author.name)}</b><span>${esc(c.meta.author.role)}</span></div></div>
      </div>` : ''}
    </div>
  </div>
</section>`;
}

export function footer(c) {
    return `<footer class="foot">
  <div class="foot__inner">
    <div>
      <a class="logo" href="#top"><img class="logo__mark" src="assets/img/logo.svg" alt="" width="19" height="22"><span class="logo__word">${esc(c.meta.paper)}</span></a>
      <p>«${esc(c.meta.title)}», ${esc(lowerFirst(c.meta.rubric))} ${esc(c.meta.issue)}, ${esc(humanDate(c.meta.date))}. Текст и расследование: ${esc(c.meta.author.name)}, ${esc(lowerFirst(c.meta.author.role))}. Поручение: ${esc(c.meta.director.name)}, ${esc(lowerFirst(c.meta.director.role))}.</p>
      <p>Все события, персонажи и организации являются частью ролевой игры на сервере Evolve RP. Совпадения с реальными людьми случайны.</p>
    </div>
    <button class="foot__top" type="button" id="to-top">${icons.up} Наверх</button>
  </div>
</footer>`;
}

/* ── Сборка ──────────────────────────────────────────────────────────── */

const RENDERERS = { briefing, scenes, cast: lineup, chronicle, quote, evidence, decree, interview, return: ret, verdict };

export function renderPage(c) {
    const ctx = { byNick: castByNick(list(c.cast)) };
    const chapters = list(c.chapters).map((ch) => {
        const fn = RENDERERS[ch.type];
        if (!fn) { console.warn('Неизвестный тип главы:', ch.type); return ''; }
        return fn(ch, c, ctx);
    }).join('\n');
    return `${topBar(c)}${toc(c)}
<main id="main">
${hero(c)}
${lead(c)}
${chapters}
</main>
${footer(c)}
${dossierShell()}`;
}
