// Comments and "Submit a correction", at the end of every subject's page. The server is in server/.
// Only offer the forms once this story is accepted by the server.
(() => {
const HOME = document.currentScript.dataset.api;
const page = document.querySelector('.sub'), subject = location.pathname.split('/').filter(Boolean).at(-1); if (!page) return;

const make = (tag, props = {}, ...inside) => { const e = Object.assign(document.createElement(tag), props); e.append(...inside); return e; };
const icon = path => { const s = make('span', {className: 'tk-i'}); s.innerHTML = `<svg class="i" width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`; return s; };
const CLIP = '<path d="m21 11-9 9a6 6 0 0 1-8.5-8.5l9-9a4 4 0 0 1 5.7 5.7l-9 9a2 2 0 0 1-2.9-2.9l8.3-8.2"/>', X = '<path d="M6 6l12 12M18 6 6 18"/>';
const keep = (where, name, value) => { try { if (value === undefined) return JSON.parse(where()[name] || 'null'); if (value) where()[name] = JSON.stringify(value); else where().removeItem(name); } catch { return null; } };
const tab = () => sessionStorage, always = () => localStorage, DRAFT = `talk:${subject}`;
const newKey = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
const size = n => n < 1000 ? `${n} bytes` : n < 1e6 ? `${Math.round(n / 1e3)} KB` : `${+(n / 1e6).toFixed(1)} MB`;
const many = (n, one) => `${n.toLocaleString('en-US')} ${one}${n === 1 ? '' : 's'}`;
const ago = at => {
  const m = Math.floor((Date.now() - at) / 6e4);
  return m < 1 ? 'Just now' : m < 60 ? `${many(m, 'minute')} ago` : m < 1440 ? `${many(Math.floor(m / 60), 'hour')} ago` : m < 10080 ? `${many(Math.floor(m / 1440), 'day')} ago` : new Date(at).toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric'});
};
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
// What went wrong, for the person who typed it. What they typed is always still there.
const wrong = (r, what) => {
  const minutes = Math.max(1, Math.ceil((r?.wait || 0) / 6e4));
  if (r?.error === 'words') return `Please take out ${list(r.words.map(w => `“${w}”`))} and post it again.`;
  if (r?.error === 'wait') return `You’ve sent a lot in a short time. Please try again in ${minutes > 90 ? many(Math.ceil(minutes / 60), 'hour') : many(minutes, 'minute')}.`;
  if (r?.error === 'full') return what === 'files' ? 'Files can’t be taken right now. Remove them to send the text on its own.' : 'This can’t be sent right now. Please try again later.';
  if (r?.error === 'busy') return 'Too many files are arriving right now. Please try again in a minute.';
  return `Your ${what === 'comment' ? 'comment' : 'correction'} couldn’t be sent. Please try again.`;
};

const link = make('a', {textContent: 'submit a correction'});
const footer = make('footer', {className: 'tk-footer'}, 'We gathered this information from public sources online and may have made mistakes. If you spot an error, ', link, ' with supporting evidence. We’ll review it and fix any errors.');
page.append(footer);

function build(first) {
  const most = first.most, saved = keep(tab, DRAFT) || {};
  const area = (label, hint, rows) => make('textarea', {placeholder: hint, rows, ariaLabel: label});
  const note = () => { const n = make('p', {className: 'tk-n', role: 'status'}); n.say = (t, bad) => { n.textContent = t; n.classList.toggle('bad', !!bad); }; return n; };
  // Grows with what's typed, where the browser can't do that by itself.
  const grow = t => { if (!CSS.supports('field-sizing', 'content')) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; } };
  const over = (t, limit) => { const n = t.value.trim().length - limit; return n > 0 ? `That’s ${many(n, 'character')} too long.` : ''; };

  /* comments */
  const ct = area('Comment', 'Write a comment', 3), cn = make('input', {type: 'text', placeholder: 'Name (optional)', ariaLabel: 'Name (optional)', maxLength: most.name, autocomplete: 'nickname'});
  const cb = make('button', {type: 'submit', className: 'tk-b p', textContent: 'Post'}), cs = note(), count = make('span'), ol = make('ol', {className: 'tk-l'}), older = make('button', {type: 'button', className: 'tk-b', textContent: 'Show more'});
  const cf = make('form', {className: 'tk-c', noValidate: true}, ct, make('div', {className: 'tk-f'}, cn, cb));
  const row = c => make('li', {}, make('div', {className: 'tk-w'}, make('b', {textContent: c.name || 'Anonymous'}), make('time', {dateTime: new Date(c.at).toISOString(), textContent: ago(c.at)})), make('p', {textContent: c.text}));
  let total = first.total, last = first.comments.at(-1)?.id, posting = false, ckey = newKey();
  const tally = () => { count.textContent = total || ''; };
  let rest = first.comments.slice(matchMedia('(max-width:899px)').matches ? 5 : 20), more = first.more;
  ol.append(...first.comments.slice(0, first.comments.length - rest.length).map(row)); older.hidden = !more && !rest.length; tally();
  older.onclick = async () => {
    if (rest.length) { ol.append(...rest.map(row)); rest = []; older.hidden = !more; return; }
    older.disabled = true;
    try { const r = await (await fetch(`${HOME}/comments?subject=${subject}&before=${last}`, {signal: AbortSignal.timeout(15e3)})).json(); if (!r.comments) throw 0; ol.append(...r.comments.map(row)); last = r.comments.at(-1)?.id ?? last; more = r.more; older.hidden = !more; older.textContent = 'Show more'; }
    catch { older.textContent = 'Couldn’t load more. Try again'; }
    older.disabled = false;
  };
  cf.onsubmit = async e => {
    e.preventDefault(); if (posting || cb.disabled) return;
    posting = true; ct.readOnly = cn.readOnly = true; cb.textContent = 'Posting'; cs.say(''); ready();
    let r; try { r = await (await fetch(`${HOME}/comments`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({subject, key: ckey, text: ct.value, name: cn.value}), signal: AbortSignal.timeout(20e3)})).json(); } catch {}
    posting = false; ct.readOnly = cn.readOnly = false; cb.textContent = 'Post';
    if (r?.comment) { ol.prepend(row(r.comment)); last ??= r.comment.id; total++; tally(); ct.value = ''; ckey = newKey(); keep(always, 'talk:name', cn.value.trim()); cs.say('Your comment is posted.'); grow(ct); save(); } else cs.say(wrong(r, 'comment'), true);
    ready();
  };

  /* corrections */
  const xt = area('What is wrong on this page?', 'What is wrong on this page?', 3), pick = make('input', {type: 'file', multiple: true, hidden: true}), files = make('ul', {className: 'tk-a', hidden: true});
  const xa = make('button', {type: 'button', className: 'tk-b'}, icon(CLIP), 'Attach files'), xb = make('button', {type: 'submit', className: 'tk-b p', textContent: 'Send'}), xs = note();
  const xf = make('form', {className: 'tk-c', noValidate: true}, xt, files, pick, make('div', {className: 'tk-f'}, xa, xb));
  let held = [], sending = false, xkey = newKey(), pasted = 0;
  const show = () => {
    files.hidden = !held.length;
    files.replaceChildren(...held.map(h => h.li));
  };
  const remove = h => { const i = held.indexOf(h); h.li.contains(document.activeElement) && document.activeElement.blur(); held.splice(i, 1); URL.revokeObjectURL(h.url); show(); xs.say(''); changed(); (held[Math.min(i, held.length - 1)]?.li.querySelector('button') || xa).focus({preventScroll: true}); };
  const add = list => {
    if (sending) return;
    const said = [];
    for (const f of list) {
      if (f.size > most.file) { said.push(`${f.name} is ${size(f.size)}. Each file can be up to ${size(most.file)}.`); continue; }
      if (held.length >= most.files) { said.push(`You can attach up to ${most.files} files.`); break; }
      if (held.reduce((n, h) => n + h.file.size, 0) + f.size > most.together) { said.push(`All the files together can be up to ${size(most.together)}.`); break; }
      const h = {file: f}, name = f.name || 'File', dot = name.lastIndexOf('.'), kind = make('span', {className: 'tk-k', textContent: dot > 0 && name.length - dot < 6 ? name.slice(dot + 1).toUpperCase() : 'FILE'});
      // A picture is shown from this device. One the browser can't open keeps its letters.
      if (/^image\//.test(f.type)) { h.url = URL.createObjectURL(f); const i = make('img', {alt: '', src: h.url}); i.onload = () => kind.replaceChildren(i); }
      const x = make('button', {type: 'button', ariaLabel: `Remove ${name}`}, icon(X)); x.dataset.tip = 'Remove'; x.onclick = () => { if (!sending) remove(h); };
      h.li = make('li', {}, kind, make('span', {className: 'tk-m'}, make('b', {textContent: name}), make('small', {textContent: size(f.size)})), x); held.push(h);
    }
    show(); xs.say(said.join(' '), true); changed();
  };
  xa.onclick = () => pick.click(); pick.onchange = () => { add([...pick.files]); pick.value = ''; };
  xf.addEventListener('paste', e => {
    const got = [...e.clipboardData.files], text = e.clipboardData.getData('text/plain').trim(); if (!got.length) return;
    // A copied file brings its name along as text, and a spreadsheet brings a picture of itself. The first is a file, the second is text.
    if (text && !text.split(/[\r\n]+/).every(l => got.some(f => l.endsWith(f.name)))) return;
    e.preventDefault(); add(got.map(f => /^image\.\w+$/.test(f.name) ? new File([f], `Pasted picture${pasted++ ? ` ${pasted}` : ''}.${f.name.split('.').pop()}`, {type: f.type}) : f));
  });
  // A file dropped beside the box would replace the page, and what's been typed with it.
  const carries = e => [...e.dataTransfer?.types || []].includes('Files'), over_ = e => xf.contains(e.target) && !sending;
  addEventListener('dragover', e => { if (!carries(e)) return; e.preventDefault(); const o = over_(e); e.dataTransfer.dropEffect = o ? 'copy' : 'none'; xf.classList.toggle('drop', o); });
  addEventListener('dragleave', e => { if (!e.relatedTarget) xf.classList.remove('drop'); });
  addEventListener('drop', e => {
    if (!carries(e)) return; e.preventDefault(); xf.classList.remove('drop'); if (!over_(e)) return;
    const folder = [...e.dataTransfer.items].some(i => i.webkitGetAsEntry?.()?.isDirectory), got = [...e.dataTransfer.files];
    if (folder) xs.say('A folder can’t be attached. Please add the files inside it, or zip it first.', true); else add(got);
  });
  xf.onsubmit = e => {
    e.preventDefault(); if (sending || xb.disabled) return;
    sending = true; xt.readOnly = true; xb.textContent = 'Sending'; xs.say(''); ready();
    const head = new TextEncoder().encode(JSON.stringify({subject, key: xkey, text: xt.value, files: held.map(h => ({name: h.file.name, size: h.file.size}))})), n = new DataView(new ArrayBuffer(4)); n.setUint32(0, head.length);
    const x = new XMLHttpRequest(); x.open('POST', `${HOME}/corrections`); x.setRequestHeader('Content-Type', 'application/octet-stream'); x.timeout = 6e5;
    if (held.length) x.upload.onprogress = p => { if (p.total) xb.textContent = `Sending ${Math.min(99, Math.floor(100 * p.loaded / p.total))}%`; };
    x.onloadend = () => {
      let r; try { r = JSON.parse(x.responseText); } catch {}
      sending = false; xt.readOnly = false; xb.textContent = 'Send';
      if (r?.ok) { held.forEach(h => URL.revokeObjectURL(h.url)); held = []; show(); xt.value = ''; xkey = newKey(); grow(xt); save(); xd.classList.add('sent'); xs.say('Thank you. Your correction was sent.'); } else xs.say(wrong(r, held.length ? 'files' : 'correction'), true);
      ready();
    };
    x.send(new Blob([n.buffer, head, ...held.map(h => h.file)]));
  };

  /* both */
  const save = () => keep(tab, DRAFT, ct.value || xt.value ? {c: ct.value, x: xt.value} : '');
  const ready = () => {
    cb.disabled = posting || !ct.value.trim() || !!over(ct, most.comment); xb.disabled = sending || !(xt.value.trim() || held.length) || !!over(xt, most.correction);
    xa.disabled = sending; cf.classList.toggle('busy', posting); xf.classList.toggle('busy', sending);
  };
  // Changing what will be sent makes it a new send, not a repeat of one that may have arrived.
  const changed = () => { xkey = newKey(); ready(); };
  ct.oninput = () => { ckey = newKey(); cs.say(over(ct, most.comment), true); grow(ct); save(); ready(); }; cn.oninput = () => { ckey = newKey(); };
  xt.oninput = () => { xs.say(over(xt, most.correction), true); grow(xt); save(); changed(); };
  ct.value = saved.c || ''; xt.value = saved.x || ''; cn.value = keep(always, 'talk:name') || '';
  // The correction form opens from a button, so the page has one text box: the comment.
  const shut = make('button', {type: 'button', className: 'ib', ariaLabel: 'Close'}, icon(X)), fix = make('button', {type: 'button', className: 'tk-b tk-fix', textContent: 'Submit a correction'});
  const xd = make('dialog', {id: 'submit-correction', className: 'tk-d', ariaLabel: 'Submit a correction'}, make('div', {}, make('div', {className: 'tk-h'}, make('h2', {textContent: 'Submit a correction'}), shut), xf, xs));
  // One dialog and one draft, including files, whichever entry point the reader uses.
  link.href = '#' + xd.id;
  for (const trigger of [fix, link]) {
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-controls', xd.id);
    trigger.onclick = openCorrection;
  }
  function openCorrection(e) {
    e.preventDefault();
    if (xd.classList.contains('sent')) { xd.classList.remove('sent'); xs.say(''); }
    xd.showModal(); grow(xt); xt.focus();
  }
  shut.onclick = () => xd.close(); xd.addEventListener('pointerdown', e => { if (e.target === xd) xd.close(); });
  const box = make('section', {className: 'talk'}, make('div', {className: 'tk-h'}, make('h2', {}, 'Comments', count), fix), cf, cs, ol, older);

  // Escape in the comment only leaves the field, and in the correction it closes the form and keeps what's in it.
  // It never leaves the page while something would be lost. A typed correction is saved, attached files aren't.
  const unsent = () => ct.value.trim() || held.length || posting || sending;
  box.addEventListener('keydown', e => { if (e.key !== 'Escape' || !/INPUT|TEXTAREA/.test(e.target.tagName)) return; e.stopPropagation(); if (!e.isComposing) e.target.blur(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && unsent() && !document.querySelector('dialog[open]') && !document.body.classList.contains('filtering') && !document.activeElement?.closest('.search')) e.stopPropagation(); });
  footer.before(box, xd); grow(ct); ready();
}

async function load() {
  if (!HOME) return;
  try {
    const res = await fetch(`${HOME}/comments?subject=${encodeURIComponent(subject)}`, {signal: AbortSignal.timeout(15e3)});
    if (res.ok) return await res.json();
  } catch { /* The story and footer remain readable without the service. */ }
}
load().then(first => {
  if (first?.most && Array.isArray(first.comments)) build(first);
  else footer.append(' Corrections are temporarily unavailable.');
});
})();
