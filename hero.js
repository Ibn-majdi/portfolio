/* Cinematic hero: showreel on desktop, poster on mobile / reduced motion / data saver.
   The film name in the bar follows the video's current time. */
(function () {
  var hero = document.querySelector('.cine-hero');
  if (!hero) return;
  var video = hero.querySelector('.cine-video');
  var now = hero.querySelector('[data-now]');
  var ar = document.documentElement.lang === 'ar';
  var marks = [
    [0, ar ? 'ابن مجدي — AI Visualist' : 'Ibn Majdi — AI Visualist'],
    [2.6, ar ? 'Rox Adams 26 — تصوّر لسيارة' : 'Rox Adams 26 — Automotive Concept'],
    [5.5, ar ? 'Cartier — إعلان تجريبي' : 'Cartier — Spec Ad'],
    [8.4, ar ? 'سبيرو سباتس — إعلان تجريبي' : 'Spiro Spathis — Spec Ad'],
    [11.3, ar ? 'Nadek — إعلان تجريبي' : 'Nadek — Spec Ad'],
    [14.2, ar ? 'بودكاست — فيلم بالذكاء الاصطناعي' : 'Podcast — AI Video'],
    [17.1, ar ? 'THE VILLAGE — إعلان تجريبي' : 'THE VILLAGE — Spec Ad']
  ];
  var current = -1;
  function label(t) {
    var i = 0;
    for (var k = 0; k < marks.length; k++) if (t >= marks[k][0]) i = k;
    if (i !== current) { current = i; now.textContent = marks[i][1]; }
  }

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = window.matchMedia('(max-width: 850px)').matches;
  var saver = navigator.connection && navigator.connection.saveData;
  if (video && !reduced && !small && !saver) {
    video.src = video.getAttribute('data-src');
    video.muted = true;
    video.addEventListener('playing', function () { video.classList.add('is-playing'); });
    video.addEventListener('error', function () { video.classList.remove('is-playing'); });
    function tick() { label(video.currentTime); requestAnimationFrame(tick); }
    var p = video.play();
    if (p && p.catch) p.catch(function () { video.classList.remove('is-playing'); });
    requestAnimationFrame(tick);
  } else {
    label(0);
  }

  /* Watch Showreel: full film in a dialog */
  var btn = hero.querySelector('[data-showreel]');
  var dlg = document.querySelector('.cine-reel');
  if (btn && dlg && dlg.showModal) {
    var rv = dlg.querySelector('video');
    btn.addEventListener('click', function () {
      if (!rv.getAttribute('src')) rv.src = rv.getAttribute('data-src');
      dlg.showModal();
      if (video && !video.paused) video.pause();
      var p2 = rv.play(); if (p2 && p2.catch) p2.catch(function () {});
    });
    function shut() { rv.pause(); if (dlg.open) dlg.close(); }
    dlg.querySelector('.cine-reel-close').addEventListener('click', shut);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) shut(); });
    dlg.addEventListener('close', function () { rv.pause(); if (video && video.src && !reduced) video.play(); btn.focus(); });
  } else if (btn) {
    btn.addEventListener('click', function () { location.href = 'assets/hero-showreel.mp4'; });
  }
})();
