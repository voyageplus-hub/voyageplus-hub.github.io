// Talks to Voyage+ in the visitor's browser (version 1.3.1 or newer, Chrome and its relatives). The hub can ask it two
// things: which modules are installed, and to open its install window for some. The window is Voyage+'s own, and it asks
// the player there: nothing is installed from this page. Without an answer the page works as before: Install shows the
// steps by hand, and Play opens the world.
{
  'use strict';
  const IDS = ['jbembhjegbccbammbmodafcfhokkalnb', 'hogfhmklhbomecgpbeheipebpadnclke'];   // the release, and the maker's own build
  const all = s => [...document.querySelectorAll(s)], $ = i => document.getElementById(i), mods = e => JSON.parse(e.dataset.mods);
  let vp = null;   // what Voyage+ said last: { id, version, have: { module id: its version }, on: the browser lets modules run }
  // without that extension the browser says so at once; Voyage+ itself may need seconds to wake up on a busy computer
  const say = (rt, id, m) => new Promise(ok => { setTimeout(ok, 10000, null); try { rt.sendMessage(id, m, r => { void rt.lastError; ok(r && r.ok ? r : null); }); } catch (e) { ok(null); } });
  const runtime = w => { try { return w.chrome && w.chrome.runtime && w.chrome.runtime.sendMessage ? w.chrome.runtime : null; } catch (e) { return null; } };
  async function hello(rt) {
    if (!rt) return null;
    const ids = [...new Set(all('[data-mods]').flatMap(mods).map(m => m.id))];
    for (const id of vp ? [vp.id, ...IDS.filter(x => x !== vp.id)] : IDS) { const r = await say(rt, id, { vp: 'hub-hello', ids }); if (r) return { id, version: r.version, have: r.have || {}, on: r.on === true }; }
    return null;
  }
  const ready = l => !!vp && l.every(m => vp.have[m.id]) && vp.on;
  function draw() {
    for (const b of all('button.install')) { const here = !!vp && !!vp.have[mods(b)[0].id]; b.disabled = here && vp.on; b.textContent = !here ? 'Install' : vp.on ? 'Installed' : 'Turn it on'; }
    if ($('has')) { $('has').hidden = !vp; if (vp) $('hasv').textContent = vp.version; }
  }
  let looking = null;
  const look = () => looking = looking || (async () => { try { vp = await hello(runtime(self)); draw(); } finally { looking = null; } })();
  const get = async (e, play) => { if (!vp) await look(); return vp ? say(runtime(self), vp.id, { vp: 'hub-get', mods: mods(e), play }) : null; };

  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-mods]'); if (!b || b.closest('[inert]')) return;
    if (b.classList.contains('install')) {
      if (await get(b, null)) return;
      const m = mods(b)[0]; $('i-title').textContent = 'Install ' + m.title; $('i-link').textContent = m.from.replace(/^github:/, 'github.com/'); $('install').showModal();
      return;
    }
    // Play: straight to the world when nothing is missing, or when Voyage+ doesn't answer
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || !runtime(self) || ready(mods(b))) return;
    e.preventDefault();
    if (!vp) await look();
    if (vp && !ready(mods(b)) && await get(b, { link: b.href, title: b.dataset.world })) return;
    const w = open(b.href, '_blank'); if (w) w.opener = null; else location.href = b.href;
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
