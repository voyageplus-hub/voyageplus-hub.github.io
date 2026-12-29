// What the hub does in the browser: copy buttons, the install steps, the browser picker and the creators' form.
{
  'use strict';
  const P = self.HubPages, $ = i => document.getElementById(i), esc = P.esc;
  async function copy(text, b) {
    const was = b.textContent;
    try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch (e) { b.textContent = 'Select it and copy'; }
    setTimeout(() => { b.textContent = was; }, 1600);
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || b.closest('[inert]')) return;
    if (b.dataset.copy) copy($(b.dataset.copy).textContent, b);
    if (b.dataset.file) { try { const r = await fetch(b.dataset.file); if (!r.ok) throw 0; copy(await r.text(), b); } catch (x) { b.textContent = 'It did not load. Use the download.'; } }
    if (b.id === 'i-close') $('install').close();
  });

  // ---- Get Voyage+: the address and the place of the switch for the visitor's browser
  if ($('seg')) {
    const B = { Chrome: ['chrome://extensions', 'top right'], Brave: ['brave://extensions', 'top right'], Edge: ['edge://extensions', 'on the left'], 'Opera or Vivaldi': ['chrome://extensions', 'near the top'] };
    let now = /Edg\//.test(navigator.userAgent) ? 'Edge' : navigator.brave ? 'Brave' : /OPR\/|Vivaldi/.test(navigator.userAgent) ? 'Opera or Vivaldi' : 'Chrome';
    const draw = () => {
      $('seg').innerHTML = Object.keys(B).map(n => `<button type="button" aria-pressed="${n === now}">${n}</button>`).join('');
      $('ext').textContent = B[now][0]; $('devwhere').textContent = "It's " + B[now][1] + ' on that page.'; $('exth').className = now === 'Edge' ? 'h left' : 'h';
    };
    $('seg').addEventListener('click', e => { if (e.target.closest('button')) { now = e.target.textContent; draw(); $('seg').querySelector('[aria-pressed=true]').focus(); } });
    draw();
    if (/Firefox|FxiOS|Android|iPhone|iPad/.test(navigator.userAgent) || (/Safari/.test(navigator.userAgent) && !/Chrom/.test(navigator.userAgent))) $('cannot').hidden = false;
  }

  // ---- the creators' form. D is the draft; the preview is drawn by the same code as a real creator's page
  if ($('form')) {
    const KEY = 'vplus-hub-draft';
    const world = () => ({ title: '', link: '', text: '', talk: '', uses: [] }), mod = () => ({ title: '', from: '', text: '' });
    const blank = () => ({ name: '', about: '', where: '', colour: 'navy', ok: false, worlds: [world()], modules: [] });
    let D = blank(), hub = { pages: [], modules: [] }; const pics = new Map();   // world -> the pictures chosen for it, [{ name, url }]
    try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && Array.isArray(o.worlds) && Array.isArray(o.modules)) D = Object.assign(blank(), o); } catch (e) {}
    const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} };
    const own = t => 'own:' + t, usable = () => [...hub.modules.map(m => [m.id, m.title + ' by ' + m.by]), ...D.modules.filter(m => m.title).map(m => [own(m.title), m.title + ' (yours)'])];
    const filled = w => w.title.trim() || w.link.trim() || w.text.trim();
    // an untouched world row does not count when the creator only has modules
    const entry = () => ({ voyagePlusHub: 1, page: P.slug(D.name), name: D.name.trim(), about: D.about.trim(), where: D.where.trim(), colour: D.colour,
      worlds: D.worlds.filter(w => filled(w) || (!D.modules.length && D.worlds.length === 1)).map(w => ({ title: w.title.trim(), link: w.link.trim(), text: w.text.trim(), ...((w.talk || '').trim() ? { talk: w.talk.trim() } : {}), uses: w.uses.map(u => u.startsWith('own:') ? u.slice(4) : u), pictures: (pics.get(w) || []).map(p => p.name) })),
      modules: D.modules.map(m => ({ title: m.title.trim(), from: P.repo(m.from) ? 'github:' + P.repo(m.from) : m.from.trim(), text: m.text.trim() })) });
    const field = (l, i, k, label, max, more) => `<label class="f"><span>${label}</span>${k === 'text' ? `<textarea id="${l}${i}-${k}" data-l="${l}" data-i="${i}" data-k="${k}" maxlength="${max}">${esc(D[l][i][k])}</textarea>` : `<input id="${l}${i}-${k}" data-l="${l}" data-i="${i}" data-k="${k}" maxlength="${max}" value="${esc(D[l][i][k])}" ${more || ''}>`}`;
    function rows() {
      for (const k of ['name', 'about', 'where']) $('d-' + k).value = D[k]; $('d-ok').checked = D.ok;
      $('tints').innerHTML = P.COLOURS.map(t => `<button type="button" class="c-${t}" data-tint="${t}" aria-label="${t}" aria-pressed="${t === D.colour}"></button>`).join('');
      $('worldrows').innerHTML = D.worlds.map((w, i) => `<div class="item">${D.worlds.length > 1 ? `<div class="t"><b>World ${i + 1}</b><button type="button" class="link" data-less="worlds" data-i="${i}">Remove</button></div>` : ''}
${field('worlds', i, 'title', 'Title', 60)}</label>${field('worlds', i, 'link', 'Link to its page on Voyage', 200, 'inputmode="url" placeholder="https://voyage.io/world/..."')}</label>
${field('worlds', i, 'text', "What it's about", 300)}<small>Up to 300 characters. Say what Voyage+ adds to it, too.</small></label>
${field('worlds', i, 'talk', 'Its topic on Discord, if it has one', 160, 'inputmode="url" placeholder="https://discord.com/channels/..."')}<small>Players find it on your page. Right-click the topic on Discord, then Copy Link.</small></label>
<div class="f"><label for="worlds${i}-pic"><b>Pictures</b></label><input type="file" id="worlds${i}-pic" data-pic="${i}" accept="image/png,image/jpeg,image/webp" multiple><small>Up to ${P.PICTURES}, chosen together. Wide ones, at least 1200 pixels across. You see them here only: attach them on Discord yourself.</small><div class="row" data-picks="${i}"></div></div>
<div class="f" ${usable().length ? '' : 'hidden'} data-usebox><b>Modules it uses</b><div class="ticks" data-uses="${i}"></div></div></div>`).join('');
      $('nomods').hidden = D.modules.length > 0; $('addmod').textContent = D.modules.length ? 'Add another module' : 'Add a module';
      $('modrows').innerHTML = D.modules.map((m, i) => `<div class="item"><div class="t"><b>${D.modules.length > 1 ? 'Module ' + (i + 1) : 'Module'}</b><button type="button" class="link" data-less="modules" data-i="${i}">Remove</button></div>
${field('modules', i, 'title', 'Name', 40)}</label>${field('modules', i, 'from', 'Its GitHub address', 160, 'inputmode="url" placeholder="github.com/tom/calendar"')}<small>We read its version, permissions and key from there.</small></label>${field('modules', i, 'text', 'What it does', 200)}</label></div>`).join('');
      ticks(); picks();
    }
    function ticks() {
      const all = usable();
      for (const b of document.querySelectorAll('[data-usebox]')) b.hidden = !all.length;
      for (const b of document.querySelectorAll('[data-uses]')) { const i = +b.dataset.uses; b.innerHTML = all.map(([id, t], n) => `<label class="tick"><input type="checkbox" id="use${i}-${n}" data-use="${i}" value="${esc(id)}" ${D.worlds[i].uses.includes(id) ? 'checked' : ''}><span>${esc(t)}</span></label>`).join(''); }
    }
    // with several pictures: which one goes on top
    function picks() {
      for (const b of document.querySelectorAll('[data-picks]')) { const l = pics.get(D.worlds[+b.dataset.picks]) || []; b.innerHTML = l.length > 1 ? '<span class="small">The one on top:</span>' + l.map((p, n) => `<button type="button" class="pick" data-first="${b.dataset.picks}" data-n="${n}" aria-pressed="${!n}" aria-label="${esc(p.name)}"><img src="${p.url}" alt=""></button>`).join('') : ''; }
    }
    function draw() {
      const c = entry(), n = P.lacks(c, s => hub.pages.includes(s)); if (!D.ok) n.push('The tick above: published worlds, and your own work or with permission');
      const v = { ...c, name: c.name || 'Your name', about: c.about || 'A sentence or two about you.', where: c.where || 'Where players can reach you',
        worlds: c.worlds.map(w => ({ ...w, title: w.title || 'Your world', text: w.text || "What it's about." })), modules: c.modules.map(m => ({ ...m, title: m.title || 'Your module', text: m.text || 'What it does.' })) };
      const shown = D.worlds.filter(w => filled(w) || (!D.modules.length && D.worlds.length === 1)), top = $('prev').scrollTop;
      $('prev').innerHTML = P.creator(v, { root: '../', preview: true, module: id => hub.modules.find(m => m.id === id) || null, pic: (w, i) => { const u = pics.get(shown[i]) || []; return u.length ? `<img class="pic" src="${u[0].url}" alt="">` : '<div class="pic nopic">Your picture</div>'; }, more: (w, i) => (pics.get(shown[i]) || []).slice(1).map(u => P.figure(u.url)) }).replace(/<(\/?)h1>/g, '<$1h1>');
      $('prev').scrollTop = top;
      $('slug').textContent = 'Your page: ' + $('form').dataset.address + (c.page || 'your-name');
      const t = JSON.stringify(c, null, 1); $('out').textContent = t; $('copyout').disabled = n.length > 0;
      $('missing').innerHTML = n.length ? `<b>Still needed</b><ul class="need">${n.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
      $('size').textContent = n.length ? '' : t.length > 1980 ? 'Too long for one Discord message. Save it as a text file and attach that.' : 'Fits in one Discord message.';
    }
    $('form').addEventListener('submit', e => e.preventDefault());
    $('form').addEventListener('input', e => {
      const t = e.target, d = t.dataset; $('after').hidden = true;
      if (d.pic !== undefined) {
        const w = D.worlds[+d.pic], files = [...t.files].slice(0, P.PICTURES); pics.delete(w);
        Promise.all(files.map(f => new Promise(ok => { const r = new FileReader(); r.onload = () => ok({ name: f.name, url: r.result }); r.onerror = () => ok({ url: '' }); r.readAsDataURL(f); }))).then(l => { l = l.filter(x => /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x.url)); if (l.length && D.worlds.includes(w)) pics.set(w, l); picks(); draw(); });
        return;
      }
      if (t.id === 'd-ok') D.ok = t.checked;
      else if (d.use !== undefined) { const w = D.worlds[+d.use]; w.uses = t.checked ? [...w.uses, t.value] : w.uses.filter(x => x !== t.value); }
      else if (d.l) { const o = D[d.l][+d.i]; if (d.l === 'modules' && d.k === 'title') D.worlds.forEach(w => { w.uses = w.uses.map(u => o.title && u === own(o.title) ? own(t.value) : u).filter(u => u !== 'own:'); }); o[d.k] = t.value; if (d.l === 'modules' && d.k === 'title') ticks(); }
      else if (d.k) D[d.k] = t.value;
      keep(); draw();
    });
    $('form').addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.first !== undefined) { const l = pics.get(D.worlds[+d.first]); l.unshift(...l.splice(+d.n, 1)); picks(); draw(); document.querySelector(`[data-first="${d.first}"]`).focus(); return; }
      if (d.tint) { D.colour = d.tint; rows(); $('tints').querySelector('[aria-pressed=true]').focus(); }
      else if (d.more) { D[d.more].push(d.more === 'worlds' ? world() : mod()); rows(); $(d.more + (D[d.more].length - 1) + '-title').focus(); }
      else if (d.less) { const o = D[d.less].splice(+d.i, 1)[0]; if (d.less === 'modules') D.worlds.forEach(w => { w.uses = w.uses.filter(u => u !== own(o.title)); }); rows(); $(d.less === 'modules' ? 'addmod' : 'addworld').focus(); }
      else if (b.id === 'clear') { D = blank(); pics.clear(); rows(); $('d-name').focus(); }
      else if (b.id === 'copyout') { try { await navigator.clipboard.writeText('```json\n' + $('out').textContent + '\n```'); $('said').textContent = 'Copied.'; } catch (x) { $('said').textContent = 'Your browser blocked the copy. Select the text above and copy it by hand.'; } $('after').hidden = false; return; }
      else return;
      keep(); draw();
    });
    rows(); draw();
    fetch('../hub.json').then(r => r.json()).then(h => { hub = h; ticks(); draw(); }).catch(() => {});
  }
}
