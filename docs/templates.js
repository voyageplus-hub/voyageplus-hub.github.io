// The pages of the hub, as text. Used by hub.js when it builds the site, and by the form for its live preview.
(function (root) {
  'use strict';
  const T = {};
  const esc = T.esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  T.COLOURS = ['wine', 'navy', 'forest', 'plum', 'rust', 'teal'];
  T.TAKEN = ['get', 'new', 'guides', 'pictures', 'art', 'fonts', 'hub', 'index', '404'];
  T.PICTURES = 6;   // for one world, its main one included
  T.LIMITS = { name: 40, about: 200, where: 80, title: 60, text: 300, module: 40, does: 200, caption: 60 };   // characters
  // what is odd about a picture's size, in words. The hub shows pictures at 16:9
  T.fit = (w, h) => { const r = w / h, n = []; if (r > 1.86) n.push('It is wider than 16:9, so its left and right edges are cut off'); if (r < 1.69) n.push('It is taller than 16:9, so its top and bottom are cut off'); if (w < 1200) n.push('It is small and will look soft. Use one that is at least 1200 pixels wide'); return n; };
  // big: a click opens the picture large (src\show.js), for game screens with small words on them
  T.figure = (src, name, big) => `<figure>${big ? `<a class="shot" href="${esc(src)}" data-name="${esc(name || '')}" target="_blank" rel="noopener" aria-label="${esc((name || 'Picture') + ', large')}">` : ''}<img src="${esc(src)}" alt="" loading="lazy">${big ? '</a>' : ''}${name ? `<figcaption>${esc(name)}</figcaption>` : ''}</figure>`;
  // "My castle (2).PNG" and Discord's "My_castle_2.png" are the same file
  T.fileKey = t => String(t).toLowerCase().replace(/^.*[\\/]/, '').replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9]+/g, '');
  T.slug = t => String(t).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  // "tom/calendar" out of any usual form of a GitHub address, or ''
  T.repo = t => { const m = /^(?:github:|(?:https:\/\/)?(?:www\.)?github\.com\/)([A-Za-z0-9][A-Za-z0-9-]{0,38})\/([A-Za-z0-9._-]{1,100}?)(?:\.git)?(?:[\/?#].*)?$/i.exec(String(t).trim()); return m && !/^\.+$/.test(m[2]) ? m[1] + '/' + m[2] : ''; };
  T.worldLink = t => /^https:\/\/voyage\.io\/world\/[A-Za-z0-9_-]{6,30}(?:\/[^\s"<>]*)?$/.test(String(t).trim());
  // a world's topic on Discord, or an invite to its server
  T.talk = t => /^https:\/\/(?:(?:www\.)?discord\.com\/channels\/\d{15,22}\/\d{15,22}(?:\/\d{15,22})?|discord\.gg\/[A-Za-z0-9-]{2,40})\/?$/.test(String(t).trim());
  const link = t => /^https:\/\/[^\s"<>]+$/.test(t) ? `<a href="${esc(t)}" rel="nofollow noopener">${esc(t.replace(/^https:\/\/(www\.)?|\/$/g, ''))}</a>` : esc(t);
  T.face = c => `<span class="face c-${esc(c.colour)}" aria-hidden="true">${esc([...c.name][0] || '?')}</span>`;
  // the address of each world's own page, under its creator's: kept in "page" once the page is on the hub, so a new title doesn't break it
  T.paths = c => { const n = []; (c.worlds || []).forEach((w, i) => { let s = w.page || T.slug(w.title || '') || 'world-' + (i + 1); while (n.includes(s)) s += '-2'; n.push(s); }); return n; };
  // what the page tells Voyage+ about modules (src\vplus.js)
  T.names = l => ` data-mods="${esc(JSON.stringify(l.map(m => ({ id: m.id, from: m.from, key: m.key, title: m.title, author: m.author || m.by }))))}"`;
  // The one button that fits: Install, Update, Turn it on, or Play. src\vplus.js changes it to what Voyage+ says is on this computer.
  // l: the modules. w: the world they are for, or null for a module by itself. extra: what stands beside the button
  T.act = (l, w, extra) => {
    const need = l.map(m => m.title).join(' and '), play = hide => `<a class="btn gold go" href="${esc(w.link)}" target="_blank" rel="noopener"${hide ? ' hidden' : ''}>Play<span class="sr"> ${esc(w.title)}</span></a>`;
    if (!l.length) return `<div class="act"><div class="row">${play()}${extra || ''}</div><p class="state">Needs only Voyage+.</p></div>`;
    return `<div class="act"${T.names(l)}${w ? ` data-world="${esc(w.title)}" data-link="${esc(w.link)}"` : ''}><div class="row"><button type="button" class="gold install"><b>Install</b><span class="sr"> ${esc(need)}</span></button>${w ? play(true) : ''}${extra || ''}</div><p class="state" role="status">${w ? `Needs the module${l.length > 1 ? 's' : ''} ${esc(need)}.` : ''}</p></div>`;
  };
  // the line a world's maker pastes into "modules" in the world's Voyage+ Settings: the same as V+'s "Copy for a world"
  T.worldLine = (m, author) => JSON.stringify(m.id) + ': ' + JSON.stringify({ need: m.version, title: m.title, author: m.author || author, update: { from: m.from, key: m.key } }, null, 1).replace(/\n\s*/g, ' ');
  const reuse = (m, by) => m.key ? `<details><summary>Use it in your own world</summary><div class="code"><code id="line-${esc(T.slug(m.title))}">${esc(T.worldLine(m, by))}</code><button type="button" data-copy="line-${esc(T.slug(m.title))}">Copy</button></div><p class="small muted">Paste it into "modules" in your world's Voyage+ Settings. Players who don't have the module are then offered it.</p></details>` : '';
  // the modules a world uses, each as { id, title, text, by, page, from, key, author, version }: the creator's own (by its title too, as the form has it), then the hub's
  const using = (c, w, o) => (w.uses || []).map(id => { const m = (c.modules || []).find(x => x.id === id || x.title === id); return m ? { ...m, by: c.name } : o.module(id) || { id, title: id }; });
  // a creator's page: who they are, their worlds in short, and the modules that belong to none of these worlds
  // o: { root, pic(world, its number) -> html, more(world, its number) -> [html] for its other pictures, module(id) -> a module of the hub or null }
  T.creator = (c, o) => {
    const worlds = c.worlds || [], at = T.paths(c), own = (c.modules || []).filter(m => !worlds.some(w => (w.uses || []).some(u => u === m.id || u === m.title)));
    return `<div class="who c-${esc(c.colour)}"><div class="wrap">${T.face(c)}<div class="t"><h1>${esc(c.name)}</h1><p>${esc(c.about)}</p>${c.where ? `<p class="at">${link(c.where)}</p>` : ''}</div></div></div>
<div class="wrap what c-${esc(c.colour)}">${worlds.map((w, i) => `<article class="one"><a class="pic" href="${esc(at[i])}/" tabindex="-1" aria-hidden="true">${o.pic(w, i)}</a><div class="d"><h2><a href="${esc(at[i])}/">${esc(w.title)}</a></h2><p>${esc(w.text)}</p></div>${T.act(using(c, w, o), w, `<a class="btn" href="${esc(at[i])}/">Details<span class="sr"> of ${esc(w.title)}</span></a>`)}</article>`).join('')}
${own.length ? `<section class="mods">${worlds.length ? `<h2>${own.length > 1 ? 'Modules' : 'Module'}</h2>` : ''}${own.map(m => `<article class="one mod" id="${esc(T.slug(m.title))}"><div class="d"><h3>${esc(m.title)}</h3><p>${esc(m.text)}</p>${reuse(m, c.name)}</div>${T.act([{ ...m, by: c.name }], null)}</article>`).join('')}</section>` : ''}</div>`;
  };
  // one world's own page: number i of creator c
  T.world = (c, i, o) => {
    const w = c.worlds[i], l = using(c, w, o), more = o.more(w, i), said = l.filter(m => m.text);
    return `<div class="show"><div class="wrap"><p class="back"><a href="../">${esc(c.name)}</a></p><div class="slide c-${esc(c.colour)}"><div class="art">${o.pic(w, i)}</div><div class="t"><h1>${esc(w.title)}</h1><p>${esc(w.text)}</p>${T.act(l, w)}<ul class="ways"><li><a href="${esc(w.link)}" target="_blank" rel="noopener">Its page on Voyage</a></li>${T.talk(w.talk || '') ? `<li><a href="${esc(w.talk)}" target="_blank" rel="nofollow noopener">Its topic on Discord</a></li>` : ''}</ul></div></div></div></div>
<div class="wrap what">${more.length ? `<section class="more n${more.length}"><h2 class="sr">Pictures</h2>${more.join('')}</section>` : ''}
${said.length ? `<div class="about">${said.map(m => `<details><summary>About its module, ${esc(m.title)}</summary><p>${esc(m.text)}</p>${m.page && m.page !== c.page ? `<p>Made by <a href="${o.root}${esc(m.page)}/">${esc(m.by)}</a>.</p>` : ''}${reuse(m, m.by)}</details>`).join('')}</div>` : ''}</div>`;
  };
  // what is wrong with an entry, in words for the person who filled it in. taken(page) -> true when the page exists
  T.lacks = (d, taken) => {
    const n = [], s = T.slug(d.name || '');
    const long = (v, k, what) => { const x = String(v || '').trim().length; if (x > T.LIMITS[k]) n.push(`${what}: it has ${x} characters, ${T.LIMITS[k]} at most`); };
    long(d.name, 'name', 'Your name'); long(d.about, 'about', 'About you'); long(d.where, 'where', 'Where players can reach you');
    if (!s) n.push('Your name'); else if (T.TAKEN.includes(s) || taken(s)) n.push('Another name: that page is taken');
    const many = d.worlds.length > 1;
    d.worlds.forEach((w, i) => { const t = (w.title || '').trim(), a = t ? `"${t}"` : many ? 'World ' + (i + 1) : 'Your world';
      if (!t) n.push(a + ': its title'); if (!T.worldLink(w.link || '')) n.push(a + ': its link, like https://voyage.io/world/...'); if (!(w.text || '').trim()) n.push(a + ": what it's about"); if ((w.talk || '').trim() && !T.talk(w.talk)) n.push(a + ': its Discord topic, like https://discord.com/channels/... or nothing');
      long(w.title, 'title', a + ', the title'); long(w.text, 'text', a + ", what it's about"); for (const p of w.pictures || []) if (p && p.caption) long(p.caption, 'caption', a + ', a caption'); });
    const twice = d.worlds.map(w => (w.title || '').trim().toLowerCase()).find((t, i, l) => t && l.indexOf(t) < i); if (twice) n.push('Two worlds have the same title');
    d.modules.forEach((m, i) => { const t = (m.title || '').trim(), a = t ? `"${t}"` : 'Module ' + (i + 1);
      if (!t) n.push(a + ': its name'); if (!T.repo(m.from || '')) n.push(a + ': its address, like github.com/tom/calendar'); if (!(m.text || '').trim()) n.push(a + ': what it does'); long(m.title, 'module', a + ', the name'); long(m.text, 'does', a + ', what it does'); });
    if (!d.worlds.length && !d.modules.length) n.push('A world or a module');
    return n;
  };
  if (typeof module === 'object' && module.exports) module.exports = T; else root.HubPages = T;
})(typeof self !== 'undefined' ? self : globalThis);
