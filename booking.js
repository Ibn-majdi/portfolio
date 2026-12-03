/* SERVICES — booking card: pick a package on the left, the panel on the right sends
   the request through WhatsApp with everything filled in. Nothing is sent from the site. */
(function () {
  var form = document.querySelector('.bk-form');
  if (!form) return;
  var ar = document.documentElement.lang === 'ar';
  var radios = Array.prototype.slice.call(document.querySelectorAll('.bk-pkg input'));
  var chosen = document.querySelector('[data-bk-chosen]');
  var PHONE = '201203490148';

  function current() { return radios.filter(function (r) { return r.checked; })[0]; }
  function show() {
    var r = current();
    if (r && chosen) chosen.textContent = r.dataset.name + ' · ' + r.dataset.price;
  }
  radios.forEach(function (r) { r.addEventListener('change', show); });

  /* ?package=02 preselects a package */
  var want = new URLSearchParams(location.search).get('package');
  if (want) radios.forEach(function (r) { if (r.value === want) r.checked = true; });
  show();

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.reportValidity()) return;
    var r = current();
    var v = function (n) { return (form.elements[n].value || '').trim(); };
    var lines = ar
      ? ['مرحبًا، أريد حجز باقة ' + r.dataset.name + ' (' + r.dataset.price + ').', 'الاسم: ' + v('name')]
      : ['Hi Ibn, I want to book the ' + r.dataset.name + ' package (' + r.dataset.price + ').', 'Name: ' + v('name')];
    if (v('brand')) lines.push((ar ? 'المنتج أو العلامة: ' : 'Brand / product: ') + v('brand'));
    if (v('deadline')) lines.push((ar ? 'الموعد المطلوب: ' : 'Deadline: ') + v('deadline'));
    if (v('message')) lines.push('', v('message'));
    var url = 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent(lines.join('\n'));
    var w = window.open(url, '_blank', 'noopener');
    if (!w) location.href = url;
  });
})();
