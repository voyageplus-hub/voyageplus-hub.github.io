// The top of the front page is one of the worlds, by chance.
{
  'use strict';
  const tops = [...document.querySelectorAll('.hero')], n = Math.floor(Math.random() * tops.length);
  tops.forEach((t, i) => { t.hidden = i !== n; });
}
