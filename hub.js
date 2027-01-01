#!/usr/bin/env node
'use strict';
// The Voyage+ Hub's tool. It needs Node 18 or newer and nothing else.
//   node hub.js build                               makes the site in docs\ from creators\, pictures\, guides\ and src\
//   node hub.js look                                builds it and shows it at http://localhost:8750
//   node hub.js add <file.zip>                      adds the page a creator sent (the zip the form saves): checks the text,
//                                                   reads each module from its GitHub release, copies the pictures
//   node hub.js add <text file> [picture ...]       the same from the text alone and its pictures
//   node hub.js add <file> [...] --replace          the same for a page that is already there
//   node hub.js check                               looks at every listed world and module again
// Nothing here goes online: that takes a push of this folder.
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), zlib = require('zlib');
const T = require('./src/templates.js'), Mod = require('./tools/module_update.js'), { marked } = require('./tools/marked.cjs');
const at = (...p) => path.join(__dirname, ...p), disk = at, esc = T.esc;
const json = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')), fail = m => { throw new Error(m); };
const site = json(at('site.json'));
const GITHUB = process.env.HUB_GITHUB || 'https://github.com', VOYAGE = process.env.HUB_VOYAGE || 'https://voyage.io';   // the tests put a stand-in here
const creators = () => fs.readdirSync(at('creators')).filter(f => f.endsWith('.json')).sort().map(f => json(at('creators', f)));

