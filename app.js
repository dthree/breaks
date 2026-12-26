const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const json = id => { const e = document.getElementById(id); return e && JSON.parse(e.textContent); };
const home = document.body.classList.contains('is-home');

/* ---------- filters ---------- */
const side = $('.side'), sc = $('.side-s'), boxes = $$('.t input');
const fade = () => { sc.style.setProperty('--a', Math.min(24, sc.scrollTop) + 'px'); sc.style.setProperty('--b', Math.max(0, Math.min(36, sc.scrollHeight - sc.clientHeight - sc.scrollTop)) + 'px'); };
sc.addEventListener('scroll', fade, {passive: true}); addEventListener('resize', fade);
const store = {get: () => { try { return JSON.parse(sessionStorage.ua || '{}'); } catch { return {}; } }, set: v => { try { sessionStorage.ua = JSON.stringify({...store.get(), ...v}); } catch {} }};
$$('.side .g').forEach(g => {
  const b = $('.gt', g), saved = store.get().open?.[g.dataset.g];
  const set = o => { g.toggleAttribute('data-open', o); b.setAttribute('aria-expanded', o); };
  if (saved != null) set(saved);
  b.onclick = () => { const o = !g.hasAttribute('data-open'); set(o); store.set({open: {...store.get().open, [g.dataset.g]: o}}); fade(); };
  const m = $('.more', g); if (m) m.onclick = () => { const a = g.toggleAttribute('data-all'); m.textContent = a ? 'Show fewer' : `Show all ${m.dataset.n}`; fade(); };
  $('.rs', g).onclick = () => { $$('input', g).forEach(i => i.checked = false); changed(); };
});
const picked = () => boxes.filter(b => b.checked).map(b => b.value);
const openSheet = o => { document.documentElement.classList.toggle('filtering', o); document.body.classList.toggle('filtering', o); fade(); };
$('[data-open-filters]').onclick = () => openSheet(true);
$$('[data-close]').forEach(b => b.onclick = () => { openSheet(false); if (!home && b.dataset.show != null && picked().length) go(); });
$$('[data-clear]').forEach(b => b.onclick = () => { boxes.forEach(i => i.checked = false); if (q) { q.value = ''; } changed(); });
const q = $('.search input'), top_ = $('.top');
$('[data-search]').onclick = () => { top_.classList.add('find'); q.focus(); };
q.onblur = () => setTimeout(() => top_.classList.remove('find'), 120);
addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); if (innerWidth < 900) top_.classList.add('find'); q.focus(); } if (e.key === 'Escape') escape(e); });
// Escape closes whatever is open. With nothing open on a subject's page, it goes back to the list as it was left.
const escape = e => {
  if ($('dialog[open]')) return;
  if (document.body.classList.contains('filtering')) return openSheet(false);
  if (document.activeElement === q) return q.blur();
  if (home || e.repeat) return;
  const from = document.referrer && new URL(document.referrer);
  if (from && from.origin === location.origin && from.pathname === '/' && history.length > 1) history.back(); else location.href = store.get().list || '/';
};
const query = () => { const u = new URLSearchParams(), t = picked(); if (t.length) u.set('t', t.join(',')); if (q.value.trim()) u.set('q', q.value.trim()); const s = $('#sort')?.value; if (s) u.set('sort', s); const x = u.toString().replaceAll('%2C', ','); return x ? '/?' + x : '/'; };
const go = () => location.href = query();
let changed = () => { if (innerWidth >= 900) go(); };
boxes.forEach(b => b.onchange = () => changed());

