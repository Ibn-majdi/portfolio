/* WORK FOLDERS — one folder per category; opening a folder shows its work below.
   One folder is open at a time. Papers drift towards the pointer while open,
   and a paper click opens that project in the existing viewer. */
(function () {
  var folders = Array.prototype.slice.call(document.querySelectorAll('.fd'));
  if (!folders.length) return;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function panel(f) { return document.getElementById(f.getAttribute('aria-controls')); }

  function setOpen(f, open, scroll) {
    f.setAttribute('aria-expanded', open ? 'true' : 'false');
    var p = panel(f);
    if (!p) return;
    p.hidden = !open;
    var v = p.querySelector('video');
    if (open) {
      p.classList.remove('fd-in'); void p.offsetWidth; p.classList.add('fd-in');
      if (v && p.classList.contains('fd-reel')) {
        if (!v.getAttribute('src')) v.src = v.getAttribute('data-src');
        var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
      }
      if (scroll) setTimeout(function () { p.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }); }, reduced ? 0 : 380);
    } else if (v) v.pause();
  }
  function choose(f, scroll) {
    var wasOpen = f.getAttribute('aria-expanded') === 'true';
    folders.forEach(function (o) { if (o !== f) setOpen(o, false); });
    setOpen(f, !wasOpen, scroll && !wasOpen);
  }

  folders.forEach(function (f) {
    f.addEventListener('click', function (e) {
      var paper = e.target.closest('.fd-paper');
      if (paper && f.getAttribute('aria-expanded') === 'true' && paper.dataset.fdProject) {
        var sleeve = document.querySelector('.pt-sleeve[data-project="' + paper.dataset.fdProject + '"]');
        if (sleeve) { sleeve.click(); return; }
      }
      if (paper && f.getAttribute('aria-expanded') === 'true' && f.dataset.reel) {
        var p = panel(f); if (p) p.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        return;
      }
      choose(f, true);
    });
    if (reduced) return;
    Array.prototype.forEach.call(f.querySelectorAll('.fd-paper'), function (paper) {
      paper.addEventListener('pointermove', function (e) {
        if (f.getAttribute('aria-expanded') !== 'true') return;
        var r = paper.getBoundingClientRect();
        var fs = parseFloat(getComputedStyle(f).getPropertyValue('--fs')) || 1;
        paper.classList.add('drift');
        paper.style.setProperty('--dx', ((e.clientX - (r.left + r.width / 2)) * 0.2 / fs).toFixed(1) + 'px');
        paper.style.setProperty('--dy', ((e.clientY - (r.top + r.height / 2)) * 0.2 / fs).toFixed(1) + 'px');
        paper.style.setProperty('--hs', '1.1');
      });
      paper.addEventListener('pointerleave', function () {
        paper.classList.remove('drift');
        paper.style.setProperty('--dx', '0px');
        paper.style.setProperty('--dy', '0px');
        paper.style.setProperty('--hs', '1');
      });
    });
  });

  /* start: the folder holding a deep-linked project, otherwise the first one */
  var want = new URLSearchParams(location.search).get('project');
  var start = folders[0];
  if (want) folders.forEach(function (f) {
    var p = panel(f);
    if (p && p.querySelector('[data-project="' + want + '"]')) start = f;
  });
  folders.forEach(function (f) { setOpen(f, f === start, false); });
})();
