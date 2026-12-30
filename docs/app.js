// What the hub does in the browser: copy buttons, the install steps, the browser picker. The creators' form is in form.js.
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
    const B = { Chrome: ['chrome://extensions', 'top right'], Brave: ['brave://extensions', 'top right'], Edge: ['edge://extensions', 'on the left'], 'Opera or Vivaldi': ['chrome://extensions', 'near the top'], 'Android phone': [] }, phone = 'Android phone';
    let now = /Android/.test(navigator.userAgent) ? phone : /Edg\//.test(navigator.userAgent) ? 'Edge' : navigator.brave ? 'Brave' : /OPR\/|Vivaldi/.test(navigator.userAgent) ? 'Opera or Vivaldi' : 'Chrome';
    const draw = () => {
      $('seg').innerHTML = Object.keys(B).map(n => `<button type="button" aria-pressed="${n === now}">${n}</button>`).join('');
      $('onphone').hidden = now !== phone; $('onpc').hidden = $('pcpic').hidden = now === phone; if (now === phone) return;
      $('ext').textContent = B[now][0]; $('devwhere').textContent = "It's " + B[now][1] + ' on that page.'; $('exth').className = now === 'Edge' ? 'h left' : 'h';
    };
    $('seg').addEventListener('click', e => { if (e.target.closest('button')) { now = e.target.textContent; draw(); $('seg').querySelector('[aria-pressed=true]').focus(); } });
    draw();
    if (/Firefox|FxiOS|iPhone|iPad/.test(navigator.userAgent) || (/Safari/.test(navigator.userAgent) && !/Chrom/.test(navigator.userAgent))) $('cannot').hidden = false;
  }

}