if (home) {
  const ix = json('ix'), grid = $('#grid'), cards = Object.fromEntries($$('.card', grid).map(c => [c.dataset.slug, c])), sort = $('#sort'), T = ix.tags;
  const ca = Object.fromEntries(Object.entries(cards).map(([k, c]) => [k, $('.ca', c).innerHTML]));
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
  const low = s => s[0].toLowerCase() + s.slice(1), up = s => s[0].toUpperCase() + s.slice(1);
  const words = (t, term, n) => {
    const base = {h: 'Unfair advantages behind successes in tech', p: `How ${ix.pages.length} people and companies got their big break, and how they used it.`};
    if (term) return {h: `Results for “${term}”`, p: `${n} ${n === 1 ? 'person or company' : 'people and companies'}.`};
    if (!t.length) return base;
    const types = t.filter(x => T[x].g === 'type'), rest = t.filter(x => T[x].g !== 'type');
    const who = types.length ? T[types[0]].plural + (types.length > 1 ? ' who are also ' + list(types.slice(1).map(x => T[x].plural)) : '') : 'people and companies';
    // A reused advantage is a cause here. Keep the direction of the relationship,
    // and don't turn someone else's account into a claim about the subject.
    if (rest.some(x => T[x].via || T[x].indirect && rest.length > 1)) {
      return {h: up(who) + ' matching ' + list(rest.map(x => '“' + T[x].n + '”'))};
    }
    const h = rest.length ? up(who) + ' that ' + list(rest.map(x => T[x].did)) : up('unfair advantages for ' + who);
    return {h: t.length > 4 ? `${n} ${n === 1 ? 'person or company' : 'people and companies'}` : h};
  };
  const intro = (t, hits) => {
    if (hits.length < 4) return `${hits.length} of ${ix.pages.length} here.`;
    const c = {}; hits.forEach(p => p.t.forEach(x => { if (T[x]?.g === 'advantage' && !t.includes(x)) c[x] = (c[x] || 0) + 1; }));
    const top = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 2).filter(x => x[1] > 1);
    const one = t.length === 1 && T[t[0]].means ? T[t[0]].means + ' ' : '';
    return one + (top.length ? `Of these ${hits.length}, ${list(top.map(([k, n]) => `${n} ${T[k].did}`))}.` : one ? '' : `${hits.length} of ${ix.pages.length} here.`);
  };
  const render = () => {
    const t = picked(), term = q.value.trim().toLowerCase(), s = sort.value;
    const hits = ix.pages.filter(p => t.every(x => p.t.includes(x)) && term.split(/\s+/).every(w => p.x.includes(w)));
    const show = new Set(hits.map(p => p.s));
    [...ix.pages].sort((a, b) => s === 'az' ? a.n.localeCompare(b.n) : s ? (b.r?.[s] ?? -1) - (a.r?.[s] ?? -1) : a.i - b.i).forEach(p => {
      const c = cards[p.s]; c.hidden = !show.has(p.s); grid.append(c);
      const r = s && s !== 'az' && p.r; $('.ca', c).innerHTML = r ? `<span class="cr">${ix.rate[s]} ${p.r[s]}<i><b style="width:${p.r[s]}%"></b></i></span>` : ca[p.s];
    });
    boxes.forEach(b => { const n = hits.filter(p => p.t.includes(b.value)).length, l = b.closest('.t'); $('em', l).textContent = n; l.classList.toggle('off', !n && !b.checked); b.disabled = !n && !b.checked; });
    $$('.side .g').forEach(g => { const on = !!$('input:checked', g); g.toggleAttribute('data-picked', on); $('.rs', g).hidden = !on; if (on) g.setAttribute('data-open', ''); });
    const w = words(t, q.value.trim(), hits.length); $('#lt').textContent = w.h; $('#li').textContent = w.p ?? intro(t, hits);
    document.title = t.length || term ? `${w.h} | Unfair Advantage` : 'Unfair Advantage';
    $$('[data-clear]').forEach(b => b.hidden = b.classList.contains('txt') && !t.length && !term);
    $('#none').hidden = hits.length > 0; $('#none').textContent = term ? `Nothing found for “${q.value.trim()}”.` : '';
    $('[data-show]').textContent = `Show ${hits.length}`; $('.fb span').textContent = t.length ? `Filter (${t.length})` : 'Filter'; fade(); store.set({list: query()});
  };
  const load = () => { const u = new URLSearchParams(location.search), t = (u.get('t') || '').split(','); boxes.forEach(b => b.checked = t.includes(b.value)); q.value = u.get('q') || ''; sort.value = u.get('sort') || ''; if (sort.selectedIndex < 0) sort.value = ''; render(); };
  changed = () => { history.pushState(null, '', query()); render(); if (scrollY > 0 && innerWidth >= 900) scrollTo(0, 0); };
  sort.onchange = changed; let tm; q.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { history.replaceState(null, '', query()); render(); }, 60); };
  $('.search').onsubmit = e => { e.preventDefault(); q.blur(); };
  addEventListener('popstate', load); load();
} else $('[data-show]').textContent = 'Show';
fade();

