// Talks to Voyage+ in the visitor's browser (version 1.3.1 or newer, Chrome and its relatives). The hub can ask it two
// things: which of these modules are installed and whether a newer version of them is out, and to open its own window to
// install or update some. The player says yes in that window: nothing is installed or updated from this page. Voyage+ looks
// for a newer version at the module's creator, not here, so this page is right even when the hub's own list is old.
// Without an answer the page works as before: Install shows the steps by hand.
{
  'use strict';
  const IDS = ['jbembhjegbccbammbmodafcfhokkalnb', 'hogfhmklhbomecgpbeheipebpadnclke'];   // the release, and the maker's own build
  const all = s => [...document.querySelectorAll(s)], $ = i => document.getElementById(i), mods = e => JSON.parse(e.dataset.mods);
  // what Voyage+ said last: { id, version, have: { module: its version }, news: { module: the newer version, or '' for none }, on: the browser lets modules run }
  let vp = null, fresh = false;   // fresh: Voyage+ has just looked at the creators' addresses
  // without that extension the browser says so at once; Voyage+ itself may need seconds to wake up on a busy computer
  const say = (rt, id, m) => new Promise(ok => { setTimeout(ok, 10000, null); try { rt.sendMessage(id, m, r => { void rt.lastError; ok(r && r.ok ? r : null); }); } catch (e) { ok(null); } });
  const runtime = w => { try { return w.chrome && w.chrome.runtime && w.chrome.runtime.sendMessage ? w.chrome.runtime : null; } catch (e) { return null; } };
  async function hello(rt, look) {
    if (!rt) return null;
    const ids = [...new Set(all('[data-mods]').flatMap(mods).map(m => m.id))];
    for (const id of vp ? [vp.id, ...IDS.filter(x => x !== vp.id)] : IDS) { const r = await say(rt, id, { vp: 'hub-hello', ids, look }); if (r) return { id, version: r.version, have: r.have || {}, news: r.news || null, on: r.on === true }; }
    return null;
  }
  const names = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];
  // the button of one world or module, and the line under it
  function act(a) {
    const l = mods(a), b = a.querySelector('.install'), go = a.querySelector('.go'), line = a.querySelector('.state'), news = (vp && vp.news) || {};
    if (line.dataset.first === undefined) line.dataset.first = line.textContent;
    const here = !!vp && l.every(m => vp.have[m.id]), old = here ? l.filter(m => news[m.id]) : [];
    const does = !here ? 'Install' : !vp.on ? 'Turn it on' : old.length ? 'Update' : '', at = l.length === 1 && here ? vp.have[l[0].id] : '';
    b.hidden = !does; if (does) b.firstChild.textContent = does;
    if (go) { go.hidden = !here || !vp.on; go.classList.toggle('gold', !does); }
    a.dataset.is = does || 'ready';
    line.textContent = !here ? line.dataset.first
      : !vp.on ? 'Installed. Your browser keeps it switched off.'
      : old.length ? (at ? `You have ${at}. Version ${news[old[0].id]} is out.` : `There is a new version of ${names(old.map(m => m.title))}.`)
      : l.every(m => news[m.id] === '') ? `Installed${at ? ' (' + at + ')' : ''} and up to date.`
      : vp.news && !fresh ? 'Installed. Looking for an update...' : `Installed${at ? ' (' + at + ')' : ''}.`;
  }
  function draw() {
    all('.act[data-mods]').forEach(act);
    // the front page: everything the hub knows that has a newer version, in one line
    if ($('news')) { const l = vp && vp.on && vp.news ? mods($('news')).filter(m => vp.have[m.id] && vp.news[m.id]) : []; $('news').hidden = !l.length; $('news').old = l.slice(0, 8); $('news').firstChild.textContent = l.length ? `There is a new version of ${names(l.map(m => m.title))}.` : ''; }
    if ($('has')) { $('has').hidden = !vp; if (vp) $('hasv').textContent = vp.version; }
  }
  let looking = null;
  const look = () => looking = looking || (async () => {
    try {
      const rt = runtime(self), r = await hello(rt); vp = r; draw();
      // then the real look, for what is installed. Voyage+ asks a creator's address once in ten minutes at most
      if (r && r.news && Object.keys(r.have).length) { const x = await hello(rt, true); if (x) vp = x; fresh = true; draw(); }
    } finally { looking = null; }
  })();
  // Voyage+'s window is open: for three minutes the page asks every two seconds what is here now, so its button changes by itself
  let until = 0;
  async function watch() {
    if (until > Date.now()) { until = Date.now() + 180000; return; }
    for (until = Date.now() + 180000; until > Date.now();) { await new Promise(r => setTimeout(r, 2000)); if (document.hidden || looking) continue; const r = await hello(runtime(self)); if (r) { vp = r; draw(); } }
  }
  const get = async (l, play) => { if (!vp) await look(); const r = vp ? await say(runtime(self), vp.id, { vp: 'hub-get', mods: l, play }) : null; if (r) watch(); return r; };

  document.addEventListener('click', async e => {
    const b = e.target.closest('.act .install, #news button'); if (!b || b.closest('[inert]')) return;
    if (b.closest('#news')) return void get($('news').old, null);
    const a = b.closest('.act'), l = mods(a), w = a.dataset;
    // a first install for a world: Voyage+'s window can open the world at the end
    if (await get(l, w.world && w.is !== 'Update' ? { link: w.link, title: w.world } : null)) return;
    $('i-title').textContent = 'Install ' + names(l.map(m => m.title));
    $('i-links').replaceChildren(...l.map((m, i) => { const d = document.createElement('div'), t = document.createElement('span'), c = document.createElement('button'); d.className = 'linkbox'; t.className = 'mono'; t.id = 'i-link' + i; t.textContent = m.from.replace(/^github:/, 'github.com/'); c.type = 'button'; c.dataset.copy = t.id; c.textContent = 'Copy'; d.append(t, c); return d; }));
    $('i-which').textContent = l.length > 1 ? 'the first link, then the next after step 4' : 'this link';
    $('i-play').hidden = !w.link; if (w.link) $('i-play').href = w.link;
    $('install').showModal();
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) back(); });
  addEventListener('focus', () => back());

  // The page to get Voyage+: a page that was open before Voyage+ came can't hear it, a new one can. So a small frame looks
  let frame = null;
  async function back() {
    if (runtime(self) || !$('has')) return look();
    if (frame) return;
    frame = document.createElement('iframe'); frame.hidden = true; frame.src = '../here.html';
    frame.onload = async () => { vp = await hello(runtime(frame.contentWindow)); frame.remove(); frame = null; draw(); };
    document.body.append(frame);
  }
  look();
}
