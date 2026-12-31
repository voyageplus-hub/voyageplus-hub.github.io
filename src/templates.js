// The pages of the hub, as text. Used by hub.js when it builds the site, and by the form for its live preview.
(function (root) {
  'use strict';
  const T = {};
  const esc = T.esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  T.COLOURS = ['wine', 'navy', 'forest', 'plum', 'rust', 'teal'];
  T.TAKEN = ['get', 'new', 'guides', 'pictures', 'art', 'fonts', 'hub', 'index', '404'];
  T.PICTURES = 6;   // for one world, its main one included
  T.LIMITS = { name: 40, about: 200, where: 80, title: 60, text: 300, description: 10000, module: 40, does: 200, caption: 60 };   // characters
  // what is odd about a picture's size, in words. The hub shows pictures at 16:9
  T.fit = (w, h) => { const r = w / h, n = []; if (r > 1.86) n.push('It is wider than 16:9, so its left and right edges are cut off'); if (r < 1.69) n.push('It is taller than 16:9, so its top and bottom are cut off'); if (w < 1200) n.push('It is small and will look soft. Use one that is at least 1200 pixels wide'); return n; };
  // "My castle (2).PNG" and Discord's "My_castle_2.png" are the same file
  T.fileKey = t => String(t).toLowerCase().replace(/^.*[\\/]/, '').replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9]+/g, '');
  T.slug = t => String(t).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  // "tom/calendar" out of any usual form of a GitHub address, or ''
  T.repo = t => { const m = /^(?:github:|(?:https:\/\/)?(?:www\.)?github\.com\/)([A-Za-z0-9][A-Za-z0-9-]{0,38})\/([A-Za-z0-9._-]{1,100}?)(?:\.git)?(?:[\/?#].*)?$/i.exec(String(t).trim()); return m && !/^\.+$/.test(m[2]) ? m[1] + '/' + m[2] : ''; };
  T.worldLink = t => /^https:\/\/voyage\.io\/world\/[A-Za-z0-9_-]{6,30}(?:\/[^\s"<>]*)?$/.test(String(t).trim());
  // a world's topic on Discord, or an invite to its server
  T.talk = t => /^https:\/\/(?:(?:www\.)?discord\.com\/channels\/\d{15,22}\/\d{15,22}(?:\/\d{15,22})?|discord\.gg\/[A-Za-z0-9-]{2,40})\/?$/.test(String(t).trim());
  // "(Voyage+ Edition)" sets a world apart on Voyage. Here every world is one, so the name is shown without it
  T.short = t => String(t).replace(/\s*[(\[]\s*(?:voyage\s*\+|v\+)(?:\s+(?:edition|version))?\s*[)\]]\s*$/i, '') || String(t);

  // ---------- Markdown: what a description needs, and no more ----------
  // Made here so that the form and the site show the same. The text comes from strangers: every character of it is
  // escaped, a link is https only, HTML stays text and pictures are left out.
  const inline = t => {
    const kept = [], keep = h => '\u0001' + (kept.push(h) - 1) + '\u0001', a = u => `<a href="${esc(u)}" target="_blank" rel="nofollow noopener">`;
    t = t.replace(/\u0001/g, '').replace(/\\([\\`*_~\[\]()#>+.!-])/g, (m, c) => keep(esc(c))).replace(/`([^`\n]+)`/g, (m, c) => keep(`<code>${esc(c)}</code>`))
      .replace(/!\[[^\]\n]*\]\([^)\n]*\)/g, '')
      .replace(/\[([^\]\n]+)\]\(\s*(https:\/\/(?:[^\s()"<>\u0001]|\([^\s()"<>\u0001]*\))+)(?:\s[^)\n]*)?\)/g, (m, x, u) => keep(a(u)) + x + keep('</a>'))
      .replace(/https:\/\/[^\s<>"*)\]\u0001]*[^\s<>"*)\].,;:!?'\u0001]/g, u => keep(a(u) + esc(u.replace(/^https:\/\/(?:www\.)?|\/$/g, '')) + '</a>'));
    t = esc(t).replace(/\*\*\*(?=\S)([^\n]*?\S)\*\*\*/g, '<b><i>$1</i></b>').replace(/\*\*(?=\S)([^\n]*?\S)\*\*/g, '<b>$1</b>').replace(/(^|[^\w])__(?=\S)([^\n]*?\S)__(?!\w)/g, '$1<b>$2</b>')
      .replace(/\*(?=[^\s*])([^*\n]*[^\s*])\*/g, '<i>$1</i>').replace(/(^|[^\w])_(?=[^\s_])([^_\n]*[^\s_])_(?!\w)/g, '$1<i>$2</i>').replace(/~~(?=\S)([^\n]*?\S)~~/g, '<s>$1</s>').replace(/\n/g, '<br>');
    return t.replace(/\u0001(\d+)\u0001/g, (m, i) => kept[+i]);
  };
  const HEAD = /^ {0,3}(#{1,6})[ \t]+(.*?)[ \t#]*$/, RULE = /^ {0,3}(?:(?:-[ \t]*){3,}|(?:\*[ \t]*){3,}|(?:_[ \t]*){3,})$/, ITEM = /^( {0,3})([-*+\u2022]|\d{1,3}[.)])[ \t]+(?=\S)/, QUOTE = /^ {0,3}> ?/, FENCE = /^ {0,3}(```|~~~)/;
  function blocks(l, size, deep) {
    const out = []; let i = 0; const starts = x => HEAD.test(x) || RULE.test(x) || QUOTE.test(x) || ITEM.test(x) || FENCE.test(x);
    while (i < l.length) {
      const x = l[i]; let m;
      if (!x.trim()) { i++; continue; }
      if ((m = FENCE.exec(x))) { const code = []; for (i++; i < l.length && l[i].trim() !== m[1]; i++) code.push(l[i]); i++; out.push(`<pre><code>${esc(code.join('\n'))}</code></pre>`); continue; }
      if ((m = HEAD.exec(x))) { i++; const h = 'h' + (size[m[1].length] || 4), t = m[2].replace(/^(\*\*|__)([\s\S]*)\1$/, '$2'); if (t) out.push(`<${h}>${inline(t)}</${h}>`); continue; }
      if (RULE.test(x)) { i++; out.push('<hr>'); continue; }
      if (QUOTE.test(x) && deep < 4) { const q = []; for (; i < l.length && l[i].trim() && (QUOTE.test(l[i]) || !starts(l[i])); i++) q.push(l[i].replace(QUOTE, '')); out.push(`<blockquote>${blocks(q, size, deep + 1)}</blockquote>`); continue; }
      if ((m = ITEM.exec(x)) && deep < 4) {
        const n = /\d/.test(m[2]), items = [], first = parseInt(m[2], 10);
        while (i < l.length && (m = ITEM.exec(l[i])) && /\d/.test(m[2]) === n && !RULE.test(l[i])) {
          const it = [l[i].slice(m[0].length)]; i++;
          // what is set in under an item belongs to it; so does a line right after it that starts nothing of its own
          for (; i < l.length; i++) { if (/^(?: {2,}|\t)/.test(l[i])) it.push(l[i].replace(/^(?: {2,4}|\t)/, '')); else if (!l[i].trim() && /^(?: {2,}|\t)\S/.test(l[i + 1] || '')) it.push(''); else if (l[i].trim() && !starts(l[i])) it.push(l[i]); else break; }
          items.push(it); let j = i; while (j < l.length && !l[j].trim()) j++; if (j > i && j < l.length && ITEM.test(l[j])) i = j;
        }
        out.push(`<${n ? `ol${first > 1 ? ` start="${first}"` : ''}` : 'ul'}>${items.map(it => `<li>${blocks(it, size, deep + 1).replace(/^<p>([\s\S]*?)<\/p>/, '$1')}</li>`).join('')}</${n ? 'ol' : 'ul'}>`); continue;
      }
      const p = [x.trim()]; for (i++; i < l.length && l[i].trim() && !starts(l[i]); i++) p.push(l[i].trim()); out.push(`<p>${inline(p.join('\n'))}</p>`);
    }
    return out.join('\n');
  }
  // title: a first heading that only says the world's title again is left out
  T.md = (text, title) => {
    const l = String(text || '').replace(/\r\n?/g, '\n').replace(/\t/g, '    ').split('\n'), key = t => t.toLowerCase().replace(/&/g, 'and').replace(/[^\p{L}\p{N}]+/gu, '');
    const at = l.findIndex(x => x.trim()), h = at >= 0 && HEAD.exec(l[at]), name = key(T.short(title || ''));
    if (h && name.length > 2 && key(h[2]).includes(name)) l[at] = '';
    // the headings in use become the second, third and fourth size, whatever the creator began with
    let code = false; const used = [...new Set(l.filter(x => { if (FENCE.test(x)) code = !code; return !code && HEAD.test(x); }).map(x => HEAD.exec(x)[1].length))].sort(), size = {}; used.forEach((n, i) => { size[n] = Math.min(4, i + 2); });
    return blocks(l, size, 0);
  };
  const link = t => /^https:\/\/[^\s"<>]+$/.test(t) ? `<a href="${esc(t)}" rel="nofollow noopener">${esc(t.replace(/^https:\/\/(www\.)?|\/$/g, ''))}</a>` : esc(t);
  // an icon out of src\art, in the colour of the text around it
  T.icon = n => `<i class="i ${n}" aria-hidden="true"></i>`;
  // a name on Discord, a link to a place on Discord (its long address says nothing), or anything else
  T.where = t => { const m = /^discord\s*:\s*(.+)$/i.exec(t); return m ? `${T.icon('talk')}<span class="sr">Discord: </span>${esc(m[1])}` : /^https:\/\/(www\.)?discord\.(com|gg)\/\S+$/i.test(t) ? `${T.icon('talk')}<a href="${esc(t)}">Discord</a>` : link(t); };
  // the creator's own square picture (its address), or the first letter of the name
  T.face = (c, src) => src ? `<img class="face" src="${esc(src)}" alt="">` : `<span class="face c-${esc(c.colour)}" aria-hidden="true">${esc([...c.name][0] || '?')}</span>`;
  // the address of each world's own page, under its creator's: kept in "page" once the page is on the hub, so a new title doesn't break it
  T.paths = c => { const n = []; (c.worlds || []).forEach((w, i) => { let s = w.page || T.slug(w.title || '') || 'world-' + (i + 1); while (n.includes(s)) s += '-2'; n.push(s); }); return n; };
  // what the page tells Voyage+ about modules (src\vplus.js)
  T.names = l => ` data-mods="${esc(JSON.stringify(l.map(m => ({ id: m.id, from: m.from, key: m.key, title: m.title, author: m.author || m.by }))))}"`;
  // The one button that fits: Install, Update, Turn it on, or Play. src\vplus.js changes it to what Voyage+ says is on this computer.
  // l: the modules. w: the world they are for, or null for a module by itself. extra: what stands beside the button
  T.act = (l, w, extra) => {
    const need = l.map(m => m.title).join(' and '), play = hide => `<a class="btn gold go" href="${esc(w.link)}" target="_blank" rel="noopener"${hide ? ' hidden' : ''}>Play<span class="sr"> ${esc(T.short(w.title))}</span></a>`;
    if (!l.length) return `<div class="act"><div class="row">${play()}${extra || ''}</div></div>`;
    return `<div class="act"${T.names(l)}${w ? ` data-world="${esc(w.title)}" data-link="${esc(w.link)}"` : ''}><div class="row"><button type="button" class="gold install"><b>Install</b><span class="sr"> ${esc(need)}</span></button>${w ? play(true) : ''}${extra || ''}</div><p class="state" role="status"></p></div>`;
  };
  // the line a world's maker pastes into "modules" in the world's Voyage+ Settings: the same as V+'s "Copy for a world"
  T.worldLine = (m, author) => JSON.stringify(m.id) + ': ' + JSON.stringify({ need: m.version, title: m.title, author: m.author || author, update: { from: m.from, key: m.key } }, null, 1).replace(/\n\s*/g, ' ');
  const reuse = (m, by) => m.key ? `<details><summary>Use it in your own world</summary><div class="code"><code id="line-${esc(T.slug(m.title))}">${esc(T.worldLine(m, by))}</code><button type="button" data-copy="line-${esc(T.slug(m.title))}">Copy</button></div><p class="small muted">Paste it into "modules" in your world's Voyage+ Settings. Players who don't have the module are then offered it.</p></details>` : '';
  // the modules a world uses, each as { id, title, text, by, page, from, key, author, version }: the creator's own (by its title too, as the form has it), then the hub's
  const using = (c, w, o) => (w.uses || []).map(id => { const m = (c.modules || []).find(x => x.id === id || x.title === id); return m ? { ...m, by: c.name } : o.module(id) || { id, title: id }; });
  // The pictures of one world, side by side in a row that moves sideways: swipe, or the dots at the foot of the picture.
  // l: [{ html, src, name }], each with its own picture (html) or the address of one, which src\show.js loads when its turn comes.
  // A click opens a picture large. dots: false where small pictures under it do their work
  T.view = (l, dots) => {
    const frame = (p, i) => { const inner = p.html || `<img ${i ? 'data-' : ''}src="${esc(p.src)}" alt=""${!i && p.load ? ' ' + p.load : ''}>`; return `<a class="frame shot" href="${esc(p.src)}" data-name="${esc(p.name || '')}" target="_blank" rel="noopener" aria-label="${esc((p.name || 'Picture ' + (i + 1)) + ', large')}">${inner}</a>`; };
    return `<div class="view"><div class="reel">${l.map(frame).join('')}</div>${l.length > 1 ? '<button type="button" class="flip" data-flip="-1" aria-label="The picture before"></button><button type="button" class="flip" data-flip="1" aria-label="The next picture"></button>' : ''}${dots !== false && l.length > 1 ? `<div class="bar"><p></p><div class="dots" role="group" aria-label="Pictures">${l.map((p, i) => `<button type="button" data-pic="${i}" data-name="${esc(p.name || '')}" aria-label="${esc('Picture ' + (i + 1) + (p.name ? ': ' + p.name : ''))}"${i ? ' tabindex="-1"' : ' aria-current="true"'}></button>`).join('')}</div></div>` : ''}</div>`;
  };
  // a creator's page: who they are, their worlds in short, and the modules that belong to none of these worlds
  // o: { root, pic(world, its number) -> html of its main picture, all(world, its number) -> [{ html or src, name }] all its pictures, module(id) -> a module of the hub or null }
  T.creator = (c, o) => {
    // the main picture opens large, and the world's other pictures can be turned through there
    const large = (w, i) => { const l = o.all(w, i).filter(p => p.src); return l.length ? `<a class="pic shot" href="${esc(l[0].src)}" data-all="${esc(JSON.stringify(l.map(p => [p.src, p.name || ''])))}" target="_blank" rel="noopener" aria-label="${esc('Pictures of ' + T.short(w.title))}">${o.pic(w, i)}</a>` : `<span class="pic">${o.pic(w, i)}</span>`; };
    const worlds = c.worlds || [], at = T.paths(c), own = (c.modules || []).filter(m => !worlds.some(w => (w.uses || []).some(u => u === m.id || u === m.title)));
    return `<div class="who c-${esc(c.colour)}"><div class="wrap">${T.face(c, o.me)}<div class="t"><h1>${esc(c.name)}</h1><p>${esc(c.about)}</p>${c.where ? `<p class="at">${T.where(c.where)}</p>` : ''}</div></div></div>
<div class="wrap what c-${esc(c.colour)}">${worlds.map((w, i) => `<article class="one">${large(w, i)}<div class="d"><h2><a href="${esc(at[i])}/">${esc(T.short(w.title))}</a></h2><p>${esc(w.text)}</p></div>${T.act(using(c, w, o), w, `<a class="btn" href="${esc(at[i])}/">Details<span class="sr"> of ${esc(T.short(w.title))}</span></a>`)}</article>`).join('')}
${own.length ? `<section class="mods">${worlds.length ? `<h2>${own.length > 1 ? 'Modules' : 'Module'}</h2>` : ''}${own.map(m => `<article class="one mod" id="${esc(T.slug(m.title))}"><div class="d"><h3>${esc(m.title)}</h3><p>${esc(m.text)}</p>${reuse(m, c.name)}</div>${T.act([{ ...m, by: c.name }], null)}</article>`).join('')}</section>` : ''}</div>`;
  };
  // one world's own page: number i of creator c
  T.world = (c, i, o) => {
    const w = c.worlds[i], l = using(c, w, o), pics = o.all(w, i), said = l.filter(m => m.text), at = T.paths(c), others = c.worlds.map((x, n) => [x, n]).filter(x => x[1] !== i).slice(0, 4), text = T.md(w.description, w.title);
    return `<div class="show"><div class="wrap"><p class="back"><a href="${esc(o.root)}" data-by="${esc(c.name)}">All worlds</a></p><div class="slide c-${esc(c.colour)}">${T.view(pics, false)}<div class="t"><h1>${esc(T.short(w.title))}</h1><p>${esc(w.text)}</p>${T.act(l, w)}<ul class="ways">${T.talk(w.talk || '') ? `<li><a href="${esc(w.talk)}" target="_blank" rel="nofollow noopener">${T.icon('talk')}Discord</a></li>` : ''}<li><a href="${esc(w.link)}" target="_blank" rel="noopener">${T.icon('out')}Voyage</a></li></ul></div></div>
${pics.length > 1 ? `<div class="picks strip" role="group" aria-label="Pictures">${pics.map((p, n) => `<button type="button" data-pic="${n}"${n ? '' : ' aria-current="true"'} aria-label="${esc(p.name || 'Picture ' + (n + 1))}"><img src="${esc(p.src)}" alt="" loading="lazy">${p.name ? `<b>${esc(p.name)}</b>` : ''}</button>`).join('')}</div>` : ''}</div></div>
<div class="wrap tell c-${esc(c.colour)}">${text ? `<article class="md">${text}${text.length > 2500 ? T.act(l, w) : ''}</article>` : ''}<aside>${o.preview ? '' : `<a class="person" href="../">${T.face(c, o.me)}<span><b>${esc(c.name)}</b>${esc(c.about)}</span></a>`}
${others.length ? `<div class="also"><h2>More worlds by ${esc(c.name)}</h2>${others.map(([x, n]) => `<a href="../${esc(at[n])}/">${o.pic(x, n)}<b>${esc(T.short(x.title))}</b></a>`).join('')}</div>` : ''}
${said.map(m => `<details><summary>The module, ${esc(m.title)}</summary><p>${esc(m.text)}</p>${m.page && m.page !== c.page ? `<p>Made by <a href="${o.root}${esc(m.page)}/">${esc(m.by)}</a>.</p>` : ''}${reuse(m, m.by)}</details>`).join('')}</aside></div>`;
  };
  // what is wrong with an entry, in words for the person who filled it in. taken(page) -> true when the page exists
  T.lacks = (d, taken) => {
    const n = [], s = T.slug(d.name || '');
    const long = (v, k, what) => { const x = String(v || '').trim().length; if (x > T.LIMITS[k]) n.push(`${what}: it has ${x} characters, ${T.LIMITS[k]} at most`); };
    long(d.name, 'name', 'Your name'); long(d.about, 'about', 'About you'); long(d.where, 'where', 'Where players can reach you');
    if (!s) n.push('Your name'); else if (T.TAKEN.includes(s) || taken(s)) n.push('Another name: that page is taken');
    const many = d.worlds.length > 1;
    d.worlds.forEach((w, i) => { const t = (w.title || '').trim(), a = t ? `"${t}"` : many ? 'World ' + (i + 1) : 'Your world';
      if (!t) n.push(a + ': its title'); if (!T.worldLink(w.link || '')) n.push(a + ': its link, like https://voyage.io/world/...'); if (!(w.text || '').trim()) n.push(a + ': the short text'); if ((w.talk || '').trim() && !T.talk(w.talk)) n.push(a + ': its Discord topic, like https://discord.com/channels/... or nothing');
      long(w.title, 'title', a + ', the title'); long(w.text, 'text', a + ', the short text'); long(w.description, 'description', a + ', the description'); for (const p of w.pictures || []) if (p && p.caption) long(p.caption, 'caption', a + ', a caption'); });
    const twice = d.worlds.map(w => (w.title || '').trim().toLowerCase()).find((t, i, l) => t && l.indexOf(t) < i); if (twice) n.push('Two worlds have the same title');
    d.modules.forEach((m, i) => { const t = (m.title || '').trim(), a = t ? `"${t}"` : 'Module ' + (i + 1);
      if (!t) n.push(a + ': its name'); if (!T.repo(m.from || '')) n.push(a + ': its address, like github.com/tom/calendar'); if (!(m.text || '').trim()) n.push(a + ': what it does'); long(m.title, 'module', a + ', the name'); long(m.text, 'does', a + ', what it does'); });
    if (!d.worlds.length && !d.modules.length) n.push('A world or a module');
    return n;
  };
  if (typeof module === 'object' && module.exports) module.exports = T; else root.HubPages = T;
})(typeof self !== 'undefined' ? self : globalThis);
