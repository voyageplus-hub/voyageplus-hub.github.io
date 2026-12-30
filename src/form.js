// The creators' form (new\index.html). D is the draft; the preview is drawn by the same code as a real creator's page.
// It saves one zip: page.json and the pictures, made ready for the hub. It opens such a zip again, or a page.json and
// pictures that an AI agent wrote. Nothing leaves the browser.
{
  'use strict';
  const P = self.HubPages, $ = i => document.getElementById(i), esc = P.esc, L = P.LIMITS;
  const KEY = 'vplus-hub-draft', all = s => [...document.querySelectorAll(s)];
  const world = () => ({ title: '', link: '', text: '', description: '', talk: '', uses: [] }), mod = () => ({ title: '', from: '', text: '' });
  const blank = () => ({ name: '', about: '', where: '', colour: 'navy', ok: false, worlds: [world()], modules: [] });
  let D = blank(), hub = { pages: [], modules: [] }, tab = 0;   // tab: what the preview shows, 0 the page, then its worlds
  let me = null;   // the creator's own picture: { name, bytes, type, url, w, h, i }
  const pics = new Map();   // world -> its pictures, the main one first: [{ name, caption, bytes, type, url, w, h }]
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && Array.isArray(o.worlds) && Array.isArray(o.modules)) D = Object.assign(blank(), o); } catch (e) {}
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} };
  const own = t => 'own:' + t, usable = () => [...hub.modules.map(m => [m.id, m.title + ' by ' + m.by]), ...D.modules.filter(m => m.title).map(m => [own(m.title), m.title + ' (yours)'])];
  const filled = w => w.title.trim() || w.link.trim() || w.text.trim();
  // an untouched world row does not count when the creator only has modules
  const shown = () => D.worlds.filter(w => filled(w) || (!D.modules.length && D.worlds.length === 1));
  const listed = l => l.map((p, n) => n && p.caption.trim() ? { file: p.name, caption: p.caption.trim() } : { file: p.name });
  const entry = (files, face) => ({ voyagePlusHub: 1, page: P.slug(D.name), name: D.name.trim(), about: D.about.trim(), where: D.where.trim(), colour: D.colour, ...(face || me ? { picture: face || me.name } : {}),
    worlds: shown().map(w => ({ title: w.title.trim(), link: w.link.trim(), text: w.text.trim(), ...((w.description || '').trim() ? { description: w.description.trim() } : {}), ...((w.talk || '').trim() ? { talk: w.talk.trim() } : {}), uses: w.uses.map(u => u.startsWith('own:') ? u.slice(4) : u), pictures: listed((files || pics).get(w) || []) })),
    modules: D.modules.map(m => ({ title: m.title.trim(), from: P.repo(m.from) ? 'github:' + P.repo(m.from) : m.from.trim(), text: m.text.trim() })) });

  // ---------- pictures ----------
  const kind = b => b[0] === 255 && b[1] === 216 ? 'image/jpeg' : b[0] === 137 && b[1] === 80 ? 'image/png' : b[0] === 82 && b[1] === 73 && b[8] === 87 && b[9] === 69 ? 'image/webp' : '';
  const dataUrl = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
  async function picture(name, bytes, caption) {
    const type = kind(bytes); if (!type || bytes.length > 30e6) return null;
    try { const url = await dataUrl(new Blob([bytes], { type })), i = new Image(); i.src = url; await i.decode(); return { name, caption: caption || '', bytes, type, url, w: i.naturalWidth, h: i.naturalHeight, i }; } catch (e) { return null; }
  }
  // as the hub wants it: 1600 pixels wide at most, WebP (JPG in a browser that can't write WebP)
  async function ready(p) {
    if (p.w <= 1600 && p.bytes.length <= 5e5 && p.type !== 'image/png') return p;
    const c = document.createElement('canvas'); c.width = Math.min(1600, p.w); c.height = Math.round(p.h * c.width / p.w);
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(p.i, 0, 0, c.width, c.height);
    const to = (t, q) => new Promise(ok => c.toBlob(ok, t, q)); let b = await to('image/webp', .86); if (!b || b.type !== 'image/webp') b = await to('image/jpeg', .88);
    return { ...p, bytes: new Uint8Array(await b.arrayBuffer()), type: b.type };
  }

  // the creator's own picture: a square from the middle, 640 pixels
  async function square(p) {
    const a = Math.min(p.w, p.h), n = Math.min(640, a), c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(p.i, (p.w - a) / 2, (p.h - a) / 2, a, a, 0, 0, n, n);
    const to = (t, q) => new Promise(ok => c.toBlob(ok, t, q)); let b = await to('image/webp', .88); if (!b || b.type !== 'image/webp') b = await to('image/jpeg', .9);
    return { bytes: new Uint8Array(await b.arrayBuffer()), kind: b.type === 'image/webp' ? 'webp' : 'jpg' };
  }

  // ---------- zip: written without compression, read with or without ----------
  const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = b => { let c = -1; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  function zip(files) {
    const parts = [], dir = []; let at = 0;
    const head = (sig, n, f, where) => { const c = where !== undefined, h = new DataView(new ArrayBuffer(c ? 46 : 30)); let o = 0; const u2 = v => { h.setUint16(o, v, true); o += 2; }, u4 = v => { h.setUint32(o, v, true); o += 4; };
      u4(sig); if (c) u2(20); u2(20); u2(0x800); u2(0); u2(0); u2(0x21); u4(f.crc); u4(f.bytes.length); u4(f.bytes.length); u2(n.length); u2(0); if (c) { u2(0); u2(0); u2(0); u4(0); u4(where); } return new Uint8Array(h.buffer); };
    for (const f of files) { const n = new TextEncoder().encode(f.name); f.crc = crc(f.bytes); const h = head(0x04034b50, n, f); dir.push(head(0x02014b50, n, f, at), n); parts.push(h, n, f.bytes); at += h.length + n.length + f.bytes.length; }
    const size = dir.reduce((s, x) => s + x.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
    return new Blob([...parts, ...dir, new Uint8Array(e.buffer)], { type: 'application/zip' });
  }
  async function unzip(b) {
    const v = new DataView(b.buffer, b.byteOffset, b.length), out = []; let e = b.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw 0;
    let at = v.getUint32(e + 16, true), left = 80e6;
    for (let i = 0, n = Math.min(200, v.getUint16(e + 10, true)); i < n; i++) {
      const how = v.getUint16(at + 10, true), size = v.getUint32(at + 20, true), full = v.getUint32(at + 24, true), nl = v.getUint16(at + 28, true), lo = v.getUint32(at + 42, true), name = new TextDecoder().decode(b.subarray(at + 46, at + 46 + nl));
      at += 46 + nl + v.getUint16(at + 30, true) + v.getUint16(at + 32, true); left -= full; if (left < 0) throw 0; if (/\/$|^__MACOSX/.test(name)) continue;
      const ds = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true), raw = b.subarray(ds, ds + size);
      if (how !== 0 && how !== 8) throw 0; let bytes = raw;
      if (how === 8) { const r = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), got = []; let sum = 0; for (;;) { const x = await r.read(); if (x.done) break; sum += x.value.length; if (sum > full) throw 0; got.push(x.value); } bytes = new Uint8Array(await new Blob(got).arrayBuffer()); }
      out.push({ name, bytes });
    }
    return out;
  }

  // ---------- opening a file: a zip from here, or page.json with its pictures ----------
  async function open(list) {
    let files = []; const notes = [];
    for (const f of list) { const x = { name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) }; if (x.bytes[0] === 80 && x.bytes[1] === 75) { try { files.push(...await unzip(x.bytes)); } catch (e) { notes.push(f.name + " can't be opened. Unzip it, then choose the files inside."); } } else files.push(x); }
    const texts = files.filter(f => /\.(json|txt|md)$/i.test(f.name)).sort((a, b) => /page\.json$/i.test(b.name) - /page\.json$/i.test(a.name)); let d = null, broken = '';
    for (const f of texts) { const t = new TextDecoder().decode(f.bytes), a = t.indexOf('{'); if (a < 0) continue; try { const o = JSON.parse(t.slice(a, t.lastIndexOf('}') + 1)); if (o && o.voyagePlusHub === 1 && Array.isArray(o.worlds || [])) { d = o; break; } } catch (e) { broken = broken || `${f.name} isn't whole JSON: ${e.message}.`; } }
    if (!d) { opened([...notes, broken || 'There is no page.json in what you chose. Choose it together with your pictures.'], true); return; }
    const s = v => typeof v === 'string' ? v.trim() : '', shots = files.filter(f => kind(f.bytes)), used = new Set();
    await known; const mods = (Array.isArray(d.modules) ? d.modules : []).slice(0, 12).map(m => ({ title: s(m.title), from: s(m.from), text: s(m.text) }));
    pics.clear(); me = null; D = { ...blank(), name: s(d.name), about: s(d.about), where: s(d.where), colour: P.COLOURS.includes(d.colour) ? d.colour : 'navy', modules: mods, worlds: [] };
    if (d.colour && D.colour !== d.colour) notes.push(`There is no colour "${d.colour}". Pick one below.`);
    if (s(d.picture)) { const f = shots.find(f => P.fileKey(f.name) === P.fileKey(s(d.picture))); if (!f) notes.push(`Your own picture, ${s(d.picture)}, is missing. Choose it together with page.json.`); else { used.add(f); me = await picture(f.name.replace(/^.*\//, ''), f.bytes); if (!me) notes.push(f.name + " can't be shown. Save it as JPG, PNG or WebP."); } }
    for (const w of (d.worlds || []).slice(0, 12)) {
      const x = { title: s(w.title), link: s(w.link), text: s(w.text), description: s(w.description), talk: s(w.talk), uses: [] }, name = x.title || 'A world'; D.worlds.push(x);
      for (const u of Array.isArray(w.uses) ? w.uses.map(s).filter(Boolean) : []) { const h = hub.modules.find(m => m.id === u) || hub.modules.find(m => m.title === u); if (mods.some(m => m.title === u)) x.uses.push(own(u)); else if (h) x.uses.push(h.id); else notes.push(`"${name}" uses ${u}, which is neither on the Hub nor among your modules here.`); }
      const want = (Array.isArray(w.pictures) ? w.pictures : []).map(p => typeof p === 'string' ? { file: p } : p || {}).filter(p => s(p.file)), got = [];
      if (want.length > P.PICTURES) notes.push(`"${name}" has ${want.length} pictures. The first ${P.PICTURES} are taken.`);
      for (const p of want.slice(0, P.PICTURES)) { const f = shots.find(f => !used.has(f) && P.fileKey(f.name) === P.fileKey(p.file)); if (!f) { notes.push(`The picture ${p.file} for "${name}" is missing. Choose it together with page.json.`); continue; } used.add(f); const q = await picture(f.name.replace(/^.*\//, ''), f.bytes, s(p.caption)); if (q) got.push(q); else notes.push(f.name + " can't be shown. Save it as JPG, PNG or WebP."); }
      if (got.length) pics.set(x, got);
    }
    for (const f of shots) if (!used.has(f)) notes.push(`${f.name} is named nowhere in page.json.`);
    if (!D.worlds.length && !mods.length) D.worlds.push(world());
    rows(); keep(); draw(); opened(notes);
  }
  const opened = (notes, bad) => { $('opened').hidden = false; $('opened').innerHTML = `<b>${bad ? "That didn't open." : notes.length ? 'Opened. Look at this first:' : 'Opened. Look it over, tick the box at the end and save it.'}</b>${notes.length ? `<ul>${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}`; };

  // ---------- drawing ----------
  const field = (l, i, k, label, max, more) => `<label class="f"><span>${label}</span>${k === 'text' || k === 'description' ? `<textarea id="${l}${i}-${k}" data-l="${l}" data-i="${i}" data-k="${k}" maxlength="${max}" ${more || ''}>${esc(D[l][i][k] || '')}</textarea>` : `<input id="${l}${i}-${k}" data-l="${l}" data-i="${i}" data-k="${k}" maxlength="${max}" value="${esc(D[l][i][k])}" ${more || ''}>`}`;
  function rows() {
    for (const k of ['name', 'about', 'where']) $('d-' + k).value = D[k]; $('d-ok').checked = D.ok;
    $('tints').innerHTML = P.COLOURS.map(t => `<button type="button" class="c-${t}" data-tint="${t}" aria-label="${t}" aria-pressed="${t === D.colour}"></button>`).join('');
    face(); $('worldrows').innerHTML = D.worlds.map((w, i) => `<div class="item">${D.worlds.length > 1 ? `<div class="t"><b>World ${i + 1}</b><button type="button" class="link" data-less="worlds" data-i="${i}">Remove</button></div>` : ''}
${field('worlds', i, 'title', 'Title', L.title)}</label>${field('worlds', i, 'link', 'Link to its page on Voyage', 200, 'inputmode="url" placeholder="https://voyage.io/world/..."')}</label>
${field('worlds', i, 'text', 'In short', L.text)}<small>Up to ${L.text} characters, for the front page and your page. Say what Voyage+ adds, too.</small></label>
${field('worlds', i, 'description', 'Description', L.description, 'class="long"')}<small>For the world's own page. You can paste the text of its page on Voyage. Markdown works: <code># heading</code>, <code>**bold**</code>, <code>- list</code>, <code>[link](https://...)</code>. <a href="../guides/your-page/#what-to-write-in-the-description" target="_blank">What to write</a></small></label>
${field('worlds', i, 'talk', 'Its topic on Discord, if it has one', 160, 'inputmode="url" placeholder="https://discord.com/channels/..."')}<small>Right-click the topic on Discord, then Copy Link.</small></label>
<div class="f"><label for="worlds${i}-pic"><b>Pictures</b></label><small>Best: 16:9, 1600 x 900 pixels. At least 1200 wide. Up to ${P.PICTURES}.</small><div class="shots" data-shots="${i}"></div><input type="file" id="worlds${i}-pic" data-pic="${i}" accept="image/png,image/jpeg,image/webp" multiple></div>
<div class="f" ${usable().length ? '' : 'hidden'} data-usebox><b>Modules it uses</b><div class="ticks" data-uses="${i}"></div></div></div>`).join('');
    $('nomods').hidden = D.modules.length > 0; $('addmod').textContent = D.modules.length ? 'Add another module' : 'Add a module';
    $('modrows').innerHTML = D.modules.map((m, i) => `<div class="item"><div class="t"><b>${D.modules.length > 1 ? 'Module ' + (i + 1) : 'Module'}</b><button type="button" class="link" data-less="modules" data-i="${i}">Remove</button></div>
${field('modules', i, 'title', 'Name', L.module)}</label>${field('modules', i, 'from', 'Its GitHub address', 160, 'inputmode="url" placeholder="github.com/tom/calendar"')}<small>We read its version, permissions and key from there.</small></label>${field('modules', i, 'text', 'What it does', L.does)}</label></div>`).join('');
    ticks(); D.worlds.forEach((w, i) => shots(i));
  }
  function face() {
    const odd = me ? [Math.abs(me.w / me.h - 1) > .03 ? "It isn't square, so its edges are cut off" : '', Math.min(me.w, me.h) < 400 ? 'It is small and will look soft' : ''].filter(Boolean) : [];
    $('me').innerHTML = me ? `<div class="shot1 me"><img src="${me.url}" alt=""><div><small class="${odd.length ? 'odd' : 'fits'}">${me.w} x ${me.h} pixels. ${odd.length ? odd.join('. ') + '.' : 'It fits.'}</small><div class="row"><button type="button" class="link" id="nome">Remove<span class="sr"> your picture</span></button></div></div></div>` : ''; $('d-pic').hidden = !!me;
  }
  function ticks() {
    const l = usable();
    for (const b of all('[data-usebox]')) b.hidden = !l.length;
    for (const b of all('[data-uses]')) { const i = +b.dataset.uses; b.innerHTML = l.map(([id, t], n) => `<label class="tick"><input type="checkbox" id="use${i}-${n}" data-use="${i}" value="${esc(id)}" ${D.worlds[i].uses.includes(id) ? 'checked' : ''}><span>${esc(t)}</span></label>`).join(''); }
  }
  // the pictures of one world, each cut to the shape the hub shows
  function shots(i) {
    const l = pics.get(D.worlds[i]) || [], box = document.querySelector(`[data-shots="${i}"]`);
    box.innerHTML = l.map((p, n) => { const f = P.fit(p.w, p.h); return `<div class="shot1"><img src="${p.url}" alt=""><div>${n ? `<label class="f"><span>Caption</span><input id="cap${i}-${n}" data-cap="${i}" data-n="${n}" maxlength="${L.caption}" value="${esc(p.caption)}" placeholder="What players see here"></label>` : `<b>Main picture</b><small>On the front page, on your page and in shared links. Use the one with the title, and keep the title away from the edges: some screens cut a little off the sides.</small>`}
<small class="${f.length ? 'odd' : 'fits'}">${p.w} x ${p.h} pixels. ${f.length ? f.map(x => esc(x) + '.').join(' ') : 'It fits.'}</small><div class="row">${n ? `<button type="button" class="link" data-first="${i}" data-n="${n}">Make it the main one</button>` : ''}<button type="button" class="link" data-drop="${i}" data-n="${n}">Remove<span class="sr"> ${esc(p.name)}</span></button></div></div></div>`; }).join('');
    $(`worlds${i}-pic`).hidden = l.length >= P.PICTURES;
  }
  function draw() {
    const c = entry(), n = P.lacks(c, s => hub.pages.includes(s)); if (!D.ok) n.push('The tick above: published worlds, and your own work or with permission');
    const v = { ...c, name: c.name || 'Your name', about: c.about || 'A sentence or two about you.', where: c.where || 'Where players can reach you',
      worlds: c.worlds.map(w => ({ ...w, title: w.title || 'Your world', text: w.text || 'In short, what it is about.' })), modules: c.modules.map(m => ({ ...m, title: m.title || 'Your module', text: m.text || 'What it does.' })) };
    const l = shown(), top = $('prev').scrollTop, of = i => pics.get(l[i]) || [];
    // the page itself, or the page of one of its worlds
    if (tab > v.worlds.length) tab = 0;
    $('tabs').innerHTML = ['Your page', ...v.worlds.map(w => w.title)].map((t, i) => `<button type="button" data-tab="${i}" aria-pressed="${i === tab}">${esc(t)}</button>`).join(''); $('tabs').hidden = !v.worlds.length;
    const o = { root: '../', me: me && me.url, module: id => hub.modules.find(m => m.id === id) || null, pic: (w, i) => of(i).length ? `<img src="${of(i)[0].url}" alt="">` : '<div class="nopic">Your picture</div>', all: (w, i) => of(i).length ? of(i).map((u, n) => ({ src: u.url, name: n ? u.caption.trim() : '' })) : [{ html: '<div class="nopic">Your picture</div>', src: '', name: '' }] };
    $('prev').innerHTML = (tab ? P.world(v, tab - 1, { ...o, preview: true }) : P.creator(v, o)).replace(/ id="line-[^"]*"/g, '');
    $('prev').scrollTop = top; $('after').hidden = true;
    $('slug').textContent = 'Your page: ' + $('form').dataset.address + (c.page || 'your-name');
    $('out').textContent = JSON.stringify(c, null, 1); $('save').disabled = $('copyout').disabled = n.length > 0;
    $('missing').innerHTML = n.length ? `<b>Still needed</b><ul class="need">${n.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
  }
  const said = t => { $('said').textContent = t; $('after').hidden = false; };
  async function save() {
    const b = $('save'), was = b.textContent; b.disabled = true; b.textContent = 'Saving...';
    try {
      const names = new Map(), files = [], page = P.slug(D.name);
      for (const w of shown()) { const l = []; for (const p of pics.get(w) || []) { const q = await ready(p), name = `${P.slug(w.title) || 'world'}-${l.length + 1}.${q.type === 'image/webp' ? 'webp' : q.type === 'image/png' ? 'png' : 'jpg'}`; let n = name, k = 2; while (files.some(f => f.name === n)) n = name.replace('.', `-${k++}.`); files.push({ name: n, bytes: q.bytes }); l.push({ ...p, name: n }); } names.set(w, l); }
      let own = ''; if (me) { const q = await square(me); own = 'me.' + q.kind; files.unshift({ name: own, bytes: q.bytes }); }
      const z = zip([{ name: 'page.json', bytes: new TextEncoder().encode(JSON.stringify(entry(names, own), null, 1) + '\n') }, ...files]), a = document.createElement('a'), url = URL.createObjectURL(z);
      a.href = url; a.download = page + '-hub.zip'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
      said(`Saved as ${page}-hub.zip, ${(z.size / 1048576).toFixed(1)} MB.${z.size > 9.5e6 ? ' Discord may refuse a file this large. Take out a few pictures if it does.' : ''} Now post that file`);
    } catch (e) { said("It couldn't be saved here. Copy the text below instead, and post it with your pictures"); }
    b.textContent = was; b.disabled = false;
  }

  $('form').addEventListener('submit', e => e.preventDefault());
  $('form').addEventListener('input', async e => {
    const t = e.target, d = t.dataset;
    if (t.id === 'openfile') { const l = [...t.files]; t.value = ''; if (l.length) await open(l); return; }
    if (t.id === 'd-pic') { const f = t.files[0]; t.value = ''; if (f) { const p = await picture(f.name, new Uint8Array(await f.arrayBuffer())); if (p) me = p; face(); draw(); if (!p) $('me').innerHTML = `<small class="odd">${esc(f.name)} can't be shown. Save it as JPG, PNG or WebP.</small>`; } return; }
    if (d.pic !== undefined) {
      const i = +d.pic, w = D.worlds[i], l = pics.get(w) || [], files = [...t.files]; t.value = '';
      for (const f of files.slice(0, P.PICTURES - l.length)) { const p = await picture(f.name, new Uint8Array(await f.arrayBuffer())); if (p) l.push(p); }
      if (l.length && D.worlds.includes(w)) pics.set(w, l); shots(D.worlds.indexOf(w)); draw(); return;
    }
    if (d.cap !== undefined) pics.get(D.worlds[+d.cap])[+d.n].caption = t.value;
    else if (t.id === 'd-ok') D.ok = t.checked;
    else if (d.use !== undefined) { const w = D.worlds[+d.use]; w.uses = t.checked ? [...w.uses, t.value] : w.uses.filter(x => x !== t.value); }
    else if (d.l) { const o = D[d.l][+d.i]; if (d.l === 'modules' && d.k === 'title') D.worlds.forEach(w => { w.uses = w.uses.map(u => o.title && u === own(o.title) ? own(t.value) : u).filter(u => u !== 'own:'); }); o[d.k] = t.value; if (d.l === 'modules' && d.k === 'title') ticks(); }
    else if (d.k) D[d.k] = t.value;
    keep(); draw();
  });
  $('form').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.first !== undefined || d.drop !== undefined) { const i = +(d.first || d.drop), l = pics.get(D.worlds[i]), [p] = l.splice(+d.n, 1); if (d.first !== undefined) l.unshift(p); else if (!l.length) pics.delete(D.worlds[i]); shots(i); draw(); ($(`cap${i}-1`) || $(`worlds${i}-pic`)).focus(); return; }
    if (d.tint) { D.colour = d.tint; rows(); $('tints').querySelector('[aria-pressed=true]').focus(); }
    else if (d.more) { D[d.more].push(d.more === 'worlds' ? world() : mod()); rows(); $(d.more + (D[d.more].length - 1) + '-title').focus(); }
    else if (d.less) { const o = D[d.less].splice(+d.i, 1)[0]; pics.delete(o); if (d.less === 'modules') D.worlds.forEach(w => { w.uses = w.uses.filter(u => u !== own(o.title)); }); rows(); $(d.less === 'modules' ? 'addmod' : 'addworld').focus(); }
    else if (b.id === 'nome') { me = null; face(); draw(); $('d-pic').focus(); return; }
    else if (b.id === 'clear') { D = blank(); pics.clear(); me = null; $('opened').hidden = true; rows(); $('d-name').focus(); }
    else if (b.id === 'save') return save();
    else if (b.id === 'copyout') { try { await navigator.clipboard.writeText('```json\n' + $('out').textContent + '\n```'); said('Copied. Now paste it'); } catch (x) { said('Your browser blocked the copy. Select the text and copy it by hand, then post it'); } return; }
    else return;
    keep(); draw();
  });
  $('tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (!b) return; tab = +b.dataset.tab; draw(); $('prev').scrollTop = 0; $('tabs').querySelector('[aria-pressed=true]').focus(); });
  rows(); draw();
  const known = fetch('../hub.json').then(r => r.json()).then(h => { hub = h; ticks(); draw(); }).catch(() => {});
}
