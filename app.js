const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const json = id => { const e = document.getElementById(id); return e && JSON.parse(e.textContent); };
const home = document.body.classList.contains('is-home');

/* ---------- search ---------- */
const fold = s => s.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ');
const nameKey = s => s.replace(/[^\p{L}\p{N}]/gu, '');
// Search ranks whole stories. The chosen sort orders ties within a rank.
function searchFor(text) {
  const phrase = fold(text), key = nameKey(phrase);
  const parts = [...new Set(phrase.replace(/\bhacker news\b/g, 'hn').split(' '))];
  const matches = line => parts.every(part => part === 'hn' ? /\b(hacker news|hn)\b/.test(line) : line.includes(part));
  return p => {
    if (key && key === nameKey(p.name)) return 6;
    if (p.name.startsWith(phrase)) return 5;
    if (matches(p.name)) return 4;
    if (p.aliases.some(a => (key && key === nameKey(a)) || matches(a))) return 3;
    if (matches(p.question)) return 2;
    return matches(p.searchable) ? 1 : 0;
  };
}

/* ---------- filters and return navigation ---------- */
const side = $('.side'), sc = $('.side-s'), boxes = $$('.t input');
const q = $('.search input'), top_ = $('.top'), filters = $('[data-open-filters]'), mobileSearch = $('[data-search]');
const fade = () => { sc.style.setProperty('--a', Math.min(24, sc.scrollTop) + 'px'); sc.style.setProperty('--b', Math.max(0, Math.min(36, sc.scrollHeight - sc.clientHeight - sc.scrollTop)) + 'px'); };
sc.addEventListener('scroll', fade, {passive: true}); addEventListener('resize', fade);
const store = {get: () => { try { return JSON.parse(sessionStorage.ua || '{}') || {}; } catch { return {}; } }, set: v => { try { sessionStorage.ua = JSON.stringify({...store.get(), ...v}); } catch {} }};
const picked = () => boxes.filter(b => b.checked).map(b => b.value);
const selectTags = tags => boxes.forEach(b => b.checked = tags.includes(b.value));
const sortModes = {
  recent: (a, b) => b.lastBreak.localeCompare(a.lastBreak),
  first: (a, b) => (a.firstBreak || '9999').localeCompare(b.firstBreak || '9999'),
  breaks: (a, b) => (b.counts?.[0] ?? -1) - (a.counts?.[0] ?? -1),
  advantages: (a, b) => (b.counts?.[1] ?? -1) - (a.counts?.[1] ?? -1),
  az: (a, b) => a.n.localeCompare(b.n)
};
const sortKey = key => Object.hasOwn(sortModes, key) ? key : '';
const listURL = (tags, text, sort) => {
  const u = new URLSearchParams();
  if (tags.length) u.set('t', tags.join(','));
  if (text.trim()) u.set('q', text.trim());
  if (sortKey(sort)) u.set('sort', sort);
  return u.size ? '/?' + u.toString().replaceAll('%2C', ',') : '/';
};
// Reconstruct a local URL from known fields only. Result links also carry
// their own context for new tabs, reloads and browsers without storage.
const params = new URLSearchParams(location.search);
const previous = ['t', 'q', 'sort'].some(k => params.has(k)) ? params : new URLSearchParams(String(store.get().list || '/').slice(1));
const query = () => listURL(picked(), q.value, home ? $('#sort').value : previous.get('sort'));
const groups = $$('.side .g');
function syncFilters() {
  for (const g of groups) {
    const on = !!$('input:checked', g);
    g.toggleAttribute('data-picked', on);
    $('.rs', g).hidden = !on;
    if (on) { g.setAttribute('data-open', ''); $('.gt', g).setAttribute('aria-expanded', 'true'); }
  }
  const n = picked().length;
  $('span', filters).textContent = n ? 'Filters (' + n + ')' : 'Filters';
  fade();
}
let changed = syncFilters;
for (const g of groups) {
  const b = $('.gt', g), saved = store.get().open?.[g.dataset.g];
  const set = o => { g.toggleAttribute('data-open', o); b.setAttribute('aria-expanded', o); };
  if (saved != null) set(saved);
  b.onclick = () => { const o = !g.hasAttribute('data-open'); set(o); store.set({open: {...store.get().open, [g.dataset.g]: o}}); fade(); };
  const m = $('.more', g);
  if (m) m.onclick = () => { const a = g.toggleAttribute('data-all'); m.textContent = a ? 'Show fewer' : 'Show all ' + m.dataset.n; fade(); };
  $('.rs', g).onclick = () => { $$('input', g).forEach(i => i.checked = false); changed(); b.focus(); };
}
boxes.forEach(b => b.onchange = () => changed());
$$('[data-clear]').forEach(b => b.onclick = () => { selectTags([]); q.value = ''; changed(); if (b.hidden) $('#sort').focus(); });

const narrow = matchMedia('(max-width:899px)');
let sheet;
function openSheet(open, apply = false) {
  if (open === !!sheet) return;
  document.documentElement.classList.toggle('filtering', open);
  document.body.classList.toggle('filtering', open);
  filters.setAttribute('aria-expanded', open);
  top_.inert = $('.main').inert = open;
  if (open) {
    sheet = {tags: picked(), text: q.value};
    side.setAttribute('role', 'dialog');
    side.setAttribute('aria-modal', 'true');
    $('[data-close]', side).focus({preventScroll: true});
    fade();
  } else {
    side.removeAttribute('role');
    side.removeAttribute('aria-modal');
    if (!home && !apply) { selectTags(sheet.tags); q.value = sheet.text; syncFilters(); }
    sheet = null;
    if (filters.getClientRects().length) filters.focus({preventScroll: true});
    if (apply && !home) location.href = query();
    else if (apply) scrollTo(0, 0);
  }
}
filters.setAttribute('aria-controls', side.id);
filters.setAttribute('aria-expanded', 'false');
filters.onclick = () => openSheet(true);
document.addEventListener('click', e => {
  if (sheet && !side.contains(e.target) && !filters.contains(e.target)) openSheet(false);
});
$$('[data-close]', side).forEach(b => b.onclick = () => openSheet(false, b.hasAttribute('data-show')));
narrow.addEventListener('change', () => { if (sheet && home && !narrow.matches) openSheet(false); });
const startSearch = () => { top_.classList.add('find'); q.focus(); q.select(); };
mobileSearch.onclick = startSearch;
q.setAttribute('aria-keyshortcuts', '/');
q.onblur = () => top_.classList.remove('find');
addEventListener('keydown', e => {
  if (e.defaultPrevented || e.isComposing || $('dialog[open]')) return;
  if (sheet) {
    if (e.key === 'Escape') { e.preventDefault(); openSheet(false); }
    if (e.key === 'Tab') {
      const tabs = $$('button:not(:disabled),input:not(:disabled)', side).filter(b => b.getClientRects().length);
      const first = tabs[0], last = tabs.at(-1);
      if (document.activeElement === (e.shiftKey ? first : last)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    }
    return;
  }
  if (e.target.isContentEditable || e.target !== q && e.target.matches?.('input,textarea')) return;
  if (e.key === '/' && e.target !== q && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); startSearch(); }
  if (e.key !== 'Escape' || e.repeat || e.target.matches?.('select')) return;
  if (document.activeElement === q) {
    e.preventDefault(); q.blur();
    if (narrow.matches) mobileSearch.focus();
  } else if (!home) {
    const back = $('[data-all-stories]').href;
    if (document.referrer === back && history.length > 1) history.back();
    else location.href = back;
  }
});