/* ---------- sources, pictures ---------- */
document.addEventListener('click', e => {
  const s = e.target.closest('.src[aria-controls],.allsrc'); if (s) { const l = document.getElementById(s.getAttribute('aria-controls')); l.hidden = !l.hidden; s.setAttribute('aria-expanded', !l.hidden); }
  const v = e.target.closest('[data-view]'); if (v) view(v);
});
const dlg = $('.view');
function view(b) {
  const y = b.dataset.video?.match(/(?:v=|shorts\/|youtu\.be\/)([\w-]{11})/), box = $('div', dlg);
  dlg.classList.toggle('up', !!y && /shorts/.test(b.dataset.video)); box.replaceChildren();
  if (y) { const f = document.createElement('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${y[1]}?autoplay=1`; f.allow = 'autoplay; fullscreen'; f.title = b.dataset.cap; box.append(f); }
  else { const i = new Image(); i.src = b.dataset.view; i.alt = ''; box.append(i); }
  $('p', dlg).textContent = b.dataset.cap; dlg.showModal();
}
if (dlg) { $('[data-close-view]').onclick = () => dlg.close(); dlg.onclick = e => { if (e.target === dlg) dlg.close(); }; dlg.onclose = () => $('div', dlg).replaceChildren(); }
const th = $$('.th button'), hs = $$('.hs');
th.forEach((b, i) => b.onclick = () => { hs.forEach((h, j) => h.hidden = i !== j); th.forEach((x, j) => x.setAttribute('aria-pressed', i === j)); });

/* ---------- timeline ---------- */
// Each moment opens under its own title. Its address is the page's plus #its-id. Opening one leaves the others as they are.
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
// Closing a moment near the end of a short page would pull the page up. This keeps its length until the reader scrolls back.
const page = $('.main'); let held = 0;
const hold = h => { held = h; page.style.minHeight = h ? h + 'px' : ''; }, reach = () => Math.ceil(innerHeight - page.getBoundingClientRect().top);
addEventListener('scroll', () => { if (held) { const h = reach(); if (h < held) hold(h < 900 ? 0 : h); } }, {passive: true});
const flip = (m, open, quick) => {
  const b = $('.mr[aria-expanded]', m), x = $('.mx', m); if (!b || (b.getAttribute('aria-expanded') === 'true') === open) return;
  const y = b.getBoundingClientRect().top, was = x.offsetHeight; x.getAnimations().forEach(a => a.cancel());
  b.setAttribute('aria-expanded', open); if (open) x.removeAttribute('hidden'); else hold(reach());
  const shut = () => { if (b.getAttribute('aria-expanded') === 'false') { x.setAttribute('hidden', 'until-found'); x.style.overflow = ''; } };
  if (quick || calm()) { if (!open) shut(); }
  else {
    const h = open ? x.offsetHeight : was; x.style.overflow = 'clip';
    const a = x.animate([{height: '0px', opacity: 0}, {height: h + 'px', opacity: 1}], {duration: 140, easing: 'ease-out', direction: open ? 'normal' : 'reverse', fill: 'both'});
    a.onfinish = () => { if (open) x.style.overflow = ''; else shut(); a.cancel(); };
  }
  // The row that was clicked stays under the pointer.
  const d = b.getBoundingClientRect().top - y; if (d) scrollBy({top: d, behavior: 'instant'});
};
const address = id => history.replaceState(history.state, '', location.pathname + location.search + (id ? '#' + id : ''));
$$('.m').forEach(m => {
  const b = $('.mr[aria-expanded]', m); if (!b) return;
  b.onclick = () => { const o = b.getAttribute('aria-expanded') !== 'true'; flip(m, o); if (o) address(m.id); else if (location.hash === '#' + m.id) address(''); };
  $('.mx', m).addEventListener('beforematch', () => flip(m, true, true));
});
// Opens a moment and brings it into view, moving the page only as far as it has to.
const jump = (id, quick) => {
  const m = document.getElementById(id); if (!m?.classList.contains('m')) return;
  flip(m, true, true); address(id);
  const r = m.getBoundingClientRect(), top = 68, over = r.bottom - innerHeight + 24;
  const by = r.top < top ? r.top - top : over > 0 ? Math.min(over, r.top - top) : 0;
  if (by) scrollBy({top: by, behavior: quick || calm() ? 'instant' : 'smooth'});
  m.classList.add('hit'); setTimeout(() => m.classList.remove('hit'), 1200);
};
// The steps under the question: pointing at one lights up its break on the graph and in the timeline.
$$('[data-step]').forEach(a => {
  const lit = on => { document.getElementById(a.dataset.step).classList.toggle('lit', on); dispatchEvent(new CustomEvent('step', {detail: on ? a.dataset.step : ''})); };
  a.onpointerenter = e => { if (e.pointerType === 'mouse') lit(true); }; a.onpointerleave = () => lit(false); a.onfocus = () => { if (a.matches(':focus-visible')) lit(true); }; a.onblur = () => lit(false);
  a.onclick = e => { e.preventDefault(); lit(false); jump(a.dataset.step); if (!e.detail) $('button.mr', document.getElementById(a.dataset.step))?.focus({preventScroll: true}); };
});
const land = () => { const id = decodeURIComponent(location.hash.slice(1)); if (id) jump(id, true); };
addEventListener('hashchange', land); if (location.hash) { land(); addEventListener('load', land); }

/* ---------- tooltips ---------- */
// One tooltip for the whole site. An element gets it from data-tip (plain text) or a .tip property (markup).
const tip = document.createElement('div'); tip.className = 'fl tip'; tip.hidden = true; document.body.append(tip);
let tipFor = null, tipWait = 0;
const tipOff = () => { clearTimeout(tipWait); tipFor = null; tip.hidden = true; };
const tipOn = b => {
  // An open dialog covers everything outside it, so the tooltip goes inside.
  (b.closest('dialog') || document.body).append(tip);
  tipFor = b; tip.innerHTML = b.tip || html(b.dataset.tip); tip.hidden = false;
  const r = b.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
  const x = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - 8 - w), above = r.top - h - 8 >= 60;
  tip.style.transform = `translate(${Math.round(x)}px,${Math.round(above ? r.top - h - 8 : r.bottom + 8)}px)`;
};
const tipped = t => { while (t && t !== document.body && !(t.tip || t.dataset?.tip)) t = t.parentElement; return t && t !== document.body ? t : null; };
document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = tipped(e.target); if (b === tipFor) return; const quick = !tip.hidden; tipOff(); if (b) { tipFor = b; tipWait = setTimeout(() => tipOn(b), quick ? 0 : 120); } });
document.addEventListener('focusin', e => { const b = tipped(e.target); if (b && document.documentElement.classList.contains('kb')) tipOn(b); });
document.addEventListener('focusout', tipOff); document.addEventListener('pointerdown', tipOff); addEventListener('scroll', tipOff, {passive: true});

