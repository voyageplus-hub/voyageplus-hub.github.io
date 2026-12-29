#!/usr/bin/env node
'use strict';
// The Voyage+ hub's tool. It needs Node 18 or newer and nothing else.
//   node hub.js build                               makes the site in docs\ from creators\, pictures\, guides\ and src\
//   node hub.js look                                builds it and shows it at http://localhost:8750
//   node hub.js add <text file> [picture ...]       adds the page a creator sent: checks the text, reads each module from its
//                                                   GitHub release, copies the pictures (one a world, in the order of the worlds)
//   node hub.js add <text file> [...] --replace     the same for a page that is already there
//   node hub.js check                               looks at every listed module's release again
// Nothing here goes online: that takes a push of this folder.
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http');
const T = require('./src/templates.js'), Mod = require('./tools/module_update.js'), { marked } = require('./tools/marked.cjs');
const at = (...p) => path.join(__dirname, ...p), esc = T.esc;
const json = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')), fail = m => { throw new Error(m); };
const site = json(at('site.json'));
const GITHUB = process.env.HUB_GITHUB || 'https://github.com';   // the tests put a stand-in here
const creators = () => fs.readdirSync(at('creators')).filter(f => f.endsWith('.json')).sort().map(f => json(at('creators', f)));

// ---------- the site ----------
const CSP = "default-src 'none'; img-src 'self' data:; style-src 'self'; font-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'";
// o: { root: the way back to the front page, title, about, picture, now: the part of the menu, script }
function shell(body, o) {
  const people = creators().length > 1, r = o.root, url = site.address + (o.path || ''), name = o.title ? o.title + ' - Voyage+ hub' : 'Voyage+ hub';
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<title>${esc(name)}</title>
<meta name="description" content="${esc(o.about)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Voyage+ hub"><meta property="og:title" content="${esc(o.title || 'Voyage+ hub')}"><meta property="og:description" content="${esc(o.about)}"><meta property="og:url" content="${esc(url)}">${o.picture ? `<meta property="og:image" content="${esc(site.address + 'pictures/' + o.picture)}"><meta name="twitter:card" content="summary_large_image">` : ''}
<link rel="canonical" href="${esc(url)}">
<link rel="icon" href="${r}icon.png">
<link rel="stylesheet" href="${r}style.css">
</head>
<body>
<a class="btn gold skip" href="#main">Skip to the page</a>
<header class="top"><div class="wrap"><a class="logo" href="${r || './'}"><img src="${r}icon.png" alt="">Voyage+ hub</a><nav aria-label="Main"><a href="${r || './'}#worlds">Worlds</a>${people ? `<a href="${r || './'}#creators">Creators</a>` : ''}<a href="${r || './'}#guides">Guides</a></nav><a class="btn${o.now === 'get' ? '' : ' gold'}" href="${r}get/">Get Voyage+</a></div></header>
<main id="main">
${body}
</main>
<footer><div class="wrap small muted"><p>Voyage+ is unofficial. It is not made by or affiliated with Voyage or Latitude. Being listed here doesn't mean we checked a module's code.</p><nav aria-label="Elsewhere"><a href="${esc(site.discord)}">Discord</a><a href="${esc(site.github)}">GitHub</a><a href="${r}new/">Make your page</a></nav></div></footer>
${o.script ? `<script src="${r}templates.js"></script><script src="${r}app.js"></script>` : ''}
</body>
</html>
`;
}
const INSTALL = `<dialog id="install" aria-labelledby="i-title"><h2 id="i-title">Install</h2><ol><li>In your browser's toolbar, click the Voyage+ button, then <b>Options</b>.</li><li>Find the part for modules from other creators and paste this link:<div class="linkbox"><span class="mono" id="i-link"></span><button type="button" data-copy="i-link">Copy</button></div></li><li>Click <b>Check link</b>, read the card, then click <b>Install</b>.</li></ol><p class="small muted">You need Voyage+ first. The first module also needs a switch in your browser, and Voyage+ shows you where it is.</p><div class="row"><button type="button" class="gold" id="i-close">Done</button><a class="btn" href="ROOTget/">Get Voyage+</a></div></dialog>`;
const picture = (w, root) => w.picture ? `<img class="pic" src="${root}pictures/${esc(w.picture)}" alt="" loading="lazy">` : '<div class="pic nopic">No picture yet</div>';
const count = (n, w) => n ? `${n} ${w}${n > 1 ? 's' : ''}` : '';

function home(all) {
  const c = all.find(x => x.page === site.top.creator) || fail('site.json: there is no creator ' + site.top.creator), w = c.worlds.find(x => x.title === site.top.world) || fail('site.json: ' + c.name + ' has no world ' + site.top.world);
  const rest = all.flatMap(x => x.worlds.map(y => [x, y])).filter(([, y]) => y !== w), groups = [...new Set(site.guides.map(g => g.group))];
  const yours = `<div class="yours${rest.length ? '' : ' alone'}"><div class="t"><h3>${rest.length ? 'Your world could be here' : 'Any world on Voyage that uses Voyage+ can have a place here'}</h3><p class="muted">${rest.length ? 'It takes a short form.' : 'Its creator gets a page of their own to share.'} Fill it in and send us the text it makes on Discord.</p></div><div><a class="btn" href="new/">Make your page</a></div></div>`.replace('of their own to share. Fill it in', 'of their own to share. Fill in a short form');
  return `<div class="hero"><img src="pictures/${esc(site.top.picture)}" alt="" fetchpriority="high"><div class="wrap"><h1>${esc(w.title)}</h1><p>${esc(w.text)}</p><div class="row">${T.play(w, true)}<a class="btn" href="${esc(c.page)}/">By ${esc(c.name)}</a></div></div></div>
<div class="what"><div class="wrap"><p>These worlds run on Voyage+, a free add-on for your browser. It gives Voyage games their own rules, dice and screens.</p><a class="btn" href="get/">Get Voyage+</a></div></div>
<section class="part wrap" id="worlds"><h2>${rest.length ? 'More worlds' : 'Your world'}</h2>${rest.length ? `<div class="worlds">${rest.map(([x, y]) => `<article class="world">${picture(y, '')}<div class="in"><h3>${esc(y.title)}</h3><p class="muted">${esc(y.text)}</p><div class="row"><a href="${esc(x.page)}/">${esc(x.name)}</a>${T.play(y)}</div></div></article>`).join('')}${yours}</div>` : yours}</section>
${all.length > 1 ? `<section class="part wrap" id="creators"><h2>Creators</h2><div class="people">${all.map(x => `<a class="person" href="${esc(x.page)}/">${T.face(x)}<span><b>${esc(x.name)}</b><span class="muted">${[count(x.worlds.length, 'world'), count(x.modules.length, 'module')].filter(Boolean).join(', ')}</span></span></a>`).join('')}</div></section>` : ''}
<section class="part wrap" id="guides"><h2>Guides</h2><div class="guides">${groups.map(g => `<div><h3>${esc(g)}</h3>${g === 'Playing' ? '<div><a href="get/">Get Voyage+</a><p>About two minutes, once.</p></div>' : ''}${site.guides.filter(x => x.group === g).map(x => `<div><a href="guides/${x.file.replace('.md', '')}/${x.hash ? '#' + x.hash : ''}">${esc(x.label || x.title)}</a><p>${esc(x.line)}</p></div>`).join('')}</div>`).join('')}</div></section>`;
}
const get = () => `<div class="wrap get"><div><div class="head"><h1>Get Voyage+</h1><p class="muted">It takes about two minutes, once. After that it updates itself. You need a computer: phones, Firefox and Safari can't run it yet.</p><p id="cannot" hidden><b>This browser can't run Voyage+.</b> Open this page in Chrome, Brave, Edge, Opera or Vivaldi on a computer.</p><div class="seg" id="seg"></div></div>
<ol class="do"><li><h3>Download it</h3><div class="row"><a class="btn gold" href="${esc(site.download)}">Download Voyage+</a></div></li>
<li><h3>Unzip it into a folder that will stay there</h3><p>For example Documents\\VoyagePlus. Your browser reads Voyage+ from that folder each time it starts, so don't move or delete it. Program Files, the Windows folder and AppData won't work: Voyage+ can't update itself there.</p></li>
<li><h3>Open your extensions page</h3><p>Copy this into the address bar. A website isn't allowed to open it for you.</p><div class="row"><span class="mono" id="ext">chrome://extensions</span><button type="button" data-copy="ext">Copy</button></div></li>
<li><h3>Switch on Developer mode</h3><p id="devwhere">It's top right on that page.</p></li>
<li><h3>Click Load unpacked and pick the folder</h3><p>It's the one with manifest.json in it.</p></li>
<li><h3>Reload any Voyage tab you had open</h3><p>Then click the puzzle icon in the toolbar and pin Voyage+, so its button is always there.</p></li></ol></div>
<div class="aside"><div class="ext" role="img" aria-label="The extensions page: Developer mode is a switch at the top, Load unpacked is a button below it, and the Voyage+ card appears at the end"><div class="h" id="exth"><b>Extensions</b><span class="d hot">Developer mode <i></i></span></div><div class="b"><span class="hot">Load unpacked</span><span>Pack extension</span><span>Update</span></div><div class="c"><img src="../icon.png" alt=""><div><b>Voyage+ (unofficial)</b><br>This card appears when you're done</div></div></div>
<div class="next"><h3>Done?</h3><p class="muted">Pick a world and press Play. Voyage+ starts by itself.</p><a class="btn gold" href="../">See the worlds</a><a href="../guides/playing/">Friends, updates and fixes</a></div></div></div>`;
const form = () => `<div class="wrap make"><div class="head"><h1>Make your page</h1><p class="muted">Fill this in and send us the text at the end. Nothing leaves your browser until you send it yourself.</p></div>
<form id="form" autocomplete="off" data-address="${esc(site.address.replace(/^https:\/\//, ''))}"><fieldset><legend>You</legend>
<label class="f"><span>Name</span><input id="d-name" data-k="name" maxlength="40"><small id="slug"></small></label>
<label class="f"><span>About you, in a sentence or two</span><textarea id="d-about" data-k="about" maxlength="200"></textarea></label>
<label class="f"><span>Where players can reach you</span><input id="d-where" data-k="where" maxlength="80" placeholder="Your Discord name, or a link"></label>
<div class="f"><b>Colour of your page</b><div class="tints" id="tints"></div></div></fieldset>
<fieldset><legend>Your worlds</legend><div class="rows" id="worldrows"></div><div><button type="button" data-more="worlds" id="addworld">Add another world</button></div></fieldset>
<fieldset><legend>Your modules</legend><p class="muted" id="nomods">Only if you made one. Worlds that use someone else's module don't need anything here.</p><div class="rows" id="modrows"></div><div><button type="button" data-more="modules" id="addmod">Add a module</button></div></fieldset>
<div class="send"><label class="tick"><input type="checkbox" id="d-ok"><span>All of this is my own work, or I have its maker's permission.</span></label>
<div id="missing"></div><pre class="out" id="out" tabindex="0" aria-label="The text to send"></pre>
<div class="row"><button type="button" class="gold" id="copyout" disabled>Copy the text</button><button type="button" class="link" id="clear">Empty the form</button><span class="muted small" id="size"></span></div>
<p id="after" role="status" hidden><span id="said"></span> Now paste it in the <a href="${esc(site.discord)}">Voyage+ topic on Discord</a>, with a picture for each world.</p></div></form>
<div class="see"><h2>How it will look</h2><div id="prev" inert></div></div></div>`;

function guide(g) {
  const src = fs.readFileSync(at('guides', g.file), 'utf8').replace(/\r\n/g, '\n'), seen = {}, toc = [];
  const id = t => { let s = T.slug(t.replace(/<[^>]+>|[`*]/g, '').replace(/&[^;]+;/g, '')).slice(0, 60) || 'part'; seen[s] = (seen[s] || 0) + 1; return seen[s] > 1 ? s + '-' + seen[s] : s; };
  const r = new marked.Renderer(), folder = site.github + '/tree/main/modules_guide/', raw = site.github + '/raw/main/modules_guide/';
  r.heading = function (h) { const t = this.parser.parseInline(h.tokens), i = id(t); if (h.depth <= 2 && toc.first) toc.push([h.depth, i, t.replace(/<[^>]+>/g, '')]); toc.first = true; return `<h${h.depth} id="${i}">${t}</h${h.depth}>\n`; };
  const table = marked.Renderer.prototype.table; r.table = function (t) { return '<div class="scroll">' + table.call(this, t) + '</div>'; };
  const a = marked.Renderer.prototype.link; r.link = function (l) { if (!/^(https:|#|\.\.\/)/.test(l.href)) l = { ...l, href: raw + l.href }; return a.call(this, l); };
  const html = marked.parse(src, { renderer: r, gfm: true, async: false });
  const parts = toc.some(t => t[0] === 1), tools = g.copy ? `<div class="tools"><button type="button" class="gold" data-file="guide.md">Copy the whole guide</button><a class="btn" href="guide.md" download="${esc('voyage_plus_' + g.file.replace(/-/g, '_'))}">Download it</a></div>` : g.file === 'modules.md' ? `<div class="tools"><a class="btn" href="${esc(raw + 'starter/yourname.starter.zip')}">Starter module (.zip)</a><a class="btn" href="${esc(raw + 'module_update.js')}">module_update.js</a><a class="btn" href="${esc(folder)}">The folder on GitHub</a></div>` : g.file === 'updates.md' ? `<div class="tools"><a class="btn gold" href="${esc(raw + 'module_update.js')}">Download module_update.js</a></div>` : '';
  return { src, html: `<div class="wrap guide"><nav class="toc" aria-label="In this guide">${toc.map(t => t[0] === 1 ? `<b>${t[2]}</b>` : `<a href="#${t[1]}">${t[2]}</a>`).join('')}</nav><article class="md">${html.replace(/(<\/h1>\n)/, '$1' + tools)}</article></div>`, parts };
}

function build(quiet) {
  const all = creators(), out = at('docs'), files = {};
  const put = (f, b) => { files[f] = Buffer.isBuffer(b) ? b : Buffer.from(b, 'utf8'); };
  const mods = all.flatMap(c => c.modules.map(m => ({ id: m.id, title: m.title, by: c.name, page: c.page }))), find = id => mods.find(m => m.id === id) || null;
  const pages = new Set();
  for (const c of all) {
    const bad = T.lacks(c, s => pages.has(s)); if (c.page !== T.slug(c.name) && !c.pageKept) bad.push('page should be ' + T.slug(c.name)); if (!T.COLOURS.includes(c.colour)) bad.push('colour'); for (const m of c.modules) if (!m.id || !m.key || !m.version) bad.push(`"${m.title}" was not read from its release. Add the page with: node hub.js add`);
    for (const w of c.worlds) { if (w.picture && !/^[a-z0-9-]+\.(webp|png|jpg)$/.test(w.picture)) bad.push('the name of a picture: ' + w.picture); else if (w.picture && !fs.existsSync(at('pictures', w.picture))) bad.push('pictures\\' + w.picture + ' is not there'); for (const u of w.uses) if (!find(u)) bad.push(`"${w.title}" uses ${u}, which is on no page`); }
    if (bad.length) fail('creators\\' + c.page + '.json: ' + bad.join('; ')); pages.add(c.page);
  }
  put('index.html', shell(home(all), { root: '', about: 'Worlds, modules and guides for Voyage+, the free browser add-on for Voyage.', picture: site.top.picture }));
  for (const c of all) put(c.page + '/index.html', shell('<div id="creator">' + T.creator(c, { root: '../', module: find, pic: w => picture(w, '../') }) + '</div>' + (c.modules.length ? INSTALL.replace('ROOT', '../') : ''), { root: '../', path: c.page + '/', title: c.name, about: c.about, picture: (c.worlds.find(w => w.picture) || {}).picture, script: c.modules.length }));
  put('get/index.html', shell(get(), { root: '../', path: 'get/', title: 'Get Voyage+', about: 'How to install Voyage+, the free browser add-on for Voyage. About two minutes, once.', now: 'get', script: true }));
  put('new/index.html', shell(form(), { root: '../', path: 'new/', title: 'Make your page', about: 'Creators: put your Voyage+ worlds and modules on the hub.', script: true }));
  for (const g of site.guides) { const n = g.file.replace('.md', ''), x = guide(g); put(`guides/${n}/index.html`, shell(x.html, { root: '../../', path: `guides/${n}/`, title: g.title, about: g.line, script: !!g.copy })); if (g.copy) put(`guides/${n}/guide.md`, x.src); }
  put('404.html', shell('<div class="wrap guide"><article class="md"><h1>There is no page here</h1><p>It may have moved, or the address has a typing mistake.</p><p><a class="btn gold" href="/">See the worlds</a></p></article></div>', { root: '/', about: 'There is no page here.' }));
  put('hub.json', JSON.stringify({ hub: 1, pages: all.map(c => c.page), modules: mods.map(({ id, title, by }) => ({ id, title, by })) }) + '\n'); put('.nojekyll', '');
  for (const f of ['style.css', 'app.js', 'templates.js', 'icon.png']) put(f, fs.readFileSync(at('src', f)));
  for (const f of fs.readdirSync(at('src', 'fonts'))) put('fonts/' + f, fs.readFileSync(at('src', 'fonts', f)));
  for (const p of new Set([site.top.picture, ...all.flatMap(c => c.worlds.map(w => w.picture)).filter(Boolean)])) put('pictures/' + p, fs.readFileSync(at('pictures', p)));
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
async function add(args) {
  const replace = args.includes('--replace'), [file, ...pics] = args.filter(a => a !== '--replace'); if (!file) fail('Which file? node hub.js add <text file> [picture ...]');
  const t = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''), a = t.indexOf('{'), z = t.lastIndexOf('}'); let d;
  try { d = JSON.parse(t.slice(a, z + 1)); } catch (e) { fail('The text is not whole: ' + e.message + '. Ask the creator to copy it again.'); }
  if (d.voyagePlusHub !== 1 || !Array.isArray(d.worlds) || !Array.isArray(d.modules)) fail("This is not a text from the hub's form.");
  const s = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n), all = creators(), there = all.find(c => c.page === T.slug(s(d.name, 40)));
  const c = { voyagePlusHub: 1, page: T.slug(s(d.name, 40)), name: s(d.name, 40), about: s(d.about, 200), where: s(d.where, 80), colour: T.COLOURS.includes(d.colour) ? d.colour : 'navy',
    worlds: d.worlds.slice(0, 12).map(w => ({ title: s(w.title, 60), link: s(w.link, 200), text: s(w.text, 300), uses: Array.isArray(w.uses) ? w.uses.slice(0, 20).map(u => s(u, 80)) : [] })), modules: d.modules.slice(0, 12).map(m => ({ title: s(m.title, 40), from: s(m.from, 160), text: s(m.text, 200) })) };
  const n = T.lacks(c, p => !!there && !replace && p === there.page); if (n.length) fail(there && !replace ? `There is a page for ${c.name} already. To change it, add --replace.` : 'Not added. Still needed: ' + n.join('; '));
  for (const m of c.modules) { console.log(`Reading ${m.title} from ${m.from} ...`); const r = await release(m.from).catch(e => fail(`"${m.title}": ${e.message}`)); Object.assign(m, { from: r.from, id: r.id, version: r.version, author: r.author, key: r.key, can: r.uses }); console.log(`  ${r.name} ${r.version} by ${r.author}, id ${r.id}, signed. It uses: ${r.uses.join(', ') || 'nothing'}.`); }
  const listed = [...all.filter(x => x.page !== c.page).flatMap(x => x.modules), ...c.modules];
  for (const w of c.worlds) w.uses = w.uses.map(u => { const m = c.modules.find(x => x.title === u) || listed.find(x => x.id === u); return m ? m.id : fail(`"${w.title}" uses ${u}, which is on no page of the hub.`); });
  if (pics.length > c.worlds.length) fail(`There are ${pics.length} pictures for ${c.worlds.length} world(s).`);
  const copies = c.worlds.map((w, i) => { const old = there && there.worlds.find(x => x.title === w.title); if (!pics[i]) { if (old && old.picture) w.picture = old.picture; return null; } const b = fs.readFileSync(pics[i]), kind = b.slice(0, 3).equals(Buffer.from([255, 216, 255])) ? 'jpg' : b.slice(0, 4).equals(Buffer.from([137, 80, 78, 71])) ? 'png' : b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP' ? 'webp' : fail(pics[i] + ' is not a JPG, PNG or WebP picture.'); if (b.length > 1500000) console.log(`  Note: ${path.basename(pics[i])} is ${(b.length / 1048576).toFixed(1)} MB. Under 0.5 MB loads better.`); w.picture = `${c.page}-${T.slug(w.title) || i}.${kind}`; return [w.picture, b]; }).filter(Boolean);
  for (const [f, b] of copies) fs.writeFileSync(at('pictures', f), b); fs.writeFileSync(at('creators', c.page + '.json'), JSON.stringify(c, null, 1) + '\n');
  const none = c.worlds.filter(w => !w.picture).length; console.log(`${there ? 'Changed' : 'Added'} ${c.name}: ${site.address}${c.page}/${none ? `. ${none} world(s) without a picture` : ''}`); build();
}
async function check() { let bad = 0; for (const c of creators()) for (const m of c.modules) { try { const r = await release(m.from); const same = r.key === m.key && r.id === m.id; if (!same) bad++; console.log(`${same ? 'ok ' : 'LOOK'}  ${m.title} by ${c.name}: ${r.version}${same ? '' : ', but its key or id is not the one we listed. Ask the creator before you change it.'}`); } catch (e) { bad++; console.log(`LOOK  ${m.title} by ${c.name}: ${e.message}`); } } if (!creators().some(c => c.modules.length)) console.log('No modules are listed yet.'); process.exitCode = bad ? 1 : 0; }
function look() {
  build(); const TYPE = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', json: 'application/json', md: 'text/plain; charset=utf-8', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2' }, port = +process.env.PORT || 8750;
  http.createServer((q, r) => { let p; try { p = decodeURIComponent(q.url.split('?')[0]); } catch (e) { p = '/'; } if (p.endsWith('/')) p += 'index.html'; const f = path.normalize(path.join(at('docs'), p)); let ok = f.startsWith(at('docs') + path.sep) && fs.existsSync(f); if (ok && fs.statSync(f).isDirectory()) { r.writeHead(301, { location: q.url + '/' }); return r.end(); } const g = ok ? f : at('docs', '404.html'); r.writeHead(ok ? 200 : 404, { 'content-type': TYPE[g.split('.').pop()] || 'text/plain', 'cache-control': 'no-store' }); r.end(fs.readFileSync(g)); }).listen(port, '127.0.0.1', () => { const url = 'http://localhost:' + port; console.log(`Look at it: ${url}   (close this window to stop)`); if (process.argv.includes('--open') && process.platform === 'win32') require('child_process').spawn('cmd', ['/c', 'start', '', url], { stdio: 'ignore' }); });
}
const [cmd, ...rest] = process.argv.slice(2), run = { build: () => { build(); }, look, add: () => add(rest), check }[cmd];
Promise.resolve().then(() => run ? run() : fail('Commands: build, look, add, check. The head of this file says how each is used.')).catch(e => { console.error(e.message); process.exit(1); });