if (home) {
  const homeTitle = document.title, brand = $('.brand').textContent.trim();
  const heading = $('#lt'), deck = $('#li'), opening = {h: heading.textContent, p: deck.textContent};
  const ix = json('ix'), grid = $('#grid'), cards = Object.fromEntries($$('.card', grid).map(c => [c.dataset.slug, c])), sort = $('#sort'), T = ix.tags;
  deck.setAttribute('aria-live', 'polite');
  q.setAttribute('aria-controls', 'grid');
  for (const p of ix.pages) {
    const dates = cards[p.s].dataset;
    p.firstBreak = dates.firstBreak;
    p.lastBreak = dates.lastBreak;
    p.name = fold(p.n);
    p.question = fold($('.cs', cards[p.s]).textContent);
    p.aliases = (p.aliases || []).map(fold);
    p.searchable = [fold(p.x), ...p.aliases, ...p.rows.map(([, line]) => fold(line))].join('\n');
  }
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
  const up = s => s[0].toUpperCase() + s.slice(1);
  // Filters describe whole stories. The same label can be a factor in one
  // break and a gain from another, possibly involving someone else.
  const roles = {
    break: ['Break', 'Breaks'], cause: ['Behind a break', 'Behind breaks'],
    advantage: ['Advantage gained', 'Advantages gained'],
    success: ['Result', 'Results'], strength: ['Strength', 'Strengths']
  };
  const words = (t, term, n) => {
    if (!term && !t.length) return opening;
    const types = t.filter(x => T[x].g === 'type').map(x => T[x].plural);
    const rest = t.map(x => T[x]).filter(tag => tag.g !== 'type');
    const who = up(list(types) || 'people and companies');
    if (!term && !rest.length) return {h: 'Unfair advantages for ' + list(types)};
    // A plain gain or strength already explains its role in a single filter.
    const one = rest.length === 1 && rest[0];
    if (!term && one && (one.g === 'advantage' && /^(got|gained) /.test(one.did) ||
        one.g === 'strength' && one.did.startsWith('are '))) return {h: who + ' that ' + one.did};
    const parts = [];
    if (term) parts.push(`Results for “${term}”`);
    if (types.length) parts.push(who);
    for (const [group, labels] of Object.entries(roles)) {
      const names = rest.filter(tag => tag.g === group).map(tag => `“${tag.n}”`);
      if (names.length) parts.push(labels[Number(names.length > 1)] + ' — ' + names.join(', '));
    }
    const h = parts.join(' · ');
    return term ? {h, p: `${n} ${n === 1 ? 'story' : 'stories'}.`} : {h};
  };
  const intro = (t, hits) => {
    if (hits.length < 4) return `${hits.length} of ${ix.pages.length} here.`;
    const c = {}; hits.forEach(p => p.t.forEach(x => { if (T[x]?.g === 'advantage' && !t.includes(x)) c[x] = (c[x] || 0) + 1; }));
    const top = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 2).filter(x => x[1] > 1);
    const one = t.length === 1 && T[t[0]].means ? T[t[0]].means + ' ' : '';
    return one + (top.length ? `Of these ${hits.length}, ${list(top.map(([k, n]) => `${n} ${T[k].did}`))}.` : one ? '' : `${hits.length} of ${ix.pages.length} here.`);
  };

  const render = () => {
    const t = picked(), term = q.value.trim(), search = term && searchFor(term), url = query();
    const hits = [];
    for (const p of ix.pages) {
      const c = cards[p.s];
      p.rank = search ? search(p) : 1;
      c.hidden = !p.rank || !t.every(x => p.t.includes(x));
      if (c.hidden) continue;
      hits.push(p);
      c.setAttribute('href', '/' + p.s + url);
    }
    const order = sortModes[sort.value];
    hits.sort((a, b) => b.rank - a.rank || order?.(a, b) || a.i - b.i);
    for (const p of hits) grid.append(cards[p.s]);
    boxes.forEach(b => { const n = hits.filter(p => p.t.includes(b.value)).length, l = b.closest('.t'); $('em', l).textContent = n; l.classList.toggle('off', !n && !b.checked); b.disabled = !n && !b.checked; });
    const w = words(t, term, hits.length), text = w.p ?? intro(t, hits);
    $('.lh').classList.toggle('opening', w === opening);
    if (heading.textContent !== w.h) heading.textContent = w.h;
    if (deck.textContent !== text) deck.textContent = text;
    document.title = w === opening ? homeTitle : w.h + ' | ' + brand;
    $$('[data-clear]').forEach(b => b.hidden = b.classList.contains('txt') && !t.length && !term);
    $('#none').hidden = hits.length > 0;
    $('#none').textContent = t.length ? 'No stories match. Try removing a filter.' : 'No stories found. Try another name or keyword.';
    $('[data-show]').textContent = 'Show ' + hits.length;
    syncFilters();
    store.set({list: url});
  };
  let timer;
  const load = () => {
    clearTimeout(timer);
    const u = new URLSearchParams(location.search);
    selectTags((u.get('t') || '').split(','));
    q.value = u.get('q') || '';
    sort.value = sortKey(u.get('sort'));
    render();
  };
  const update = replace => {
    clearTimeout(timer);
    if (query() !== location.pathname + location.search) history[replace ? 'replaceState' : 'pushState'](null, '', query());
    render();
    if (!sheet && scrollY > 0) scrollTo(0, 0);
  };
  changed = () => update(false);
  sort.onchange = changed;
  q.oninput = () => { clearTimeout(timer); timer = setTimeout(() => update(true), 65); };
  q.onkeydown = e => {
    if (e.key === 'ArrowDown' && !e.isComposing) {
      e.preventDefault(); update(true);
      $('.card:not([hidden])', grid)?.focus();
    }
  };
  $('.search').onsubmit = e => { e.preventDefault(); update(true); q.blur(); };
  addEventListener('popstate', load);
  addEventListener('pageshow', e => { if (e.persisted) load(); });
  load();
} else {
  selectTags((previous.get('t') || '').split(','));
  q.value = previous.get('q') || '';
  const back = query();
  $('[data-all-stories]').setAttribute('href', back);
  $('[data-show]').textContent = 'Show stories';
  syncFilters();
  // A fresh header search spans the collection. The return link keeps the
  // original selection even while a reader is editing the search field.
  $('.search').onsubmit = e => { e.preventDefault(); location.href = listURL([], q.value, previous.get('sort')); };
}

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
  // Swap a main break's two versions at once, so they never appear together.
  const brief = $('.brief', m);
  if (brief) brief.hidden = open;
  if (brief || quick || calm()) { if (!open) shut(); }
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
  const heading = $('.mr', m);
  if (heading?.matches('h3')) heading.tabIndex = -1;
  heading?.focus({preventScroll: true});
  const r = m.getBoundingClientRect(), top = 68, over = r.bottom - innerHeight + 24;
  const by = r.top < top ? r.top - top : over > 0 ? Math.min(over, r.top - top) : 0;
  if (by) scrollBy({top: by, behavior: quick || calm() ? 'instant' : 'smooth'});
  m.classList.add('hit'); setTimeout(() => m.classList.remove('hit'), 1200);
};
// Reusing the current fragment skips hashchange. Restore the event's focus too.
document.addEventListener('click', e => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest('a[href^="#"]:not([target]):not([download])');
  if (!a || a.href !== location.href || !document.getElementById(a.hash.slice(1))?.matches('.m')) return;
  e.preventDefault();
  jump(a.hash.slice(1), true);
});
// The steps under the question: pointing at one lights up its break on the graph and in the timeline.
$$('[data-step]').forEach(a => {
  const lit = on => { document.getElementById(a.dataset.step).classList.toggle('lit', on); dispatchEvent(new CustomEvent('step', {detail: on ? a.dataset.step : ''})); };
  a.onpointerenter = e => { if (e.pointerType === 'mouse') lit(true); }; a.onpointerleave = () => lit(false); a.onfocus = () => { if (a.matches(':focus-visible')) lit(true); }; a.onblur = () => lit(false);
  a.onclick = e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); lit(false); jump(a.dataset.step);
  };
});
// Only an explicit fragment should open partway through a story.
function land() {
  let id;
  try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
  const root = document.getElementById(id);
  if (!root) return;
  // Older event fragments live inside the current row. Use its canonical
  // ID so collapsing and sharing work just as on a current link.
  const row = root.dataset.eventAlias === id ? root.closest('li.m') : root;
  if (row?.matches('.m')) return jump(row.id, true);
  if (root.closest('#sources')) {
    $('#sources').hidden = false;
    $('.allsrc').setAttribute('aria-expanded', 'true');
  } else if (root.matches('.hs')) {
    th[hs.indexOf(root)]?.click();
    const caption = $('[data-cap]', root)?.dataset.cap || root.dataset.cap;
    if (caption && !$('.search-caption', root)) {
      const p = document.createElement('p');
      p.className = 'search-caption';
      p.textContent = caption;
      root.append(p);
    }
  } else if (!root.matches('#q,#opening,#outcome')) return;
  root.scrollIntoView({block: 'start', behavior: 'instant'});
  const gap = root.getBoundingClientRect().top - top_.getBoundingClientRect().bottom;
  if (gap < 12) scrollBy(0, gap - 12);
}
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
const data = json('cd'), ICON = data?.icons || {};
const DAY = 864e5, YR = 365.25 * DAY, M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const D = s => { const p = String(s).split('-').map(Number); return Date.UTC(p[0], p[1] ? p[1] - 1 : 0, p[2] || 1); };
const when = s => { const p = s.split('-'); return (p[1] ? M[p[1] - 1] + ' ' : '') + (p[2] ? +p[2] + ', ' : '') + p[0]; };
const full = (v, s) => (s.prefix || '') + v.toLocaleString('en-US', {maximumFractionDigits: 12}) + (s.suffix || '');
const html = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const curly = s => html(s.replace(/(^|[\s(])"/g, '$1“').replace(/"/g, '”').replace(/'/g, '’'));
const ic = (k, on, s = 14) => `<svg class="ic${on ? ' on' : ''}" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${ICON[k || 'dot']}</svg>`;
// The title on a break marker is the same specific headline as its card.
const about = e => `<div class="kh">${e.nth ? `<i class="nb2">${e.nth}</i>` : ic(e.type, true)}<time>${when(e.date)}</time></div><p class="tt">${html(e.title)}</p>`;
const compactNumber = new Intl.NumberFormat('en-US', {notation: 'compact', maximumSignificantDigits: 3});
const compact = (v, s) => (s.prefix || '') + compactNumber.format(v) + (s.suffix || '');
const el = $('[data-chart]');
if (el && data?.series.length) chart(el, data);

function chart(el, o) {
  const events = o.moments.map((e, index) => ({...e, index, t: D(e.date)}));
  let ev = events, main = Math.max(0, ev.findIndex(e => e.main)), named = ev.some(e => e.nth);
  // A unit is necessary but not sufficient. An annual flow and a balance
  // on December 31 are different observations even in the same currency.
  function measure(s) {
    const text = (s.label + ' ' + (s.unit || '')).toLowerCase();
    if (s.total) return 'step';
    if (/\b(rank(?:ing)?s?|chart position)\b/.test(text)) return 'rank';
    // A published lower bound cannot establish a minimum between reports.
    if (s.suffix?.trim() === '+' || /^over\b/i.test(s.prefix)) return 'nearest';
    if (/\b(revenues?|sales|arr|mrr|valuation|book value|annual|yearly|year[- ]end|cash on hand|each (?:year|month|week)|installations|companies signed up|completed month|point[- ]in[- ]time)\b/.test(text)) return 'nearest';
    return 'continuous';
  }
  const series = o.series.map((s, i) => {
    const mode = measure(s);
    return {...s, i, mode, prefix: s.prefix || (mode === 'rank' ? '#' : ''), suffix: s.suffix || ''};
  });
  // Keep the first authored comparison together. Offer each other measure once.
  const comparable = s => {
    const period = s.label.toLowerCase().match(/\b(daily|monthly|weekly|annual|annualized|yearly|book value|valuation|recurring|total sales)\b/)?.[0];
    return JSON.stringify([s.unit || s.label, s.prefix, s.suffix, s.mode, period]);
  };
  const groups = new Map();
  for (const s of series) {
    const key = comparable(s);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(s);
  }
  const views = [...groups.values()];
  let active = views[0];
  const choices = views.length < 2 ? '' : `<label class="measure">Measure <span class="choice">
    <select data-measure aria-controls="series-plot">${views.map(group =>
      `<option value="${group[0].i}" data-series="${JSON.stringify(group.map(s => s.i))}">${curly(group[0].label)}${group.length > 1 ? ' + ' + (group.length - 1) + ' more' : ''}</option>`
    ).join('')}</select><span aria-hidden="true" class="measure-count"></span></span></label>`;
  // All measures keep the full event axis, even when a measure ends early.
  const dates = [...ev.map(e => e.date), ...series.flatMap(s => s.points.map(p => p.d))];
  // Both endpoints come from the record. Preserve month and year labels.
  const calendar = new Map();
  for (const date of dates) {
    const t = D(date);
    if (!calendar.has(t) || calendar.get(t).length > date.length) calendar.set(t, date);
  }
  const ts = [...calendar.keys()].sort((a, b) => a - b);
  let a = ts[0], b = ts.at(-1), zoomed = false, suggestion;
  const within = t => a <= t && t <= b;
  const samples = s => zoomed ? s.points.filter(p => within(D(p.d))) : s.points;
  const notes = series.filter(s => s.note || s.fromBreak).map(s => {
    const first = s.points[0];
    const gap = s.fromBreak ? `No reading for ${when(s.fromBreak)}. The first was ${html(full(first.v, s))} on ${when(first.d)}. ` : '';
    return `<p class="nn"><b>${curly(s.label)}</b> ${gap}${curly(s.note || '')}</p>`;
  }).join('');
  const help = ['Dots mark recorded figures.',
    series.some(s => s.mode === 'continuous') && '≈ marks an estimate between readings.',
    series.some(s => s.mode === 'nearest' || s.mode === 'rank') && 'A second date identifies the nearest recorded figure.',
    series.some(s => s.mode === 'rank') && 'First place is at the top.',
    o.scale === 'tens' && 'On a log scale, equal distances represent equal ratios. Zero, where shown, sits below the positive values.',
    'A dash means no figure is available.'].filter(Boolean).join(' ');
  const rows = series.flatMap(s => s.points.map(p => {
    const amount = !s.total ? full(p.v, s) : p.add == null ? 'Undisclosed' : full(p.add, s) + (p.v === p.add ? '' : `, ${full(p.v, s)} in all`);
    return `<tr><td><time datetime="${p.d}">${when(p.d)}</time></td><td>${curly(s.label)}</td><td>${html(amount)}</td><td><a href="${html(p.u)}" target="_blank" rel="noopener">${curly(p.t)}</a></td></tr>`;
  })).join('');
  el.innerHTML = `<div class="lg"><div class="chart-tools">${choices}<button type="button" data-zoom aria-controls="series-plot" aria-expanded="false" hidden>Zoom in</button></div>
    <div class="range" hidden><label>From <select data-from aria-controls="series-plot"></select></label><label>To <select data-to aria-controls="series-plot"></select></label></div>
    <button type="button" class="src" aria-expanded="false" aria-controls="chart-data">Data and sources</button></div><div class="pw" id="series-plot"></div><div class="ntw" id="chart-data" role="region" aria-label="Chart data and sources" tabindex="0" hidden><p class="nn">${help}</p>${notes}<table class="nt"><thead><tr><th>Date</th><th>Measure</th><th>Value</th><th>Source</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  const pw = $('.pw', el), tg = $('.src', el), tb = $('.ntw', el);
  const zoom = $('[data-zoom]', el), range = $('.range', el);
  const startDate = $('[data-from]', range), endDate = $('[data-to]', range);
  tg.onclick = e => {
    e.stopPropagation(); // The site also delegates source disclosures.
    tb.hidden = !tb.hidden;
    tg.setAttribute('aria-expanded', !tb.hidden);
  };
  function updateLegend() {
    el.dataset.activeSeries = JSON.stringify(active.map(s => s.i));
    if (picker) $('.measure-count', el).textContent = `${picker.selectedIndex + 1} of ${views.length}`;
    $$(':scope > span[data-series]', tg.parentElement).forEach(e => e.remove());
    // Keep each number attached to its observation. A high need not be the
    // last reading, and an undisclosed addition is not a recorded balance.
    const summaries = active.map(s => {
      const points = s.unit === 'popularity' ? [] : samples(s).filter(p => !s.total || p.add != null);
      if (points.length < 2) return {s, points};
      const high = Math.max(...points.map(p => p.v));
      if (s.mode !== 'rank' && high > 0 && high >= 1.5 * points.at(-1).v) {
        const peaks = points.filter(p => p.v === high);
        return {s, points: [peaks[0]], peak: true, tied: peaks.length > 1};
      }
      return {s, points: [points[0], points.at(-1)]};
    });
    const periods = summaries.filter(r => r.points.length).map(r => r.points.map(p => p.d).join('/'));
    const dated = new Set(periods).size > 1;
    const legend = ({s, points, peak, tied}) => {
      if (zoomed && !samples(s).some(p => !s.total || p.add != null)) return '<b>No readings in this period</b>';
      const head = peak ? 'highest shown ' : '';
      // A narrowed comparison must not describe a real change as flat.
      const tiedLabels = zoomed && points.length === 2 && points[0].v !== points[1].v &&
        compact(points[0].v, s) === compact(points[1].v, s);
      const value = p => html(tiedLabels ? full(p.v, s) : compact(p.v, s));
      if (!dated) return `<b>${head}${points.map(value).join(' to ')}</b>`;
      const readings = points.map(p => {
        const prep = p.d.length === 10 ? 'on' : 'in';
        return `<span><b>${head}${value(p)}</b>${tied ? ', first' : ''} ${prep} <time datetime="${p.d}">${when(p.d)}</time></span>`;
      });
      return `<span class="lg-values">${readings.join(' · ')}</span>`;
    };
    tg.parentElement.classList.toggle('dated', dated);
    tg.insertAdjacentHTML('beforebegin', summaries.map((r, slot) => `<span data-series="${r.s.i}" data-mode="${r.s.mode}"><i class="k${slot}"></i>${curly(r.s.label)} ${legend(r)}</span>`).join(''));
  }
  const picker = $('select[data-measure]', el);
  if (picker) picker.onchange = () => {
    const next = views[picker.selectedIndex];
    if (!next || next === active) return;
    if (document.activeElement === $('.plot', pw)) picker.focus({preventScroll: true});
    hide();
    active = next;
    updateLegend();
    draw();
  };
  // A close view is a deliberate date selection. Switching measures
  // never recenters or resets it, even when the new measure has no data.
  function setRange(start, end) {
    hide();
    zoomed = start != null;
    a = zoomed ? start : ts[0];
    b = zoomed ? end : ts.at(-1);
    if (zoomed) {
      if (!startDate.options.length) {
        const options = ts.map(t => `<option value="${html(calendar.get(t))}">${html(when(calendar.get(t)))}</option>`).join('');
        startDate.innerHTML = endDate.innerHTML = options;
      }
      el.dataset.from = startDate.value = calendar.get(a);
      el.dataset.to = endDate.value = calendar.get(b);
      ts.forEach((t, i) => {
        startDate.options[i].disabled = t >= b;
        endDate.options[i].disabled = t <= a;
      });
    } else {
      delete el.dataset.from;
      delete el.dataset.to;
    }
    range.hidden = !zoomed;
    zoom.textContent = zoomed ? 'Full history' : 'Zoom in';
    zoom.setAttribute('aria-expanded', zoomed);
    ev = zoomed ? events.filter(e => within(e.t)) : events;
    act = main = Math.max(0, ev.findIndex(e => e.main));
    named = ev.some(e => e.nth);
    updateLegend();
    draw();
  }
  zoom.onclick = () => {
    if (zoomed) setRange();
    else if (suggestion) setRange(...suggestion);
  };
  startDate.onchange = endDate.onchange = () => setRange(D(startDate.value), D(endDate.value));
  updateLegend();
  // From the top down: the break names, the icons, then the lines. Each has its own row, so nothing can sit on top of a name.
  let NAMES = 0, ICONS, STEM, TOP;
  let act = main, xs = [], pos = [], names = [], W = 0, lines = [], readings = [], dots = [], guide, fl, xOf, yOf, tOf, cut, t0, t1, bot;
  const pen = document.createElement('canvas').getContext('2d'), wide = (t, px) => { pen.font = `650 ${px}px "Hanken Grotesk",system-ui,sans-serif`; return pen.measureText(t).width; };
  // Moves things apart just enough to keep them in order, clear of each other and inside the graph, as near as possible to where they belong.
  const spread = (at, w, gap) => {
    const off = []; w.forEach((x, i) => off.push(i ? off[i - 1] + (w[i - 1] + x) / 2 + gap : 0));
    const g = []; at.forEach((x, i) => { g.push({s: x - off[i], n: 1}); while (g.length > 1 && g.at(-2).s / g.at(-2).n > g.at(-1).s / g.at(-1).n) { const b = g.pop(), a = g.at(-1); a.s += b.s; a.n += b.n; } });
    const lo = w[0] / 2, hi = W - w.at(-1) / 2 - off.at(-1); return g.flatMap(b => Array(b.n).fill(Math.max(lo, Math.min(hi, b.s / b.n)))).map((y, i) => y + off[i]);
  };

  function scaleFor(group, yb, plotH) {
    // One compatible group, one scale. Ranked positions improve upwards.
    const firstSeries = group[0], rank = firstSeries.mode === 'rank';
    const values = group.flatMap(s => s.points.filter(p => !s.total || p.add != null).map(p => p.v));
    const high = Math.max(1, ...values), low = Math.min(0, ...values);
    const tens = !rank && o.scale === 'tens' && values.every(v => v >= 0) && values.some(v => v > 0);
    const bottom = tens ? Math.floor(Math.log10(Math.min(...values.filter(v => v > 0)))) - Number(values.includes(0)) : low;
    const top = tens ? Math.max(bottom + 1, Math.log10(high)) : high;
    const height = plotH - 9;
    const scale = v => {
      if (rank) return yb - height + height * (v - 1) / Math.max(1, high - 1);
      const level = tens ? v > 0 ? Math.log10(v) : bottom : v;
      return yb - height * (level - bottom) / (top - bottom);
    };
    const steps = [];
    if (rank) steps.push(...(high > 1 ? [1, high] : [1]));
    else if (tens) {
      const stride = Math.ceil((top - bottom) / 4);
      for (let k = Math.floor(top); k > bottom; k -= stride) steps.unshift(10 ** k);
      if (values.includes(0)) steps.unshift(0);
    } else {
      const raw = (high - low) / 3, m = 10 ** Math.floor(Math.log10(raw));
      const step = [1, 2, 2.5, 5, 10].find(k => k * m >= raw) * m;
      for (let v = Math.ceil(low / step) * step; v <= high; v += step) {
        if (v > low && (v - low) * height / (high - low) >= 16) steps.push(v);
      }
    }
    const said = v => compact(v, firstSeries);
    const gut = steps.length ? Math.ceil(Math.max(...steps.map(v => wide(said(v), 12)))) + 7 : 0;
    return {scale, steps, said, tens, gut};
  }

  // A small number of distant points already fills the available space.
  // When dates crowd together, offer the busiest stretch, preferring the
  // most recent on ties. Both ends can then move to any authored date.
  function closeRange() {
    const days = readings.filter((p, i) => !i || p.t !== readings[i - 1].t);
    const n = days.length;
    if (n < 2) return;
    const width = xOf(b) - xOf(a);
    const span = days.at(-1).x - days[0].x;
    const narrow = span < Math.min(180, width * .65);
    const crowded = days.some((p, i) => i && p.x - days[i - 1].x < 14);
    if (!narrow && !crowded) return;
    // Fit the entire observed run when the available pixels can
    // separate its dates. A short daily run need not lose its start.
    const length = days.at(-1).t - days[0].t;
    if (narrow && days.every((p, i) => !i || width * (p.t - days[i - 1].t) / length >= 3)) {
      return [days[0].t, days.at(-1).t];
    }
    const count = Math.min(12, n - 1);
    if (count < 2) return;
    let best = 0;
    for (let i = 1; i + count <= n; i++) {
      if (days[i + count - 1].t - days[i].t <= days[best + count - 1].t - days[best].t) best = i;
    }
    return [days[best].t, days[best + count - 1].t];
  }
  let unwire;
  function draw() {
    W = Math.floor(el.clientWidth); if (!W) return;
    const phone = W < 500, plotH = phone ? 96 : 104;
    // Fit the actual words. Keep the label associated with its marker index
    // even when alternating labels move to another row on a narrow chart.
    const br = ev.map((e, i) => i).filter(i => ev[i].nth);
    const labelFor = i => ev[i].chartLabel || ev[i].mark;
    // Each lower row reserves a narrow lane for every stem coming from above.
    // Place the lanes in date order so stems cannot cross or enter a different label.
    const rowSize = (n, r, padding, f, g) => {
      const of = br.filter((_, k) => k % n <= r), w = of.map(i =>
        br.indexOf(i) % n === r ? Math.ceil(wide(labelFor(i), f)) + 2 * padding : 8);
      return {of, w, f, g, fits: w.reduce((a, b) => a + b + g, -g) <= W};
    };
    let nameRows = [];
    for (let n = 1; n <= br.length; n++) {
      nameRows = Array.from({length:n}, (_, r) => [[8, 12, 6], [5, 11.5, 4], [4, 10.5, 3]]
        .map(z => rowSize(n, r, ...z)).find(row => row.fits));
      if (nameRows.every(Boolean)) break;
    }
    // A late font or an unexpectedly long caption can exceed even a
    // one-label row. Keep its full text and its own leader in that case.
    nameRows = nameRows.map((row, r) => {
      if (row) return row;
      const last = rowSize(br.length, r, 4, 10.5, 3);
      last.w[r] = Math.max(12, W - r * (8 + last.g));
      last.limit = last.w[r] - 8;
      return last;
    });
    const rowHeight = 25;
    NAMES = nameRows.length ? (nameRows.length - 1) * rowHeight + 20 : 0;
    ICONS = NAMES + (named ? 28 : 11); STEM = ICONS + 11; TOP = STEM + 8;
    const yb = TOP + plotH, H = yb + 20;
    // A wider value label must never shift the dates or undo an axis
    // break. Reserve the same gutter across all views at this font size.
    const axes = views.map(group => scaleFor(group, yb, plotH));
    const gut = Math.max(...axes.map(axis => axis.gut));
    const {scale: position, steps, said, tens} = axes[views.indexOf(active)];
    yOf = position;
    // Every long stretch with no moment, no number and no line through it is shortened and marked, so the part with the lines gets the room.
    const drawn = zoomed ? [a, b] : o.series.flatMap(s => [D(s.points[0].d), D(s.points.at(-1).d)]), life = Math.max(...drawn) - Math.min(...drawn), cuts = [], inner = W - 22 - gut;
    const CW = n => n ? Math.min(phone ? 42 : 110, .5 * inner / n) : 0, pxOf = () => (inner - CW(cuts.length) * cuts.length) / ((b - a - cuts.reduce((n, c) => n + c[1] - c[0], 0)) || 1);
    const empty = zoomed ? [] : ts.slice(1).map((r, i) => [ts[i], r]).filter(([p, r]) => r - p > .25 * life && !o.series.some(s => !s.dots && D(s.points[0].d) < r && D(s.points.at(-1).d) > p)).sort((p, r) => r[1] - r[0] - p[1] + p[0]);
    for (const g of empty) if (pxOf() * (g[1] - g[0]) > 1.25 * CW(cuts.length + 1)) cuts.push(g); else break;
    // On phones, shortening only the longest empty stretch can still
    // leave months of readings in a few pixels. Try the gaps as a set.
    // Each must be shorter than its true length at the resulting scale.
    if (phone && life > 0) {
      for (let n = Math.min(empty.length, Math.floor(inner / 48)); n > cuts.length; n--) {
        const gaps = empty.slice(0, n), shortest = gaps.at(-1), width = CW(n);
        const remaining = b - a - gaps.reduce((sum, [p, r]) => sum + r - p, 0);
        const zoom = (inner - n * width) / remaining;
        if (zoom > pxOf() && (shortest[1] - shortest[0]) * zoom > 1.25 * width) {
          cuts.splice(0, cuts.length, ...gaps);
          break;
        }
      }
    }
    const cw = CW(cuts.length), px = pxOf(); cuts.sort((p, r) => p[0] - r[0]);
    const x = t => { let X = 9 + gut, p = a; for (const c of cuts) { if (t <= c[0]) return X + px * (t - p); X += px * (c[0] - p); if (t < c[1]) return X + cw * (t - c[0]) / (c[1] - c[0]); X += cw; p = c[1]; } return X + px * (t - p); };
    xOf = x; t0 = a; t1 = b; bot = yb; cut = t => cuts.some(c => t > c[0] && t < c[1]);
    tOf = X => { let l = a, h = b; for (let i = 0; i < 40; i++) { const m = (l + h) / 2; if (x(m) < X) l = m; else h = m; } return l; };
    lines = []; let s = '';
    s += steps.map(v => {
      const y = yOf(v);
      return `<path class="gr" d="M${gut} ${y}H${W}"/><text x="0" y="${y + 4}">${html(said(v))}</text>`;
    }).join('');
    // Dates under the line. The start of each stretch goes first, then the steps between, wherever there's room.
    const taken = [], label = (X, l) => { const w = wide(l, 12) * .96, L = Math.max(0, Math.min(W - w, X - w / 2)); if (taken.some(q => L < q[1] + 12 && L + w > q[0] - 12)) return false; taken.push([L, L + w]); s += `<text x="${L.toFixed(1)}" y="${yb + 17}">${l}</text>`; return true; };
    const mo = 30.44 * DAY, byMonth = px * YR > 150, parts = [], tick = X => { s += `<path class="ax" d="M${X.toFixed(1)} ${yb}v4"/>`; }; let from = a; cuts.forEach(c => { parts.push([from, c[0]]); from = c[1]; }); parts.push([from, b]);
    const name = (t, short) => { const d = new Date(t), y = d.getUTCFullYear(), m = d.getUTCMonth(); return short || !m && d.getUTCDate() === 1 ? '' + y : M[m] + ' ' + y; };
    // Keep the year attached to the first measured stretch before packing earlier dates.
    const first = Math.min(...drawn);
    if (phone && byMonth && cuts.length > 1 && life > 0) label(x(first), name(first));
    parts.forEach(([p, r], i) => label(x(p), name(p, !byMonth || p === r && [cuts[i - 1], cuts[i]].every(c => !c || c[1] - c[0] > 2 * YR))));
    parts.forEach(([p, r]) => {
      const d = new Date(p), y0 = d.getUTCFullYear();
      if (byMonth) { const st = [1, 2, 3, 6, 12].find(n => px * mo * n >= 48) || 12; for (let i = 1; i < 400; i++) { const t = Date.UTC(y0, i, 1), m = i % 12; if (t > r) break; if (t > p && m % st === 0 && label(x(t), m ? M[m] : '' + (y0 + i / 12))) tick(x(t)); }
        if (px * 7 * DAY >= 48) for (let t = p + 7 * DAY; t < r; t += 7 * DAY) { const w = new Date(t); if (label(x(t), M[w.getUTCMonth()] + ' ' + w.getUTCDate())) tick(x(t)); } }
      else { const st = [1, 2, 3, 5, 10, 20].find(n => px * YR * n >= 46) || 50; for (let y = y0 + 1; D(y) <= r; y++) if ((y - y0) % st === 0 && label(x(D(y)), '' + y)) tick(x(D(y))); }
    });
    from = gut; cuts.forEach(c => {
      const e = phone ? 8 : 14, g0 = x(c[0]) + e, g1 = x(c[1]) - e, y = (c[1] - c[0]) / YR, l = y >= 1.5 ? Math.round(y) + ' years' : y >= .16 ? Math.round(y * 12) + ' months' : Math.round(y * 52.2) + ' weeks';
      const precise = !dates.some(d => d.length < (y < .16 ? 10 : 7) && c.includes(D(d)));
      s += `<path class="ax" d="M${from} ${yb + .5}H${g0}"/><path class="ax2" d="M${g0 - 2.5} ${yb + 4}l5-8M${g1 - 2.5} ${yb + 4}l5-8"/>${precise && wide(l, 12) + 8 < g1 - g0 ? `<text text-anchor="middle" x="${(g0 + g1) / 2}" y="${yb + 4}">${l}</text>` : ''}`; from = g1;
    });
    s += `<path class="ax" d="M${from} ${yb + .5}H${W}"/>`;
    // Stems stand on the true date. Icons and names move just enough to be told apart.
    // Compress the gaps before shrinking an icon. All moments must stay reachable,
    // even on a phone when there are more than sixteen of them.
    const step = Math.min(23, (W - 2) / ev.length), scale = Math.min(1, step / 21);
    xs = ev.map(e => x(e.t)); pos = spread(xs, ev.map(() => 20 * scale), step - 20 * scale); names = [];
    if (named) {
      const stems = new Map();
      for (let r = nameRows.length - 1; r >= 0; r--) {
        const {of, w, f, g, limit} = nameRows[r], y = r * rowHeight;
        const at = spread(of.map(i => stems.get(i)?.x ?? pos[i]), w, g);
        of.forEach((i, k) => {
          const l = at[k] - w[k] / 2, right = l + w[k];
          const tail = stems.get(i) || {x: pos[i], path: `L${pos[i]} ${ICONS - 9}`};
          if (br.indexOf(i) % nameRows.length === r) {
            const start = Math.max(l + 6, Math.min(right - 6, tail.x));
            names.push({i, l, r: right, f, y, limit, path: `M${start} ${y + 19}V${y + 21}${tail.path}`});
          } else {
            stems.set(i, {x: at[k], path: `L${at[k]} ${y - 1}V${y + 21}${tail.path}`});
          }
        });
      }
      // The grind and the result get a quiet name too, where that leaves the breaks alone.
      ev.forEach((e, i) => { if (nameRows.length > 1 || !e.mark || e.nth) return; const w = wide(e.mark, 12) + 16, l = Math.max(0, Math.min(W - w, pos[i] - w / 2)); if (names.every(q => q.y || l > q.r + 8 || l + w < q.l - 8)) names.push({i, l, r: l + w, f: 12, q: true, y: 0}); });
    }
    ev.forEach((e, i) => s += `<path class="ev${e.nth ? ' bk' : ''}${e.main ? ' mn' : ''}" data-e="${e.index}" d="M${pos[i].toFixed(1)} ${STEM}L${xs[i].toFixed(1)} ${TOP}V${yb}"/>`);
    names.sort((a, b) => a.i - b.i); // Preserve chronological reading order after packing multiple rows.
    names.forEach(q => s += `<path class="ev leader${q.q ? '' : ' bk'}" data-e="${ev[q.i].index}" d="${q.path || `M${Math.max(q.l + 8, Math.min(q.r - 8, pos[q.i]))} ${q.y + 19}V${q.y + 21}L${pos[q.i]} ${ICONS - 9}`}"/><g class="tg${q.q ? ' q' : ''}" data-e="${ev[q.i].index}"><rect x="${q.l.toFixed(1)}" y="${q.y}" width="${(q.r - q.l).toFixed(1)}" height="20" rx="6"/><text text-anchor="middle" x="${((q.l + q.r) / 2).toFixed(1)}" y="${q.y + 14}" style="font-size:${q.f}px"${q.limit ? ' textLength="' + q.limit + '" lengthAdjust="spacingAndGlyphs"' : ''}>${html(labelFor(q.i))}</text></g>`);
    ev.forEach((e, i) => s += `<g class="ic${e.nth ? ' bk' : ''}" data-e="${e.index}" transform="translate(${pos[i].toFixed(1)} ${ICONS}) scale(${scale})">${e.nth ? '<circle class="bc" r="10"/>' : ''}<g transform="translate(-6.5 -6.5) scale(.5417)">${ICON[e.type || 'dot']}</g></g>`);
    // Colors follow the visible order. Data attributes retain the original
    // indices, including nonadjacent series and indices beyond the palette.
    active.forEach((r, slot) => {
      const i = r.i;
      const points = lines[i] = samples(r).map(p => ({...p, t: D(p.d), x: x(D(p.d)), y: yOf(p.v)}));
      const xy = p => p.x.toFixed(2) + ' ' + p.y.toFixed(2);
      // Only a continuous line represents intermediate values. On a log
      // axis, interpolate in raw units and bend the path to match the marker.
      const segment = (a, b, depth = 0) => {
        if (tens && depth < 14) {
          const mid = {x: (a.x + b.x) / 2, v: (a.v + b.v) / 2};
          mid.y = yOf(mid.v);
          if (Math.abs(mid.y - (a.y + b.y) / 2) > .15) return segment(a, mid, depth + 1) + segment(mid, b, depth + 1);
        }
        return 'L' + xy(b);
      };
      let solid = '', sparse = '';
      for (let k = 1; k < points.length; k++) {
        const a = points[k - 1], b = points[k];
        if (b.gapBefore || (r.total && (a.add == null || b.add == null))) continue;
        const start = 'M' + xy(a);
        if (r.total) solid += start + 'H' + b.x.toFixed(2) + 'V' + b.y.toFixed(2);
        else if (r.mode !== 'continuous') sparse += start + 'L' + xy(b);
        else if (b.t - a.t > 90 * DAY || b.x - a.x > W / 5) sparse += start + segment(a, b);
        else solid += start + segment(a, b);
      }
      s += `<path class="hl" d="${solid}${sparse}"/>`;
      if (solid) s += `<path class="l l${slot}" data-series="${i}" d="${solid}"/>`;
      if (sparse) s += `<path class="l gap l${slot}" data-series="${i}" d="${sparse}"/>`;
      points.forEach((q, k) => {
        if (r.total && q.add == null) return;
        const at = `cx="${q.x.toFixed(2)}" cy="${q.y.toFixed(2)}"`;
        const last = k === points.length - 1;
        if (last) s += `<circle class="hd" ${at} r="5.5"/>`;
        const radius = last ? 3.75 : points.length > W / 3 ? 1.45 : points.length > 60 ? 1.95 : 2.5;
        s += `<circle class="d${slot} obs" data-series="${i}" data-date="${q.d}" ${at} r="${radius}"/>`;
      });
    });
    readings = active.flatMap(r => lines[r.i].filter(p => !r.total || p.add != null)).sort((a, b) => a.t - b.t);
    suggestion = zoomed ? null : closeRange();
    zoom.hidden = !zoomed && !suggestion;
    zoom.parentElement.hidden = !picker && zoom.hidden;
    s += '<path class="gd"/>' + active.map((r, slot) => `<circle class="dt d${slot}" data-series="${r.i}" r="4.5" style="display:none"/>`).join('');
    const plotLabel = active.map(r => r.label).join(', ') + (tens ? '. Log scale' : '') +
      (zoomed ? `. Showing ${when(calendar.get(a))} to ${when(calendar.get(b))} only` : '');
    const help = 'Left and right move between events. Enter opens the event. Shift with left or right moves between readings. Home and End show the first and last. Up and down scroll the popup. Escape dismisses it.';
    const focus = document.activeElement === $('.plot', pw);
    // Reserve the plotted height while the SVG is replaced. Otherwise a
    // font redraw can momentarily shorten the page and move a reader below.
    pw.style.height = H + 'px';
    unwire?.();
    pw.innerHTML = `<svg class="plot" tabindex="0" role="group" aria-label="${html(plotLabel)}. ${help}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${s}</svg><div class="fl" role="status" aria-atomic="true" hidden></div>`;
    guide = $('.gd', pw); dots = $$('.dt', pw); fl = $('.fl', pw);
    const svg = $('.plot', pw);
    unwire = wire(svg);
    if (focus) svg.focus({preventScroll: true});
  }
  const mark = i => $$('[data-e]', pw).forEach(n => n.classList.toggle('on', +n.dataset.e === ev[i]?.index));
  addEventListener('step', x => mark(ev.findIndex(e => e.id === x.detail)));

  // The first day of a month is an axis position, not an event date.
  // For sparse series, keep the marker on the observation and name its date.
  function reading(s, t, date) {
    const p = lines[s.i], i = p.findLastIndex(q => q.t <= t), a = p[i], b = p[i + 1];
    if (!a || t > p.at(-1).t || (t !== a.t && b?.gapBefore)) return null;
    if (s.total && a.add == null) return null;
    if (a.d === date) return {kind: 'observed', point: a};
    if (s.mode === 'nearest' || s.mode === 'rank') {
      const point = b && b.t - t < t - a.t ? b : a;
      return {kind: 'nearby', point};
    }
    if (a.t === t || (date.length < 10 && (!s.total || b?.d.startsWith(date)))) return null;
    if (s.total) return {kind: 'step', point: {x: xOf(t), y: a.y, v: a.v}};
    const v = a.v + (b.v - a.v) * (t - a.t) / (b.t - a.t);
    return {kind: 'estimate', point: {x: xOf(t), y: yOf(v), v}};
  }
  function show(X, e = -1, observation) {
    let t, date;
    if (e >= 0) { t = ev[e].t; date = ev[e].date; act = e; }
    else if (observation) { t = observation.t; date = observation.d; }
    else {
      // Snap to actual observation pixels, including WebKit's rounded coordinates.
      const i = readings.findIndex(p => p.x >= X);
      const prev = i < 0 ? readings.at(-1) : readings[i - 1], next = readings[i];
      const q = !next || (prev && X - prev.x <= next.x - X) ? prev : next;
      if (q && Math.abs(q.x - X) <= 1.25) { t = q.t; date = q.d; }
      else {
        if (X < xOf(t0) || X > xOf(t1)) return hide();
        const instant = tOf(X);
        if (cut(instant)) return hide();
        t = Math.round(instant / DAY) * DAY;
        date = new Date(t).toISOString().slice(0, 10);
      }
    }
    // Scrolling an above-plot popup in mobile WebKit issues a fresh pointermove
    // over the same marker. Replacing the content would reset scroll and tap state.
    const event = ev[e]?.index ?? -1;
    if (!fl.hidden && fl.dataset.date === date && fl.dataset.event === String(event)) return;
    fl.dataset.date = date; fl.dataset.event = event;
    const x = xOf(t), got = active.map(s => reading(s, t, date));
    guide.setAttribute('d', e >= 0 ? '' : `M${x} ${TOP}V${bot}`); mark(e);
    dots.forEach((c, k) => {
      const point = got[k]?.point;
      c.style.display = point ? '' : 'none';
      if (point) { c.setAttribute('cx', point.x); c.setAttribute('cy', point.y); }
    });
    fl.innerHTML = (e >= 0 ? about(ev[e]) : `<time>${when(date)}</time>`) + got.map((g, k) => {
      const s = active[k], kind = g?.kind || 'missing';
      // Show recorded amounts at source precision in a close view. A
      // calculated estimate stays compact, even between very large counts.
      const format = zoomed && kind !== 'estimate' ? full : compact;
      const value = g ? (kind === 'estimate' && !s.prefix.startsWith('≈') ? '≈' : '') + format(g.point.v, s) : '—';
      // Multiple events can have individual readings on one date.
      // Do not sum or average them.
      const also = !s.total && g?.point.d ? lines[s.i].filter(q => q !== g.point && q.d === g.point.d)
        .map(q => `<span class="also">Also ${html(format(q.v, s))}</span>`).join('') : '';
      const stamp = kind === 'nearby' ? `<br>Nearest · <time datetime="${g.point.d}">${when(g.point.d)}</time>` : '';
      return `<div class="v" data-series="${s.i}" data-reading="${kind}"><i class="k${k}"></i><div><span>${curly(s.label)}${stamp}</span><b>${html(value)}</b>${also}</div></div>`;
    }).join('');
    $('time', fl).dateTime = date;
    fl.classList.remove('tap', 'un'); fl.hidden = false;
    fl.style.maxHeight = fl.style.padding = fl.style.lineHeight = fl.style.pointerEvents = '';
    // Values sit across from their labels. If one doesn't fit there, they all go under, from the same left edge.
    if ([...fl.querySelectorAll('.v b')].some(b => b.offsetTop > b.previousElementSibling.offsetTop + 4)) fl.classList.add('un');
    // Follow the date continuously, without flipping from one side to the other.
    // Keep the marker row reachable and the popup inside the visible viewport.
    const top = pw.getBoundingClientRect().top, room = innerHeight - top - 8;
    // Pick one side for the whole gesture, using the larger space on short screens.
    const below = pw.clientHeight + 6, above = top - 56 - 8;
    if (fl.offsetHeight > Math.max(above, room - below)) {
      fl.style.padding = '4px 8px'; fl.style.lineHeight = '15px';
      if (e >= 0) $('.tt', fl).style.lineHeight = 'inherit';
    }
    // Never clamp a tall popup back over the labels, axis or data. Let it scroll
    // on the roomier side if even the compact version exceeds the free space.
    const down = room - below >= above || room - below >= Math.max(240, fl.offsetHeight);
    const space = Math.floor(down ? room - below : above);
    if (fl.offsetHeight > space) {
      fl.style.maxHeight = Math.max(0, space) + 'px';
      fl.style.pointerEvents = 'auto';
      fl.scrollTop = 0;
    }
    const w = fl.offsetWidth, left = Math.max(0, Math.min(W - w, x - w / 2));
    const y = down ? below : -fl.offsetHeight - 8;
    fl.style.transform = `translate(${Math.round(left)}px,${Math.round(y)}px)`;
  }
  function hide() { act = main; fl.hidden = true; guide.setAttribute('d', ''); dots.forEach(c => c.style.display = 'none'); mark(-1); }
  function wire(svg) {
    const popup = fl;
    // WebKit can follow a touch pointerdown with a click marked as mouse.
    // The original pointer determines whether the reader has seen the popup.
    let tapped = -1, touch = false, again = false, start = null, dragged = false;
    const near = e => {
      const r = svg.getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top;
      if (named && Y < NAMES + 2) { const q = names.find(q => X > q.l - 3 && X < q.r + 3 && Y >= q.y - 1 && Y < q.y + 22); if (q) return {X, Y, i: q.i}; }
      if (!pos.length || Y >= STEM + 6) return {X, i: -1};
      const i = pos.reduce((b, x, i) => Math.abs(x - X) < Math.abs(pos[b] - X) ? i : b, 0);
      return {X, i: Math.abs(pos[i] - X) <= 12 ? i : -1};
    };
    const move = e => { const n = near(e); show(n.X, n.i); svg.style.cursor = n.i >= 0 ? 'pointer' : ''; return n; };
    svg.onfocus = () => { if (fl.hidden && svg.matches(':focus-visible')) ev.length ? show(0, act) : show(0, -1, readings[0]); };
    svg.onpointermove = e => {
      if (start !== null && Math.abs(e.clientX - start) >= 3) dragged = true;
      if (dragged && start !== null) show(e.clientX - svg.getBoundingClientRect().left);
      else move(e);
    };
    svg.onpointerdown = e => {
      start = e.clientX; dragged = false;
      if (e.isTrusted) svg.setPointerCapture(e.pointerId);
      const was = fl.hidden ? -1 : tapped;
      touch = e.pointerType !== 'mouse'; tapped = move(e).i;
      again = touch && was >= 0 && was === tapped;
    };
    svg.onpointerup = () => { start = null; };
    svg.onpointerleave = e => { if (e.pointerType === 'mouse' && start === null) hide(); };
    svg.onpointercancel = () => { start = null; hide(); }; svg.onblur = hide;
    // A mouse has already seen the detail, so a click opens the moment. A finger sees it on the first tap, and opens it with a second or by tapping the detail.
    svg.onclick = e => { if (dragged) return; const n = near(e); if (n.i < 0) return; if (!touch || again) { hide(); jump(ev[n.i].id); } else fl.classList.add('tap'); };
    fl.style.overflowY = 'auto'; fl.style.overscrollBehavior = 'contain';
    fl.onmousedown = e => e.preventDefault();
    fl.onclick = () => { if (!fl.classList.contains('tap')) return; const id = ev[act].id; hide(); jump(id); };
    svg.onkeydown = e => {
      if (!fl.hidden && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        e.preventDefault();
        fl.scrollTop += e.key === 'ArrowDown' ? 36 : -36;
        return;
      }
      const d = {ArrowLeft: -1, ArrowRight: 1}[e.key];
      if (e.key === 'Home' || e.key === 'End' || (d && (e.shiftKey || !ev.length))) {
        e.preventDefault();
        if (!readings.length) return;
        const t = fl.hidden ? ev[act]?.t ?? t0 : D(fl.dataset.date);
        const point = e.key === 'Home' ? readings[0] : e.key === 'End' ? readings.at(-1)
          : d === 1 ? readings.find(p => p.t > t) || readings.at(-1) : readings.findLast(p => p.t < t) || readings[0];
        show(point.x, -1, point);
        return;
      }
      if (d && ev.length) {
        e.preventDefault();
        act = Math.min(ev.length - 1, Math.max(0, act + (fl.hidden ? 0 : d)));
        show(0, act);
      } else if (e.key === 'Enter' && !fl.hidden && +fl.dataset.event >= 0) {
        e.preventDefault();
        const id = ev[act].id;
        hide();
        jump(id);
      } else if (e.key === 'Escape' && !fl.hidden) {
        e.preventDefault(); hide(); e.stopPropagation();
      }
    };
    // A pending pointer or key event on the retired SVG must not change
    // the new view. The document handlers and resize observer belong to the chart.
    return () => {
      svg.onfocus = svg.onblur = svg.onclick = svg.onkeydown = null;
      svg.onpointerdown = svg.onpointerup = svg.onpointermove = svg.onpointerleave = svg.onpointercancel = null;
      popup.onmousedown = popup.onclick = null;
    };
  }
  document.addEventListener('pointerdown', e => { if (!pw.contains(e.target)) hide(); });
  draw();
  document.fonts?.ready.then(() => {
    // WebKit can keep a fallback face when the canvas font string
    // hasn't changed since the last draw. Re-resolve it before measuring.
    pen.font = '10px sans-serif';
    draw();
  });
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

addEventListener('hashchange', land);
if (location.hash && !home && document.activeElement === document.body) {
  land();
  const entry = location.href, heading = document.activeElement;
  // The browser can finish processing the native fragment after our first
  // focus, even after pageshow. Only repair that loss during initial load.
  const arrival = new AbortController(), stop = () => arrival.abort();
  const watch = {signal: arrival.signal, capture: true, passive: true};
  const current = () => !arrival.signal.aborted && location.href === entry;
  for (const name of ['pointerdown', 'touchstart', 'click', 'wheel', 'keydown', 'pagehide', 'hashchange']) {
    addEventListener(name, stop, watch);
  }
  addEventListener('focusin', e => { if (e.target !== heading) stop(); }, watch);
  if (heading?.matches('.m .mr')) {
    heading.addEventListener('focusout', e => {
      if (e.relatedTarget) return stop();
      queueMicrotask(() => {
        if (current() && document.activeElement === document.body && document.hasFocus()) {
          heading.focus({preventScroll: true});
        }
      });
    }, watch);
  }
  addEventListener('pageshow', () => requestAnimationFrame(() => {
    if (current()) land();
    stop();
  }), watch);
}
