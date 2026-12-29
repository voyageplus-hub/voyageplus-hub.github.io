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
  // big: a click opens the picture in full, for game screens with small words on them
  T.figure = (src, name, big) => `<figure>${big ? `<a href="${esc(src)}" target="_blank" rel="noopener" aria-label="${esc((name || 'Picture') + ', full size')}">` : ''}<img src="${esc(src)}" alt="" loading="lazy">${big ? '</a>' : ''}${name ? `<figcaption>${esc(name)}</figcaption>` : ''}</figure>`;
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
  // what the page tells Voyage+ about modules (src\vplus.js), for one Install button or for the world behind a Play button
  const names = l => ` data-mods="${esc(JSON.stringify(l.map(m => ({ id: m.id, from: m.from, key: m.key, title: m.title, author: m.author || m.by }))))}"`;
  T.play = (w, gold, l) => `<a class="btn${gold ? ' gold' : ''}" href="${esc(w.link)}" target="_blank" rel="noopener"${l && l.length ? names(l) + ` data-world="${esc(w.title)}"` : ''}>Play<span class="sr"> ${esc(w.title)}</span></a>`;
  // the line a world's maker pastes into "modules" in the world's Voyage+ Settings: the same as V+'s "Copy for a world"
  T.worldLine = (m, author) => JSON.stringify(m.id) + ': ' + JSON.stringify({ need: m.version, title: m.title, author: m.author || author, update: { from: m.from, key: m.key } }, null, 1).replace(/\n\s*/g, ' ');
  // c: a creator. o: { root, pic(world, its number) -> html, more(world, its number) -> [html] for its other pictures, module(id) -> { id, title, by, page, from, key, author } or null, preview }
  T.creator = (c, o) => {
    const worlds = c.worlds || [], mods = c.modules || [];
    const uses = w => (w.uses || []).map(id => { const own = mods.find(m => m.id === id || m.title === id), m = own || o.module(id); return m ? (own || o.preview || !m.page ? esc(m.title) : `<a href="${o.root}${esc(m.page)}/">${esc(m.title)}</a>`) : esc(id); });
    return `<div class="who c-${esc(c.colour)}${worlds.length ? ' over' : ''}"><div class="wrap">${T.face(c)}<div class="t"><h1>${esc(c.name)}</h1><p>${esc(c.about)}</p>${c.where ? `<p class="at">${link(c.where)}</p>` : ''}</div></div></div>
<div class="wrap what c-${esc(c.colour)}">${worlds.map((w, i) => { const u = uses(w), more = o.more(w, i); return `<article class="one">${o.pic(w, i)}<div class="in"><div class="d"><h2>${esc(w.title)}</h2><p>${esc(w.text)}</p><p class="small muted">${u.length ? 'It uses ' + (u.length > 1 ? 'these modules: ' : 'the module ') + u.join(', ') + '.' : 'It needs nothing besides Voyage+.'}</p>${T.talk(w.talk || '') ? `<p class="small"><a href="${esc(w.talk)}" target="_blank" rel="nofollow noopener">Its topic on Discord<span class="sr">: ${esc(w.title)}</span></a></p>` : ''}</div>${T.play(w, true, o.preview ? [] : (w.uses || []).map(o.module))}</div>${more.length ? `<div class="more n${more.length}">${more.join('')}</div>` : ''}</article>`; }).join('')}
${mods.length ? `<section class="mods"><h2>${mods.length > 1 ? 'Modules' : 'Module'}</h2>${mods.map(m => `<article class="mod" id="${esc(T.slug(m.title))}"><div class="t"><h3>${esc(m.title)}</h3><p class="muted">${esc(m.text)}</p></div><div><button type="button" class="install"${m.key ? names([{ ...m, by: c.name }]) : ''}>Install</button></div>${m.key ? `<details><summary>Use it in your own world</summary><div class="code"><code id="line-${esc(T.slug(m.title))}">${esc(T.worldLine(m, c.name))}</code><button type="button" data-copy="line-${esc(T.slug(m.title))}">Copy</button></div><p class="small muted">Paste it into "modules" in your world's Voyage+ Settings. Players who don't have the module are then offered it.</p></details>` : ''}</article>`).join('')}</section>` : ''}</div>`;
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
    d.modules.forEach((m, i) => { const t = (m.title || '').trim(), a = t ? `"${t}"` : 'Module ' + (i + 1);
      if (!t) n.push(a + ': its name'); if (!T.repo(m.from || '')) n.push(a + ': its address, like github.com/tom/calendar'); if (!(m.text || '').trim()) n.push(a + ': what it does'); long(m.title, 'module', a + ', the name'); long(m.text, 'does', a + ', what it does'); });
    if (!d.worlds.length && !d.modules.length) n.push('A world or a module');
    return n;
  };
  if (typeof module === 'object' && module.exports) module.exports = T; else root.HubPages = T;
})(typeof self !== 'undefined' ? self : globalThis);