// ---------- the site ----------
const CSP = "default-src 'none'; img-src 'self' data:; style-src 'self'; font-src 'self'; script-src 'self'; connect-src 'self'; frame-src 'self'; base-uri 'none'; form-action 'none'";
// o: { root: the way back to the front page, title, about, picture, now: the part of the menu, script }
function shell(body, o) {
  const r = o.root, url = site.address + (o.path || ''), name = o.title ? o.title + ' - Voyage+ Hub' : 'Voyage+ Hub';
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<title>${esc(name)}</title>
<meta name="description" content="${esc(o.about)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Voyage+ Hub"><meta property="og:title" content="${esc(o.title || 'Voyage+ Hub')}"><meta property="og:description" content="${esc(o.about)}"><meta property="og:url" content="${esc(url)}">${`<meta property="og:image" content="${esc(site.address + (o.picture ? 'pictures/' + o.picture : 'art/share.jpg'))}"><meta name="twitter:card" content="summary_large_image">`}
<link rel="canonical" href="${esc(url)}">
<link rel="icon" href="${r}icon.png">
<link rel="stylesheet" href="${r}style.css">
<script src="${r}theme.js"></script>
</head>
<body>
<a class="btn gold skip" href="#main">Skip to the page</a>
<header class="top"><div class="wrap"><a class="logo" href="${r || './'}"><img src="${r}icon.png" alt="">Voyage+ Hub</a><nav aria-label="Main"><a href="${r || './'}#worlds">Worlds</a><a href="${r || './'}#creators">Creators</a><a href="${r || './'}#guides">Guides</a></nav><button type="button" class="theme" id="theme" aria-label="Switch the theme"><svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5a.6.6 0 0 0-.8-.7 9.8 9.8 0 1 0 12.6 12.6.6.6 0 0 0-.7-.8z"/></svg><svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.6"/><path d="M11 1.8h2v3.4h-2zM11 18.8h2v3.4h-2zM1.8 11h3.4v2H1.8zM18.8 11h3.4v2h-3.4zM4.1 5.5l1.4-1.4 2.4 2.4-1.4 1.4zM16.1 17.5l1.4-1.4 2.4 2.4-1.4 1.4zM5.5 19.9l-1.4-1.4 2.4-2.4 1.4 1.4zM17.5 7.9l-1.4-1.4 2.4-2.4 1.4 1.4z"/></svg></button><a class="btn ${o.now === 'get' ? 'pale' : 'gold'}" href="${r}get/">Get Voyage+</a></div></header>
<main id="main">
${body}
</main>
<footer><div class="wrap"><p>Voyage+ is unofficial. It is not made by or affiliated with Voyage or Latitude. Worlds based on existing games are unofficial fan work. Being listed here doesn't mean we checked a module's code.</p><nav aria-label="Elsewhere"><a href="${esc(site.discord)}">Discord</a><a href="${esc(site.github)}">GitHub</a><a href="${r}new/">Make your page</a></nav></div></footer>
${o.script ? `<script src="${r}templates.js"></script><script src="${r}app.js"></script>${/ id="form"/.test(body) ? `<script src="${r}form.js"></script>` : ''}` : ''}${/ id="(slides|big)"/.test(body) ? `<script src="${r}show.js"></script>` : ''}${/ data-mods=| id="has"/.test(body) ? `<script src="${r}vplus.js"></script>` : ''}
</body>
</html>
`;
}
const INSTALL = `<dialog id="install" aria-labelledby="i-title"><h2 id="i-title">Install</h2><ol><li>Get <a href="ROOTget/">Voyage+</a> if you don't have it yet. It takes about two minutes.</li><li>Open Voyage+ from your browser's toolbar or puzzle icon, then <b>Options</b>.</li><li>Find the part for modules from other creators and paste <span id="i-which">this link</span>:<div id="i-links"></div></li><li>Click <b>Check link</b>, read the card, then click <b>Install</b>.</li></ol><p class="small muted">The first module also needs a switch in your browser. <a href="ROOTguides/install-module/">Every step with pictures</a></p><div class="row"><a class="btn gold" href="ROOTget/">Get Voyage+</a><a class="btn" id="i-play" target="_blank" rel="noopener" hidden>I have it, play</a><button type="button" id="i-close">Close</button></div></dialog>`;
const NOPIC = '<div class="nopic">No picture yet</div>';
// a creator's pictures, opened large
const BIG = '<dialog id="big" aria-label="Picture"><span class="pan"><img alt=""></span><div><button type="button" data-turn="-1" aria-label="The one before">&#8249;</button><p></p><button type="button" data-turn="1" aria-label="The next one">&#8250;</button><button type="button" class="x">Close</button></div></dialog>';
// the head of a page: its title on the sky, and one of the figures in src\art
const band = (r, h1, p, who, more) => `<div class="band"><div class="wrap"><div class="t"><h1>${h1}</h1>${p ? `<p>${p}</p>` : ''}${more || ''}</div><img src="${r}art/one-${who}.webp" alt=""></div></div>`;
// all pictures of a world, its main one first
const shots = (w, root, load) => !w.picture ? [{ html: NOPIC, src: '', name: '' }] : [{ src: root + 'pictures/' + w.picture, name: '', load }, ...(w.more || []).map(m => ({ src: root + 'pictures/' + m.picture, name: m.name || '' }))];
const picture = (w, root, first) => w.picture ? `<img src="${root}pictures/${esc(w.picture)}" alt="" ${first ? 'fetchpriority="high"' : 'loading="lazy"'}>` : NOPIC;
const count = (n, w) => n ? `${n} ${w}${n > 1 ? 's' : ''}` : '';

function home(all, find) {
  const worlds = all.flatMap(x => x.worlds.map(y => [x, y])), groups = [...new Set(site.guides.map(g => g.group))], many = worlds.length > 1, every = all.flatMap(x => x.modules.map(m => ({ ...m, by: x.name })));
  const at = (x, y) => `${esc(x.page)}/${esc(T.paths(x)[x.worlds.indexOf(y)])}/`;
  // the worlds, one at a time. src\show.js starts at another one on each visit
  const slide = ([x, y], i) => { const load = i ? 'loading="lazy"' : 'fetchpriority="high"'; return `<li class="slide c-${esc(x.colour)}">${T.view(shots(y, '', load))}<div class="t"><h2>${esc(T.short(y.title))}</h2><p>${esc(y.text)}</p><p class="small">By <a href="${esc(x.page)}/">${esc(x.name)}</a></p>${T.act(y.uses.map(find), y, `<a class="btn glass" href="${at(x, y)}">Details<span class="sr"> of ${esc(T.short(y.title))}</span></a>`)}</div></li>`; };
  // a small picture turns the row to its world, the name under it goes to the world's own page
  const pick = ([x, y], i) => `<div><button type="button" data-to="${i}" aria-label="Show ${esc(T.short(y.title))}">${y.picture ? `<img src="pictures/${esc(y.picture)}" alt="" loading="lazy">` : '<span class="nopic"></span>'}</button><a href="${at(x, y)}"><b>${esc(T.short(y.title))}</b></a></div>`;
  // what worlds do with Voyage+: a part of a real picture, which opens whole. The name goes to the world. The list is in site.json
  const show = s => { const [x, y] = worlds.find(([x, y]) => at(x, y) === s.world + '/') || fail('site.json, "shows": there is no world at ' + s.world), one = p => fs.existsSync(p) ? p : fail('There is no ' + p), [w, h] = size(fs.readFileSync(one(disk('src', 'art', s.art)))); one(disk('pictures', s.full)); return `<figure><a class="shot" href="pictures/${esc(s.full)}" data-all="${esc(JSON.stringify([['pictures/' + s.full, s.title]]))}" target="_blank" rel="noopener" aria-label="${esc(s.title + ', in ' + T.short(y.title) + ', large')}"><img src="art/${esc(s.art)}" alt="" width="${w}" height="${h}" loading="lazy"></a><figcaption><b>${esc(s.title)}</b><span>${esc(s.line)}</span><a href="${at(x, y)}">${esc(T.short(y.title))}</a></figcaption></figure>`; };
  // a creator: their own picture, or the one of their first world
  const tile = x => { const own = x.picture || (x.worlds.find(y => y.picture) || {}).picture; return `<a class="tile${x.picture || !own ? '' : ' wide'} c-${esc(x.colour)}" href="${esc(x.page)}/">${own ? `<img src="pictures/${esc(own)}" alt="" loading="lazy">` : T.face(x)}<span><b>${esc(x.name)}</b>${count(x.worlds.length, 'world') || 'Modules'}</span></a>`; };
  return `<section class="show" id="worlds"><div class="wrap"><div class="say"><div><h1>Worlds for Voyage+</h1><p>Voyage+ is a free add-on for your browser. It lets Voyage worlds have their own rules, real dice, maps and battle screens.</p></div>${many ? '<div class="arrows"><button type="button" data-step="-1" aria-label="The world before">&#8249;</button><button type="button" data-step="1" aria-label="The next world">&#8250;</button></div>' : ''}</div>${every.length ? `<div class="news" id="news"${T.names(every)} hidden><p role="status"></p><button type="button" class="dark">Update</button></div>` : ''}</div>
<div class="wrap"><ul class="slides" id="slides" tabindex="0" aria-label="Worlds">${worlds.map(slide).join('\n')}</ul>
<div class="picks">${worlds.map(pick).join('')}<a href="new/"><span class="plus" aria-hidden="true">+</span><b>Your world here</b></a></div></div></section>
<section class="part wrap"><div class="adds"><h2>Turn-based battles in one world, D&amp;D dice in the next</h2><div class="say"><p>With Voyage+, a world can bring its own rules, screens and controls to Voyage. All three of these are worlds you can play.</p><div class="row"><a class="btn gold" href="get/">Get Voyage+</a></div></div></div>
<div class="does">${site.shows.map(show).join('\n')}</div>
<div class="extra"><p><b>In every world</b>Even one made without Voyage+: your story kept on your computer, your own portraits and a save editor.</p><p><b>In your world</b>A module can be a single button or a whole rulebook. Your AI agent can build one from our <a href="guides/ai-agents/">guide</a>.</p></div></section>
<section class="part gallery" id="creators"><div class="wrap"><h2>Creators</h2>${all.map(tile).join('')}
<div class="yours${all.length % 4 === 3 || all.length % 4 === 0 ? ' row4' : all.length % 4 === 1 ? ' three' : ''}"><div class="ytop"><h3>Put your world here</h3><a class="btn dark" href="new/">Make your page</a></div><p>For any world that uses Voyage+, once it is published on Voyage.</p><ol class="steps"><li>Fill in the form, or let your AI agent do it. You see your page as you go.</li><li>Save it as a file and post that on Discord.</li><li>We check it and put your page online.</li></ol></div></div></section>
<section class="part" id="guides"><div class="wrap"><div class="side"><h2>Guides</h2><p class="muted">Not in here? <a href="${esc(site.discord)}">Ask on Discord</a>.</p><img src="art/write.webp" alt="" width="420" height="420" loading="lazy"></div><div class="guides">${groups.map(g => `<div><h3>${esc(g)}</h3>${g === 'Playing' ? '<div><a href="get/">Get Voyage+</a><p>About two minutes, once.</p></div>' : ''}${site.guides.filter(x => x.group === g).map(x => `<div><a href="guides/${x.file.replace('.md', '')}/${x.hash ? '#' + x.hash : ''}">${esc(x.label || x.title)}</a><p>${esc(x.line)}</p></div>`).join('')}</div>`).join('')}</div></div></section>` + BIG;
}
const get = () => band('../', 'Get Voyage+', "It takes about two minutes, once. You need a computer, or an Android phone with Vivaldi or Titanium. iPhones, Firefox and Safari can't run it.", 'get') + `<div class="wrap get"><div><div><p id="has" class="notice" hidden><b>You have Voyage+ <span id="hasv"></span>.</b> <a href="../#worlds">Pick a world</a> and press Play.</p><p id="cannot" hidden><b>This browser can't run Voyage+.</b> Open this page in Chrome, Brave, Edge, Opera or Vivaldi on a computer, or in Vivaldi or Titanium on an Android phone.</p><div class="seg" id="seg"></div></div>
<ol class="do" id="onpc"><li><h3>Download it</h3><div class="row"><a class="btn gold" href="${esc(site.download)}">Download Voyage+</a></div></li>
<li><h3>Unzip it into a folder that will stay there</h3><p>For example Documents\\VoyagePlus. Your browser reads Voyage+ from that folder each time it starts, so don't move or delete it. Program Files, the Windows folder and AppData won't work: Voyage+ can't update itself there.</p></li>
<li><h3>Open your extensions page</h3><p>Copy this into the address bar. A website isn't allowed to open it for you.</p><div class="row"><span class="mono" id="ext">chrome://extensions</span><button type="button" data-copy="ext">Copy</button></div></li>
<li><h3>Switch on Developer mode</h3><p id="devwhere">It's top right on that page.</p></li>
<li><h3>Click Load unpacked and pick the folder</h3><p>It's the one with manifest.json in it.</p></li>
<li><h3>Click Details on the Voyage+ card and turn on Allow User Scripts</h3><p>Worlds with a module of their own need this switch. <a href="../guides/install-module/#turn-on-allow-user-scripts">See where it is</a></p></li>
<li><h3>Reload any Voyage tab you had open</h3><p>Then click the puzzle icon in the toolbar and pin Voyage+, so its button is always there.</p></li></ol>
<ol class="do" id="onphone" hidden><li><h3>Open this page in Vivaldi or Titanium</h3><p>Both are free on Google Play and can run add-ons. Most other browsers on a phone can't.</p></li>
<li><h3>Download Voyage+</h3><div class="row"><a class="btn gold" href="${esc(site.download)}">Download Voyage+</a></div></li>
<li><h3>Unzip it with your Files app</h3><p>Put it in a folder that will stay there, for example Documents/VoyagePlus.</p></li>
<li><h3>Open the extensions page</h3><p><b>Vivaldi:</b> tap the Extensions button in the address bar, then Manage Extensions.<br><b>Titanium:</b> open this address:</p><div class="row"><span class="mono" id="ext2">chrome://extensions</span><button type="button" data-copy="ext2">Copy</button></div></li>
<li><h3>Switch on Developer mode</h3><p>If you can't see the switch, turn on Desktop site in the browser's menu.</p></li>
<li><h3>Tap Load unpacked and pick the folder</h3><p>It's the one with manifest.json in it. Loading can take a moment.</p></li>
<li><h3>Tap Details under Voyage+ and turn on Allow User Scripts</h3><p>Worlds with a module of their own need this switch. <a href="../guides/install-module/#turn-on-allow-user-scripts">See where it is</a></p></li>
<li><h3>Reload any Voyage tab you had open</h3><p>Voyage+ is made for computers first, so some of its screens are tight on a phone. If its Update button can't write to the folder, download the new version, unzip it over the old one, and tap the reload arrow on the Voyage+ card.</p></li></ol></div>
<div class="aside"><div class="ext" id="pcpic" role="img" aria-label="The extensions page: Developer mode is a switch at the top, Load unpacked is a button below it, and the Voyage+ card appears at the end"><div class="h" id="exth"><b>Extensions</b><span class="d hot">Developer mode <i></i></span></div><div class="b"><span class="hot">Load unpacked</span><span>Pack extension</span><span>Update</span></div><div class="c"><img src="../icon.png" alt=""><div><b>Voyage+ (unofficial)</b><br>This card appears when you're done</div></div></div>
<div class="next"><h3>Done?</h3><p>Pick a world and press Play. Voyage+ starts by itself.</p><a class="btn dark" href="../#worlds">See the worlds</a><a href="../guides/install-module/">Install a module</a><a href="../guides/playing/">Friends, updates and fixes</a></div></div></div>`;
const form = () => band('../', 'Make your page', 'Fill this in, save it as one file and post that on Discord. Nothing leaves your browser until you send it yourself.', 'new') + `<div class="wrap make">
<form id="form" autocomplete="off" data-address="${esc(site.address.replace(/^https:\/\//, ''))}"><div class="file f"><label for="openfile"><b>Have a file already?</b></label><small>Open the zip you saved here before, or what your AI agent made: <code>page.json</code> and the pictures, all chosen together.</small><input type="file" id="openfile" accept=".zip,.json,.txt,image/png,image/jpeg,image/webp" multiple><div id="opened" role="status" hidden></div><small>No file yet? <a href="../guides/your-page/#let-an-ai-agent-do-it">Let your AI agent make it</a>, or fill in the form.</small></div><fieldset><legend>You</legend>
<label class="f"><span>Name</span><input id="d-name" data-k="name" maxlength="40"><small id="slug"></small></label>
<label class="f"><span>About you, in a sentence or two</span><textarea id="d-about" data-k="about" maxlength="200"></textarea></label>
<label class="f"><span>Where players can reach you</span><input id="d-where" data-k="where" maxlength="80" placeholder="Your Discord name, or a link"></label>
<div class="f"><label for="d-pic"><b>Your picture</b></label><small>Square, at least 400 x 400 pixels: a portrait, a logo, anything of yours. It is on the front page and on your page. Without one we use your first world's picture.</small><div class="shots" id="me"></div><input type="file" id="d-pic" accept="image/png,image/jpeg,image/webp"></div>
<div class="f"><b>Colour of your page</b><div class="tints" id="tints"></div></div></fieldset>
<fieldset><legend>Your worlds</legend><p class="notice"><b>Published worlds only.</b> We can't list a draft or a private world. Publish it on Voyage first.</p><div class="rows" id="worldrows"></div><div><button type="button" data-more="worlds" id="addworld">Add another world</button></div></fieldset>
<fieldset><legend>Your modules</legend><p class="muted" id="nomods">Only if you made one. Worlds that use someone else's module don't need anything here.</p><div class="rows" id="modrows"></div><div><button type="button" data-more="modules" id="addmod">Add a module</button></div></fieldset>
<div class="send"><label class="tick"><input type="checkbox" id="d-ok"><span>My worlds are published on Voyage, and all of this is my own work or used with its maker's permission.</span></label>
<div id="missing"></div>
<div class="row"><button type="button" class="gold" id="save" disabled>Save my page as a file</button><button type="button" class="link" id="clear">Empty the form</button></div>
<p id="after" role="status" hidden><span id="said"></span> in the <a href="${esc(site.discord)}">Voyage+ topic on Discord</a>. We check it and put your page online.</p>
<p class="small muted">Your text stays in this browser. Your pictures don't, so save the file before you close the page. To change your page later, open the file here again.</p>
<details><summary>Send only the text</summary><p class="small muted">Then attach your pictures on Discord yourself, with the names they have here.</p><pre class="out" id="out" tabindex="0" aria-label="The text to send"></pre><button type="button" id="copyout" disabled>Copy the text</button></details></div></form>
<div class="see"><h2>How it will look</h2><div class="seg" id="tabs" role="group" aria-label="Which page"></div><div id="prev" inert></div></div></div>`;

function guide(g) {
  const src = fs.readFileSync(at('guides', g.file), 'utf8').replace(/\r\n/g, '\n'), seen = {}, toc = [];
  const id = t => { let s = T.slug(t.replace(/<[^>]+>|[`*]/g, '').replace(/&[^;]+;/g, '')).slice(0, 60) || 'part'; seen[s] = (seen[s] || 0) + 1; return seen[s] > 1 ? s + '-' + seen[s] : s; };
  const r = new marked.Renderer(), folder = site.github + '/tree/main/modules_guide/', raw = site.github + '/raw/main/modules_guide/';
  r.heading = function (h) { const t = this.parser.parseInline(h.tokens), i = id(t); if (h.depth <= 2 && toc.first) toc.push([h.depth, i, t.replace(/<[^>]+>/g, '')]); toc.first = true; return `<h${h.depth} id="${i}">${t}</h${h.depth}>\n`; };
  const table = marked.Renderer.prototype.table; r.table = function (t) { return '<div class="scroll">' + table.call(this, t) + '</div>'; };
  const a = marked.Renderer.prototype.link; r.link = function (l) { if (!/^(https:|#|\.\.\/)/.test(l.href)) l = { ...l, href: raw + l.href }; return a.call(this, l); };
  r.image = l => { const f = path.basename(l.href), p = at('guides', 'pictures', f); if (!fs.existsSync(p)) fail(`guides\\${g.file}: there is no guides\\pictures\\${f}`); const [w, h] = size(fs.readFileSync(p)); return `<img src="../../pictures/guides/${esc(f)}" alt="${esc(l.text)}" width="${Math.round(w / 2)}" height="${Math.round(h / 2)}" loading="lazy">`; };   // taken at double size
  const html = marked.parse(src, { renderer: r, gfm: true, async: false });
  const tools = g.copy ? `<div class="row"><button type="button" class="gold" data-file="guide.md">Copy the whole guide</button><a class="btn pale" href="guide.md" download="${esc('voyage_plus_' + g.file.replace(/-/g, '_'))}">Download it</a></div>` : g.file === 'modules.md' ? `<div class="row"><a class="btn gold" href="${esc(raw + 'starter/yourname.starter.zip')}">Starter module (.zip)</a><a class="btn pale" href="${esc(raw + 'module_update.js')}">module_update.js</a><a class="btn pale" href="${esc(folder)}">The folder on GitHub</a></div>` : g.file === 'updates.md' ? `<div class="row"><a class="btn gold" href="${esc(raw + 'module_update.js')}">Download module_update.js</a></div>` : '';
  // the first heading is the page's title: it goes on the sky
  const h1 = /<h1 id="([^"]*)">([\s\S]*?)<\/h1>\n/.exec(html), name = g.file.replace('.md', '');
  return { src, html: band('../../', h1 ? h1[2] : esc(g.title), '', g.art || name, tools) + `<div class="wrap guide"><nav class="toc" aria-label="In this guide">${toc.map(t => t[0] === 1 ? `<b>${t[2]}</b>` : `<a href="#${t[1]}">${t[2]}</a>`).join('')}</nav><article class="md">${h1 ? html.replace(h1[0], '') : html}</article></div>` };
}

