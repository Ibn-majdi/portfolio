/* GLOW MENU — the lit orb that grows into the navigation card.
   A vanilla port of the "glass menu (Glow)" build prompt: same simulation (menu.ts),
   same motion numbers (motion.ts), same draw order (controller.ts), adapted to a real
   site header: the orb sits in the header's corner and the card grows from it,
   items are links, there is no idle auto-play loop, and the loop sleeps when closed. */
(function () {
  var root = document.querySelector('.gm');
  if (!root) return;
  var rtl = document.documentElement.dir === 'rtl';

  /* ---------- geometry (card units, 520 wide) ---------- */
  var CARD_W = 520, CARD_H = 640, CARD_R = 28;
  var ROW_TOP = 104, ROW_H = 110, ROW_MID = 55;
  var SEPARATORS = [214, 324, 434];
  var CROSS_X = 464, CROSS_Y = 52, CROSS_LEN = 24, CROSS_TURN = 45;
  var LENS_X = rtl ? CARD_W - 455 : 455, LENS_R = 40;
  var HAIR_X = rtl ? CARD_W - 400 - 110 : 400;
  var FILAMENT_H = 44, SEPARATOR_INSET = 80;
  var BURGER_W = 20, BURGER_GAP = 6, BURGER_H = 2, SEPARATOR_H = 1;
  function row(k) { return ROW_TOP + k * ROW_H; }

  /* ---------- motion (from motion.ts) ---------- */
  var MAX_DT = 0.05, OPEN_TIME = 1.3, CLOSE_TIME = 1.05, SHEET_END = 0.72;
  var CROSS_START = 0.62, CROSS_SPAN = 0.3;
  var ITEM_START = 0.5, ITEM_STAGGER = 0.07, ITEM_SPAN = 0.34, NUMBER_START = 0.58, NUMBER_SPAN = 0.3;
  var ITEM_BLUR = 6, ITEM_RISE = 12, ITEM_IN = 0.99;
  var LENS_IN = 0.82, LENS_K = 90, LENS_C = 14, LENS_OUT = 0.78, LENS_OUT_SPAN = 0.2, LENS_GONE = 0.02, LENS_SEED = 0.2;
  var GLIDE_K = 150, GLIDE_C = 23;
  var SHRINK = 0.00025, SHRINK_MAX = 0.12, STRETCH = 0.00018, STRETCH_MAX = 0.1, STRETCH_NARROW = 0.6;
  var LENS_POWER = 1.75, NUMBER_ZOOM = 0.92, MIN_SQUEEZE = 0.15, RIM_FADE = 0.18, NEAR = 110;
  var GLOW_IN = 2.4, GLOW_OUT = 6, GLOW_SNAP = 0.004, GLOW_STEPS = 50;

  /* ---------- palette (identity: white ink, mint light) ---------- */
  var RIM_ALPHA = 0.35, RIM_WARM_ALPHA = 0.55, LIT_REST = 0.75, LIT_FULL = 1;
  var LINE_ALPHA = 0.85, SEPARATOR_ALPHA = 0.1;
  var ITEM_DIM_ALPHA = 0.55, ITEM_LIT_ALPHA = 1, NUMBER_ALPHA = 0.45, NUMBER_GAIN = 0.5;
  var LENS_INK_ALPHA = 0.5, LENS_INK_GAIN = 0.5, HAIRLINE_ALPHA = 0.12, SCRIM_ALPHA = 0.35;

  var clamp = function (v, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return Math.min(b, Math.max(a, v)); };
  var lerp = function (a, b, u) { return a + (b - a) * u; };
  var easeOut = function (u) { return 1 - Math.pow(1 - u, 3); };
  var easeInOut = function (u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
  var warp = function (u) { return Math.sign(u) * (1 - Math.pow(1 - Math.min(1, Math.abs(u)), LENS_POWER)); };
  var stretch = function (u) { return LENS_POWER * Math.pow(1 - Math.min(0.999, Math.abs(u)), LENS_POWER - 1); };
  var r2 = function (v) { return String(Math.round(v * 100) / 100); };
  function ellipse(x, y, rx, ry) {
    var f = function (v) { return v.toFixed(2); };
    return 'M' + f(x - rx) + ' ' + f(y) + 'a' + f(rx) + ' ' + f(ry) + ' 0 1 0 ' + f(2 * rx) + ' 0a' + f(rx) + ' ' + f(ry) + ' 0 1 0 ' + f(-2 * rx) + ' 0Z';
  }

  /* ---------- parts ---------- */
  var q = function (n) { return root.querySelector('[data-part="' + n + '"]'); };
  var qa = function (n) { return Array.prototype.slice.call(root.querySelectorAll('[data-part="' + n + '"]')); };
  var halo = q('halo'), sheet = q('sheet'), lines = qa('line'), content = q('content'), close = q('close');
  var items = qa('item'), numbers = qa('number'), filament = q('filament'), foot = q('foot');
  var lensSvg = q('lens-svg'), lens = q('lens'), outlines = [q('lens-body'), q('lens-clip'), q('lens-rim')];
  var lensNumbers = qa('lens-number'), lensHairlines = qa('lens-hairline'), cross = qa('cross'), scrim = q('scrim');
  var chip = document.querySelector('.gm-logo-chip');

  /* the page this is, so the lens rests on it */
  var here = location.pathname.split('/').pop() || 'index.html';
  var current = -1;
  items.forEach(function (el, k) {
    if ((el.getAttribute('href') || '').split('?')[0] === here) { current = k; el.setAttribute('aria-current', 'page'); }
  });
  var restSel = current < 0 ? 0 : current;

  /* ---------- layout: where the orb and the card are (px) ---------- */
  var G = {};
  function layout() {
    var vw = document.documentElement.clientWidth, vh = window.innerHeight;
    var small = vw <= 850;
    G.d = small ? 48 : 56;
    G.top = small ? 12 : 20;
    G.edge = Math.max(16, (vw - 1200) / 2);
    G.ox = rtl ? G.edge : vw - G.edge - G.d;
    G.oy = G.top;
    var w = Math.min(CARD_W, vw - 2 * Math.max(12, Math.min(G.edge, 16)));
    G.s = Math.min(w / CARD_W, (vh - G.top - 16) / CARD_H);
    G.W = CARD_W * G.s; G.H = CARD_H * G.s;
    G.cx = rtl ? G.ox : G.ox + G.d - G.W;
    G.cy = G.oy;
    root.style.setProperty('--s', G.s + 'px');
    document.documentElement.style.setProperty('--gm-top', G.top + 'px');
    document.documentElement.style.setProperty('--gm-d', G.d + 'px');
    document.documentElement.style.setProperty('--gm-edge-x', G.edge + 'px');
    content.style.transform = 'translate(' + G.cx + 'px,' + G.cy + 'px)';
    lensSvg.style.transform = 'translate(' + G.cx + 'px,' + G.cy + 'px)';
    if (chip) {
      var cr = chip.getBoundingClientRect();
      G.hideChip = (rtl ? G.cx + G.W > cr.left - 8 : G.cx < cr.right + 8) ? 1 : 0;
    } else G.hideChip = 0;
    last = new WeakMap();
  }

  /* ---------- simulation (menu.ts, without the idle loop) ---------- */
  function spring(k, c) { return { x: 0, v: 0, k: k, c: c }; }
  function pull(s, target, dt) { s.v += (s.k * (target - s.x) - s.c * s.v) * dt; s.x += s.v * dt; }
  var m = { open: 0, sel: restSel, pp: 0, lens: spring(LENS_K, LENS_C), head: spring(GLIDE_K, GLIDE_C), glow: 0, last: null };
  m.head.x = row(restSel) + ROW_MID;

  function step(t, reduced) {
    var dt = m.last === null ? 1 / 60 : Math.min(MAX_DT, t - m.last);
    m.last = t;
    m.pp = reduced ? m.open : clamp(m.pp + ((m.open ? 1 : -1) * dt) / (m.open ? OPEN_TIME : CLOSE_TIME));
    if (reduced) { m.lens.x = m.open; m.lens.v = 0; }
    else if (m.open && m.pp > LENS_IN) pull(m.lens, 1, dt);
    else { m.lens.x = Math.min(m.lens.x, easeInOut(clamp((m.pp - LENS_OUT) / LENS_OUT_SPAN))); m.lens.v = 0; }
    var target = row(m.sel) + ROW_MID;
    if (reduced) { m.head.x = target; m.head.v = 0; } else pull(m.head, target, dt);
    if (!m.open && m.lens.x < LENS_GONE) { m.sel = restSel; m.head.x = row(restSel) + ROW_MID; m.head.v = 0; }
    m.glow += ((m.open ? 1 : 0) - m.glow) * Math.min(1, dt * (m.open ? GLOW_IN : GLOW_OUT));
    if (Math.abs(m.glow - (m.open ? 1 : 0)) < GLOW_SNAP) m.glow = m.open ? 1 : 0;
  }

  /* ---------- DOM writes, skipped when unchanged ---------- */
  var last = new WeakMap();
  function changed(el, key, v) { var s = last.get(el); if (!s) last.set(el, (s = {})); if (s[key] === v) return false; s[key] = v; return true; }
  function css(el, p, v) { v = String(v); if (changed(el, p, v)) el.style.setProperty(p, v); }
  function attr(el, n, v) { if (changed(el, '@' + n, v)) el.setAttribute(n, v); }
  function flag(el, n, on) { if (changed(el, '@' + n, on ? '1' : '')) el.toggleAttribute(n, on); }
  var px = function (v) { return v.toFixed(2) + 'px'; };
  var X = function (u) { return rtl ? CARD_W - u : u; };

  function draw() {
    var s = G.s, head = m.head.x, shown = m.lens.x, glow = m.glow;
    var gq = Math.round(glow * GLOW_STEPS) / GLOW_STEPS;
    var o = easeInOut(clamp(m.pp / SHEET_END));

    // 1. the orb grows into the card from its corner; its corners relax to the identity's 28px
    var w = lerp(G.d, G.W, o), h = lerp(G.d, G.H, o), r = lerp(G.d / 2, CARD_R, o);
    var left = lerp(G.ox, G.cx, o), top = lerp(G.oy, G.cy, o);
    css(sheet, 'transform', 'translate(' + px(left) + ',' + px(top) + ')');
    css(sheet, 'width', px(w)); css(sheet, 'height', px(h)); css(sheet, 'border-radius', px(r));
    css(sheet, '--rim', 'rgba(52,211,153,' + lerp(RIM_ALPHA, RIM_WARM_ALPHA, gq).toFixed(3) + ')');
    css(sheet, '--lit', lerp(LIT_REST, LIT_FULL, gq).toFixed(3));

    // 2. the burger lines become the separators, pinned to the growing card
    var ocx = G.ox + G.d / 2, ocy = G.oy + G.d / 2;
    lines.forEach(function (el, i) {
      var from = ocy + (i - 1) * BURGER_GAP;
      var to = top + SEPARATORS[i] * s * (h / G.H);
      var y = lerp(from, to, o);
      var lw = lerp(BURGER_W, w - SEPARATOR_INSET * s, o);
      var cxl = lerp(ocx, left + w / 2, o);
      var lh = lerp(BURGER_H, SEPARATOR_H, o);
      css(el, 'transform', 'translate(' + px(cxl - lw / 2) + ',' + px(y - lh / 2) + ')');
      css(el, 'width', px(lw)); css(el, 'height', px(lh));
      css(el, '--a', lerp(LINE_ALPHA, SEPARATOR_ALPHA, o).toFixed(3));
    });

    // the cross draws in once the card has settled
    var xu = easeInOut(clamp((m.pp - CROSS_START) / CROSS_SPAN));
    cross.forEach(function (el, i) {
      var cw = CROSS_LEN * s * xu;
      var ccx = G.cx + X(CROSS_X) * s, ccy = G.cy + CROSS_Y * s;
      css(el, 'width', px(cw));
      css(el, 'transform', 'translate(' + px(ccx - cw / 2) + ',' + px(ccy - 1) + ') rotate(' + ((i ? -CROSS_TURN : CROSS_TURN) * xu).toFixed(2) + 'deg)');
      css(el, 'opacity', xu.toFixed(3));
    });

    // 3. items rise out of a blur; the row under the lens brightens with the glow
    items.forEach(function (el, k) {
      var u = easeInOut(clamp((m.pp - ITEM_START - k * ITEM_STAGGER) / ITEM_SPAN));
      var near = clamp(1 - Math.abs(head - (row(k) + ROW_MID)) / NEAR) * shown;
      css(el, 'opacity', u.toFixed(3));
      flag(el, 'data-in', u >= ITEM_IN);
      if (u < ITEM_IN) { css(el, '--blur', ((1 - u) * ITEM_BLUR).toFixed(1)); css(el, '--rise', ((1 - u) * ITEM_RISE).toFixed(1)); }
      css(el, 'color', 'rgba(255,255,255,' + lerp(ITEM_DIM_ALPHA, ITEM_LIT_ALPHA, near * glow).toFixed(3) + ')');
    });
    numbers.forEach(function (el, k) {
      var u = easeInOut(clamp((m.pp - NUMBER_START - k * ITEM_STAGGER) / NUMBER_SPAN));
      var near = clamp(1 - Math.abs(head - (row(k) + ROW_MID)) / NEAR) * shown;
      css(el, 'opacity', u.toFixed(3));
      css(el, '--a', (NUMBER_ALPHA + NUMBER_GAIN * near).toFixed(3));
    });
    css(foot, 'opacity', easeInOut(clamp((m.pp - 0.6) / 0.3)).toFixed(3));

    // 4. the lens: grows in on its spring, shrinks and stretches along its path with speed
    var a = easeOut(clamp(shown));
    var speed = Math.abs(m.head.v);
    var R = LENS_R * (1 - Math.min(SHRINK_MAX, speed * SHRINK)) * lerp(LENS_SEED, 1, a);
    var st = Math.min(STRETCH_MAX, speed * STRETCH);
    var d = ellipse(LENS_X, head, R * (1 - st * STRETCH_NARROW), R * (1 + st));
    outlines.forEach(function (el) { attr(el, 'd', d); });
    css(lens, 'opacity', a > 0.01 ? 1 : 0);
    var RR = Math.max(R, 1);
    lensNumbers.forEach(function (el, k) {
      var u = (row(k) + ROW_MID - head) / RR;
      if (Math.abs(u) >= 1) { attr(el, 'opacity', '0'); return; }
      var y = head + RR * warp(u);
      var sc = Math.max(MIN_SQUEEZE, Math.min(LENS_POWER, stretch(u)));
      attr(el, 'transform', 'translate(' + LENS_X + ' ' + y + ') scale(' + (LENS_POWER * NUMBER_ZOOM) + ' ' + (sc * NUMBER_ZOOM) + ')');
      attr(el, 'fill', 'rgba(24,24,27,' + (LENS_INK_ALPHA + LENS_INK_GAIN * (1 - Math.abs(u))) + ')');
      attr(el, 'opacity', r2(Math.min(1, (1 - Math.abs(u)) / RIM_FADE)));
    });
    lensHairlines.forEach(function (el, k) {
      var u = (SEPARATORS[k] - head) / RR;
      if (Math.abs(u) >= 1) { attr(el, 'opacity', '0'); return; }
      attr(el, 'y', r2(head + RR * warp(u) - 0.5));
      attr(el, 'opacity', r2(HAIRLINE_ALPHA * Math.min(1, (1 - Math.abs(u)) / RIM_FADE)));
    });

    // the mint "now" line, the bloom under the card, and the page dim
    css(filament, '--y', (head - FILAMENT_H / 2).toFixed(2));
    css(filament, 'opacity', (glow * a).toFixed(3));
    var hw = 1.04 * w, hh = 0.6 * w;
    css(halo, 'width', px(hw)); css(halo, 'height', px(hh));
    css(halo, 'transform', 'translate(' + px(left + w / 2 - hw / 2) + ',' + px(top + h - 0.58 * hh) + ')');
    css(halo, 'filter', 'blur(' + px(0.173 * w) + ')');
    css(halo, 'opacity', gq);
    css(scrim, 'opacity', (gq * SCRIM_ALPHA).toFixed(3));
    if (chip) css(chip, 'opacity', (1 - o * G.hideChip).toFixed(3));
  }

  /* ---------- focus and inert, in step with the menu ---------- */
  var openShown = 0;
  function sync() {
    if (m.open === openShown) return;
    openShown = m.open;
    var active = document.activeElement;
    sheet.setAttribute('aria-expanded', m.open ? 'true' : 'false');
    scrim.classList.toggle('on', !!m.open);
    if (m.open) {
      content.inert = false;
      if (active === sheet) items[m.sel].focus({ preventScroll: true });
      sheet.inert = true;
    } else {
      sheet.inert = false;
      if (active && content.contains(active)) sheet.focus({ preventScroll: true });
      content.inert = true;
    }
  }

  /* ---------- frame loop: sleeps when the menu is closed and still ---------- */
  var reducedQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var frame = 0;
  function settled() { return !m.open && m.pp === 0 && m.glow === 0 && m.lens.x < LENS_GONE; }
  function loop(now) {
    step(now / 1000, reducedQ.matches);
    draw(); sync();
    if (settled()) { frame = 0; m.last = null; return; }
    frame = requestAnimationFrame(loop);
  }
  function wake() { if (!frame) frame = requestAnimationFrame(loop); }

  function openMenu() { if (m.open) return; m.open = 1; wake(); }
  function closeMenu() { m.open = 0; wake(); }
  function choose(k) { m.sel = k; wake(); }

  sheet.addEventListener('click', openMenu);
  close.addEventListener('click', closeMenu);
  scrim.addEventListener('click', closeMenu);
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape' && m.open) closeMenu(); });
  items.forEach(function (el, k) {
    el.addEventListener('pointerenter', function () { if (m.open) choose(k); });
    el.addEventListener('focus', function () { if (m.open) choose(k); });
    el.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
      e.preventDefault();
      choose(k);
      if (k === current) { closeMenu(); return; }
      var href = el.getAttribute('href');
      setTimeout(function () { location.href = href; }, reducedQ.matches ? 0 : 280);
    });
  });
  content.addEventListener('pointerleave', function () { if (m.open) choose(restSel); });
  window.addEventListener('resize', function () { layout(); draw(); });

  layout();
  draw();
  content.inert = true;
})();
