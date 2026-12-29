// Dark or light: what the visitor chose here, or else what their device is set to. Runs before the page is drawn.
{
  'use strict';
  const KEY = 'vplus-hub-theme', root = document.documentElement, device = matchMedia('(prefers-color-scheme: dark)');
  let own = ''; try { own = localStorage.getItem(KEY) || ''; } catch (e) {}
  const now = () => own === 'dark' || own === 'light' ? own : device.matches ? 'dark' : 'light';
  const show = () => { root.dataset.theme = now(); const b = document.getElementById('theme'); if (b) b.setAttribute('aria-label', now() === 'dark' ? 'Switch to the light theme' : 'Switch to the dark theme'); };
  show(); device.addEventListener('change', show);
  document.addEventListener('DOMContentLoaded', () => { show(); document.getElementById('theme').addEventListener('click', () => { own = now() === 'dark' ? 'light' : 'dark'; try { localStorage.setItem(KEY, own); } catch (e) {} show(); }); });
}
