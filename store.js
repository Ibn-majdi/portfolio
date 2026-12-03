/* STORE — carousel: arrows, mouse drag, active card (the one in front), progress and counter.
   Works in LTR and RTL. Product detail dialogs are opened by the page's own script. */
(function () {
  var track = document.querySelector('.st-track');
  if (!track) return;
  var cards = Array.prototype.slice.call(track.querySelectorAll('.st-card'));
  var prev = document.querySelector('.st-arrow.prev'), next = document.querySelector('.st-arrow.next');
  var bar = document.querySelector('.st-bar i'), count = document.querySelector('.st-count b');
  var rtl = getComputedStyle(track).direction === 'rtl';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var n = cards.length, active = -1;
  var pad = function (i) { return (i < 10 ? '0' : '') + i; };

  function pos() { return Math.abs(track.scrollLeft); }
  function max() { return track.scrollWidth - track.clientWidth; }
  function step() { return cards.length > 1 ? Math.abs(cards[1].offsetLeft - cards[0].offsetLeft) : track.clientWidth; }

  function update() {
    var i = max() <= 2 ? 0 : Math.round((pos() / max()) * (n - 1));
    i = Math.max(0, Math.min(n - 1, i));
    if (i !== active) {
      active = i;
      cards.forEach(function (c, k) { c.classList.toggle('is-active', k === i); });
      if (count) count.textContent = pad(i + 1);
    }
    if (bar) bar.style.width = (max() <= 2 ? 100 : (100 / n) + (100 - 100 / n) * (pos() / max())).toFixed(1) + '%';
    if (prev) prev.disabled = pos() <= 2;
    if (next) next.disabled = pos() >= max() - 2;
  }
  function go(dir) {
    track.scrollBy({ left: (rtl ? -1 : 1) * dir * step(), behavior: reduced ? 'auto' : 'smooth' });
  }
  if (prev) prev.addEventListener('click', function () { go(-1); });
  if (next) next.addEventListener('click', function () { go(1); });
  track.addEventListener('scroll', function () { window.requestAnimationFrame(update); }, { passive: true });
  window.addEventListener('resize', update);

  /* mouse drag (touch scrolls natively) */
  var startX = 0, startLeft = 0, down = false, moved = false;
  track.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('button,a')) return;
    down = true; moved = false; startX = e.clientX; startLeft = track.scrollLeft;
  });
  window.addEventListener('pointermove', function (e) {
    if (!down) return;
    var dx = e.clientX - startX;
    if (!moved && Math.abs(dx) > 5) { moved = true; track.classList.add('dragging'); }
    if (moved) track.scrollLeft = startLeft - dx;
  });
  window.addEventListener('pointerup', function () {
    if (!down) return;
    down = false;
    if (moved) {
      track.classList.remove('dragging');
      /* settle on the nearest card */
      var i = Math.round(pos() / step());
      track.scrollTo({ left: (rtl ? -1 : 1) * i * step(), behavior: reduced ? 'auto' : 'smooth' });
    }
  });

  /* keyboard on the track */
  track.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(rtl ? -1 : 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(rtl ? 1 : -1); }
  });

  update();
})();
