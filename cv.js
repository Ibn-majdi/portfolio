/* INFO / CV board — the three live cards:
   01 experience pages through the roles with a skeleton refresh,
   02 capabilities filter as you type (inline validation),
   06 contact copies the email with a tick and a Copied tooltip. */
(function () {
  var ar = document.documentElement.lang === 'ar';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var num = function (n) { return ar ? n.toLocaleString('ar-EG') : String(n); };

  /* 01 · experience */
  var box = document.querySelector('.cv-roles');
  if (box) {
    var roles = Array.prototype.slice.call(box.querySelectorAll('.cv-role'));
    var per = 4, page = 0, pages = Math.ceil(roles.length / per);
    var label = document.querySelector('[data-cv-range]');
    var dots = Array.prototype.slice.call(document.querySelectorAll('.cv-pg i'));
    var btn = document.querySelector('[data-cv-next]');
    var busy = false;
    function place(p, instant) {
      roles.forEach(function (r, i) {
        var on = Math.floor(i / per) === p;
        r.hidden = !on;
        if (on) r.style.top = ((i % per) * 64) + 'px';
      });
      var a = p * per + 1, b = Math.min(roles.length, a + per - 1);
      if (label) label.textContent = ar ? (num(a) + '–' + num(b) + ' من ' + num(roles.length) + ' أدوار') : (a + '–' + b + ' of ' + roles.length + ' roles');
      dots.forEach(function (d, k) { d.classList.toggle('on', k === p); });
    }
    function go() {
      if (busy) return;
      var nextPage = (page + 1) % pages;
      if (reduced) { page = nextPage; place(page); return; }
      busy = true;
      btn.classList.remove('spin'); void btn.offsetWidth; btn.classList.add('spin');
      var shown = roles.filter(function (r) { return !r.hidden; });
      shown.forEach(function (r, i) { setTimeout(function () { r.classList.add('out'); }, i * 40); });
      setTimeout(function () { box.classList.add('loading'); }, 180);
      setTimeout(function () {
        shown.forEach(function (r) { r.classList.remove('out'); });
        page = nextPage; place(page);
        var now = roles.filter(function (r) { return !r.hidden; });
        now.forEach(function (r) { r.classList.add('pre'); });
        box.classList.remove('loading');
        now.forEach(function (r, i) {
          setTimeout(function () { r.classList.remove('pre'); }, 60 + i * 90);
        });
        setTimeout(function () { busy = false; }, 60 + now.length * 90 + 500);
      }, 900);
    }
    if (btn) btn.addEventListener('click', go);
    place(0);
  }

  /* 02 · capabilities */
  var wrap = document.querySelector('.cv-search');
  if (wrap) {
    var input = wrap.querySelector('input');
    var hint = document.querySelector('.cv-hint');
    var skills = Array.prototype.slice.call(document.querySelectorAll('.cv-skill'));
    var idle = hint ? hint.textContent : '';
    var timer = 0;
    var norm = function (s) { return s.toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا'); };
    function run() {
      var q = norm(input.value.trim());
      var n = 0;
      skills.forEach(function (s) {
        var hit = !q || norm(s.textContent).indexOf(q) > -1;
        s.hidden = !hit; if (hit) n++;
      });
      wrap.classList.remove('ok', 'none', 'shake');
      if (!q) { hint.textContent = idle; return; }
      if (n) {
        wrap.classList.add('ok');
        hint.textContent = ar ? (num(n) + (n === 1 ? ' مهارة مطابقة' : ' مهارات مطابقة')) : (n + (n === 1 ? ' skill matches' : ' skills match'));
      } else {
        void wrap.offsetWidth;
        wrap.classList.add('none', 'shake');
        hint.textContent = ar ? 'لا توجد مهارة مطابقة. جرّب: فيديو، أو صور' : 'No skill matches that yet. Try “video” or “image”';
      }
    }
    input.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(run, 180); });
  }

  /* 06 · contact: copy the email */
  var copy = document.querySelector('.cv-copy');
  if (copy) {
    var key = document.querySelector('.cv-key');
    var value = copy.getAttribute('data-copy');
    var t1 = 0;
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = value; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
    }
    function done() {
      clearTimeout(t1);
      copy.classList.add('done'); key.classList.add('flash');
      setTimeout(function () { key.classList.remove('flash'); }, 700);
      t1 = setTimeout(function () { copy.classList.remove('done'); }, 2200);
    }
    copy.addEventListener('click', function () {
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(value).then(done, function () { fallback(); done(); });
      else { fallback(); done(); }
    });
  }
})();