function build(quiet) {
  const all = creators(), out = at('docs'), files = {};
  const put = (f, b) => { files[f] = Buffer.isBuffer(b) ? b : Buffer.from(b, 'utf8'); };
  const mods = all.flatMap(c => c.modules.map(m => ({ id: m.id, title: m.title, text: m.text, version: m.version, by: c.name, page: c.page, from: m.from, key: m.key, author: m.author }))), find = id => mods.find(m => m.id === id) || null;
  const pages = new Set();
  for (const c of all) {
    const bad = T.lacks(c, s => pages.has(s)); if (c.page !== T.slug(c.name) && !c.pageKept) bad.push('page should be ' + T.slug(c.name)); if (!T.COLOURS.includes(c.colour)) bad.push('colour'); for (const m of c.modules) if (!m.id || !m.key || !m.version) bad.push(`"${m.title}" was not read from its release. Add the page with: node hub.js add`);
    if (c.picture && (!/^[a-z0-9-]+\.(webp|png|jpg)$/.test(c.picture) || !fs.existsSync(at('pictures', c.picture)))) bad.push('pictures\\' + c.picture + ' is not there');
    for (const w of c.worlds) for (const m of w.more || []) if (!/^[a-z0-9-]+\.(webp|png|jpg)$/.test(m.picture) || !fs.existsSync(at('pictures', m.picture))) bad.push('pictures\\' + m.picture + ' is not there');
    for (const w of c.worlds) { if (w.picture && !/^[a-z0-9-]+\.(webp|png|jpg)$/.test(w.picture)) bad.push('the name of a picture: ' + w.picture); else if (w.picture && !fs.existsSync(at('pictures', w.picture))) bad.push('pictures\\' + w.picture + ' is not there'); for (const u of w.uses) if (!find(u)) bad.push(`"${w.title}" uses ${u}, which is on no page`); if (w.page && !/^[a-z0-9-]{1,60}$/.test(w.page)) bad.push('the address of "' + w.title + '": ' + w.page); }
    if (bad.length) fail('creators\\' + c.page + '.json: ' + bad.join('; ')); pages.add(c.page);
  }
  put('index.html', shell(home(all, find) + (mods.length ? INSTALL.replace(/ROOT/g, '') : ''), { root: '', about: 'Worlds, modules and guides for Voyage+, the free browser add-on for Voyage.', script: mods.length }));
  for (const c of all) {
    const first = (c.worlds.find(w => w.picture) || {}).picture, view = root => ({ root, me: c.picture && root + 'pictures/' + c.picture, module: find, pic: (w, i) => picture(w, root, root !== '../'), all: w => shots(w, root) });
    put(c.page + '/index.html', shell(`<div id="creator">${T.creator(c, view('../'))}</div>` + BIG + (c.modules.length || c.worlds.some(w => w.uses.length) ? INSTALL.replace(/ROOT/g, '../') : ''), { root: '../', path: c.page + '/', title: c.name, about: c.about, picture: first, script: true }));
    T.paths(c).forEach((p, i) => { const w = c.worlds[i]; put(`${c.page}/${p}/index.html`, shell(`<div id="creator">${T.world(c, i, view('../../'))}</div>` + BIG + (w.uses.length ? INSTALL.replace(/ROOT/g, '../../') : ''), { root: '../../', path: `${c.page}/${p}/`, title: w.title, about: w.text, picture: w.picture, script: true })); });
  }
  put('get/index.html', shell(get(), { root: '../', path: 'get/', title: 'Get Voyage+', about: 'How to install Voyage+, the free browser add-on for Voyage. About two minutes, once.', now: 'get', script: true }));
  put('new/index.html', shell(form(), { root: '../', path: 'new/', title: 'Make your page', about: 'Creators: put your Voyage+ worlds and modules on the hub.', script: true }));
  for (const g of site.guides) { const n = g.file.replace('.md', ''), x = guide(g); put(`guides/${n}/index.html`, shell(x.html, { root: '../../', path: `guides/${n}/`, title: g.title, about: g.line, script: !!g.copy })); if (g.copy) put(`guides/${n}/guide.md`, x.src); }
  put('404.html', shell(band('/', 'There is no page here', 'It may have moved, or the address has a typing mistake.', 'nothing', '<div><a class="btn gold" href="/">See the worlds</a></div>'), { root: '/', about: 'There is no page here.' }));
  put('hub.json', JSON.stringify({ hub: 1, pages: all.map(c => c.page), modules: mods.map(({ id, title, by }) => ({ id, title, by })) }) + '\n'); put('.nojekyll', '');
  for (const f of ['style.css', 'app.js', 'form.js', 'templates.js', 'show.js', 'theme.js', 'vplus.js', 'here.html', 'icon.png']) put(f, fs.readFileSync(at('src', f)));
  for (const f of fs.readdirSync(at('src', 'fonts'))) put('fonts/' + f, fs.readFileSync(at('src', 'fonts', f)));
  // the speech bubble at a Discord link gives way to Discord's own symbol, once its file from discord.com/branding is there as src\art\discord.svg
  const symbol = at('src', 'art', 'discord.svg'), own = fs.existsSync(symbol);
  for (const f of fs.readdirSync(at('src', 'art'))) if (f !== 'discord.svg') put('art/' + f, fs.readFileSync(own && f === 'i-talk.svg' ? symbol : at('src', 'art', f)));
  for (const p of new Set(all.flatMap(c => [c.picture, ...c.worlds.flatMap(w => [w.picture, ...(w.more || []).map(m => m.picture)])]).filter(Boolean))) put('pictures/' + p, fs.readFileSync(at('pictures', p)));
  for (const f of fs.readdirSync(at('guides', 'pictures'))) put('pictures/guides/' + f, fs.readFileSync(at('guides', 'pictures', f)));
  // browsers keep a file for some minutes. Each picture, style and script has a mark of its content in its address, so a changed one is seen at once
  const marks = {}, mark = f => marks[f] || (marks[f] = require('crypto').createHash('sha256').update(files[f]).digest('hex').slice(0, 8)), known = (all, lead, f) => files[f] ? `${lead}${f}?v=${mark(f)}` : all, here = site.address.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const f of Object.keys(files)) if (f.endsWith('.html') && f !== 'here.html') files[f] = Buffer.from(files[f].toString('utf8')
    .replace(new RegExp(`((?:"|&quot;)(?:(?:\\.\\./)+|/|${here})?)((?:pictures|art)/[\\w./-]+\\.(?:webp|png|jpg|svg))(?="|&quot;)`, 'g'), known)
    .replace(/((?:src|href)="(?:(?:\.\.\/)+|\/)?)([\w-]+\.(?:css|js|png))(?=")/g, known), 'utf8');
  // docs\ is this tool's own folder: what is no longer part of the site goes away
  const old = fs.existsSync(out) ? fs.readdirSync(out, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => path.relative(out, path.join(e.parentPath || e.path, e.name)).split(path.sep).join('/')) : [];
  let wrote = 0; for (const f of Object.keys(files)) { const p = path.join(out, f); if (fs.existsSync(p) && fs.readFileSync(p).equals(files[f])) continue; fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, files[f]); wrote++; }
  const gone = old.filter(f => !files[f]); for (const f of gone) fs.rmSync(path.join(out, f));
  if (!quiet) console.log(`The site is in docs\\: ${all.length} creator${all.length > 1 ? 's' : ''}, ${Object.keys(files).length} files, ${wrote} changed${gone.length ? ', ' + gone.length + ' removed' : ''}.`);
  return files;
}

