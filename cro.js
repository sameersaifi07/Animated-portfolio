/* CRO case studies: builds the section from window.CRO_STORES (cro-data.js).
   Every block is optional: a brand only shows the blocks it has data for, so each case study looks different.
   Open the page with ?preview=1 to see the brand you are editing in cro-admin.html. */
(function () {
  var STORES = (window.CRO_STORES || []).slice();
  try { // preview from the builder (same browser only, never published)
    if (/[?&]preview=1/.test(location.search)) { var pv = JSON.parse(localStorage.getItem('cro-preview') || 'null'); if (pv && pv.name) STORES = [pv]; }
  } catch (e) {}

  var $ = function (id) { return document.getElementById(id); };
  var all = function (sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmt = function (n) { return Number(n).toLocaleString('en-IN'); };
  var has = function (v) { return v !== undefined && v !== null && v !== ''; };
  var ARROW = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var EXT = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>';
  var CAM = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
  var BULB = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>';
  var INFO = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>';

  if (!STORES.length) { $('body').hidden = true; $('pick').hidden = true; $('empty').hidden = false; return; }

  var cur = 0, filter = 'all', seen = {};
  function tween(el, from, to, fn, dur) { // a new run on the same element cancels the old one
    var id = (el._run || 0) + 1, t0 = performance.now(); el._run = id; dur = reduced ? 0 : (dur || 1000);
    (function step(t) {
      if (el._run !== id) return;
      var k = dur ? Math.min(1, (t - t0) / dur) : 1;
      fn(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }
  function grow(root) { requestAnimationFrame(function () { requestAnimationFrame(function () { all('[data-w]', root).forEach(function (el) { el.style.transform = 'scaleX(' + el.dataset.w + ')'; }); }); }); }
  function show(el, on) { el.hidden = !on; el.style.display = on ? '' : 'none'; }

  // Metric value as text, e.g. ₹1.25L, 3.2%, 1,040
  function val(m, v) {
    if (m.compact) return (m.prefix || '') + (v >= 100000 ? (v / 100000).toFixed(2) + 'L' : v >= 1000 ? (v / 1000).toFixed(1) + 'K' : Math.round(v)) + (m.suffix || '');
    return (m.prefix || '') + (m.dec ? Number(v).toFixed(m.dec) : fmt(Math.round(v))) + (m.suffix || '');
  }
  function change(m) {
    var b = +m.before, a = +m.after, good = m.lower ? a < b : a > b, arrow = a > b ? '↑ +' : '↓ −';
    if (m.change === 'x') return { t: '↑ ' + (a / b).toFixed(1) + '×', good: good };
    if (m.change === 'pts') return { t: arrow + Math.abs(+(a - b).toFixed(2)) + ' pts', good: good };
    return { t: arrow + Math.abs(Math.round((a - b) / b * 100)) + '%', good: good };
  }

  // ---------- Header chips ----------
  function renderMeta() {
    var s = STORES[cur];
    $('meta').innerHTML = (s.sample ? '<span class="sample">Sample data · replace with real numbers</span>' : '') +
      '<span class="c-chip snap">' + CAM + 'Snapshot at handover' + (s.period ? ' · ' + esc(s.period.split('–').pop().trim()) : '') + '</span>';
  }

  // ---------- Filter + tabs (hidden when there is only one brand) ----------
  var nCro = STORES.filter(function (s) { return s.role === 'cro'; }).length, nBuilt = STORES.length - nCro;
  if (STORES.length < 2) $('pick').style.display = 'none';
  if (nBuilt && nCro) {
    $('filter').hidden = false;
    $('filter').innerHTML = [['all', 'All', STORES.length], ['built', 'Built by me', nBuilt], ['cro', 'CRO only', nCro]].map(function (f) {
      return '<button class="fbtn" type="button" data-f="' + f[0] + '" aria-pressed="' + (f[0] === 'all') + '">' + f[1] + '<small>' + f[2] + '</small></button>';
    }).join('');
    $('filter').addEventListener('click', function (e) {
      var b = e.target.closest('.fbtn'); if (!b) return;
      filter = b.dataset.f; all('.fbtn').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      buildTabs(); var v = visible(); if (v.indexOf(cur) < 0) select(v[0]); else movePill();
    });
  }
  function visible() { return STORES.map(function (s, i) { return i; }).filter(function (i) { return filter === 'all' || (STORES[i].role === 'cro' ? 'cro' : 'built') === filter; }); }
  function buildTabs() {
    all('.tab').forEach(function (t) { t.remove(); });
    $('tabs').insertAdjacentHTML('beforeend', visible().map(function (i) {
      var s = STORES[i];
      return '<button class="tab" type="button" role="tab" aria-selected="' + (i === cur) + '" data-i="' + i + '" title="' + (s.role === 'cro' ? 'CRO only' : 'Built + CRO') + '"><span class="ty' + (s.role === 'cro' ? ' cro-only' : '') + '"></span>' + esc(s.name) + '</button>';
    }).join(''));
  }
  function movePill() {
    var t = $('tabs').querySelector('.tab[aria-selected="true"]'), p = $('pill');
    if (!t) { p.style.width = '0'; return; }
    p.style.width = t.offsetWidth + 'px'; p.style.transform = 'translateX(' + t.offsetLeft + 'px)';
    if ($('tabs').scrollWidth > $('tabs').clientWidth) $('tabs').scrollTo({ left: t.offsetLeft - 20, behavior: reduced ? 'auto' : 'smooth' });
  }
  $('tabs').addEventListener('click', function (e) { var b = e.target.closest('.tab'); if (b) select(+b.dataset.i); });
  $('tabs').addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    var v = visible(), k = v.indexOf(cur) + (e.key === 'ArrowRight' ? 1 : -1);
    if (k >= 0 && k < v.length) { select(v[k]); $('tabs').querySelector('.tab[data-i="' + v[k] + '"]').focus(); }
  });
  var swapT;
  function select(i) {
    if (i === cur) return;
    cur = i; all('.tab').forEach(function (t) { t.setAttribute('aria-selected', String(+t.dataset.i === i)); }); movePill();
    clearTimeout(swapT);
    if (reduced) { render(); return; }
    $('body').classList.add('swap');
    swapT = setTimeout(function () { render(); $('body').classList.remove('swap'); }, 170);
  }

  // ---------- Strip + short summary ----------
  function renderStrip() {
    var s = STORES[cur], host = s.url ? s.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') : '';
    var nf = (s.fixes || []).length;
    $('strip').innerHTML = '<h3>' + esc(s.name) + '</h3>' +
      (host ? '<a class="url" href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(host) + EXT + '</a>' : '') +
      (s.role === 'cro' ? '<span class="c-badge cro-only">CRO only · built by another team</span>' : '<span class="c-badge built">Designed, built &amp; optimised by me</span>') +
      '<span class="facts">' + (s.niche ? '<span>' + esc(s.niche) + '</span>' : '') + (s.period ? '<span>Project: <b>' + esc(s.period) + '</b></span>' : '') +
      '</span>';
    var sum = s.summary;
    if (!sum) { var h = (s.metrics || []).filter(function (m) { return m.highlight; })[0] || (s.metrics || [])[0]; if (h) sum = h.label + ' went from ' + val(h, h.before) + ' to ' + val(h, h.after) + ' after my work.'; }
    show($('short'), !!sum);
    if (sum) $('short').innerHTML = '<span class="ic">' + BULB + '</span><p>' + esc(sum) + '</p>';
  }

  // ---------- Store score ----------
  var ARC = Math.PI * 100;
  function renderScore(animate) {
    var s = STORES[cur], sc = s.score;
    var ok = sc && (has(sc.after) || (sc.checks && sc.checks.length));
    show($('score'), !!ok); $('croTop').classList.toggle('solo', !ok);
    if (!ok) return;
    var checks = sc.checks || [];
    var avg = function (k) { return Math.round(checks.reduce(function (p, c) { return p + +c[k]; }, 0) / (checks.length || 1)); };
    var b = has(sc.before) ? +sc.before : avg(1), a = has(sc.after) ? +sc.after : avg(2);
    $('gBefore').setAttribute('stroke-dasharray', (b / 100 * ARC) + ' 400');
    var ang = Math.PI * (1 - b / 100), dx = Math.cos(ang), dy = -Math.sin(ang), cx = 120 + dx * 100, cy = 120 + dy * 100, ln = $('gMark').firstElementChild;
    ln.setAttribute('x1', cx - dx * 9); ln.setAttribute('y1', cy - dy * 9); ln.setAttribute('x2', cx + dx * 9); ln.setAttribute('y2', cy + dy * 9);
    $('gWas').textContent = 'was ' + b; $('gDelta').textContent = (a >= b ? '↑ +' : '↓ −') + Math.abs(a - b) + ' pts';
    var draw = function (v) { $('gAfter').setAttribute('stroke-dasharray', (v / 100 * ARC) + ' 400'); $('gNum').textContent = Math.round(v); };
    if (animate) tween($('gNum'), b, a, draw, 1500); else draw(seen.score ? a : b);
    $('subs').innerHTML = checks.map(function (c) {
      return '<div class="sub"><span>' + esc(c[0]) + '</span><span class="track"><i class="b" data-w="' + c[1] / 100 + '"></i><i class="a" data-w="' + c[2] / 100 + '"></i></span><span class="v"><s>' + c[1] + '</s>' + c[2] + '</span></div>';
    }).join('');
    if (seen.score) grow($('subs'));
  }

  // ---------- Drag to compare ----------
  var cmp = $('compare'), range = $('range'), dragging = false;
  function setPos(p) {
    p = Math.max(0, Math.min(100, p)); cmp.style.setProperty('--pos', p + '%'); range.value = Math.round(p);
    all('.note', $('notes')).forEach(function (n) { n.classList.toggle('off', parseFloat(n.style.left) < p + 1); });
  }
  function fromEvent(e) { var r = cmp.getBoundingClientRect(); return (e.clientX - r.left) / r.width * 100; }
  cmp.addEventListener('pointerdown', function (e) { dragging = true; cmp.classList.add('drag', 'used'); setPos(fromEvent(e)); try { cmp.setPointerCapture(e.pointerId); } catch (err) {} });
  cmp.addEventListener('pointermove', function (e) { if (dragging) setPos(fromEvent(e)); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { cmp.addEventListener(n, function () { dragging = false; cmp.classList.remove('drag'); }); });
  range.addEventListener('input', function () { cmp.classList.add('used'); setPos(+range.value); });
  function hint() {
    if (reduced || cmp.classList.contains('used')) return;
    var t0 = performance.now();
    (function step(t) { var k = Math.min(1, (t - t0) / 1600); if (cmp.classList.contains('used')) return; setPos(50 - Math.sin(k * Math.PI * 2) * 12); if (k < 1) requestAnimationFrame(step); })(t0);
  }
  function renderCompare() {
    var s = STORES[cur], ok = has(s.after);
    show(cmp, ok); if (!ok) { $('croTop').classList.add('solo'); return; }
    $('afterImg').src = s.after; $('afterImg').alt = s.name + ' after my work';
    $('beforeImg').src = s.before || s.after; $('beforeImg').alt = s.name + ' before my work';
    $('beforeImg').classList.toggle('c-ph', !s.before); $('phNote').hidden = !!s.before;
    $('notes').innerHTML = (s.notes || []).slice(0, 3).filter(function (n) { return n && n[0]; }).map(function (n, i) { return '<span class="note" style="left:' + (+n[1] || 56) + '%;top:' + (+n[2] || 16 + i * 30) + '%"><b>' + (i + 1) + '</b>' + esc(n[0]) + '</span>'; }).join('');
    setPos(50);
  }

  // ---------- Highlights + metric cards ----------
  function renderImpact(animate) {
    var ms = (STORES[cur].metrics || []).filter(function (m) { return m.highlight; }).slice(0, 3);
    show($('impact'), ms.length > 0); if (!ms.length) return;
    $('impact').style.setProperty('--n', ms.length);
    $('impact').innerHTML = ms.map(function (m) {
      var c = change(m);
      return '<div class="imp"><div class="t">' + esc(m.label) + '</div><div class="ba"><span class="old">' + val(m, m.before) + '</span><span class="arrow">' + ARROW + '</span><span class="new silver">' + val(m, animate ? 0 : m.after) + '</span></div>' +
        '<div class="note"><span class="delta"' + (c.good ? '' : ' style="color:var(--soft);border-color:#444;background:none"') + '>' + c.t + '</span>' + (m.lower ? 'Lower is better' : '') + '</div></div>';
    }).join('');
    if (animate) all('.new', $('impact')).forEach(function (el, i) { var m = ms[i]; tween(el, 0, +m.after, function (v) { el.textContent = val(m, v); }, 1300); });
  }
  function renderKpis(animate) {
    var ms = (STORES[cur].metrics || []).filter(function (m) { return !m.highlight; });
    show($('kpis'), ms.length > 0);
    $('kpis').innerHTML = ms.map(function (m, i) {
      var b = +m.before, a = +m.after, mx = Math.max(b, a) * 1.1 || 1, c = change(m);
      return '<div class="c-card kpi lift c-rv' + (seen.kpis ? ' in' : '') + '" style="--d:' + (i * .05) + 's"><div class="t">' + esc(m.label) + (m.lower ? ' <span style="color:var(--dim)">(lower is better)</span>' : '') + '</div>' +
        '<div class="after silver">' + val(m, animate ? 0 : a) + '</div>' +
        '<div class="bars"><div class="brow b"><span>BEFORE</span><span class="track"><i class="b" data-w="' + b / mx + '"></i></span><em>' + val(m, b) + '</em></div>' +
        '<div class="brow a"><span>AFTER</span><span class="track"><i class="a" data-w="' + a / mx + '"></i></span><em>' + val(m, a) + '</em></div></div>' +
        '<span class="delta"' + (c.good ? '' : ' style="color:var(--soft);border-color:#444;background:none"') + '>' + c.t + '</span></div>';
    }).join('');
    if (seen.kpis) grow($('kpis'));
    if (animate) all('.after', $('kpis')).forEach(function (el, i) { var m = ms[i]; tween(el, 0, +m.after, function (v) { el.textContent = val(m, v); }); });
  }

  // ---------- PageSpeed ----------
  var dev, RING = 163.4;
  var CATS = [['perf', 'Performance'], ['a11y', 'Accessibility'], ['bp', 'Best practices'], ['seo', 'SEO']];
  var VIT = [['lcp', 'LCP', 'Largest content shows', function (v) { return (+v).toFixed(1) + ' s'; }], ['fcp', 'FCP', 'First content shows', function (v) { return (+v).toFixed(1) + ' s'; }],
             ['cls', 'CLS', 'Layout jumping', function (v) { return (+v).toFixed(2); }], ['tbt', 'TBT', 'Page frozen for', function (v) { return fmt(Math.round(v)) + ' ms'; }]];
  var filled = function (o) { return o && CATS.some(function (c) { return has(o[c[0]]); }); };
  function ringSide(d, other, isA, shot) {
    var proof = shot ? '<button class="proof" type="button" data-shot="' + esc(shot) + '" data-cap="' + (isA ? 'After' : 'Before') + '">View real report ' + EXT + '</button>' : '';
    var head = '<div class="lbl">' + (isA ? '<b>AFTER MY WORK</b>' : 'BEFORE MY WORK') + proof + '</div>';
    if (!filled(d)) return '<div class="psi-side ' + (isA ? 'a' : 'b') + '">' + head + '<div class="psi-empty">No ' + (isA ? 'after' : 'before') + ' score added for this device.</div></div>';
    var cats = CATS.filter(function (c) { return has(d[c[0]]); });
    return '<div class="psi-side ' + (isA ? 'a' : 'b') + '">' + head + '<div class="rings" style="grid-template-columns:repeat(' + cats.length + ',minmax(0,1fr))">' +
      cats.map(function (c) {
        var v = +d[c[0]], up = other && has(other[c[0]]) ? v - other[c[0]] : 0;
        return '<div class="c-ring"><div class="c-rc"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="none" stroke="#1C1C1C" stroke-width="5"/>' +
          '<circle class="fg" cx="32" cy="32" r="26" fill="none" stroke="' + (isA ? 'url(#croRg)' : '#4A4A4A') + '" stroke-width="5" stroke-linecap="round" data-off="' + (RING * (1 - v / 100)).toFixed(1) + '"/></svg>' +
          '<span class="num' + (isA ? ' silver' : '') + '" data-to="' + v + '">' + (seen.psi ? v : 0) + '</span></div><div class="nm">' + c[1] + '</div>' +
          '<span class="dl">' + (isA && up > 0 ? '↑ +' + up : '') + '</span></div>';
      }).join('') + '</div></div>';
  }
  function renderPsi(animate) {
    var p = STORES[cur].pagespeed || {}, devs = ['mobile', 'desktop'].filter(function (k) { return p[k] && (filled(p[k].before) || filled(p[k].after)); });
    show($('psi'), devs.length > 0); if (!devs.length) return;
    if (devs.indexOf(dev) < 0) dev = devs[0];
    $('psiSeg').style.display = devs.length > 1 ? '' : 'none';
    $('psiSeg').innerHTML = devs.map(function (k) { return '<button type="button" data-dev="' + k + '" aria-pressed="' + (k === dev) + '">' + (k === 'mobile' ? 'Mobile' : 'Desktop') + '</button>'; }).join('');
    var d = p[dev], b = d.before || {}, a = d.after || {}, rep = d.report || {}, both = filled(b) && filled(a);
    var vit = VIT.filter(function (v) { return has(a[v[0]]); });
    $('psiBody').innerHTML = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="croRg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#8A8A8A"/></linearGradient></defs></svg>' +
      '<div class="psi-grid">' + ringSide(b, a, false, rep.before) +
      '<div class="psi-mid"><span class="circ">' + ARROW + '</span>' + (both && has(b.perf) && has(a.perf) ? '<span>Performance<br><b style="color:#fff">' + b.perf + ' → ' + a.perf + '</b></span>' : '') + '</div>' +
      ringSide(a, b, true, rep.after) + '</div>' +
      (vit.length ? '<div class="vitals" style="--vn:' + vit.length + '">' + vit.map(function (v) {
        var vb = b[v[0]], va = +a[v[0]], pct = has(vb) && +vb ? Math.round((vb - va) / vb * 100) : null;
        return '<div class="vital"><div class="k"><span>' + v[2] + '</span><abbr title="' + v[1] + '">' + v[1] + '</abbr></div><div class="ba">' + (has(vb) ? '<s>' + v[3](vb) + '</s>' : '') + '<b>' + v[3](va) + '</b></div>' +
          (pct !== null && pct > 0 ? '<span class="delta">↓ ' + pct + '% ' + (v[1] === 'CLS' ? 'less jumping' : 'faster') + '</span>' : '') + '</div>';
      }).join('') + '</div>' : '') +
      '<div class="psi-note">' + (dev === 'mobile' ? 'Mobile' : 'Desktop') + ' test on pagespeed.web.dev at the end of the project. Lower load times are better.</div>';
    if (seen.psi) fillRings(animate);
  }
  function fillRings(animate) {
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      all('.fg', $('psiBody')).forEach(function (c) { c.style.strokeDashoffset = c.dataset.off; });
      all('.num', $('psiBody')).forEach(function (n) { var to = +n.dataset.to; if (animate) tween(n, 0, to, function (v) { n.textContent = Math.round(v); }, 1300); else n.textContent = to; });
    }); });
  }
  $('psiSeg').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b || b.dataset.dev === dev) return; dev = b.dataset.dev; renderPsi(true); });
  var lastFocus;
  $('psiBody').addEventListener('click', function (e) {
    var b = e.target.closest('.proof[data-shot]'); if (!b) return;
    lastFocus = b; $('lbImg').src = b.dataset.shot; $('lbImg').alt = 'PageSpeed report, ' + b.dataset.cap.toLowerCase() + ' my work';
    $('lbCap').textContent = b.dataset.cap + ' my work · ' + STORES[cur].name + ' · ' + (dev === 'mobile' ? 'Mobile' : 'Desktop') + ' PageSpeed';
    $('lb').classList.add('is-open'); $('lbClose').focus();
  });
  function closeLb() { if (!$('lb').classList.contains('is-open')) return; $('lb').classList.remove('is-open'); if (lastFocus) lastFocus.focus(); }
  $('lbClose').addEventListener('click', closeLb);
  $('lb').addEventListener('click', function (e) { if (e.target === $('lb') || e.target.tagName === 'FIGURE') closeLb(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLb(); });

  // ---------- Trend chart ----------
  var CW, CH, L, R = 16, T = 34, B = 34, px = [], py = [], TR;
  function renderChart() {
    TR = STORES[cur].trend;
    var ok = TR && TR.values && TR.values.length > 2;
    show($('trendCard'), !!ok); if (!ok) return;
    var wk = TR.values.map(Number), n = wk.length, live = Math.min(Math.max(+TR.liveAfter || Math.floor(n / 2), 1), n - 1), suf = TR.suffix || '';
    var labels = TR.labels && TR.labels.length === n ? TR.labels : wk.map(function (_, i) { return 'W' + (i + 1); });
    $('trendTitle').textContent = TR.label || 'Week by week';
    $('trendSub').textContent = 'My changes went live after ' + labels[live - 1] + '. Hover or tap the line.';
    var svg = $('chart'), narrow = $('chartWrap').clientWidth < 520;
    CW = narrow ? 400 : 760; CH = narrow ? 250 : 300; L = narrow ? 40 : 48;
    svg.setAttribute('viewBox', '0 0 ' + CW + ' ' + CH); svg.setAttribute('aria-label', TR.label || 'Trend');
    var top = Math.max.apply(null, wk), step = Math.pow(10, Math.floor(Math.log10(top || 1))); if (top / step < 3) step /= 2; if (top / step > 6) step *= 2;
    var max = Math.ceil(top * 1.12 / step) * step, fs = narrow ? 13 : 12, sdec = step < 1 ? 1 : 0;
    var x = function (i) { return L + i * (CW - L - R) / (n - 1); }, y = function (v) { return T + (1 - v / max) * (CH - T - B); };
    px = wk.map(function (_, i) { return x(i); }); py = wk.map(y);
    var mean = function (a) { return a.reduce(function (p, c) { return p + c; }, 0) / a.length; }, mb = mean(wk.slice(0, live)), ma = mean(wk.slice(live));
    var nd = Math.max(sdec, wk.some(function (v) { return v % 1; }) ? 2 : 0), f = function (v) { return (nd ? v.toFixed(nd) : fmt(Math.round(v))) + suf; };
    var g = '<defs><linearGradient id="croAg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="croAf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#22C55E" stop-opacity=".07"/><stop offset="1" stop-color="#22C55E" stop-opacity="0"/></linearGradient></defs>';
    for (var v = 0; v <= max + 1e-9; v += step) g += '<line x1="' + L + '" x2="' + (CW - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#1E1E1E"/><text x="' + (L - 10) + '" y="' + (y(v) + 4) + '" fill="#6E6E6E" font-size="' + fs + '" text-anchor="end" font-family="JetBrains Mono">' + (+v.toFixed(sdec)) + suf + '</text>';
    var every = n > 10 ? Math.ceil(n / (narrow ? 6 : 10)) : 1;
    labels.forEach(function (lb, i) { if (i % every === 0 || i === n - 1) g += '<text x="' + x(i) + '" y="' + (CH - 10) + '" fill="#6E6E6E" font-size="' + fs + '" text-anchor="middle" font-family="JetBrains Mono">' + esc(lb) + '</text>'; });
    var mk = (x(live - 1) + x(live)) / 2;
    g += '<rect x="' + mk + '" y="' + T + '" width="' + (CW - R - mk) + '" height="' + (CH - T - B) + '" fill="url(#croAf)"/>';
    g += '<line x1="' + L + '" x2="' + mk + '" y1="' + y(mb) + '" y2="' + y(mb) + '" stroke="#6A6A6A" stroke-dasharray="2 4"/><text x="' + (L + 6) + '" y="' + (y(mb) - 8) + '" fill="#8C8C8C" font-size="' + (fs - 1) + '" font-family="Inter">avg ' + f(mb) + '</text>';
    g += '<line x1="' + mk + '" x2="' + (CW - R) + '" y1="' + y(ma) + '" y2="' + y(ma) + '" stroke="#4ADE80" stroke-opacity=".5" stroke-dasharray="2 4"/><text x="' + (mk + 8) + '" y="' + (y(ma) - 8) + '" fill="#4ADE80" font-size="' + (fs - 1) + '" font-family="Inter">avg ' + f(ma) + '</text>';
    g += '<line x1="' + mk + '" x2="' + mk + '" y1="' + T + '" y2="' + (CH - B) + '" stroke="#fff" stroke-dasharray="4 5" opacity=".5"/>';
    g += '<rect x="' + (mk - 52) + '" y="' + (T - 30) + '" width="104" height="24" rx="12" fill="#fff"/><text x="' + mk + '" y="' + (T - 14) + '" text-anchor="middle" font-size="11.5" font-weight="600" fill="#000" font-family="Inter">My work starts</text>';
    var pts = function (a, o) { return a.map(function (v, i) { return x(i + o) + ',' + y(v); }); };
    g += '<path d="M' + x(live - 1) + ',' + (CH - B) + ' L' + pts(wk.slice(live - 1), live - 1).join(' L') + ' L' + x(n - 1) + ',' + (CH - B) + ' Z" fill="url(#croAg)"/>';
    g += '<polyline points="' + pts(wk.slice(0, live), 0).join(' ') + '" fill="none" stroke="#6A6A6A" stroke-width="2.5" stroke-dasharray="5 6"/>';
    g += '<polyline class="line-a" points="' + pts(wk.slice(live - 1), live - 1).join(' ') + '" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>';
    g += '<line id="croHl" x1="0" x2="0" y1="' + T + '" y2="' + (CH - B) + '" stroke="#fff" stroke-opacity="0"/>';
    wk.forEach(function (v, i) { var b4 = i < live; g += '<circle class="pt" data-i="' + i + '" cx="' + x(i) + '" cy="' + y(v) + '" r="' + (b4 ? 4 : 5) + '" fill="' + (b4 ? '#0A0A0A' : '#fff') + '" stroke="' + (b4 ? '#6A6A6A' : '#fff') + '" stroke-width="2"/>'; });
    g += '<rect id="croHit" x="' + (L - 10) + '" y="0" width="' + (CW - L - R + 20) + '" height="' + CH + '" fill="transparent" style="cursor:crosshair"/>';
    svg.innerHTML = g;
    all('.line-a', svg).forEach(function (p) { p.style.setProperty('--len', Math.ceil(p.getTotalLength())); });
    TR._f = f; TR._live = live; TR._labels = labels;
    showTip(n - 1, true);
    var hit = $('croHit');
    var move = function (e) { var r = svg.getBoundingClientRect(), mx = (e.clientX - r.left) / r.width * CW, best = 0; px.forEach(function (p, i) { if (Math.abs(p - mx) < Math.abs(px[best] - mx)) best = i; }); showTip(best, false); };
    hit.addEventListener('pointermove', move);
    hit.addEventListener('pointerdown', move); // phones: tap a point to read it
    hit.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') showTip(n - 1, true); });
  }
  function showTip(i, resting) {
    var wk = TR.values, svg = $('chart'), tip = $('ctip'), v = +wk[i], k = svg.getBoundingClientRect().width / CW || 1, live = TR._live;
    all('.pt', svg).forEach(function (c) { var j = +c.dataset.i; c.setAttribute('r', j === i && !resting ? 7 : (j < live ? 4 : 5)); });
    var hl = $('croHl'); hl.setAttribute('x1', px[i]); hl.setAttribute('x2', px[i]); hl.setAttribute('stroke-opacity', resting ? 0 : .25);
    var lift = +wk[0] ? v / wk[0] : 0;
    tip.innerHTML = TR._f(v) + (i >= live && lift > 1 ? '<em>↑' + lift.toFixed(1) + '×</em>' : '') + (resting ? '' : '<small>' + esc(TR._labels[i]) + ' · ' + (i < live ? 'before my work' : 'after my work') + '</small>');
    var w = tip.offsetWidth || 120, wrapW = $('chartWrap').clientWidth;
    tip.style.left = Math.max(w / 2, Math.min(wrapW - w / 2, px[i] * k)) + 'px'; tip.style.top = (py[i] * k) + 'px';
    tip.classList.toggle('show', !!seen.chart || !resting);
  }

  // ---------- Funnel ----------
  function renderFunnel() {
    var fn = (STORES[cur].funnel || []).filter(function (p) { return p && p[0]; });
    show($('funnelCard'), fn.length > 1); if (fn.length < 2) return;
    var max = Math.max.apply(null, fn.map(function (p) { return Math.max(+p[1], +p[2]); })) || 1;
    $('funnel').innerHTML = fn.map(function (p, i) {
      var keep = i ? 'Kept ' + Math.round(p[1] / fn[i - 1][1] * 100) + '% of the step before → <span class="up">' + Math.round(p[2] / fn[i - 1][2] * 100) + '% now</span>' : (p[2] > p[1] ? '<span class="up">+' + fmt(p[2] - p[1]) + '</span> more people at this step' : '');
      return '<div class="fstep"><div class="fl"><span>' + esc(p[0]) + '</span><span><s>' + fmt(p[1]) + '</s><b>' + fmt(p[2]) + '</b></span></div>' +
        '<span class="track"><i class="b" data-w="' + Math.max(.02, p[1] / max) + '"></i><i class="a" data-w="' + Math.max(.02, p[2] / max) + '"></i></span>' + (keep ? '<span class="keep">' + keep + '</span>' : '') + '</div>';
    }).join('');
    var last = fn[fn.length - 1];
    $('funnel').insertAdjacentHTML('beforeend', '<div class="fsum"><span>' + esc(last[0]) + ' per 10,000 visitors</span><b>' + fmt(last[1]) + ' → ' + fmt(last[2]) + '</b></div>');
    if (seen.funnel) grow($('funnel'));
  }

  // ---------- Fixes ----------
  function renderFixes() {
    var s = STORES[cur], fx = (s.fixes || []).filter(function (f) { return f && f[0]; });
    show($('fixCard'), fx.length > 0); $('rowFix').classList.toggle('solo', !fx.length);
    $('fixSub').textContent = fx.length + (fx.length === 1 ? ' change' : ' changes') + (s.days ? ', shipped in ' + s.days + ' days' : '');
    $('flist').innerHTML = fx.map(function (f, i) { return '<div class="fix"><span class="n">' + (i + 1) + '</span><div><b>' + esc(f[0]) + '</b>' + (f[1] ? '<span>' + esc(f[1]) + '</span>' : '') + (f[2] ? '<div class="r">' + esc(f[2]) + '</div>' : '') + '</div></div>'; }).join('');
  }

  function render() {
    var s = STORES[cur];
    renderMeta(); renderStrip(); renderScore(!!seen.score); renderCompare(); renderImpact(!!seen.impact); renderKpis(!!seen.kpis); renderPsi(!!seen.psi);
    renderChart(); renderFunnel(); renderFixes();
    var showT = $('trendCard').style.display !== 'none', showF = $('funnelCard').style.display !== 'none';
    show($('rowChart'), showT || showF); $('rowChart').classList.toggle('solo', !(showT && showF));
    if (seen.chart) all('#cro .line-a').forEach(function (p) { p.style.animation = 'none'; p.getBBox(); p.style.animation = ''; });
    $('foot').innerHTML = s.sample ? INFO + '<span>Figures shown are illustrative.</span>' : INFO + '<span>Numbers recorded ' + (s.period ? 'during my project (' + esc(s.period) + ')' : 'at the end of my project') + '. They show the store as I handed it over; the brand may have changed things since.' + (s.sample ? ' <b style="color:var(--soft)">Some numbers are still sample data.</b>' : '') + '</span>';
    watchNew();
  }

  // ---------- Reveal on scroll ----------
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (en) {
      if (!en.isIntersecting) return;
      var el = en.target; el.classList.add('in'); io.unobserve(el);
      if (el.id === 'score' && !seen.score) { seen.score = 1; renderScore(true); grow($('subs')); }
      if (el.id === 'compare') setTimeout(hint, 600);
      if (el.id === 'impact' && !seen.impact) { seen.impact = 1; renderImpact(true); }
      if (el.classList.contains('kpi') && !seen.kpis) { seen.kpis = 1; renderKpis(true); all('.kpi', $('kpis')).forEach(function (k) { k.classList.add('in'); }); }
      if (el.id === 'psi' && !seen.psi) { seen.psi = 1; fillRings(true); }
      if (el.id === 'trendCard' && !seen.chart) { seen.chart = 1; if (TR && TR._f) showTip(TR.values.length - 1, true); }
      if (el.id === 'funnelCard' && !seen.funnel) { seen.funnel = 1; grow($('funnel')); }
    });
  }, { threshold: .12 });
  function watchNew() { all('#cro .c-rv:not(.in)').forEach(function (el) { io.observe(el); }); }

  $('cro').addEventListener('pointermove', function (e) {
    all('#cro .c-card').forEach(function (c) { var r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); });
  });
  all('#cro .c-btn:not(.g)').forEach(function (b) {
    if (reduced) return;
    b.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse') return; var r = b.getBoundingClientRect(); b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * .15) + 'px,' + ((e.clientY - r.top - r.height / 2) * .25) + 'px)'; });
    b.addEventListener('pointerleave', function () { b.style.transform = ''; });
  });

  // ================= Portfolio: card strips + full-screen panel =================
  var sheet = $('croSheet'), sheetLast = null, keyOf = function (s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); };
  function storeIndex(name) { var k = keyOf(name); return STORES.findIndex(function (s) { return keyOf(s.name) === k; }); }
  function openSheet(i, from) {
    if (i < 0 || !sheet) return false;
    sheetLast = from || document.activeElement;
    if (filter !== 'all') { var fa = document.querySelector('.fbtn[data-f="all"]'); if (fa) fa.click(); }
    sheet.hidden = false; document.body.classList.add('locked'); $('croScroll').scrollTop = 0;
    requestAnimationFrame(function () {
      sheet.classList.add('is-shown');
      if (i !== cur) select(i); else render();
      movePill(); $('croX').focus({ preventScroll: true });
    });
    return true;
  }
  function closeSheet() {
    if (!sheet || sheet.hidden) return;
    sheet.classList.remove('is-shown');
    setTimeout(function () { sheet.hidden = true; if (!document.querySelector('.overlay.open')) document.body.classList.remove('locked'); if (sheetLast && sheetLast.focus) sheetLast.focus({ preventScroll: true }); }, reduced ? 0 : 320);
  }
  window.CRO_OPEN = function (name, from) { return openSheet(storeIndex(name), from); };
  $('croX').addEventListener('click', closeSheet);
  sheet.addEventListener('click', function (e) { if (e.target === sheet || e.target === $('croScroll')) closeSheet(); });
  document.addEventListener('keydown', function (e) {
    if (sheet.hidden) return;
    if (e.key === 'Escape') { if ($('lb').classList.contains('is-open')) return; e.stopPropagation(); closeSheet(); }
    if (e.key === 'Tab') { // keep focus inside the panel
      var f = Array.prototype.filter.call(sheet.querySelectorAll('button, a[href], input, [tabindex]:not([tabindex="-1"])'), function (el) { return el.offsetParent !== null; });
      if (!f.length) return; var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }, true);

  // CRO results section: one card per brand in cro-data.js, as wide as the store cards
  function domain(u) { return String(u || '').replace(/^https?:\/\/(www\.)?/, '').replace(/\/.*$/, ''); }
  function shortLabel(l) { return String(l).replace(/ from every 10,000 visitors/i, ' / 10k visitors'); }
  function resultCard(s, i) {
    var sc = s.score || {}, hasScore = has(sc.before) && has(sc.after), d = domain(s.url);
    var ms = (s.metrics || []).filter(function (m) { return has(m.before) && has(m.after) && +m.before; });
    var hi = ms.filter(function (m) { return m.highlight; }); if (!hi.length) hi = ms; hi = hi.slice(0, 3);
    return '<article class="crx-card" style="--d:' + (i * 0.08) + 's" aria-label="' + esc(s.name) + ' CRO result"><div class="crx-in">' +
      '<div class="crx-top"><h3>' + esc(s.name) + '</h3>' +
        (s.role === 'cro' ? '<span class="crx-role cro-only">CRO only</span>' : '<span class="crx-role">Built + CRO by me</span>') +
        '</div>' +
      (s.summary ? '<p class="crx-sum">' + esc(s.summary) + '</p>' : '') +
      (hasScore ? '<div class="crx-score"><div class="lab"><span>Shopify CRO score</span>' + (s.niche ? '<span>' + esc(s.niche) + '</span>' : '') + '</div>' +
        '<div class="crx-nums"><s>' + esc(sc.before) + '</s><span class="to" aria-hidden="true">→</span><b data-to="' + (+sc.after) + '">' + esc(sc.after) + '</b>' +
        '<span class="crx-pill">↑ +' + (sc.after - sc.before) + ' pts</span></div>' +
        '<div class="crx-bars" aria-hidden="true"><div class="b">Before<span><i data-w="' + (sc.before / 100) + '"></i></span></div><div class="a">After<span><i data-w="' + (sc.after / 100) + '"></i></span></div></div></div>' : '') +
      (hi.length ? '<div class="crx-kpis">' + hi.map(function (m) {
        var c = change(m);
        return '<div class="crx-kpi"><div class="k">' + esc(shortLabel(m.label)) + '</div><div class="v"><s>' + esc(val(m, m.before)) + '</s><b>' + esc(val(m, m.after)) + '</b></div><span class="crx-pill' + (c.good ? '' : ' bad') + '">' + esc(c.t) + '</span></div>';
      }).join('') + '</div>' : '') +
      '<div class="crx-acts">' +
        (s.url ? '<a class="btn btn-white" href="' + esc(s.url) + '" target="_blank" rel="noopener" aria-label="Visit ' + esc(d) + ' (opens in a new tab)">Visit website ' + EXT + '</a>' : '') +
        '<button class="btn btn-glass crx-more" type="button" data-crx-open="' + i + '">Full case study ' + ARROW + '</button>' +
      '</div>' +
      (s.sample ? '<p class="crx-note">Illustrative figures</p>' : '') +
    '</div></article>';
  }
  var crxList = $('crxList');
  if (crxList) {
    crxList.innerHTML = STORES.map(resultCard).join('');
    var crxIO = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; var c = e.target; crxIO.unobserve(c); c.classList.add('in');
        all('[data-w]', c).forEach(function (el) { setTimeout(function () { el.style.transform = 'scaleX(' + el.dataset.w + ')'; }, 300); });
        var b = c.querySelector('.crx-nums b[data-to]'); if (b) tween(b, 0, +b.dataset.to, function (v) { b.textContent = Math.round(v); }, 1400);
      });
    }, { threshold: .25 }) : null;
    all('.crx-card', crxList).forEach(function (c) {
      if (crxIO && !reduced) crxIO.observe(c); else { c.classList.add('in'); all('[data-w]', c).forEach(function (el) { el.style.transform = 'scaleX(' + el.dataset.w + ')'; }); }
      if (!reduced) c.addEventListener('pointermove', function (e) { var r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); });
    });
    crxList.addEventListener('click', function (e) { var b = e.target.closest('[data-crx-open]'); if (b) openSheet(+b.dataset.crxOpen, b); });
    if ($('crxNav') && STORES.length > 1) $('crxNav').hidden = false;
  }


  // ---------- Scroll animations: chart rises, numbers count up, replay on every open ----------
  (function () {
    var done = {};
    function num(t) { return parseFloat(String(t).replace(/[^0-9.\-]/g, '')) || 0; }
    function dec(t) { var m = String(t).match(/\.(\d+)/); return m ? m[1].length : 0; }
    function countText(el, from, to) {
      var tpl = el.dataset.tpl || (el.dataset.tpl = el.textContent), d = dec(tpl), comma = /\d,\d/.test(tpl);
      var lead = tpl.match(/^[^0-9]*/)[0], tail = tpl.match(/[^0-9.,]*$/)[0];
      tween(el, from, to, function (v) {
        var s = d ? v.toFixed(d) : String(Math.round(v));
        if (comma) s = Number(s).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
        el.textContent = lead + s + tail;
      }, 1500);
    }
    function decorateChart() {
      var svg = $('chart'); if (!svg) return;
      var area = svg.querySelector('path[fill="url(#croAg)"]'); if (area) area.classList.add('area-a');
      all('.pt', svg).forEach(function (c) { c.style.setProperty('--i', c.dataset.i); });
      if (done.chart) svg.classList.add('drawn');
    }
    function funnelZero() { if (done.funnel) return; all('.fl b, .fsum b', $('funnel')).forEach(function (b) { b.dataset.tpl = b.textContent; b.textContent = b.textContent.replace(/[0-9][0-9,.]*/g, '0'); }); }
    function funnelCount() {
      all('.fl b', $('funnel')).forEach(function (b) { countText(b, 0, num(b.dataset.tpl)); });
      all('.fsum b', $('funnel')).forEach(function (b) {
        var p = b.dataset.tpl.split('→'), A = num(p[0]), B = num(p[1]);
        tween(b, 0, 1, function (k) { b.textContent = fmt(Math.round(A * k)) + ' → ' + fmt(Math.round(B * k)); }, 1500);
      });
    }
    function vitalsSet(count) {
      all('.vital', $('psiBody')).forEach(function (v) {
        var s = v.querySelector('.ba s'), b = v.querySelector('.ba b'); if (!b) return;
        b.dataset.tpl = b.dataset.tpl || b.textContent;
        var from = s ? num(s.textContent) : 0, to = num(b.dataset.tpl);
        if (count) countText(b, from, to); else b.textContent = s ? s.textContent : b.dataset.tpl;
      });
    }
    function tipCount() {
      var tip = $('ctip'); if (!tip || !TR || !TR._f || !tip.firstChild || tip.firstChild.nodeType !== 3) return;
      var to = +TR.values[TR.values.length - 1], node = tip.firstChild;
      tween(tip, 0, to, function (v) { node.nodeValue = TR._f(v); }, 1600);
    }
    var _chart = renderChart; renderChart = function () { _chart.apply(this, arguments); decorateChart(); };
    var _fun = renderFunnel; renderFunnel = function () { _fun.apply(this, arguments); funnelZero(); };
    var _fill = fillRings; fillRings = function (a) { if (done.psi) _fill(a); };
    var _psi = renderPsi; renderPsi = function (a) { _psi.apply(this, arguments); if (done.psi) vitalsSet(!!a); else { vitalsSet(false); all('.num', $('psiBody')).forEach(function (n) { n.textContent = 0; }); all('.fg', $('psiBody')).forEach(function (c) { c.style.strokeDashoffset = ''; }); } };

    var io2 = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = en.target.id || (en.target.classList.contains('psi-grid') ? 'psi' : ''); io2.unobserve(en.target);
        if (id === 'trendCard' && !done.chart) { done.chart = 1; $('chart').classList.add('drawn'); setTimeout(tipCount, 250); }
        if (id === 'funnelCard' && !done.funnel) { done.funnel = 1; funnelCount(); }
        if (id === 'psi' && !done.psi) { done.psi = 1; _fill(true); vitalsSet(true); }
      });
    }, { threshold: .4, rootMargin: '0px 0px -12% 0px' });
    function watch2() {
      if ($('trendCard') && !done.chart) io2.observe($('trendCard'));
      if ($('funnelCard') && !done.funnel) io2.observe($('funnelCard'));
      var g = $('psiBody') && $('psiBody').querySelector('.psi-grid'); if (g && !done.psi) io2.observe(g);
    }

    // Every time the panel opens, reset so the client sees the animations again
    var sh = $('croSheet');
    if (sh) new MutationObserver(function () {
      if (sh.hidden) return;
      done = {};
      Object.keys(seen).forEach(function (k) { seen[k] = 0; });
      all('#cro .c-rv.in').forEach(function (el) { el.classList.remove('in'); });
      var svg = $('chart'); if (svg) svg.classList.remove('drawn');
      setTimeout(watch2, 700);
    }).observe(sh, { attributes: true, attributeFilter: ['hidden'] });
    watch2();
  })();

  // Store popup: "See the CRO case study" button for brands that have one
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-p]') || !$('mActs')) return;
    setTimeout(function () {
      if (storeIndex($('mTitle') && $('mTitle').textContent) < 0 || $('mActs').querySelector('[data-cro]')) return;
      $('mActs').insertAdjacentHTML('beforeend', '<button class="btn btn-dark" type="button" data-cro>See the CRO case study</button>');
    }, 0);
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cro]'); if (!b) return;
    var t = $('mTitle').textContent, close = $('mClose'); if (close) close.click();
    setTimeout(function () { window.CRO_OPEN(t); }, 120);
  });

  buildTabs(); render(); requestAnimationFrame(movePill);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(movePill);
  var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { renderChart(); movePill(); }, 150); });
})();
