/* ============ 新教育++ · 动效层 ============
   只负责“观感”，不改动任何数据逻辑：
   页面转场 / 列表错峰入场 / 数字滚动 / 进度条与圆环生长 / 图表描线 / 底栏玻璃滑块。
   app.js 每次 render() 之后调用 Motion.onRender()；底栏在 boot 时调用 Motion.bindTabbar()。 */
(function () {
  'use strict';

  var reduce = false;
  try { reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { }

  var NUM_SEL = ['.hero-score b', '.rh-score b', '.st b', '.sg b', '.ex-score b', '.hwc-right b',
    '.sh-score b', '.hw-big b', '.r-right b', '.gr-big b', '.rh-side b', '.pt-main b'].join(',');
  var STAGGER_SEL = ['.hd', '.sec-h', '.card', '.row', '.hero', '.rpt-hero', '.st', '.sg', '.sub-row',
    '.qc', '.hwc', '.mini-trend', '.diag-entry', '.tool-row', '.empty', '.more'].join(',');
  var TAB_ORDER = ['home', 'exams', 'hw', 'me'];

  /* ---------- 转场方向 ---------- */
  function depthOf(k) {
    if (!k) return -1;
    if (k === 'login') return 0;
    if (k.indexOf('tab:') === 0) return 1;
    if (k.indexOf('exam:') === 0 || k.indexOf('hw:') === 0) return 2;
    return 3;
  }
  function dirOf(key, prev) {
    if (!prev) return 'boot';
    if (key === 'login') return 'fade';
    if (prev === 'login') return 'rise';
    var a = depthOf(prev), b = depthOf(key);
    if (a === 1 && b === 1) {
      var ia = TAB_ORDER.indexOf(prev.slice(4)), ib = TAB_ORDER.indexOf(key.slice(4));
      if (ia >= 0 && ib >= 0 && ia !== ib) return ib > ia ? 'tabR' : 'tabL';
      return 'tab';
    }
    if (b > a) return b === 3 ? 'sheet' : 'push';
    if (b < a) return 'pop';
    return 'fade';
  }

  /* ---------- 错峰：给入场元素写入 --i ---------- */
  function stagger(root) {
    var els = root.querySelectorAll(STAGGER_SEL), n = 0;
    for (var i = 0; i < els.length; i++) {
      if (els[i].closest && els[i].closest('.viewer')) continue;
      els[i].style.setProperty('--i', Math.min(n++, 14));
    }
  }

  /* ---------- 数字滚动 ---------- */
  function animateValue(el, pre, suf, target, dec, dur) {
    var t0 = 0;
    function step(now) {
      if (!t0) t0 = now;
      var p = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(1 - p, 4);
      el.textContent = pre + (target * e).toFixed(dec) + suf;
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = pre + target.toFixed(dec) + suf;
    }
    el.textContent = pre + (0).toFixed(dec) + suf;
    requestAnimationFrame(step);
  }
  function countUp(root) {
    var els = root.querySelectorAll(NUM_SEL);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.children && el.children.length) continue;          // 带单位子元素的数字不动，避免破坏结构
      if (el.closest && el.closest('.viewer')) continue;
      var txt = el.textContent || '';
      var m = /^(\D*)(-?\d+(?:\.\d+)?)([\s\S]*)$/.exec(txt);
      if (!m) continue;
      var target = parseFloat(m[2]);
      if (!isFinite(target) || target <= 0) continue;
      if (m[1].length + m[3].length > 4) continue;
      var dec = (m[2].split('.')[1] || '').length;
      animateValue(el, m[1], m[3], target, dec, 620 + Math.min(480, Math.abs(target) * 4));
    }
  }

  /* ---------- 图表描线 ---------- */
  function prepCharts(root, animate) {
    if (!animate) return;
    var svgs = root.querySelectorAll('.trend-card svg, .mini-trend svg');
    for (var i = 0; i < svgs.length; i++) {
      var s = svgs[i], j;
      var lines = s.querySelectorAll('path[fill="none"]');
      for (j = 0; j < lines.length; j++) { lines[j].setAttribute('pathLength', '1'); lines[j].classList.add('mv-draw'); }
      var areas = s.querySelectorAll('path[fill^="url"]');
      for (j = 0; j < areas.length; j++) areas[j].classList.add('mv-area');
      var dots = s.querySelectorAll('circle');
      for (j = 0; j < dots.length; j++) { dots[j].classList.add('mv-dot'); dots[j].style.setProperty('--i', j); }
      s.classList.add('mv-svg');
    }
  }

  /* ---------- 顶部返回栏：滚动后出现分隔线 ---------- */
  function topbar(root) {
    var tb = root.querySelector('.topbar');
    if (tb) tb.classList.toggle('scrolled', window.scrollY > 6);
  }

  /* ---------- 底栏玻璃滑块 ---------- */
  function currentTab(el) { var b = el.querySelector('.tab.on'); return b ? b.getAttribute('data-tab') : ''; }
  function pop(el, name) {
    var b = el.querySelector('.tab[data-tab="' + name + '"]');
    if (!b) return;
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    setTimeout(function () { b.classList.remove('pop'); }, 620);
  }
  function placeIndicator(el, name, animate) {
    var inner = el.querySelector('.tabbar-in'), ind = el.querySelector('.tab-ind');
    if (!inner || !ind || !name) return;
    var btn = inner.querySelector('.tab[data-tab="' + name + '"]');
    if (!btn) return;
    var instant = !animate || reduce;
    if (instant) ind.style.transition = 'none';
    ind.style.width = (btn.offsetWidth - 12) + 'px';
    ind.style.transform = 'translate3d(' + (btn.offsetLeft + 6) + 'px,0,0)';
    if (instant) { void ind.offsetWidth; ind.style.transition = ''; }
    if (animate && el.__mvCur && el.__mvCur !== name) pop(el, name);
    el.__mvCur = name;
  }
  function bindTabbar(el, onSwitch) {
    var inner = el.querySelector('.tabbar-in'), ind = el.querySelector('.tab-ind');
    if (!inner || !ind || inner.__mvBound) return;
    inner.__mvBound = true;
    var st = { down: false, moved: false, x0: 0, pid: null, w: 0, suppress: false };
    function tabs() { return inner.querySelectorAll('.tab'); }
    function idxAt(x) {
      var bs = tabs(), i, near = 0, nd = Infinity;
      for (i = 0; i < bs.length; i++) {
        var r = bs[i].getBoundingClientRect();
        if (x >= r.left && x <= r.right) return i;
        var d = Math.abs(x - (r.left + r.width / 2));
        if (d < nd) { nd = d; near = i; }
      }
      return near;
    }
    function markNear(i) { var bs = tabs(); for (var k = 0; k < bs.length; k++) bs[k].classList.toggle('near', k === i); }
    // 注意：不能用 setPointerCapture——指针捕获会把随后的 click 目标改写成捕获元素，导致按钮点击失效。
    // 改为在 window 上监听移动/抬起（触摸本身有隐式捕获，鼠标移出底栏也能继续跟手）。
    function onMove(e) {
      if (!st.down || e.pointerId !== st.pid) return;
      if (!st.moved) {
        if (Math.abs(e.clientX - st.x0) < 10) return;
        st.moved = true; inner.classList.add('dragging');
      }
      var r = inner.getBoundingClientRect();
      var x = Math.max(0, Math.min(r.width - st.w, e.clientX - r.left - st.w / 2));
      ind.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0) scale(1.1)';
      markNear(idxAt(e.clientX));
      if (e.cancelable) e.preventDefault();
    }
    function unbind() {
      window.removeEventListener('pointermove', onMove, true);
      window.removeEventListener('pointerup', onUp, true);
      window.removeEventListener('pointercancel', onCancel, true);
    }
    function finish(e, cancel) {
      if (!st.down || e.pointerId !== st.pid) return;
      st.down = false;
      unbind();
      ind.classList.remove('lift');
      var moved = st.moved, name = '';
      if (moved && !cancel) name = tabs()[idxAt(e.clientX)].getAttribute('data-tab');
      markNear(-1);
      inner.classList.remove('dragging');
      if (!moved) return;
      st.suppress = true;
      setTimeout(function () { st.suppress = false; }, 380);
      var cur = currentTab(el);
      if (name && name !== cur) {
        placeIndicator(el, name, true);
        if (onSwitch) onSwitch(name);
      } else {
        placeIndicator(el, cur, true);
      }
    }
    function onUp(e) { finish(e, false); }
    function onCancel(e) { finish(e, true); }
    inner.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (st.down) return;
      st.down = true; st.moved = false; st.x0 = e.clientX; st.pid = e.pointerId;
      st.w = ind.offsetWidth;
      ind.classList.add('lift');
      window.addEventListener('pointermove', onMove, true);
      window.addEventListener('pointerup', onUp, true);
      window.addEventListener('pointercancel', onCancel, true);
    });
    inner.addEventListener('click', function (e) {
      if (st.suppress) { st.suppress = false; e.stopPropagation(); e.preventDefault(); }
    }, true);
  }

  /* ---------- 对外接口 ---------- */
  function onRender(app, o) {
    var dir = '';
    if (o.viewer) dir = '';
    else if (!o.same) dir = dirOf(o.key, o.prevKey);
    else if (o.sub !== o.prevSub) dir = 'soft';
    else if (o.fromSkel) dir = 'data';
    var anim = !!dir && !reduce;
    if (anim) { app.setAttribute('data-mv', dir); app.classList.add('mv-in'); }
    else { app.removeAttribute('data-mv'); app.classList.remove('mv-in'); }
    if (dir && dir !== 'soft') stagger(app); // 页内切换只做淡入，不重播整页错峰
    prepCharts(app, anim);
    if (anim) countUp(app);
    topbar(app);
  }
  function init() {
    window.addEventListener('scroll', function () {
      var tb = document.querySelector('#app .topbar');
      if (tb) tb.classList.toggle('scrolled', window.scrollY > 6);
    }, { passive: true });
    window.addEventListener('resize', function () {
      var el = document.getElementById('tabbar');
      if (el && el.classList.contains('show')) placeIndicator(el, currentTab(el), false);
    });
  }
  window.Motion = { init: init, onRender: onRender, bindTabbar: bindTabbar, placeIndicator: placeIndicator, reduce: reduce };
  init();
})();
