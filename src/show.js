// The front page's worlds, one at a time in a row that moves sideways (swipe, arrows, or the small pictures under it), and
// inside each of them its pictures (swipe, the arrows at its sides, or the dots at its foot). A world's own page has the
// same pictures with small ones under them. A click on a picture opens it large, everywhere.
// The way back on a world's page leads to the page before it. Without this file the rows still scroll by hand.
{
  'use strict';
  const all = (s, e) => [...(e || document).querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const turn = (row, left, quick) => row.scrollTo({ left, behavior: quick || calm ? 'instant' : 'smooth' });
  // past the last part comes the first, sliding on the same way: a copy of it stands at the end of the row for the ride, and
  // once it is in view the row jumps to the real one, which looks the same. The other way round before the first
  const going = new Map();   // row -> what ends its ride at once
  const round = (row, parts, step) => {
    const last = parts.length - 1, to = parts[step > 0 ? 0 : last], from = parts[step > 0 ? last : 0], twin = to.cloneNode(true), left = p => p.offsetLeft - row.firstElementChild.offsetLeft;
    twin.inert = true; twin.setAttribute('aria-hidden', 'true'); for (const e of [twin, ...all('[id]', twin)]) e.removeAttribute('id'); for (const e of all('img[data-src]', twin)) if (!e.closest('.frame') || e.closest('.frame') === twin) e.src = e.dataset.src;
    if (step > 0) row.append(twin); else row.prepend(twin);
    turn(row, left(from), true); const a = to.querySelector('.reel'), b = twin.querySelector('.reel'); if (a && b) b.scrollLeft = a.scrollLeft;
    // the jump to the start of the ride ends a scroll too: only the copy in view ends the ride
    const goal = left(twin), there = () => { if (Math.abs(row.scrollLeft - goal) < 2) end(); };
    const end = () => { if (!going.has(row)) return; going.delete(row); clearTimeout(late); row.removeEventListener('scroll', there); twin.remove(); turn(row, to.offsetLeft - parts[0].offsetLeft, true); };
    going.set(row, end); row.addEventListener('scroll', there, { passive: true }); const late = setTimeout(end, 1500); requestAnimationFrame(() => { if (going.get(row) === end) turn(row, goal); });
  };
  // calls back with the number of the part in view once the row has come to rest
  const rest = (row, parts, f) => { let wait = 0; row.addEventListener('scroll', () => { clearTimeout(wait); wait = setTimeout(() => { if (going.has(row)) return; let best = 0; const far = i => Math.abs(parts[i].offsetLeft - parts[0].offsetLeft - row.scrollLeft); parts.forEach((p, i) => { if (far(i) < far(best)) best = i; }); f(best); }, 90); }, { passive: true }); };
  // in a row of small pictures, the marked one stays in sight
  const see = p => { const box = p && p.closest('.picks'); if (box && box.scrollWidth > box.clientWidth) box.scrollLeft = p.offsetLeft - box.offsetLeft - 40; };
  const only = (l, i) => l.forEach((b, n) => { if (n === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });

  // ---- the pictures of a world
  const views = new Map();
  for (const v of all('.view')) {
    const reel = v.querySelector('.reel'), frames = all('.frame', reel), strip = v.closest('.slides') ? null : (v.closest('.show') || document).querySelector('.strip'), dots = all('[data-pic]', strip || v), text = v.querySelector('.bar p');
    if (frames.length < 2) { views.set(reel, { go() {} }); continue; }
    let now = 0; const load = i => { const p = frames[i] && frames[i].querySelector('img[data-src]'); if (p) { p.src = p.dataset.src; p.removeAttribute('data-src'); } };
    const mark = (i, first) => { now = i; if (!first || strip) { load(i); load(i + 1); } only(dots, i); frames.forEach((f, n) => { f.tabIndex = n === i ? 0 : -1; }); if (strip) see(dots[i]); else dots.forEach((d, n) => { d.tabIndex = n === i ? 0 : -1; }); if (text) text.textContent = dots[i].dataset.name; };
    const go = (i, quick) => { if (going.has(reel)) going.get(reel)(); i = Math.max(0, Math.min(frames.length - 1, i)); mark(i); turn(reel, frames[i].offsetLeft - frames[0].offsetLeft, quick); };
    // the pictures after the first come when somebody turns to them
    for (const e of ['pointerenter', 'touchstart', 'focusin']) v.addEventListener(e, () => load(now + 1), { once: true, passive: true });
    rest(reel, frames, i => { if (i !== now) mark(i); });
    for (const d of dots) d.addEventListener('click', () => go(+d.dataset.pic));
    // the arrows at the sides go round: after the last picture comes the first
    for (const b of all('.flip', v)) b.addEventListener('click', () => { if (going.has(reel)) going.get(reel)(); const step = +b.dataset.flip, to = now + step, i = (to + frames.length) % frames.length; if (i === to || calm) { go(i, i !== to); return; } mark(i); round(reel, frames, step); });
    if (!strip) v.querySelector('.dots').addEventListener('keydown', e => { const to = { ArrowRight: now + 1, ArrowLeft: now - 1, Home: 0, End: frames.length - 1 }[e.key]; if (to === undefined) return; e.preventDefault(); go(to); dots[now].focus(); });
    addEventListener('resize', () => go(now, true)); mark(0, true); v.classList.add('on'); views.set(reel, { go });
  }

  // ---- the front page's worlds
  const row = document.getElementById('slides');
  if (row) {
    const slides = all('.slide', row), picks = all('[data-to]'); let now = 0;
    const mark = i => { now = i; only(picks, i); see(picks[i]); history.replaceState({ world: i }, ''); };
    const go = (i, quick) => { if (going.has(row)) going.get(row)(); i = (i + slides.length) % slides.length; turn(row, slides[i].offsetLeft - slides[0].offsetLeft, quick); mark(i); };
    rest(row, slides, i => { if (i !== now) mark(i); });
    document.addEventListener('click', e => { const b = e.target.closest('[data-to],[data-step]'); if (!b) return; if (b.dataset.to) { go(+b.dataset.to); return; } if (going.has(row)) going.get(row)(); const step = +b.dataset.step, to = now + step, i = (to + slides.length) % slides.length; if (i === to || calm) go(i); else { mark(i); round(row, slides, step); } });
    addEventListener('resize', () => go(now, true));
    // another world on top each time, but whoever comes back finds the one they left
    const came = performance.getEntriesByType('navigation')[0], left = history.state && history.state.world;
    go(came && came.type === 'back_forward' && left < slides.length ? left : Math.floor(Math.random() * slides.length), true); row.classList.add('on');
  }

  // ---- the way back: to the page the visitor came from, else to the front page
  const back = document.querySelector('.back a');
  if (back) {
    const home = new URL(back.href).pathname; let from = null; try { from = new URL(document.referrer); } catch (e) { /* came from outside, or by hand */ }
    if (from && from.origin === location.origin && from.pathname !== location.pathname) {
      back.textContent = from.pathname === home ? 'All worlds' : from.pathname === new URL('../', location.href).pathname ? back.dataset.by : 'Back'; back.href = from.href;
      // a step back in the browser, so the page is as they left it
      back.addEventListener('click', e => { if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || history.length < 2) return; e.preventDefault(); history.back(); });
    }
  }

  // ---- a picture, large
  const box = document.getElementById('big');
  if (box) {
    const img = box.querySelector('img'), text = box.querySelector('p'), steps = all('[data-turn]', box); let set = [], n = 0, last = null;   // set: [address, caption, its frame or nothing]
    const show = i => { n = (i + set.length) % set.length; img.src = set[n][0]; img.alt = text.textContent = set[n][1]; for (const b of steps) b.hidden = set.length < 2; img.parentNode.scrollLeft = 0; };
    document.addEventListener('click', e => {
      const a = e.target.closest('a.shot'); if (a && !e.button && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); if (!a.getAttribute('href')) return; last = a; const reel = a.closest('.reel'), l = reel ? all('a.shot', reel) : []; set = reel ? l.map(f => [f.href, f.dataset.name, f]) : JSON.parse(a.dataset.all); show(reel ? l.indexOf(a) : 0); box.showModal(); return; }
      const b = e.target.closest('#big [data-turn]'); if (b) show(n + +b.dataset.turn); else if (e.target.closest('#big')) box.close();
    });
    box.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(n + 1); if (e.key === 'ArrowLeft') show(n - 1); });
    // closed: the page shows the picture that was last large
    box.addEventListener('close', () => { if (!last) return; const f = set[n][2] || last, v = views.get(f.closest('.reel')); if (v) v.go(n, true); f.focus({ preventScroll: true }); });
  }
}
