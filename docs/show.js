// The front page's worlds, one at a time in a row that scrolls sideways (swipe, arrows, or the small pictures under it),
// and the pictures on a creator's page, opened large. Without this file the row still scrolls and a picture opens by itself.
{
  'use strict';
  const all = (s, e) => [...(e || document).querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const row = document.getElementById('slides');
  if (row) {
    const slides = all('.slide', row), picks = all('[data-to]'), at = i => slides[i].offsetLeft - slides[0].offsetLeft;
    let now = 0;
    const mark = i => { now = i; picks.forEach((p, n) => { if (n === i) p.setAttribute('aria-current', 'true'); else p.removeAttribute('aria-current'); }); const p = picks[i], box = p && p.closest('.picks'); if (box && box.scrollWidth > box.clientWidth) box.scrollLeft = p.offsetLeft - box.offsetLeft - 40; };
    const go = (i, quick) => { i = (i + slides.length) % slides.length; row.scrollTo({ left: at(i), behavior: quick || calm ? 'instant' : 'smooth' }); mark(i); };
    let wait = 0; row.addEventListener('scroll', () => { clearTimeout(wait); wait = setTimeout(() => { let best = 0; slides.forEach((s, i) => { if (Math.abs(at(i) - row.scrollLeft) < Math.abs(at(best) - row.scrollLeft)) best = i; }); if (best !== now) mark(best); }, 90); }, { passive: true });
    document.addEventListener('click', e => { const b = e.target.closest('[data-to],[data-step]'); if (!b) return; if (b.dataset.to) go(+b.dataset.to); else go(now + +b.dataset.step); });
    addEventListener('resize', () => go(now, true));
    // another world on top each time
    go(Math.floor(Math.random() * slides.length), true); row.classList.add('on');
  }

  const box = document.getElementById('big');
  if (box) {
    const img = box.querySelector('img'), text = box.querySelector('p'), steps = all('[data-turn]', box); let set = [], n = 0;
    const show = i => { n = (i + set.length) % set.length; const a = set[n]; img.src = a.href; text.textContent = a.dataset.name || ''; for (const b of steps) b.hidden = set.length < 2; };
    document.addEventListener('click', e => {
      const a = e.target.closest('a.shot'); if (a && !e.button && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); set = all('a.shot', a.closest('.more')); show(set.indexOf(a)); box.showModal(); return; }
      const b = e.target.closest('#big [data-turn]'); if (b) show(n + +b.dataset.turn); else if (e.target.closest('#big')) box.close();
    });
    box.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(n + 1); if (e.key === 'ArrowLeft') show(n - 1); });
  }
}