/* ---------- chart ---------- */
// Icons are Lucide outlines (ISC licence, lucide.dev), from app/icons.json.
const ICON = json('cd')?.icons || {}, NAME = json('cd')?.names || {};
const DAY = 864e5, YR = 365.25 * DAY, M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const D = s => { const p = String(s).split('-').map(Number); return Date.UTC(p[0], p[1] ? p[1] - 1 : 0, p[2] || 1); };
const when = s => { const p = s.split('-'); return (p[1] ? M[p[1] - 1] + ' ' : '') + (p[2] ? +p[2] + ', ' : '') + p[0]; };
const num = (v, s) => {
  const r = (x, d) => (+x.toFixed(d)).toLocaleString('en-US');
  const n = v >= 1e9 ? r(v / 1e9, 1) + ' billion' : v >= 1e6 ? r(v / 1e6, 1) + ' million' : v >= 1e4 && !s.prefix ? r(v / 1e3, v < 1e5 ? 1 : 0) + 'K' : v.toLocaleString('en-US');
  return (s.prefix || '') + n + (s.suffix || '');
};
const full = (v, s) => (s.prefix || '') + v.toLocaleString('en-US') + (s.suffix || '');
const html = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const curly = s => html(s.replace(/(^|[\s(])"/g, '$1“').replace(/"/g, '”').replace(/'/g, '’'));
const ic = (k, on, s = 14) => `<svg class="ic${on ? ' on' : ''}" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${ICON[k || 'dot']}</svg>`;
// A moment on the graph: its tag, what kind it was, when it happened, and what it was.
const about = e => `<div class="kh">${e.nth ? `<i class="nb2">${e.nth}</i>` : `${ic(e.type, true)}${e.type ? `<b>${html(NAME[e.type])}</b>` : ''}`}<time>${when(e.date)}</time></div>${e.nth && e.type ? `<em>${html(NAME[e.type])}</em>` : ''}<p class="tt">${curly(e.title)}</p>${e.event ? `<p>${curly(e.event)}</p>` : ''}`;
// A line whose number means nothing by itself, like Google's 0 to 100. Its values are rounded, so a change has to survive the rounding.
const bare = s => s.unit === 'popularity';
const times = (a, b, span) => {
  const up = b > a, n = Math.round(up ? b / a : a / b), sure = up ? (b - .5) / (a + .5) : (a - .5) / (b + .5);
  if (!(a > 0 && b > 0 && n > 1 && sure >= 1.5)) return '';
  return up ? `about ${n === 2 ? 'doubled' : n === 3 ? 'tripled' : n + ' times as popular'} in ${span}` : `down to about ${n === 2 ? 'half' : n === 3 ? 'a third' : 'a ' + n + 'th'} in ${span}`;
};
const later = d => d < 1.5 ? 'a day' : d < 6.5 ? `${Math.round(d)} days` : d < 10.5 ? 'a week' : d < 24 ? `${Math.round(d / 7)} weeks` : d < 45 ? 'a month' : d < 330 ? `${Math.round(d / 30.4)} months` : d < 550 ? 'a year' : `${Math.round(d / 365)} years`;
const el = $('[data-chart]'), data = json('cd');
if (el && data?.series.length) chart(el, data);

function chart(el, o) {
  const ev = o.moments.map(e => ({...e, t: D(e.date)})), main = Math.max(0, ev.findIndex(e => e.main)), tens = o.scale === 'tens', named = ev.some(e => e.nth);
  const range = s => { if (bare(s)) return ''; const a = s.points[0].v, z = s.points.at(-1).v, m = Math.max(...s.points.map(p => p.v)); if (s.total && !s.fromBreak) return `${num(0, s)} to ${num(z, s)}`; return m >= 1.5 * z ? `peaked at ${num(m, s)}` : `${num(a, s)} to ${num(z, s)}`; };
  el.innerHTML = `<div class="lg">${o.series.map((s, i) => `<span><i class="k${i}${s.dots ? ' do' : ''}"></i>${curly(s.label)} <b>${range(s)}</b></span>`).join('')}<button type="button" class="src" aria-expanded="false">Numbers</button></div><div class="pw"></div><div class="ntw" hidden>${o.series.filter(s => s.note).map(s => `<p class="nn"><b>${curly(s.label)}</b> ${curly(s.note)}</p>`).join('')}<table class="nt"><thead><tr><th>Date<th>What<th>Number<th>Source</thead><tbody>${o.series.flatMap(s => s.points.map(p => `<tr><td>${when(p.d)}<td>${curly(s.label)}<td>${s.total ? p.add == null ? 'Never made public' : full(p.add, s) + (p.v === p.add ? '' : `, ${full(p.v, s)} in all`) : full(p.v, s)}<td><a href="${html(p.u)}" target="_blank" rel="noopener">${curly(p.t)}</a>`)).join('')}</table></div>`;
  const pw = $('.pw', el), tg = $('.src', el), tb = $('.ntw', el);
  tg.onclick = () => { tb.hidden = !tb.hidden; tg.setAttribute('aria-expanded', !tb.hidden); };
  // From the top down: the break names, the icons, then the lines. Each has its own row, so nothing can sit on top of a name.
  // When the first observation came later, a small bracket outside the plot
  // spans just those two dates. Its height encodes no value.
  const starts = o.series.flatMap((s, k) => {
    const e = ev.findIndex(m => m.nth && m.date === s.fromBreak);
    return e < 0 ? [] : [{k, e}];
  });
  let NAMES = 0, ICONS, STEM, TOP, leaders = [];
  let act = main, xs = [], pos = [], names = [], W = 0, lines = [], dots = [], guide, fl, xOf, tOf, cut, t0, t1, bot;
  const pen = document.createElement('canvas').getContext('2d'), wide = (t, px) => { pen.font = `650 ${px}px "Hanken Grotesk",system-ui,sans-serif`; return pen.measureText(t).width; };
  // Moves things apart just enough to keep them in order, clear of each other and inside the graph, as near as possible to where they belong.
  const spread = (at, w, gap) => {
    const off = []; w.forEach((x, i) => off.push(i ? off[i - 1] + (w[i - 1] + x) / 2 + gap : 0));
    const g = []; at.forEach((x, i) => { g.push({s: x - off[i], n: 1}); while (g.length > 1 && g.at(-2).s / g.at(-2).n > g.at(-1).s / g.at(-1).n) { const b = g.pop(), a = g.at(-1); a.s += b.s; a.n += b.n; } });
    const lo = w[0] / 2, hi = W - w.at(-1) / 2 - off.at(-1); return g.flatMap(b => Array(b.n).fill(Math.max(lo, Math.min(hi, b.s / b.n)))).map((y, i) => y + off[i]);
  };

  function draw() {
    W = Math.floor(el.clientWidth); if (!W) return;
    const phone = W < 500, plotH = phone ? 96 : 104;
    // Break names are never cut. When they can't all fit in one row, they take two.
    const br = ev.map((e, i) => i).filter(i => ev[i].nth), size = (p, f, g, of = br) => { const w = of.map(i => wide(ev[i].nth, f) + 2 * p); return {w, f, p, g, of, all: w.reduce((n, v) => n + v + g, -g)}; };
    const SIZES = [[8, 12, 6], [5, 11.5, 4], [4, 10.5, 3]], fit = of => SIZES.map(z => size(...z, of)).find(q => q.all <= W), single = fit(br);
    const nameRows = !named ? [] : single ? [single] : [0, 1].map(r => br.filter((_, k) => k % 2 === r)).map(of => fit(of) || size(3, 9.5, 2, of));
    NAMES = nameRows.length ? nameRows.length * 22 - 2 : 0; ICONS = NAMES + (named ? 14 : 11); STEM = ICONS + 11; const rail = STEM + 8;
    TOP = rail + 22 * starts.length;
    const yb = TOP + plotH, H = yb + 20;
    // Each unit has a range of its own, so followers never flatten dollars. On the tens scale every step up is ten times the last, and a zero sits on the bottom line.
    const unit = r => r.unit || r.label, span = {}; o.series.forEach(r => { (span[unit(r)] ||= {v: []}).v.push(...r.points.map(p => p.v)); });
    // Each further unit tops out a little lower, so two lines never end on the same spot.
    Object.values(span).forEach((u, k) => u.top = plotH - 8 - 11 * k);
    for (const u of Object.values(span)) { const l = Math.log10(Math.min(...u.v.filter(v => v > 0))); u.max = Math.max(...u.v); u.lo = Math.floor(l + 1e-9) - (u.v.some(v => v <= 0) && l % 1 < 1e-9 ? 1 : 0); u.hi = Math.max(u.lo + 1, Math.log10(u.max)); }
    const yOf = (v, r) => { const u = span[unit(r)]; return yb - u.top * (tens ? (v > 0 ? Math.max(0, (Math.log10(v) - u.lo) / (u.hi - u.lo)) : 0) : v / u.max); };
    // The scale down the side only means something when everything is counted in the same thing.
    const one = tens && Object.keys(span).length === 1, up0 = one && Object.values(span)[0].lo, up1 = one && Object.values(span)[0].hi;
    const steps = []; if (one) { const n = Math.ceil((up1 - up0) / 4); for (let k = Math.floor(up1 + 1e-9); k > up0; k -= n) steps.unshift(k); }
    const said = k => 10 ** k >= 1e6 ? num(10 ** k, {}) : (10 ** k).toLocaleString('en-US'), gut = one ? Math.ceil(Math.max(...steps.map(k => said(k).length)) * 6.3) + 12 : 0;
    const ts = [...ev.map(e => e.t), ...o.series.flatMap(s => s.points.map(p => D(p.d)))].sort((a, b) => a - b), a = ts[0], b = ts.at(-1);
    // Every long stretch with no moment, no number and no line through it is shortened and marked, so the part with the lines gets the room.
    const drawn = o.series.flatMap(s => [D(s.points[0].d), D(s.points.at(-1).d)]), life = Math.max(...drawn) - Math.min(...drawn), cuts = [], inner = W - 22 - gut;
    const CW = n => n ? Math.min(phone ? 66 : 110, .5 * inner / n) : 0, pxOf = () => (inner - CW(cuts.length) * cuts.length) / ((b - a - cuts.reduce((n, c) => n + c[1] - c[0], 0)) || 1);
    const empty = ts.slice(1).map((r, i) => [ts[i], r]).filter(([p, r]) => r > p && !o.series.some(s => !s.dots && D(s.points[0].d) < r && D(s.points.at(-1).d) > p)).sort((p, r) => r[1] - r[0] - p[1] + p[0]);
    for (const g of empty) if (g[1] - g[0] > .25 * life && pxOf() * (g[1] - g[0]) > 1.25 * CW(cuts.length + 1)) cuts.push(g); else break;
    const cw = CW(cuts.length), px = pxOf(); cuts.sort((p, r) => p[0] - r[0]);
    const x = t => { let X = 9 + gut, p = a; for (const c of cuts) { if (t <= c[0]) return X + px * (t - p); X += px * (c[0] - p); if (t < c[1]) return X + cw * (t - c[0]) / (c[1] - c[0]); X += cw; p = c[1]; } return X + px * (t - p); };
    xOf = x; t0 = a; t1 = b; bot = yb; cut = t => cuts.some(c => t > c[0] && t < c[1]);
    tOf = X => { let l = a, h = b; for (let i = 0; i < 40; i++) { const m = (l + h) / 2; if (x(m) < X) l = m; else h = m; } return l; };
    lines = []; let s = '';
    s += steps.map(k => { const y = yOf(10 ** k, o.series[0]).toFixed(1); return `<path class="gr" d="M${gut} ${y}H${W}"/><text x="0" y="${+y + 4}">${said(k)}</text>`; }).join('');
    // Dates under the line. The start of each stretch goes first, then the steps between, wherever there's room.
    const taken = [], label = (X, l) => { const w = wide(l, 12) * .96, L = Math.max(0, Math.min(W - w, X - w / 2)); if (taken.some(q => L < q[1] + 12 && L + w > q[0] - 12)) return false; taken.push([L, L + w]); s += `<text x="${L.toFixed(1)}" y="${yb + 17}">${l}</text>`; return true; };
    const mo = 30.44 * DAY, byMonth = px * YR > 150, parts = [], tick = X => { s += `<path class="ax" d="M${X.toFixed(1)} ${yb}v4"/>`; }; let from = a; cuts.forEach(c => { parts.push([from, c[0]]); from = c[1]; }); parts.push([from, b]);
    const name = (t, short) => { const d = new Date(t), y = d.getUTCFullYear(), m = d.getUTCMonth(); return short || !m && d.getUTCDate() === 1 ? '' + y : M[m] + ' ' + y; };
    parts.forEach(([p, r], i) => label(x(p), name(p, !byMonth || p === r && [cuts[i - 1], cuts[i]].every(c => !c || c[1] - c[0] > 2 * YR))));
    parts.forEach(([p, r]) => {
      const d = new Date(p), y0 = d.getUTCFullYear();
      if (byMonth) { const st = [1, 2, 3, 6, 12].find(n => px * mo * n >= 48) || 12; for (let i = 1; i < 400; i++) { const t = Date.UTC(y0, i, 1), m = i % 12; if (t > r) break; if (t > p && m % st === 0 && label(x(t), m ? M[m] : '' + (y0 + i / 12))) tick(x(t)); }
        if (px * 7 * DAY >= 48) for (let t = p + 7 * DAY; t < r; t += 7 * DAY) { const w = new Date(t); if (label(x(t), M[w.getUTCMonth()] + ' ' + w.getUTCDate())) tick(x(t)); } }
      else { const st = [1, 2, 3, 5, 10, 20].find(n => px * YR * n >= 46) || 50; for (let y = y0 + 1; D(y) <= r; y++) if ((y - y0) % st === 0 && label(x(D(y)), '' + y)) tick(x(D(y))); }
    });
    from = gut; cuts.forEach(c => {
      const e = phone ? 8 : 14, g0 = x(c[0]) + e, g1 = x(c[1]) - e, y = (c[1] - c[0]) / YR, l = y >= 1.5 ? Math.round(y) + ' years' : y >= .16 ? Math.round(y * 12) + ' months' : Math.round(y * 52.2) + ' weeks';
      s += `<path class="ax" d="M${from} ${yb + .5}H${g0}"/><path class="ax2" d="M${g0 - 2.5} ${yb + 4}l5-8M${g1 - 2.5} ${yb + 4}l5-8"/>${wide(l, 12) + 8 < g1 - g0 ? `<text text-anchor="middle" x="${(g0 + g1) / 2}" y="${yb + 4}">${l}</text>` : ''}`; from = g1;
    });
    s += `<path class="ax" d="M${from} ${yb + .5}H${W}"/>`;
    // Stems stand on the true date. Icons and names move just enough to be told apart.
    // Compress the gaps before shrinking an icon. All moments must stay reachable,
    // even on a phone when there are more than sixteen of them.
    const step = Math.min(23, (W - 2) / ev.length), scale = Math.min(1, step / 21);
    xs = ev.map(e => x(e.t)); pos = spread(xs, ev.map(() => 20 * scale), step - 20 * scale); names = [];
    if (named) {
      names = nameRows.flatMap((z, row) => { const at = spread(z.of.map(i => pos[i]), z.w, z.g); return z.of.map((i, k) => ({i, l: at[k] - z.w[k] / 2, r: at[k] + z.w[k] / 2, f: z.f, y: row * 22})); });
      // The grind and the result get a quiet name too, where that leaves the breaks alone.
      ev.forEach((e, i) => { if (!e.mark || e.nth) return; const w = wide(e.mark, 12) + 16, l = Math.max(0, Math.min(W - w, pos[i] - w / 2)); if (names.every(q => q.y || l > q.r + 8 || l + w < q.l - 8)) names.push({i, l, r: l + w, f: 12, q: true, y: 0}); });
    }
    ev.forEach((e, i) => s += `<path class="ev${e.nth ? ' bk' : ''}${e.main ? ' mn' : ''}" data-e="${i}" d="M${pos[i].toFixed(1)} ${STEM}L${xs[i].toFixed(1)} ${rail}V${yb}"/>`);
    names.forEach(q => s += `<path class="ev${q.q ? '' : ' bk'}" data-e="${q.i}" d="M${Math.max(q.l + 8, Math.min(q.r - 8, pos[q.i])).toFixed(1)} ${q.y + 19}L${pos[q.i].toFixed(1)} ${ICONS - 9}"/><g class="tg${q.q ? ' q' : ''}" data-e="${q.i}"><rect x="${q.l.toFixed(1)}" y="${q.y}" width="${(q.r - q.l).toFixed(1)}" height="20" rx="6"/><text text-anchor="middle" x="${((q.l + q.r) / 2).toFixed(1)}" y="${q.y + 14}" style="font-size:${q.f}px">${ev[q.i].mark}</text></g>`);
    ev.forEach((e, i) => s += `<g class="ic${e.nth ? ' bk' : ''}" data-e="${i}" transform="translate(${pos[i].toFixed(1)} ${ICONS}) scale(${scale})">${e.nth ? '<circle class="bc" r="10"/>' : ''}<g transform="translate(-6.5 -6.5) scale(.5417)">${ICON[e.type || 'dot']}</g></g>`);
    o.series.forEach((r, i) => {
      const pt = r.points.map(p => [+x(D(p.d)).toFixed(1), +yOf(p.v, r).toFixed(1)]);
      lines[i] = r.points.map((p, k) => ({d: p.d, t: D(p.d), v: p.v, add: p.add, x: pt[k][0], y: pt[k][1]}));
      // A running total stays flat and steps up on the day of each amount.
      if (r.total) { const d = `M${pt[0][0]} ${r.fromBreak ? pt[0][1] : yb}` + pt.map(p => `H${p[0]}V${p[1]}`).join('') + `H${x(b).toFixed(1)}`, z = [x(b).toFixed(1), pt.at(-1)[1]]; s += `<path class="hl" d="${d}"/><path class="l l${i}" d="${d}"/><circle class="hd" cx="${z[0]}" cy="${z[1]}" r="5.5"/><circle class="d${i}" cx="${z[0]}" cy="${z[1]}" r="3.75"/>`; return; }
      if (r.dots) { pt.forEach(p => s += `<circle class="hd" cx="${p[0]}" cy="${p[1]}" r="5.5"/><circle class="d${i}" cx="${p[0]}" cy="${p[1]}" r="3.75"/>`); return; }
      s += `<path class="hl" d="M${pt.map(p => p.join(' ')).join('L')}"/>`;
      // A long gap between two known numbers is dotted, because nobody knows what happened in between.
      let run = [pt[0]]; const flush = () => { if (run.length > 1) s += `<path class="l l${i}" d="M${run.map(p => p.join(' ')).join('L')}"/>`; };
      for (let k = 1; k < pt.length; k++) if (lines[i][k].t - lines[i][k - 1].t > 90 * DAY || pt[k][0] - pt[k - 1][0] > W / 5) { flush(); s += `<path class="l gap l${i}" d="M${pt[k - 1].join(' ')}L${pt[k].join(' ')}"/>`; run = [pt[k]]; } else run.push(pt[k]);
      flush(); if (pt.length <= 24) pt.forEach(p => s += `<circle class="d${i}" cx="${p[0]}" cy="${p[1]}" r="2.25"/>`);
      const z = pt.at(-1); s += `<circle class="hd" cx="${z[0]}" cy="${z[1]}" r="5.5"/><circle class="d${i}" cx="${z[0]}" cy="${z[1]}" r="3.75"/>`;
    });
    leaders = starts.map(({k, e}, row) => {
      const series = o.series[k], point = lines[k][0], x = point.x, from = xs[e], y = rail + 9 + row * 22;
      const caption = firstReading(point, series), room = Math.max(from, W - x) - 14;
      const title = [series.label + ' · ' + caption, caption, num(point.v, series)].find(label => wide(label, 12) < room);
      const width = title ? wide(title, 12) + 6 : 0, left = W - x >= from ? x + 6 : from - 6 - width;
      const color = `var(--c${k})`, radius = 3.5;
      // Hold the open ring above the plotting area. The solid dot, and only that
      // dot, is a measurement. Even one day can be less than a pixel here.
      s += `<g class="first-reading" data-e="${e}" data-series="${k}">
        <path d="M${from} ${y}H${x}V${point.y}" fill="none" stroke="${color}" stroke-width="1.5" stroke-dasharray="2 3"/>
        <circle cx="${from}" cy="${y}" r="${radius}" fill="var(--bg)" stroke="${color}" stroke-width="1.5"/>
        <circle cx="${x}" cy="${point.y}" r="4" fill="${color}" stroke="var(--bg)" stroke-width="1.5"/>
        ${!title ? '' : `<rect x="${left}" y="${y - 9}" width="${width}" height="18" rx="3" fill="var(--bg)"/><text x="${left + 3}" y="${y + 4}" style="fill:var(--t1);font-weight:600">${curly(title)}</text>`}
      </g>`;
      return {e, y, x, from, left: Math.min(from, left), right: Math.max(x, left + width)};
    });
    s += `<path class="gd"/>` + o.series.map((r, i) => `<circle class="dt d${i}" r="4.5" style="display:none"/>`).join('');
    pw.innerHTML = `<svg class="plot" tabindex="0" role="group" aria-label="Graph. The left and right arrows move between moments, and Enter opens one in the timeline." width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${s}</svg><div class="fl" role="status" hidden></div>`;
    guide = $('.gd', pw); dots = $$('.dt', pw); fl = $('.fl', pw); wire($('svg', pw));
  }
  const mark = i => $$('[data-e]', pw).forEach(n => n.classList.toggle('on', +n.dataset.e === i));
  addEventListener('step', x => mark(ev.findIndex(e => e.id === x.detail)));

  function firstReading(q, s) {
    return num(q.v, s) + (q.d.length === 10 ? ' by ' : ' in ') + when(q.d);
  }
  // A marker and the Numbers table must tell the same story at every width.
  // Between observations, show the last reported amount with its actual date.
  function reading(k, t, date) {
    const s = o.series[k], p = lines[k];
    const q = p.findLast(q => q.t <= t);
    if (!q) return null;
    if (s.total) {
      if (q.add == null && (q.t === t || !q.v)) return {text: 'Never made public'};
      const note = q.t === t && q.add > 1 && q.v > q.add ? num(q.add, s) + ' of it new' : '';
      return {y: q.y, text: num(q.v, s), note};
    }
    const stamp = new Date(t).toISOString().slice(0, 10), same = q.d === (date || stamp);
    if (!stamp.startsWith(q.d) && t > p.at(-1).t) return null;
    const suffix = same ? '' : (q.d.length === 10 ? ' on ' : ' in ') + when(q.d);
    return {x: q.x, y: q.y, text: bare(s) ? '' : num(q.v, s) + suffix, point: q};
  }
  // Compare only real readings near the break, and stop before the next break.
  function moved(k, e) {
    const s = o.series[k], p = lines[k], {t, date} = ev[e];
    if (s.fromBreak === date) {
      const q = p[0];
      return {x: q.x, y: q.y, text: firstReading(q, s), note: 'No figure for ' + when(date) + '.'};
    }
    const at = reading(k, t, date);
    if (!at?.point) return at;
    const end = ev.slice(e + 1).find(m => m.nth)?.t ?? Infinity;
    const off = q => (q.t - t) / DAY;
    const next = p.filter(q => off(q) > 0 && off(q) <= 90 && q.t + (bare(s) ? 6 * DAY : 0) < end);
    const then = next.sort((a, b) => Math.abs(off(a) - 30) - Math.abs(off(b) - 30))[0];
    if (!then) return at;
    if (bare(s)) {
      const week = p.findLast(q => q.t + 6 * DAY <= t);
      return {...at, text: week ? times(week.v, then.v, later(off(then))) : ''};
    }
    const was = at.point;
    if (ev[e].date.length < 10 || was.d.length < 10 || then.d.length < 10 || t - was.t > 7 * DAY) return at;
    if (num(was.v, s) === num(then.v, s) || Math.max(was.v, then.v) < 1.2 * Math.min(was.v, then.v)) return at;
    return {...at, text: at.text + ', then ' + num(then.v, s) + ' on ' + when(then.d)};
  }
  function show(X, Y, e = -1) {
    let t, x, date;
    if (e >= 0) { x = xs[e]; t = ev[e].t; act = e; }
    else {
      const q = lines.flat().reduce((m, q) => Math.abs(q.x - X) < Math.abs(m.x - X) ? q : m);
      if (Math.abs(q.x - X) <= 4) { x = q.x; t = q.t; date = when(q.d); }
      else { x = Math.min(Math.max(X, xOf(t0)), xOf(t1)); t = tOf(x); if (cut(t)) return hide(); const d = new Date(t); date = `${M[d.getUTCMonth()]} ${t1 - t0 > 12 * YR ? '' : d.getUTCDate() + ', '}${d.getUTCFullYear()}`; }
    }
    const got = o.series.map((s, k) => ev[e]?.nth ? moved(k, e) : reading(k, t, ev[e]?.date));
    if (e < 0 && !got.some(g => g?.text)) return hide();
    guide.setAttribute('d', e >= 0 ? '' : `M${x} ${TOP}V${bot}`); mark(e);
    dots.forEach((c, k) => { c.style.display = got[k]?.y != null ? '' : 'none'; if (got[k]?.y != null) { c.setAttribute('cx', got[k].x ?? x); c.setAttribute('cy', got[k].y); } });
    fl.innerHTML = `${e >= 0 ? about(ev[e]) : `<time>${date}</time>`}${got.map((g, k) => g?.text ? `<div class="v"><i class="k${k}"></i><div><span>${curly(o.series[k].label)}</span><b>${g.text}</b></div></div>${g.note ? `<div class="vn">${g.note}</div>` : ''}` : '').join('')}`;
    fl.classList.remove('tap', 'un'); fl.hidden = false;
    // Values sit across from their labels. If one doesn't fit there, they all go under, from the same left edge.
    if ([...fl.querySelectorAll('.v b')].some(b => b.offsetTop > b.previousElementSibling.offsetTop + 4)) fl.classList.add('un');
    const w = fl.offsetWidth, h = fl.offsetHeight, left = x + 14 + w <= W ? x + 14 : x - 14 - w >= 0 ? x - 14 - w : Math.max(0, W - w);
    // Always on screen: below the names, or above the graph when there's no room under it.
    const y0 = pw.getBoundingClientRect().top; let y = Math.max(TOP - 4, Math.min(Y - h / 2, bot - h)); if (y0 + y + h > innerHeight - 8) { const up = innerHeight - 8 - h - y0; y = up >= TOP - 4 ? up : y0 - h - 6 > 56 ? -h - 6 : up; }
    fl.style.transform = `translate(${Math.round(left)}px,${Math.round(y)}px)`;
  }
  function hide() { act = main; fl.hidden = true; guide.setAttribute('d', ''); dots.forEach(c => c.style.display = 'none'); mark(-1); }
  function wire(svg) {
    // WebKit can follow a touch pointerdown with a click marked as mouse.
    // The original pointer determines whether the reader has seen the popup.
    let tapped = -1, touch = false, again = false;
    const near = e => {
      const r = svg.getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top, mouse = e.pointerType === 'mouse';
      if (named && Y < NAMES + 2) { const q = names.find(q => X > q.l - 3 && X < q.r + 3 && Y >= q.y - 1 && Y < q.y + 22); if (q) return {X, Y, i: q.i}; }
      for (const l of leaders) {
        if (Math.abs(Y - l.y) < 11 && X >= l.left - 5 && X <= l.right + 5) return {X, Y, i: l.e};
      }
      const top = Y < STEM + 6, at = top ? pos : xs, i = at.reduce((b, x, i) => Math.abs(x - X) < Math.abs(at[b] - X) ? i : b, 0);
      return {X, Y, i: Math.abs(at[i] - X) <= (top ? 12 : mouse ? 7 : 10) ? i : -1};
    };
    const move = e => { const n = near(e); show(n.X, n.Y, n.i); svg.style.cursor = n.i >= 0 ? 'pointer' : ''; return n; };
    svg.onpointermove = move;
    svg.onpointerdown = e => { const was = fl.hidden ? -1 : tapped; touch = e.pointerType !== 'mouse'; tapped = move(e).i; again = touch && was >= 0 && was === tapped; };
    svg.onpointerleave = e => { if (!touch && e.pointerType === 'mouse') hide(); }; svg.onpointercancel = hide; svg.onblur = hide;
    // A mouse has already seen the detail, so a click opens the moment. A finger sees it on the first tap, and opens it with a second or by tapping the detail.
    svg.onclick = e => { const n = near(e); if (n.i < 0) return; if (!touch || again) { hide(); jump(ev[n.i].id); } else fl.classList.add('tap'); };
    fl.onmousedown = e => e.preventDefault();
    fl.onclick = () => { const id = ev[act].id; hide(); jump(id); };
    svg.onkeydown = e => { const d = {ArrowLeft: -1, ArrowRight: 1}[e.key]; if (d) { e.preventDefault(); act = Math.min(ev.length - 1, Math.max(0, act + (fl.hidden ? 0 : d))); show(0, 60, act); } else if (e.key === 'Enter') { e.preventDefault(); const id = ev[act].id; jump(id); $(`#${CSS.escape(id)} button.mr`)?.focus({preventScroll: true}); } else if (e.key === 'Escape' && !fl.hidden && document.documentElement.classList.contains('kb')) { hide(); e.stopPropagation(); } };
  }
  document.addEventListener('pointerdown', e => { if (!pw.contains(e.target)) hide(); });
  draw(); document.fonts?.ready.then(draw);
  // Redrawing also changes height. Wait for the observer to finish before writing.
  let pending = 0;
  new ResizeObserver(() => {
    if (!pending && Math.floor(el.clientWidth) !== W) pending = requestAnimationFrame(() => {
      pending = 0;
      if (Math.floor(el.clientWidth) !== W) draw();
    });
  }).observe(el);
}

// Focus rings only for people moving around with the Tab key, never on a click.
addEventListener('keydown', e => { if (e.key === 'Tab') document.documentElement.classList.add('kb'); });
addEventListener('pointerdown', () => document.documentElement.classList.remove('kb'), true);