// ---------- a module's release, read as Voyage+ reads it ----------
async function release(from) {
  const repo = T.repo(from) || fail(from + ' is not a GitHub address'), base = `${GITHUB}/${repo}/releases/latest/download/`, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vphub-'));
  const grab = async (f, max) => { const r = await fetch(base + f).catch(e => fail('GitHub did not answer (' + e.message + ').')); if (r.status === 404) fail(`The latest release at github.com/${repo} has no ${f}.`); if (!r.ok) fail(`github.com/${repo} answered ${r.status}.`); const b = Buffer.from(await r.arrayBuffer()); if (b.length > max) fail(f + ' is too large.'); return b; };
  try {
    const list = await grab(Mod.LIST, 200000), L = JSON.parse(list.toString('utf8'));
    if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,120}\.zip$/.test(String(L.file))) fail('Its update list names no usable file.');
    fs.writeFileSync(path.join(dir, Mod.LIST), list); fs.writeFileSync(path.join(dir, Mod.LIST + '.sig'), await grab(Mod.LIST + '.sig', 4096));
    const zip = await grab(L.file, 64 * 1024 * 1024); fs.writeFileSync(path.join(dir, L.file), zip);
    const m = JSON.parse(Mod.unzip(zip)['module.json'].toString('utf8').replace(/^\uFEFF/, '')); if (!m.update) fail('Its module.json has no "update" block, so it cannot be installed from a link.');
    Mod.check(dir, { key: m.update.key });   // signature, size, sha256 and everything an install checks
    if (T.repo(m.update.from).toLowerCase() !== repo.toLowerCase()) fail(`It gets its updates from ${m.update.from}, not from github.com/${repo}.`);
    return { id: m.id, version: m.version, key: m.update.key, author: m.author, uses: m.uses || [], from: 'github:' + repo, name: m.title };
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
// Voyage answers 404 for a private world and for an address that is no world. An unlisted draft still answers, so a look at the page, signed out, is needed as well
async function seen(w) { const u = VOYAGE + w.link.slice('https://voyage.io'.length); try { const r = await fetch(u, { redirect: 'follow' }); return r.status === 404 ? 'no' : r.ok ? 'yes' : 'Voyage answered ' + r.status; } catch (e) { return 'Voyage did not answer'; } }
// a creator's zip: { name: bytes }. It comes from a stranger, so nothing in it is written anywhere by its own name, and what it unpacks to is held to a size
function unpack(buf) {
  const out = {}; let e = buf.length - 22, left = 80e6; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--; if (e < 0) fail('The zip cannot be read.');
  let at = buf.readUInt32LE(e + 16); const n = buf.readUInt16LE(e + 10); if (n > 200) fail('The zip has too many files.');
  for (let i = 0; i < n; i++) {
    const how = buf.readUInt16LE(at + 10), size = buf.readUInt32LE(at + 20), nl = buf.readUInt16LE(at + 28), lo = buf.readUInt32LE(at + 42), name = buf.slice(at + 46, at + 46 + nl).toString('utf8');
    at += 46 + nl + buf.readUInt16LE(at + 30) + buf.readUInt16LE(at + 32); if (/\/$|^__MACOSX/.test(name)) continue; if (how !== 0 && how !== 8) fail('The zip cannot be read. Ask for the one the form saves.');
    const ds = lo + 30 + buf.readUInt16LE(lo + 26) + buf.readUInt16LE(lo + 28), raw = buf.slice(ds, ds + size);
    try { out[name] = how === 8 ? zlib.inflateRawSync(raw, { maxOutputLength: Math.max(1, left) }) : raw; } catch (x) { fail('The zip is broken or far too large: ' + name); } left -= out[name].length; if (left < 0) fail('The zip is far too large.');
  }
  return out;
}
const kindOf = b => b.slice(0, 3).equals(Buffer.from([255, 216, 255])) ? 'jpg' : b.slice(0, 4).equals(Buffer.from([137, 80, 78, 71])) ? 'png' : b.slice(0, 4).toString('latin1') === 'RIFF' && b.slice(8, 12).toString('latin1') === 'WEBP' ? 'webp' : '';
// how large a picture is, out of its head: [width, height], or null
function size(b) {
  const k = kindOf(b); try {
    if (k === 'png') return [b.readUInt32BE(16), b.readUInt32BE(20)];
    if (k === 'jpg') for (let i = 2; i < b.length - 9;) { if (b[i] !== 255) { i++; continue; } const m = b[i + 1]; if (m >= 0xC0 && m <= 0xCF && ![0xC4, 0xC8, 0xCC].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; if (m === 255) i++; else if (m === 1 || (m >= 0xD0 && m <= 0xD8)) i += 2; else i += 2 + b.readUInt16BE(i + 2); }
    if (k === 'webp') { const t = b.slice(12, 16).toString('latin1'); if (t === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; if (t === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >>> 14) & 0x3fff) + 1]; } if (t === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]; }
  } catch (e) {} return null;
}
async function add(args) {
  const replace = args.includes('--replace'), [file, ...given] = args.filter(a => a !== '--replace'); if (!file) fail('Which file? node hub.js add <the zip a creator sent>');
  const pics = given.map(p => ({ name: path.basename(p), bytes: fs.readFileSync(p) })), first = fs.readFileSync(file); let whole = first;
  if (first.slice(0, 2).toString('latin1') === 'PK') { const z = unpack(first), n = Object.keys(z).filter(x => /\.(json|txt)$/i.test(x)).sort((a, b) => /page\.json$/i.test(b) - /page\.json$/i.test(a))[0]; if (!n) fail('There is no page.json in the zip.'); whole = z[n]; for (const x of Object.keys(z)) if (kindOf(z[x])) pics.push({ name: path.basename(x), bytes: z[x] }); }
  const t = whole.toString('utf8').replace(/^\uFEFF/, ''), a = t.indexOf('{'), z = t.lastIndexOf('}'); let d;
  try { d = JSON.parse(t.slice(a, z + 1)); } catch (e) { fail('The text is not whole: ' + e.message + '. Ask the creator to copy it again.'); }
  if (d.voyagePlusHub !== 1) fail("This is not a text from the Hub's form."); for (const k of ['worlds', 'modules']) if (!Array.isArray(d[k])) d[k] = [];
  // a text that is too long is not cut: T.lacks says so below
  const s = v => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, 2000), all = creators(), there = all.find(c => c.page === T.slug(s(d.name, 40)));
  const lines = v => String(v == null ? '' : v).replace(/\r\n?/g, '\n').replace(/[ \t]+$/gm, '').trim();
  const c = { voyagePlusHub: 1, page: T.slug(s(d.name, 40)), name: s(d.name, 40), about: s(d.about, 200), where: s(d.where, 80), colour: T.COLOURS.includes(d.colour) ? d.colour : 'navy',
    worlds: d.worlds.slice(0, 12).map(w => ({ title: s(w.title, 60), link: s(w.link, 200), text: s(w.text, 300), ...(lines(w.description) ? { description: lines(w.description) } : {}), ...(s(w.talk, 160) ? { talk: s(w.talk, 160) } : {}), uses: Array.isArray(w.uses) ? w.uses.slice(0, 20).map(u => s(u, 80)) : [] })), modules: d.modules.slice(0, 12).map(m => ({ title: s(m.title, 40), from: s(m.from, 160), text: s(m.text, 200) })) };
  const n = T.lacks({ ...c, worlds: c.worlds.map((w, i) => ({ ...w, pictures: Array.isArray(d.worlds[i].pictures) ? d.worlds[i].pictures : [] })) }, p => !!there && !replace && p === there.page); if (n.length) fail(there && !replace ? `There is a page for ${c.name} already. To change it, add --replace.` : 'Not added. Still needed: ' + n.join('; '));
  for (const w of c.worlds) { const r = await seen(w); if (r === 'no') fail(`"${w.title}" is not published: ${w.link} opens for nobody else. Ask the creator to publish it on Voyage first.`); if (r !== 'yes') console.log(`  Could not look at "${w.title}": ${r}.`); }
  for (const m of c.modules) { console.log(`Reading ${m.title} from ${m.from} ...`); const r = await release(m.from).catch(e => fail(`"${m.title}": ${e.message}`)); Object.assign(m, { from: r.from, id: r.id, version: r.version, author: r.author, key: r.key, can: r.uses }); console.log(`  ${r.name} ${r.version} by ${r.author}, id ${r.id}, signed. It uses: ${r.uses.join(', ') || 'nothing'}.`); }
  const listed = [...all.filter(x => x.page !== c.page).flatMap(x => x.modules), ...c.modules];
  // a world keeps its own address on the hub when its title changes: the same link on Voyage is the same world
  const key = l => (/\/world\/([^\/]+)/.exec(l) || [])[1]; if (there) { const paths = T.paths(there); for (const w of c.worlds) { const i = there.worlds.findIndex(x => key(x.link) === key(w.link)); if (i >= 0 && paths[i] !== T.slug(w.title)) w.page = paths[i]; } }
  // a world that is new here gets its address from the title as it is shown, without "(Voyage+ Edition)", and in whole words
  for (const w of c.worlds) if (!(there && there.worlds.some(x => key(x.link) === key(w.link)))) { let p = T.slug(T.short(w.title)); if (p.length === 40) p = p.replace(/-[^-]*$/, ''); if (p && p !== T.slug(w.title)) w.page = p; }
  for (const w of c.worlds) w.uses = w.uses.map(u => { const m = c.modules.find(x => x.title === u) || listed.find(x => x.id === u); return m ? m.id : fail(`"${w.title}" uses ${u}, which is on no page of the hub.`); });
  // the text names the pictures of each world, the main one first: "file.webp", or { file, caption }. A text without them: one picture a world, in the order of the worlds
  const named = d.worlds.map(w => Array.isArray(w.pictures) ? w.pictures.slice(0, T.PICTURES).map(x => typeof x === 'string' ? { file: s(x), caption: '' } : { file: s(x && x.file), caption: s(x && x.caption) }).filter(x => x.file) : []), copies = [], used = new Set(), mine = s(d.picture, 160);
  if (!named.flat().length && pics.filter(p => !mine || T.fileKey(p.name) !== T.fileKey(mine)).length > c.worlds.length) fail(`There are ${pics.length} pictures for ${c.worlds.length} world(s).`);
  c.worlds.forEach((w, i) => {
    const old = there && (there.worlds.find(x => x.title === w.title) || there.worlds.find(x => key(x.link) === key(w.link))), files = named.flat().length ? named[i].map(x => { const f = pics.find(p => !used.has(p) && T.fileKey(p.name) === T.fileKey(x.file)); if (f) used.add(f); else if (pics.length) console.log(`  Not given: ${x.file}, for "${w.title}"`); return f && { ...f, caption: x.caption }; }).filter(Boolean) : (l => l[i] ? [l[i]] : [])(pics.filter(p => !mine || T.fileKey(p.name) !== T.fileKey(mine)));
    if (old && old.description && d.worlds[i].description === undefined) w.description = old.description;   // an older text knows no description
    if (!files.length) { if (old && old.picture) w.picture = old.picture; if (old && old.more) w.more = old.more; return; }
    const got = files.map((f, n) => { const b = f.bytes, kind = kindOf(b) || fail(f.name + ' is not a JPG, PNG or WebP picture.'), wh = size(b), odd = wh ? T.fit(...wh) : []; if (b.length > 1500000) odd.push(`It is ${(b.length / 1048576).toFixed(1)} MB. Under 0.5 MB loads better`); if (odd.length) console.log(`  Look at ${f.name}${wh ? ` (${wh.join(' x ')})` : ''}: ${odd.join('. ')}.`); const to = `${c.page}-${w.page || T.slug(w.title) || i}${n ? '-' + (n + 1) : ''}.${kind}`; copies.push([to, b]); return { picture: to, ...(f.caption ? { name: f.caption } : {}) }; });
    w.picture = got[0].picture; if (got.length > 1) w.more = got.slice(1);
  });
  // the creator's own picture: "picture" in the text. A new text without one keeps the one that is there
  if (mine) { const f = pics.find(p => !used.has(p) && T.fileKey(p.name) === T.fileKey(mine)); if (!f) { if (pics.length) console.log(`  Not given: ${mine}, the creator's own picture`); if (there && there.picture) c.picture = there.picture; } else { const kind = kindOf(f.bytes), wh = size(f.bytes); used.add(f); c.picture = `${c.page}--me.${kind}`; copies.push([c.picture, f.bytes]); if (wh && (wh[0] < 400 || wh[1] < 400 || Math.abs(wh[0] / wh[1] - 1) > .03)) console.log(`  Look at ${f.name} (${wh.join(' x ')}): the creator's own picture should be square, 400 x 400 or more. Its edges are cut off.`); } } else if (there && there.picture) c.picture = there.picture;
  if (named.flat().length) { const left = pics.filter(p => !used.has(p)); if (left.length) fail('The text names no such picture: ' + left.map(p => p.name).join(', ') + '. It names: ' + [mine, ...named.flat().map(x => x.file)].filter(Boolean).join(', ')); }
  for (const [f, b] of copies) fs.writeFileSync(at('pictures', f), b); fs.writeFileSync(at('creators', c.page + '.json'), JSON.stringify(c, null, 1) + '\n');
  const none = c.worlds.filter(w => !w.picture).length; console.log(`${there ? 'Changed' : 'Added'} ${c.name}: ${site.address}${c.page}/${none ? `. ${none} world(s) without a picture` : ''}`); for (const p of T.paths(c)) console.log(`  ${site.address}${c.page}/${p}/`); build();
  if (c.worlds.length) console.log(`Before it goes online, open ${c.worlds.length > 1 ? 'these' : 'this'} in a private window. A draft says "Couldn't load this content":\n${c.worlds.map(w => '  ' + w.link).join('\n')}`);
}
async function check() { let bad = 0; for (const c of creators()) for (const w of c.worlds) { const r = await seen(w); if (r !== 'yes') bad++; console.log(`${r === 'yes' ? 'ok ' : 'LOOK'}  ${w.title} by ${c.name}${r === 'yes' ? '' : r === 'no' ? ': its page on Voyage is gone or private' : ': ' + r}`); } for (const c of creators()) for (const m of c.modules) { try { const r = await release(m.from); const same = r.key === m.key && r.id === m.id; if (!same) bad++; console.log(`${same ? 'ok ' : 'LOOK'}  ${m.title} by ${c.name}: ${r.version}${same ? '' : ', but its key or id is not the one we listed. Ask the creator before you change it.'}`); } catch (e) { bad++; console.log(`LOOK  ${m.title} by ${c.name}: ${e.message}`); } } if (!creators().some(c => c.modules.length)) console.log('No modules are listed yet.'); process.exitCode = bad ? 1 : 0; }
function look() {
  build(); const TYPE = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', json: 'application/json', md: 'text/plain; charset=utf-8', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2' }, port = +process.env.PORT || 8750;
  http.createServer((q, r) => { let p; try { p = decodeURIComponent(q.url.split('?')[0]); } catch (e) { p = '/'; } if (p.endsWith('/')) p += 'index.html'; const f = path.normalize(path.join(at('docs'), p)); let ok = f.startsWith(at('docs') + path.sep) && fs.existsSync(f); if (ok && fs.statSync(f).isDirectory()) { r.writeHead(301, { location: q.url + '/' }); return r.end(); } const g = ok ? f : at('docs', '404.html'); r.writeHead(ok ? 200 : 404, { 'content-type': TYPE[g.split('.').pop()] || 'text/plain', 'cache-control': 'no-store' }); r.end(fs.readFileSync(g)); }).listen(port, '127.0.0.1', () => { const url = 'http://localhost:' + port; console.log(`Look at it: ${url}   (close this window to stop)`); if (process.argv.includes('--open') && process.platform === 'win32') require('child_process').spawn('cmd', ['/c', 'start', '', url], { stdio: 'ignore' }); });
}
const [cmd, ...rest] = process.argv.slice(2), run = { build: () => { build(); }, look, add: () => add(rest), check }[cmd];
Promise.resolve().then(() => run ? run() : fail('Commands: build, look, add, check. The head of this file says how each is used.')).catch(e => { console.error(e.message); process.exit(1); });
