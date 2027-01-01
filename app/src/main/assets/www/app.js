/* ============ 新教育++ · 应用逻辑 ============ */
(function () {
  'use strict';

  /* ---------------- 基础工具 ---------------- */
  var app = document.getElementById('app');
  var toastEl = document.getElementById('toast');

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(v) { if (v === null || v === undefined || v === '') return null; var n = Number(v); return isFinite(n) ? n : null; }
  function fmt(v) {
    if (v === null || v === undefined || v === '') return '--';
    var n = Number(v);
    if (!isFinite(n)) return esc(v);
    return String(Math.round(n * 10) / 10);
  }
  function pct(r) { if (r == null || !isFinite(r)) return '--'; return String(Math.round(r * 1000) / 10) + '%'; }
  function avg(a) { if (!a || !a.length) return null; var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s / a.length; }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function todayStr() { var d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function mdShort(d) { var p = String(d || '').split('-'); if (p.length < 3) return d || ''; return parseInt(p[1], 10) + '/' + parseInt(p[2], 10); }
  function addDays(s, n) {
    var p = String(s || '').split('-');
    if (p.length < 3) return s;
    var d = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
    d.setDate(d.getDate() + n);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  /* 把服务器 / 网络返回的原始报错翻译成一句人话，不直接把「请求失败：xxx」甩给用户 */
  function friendlyMsg(m, fallback) {
    m = String(m || '');
    if (!m) return fallback || '加载失败，请重试';
    if (/网络|超时|连接|空响应|非 ?JSON|无响应|异常|未响应|解析|失败[（(:：]/.test(m)) return fallback || '网络不太顺畅，请重试';
    if (/HTTP ?5\d\d|服务器|502|503|504/.test(m)) return '服务器开小差了，稍后再试';
    if (m.length > 36) return fallback || '加载失败，请重试';
    return m;
  }
  function errCard(msg, act) {
    return '<div class="card empty err"><b>加载失败</b>' + esc(msg) +
      '<button class="err-btn" data-act="' + (act || 'refresh') + '">重试</button></div>';
  }
  var toastTimer = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2000);
  }
  function copyText(t) {
    var ok = false;
    try {
      var ta = document.createElement('textarea');
      ta.value = t; ta.style.position = 'fixed'; ta.style.top = '-999px'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.focus(); ta.select(); ta.setSelectionRange(0, t.length);
      ok = document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (e) { ok = false; }
    if (ok) { toast('已复制：' + t); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).then(function () { toast('已复制：' + t); }, function () { toast('请手动复制：' + t); });
      return;
    }
    toast('请手动复制：' + t);
  }

  /* ---------------- 图标 ---------------- */
  function svg(p) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
  }
  var I = {
    home: svg('<path d="M3.5 10.6 12 3.5l8.5 7.1"/><path d="M5.6 9.3V20h12.8V9.3"/><path d="M9.8 20v-5.4h4.4V20"/>'),
    exam: svg('<path d="M5 20v-8.5"/><path d="M12 20V4.5"/><path d="M19 20v-5.5"/><path d="M3.5 20h17"/>'),
    hw: svg('<path d="M4.5 19.2a2.4 2.4 0 0 1 2.4-2.4H20"/><path d="M6.9 2.8H20v19H6.9a2.4 2.4 0 0 1-2.4-2.4V5.2a2.4 2.4 0 0 1 2.4-2.4z"/>'),
    me: svg('<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c0-4 3.4-6.6 7.5-6.6s7.5 2.6 7.5 6.6"/>'),
    back: svg('<path d="M14.5 5.5 8 12l6.5 6.5"/>'),
    chevR: svg('<path d="M9.5 5.5 16 12l-6.5 6.5"/>'),
    refresh: svg('<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4.5V10h-5.5"/>'),
    eye: svg('<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'),
    eyeOff: svg('<path d="M4 4l16 16"/><path d="M9.9 5.8A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.7 3.6"/><path d="M6.2 7.6A16.6 16.6 0 0 0 2.5 12s3.5 6.5 9.5 6.5a9 9 0 0 0 4-.9"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>'),
    user: svg('<circle cx="12" cy="8" r="4"/><path d="M5 20.5c0-3.6 3.1-6 7-6s7 2.4 7 6"/>'),
    lock: svg('<rect x="4.5" y="10.5" width="15" height="10" rx="3"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>'),
    close: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
    img: svg('<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17.5l5-4.5 4 3.5 3-2.5 4 3.5"/>'),
    spark: svg('<path d="M12 3l1.9 5.3L19 10l-5.1 1.7L12 17l-1.9-5.3L5 10l5.1-1.7z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>'),
    trash: svg('<path d="M4 7h16"/><path d="M9.5 7V4.5h5V7"/><path d="M6.5 7l1 12.5h9l1-12.5"/><path d="M10 11v5M14 11v5"/>'),
    logout: svg('<path d="M10 4.5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h4"/><path d="M15.5 8 19.5 12l-4 4"/><path d="M19.5 12h-10"/>'),
    info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5.6"/><path d="M12 7.5v.2"/>'),
    shield: svg('<path d="M12 3.2 19 6v5.4c0 4.3-2.9 7.6-7 9.4-4.1-1.8-7-5.1-7-9.4V6z"/><path d="M9 12.2l2.1 2.1L15.2 10"/>'),
    search: svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>'),
    down: svg('<path d="M12 4v11"/><path d="M7.5 10.5 12 15l4.5-4.5"/><path d="M4.5 19.5h15"/>'),
    chart: svg('<path d="M4 18 9.5 12l3.5 3.2L20 8"/><path d="M15.5 8H20v4.5"/>'),
    moon: svg('<path d="M20 14.5A8 8 0 0 1 9.5 4a8.2 8.2 0 1 0 10.5 10.5z"/>'),
    bell: svg('<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5"/><path d="M4.5 16.5h15"/><path d="M10 19.5a2.2 2.2 0 0 0 4 0"/>'),
    cal: svg('<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10h16"/><path d="M8.5 3.5v4M15.5 3.5v4"/>'),
    target: svg('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>')
  };
  var LOGO = '<svg viewBox="0 0 108 108" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6470FF"/><stop offset="1" stop-color="#8B5CF6"/></linearGradient></defs><rect width="108" height="108" rx="27" fill="url(#lg)"/><path d="M40 74 40 63M54 74 54 53M68 74 68 43" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M34 47 48 36 58 41 74 28" stroke="#FFD66B" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="74" cy="28" r="4.5" fill="#FFD66B"/></svg>';

  /* ---------------- 原生桥 ---------------- */
  var bridge = (function () {
    var seq = 0, pending = {};
    window.__bridge = function (id, payload) {
      var p = pending[id]; if (!p) return; delete pending[id];
      var obj;
      try { obj = typeof payload === 'string' ? JSON.parse(payload) : payload; } catch (e) { obj = { code: -1, msg: '返回解析失败' }; }
      p.resolve(obj);
    };
    function nat(name, args) {
      return new Promise(function (resolve, reject) {
        if (typeof window.Xjy === 'undefined') { reject(new Error('原生接口不可用')); return; }
        var id = ++seq; pending[id] = { resolve: resolve, reject: reject };
        try { window.Xjy[name].apply(window.Xjy, [id].concat(args || [])); }
        catch (e) { delete pending[id]; reject(e); }
      });
    }
    return {
      login: function (u, p) { return nat('login', [u, p]); },
      call: function (m, path, query, body) { return nat('call', [m, path, query ? JSON.stringify(query) : '', body ? JSON.stringify(body) : '']); },
      image: function (url) { return nat('getImage', [url]); },
      imageData: function (url) { return nat('getImageData', [url]); },
      installApk: function (urls, name) { return nat('installApk', [JSON.stringify(urls || []), name || '']); },
      setFontScale: function (v) { this.fire('setFontScale', [v]); },
      httpGet: function (url) { return nat('httpGet', [url]); },
      relogin: function () { return nat('relogin', []); },
      session: function () { try { return JSON.parse(window.Xjy.session()); } catch (e) { return { loggedIn: false }; } },
      logout: function () { try { window.Xjy.logout(); } catch (e) { } },
      toast: function (m) { try { window.Xjy.toast(m); } catch (e) { } },
      has: function (name) { return !!(window.Xjy && typeof window.Xjy[name] === 'function'); },
      fire: function (name, args) { try { window.Xjy[name].apply(window.Xjy, args || []); } catch (e) { } },
      notify: function (title, text) { return nat('notify', [title, text]); },
      saveImage: function (dataUrl, name, share) { return nat('saveImage', [dataUrl, name, !!share]); },
      shareText: function (text, title) { return nat('shareText', [text, title || '']); },
      setTheme: function (dark) { this.fire('setTheme', [!!dark]); },
      setNotify: function (on) { return nat('setNotify', [!!on]); },
      notifyState: function () { try { return JSON.parse(window.Xjy.notifyState()); } catch (e) { return { granted: false, enabled: false }; } },
      syncSeen: function (json) { this.fire('syncSeen', [json]); },
      saveWidget: function (json) { this.fire('saveWidget', [json]); }
    };
  })();

  /* ---------------- 本地存储 ---------------- */
  var mem = {};
  var K = {
    get: function (k) { try { var v = localStorage.getItem('xjy:' + k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem('xjy:' + k, JSON.stringify(v)); } catch (e) { } },
    del: function (k) { try { localStorage.removeItem('xjy:' + k); } catch (e) { } },
    clearCaches: function () {
      try {
        Object.keys(localStorage).forEach(function (k) { if (k.indexOf('xjy:c:') === 0) localStorage.removeItem(k); });
        Object.keys(localStorage).forEach(function (k) { if (k.indexOf('xjy:rep:') === 0) localStorage.removeItem(k); });
      } catch (e) { }
    },
    clearAll: function () {
      try {
        var keep = localStorage.getItem('xjy:onboarded');
        Object.keys(localStorage).forEach(function (k) { if (k.indexOf('xjy:') === 0) localStorage.removeItem(k); });
        if (keep) localStorage.setItem('xjy:onboarded', keep);
      } catch (e) { }
    }
  };
  function ck(name) { return 'c:' + (S.profile ? S.profile.studentId : 'anon') + ':' + name; }

  /* ---------------- 状态 ---------------- */
  var S = {
    profile: null, year: null, exams: null, hw: null, hwTotal: 0, hwPage: 1, hwLimit: 20,
    tab: 'home', detail: null,
    examSel: '1', examReport: null, examQs: {}, examQErr: {}, examX: {}, examQFilter: 'all',
    hwDetail: null, hwRep: false, hwCls: null, hwQFilter: 'all', filterCourse: 'all', trendMode: 'rate',
    loading: false, viewer: null, logging: false, about: false, aboutOs: false, aboutUpdOpen: false,
    loginU: '', loginP: '', loginErr: '',
    dark: false, examQuery: '', pinned: [], newExams: {}, reports: {}, anaType: {}, yearPick: false,
    analysis: null,
    notifyOn: false, notifyGranted: false,
    reduceMotion: false,
    reportsLoading: false,
    hwQuery: '', hwRange: 'all', fontScale: 1, loadErr: '',
    updInfo: null, updShow: false, updChecking: false, updDl: null,
    sub: null, examRank: {}, examRaw: {}, examSubRaw: {}, clsOpen: {}, lockOn: false, locked: false, lockBuf: '', lockMsg: '', pin: null,
    onboarded: false, onboardStep: 0, onboardAgree: false
  };
  var APP_VER = '2.0.4';
  var APP_CODE = 25;
  var GITHUB_REPO = 'https://github.com/x-zh666/xinjiaoyu-plus';
  var WEAR_REPO = 'https://github.com/x-zh666/xinjiaoyu-wear';
  var OFFICIAL_SITE = 'https://xjyplus.netlify.app/';
  // 多个更新源同时查询，取 versionCode 最大的结果，避免个别 CDN 节点缓存旧清单导致误报“已是最新”
  // jsDelivr 对 @main 分支指针有较长缓存，所以同时查询 GitHub API 和国内可访问的 GitHub 加速镜像（只读取公开的 version.json）
  var UPDATE_URLS = [
    'https://api.github.com/repos/x-zh666/xinjiaoyu-plus/contents/version.json?ref=main',
    'https://ghproxy.net/https://raw.githubusercontent.com/x-zh666/xinjiaoyu-plus/main/version.json',
    'https://gh-proxy.com/https://raw.githubusercontent.com/x-zh666/xinjiaoyu-plus/main/version.json',
    'https://testingcf.jsdelivr.net/gh/x-zh666/xinjiaoyu-plus@main/version.json',
    'https://cdn.jsdelivr.net/gh/x-zh666/xinjiaoyu-plus@main/version.json',
    'https://raw.githubusercontent.com/x-zh666/xinjiaoyu-plus/main/version.json'
  ];
  var UPDATE_APK_BASES = [
    'https://testingcf.jsdelivr.net/gh/x-zh666/xinjiaoyu-plus@main/apk/',
    'https://ghproxy.net/https://raw.githubusercontent.com/x-zh666/xinjiaoyu-plus/main/apk/',
    'https://gh-proxy.com/https://raw.githubusercontent.com/x-zh666/xinjiaoyu-plus/main/apk/',
    'https://cdn.jsdelivr.net/gh/x-zh666/xinjiaoyu-plus@main/apk/',
    'https://raw.githubusercontent.com/x-zh666/xinjiaoyu-plus/main/apk/'
  ];
  var QQ_GROUP = '1141665008';
  var QQ_GROUP_URL = 'https://qun.qq.com/universal-share/share?ac=1&authKey=S%2BaJTT56p2T7jrVezQI223UzVzRyE8EuHfoUJB%2FZMLLMf9mBZbQLeiMM%2Bf07uHWD&busi_data=eyJncm91cENvZGUiOiIxMTQxNjY1MDA4IiwidG9rZW4iOiJLLzVJTkxuM3R5QWo3YjB0aTJndW50TkRGZ2lUcXAvME50cTAvRjBzNE9YcXhMVTBYc09TbjdNc05ua0JuYkVzIiwidWluIjoiMjgzNDI4MTE1MiJ9&data=nEb8YSUgFc-1aLIf5NGZvR5MTqniNtSkubg_VL8X93sNFmw7AWn0ky0PvIUmcQ1ZOX_Jr2Ws4DF2il4jmIo-xQ&svctype=4&tempid=h5_group_info';
  var SUBJECT_ORDER = ['语文', '数学', '英语', '物理', '化学', '生物', '政治', '历史', '地理'];
  var lastViewKey = '';
  var loadSeq = 0;

  /* ---------------- 学科配色 ---------------- */
  var COURSE_COLORS = {
    '语文': '#F0605D', '数学': '#4C7DFF', '英语': '#9B6BFF', '物理': '#12A594', '化学': '#F29B38',
    '生物': '#2FB457', '政治': '#E5484D', '历史': '#B7791F', '地理': '#2E9CCA', '信息技术': '#0EA5E9', '通用技术': '#64748B'
  };
  function colorOf(name) {
    if (COURSE_COLORS[name]) return COURSE_COLORS[name];
    for (var k in COURSE_COLORS) { if (name && String(name).indexOf(k) >= 0) return COURSE_COLORS[k]; }
    return '#5B6CFF';
  }

  /* ---------------- API ---------------- */
  function forceLogout(msg) {
    S.profile = null; S.exams = null; S.hw = null; S.year = null; S.detail = null; S.hwDetail = null; S.hwRep = false; S.hwCls = null; S.viewer = null;
    S.locked = false; S.lockBuf = ''; S.lockMsg = ''; S.pin = null; S.sub = null; S.examRank = {}; S.examRaw = {}; S.examSubRaw = {}; S.clsOpen = {};
    S.tab = 'home'; S.loginP = ''; S.loginErr = msg || ''; S.loginU = K.get('lastUser') || S.loginU || ''; S.about = false;
    S.analysis = null; S.reports = {}; S.anaType = {}; S.yearPick = false; S.newExams = {}; S.viewer = null;
    bridge.logout(); K.del('profile');
    render();
  }
  /* 判断是不是“登录/鉴权出了问题”。strict=true 只认明确的登录失效，用来决定要不要退回登录页 */
  function looksAuth(r, strict) {
    if (!r) return false;
    if (r.code === 401 || r.code === 403 || r.status === 401 || r.status === 403) return true;
    var m = String(r.msg || '').toLowerCase();
    if (/token|登录|未登录|失效|过期|签名|安全码/.test(m)) return true;
    return !strict && /鉴权|授权/.test(m);
  }
  async function api(method, path, query, body) {
    var r;
    try { r = await bridge.call(method, path, query || null, body || null); }
    catch (e) { return { code: -1, msg: '网络不可用：' + (e && e.message ? e.message : e) }; }
    if (looksAuth(r, false)) {
      // 令牌过期（常见于隔了一天才打开 App）：让原生用保存的账号密码重新登录，再重试一次
      var re = null;
      try { re = await bridge.relogin(); } catch (e) { }
      if (re && re.code === 200) {
        try { r = await bridge.call(method, path, query || null, body || null); } catch (e) { }
      }
      if (looksAuth(r, true)) forceLogout('登录已过期，请重新登录');
    }
    return r || { code: -1, msg: '无响应' };
  }

  /* ---------------- 数据整理 ---------------- */
  function profileFromInfo(info) {
    var s = (info && info.school) || {};
    return {
      name: info.realName || info.nickName || info.username || '同学', username: info.username || '',
      schoolId: s.schoolId || '', schoolName: s.schoolName || '', classId: s.classId || '', className: s.className || '',
      gradeId: s.gradeId || '', gradeName: s.gradeName || '', phaseName: s.phaseName || '', provinceName: s.provinceName || '',
      studentId: s.studentId || '', studentCode: s.studentCode || '', schoolYearName: s.schoolYearName || '', roleName: info.roleName || ''
    };
  }
  function normExam(e) {
    var cn = String(e.courseName || '');
    var multi = cn.indexOf(',') >= 0;
    return {
      id: String(e.examId), name: e.examName || '考试', typeName: e.examTypeName || '', date: String(e.examStartTime || '').slice(0, 10),
      courseName: cn, multi: multi, courses: multi ? cn.split(',').length : 1,
      score: num(e.score), total: num(e.totalScore), classAvg: num(e.classAvgScore), classMax: num(e.classMaxScore),
      classRank: num(e.classRank), gradeAvg: num(e.gradeAvgScore), gradeMax: num(e.gradeMaxScore), gradeRank: num(e.gradeRank)
    };
  }
  function normCourse(c) {
    return {
      courseId: String(c.courseId), courseName: c.courseName || '', score: num(c.score), totalScore: num(c.totalScore),
      classAvgScore: num(c.classAvgScore), classMaxScore: num(c.classMaxScore), classMinScore: num(c.classMinScore), classMedian: num(c.classMedianNumber),
      classRank: num(c.classRank), gradeAvgScore: num(c.gradeAvgScore), gradeMaxScore: num(c.gradeMaxScore), gradeMinScore: num(c.gradeMinScore),
      gradeMedian: num(c.gradeMedianNumber), gradeRank: num(c.gradeRank), percentLevel: num(c.percentLevel),
      academicGrade: c.academicGrade || '', tScore: num(c.tScore), subjectScore: num(c.subjectScore), objectScore: num(c.objectScore),
      ordered: num(c.ordered) || 0
    };
  }
  function normReport(arr) {
    var total = null, courses = [];
    for (var i = 0; i < arr.length; i++) {
      var c = arr[i];
      if (String(c.courseId) === '1') total = normCourse(c); else courses.push(normCourse(c));
    }
    courses.sort(function (a, b) { return a.ordered - b.ordered; });
    return { total: total, courses: courses };
  }
  function normExamQ(q) {
    var ans = q.answer; if (ans && String(ans).indexOf('未上传') >= 0) ans = '';
    return {
      order: num(q.questionOrder) || 0, no: q.questionNumber || '', type: q.typeName || q.typeDetailName || '',
      score: num(q.score) || 0, max: num(q.totalScore) || 0, correct: ans || '', mine: q.studentAnswer || '',
      subj: !!q.isSubjective, clsAvg: num(q.classAvgScore), clsMax: num(q.classMaxScore), clsRatio: num(q.classRatio),
      grRatio: num(q.gradeRatio), raw: q.rawScan || '', excellent: (q.excellentAnswer && q.excellentAnswer.rawScan) || '',
      hasContent: !!(q.content && String(q.content).length)
    };
  }
  function normHw(h) {
    return {
      id: String(h.homeworkId), name: h.homeworkName || '作业', course: h.courseName || '', courseId: h.courseId || '',
      date: String(h.createTime || '').slice(0, 10), score: num(h.totalScore), max: num(h.maxScore), clsAvg: num(h.classAvgScore),
      clsRatio: num(h.classAvgScoreRatio) || 0, ratio: num(h.scoreRatio) || 0, show: !!h.showScore, isSetScore: !!h.isSetScore,
      count: h.questionCount || null, raw: String(h.rawScan || '').split(',').filter(Boolean),
      sheet: h.answerSheetId || '', tpl: h.templateId || '', classId: h.classId || '', schoolId: h.schoolId || '', gradeId: h.gradeId || '', schoolYear: h.schoolYear || h.schoolYearName || ''
    };
  }
  function normHwQ(item) {
    var q = item.question || {}, a = item.questionAnswer || {};
    var correct = a.correctAnswer || '', mine = a.answer || '';
    // 部分题型：answer 即学生作答，correctAnswer 是标准答案；若只有一个字段则互为参考
    return {
      order: num(a.ordered) || num(q.ordered) || 0, no: a.questionNumber || q.questionNumber || '', type: a.typeName || q.typeName || '',
      score: num(a.score) || 0, max: num(a.maxScore) || 0, correct: correct, mine: mine, isCorrect: !!a.isCorrect,
      subj: !!a.isSubjective, clsAvg: num(a.classAvgScore), clsRatio: num(a.classRatio), grRatio: num(a.gradeRatio),
      raw: a.rawScan || ''
    };
  }

  /* ---------------- 数据加载 ---------------- */
  function hydrateFromCache() {
    var ysel = K.get(ck('yearSel')); if (ysel) S.yearSel = ysel;
    var y = K.get(ck('year')); if (y) S.year = y;
    if (S.year && S.year.name) S.yearSel = S.year.name;
    var ex = K.get(ck('exams:' + (S.yearSel || ''))); if (ex && ex.data) S.exams = ex.data;
    var hw = K.get(ck('hw1:' + (S.yearSel || ''))); if (hw && hw.data) { S.hw = hw.data.records; S.hwTotal = hw.data.total || S.hw.length; S.hwPage = 1; }
    var pin = K.get(ck('pinned')); S.pinned = Array.isArray(pin) ? pin : [];
  }
  function reportOf(id) {
    var r = S.reports[id];
    if (!r) { var c = K.get(ck('rep:' + id)); if (c && c.data) { r = c.data; S.reports[id] = r; } }
    return r || null;
  }
  /* 拉取所有缺的成绩报告（串行，带进度回调） */
  async function loadReports(list, onTick) {
    var need = (list || []).filter(function (e) { return !reportOf(e.id); });
    if (!need.length) return 0;
    S.reportsLoading = true;
    var ok = 0;
    for (var i = 0; i < need.length; i++) {
      var ex = need[i];
      if (!S.profile) break;
      var r = await api('POST', '/api/v3/server_exam_report/report/student/studentScore', null, { examId: ex.id, studentId: S.profile.studentId });
      if (r.code === 200 && Array.isArray(r.data) && r.data.length) {
        var rep = normReport(r.data); rep.at = Date.now();
        S.reports[ex.id] = rep; K.set(ck('rep:' + ex.id), { at: rep.at, data: rep }); ok++;
      } else {
        S.reports[ex.id] = { total: null, courses: [], err: r.msg || '暂无成绩', empty: true };
      }
      if (onTick) onTick(i + 1, need.length);
    }
    S.reportsLoading = false;
    return need.length - ok;
  }
  async function loadYear(force) {
    if (S.year && !force) return S.year;
    var r = await api('GET', '/api/v3/server_school/school/student/grade/schoolYear', { studentId: S.profile.studentId }, null);
    if (r.code === 200 && r.data && r.data.length) {
      var cur = null, list = [];
      for (var i = 0; i < r.data.length; i++) {
        var x = r.data[i];
        list.push({ name: x.schoolYearName, start: String(x.startTime || '').slice(0, 10), end: String(x.endTime || '').slice(0, 10), isHistory: !!x.isHistory });
        if (!cur && S.yearSel && x.schoolYearName === S.yearSel) cur = x;
        if (!cur && !S.yearSel && !x.isHistory) cur = x;
      }
      cur = cur || r.data[0];
      var y = { name: cur.schoolYearName, start: String(cur.startTime || '').slice(0, 10), end: String(cur.endTime || '').slice(0, 10), list: list };
      S.year = y; S.yearSel = y.name; K.set(ck('year'), y);
      return y;
    }
    if (!S.year) S.year = { name: S.profile.schoolYearName || '2026-2027', start: (todayStr().slice(0, 4)) + '-08-01', end: todayStr(), list: [] };
    return S.year;
  }
  async function loadExams() {
    var body = { pageNum: 1, pageSize: 50 };
    if (S.year && S.year.name) body.schoolYearName = S.year.name;
    var r = await api('POST', '/api/v3/server_exam_new/exam/situation/student/page', null, body);
    if (r.code === 200 && r.data) {
      var list = (r.data.records || []).map(normExam).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
      S.exams = list; K.set(ck('exams:' + (S.yearSel || '')), { at: Date.now(), data: list });
    }
  }
  async function loadHomework(page, append) {
    var y = S.year || { name: S.profile.schoolYearName || '', start: '' };
    var end = todayStr();
    var yEnd = (y.end && y.end < end) ? y.end : end;      // 历史学年只查到学年结束日
    var start = y.start || (end.slice(0, 4) + '-08-01');
    if (!append && !S.hw) start = y.start || start;
    var r = await api('GET', '/api/v3/server_homework/student/homework/list', {
      studentId: S.profile.studentId, current: page, size: 30, schoolYearName: y.name, isOnlineHomework: false,
      homeworkParamType: '', homeworkTypes: '0,1,2', schoolId: S.profile.schoolId, startDate: start, endDate: yEnd
    }, null);
    if (r.code === 200 && r.data) {
      var recs = (r.data.records || []).map(normHw);
      S.hwTotal = num(r.data.total) || recs.length;
      if (append && S.hw) { S.hw = S.hw.concat(recs); S.hwLimit = Math.max(S.hwLimit, S.hw.length); }
      else { S.hw = recs; S.hwPage = page; }
      S.hwPage = page;
      if (page === 1) K.set(ck('hw1:' + (S.yearSel || '')), { at: Date.now(), data: { records: recs, total: S.hwTotal } });
    }
  }
  async function refreshAll(silent) {
    if (!S.profile) return;
    if (S.loading) return;
    var seq = ++loadSeq;
    S.loading = true; if (!silent) render();
    try {
      await loadYear(true);
      await Promise.all([loadExams(), loadHomework(1, false)]);
    } catch (e) { console.error(e); }
    // 两个列表都没拿到数据，说明是网络或接口问题：给一句人话 + 重试按钮，而不是一直转骨架屏
    S.loadErr = (!S.exams && !S.hw) ? '网络不太顺畅，请点重试再试一次' : '';
    if (seq === loadSeq) {
      S.loading = false;
      checkNewAndNotify();
      pushWidget();
      render();
    }
  }

  /* ---------------- 新内容检测 / 通知 / 桌面小组件 ---------------- */
  function computeSnapshot() {
    var exSnap = {}, hwSnap = {};
    (S.exams || []).forEach(function (e) { exSnap[e.id] = e.score == null ? '' : String(e.score); });
    (S.hw || []).forEach(function (h) { hwSnap[h.id] = 1; });
    return { exams: exSnap, hw: hwSnap };
  }
  function checkNewAndNotify() {
    if (!S.profile || !S.exams) return;
    var cur = computeSnapshot();
    var prev = K.get('snap:' + S.profile.studentId);
    S.newExams = {};
    if (prev && prev.exams) {
      var newEx = [], pubEx = [], newHw = [];
      (S.exams || []).forEach(function (e) {
        if (!(e.id in prev.exams)) { S.newExams[e.id] = 1; if (e.score != null) newEx.push(e.name + ' ' + fmt(e.score) + '/' + fmt(e.total)); }
        else if (prev.exams[e.id] === '' && e.score != null) { S.newExams[e.id] = 1; pubEx.push(e.name + ' ' + fmt(e.score) + '/' + fmt(e.total)); }
      });
      (S.hw || []).forEach(function (h) { if (prev.hw && !(h.id in prev.hw)) newHw.push(h); });
      var all = newEx.concat(pubEx), title = '', text = '';
      if (all.length) { title = '新成绩'; text = all.length === 1 ? all[0] : (all.length + ' 条新成绩：' + all.slice(0, 2).join('；') + (all.length > 2 ? ' 等' : '')); }
      else if (newHw.length) { title = '新作业'; text = newHw.length === 1 ? (newHw[0].course + ' · ' + newHw[0].name) : ('新增 ' + newHw.length + ' 条作业：' + newHw[0].name + (newHw.length > 1 ? ' 等' : '')); }
      if (title) {
        toast(title + '：' + text);
        if (S.notifyOn && bridge.has('notify')) bridge.notify(title, text).catch(function () { });
      }
    }
    K.set('snap:' + S.profile.studentId, cur);
    if (bridge.has('syncSeen')) bridge.syncSeen(JSON.stringify(cur));
  }
  function pushWidget() {
    var ex = (S.exams || [])[0]; if (!ex || !bridge.has('saveWidget')) return;
    var rate = (ex.total && ex.score != null) ? Math.round(ex.score / ex.total * 1000) / 10 : null;
    bridge.saveWidget(JSON.stringify({
      name: ex.name || '', score: fmt(ex.score), total: fmt(ex.total), rate: rate == null ? '' : rate + '%',
      clsRank: ex.classRank == null ? '' : String(ex.classRank), gradeRank: ex.gradeRank == null ? '' : String(ex.gradeRank), date: ex.date || ''
    }));
  }

  /* ---------------- 页面：首次启动向导 ---------------- */
  var ONBOARD_TOTAL = 5;
  function viewOnboard() {
    var step = S.onboardStep || 0;
    if (step < 0) step = 0; if (step >= ONBOARD_TOTAL) step = ONBOARD_TOTAL - 1;
    var htm = '<div class="onboard">' +
      '<div class="login-bg"><i class="orb o1"></i><i class="orb o2"></i><i class="orb o3"></i></div>' +
      '<div class="ob-top">' + (step > 0 ? '<button class="icon-btn" data-act="obPrev" aria-label="上一步">' + I.back + '</button>' : '<span class="ob-sp"></span>') +
      '<span class="ob-count">' + (step + 1) + ' / ' + ONBOARD_TOTAL + '</span><span class="ob-sp"></span></div>' +
      '<div class="ob-dots">';
    for (var d = 0; d < ONBOARD_TOTAL; d++) htm += '<i class="' + (d === step ? 'on' : (d < step ? 'done' : '')) + '"></i>';
    htm += '</div><div class="ob-body">';
    if (step === 0) {
      htm += '<div class="ob-hero"><div class="logo">' + LOGO + '</div><h1>新教育<em>++</em></h1><p>成绩 · 排名 · 作业，一眼看清</p></div>' +
        '<div class="ob-why"><b>为什么做这个？</b><p>原来的软件又慢又乱，还看不了班级排名、年段排名和别的同学成绩。这里把学生最常用的查成绩、看排名、看作业集中做好，而且更快、更清楚。</p></div>' +
        '<div class="ob-feats">' +
        '<div class="ob-feat"><span>' + I.chart + '</span><div><b>全班同学成绩</b><i>本班作业总分榜、名次段、分数段分布，高亮自己</i></div></div>' +
        '<div class="ob-feat"><span>' + I.chart + '</span><div><b>班级 / 年段排名</b><i>总分和单科排名、排名段、同分人数、距上一名差几分</i></div></div>' +
        '<div class="ob-feat"><span>' + I.chart + '</span><div><b>单科报告与逐题</b><i>题型得分、失分题答案、四分位、每题班均差、原卷缩放</i></div></div>' +
        '<div class="ob-feat"><span>' + I.chart + '</span><div><b>学习诊断与趋势</b><i>多次考试走势、各科强弱、目标分与名次估算</i></div></div>' +
        '<div class="ob-feat"><span>' + I.hw + '</span><div><b>轻量、快、省心</b><i>作业筛选、新成绩提醒、应用锁、桌面小组件、成绩单导出</i></div></div>' +
        '<div class="ob-feat"><span>' + I.shield + '</span><div><b>数据只存本机</b><i>没有服务器，不上传个人信息，不绕过账号权限</i></div></div>' +
        '</div>' +
        '<div class="ob-lead" style="margin-top:14px;text-align:center">开始使用前，请先花 1 分钟了解免责声明与隐私说明。</div>';
    } else {
      var title = '', lead = '', items = [];
      if (step === 1) { title = '先认识一下'; lead = '这是一个学生自制的非官方客户端。'; items = [ABOUT_CLAUSES[0], ABOUT_CLAUSES[1], ABOUT_CLAUSES[2]]; }
      else if (step === 2) { title = '使用边界与责任'; lead = '请仅用于查询本人学习数据，并了解参考数据的限度。'; items = [ABOUT_CLAUSES[3], ABOUT_CLAUSES[4], ABOUT_CLAUSES[5]]; }
      else if (step === 3) { title = '隐私说明'; lead = '没有服务器，不收集、不上传你的个人信息。'; items = PRIVACY_ITEMS; }
      else { title = '同意并开始'; lead = '最后，请确认你已理解并接受以下条款。'; items = [ABOUT_CLAUSES[6]]; }
      htm += '<div class="ob-kicker">使用向导</div><h2 class="ob-title">' + title + '</h2><p class="ob-lead">' + lead + '</p><div class="ob-items">';
      items.forEach(function (it, idx) {
        htm += '<div class="ob-item"><div class="ob-item-h"><i>' + (step === 3 ? '·' : (step === 4 ? '✓' : idx + 1)) + '</i><b>' + esc(it[0]) + '</b></div><p>' + esc(it[1]) + '</p></div>';
      });
      htm += '</div>';
      if (step === 4) {
        htm += '<div class="ob-qq"><b>一起交流</b><p>关于页有开发者 QQ 群（1141665008），是给喜欢这个软件、愿意一起交流的同学准备的；不收费、不卖资料、不提供代查，也请不要发广告或无关内容。</p></div>';
      }
    }
    htm += '</div>';
    if (step < ONBOARD_TOTAL - 1) {
      htm += '<div class="ob-foot"><button class="btn-grad" data-act="obNext">' + (step === 0 ? '开始了解' : '下一步') + '</button></div>';
    } else {
      htm += '<div class="ob-foot">' +
        '<button class="ob-agree' + (S.onboardAgree ? ' on' : '') + '" data-act="obAgree"><i>' + (S.onboardAgree ? '✓' : '') + '</i><span>我已阅读、理解并同意以上《免责声明与隐私说明》</span></button>' +
        '<button class="btn-grad" data-act="obDone"' + (S.onboardAgree ? '' : ' disabled') + '>同意并继续</button>' +
        '<div class="ob-note">如不同意，请直接退出并卸载本应用。</div>' +
        '</div>';
    }
    return htm + '</div>';
  }

  /* ---------------- 页面：登录 ---------------- */
  function viewLogin() {
    return '<div class="login">' +
      '<div class="login-bg"><i class="orb o1"></i><i class="orb o2"></i><i class="orb o3"></i></div>' +
      '<div class="login-hero"><div class="logo">' + LOGO + '</div><h1>新教育<em>++</em></h1><p>成绩 · 排名 · 作业，一眼看清</p></div>' +
      '<div class="login-card">' +
      '<div class="field"><span class="fi">' + I.user + '</span><input id="loginUser" type="text" placeholder="新教育账号" value="' + esc(S.loginU || '') + '" autocapitalize="off" autocomplete="username" spellcheck="false"></div>' +
      '<div class="field"><span class="fi">' + I.lock + '</span><input id="loginPwd" type="password" placeholder="密码" autocomplete="current-password"><button class="eye" type="button" data-act="eye">' + I.eye + '</button></div>' +
      '<div class="login-err' + (S.loginErr ? ' show' : '') + '" id="loginErr">' + esc(S.loginErr || '') + '</div>' +
      '<button class="btn-grad" data-act="doLogin" id="loginBtn"' + (S.logging ? ' disabled' : '') + '>' + (S.logging ? '<span class="ld"></span>登录中…' : '登 录') + '</button>' +
      '</div>' +
      '<div class="login-foot"><p>数据来自新教育网页端 · 非官方客户端</p><p>账号密码只保存在本机，用于登录与登录续期</p><p><button class="link-btn" type="button" data-act="about">《免责声明与隐私说明》</button></p></div>' +
      '</div>';
  }
  function setLoginErr(msg) {
    S.loginErr = msg || '';
    lastFullHtml = ''; // 直接改了 DOM，下一次 render 必须重建
    var el = document.getElementById('loginErr');
    if (el) { el.textContent = msg || ''; el.className = 'login-err' + (msg ? ' show' : ''); }
  }
  function setLoginBusy(busy) {
    S.logging = busy;
    lastFullHtml = ''; // 直接改了 DOM，下一次 render 必须重建
    var b = document.getElementById('loginBtn'); if (!b) return;
    if (busy) { b.disabled = true; b.innerHTML = '<span class="ld"></span>登录中…'; }
    else { b.disabled = false; b.innerHTML = '登 录'; }
  }
  function toggleEye() {
    var inp = document.getElementById('loginPwd'); if (!inp) return;
    lastFullHtml = '';
    var show = inp.type === 'password'; inp.type = show ? 'text' : 'password';
    var btn = document.querySelector('[data-act="eye"]'); if (btn) btn.innerHTML = show ? I.eyeOff : I.eye;
  }
  function loginErrMsg(r) {
    var m = (r && r.msg) || '';
    if (r && (r.code === 415 || /密码|账[号户]/.test(m))) return '账号或密码不正确';
    if (/稍候|繁忙|异常/.test(m)) return '服务器繁忙，请稍后再试';
    return m || '登录失败，请检查账号和密码';
  }
  async function doLogin() {
    if (S.logging) return;
    var uEl = document.getElementById('loginUser'), pEl = document.getElementById('loginPwd');
    var u = uEl ? uEl.value.trim() : '', p = pEl ? pEl.value : '';
    if (!u) { setLoginErr('请输入新教育账号'); return; }
    if (!p) { setLoginErr('请输入密码'); return; }
    S.loginU = u; S.loginP = p;
    setLoginErr(''); setLoginBusy(true);
    var r;
    try { r = await bridge.login(u, p); } catch (e) { r = { code: -1, msg: '登录失败：' + (e && e.message ? e.message : e) }; }
    if (r && r.code === 200 && r.data && r.data.info) {
      var info = r.data.info;
      var old = K.get('profile');
      var newP = profileFromInfo(info);
      if (old && old.studentId && old.studentId !== newP.studentId) K.clearAll();
      S.profile = newP; K.set('profile', newP); K.set('lastUser', u);
      S.logging = false; S.loginErr = ''; S.loginP = ''; S.about = false;
      S.locked = false; S.lockBuf = ''; S.lockMsg = ''; S.pin = null; S.sub = null; S.examRank = {}; S.examRaw = {}; S.examSubRaw = {}; S.clsOpen = {};
      S.tab = 'home'; S.detail = null; S.hwDetail = null; S.hwRep = false; S.hwCls = null; S.exams = null; S.hw = null; S.year = null; S.hwLimit = 20; S.filterCourse = 'all';
      S.reports = {}; S.anaType = {}; S.analysis = null; S.yearPick = false; S.newExams = {}; S.examQuery = '';
      hydrateFromCache(); render(); window.scrollTo(0, 0); lastViewKey = currentKey();
      syncNotifyState();
      refreshAll(true);
    } else {
      setLoginBusy(false);
      setLoginErr(loginErrMsg(r));
    }
  }
  function doLogout() {
    bridge.logout(); S.profile = null; S.exams = null; S.hw = null; S.year = null; S.detail = null; S.hwDetail = null; S.hwRep = false; S.hwCls = null; S.viewer = null;
    S.tab = 'home'; S.loginP = ''; S.loginErr = ''; K.del('profile'); S.about = false;
    S.locked = false; S.lockBuf = ''; S.lockMsg = ''; S.pin = null; S.sub = null; S.examRank = {}; S.examRaw = {}; S.examSubRaw = {}; S.clsOpen = {};
    S.analysis = null; S.reports = {}; S.anaType = {}; S.yearPick = false; S.newExams = {}; S.examQuery = ''; S.pinned = []; S.yearSel = null;
    K.clearCaches();
    render(); window.scrollTo(0, 0);
  }
  function syncNotifyState() {
    try {
      var st = bridge.notifyState();
      S.notifyOn = !!st.enabled; S.notifyGranted = st.granted !== false;
    } catch (e) { S.notifyOn = false; }
  }
  function applyTheme() {
    document.documentElement.classList.toggle('dark', !!S.dark);
    if (bridge.has('setTheme')) bridge.setTheme(!!S.dark);
  }
  /* 「减少动态效果」：应用内开关，持久化；没手动选过时跟随系统设置 */
  function sysReduceMotion() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }
  function applyMotion() {
    document.documentElement.classList.toggle('reduce-motion', !!S.reduceMotion);
    if (window.Motion && Motion.setReduce) Motion.setReduce(!!S.reduceMotion);
  }
  /* 字号：原生走 WebView 文字缩放（只放大文字、版式不变）；浏览器调试时用 zoom 兜底 */
  function applyFont() {
    var v = S.fontScale || 1;
    try {
      if (bridge.has('setFontScale')) bridge.setFontScale(v);
      else if (app) app.style.zoom = (v === 1 ? '' : String(v));
    } catch (e) { }
  }

  /* ---------------- 页面：主框架 ---------------- */
  function greet() {
    var h = new Date().getHours();
    if (h < 6) return '夜深了'; if (h < 11) return '早上好'; if (h < 13) return '中午好'; if (h < 18) return '下午好'; return '晚上好';
  }
  var tabbarEl = document.getElementById('tabbar');
  var TAB_DEFS = [['home', '首页', I.home], ['exams', '成绩', I.exam], ['hw', '作业', I.hw], ['me', '我的', I.me]];
  // 底栏是常驻节点（不随每次 render 重建），这样玻璃滑块才能平滑移动、不会闪
  function buildTabbar() {
    if (!tabbarEl || tabbarEl.__built) return;
    tabbarEl.__built = true;
    tabbarEl.innerHTML = '<div class="tabbar-in"><i class="tab-ind" aria-hidden="true"></i>' + TAB_DEFS.map(function (t) {
      return '<button class="tab" data-act="tab" data-tab="' + t[0] + '"><span class="ticon">' + t[2] + '</span><span class="tl">' + t[1] + '</span></button>';
    }).join('') + '</div>';
    if (window.Motion) Motion.bindTabbar(tabbarEl, switchTab);
  }
  function syncTabbar() {
    if (!tabbarEl) return;
    var main = !!S.profile && S.onboarded && !S.about && !S.analysis && !S.yearPick && !S.detail && !S.hwDetail && !S.viewer && !S.sub && !S.pin && !isLocked();
    tabbarEl.classList.toggle('show', main);
    var btns = tabbarEl.querySelectorAll('.tab');
    for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('on', btns[i].getAttribute('data-tab') === S.tab);
    if (window.Motion) Motion.placeIndicator(tabbarEl, S.tab, true);
  }
  function switchTab(t) {
    if (!t) return;
    if (S.tab === t && !S.detail && !S.analysis && !S.yearPick) { window.scrollTo({ top: 0, behavior: S.reduceMotion ? 'auto' : 'smooth' }); return; }
    S.tab = t; S.detail = null; S.hwDetail = null; S.hwRep = false; S.hwCls = null; S.viewer = null; S.about = false; S.analysis = null; S.yearPick = false; S.sub = null; S.pin = null;
    render(); window.scrollTo(0, 0);
  }
  function viewMain() {
    var body = S.tab === 'exams' ? viewExams() : S.tab === 'hw' ? viewHw() : S.tab === 'me' ? viewMe() : viewHome();
    return '<div class="page">' + body + '</div>';
  }

  /* ---------------- 图表 ---------------- */
  function chartSvg(vals, labels, o) {
    o = o || {};
    var n = vals.length; if (!n) return '';
    var W = o.w || 320, H = o.h || 150, L = 22, R = 22, T = 28, B = 28;
    var raw = vals.slice();
    if (o.invert) vals = vals.map(function (v) { return -v; });
    var min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
    if (max === min) { var pad = Math.abs(min) * 0.1 || 1; max = max + pad; min = min - pad; }
    var span = max - min, lo = min - span * 0.35, hi = max + span * 0.35;
    function X(i) { return L + (n === 1 ? (W - L - R) / 2 : i * (W - L - R) / (n - 1)); }
    function Y(v) { return T + (1 - (v - lo) / (hi - lo)) * (H - T - B); }
    var pts = vals.map(function (v, i) { return [X(i), Y(v)]; });
    var path = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
    var area = path + ' L' + pts[n - 1][0].toFixed(1) + ' ' + (H - B) + ' L' + pts[0][0].toFixed(1) + ' ' + (H - B) + ' Z';
    var gid = 'g' + Math.floor(Math.random() * 1e6);
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet">';
    s += '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + (o.fillFrom || 'rgba(91,108,255,.22)') + '"/><stop offset="1" stop-color="' + (o.fillTo || 'rgba(91,108,255,0)') + '"/></linearGradient></defs>';
    s += '<line x1="' + L + '" y1="' + (H - B) + '" x2="' + (W - R) + '" y2="' + (H - B) + '" style="stroke:var(--line)" stroke-width="1"/>';
    s += '<path d="' + area + '" fill="url(#' + gid + ')"/>';
    s += '<path d="' + path + '" fill="none" stroke="' + (o.stroke || '#5B6CFF') + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>';
    var fmtv = o.fmt || function (v) { return Math.round(v); };
    pts.forEach(function (p, i) {
      s += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4" fill="' + (o.dot || '#5B6CFF') + '" stroke="#fff" stroke-width="2"/>';
      s += '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] - 10).toFixed(1) + '" text-anchor="middle" font-size="11.5" font-weight="700" style="fill:var(--text)">' + esc(fmtv(raw[i])) + '</text>';
      s += '<text x="' + p[0].toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="10.5" style="fill:var(--text3)">' + esc(labels[i] || '') + '</text>';
    });
    return s + '</svg>';
  }
  function ringSvg(rate, color) {
    var r = 42, c = 2 * Math.PI * r;
    var v = Math.max(0, Math.min(1, rate || 0));
    var off = c * (1 - v);
    return '<div class="ring"><svg viewBox="0 0 96 96"><circle cx="48" cy="48" r="' + r + '" fill="none" style="stroke:var(--track,#EEF0F8)" stroke-width="9"/>' +
      '<circle cx="48" cy="48" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"/></svg>' +
      '<div class="ring-txt"><b>' + pct(rate) + '</b><small>得分率</small></div></div>';
  }
  function skelRows(n) {
    var s = '';
    for (var i = 0; i < n; i++) s += '<div class="skel sk-row"></div>';
    return s;
  }

  /* ---------------- 首页 ---------------- */
  function heroCard(ex) {
    var rate = ex.total ? ex.score / ex.total : 0;
    var meta = ex.multi ? (ex.courses + ' 科 · 总分') : ex.courseName;
    return '<div class="hero" data-act="openExam" data-id="' + esc(ex.id) + '">' +
      '<div class="hero-top"><span class="hero-tag">' + esc(ex.typeName || '考试') + ' · ' + esc(meta) + '</span><span class="hero-date">' + esc(ex.date) + '</span></div>' +
      '<div class="hero-name">' + esc(ex.name) + '</div>' +
      '<div class="hero-score"><b>' + fmt(ex.score) + '</b><span>/ ' + fmt(ex.total) + ' · 得分率 ' + pct(rate) + '</span></div>' +
      '<div class="hero-chips">' +
      (ex.classRank != null ? '<span class="hc">班级第 <b>' + ex.classRank + '</b> 名</span>' : '') +
      (ex.gradeRank != null ? '<span class="hc">年级第 <b>' + ex.gradeRank + '</b> 名</span>' : '') +
      (ex.classAvg != null ? '<span class="hc">班均 <b>' + fmt(ex.classAvg) + '</b></span>' : '') +
      '</div>' +
      '<div class="hero-btn">查看成绩报告 ' + I.chevR + '</div>' +
      '</div>';
  }
  function hwRow(h) {
    var c = colorOf(h.course);
    return '<div class="row" data-act="openHw" data-id="' + esc(h.id) + '">' +
      '<span class="r-badge" style="background:' + c + '">' + esc(String(h.course || '作').slice(0, 2)) + '</span>' +
      '<div class="r-main"><div class="r-title">' + esc(h.name) + '</div><div class="r-sub">' + esc(h.date.slice(5)) + (h.count ? ' · ' + h.count + ' 题' : '') + ' · 班均 ' + fmt(h.clsAvg) + '</div></div>' +
      '<div class="r-right">' + (h.show && h.score != null
        ? '<b>' + fmt(h.score) + '</b><span>/' + fmt(h.max) + '</span><em class="' + (h.ratio >= h.clsRatio ? 'up' : 'down') + '">' + pct(h.ratio) + '</em>'
        : '<span class="noscore">未公布</span>') + '</div>' +
      '</div>';
  }
  /* ---------------- 成绩变化标记：和上一次同学科、同类型的考试比 ---------------- */
  var deltaMap = {}, deltaSrc = null;
  function buildDelta() {
    deltaMap = {};
    var arr = (S.exams || []).slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    var last = {};
    arr.forEach(function (e) {
      var k = (e.multi ? 'M' : 'S') + '|' + (e.typeName || '') + '|' + (e.multi ? '' : (e.courseName || ''));
      var p = last[k];
      if (p && p.id !== e.id) {
        var d = { prevName: p.name, prevDate: p.date, score: null, cls: null, grd: null };
        if (e.score != null && p.score != null && e.total === p.total) d.score = e.score - p.score;
        if (e.classRank != null && p.classRank != null) d.cls = p.classRank - e.classRank;   // 正数 = 名次上升
        if (e.gradeRank != null && p.gradeRank != null) d.grd = p.gradeRank - e.gradeRank;
        if (d.score != null || d.cls != null) deltaMap[e.id] = d;
      }
      last[k] = e;
    });
  }
  function ensureDelta() { if (deltaSrc !== S.exams) { buildDelta(); deltaSrc = S.exams; } }
  function deltaChips(id) {
    ensureDelta();
    var d = deltaMap[id]; if (!d) return '';
    var out = '';
    if (d.score != null && Math.abs(d.score) >= 0.05) out += '<span class="dl ' + (d.score > 0 ? 'up' : 'down') + '">分 ' + (d.score > 0 ? '+' : '−') + fmt(Math.abs(d.score)) + '</span>';
    if (d.cls != null && d.cls !== 0) out += '<span class="dl ' + (d.cls > 0 ? 'up' : 'down') + '">班排 ' + (d.cls > 0 ? '↑' : '↓') + Math.abs(d.cls) + '</span>';
    return out;
  }
  function deltaLine(ex) {
    ensureDelta();
    var d = deltaMap[ex.id]; if (!d) return '';
    var parts = [];
    if (d.score != null) parts.push('分数 ' + (d.score > 0 ? '+' : (d.score < 0 ? '−' : '±')) + fmt(Math.abs(d.score)));
    if (d.cls != null) parts.push('班排 ' + (d.cls > 0 ? '↑' + d.cls : (d.cls < 0 ? '↓' + Math.abs(d.cls) : '持平')));
    if (d.grd != null) parts.push('年排 ' + (d.grd > 0 ? '↑' + d.grd : (d.grd < 0 ? '↓' + Math.abs(d.grd) : '持平')));
    if (!parts.length) return '';
    return '<div class="rh-delta">较上次（' + esc(mdShort(d.prevDate)) + ' ' + esc(String(d.prevName).slice(0, 12)) + '）：' + parts.join(' · ') + '</div>';
  }
  function examRow(ex) {
    var rate = ex.total ? Math.max(0, Math.min(100, ex.score / ex.total * 100)) : 0;
    var avgRate = (ex.total && ex.classAvg != null) ? Math.max(0, Math.min(100, ex.classAvg / ex.total * 100)) : null;
    var d = String(ex.date || '').split('-');
    var day = d.length === 3 ? parseInt(d[2], 10) : '', mon = d.length === 3 ? parseInt(d[1], 10) : '';
    var isNew = !!(S.newExams && S.newExams[ex.id]);
    var pinned = (S.pinned || []).indexOf(String(ex.id)) >= 0;
    return '<div class="card ex" data-act="openExam" data-id="' + esc(ex.id) + '">' +
      '<div class="ex-top">' +
      '<div class="ex-date"><b>' + (day || '--') + '</b><span>' + (mon ? mon + '月' : '') + '</span></div>' +
      '<div class="ex-info"><div class="ex-name">' + esc(ex.name) + '</div>' +
      '<div class="ex-meta"><span class="pill' + (ex.typeName === '校考' ? ' gold' : '') + '">' + esc(ex.typeName || '考试') + '</span>' +
      (isNew ? '<span class="pill new">新</span>' : '') +
      '<span>' + esc(ex.multi ? (ex.courses + ' 科 · 总分') : ex.courseName) + '</span>' +
      (ex.classRank != null ? '<span>班排 #' + ex.classRank + '</span>' : '') +
      (ex.gradeRank != null ? '<span>年排 #' + ex.gradeRank + '</span>' : '') +
      deltaChips(ex.id) +
      '<span class="pinbtn' + (pinned ? ' on' : '') + '" data-act="pin" data-id="' + esc(ex.id) + '">' + (pinned ? '★ 已置顶' : '☆ 置顶') + '</span>' +
      '</div></div>' +
      '<div class="ex-score"><b>' + fmt(ex.score) + '</b><i>/ ' + fmt(ex.total) + '</i></div>' +
      '</div>' +
      '<div class="cmpbar"><i class="cmp-me" style="width:' + rate.toFixed(1) + '%"></i>' + (avgRate != null ? '<b class="cmp-avg" style="left:' + avgRate.toFixed(1) + '%"></b>' : '') + '</div>' +
      '<div class="cmp-legend"><span>我的得分率 <b>' + pct(ex.total ? ex.score / ex.total : null) + '</b></span><span>班级平均 <b>' + fmt(ex.classAvg) + '</b>' + (avgRate != null ? '（' + pct(ex.classAvg / ex.total) + '）' : '') + '</span></div>' +
      '</div>';
  }
  function viewHome() {
    var p = S.profile, exams = S.exams, hw = S.hw;
    var h = '<header class="hd"><div><p class="hd-hi">' + greet() + '，' + esc(p.name) + '</p><p class="hd-sub">' + esc(p.schoolName) + ' · ' + esc(p.gradeName) + esc(p.className) + '</p></div>' +
      '<button class="icon-btn' + (S.loading ? ' spin' : '') + '" data-act="refresh">' + I.refresh + '</button></header>';
    if (!exams && !hw) {
      if (S.loadErr) return h + errCard(S.loadErr, 'refresh');
      h += '<div class="skel sk-card" style="height:212px"></div><div class="stat3">' +
        '<div class="skel" style="height:74px;border-radius:18px"></div><div class="skel" style="height:74px;border-radius:18px"></div><div class="skel" style="height:74px;border-radius:18px"></div></div>' +
        '<div class="sec"><div class="skel" style="height:20px;width:90px;margin-bottom:10px"></div>' + skelRows(3) + '</div>';
      return h;
    }
    exams = exams || []; hw = hw || [];
    h += exams.length ? heroCard(exams[0]) : '<div class="card empty"><b>暂无考试记录</b>考试成绩公布后会出现在这里</div>';
    var scored = hw.filter(function (x) { return x.show && x.max > 0 && x.score != null; });
    var avgRate = avg(scored.map(function (x) { return x.score / x.max; }));
    h += '<div class="sec"><div class="stat3">' +
      '<div class="st"><b>' + exams.length + '</b><span>考试记录</span></div>' +
      '<div class="st"><b>' + hw.length + (S.hwTotal > hw.length ? '+' : '') + '</b><span>作业记录</span></div>' +
      '<div class="st"><b>' + (avgRate != null ? pct(avgRate) : '--') + '</b><span>作业平均得分率</span></div>' +
      '</div></div>';
    var big = exams.filter(function (e) { return e.multi && e.total > 0; }).sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    if (big.length >= 2) {
      var vals = big.map(function (e) { return e.score / e.total * 100; });
      h += '<div class="mini-trend"><div class="mt-h">校考得分率走势<span>' + big.length + ' 次校考</span></div>' +
        chartSvg(vals, big.map(function (e) { return mdShort(e.date); }), { w: 440, h: 140, stroke: '#5B6CFF', dot: '#5B6CFF', fmt: function (v) { return Math.round(v) + '%'; } }) +
        '</div>';
    }
    h += '<div class="sec"><div class="sec-h"><h3>最近作业</h3><button data-act="tab" data-tab="hw">全部 ' + I.chevR + '</button></div>' +
      (hw.length ? hw.slice(0, 3).map(hwRow).join('') : '<div class="card empty">还没有作业记录</div>') + '</div>';
    h += '<div class="sec"><div class="sec-h"><h3>最近考试</h3><button data-act="tab" data-tab="exams">全部 ' + I.chevR + '</button></div>' +
      (exams.length ? exams.slice(0, 3).map(examRow).join('') : '<div class="card empty">还没有考试记录</div>') + '</div>';
    return h;
  }

  /* ---------------- 成绩列表 ---------------- */
  function trendCard(big) {
    var modes = { rate: '得分率', classRank: '班级排名', gradeRank: '年级排名' };
    var m = S.trendMode;
    var vals = big.map(function (e) { return m === 'rate' ? (e.total ? e.score / e.total * 100 : 0) : (e[m] || 0); });
    var invert = m !== 'rate';
    var chart = chartSvg(vals, big.map(function (e) { return mdShort(e.date); }), {
      w: 540, h: 178, invert: invert, stroke: '#5B6CFF', dot: '#5B6CFF',
      fmt: m === 'rate' ? function (v) { return Math.round(v) + '%'; } : function (v) { return '#' + Math.round(v); }
    });
    var last = big[big.length - 1];
    var nm = last.name.length > 15 ? last.name.slice(0, 15) + '…' : last.name;
    return '<section class="card trend-card"><div class="card-h"><h3>校考走势</h3><div class="seg small">' +
      Object.keys(modes).map(function (k) { return '<button class="' + (m === k ? 'on' : '') + '" data-act="trend" data-mode="' + k + '">' + modes[k] + '</button>'; }).join('') +
      '</div></div>' + chart +
      '<div class="trend-foot"><span>' + esc(nm) + '</span><span>得分率 <b>' + (last.total ? pct(last.score / last.total) : '--') + '</b></span>' +
      '<span>班排 <b>#' + (last.classRank != null ? last.classRank : '--') + '</b></span><span>年排 <b>#' + (last.gradeRank != null ? last.gradeRank : '--') + '</b></span></div></section>';
  }
  function examListSorted() {
    var list = (S.exams || []).slice();
    var pin = S.pinned || [];
    list.sort(function (a, b) {
      var pa = pin.indexOf(String(a.id)) >= 0 ? 0 : 1, pb = pin.indexOf(String(b.id)) >= 0 ? 0 : 1;
      if (pa !== pb) return pa - pb;
      return String(b.date).localeCompare(String(a.date));
    });
    var q = (S.examQuery || '').trim().toLowerCase();
    if (q) list = list.filter(function (e) { return (e.name + ' ' + e.courseName + ' ' + (e.typeName || '')).toLowerCase().indexOf(q) >= 0; });
    return list;
  }
  function viewExams() {
    var exams = S.exams;
    var h = '<header class="hd"><div><h2>成绩</h2><p class="hd-sub">' + (exams ? exams.length + ' 次考试' : '加载中…') + ' · ' + esc((S.year || {}).name || S.profile.schoolYearName || '') + ' 学年</p></div>' +
      '<button class="icon-btn' + (S.loading ? ' spin' : '') + '" data-act="refresh">' + I.refresh + '</button></header>';
    if (!exams) return h + (S.loadErr ? errCard(S.loadErr, 'refresh') : '<div class="skel sk-card" style="height:200px"></div>' + skelRows(4));
    if (!exams.length) return h + '<div class="card empty"><b>暂无考试记录</b>老师公布成绩后会出现在这里</div>';
    h += '<div class="tool-row"><div class="search-box"><span class="si">' + I.search + '</span><input id="examSearch" type="search" placeholder="搜索考试名称 / 科目" value="' + esc(S.examQuery || '') + '" autocomplete="off"></div>' +
      '<button class="tool-btn" data-act="exportCsv">' + I.down + ' CSV</button></div>';
    h += '<button class="card diag-entry" data-act="openAna"><span class="de-ico">' + I.chart + '</span><span class="de-txt"><b>学习诊断</b><i>单科走势 · 题型得分率 · 跨考试对比 · 目标测算</i></span>' + I.chevR + '</button>';
    var big = exams.filter(function (e) { return e.multi && e.total > 0; }).sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    if (big.length >= 2 && !(S.examQuery || '').trim()) h += trendCard(big);
    var list = examListSorted();
    h += '<div id="examList">' + (list.length ? list.map(examRow).join('') : '<div class="card empty"><b>没有匹配的考试</b>换个关键词试试</div>') + '</div>';
    return h;
  }

  /* ---------------- 考试成绩报告 ---------------- */
  function openExam(id) {
    var ex = null, arr = S.exams || [];
    for (var i = 0; i < arr.length; i++) if (String(arr[i].id) === String(id)) ex = arr[i];
    if (!ex) return;
    S.detail = { type: 'exam', exam: ex, loading: true, err: '' };
    S.hwDetail = null; S.hwRep = false; S.hwCls = null; S.viewer = null; S.about = false; S.analysis = null; S.yearPick = false; S.sub = null; S.pin = null;
    S.examSel = '1'; S.examReport = null; S.examQs = {}; S.examQErr = {}; S.examX = {}; S.examQFilter = 'all'; S.clsOpen = {};
    var cached = reportOf(ex.id);
    if (cached && !cached.empty) S.examReport = cached;
    render(); window.scrollTo(0, 0); lastViewKey = currentKey();
    loadExamReport(ex, true);
  }
  async function loadExamReport(ex, noRender) {
    var d = S.detail; if (!d || d.type !== 'exam' || d.exam.id !== ex.id) return;
    d.loading = true; d.err = '';
    if (!noRender) render();   // 刚从 openExam 渲染过（已是加载态）就不再重绘一次，避免入场动画被冲掉
    var r = await api('POST', '/api/v3/server_exam_report/report/student/studentScore', null, { examId: ex.id, studentId: S.profile.studentId });
    if (!S.detail || S.detail.type !== 'exam' || S.detail.exam.id !== ex.id) return;
    d.loading = false;
    if (r.code === 200 && Array.isArray(r.data) && r.data.length) {
      var rep = normReport(r.data); rep.at = Date.now();
      S.examReport = rep; S.reports[ex.id] = rep; K.set(ck('rep:' + ex.id), { at: rep.at, data: rep });
      if (rep.total && rep.courses.length > 1) ensureExamRank(ex, rep.total);
      render();
      var sel = S.examSel;
      if (sel !== '1') loadExamQs(ex, sel);
      else if (rep.courses.length === 1) loadExamQs(ex, rep.courses[0].courseId);
    } else if (r.code === 200) {
      d.err = '老师暂未公布本次考试的成绩'; S.examReport = null; render();
    } else {
      d.err = friendlyMsg(r.msg, '成绩报告加载失败'); render();
    }
  }
  function selectCourse(cid) {
    var d = S.detail; if (!d || d.type !== 'exam') return;
    S.examSel = String(cid); S.examQFilter = 'all'; render();
    if (String(cid) !== '1') loadExamQs(d.exam, String(cid));
    else if (S.examReport && S.examReport.total && S.examReport.courses.length > 1) { ensureExamRank(d.exam, S.examReport.total); }
  }
  async function loadExamQs(ex, cid, force) {
    if (!cid || cid === '1') return;
    if (force) { delete S.examQs[cid]; delete S.examQErr[cid]; }
    loadExamExtra(ex, cid, force);
    var key = ck('qs:' + ex.id + ':' + cid);
    if (!S.examQs[cid] && !S.examQErr[cid] && !force) {
      var cached = K.get(key);
      if (cached && cached.data) { S.examQs[cid] = cached.data; render(); return; }
    }
    if (S.examQs[cid]) return;
    render();
    var r = await api('POST', '/api/v3/server_exam_new/sheet/question/student/course/answer/list', null, { examId: ex.id, studentId: S.profile.studentId, courseId: cid });
    if (!S.detail || S.detail.type !== 'exam' || S.detail.exam.id !== ex.id) return;
    if (r.code === 200 && Array.isArray(r.data)) {
      var qs = r.data.map(normExamQ).sort(function (a, b) { return a.order - b.order; });
      S.examQs[cid] = qs; delete S.examQErr[cid]; K.set(key, { at: Date.now(), data: qs });
    } else {
      S.examQErr[cid] = friendlyMsg(r.msg, '逐题数据加载失败');
    }
    render();
  }
  /* ---- v1.4：班级成绩分布 / 四分位定位 / 逐题得分差 ---- */
  function normAnswerInfo(d) {
    if (!d) return null;
    var seg = (d.scoreSegmentationList || []).map(function (s) {
      return { r: s.scoreSegmentation || '', n: num(s.studentNumber) || 0, mine: !!s.isBelong };
    });
    var dev = {};
    (d.deviationFromAverageList || []).forEach(function (x) {
      if (x && x.questionNumber != null) dev[String(x.questionNumber)] = num(x.deviationFromAverage);
    });
    return { score: num(d.score), avg: num(d.classAvgScore), seg: seg, dev: dev };
  }
  function normQuartile(arr) {
    if (!Array.isArray(arr) || !arr.length) return null;
    var grade = null, cls = null, cid = String(S.profile.classId || '');
    for (var i = 0; i < arr.length; i++) {
      var q = arr[i] || {}, name = String(q.className || '');
      var o = { name: name, min: num(q.minScore), q1: num(q.lowerQuartile), med: num(q.medianNumber), q3: num(q.upperQuartile), max: num(q.maxScore), avg: num(q.avgScore) };
      if (name === '年级') grade = o;
      if (cid && String(q.classId) === cid) cls = o;
    }
    if (!grade && !cls) return null;
    return { grade: grade, cls: cls };
  }
  async function loadExamExtra(ex, cid, force) {
    if (!cid || cid === '1') return;
    var k = ex.id + ':' + cid;
    if (force) delete S.examX[k];
    if (S.examX[k]) return;
    if (!force) {
      var cached = K.get(ck('ex:' + k));
      if (cached && cached.data) { S.examX[k] = cached.data; render(); return; }
    }
    S.examX[k] = { loading: true };
    render();
    var sid = S.profile.studentId;
    var rs = await Promise.all([
      api('POST', '/api/v3/server_exam_new/sheet/question/student/course/answer/info', null, { examId: ex.id, studentId: sid, courseId: cid }),
      api('POST', '/api/v3/server_exam_report/report/exam/quartile', null, { examId: ex.id, courseId: cid })
    ]);
    if (!S.detail || S.detail.type !== 'exam' || S.detail.exam.id !== ex.id) return;
    var ai = (rs[0] && rs[0].code === 200) ? normAnswerInfo(rs[0].data) : null;
    var qt = (rs[1] && rs[1].code === 200) ? normQuartile(rs[1].data) : null;
    var o = { ai: ai, qt: qt };
    S.examX[k] = o;
    if (ai || qt) { try { K.set(ck('ex:' + k), { at: Date.now(), data: o }); } catch (e) { } }
    render();
  }
  function qDelta(q, ai) {
    if (!ai) return null;
    if (ai.dev && ai.dev[String(q.no)] != null) return ai.dev[String(q.no)];
    if (q.clsAvg != null && q.score != null) return Math.round((q.score - q.clsAvg) * 10) / 10;
    return null;
  }
  function histSvg(seg, col) {
    var W = 340, H = 148, L = 6, R = 6, T = 18, B = 24;
    var n = seg.length, i, max = 1;
    for (i = 0; i < n; i++) if (seg[i].n > max) max = seg[i].n;
    var bw = (W - L - R) / n, base = H - B, ph = base - T;
    var out = '<svg class="hist" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet">';
    out += '<line class="hax" x1="' + L + '" y1="' + base + '" x2="' + (W - R) + '" y2="' + base + '"/>';
    var mineIdx = -1;
    for (i = 0; i < n; i++) {
      var s = seg[i], x = L + i * bw, hh = Math.round(s.n / max * ph), y = base - hh;
      var rw = Math.max(2, bw - 2.4).toFixed(1), rx = (x + 1.2).toFixed(1);
      if (s.mine) {
        mineIdx = i;
        out += '<rect x="' + rx + '" y="' + y + '" width="' + rw + '" height="' + hh + '" rx="3" style="fill:' + col + '"/>';
      } else if (hh > 0) {
        out += '<rect class="hb" x="' + rx + '" y="' + y + '" width="' + rw + '" height="' + hh + '" rx="3"/>';
      }
      if (s.n > 0 && (s.mine || s.n === max || bw >= 19)) {
        out += '<text class="hbt' + (s.mine ? ' mine' : '') + '" x="' + (x + bw / 2).toFixed(1) + '" y="' + (y - 3) + '" text-anchor="middle">' + s.n + '</text>';
      }
    }
    for (i = 0; i < n; i++) {
      if (i % 2 !== 0 && i !== mineIdx) continue;
      var mth = String(seg[i].r || '').match(/\d+/);
      if (!mth) continue;
      out += '<text class="hbl' + (i === mineIdx ? ' mine' : '') + '" x="' + (L + (i + 0.5) * bw).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">' + mth[0] + '</text>';
    }
    return out + '</svg>';
  }
  function boxSvg(q, score, col) {
    var W = 340, H = 64, PL = 20, PR = 20, CY = 24, BH = 16;
    var lo = q.min, hi = q.max;
    if (lo == null || hi == null || hi <= lo) { lo = 0; hi = 100; }
    var span = hi - lo;
    function X(v) { v = Math.max(lo, Math.min(hi, v == null ? lo : v)); return PL + (v - lo) / span * (W - PL - PR); }
    var y1 = CY - BH / 2, y2 = CY + BH / 2;
    var out = '<svg class="box" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet">';
    out += '<line class="bw" x1="' + X(q.min).toFixed(1) + '" y1="' + CY + '" x2="' + X(q.max).toFixed(1) + '" y2="' + CY + '"/>';
    out += '<line class="bw" x1="' + X(q.min).toFixed(1) + '" y1="' + (CY - 7) + '" x2="' + X(q.min).toFixed(1) + '" y2="' + (CY + 7) + '"/>';
    out += '<line class="bw" x1="' + X(q.max).toFixed(1) + '" y1="' + (CY - 7) + '" x2="' + X(q.max).toFixed(1) + '" y2="' + (CY + 7) + '"/>';
    var x1 = X(q.q1), x3 = X(q.q3);
    out += '<rect x="' + x1.toFixed(1) + '" y="' + y1 + '" width="' + Math.max(4, x3 - x1).toFixed(1) + '" height="' + BH + '" rx="4" style="fill:' + col + ';fill-opacity:.24;stroke:' + col + ';stroke-width:1.5"/>';
    var xm = X(q.med).toFixed(1);
    out += '<line x1="' + xm + '" y1="' + (y1 - 2) + '" x2="' + xm + '" y2="' + (y2 + 2) + '" style="stroke:' + col + ';stroke-width:2.5;stroke-linecap:round"/>';
    if (score != null) {
      out += '<circle cx="' + X(score).toFixed(1) + '" cy="' + CY + '" r="6" fill="#fff" style="stroke:' + col + ';stroke-width:3"/>';
    }
    var xMin = X(q.min), xMax = X(q.max), xMed = X(q.med);
    out += '<text class="bl" x="' + xMin.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="' + (xMin < 24 ? 'start' : 'middle') + '">' + fmt(q.min) + '</text>';
    if (Math.abs(x1 - xMed) > 22) out += '<text class="bl" x="' + x1.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle">' + fmt(q.q1) + '</text>';
    out += '<text class="bl med" x="' + xMed.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle">' + fmt(q.med) + '</text>';
    if (Math.abs(x3 - xMed) > 22) out += '<text class="bl" x="' + x3.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle">' + fmt(q.q3) + '</text>';
    out += '<text class="bl" x="' + xMax.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="' + (xMax > W - 24 ? 'end' : 'middle') + '">' + fmt(q.max) + '</text>';
    return out + '</svg>';
  }
  function distCard(c, extra) {
    if (!extra) return '';
    if (extra.loading) return '<div class="skel" style="height:176px;border-radius:20px;margin-bottom:12px"></div>';
    var ai = extra.ai, qt = extra.qt, col = colorOf(c.courseName);
    if ((!ai || !ai.seg || !ai.seg.length) && !qt) return '';
    var h = '<section class="card dist-card">';
    var mineSeg = null, totalN = 0;
    if (ai && ai.seg && ai.seg.length) {
      ai.seg.forEach(function (s) { totalN += s.n; if (s.mine) mineSeg = s; });
      h += '<div class="card-h"><h3>' + I.chart + ' 班级成绩分布</h3><span class="dim" style="font-size:12px">班级 ' + totalN + ' 人</span></div>';
      h += histSvg(ai.seg, col);
      h += '<div class="dist-cap">' + (mineSeg ? '你（' + fmt(c.score) + ' 分）落在 <b>' + esc(mineSeg.r) + '</b> 这一档，本档 <b>' + mineSeg.n + '</b> 人' : '你的分数：<b>' + fmt(c.score) + '</b>') + '</div>';
    }
    if (qt && (qt.cls || qt.grade)) {
      var rows = [];
      if (qt.cls) rows.push({ label: '本班' + (qt.cls.name ? '（' + qt.cls.name + '）' : ''), q: qt.cls });
      if (qt.grade) rows.push({ label: '年级', q: qt.grade });
      h += '<div class="dist-sub">四分位定位<span>● 为你的分数</span></div>';
      rows.forEach(function (r) {
        var q = r.q, sc = c.score, pos = '';
        if (sc != null && q.med != null && q.q1 != null && q.q3 != null) {
          if (sc >= q.q3) pos = '高于 75% 的同学，处于前 25%';
          else if (sc >= q.med) pos = '高于中位数，处于中上';
          else if (sc >= q.q1) pos = '低于中位数，处于中下';
          else pos = '低于 Q1，处于后 25%';
        }
        h += '<div class="box-row"><div class="box-head"><span>' + esc(r.label) + '</span><em>' + pos + '</em></div>' + boxSvg(q, sc, col) +
          '<div class="box-meta">中位 ' + fmt(q.med) + ' · Q1 ' + fmt(q.q1) + ' · Q3 ' + fmt(q.q3) + ' · 平均 ' + fmt(q.avg) + ' · 最高 ' + fmt(q.max) + '</div></div>';
      });
    }
    return h + '<div class="dist-note">来自新教育网页端学生成绩报告，仅展示班级与年级的统计值。</div></section>';
  }
  /* ============ v1.10：单科报告 / 排名段与分数段 ============ */
  var SCORE_BANDS = [
    { label: '≥85%', min: 0.85, max: 99 },
    { label: '70–85%', min: 0.70, max: 0.85 },
    { label: '55–70%', min: 0.55, max: 0.70 },
    { label: '40–55%', min: 0.40, max: 0.55 },
    { label: '<40%', min: -1, max: 0.40 }
  ];
  function normSubDetail(d) {
    var o = (Array.isArray(d) && d.length) ? (d[0] || {}) : {};
    var types = (o.questionTypeList || []).map(function (t) {
      return { name: t.questionTypeName || '题型', score: num(t.studentQuestionScore) || 0, max: num(t.questionScore) || 0 };
    }).filter(function (t) { return t.max > 0; });
    var qs = (o.questionDetailList || []).map(function (q) {
      var ca = q.questionAnswer; if (ca == null) ca = ''; if (String(ca).indexOf('未上传') >= 0) ca = '';
      return {
        order: num(q.questionOrder) || 0, no: q.questionNumber || '', type: q.questionTypeName || q.typeName || '',
        score: num(q.studentScore) || 0, max: num(q.questionScore) || 0,
        mine: q.studentAnswer == null ? '' : String(q.studentAnswer), correct: String(ca), subj: !!q.isSubjective
      };
    }).sort(function (a, b) { return a.order - b.order; });
    return { types: types, qs: qs };
  }
  /* 班级排名列表（只取分数与名次，用于统计，不保留姓名） */
  async function fetchClassRanks(examId, cid) {
    var sid = S.profile.studentId, cls = S.profile.classId, gr = S.profile.gradeId;
    if (!sid || !cls) return { err: '缺少班级信息', list: null };
    var out = [], cur = 1, pages = 1, total = 0;
    while (cur <= pages && cur <= 8) {
      var r = await api('POST', '/api/v3/server_exam_report/report/student/rankSection/studentPage/data', null,
        { examId: examId, studentId: sid, classId: cls, gradeId: gr, courseId: cid, current: cur, size: 100 });
      if (!r || r.code !== 200 || !r.data) return { err: friendlyMsg(r && r.msg, '排名段数据加载失败'), list: null };
      var recs = r.data.records || [], i;
      for (i = 0; i < recs.length; i++) out.push({ raw: recs[i] || {}, score: recs[i] && recs[i].score, classRank: recs[i] && recs[i].classRank });
      if (cur === 1) { pages = parseInt(r.data.pages, 10) || 1; total = parseInt(r.data.total, 10) || 0; }
      if (total && out.length >= total) break;
      if (!recs.length) break;
      cur++;
    }
    return { err: '', list: out };
  }
  function rankStats(c, recs) {
    var list = [], i;
    (recs || []).forEach(function (x) {
      var s = num(x && x.score), r = num(x && x.classRank);
      if (s != null && r != null) list.push({ s: s, r: r });
    });
    if (!list.length) return null;
    var n = list.length, total = c.totalScore || 0, myScore = c.score, myRank = c.classRank;
    var same = 0, above = null, below = null;
    var bands = SCORE_BANDS.map(function (b) { return { label: b.label, n: 0, mine: false }; });
    var zones = [{ label: '前 10%', n: 0, mine: false }, { label: '前 25%', n: 0, mine: false }, { label: '前 50%', n: 0, mine: false }, { label: '后 50%', n: 0, mine: false }];
    var cut1 = Math.max(1, Math.ceil(n * 0.10)), cut2 = Math.max(1, Math.ceil(n * 0.25)), cut3 = Math.max(1, Math.ceil(n * 0.50));
    for (i = 0; i < n; i++) {
      var it = list[i], isMe = (myScore != null && Math.abs(it.s - myScore) < 0.05);
      if (isMe) same++;
      if (myRank != null) {
        // 名次越靠前分数越高：上一名 = 名次比我靠前的同学里分数最低的那个；下一名 = 名次比我靠后里分数最高的那个
        if (it.r < myRank) above = (above == null) ? it.s : Math.min(above, it.s);
        else if (it.r > myRank) below = (below == null) ? it.s : Math.max(below, it.s);
      }
      if (total > 0) {
        var rate = it.s / total;
        for (var j = 0; j < SCORE_BANDS.length; j++) {
          var b = SCORE_BANDS[j];
          if (rate >= b.min && rate < b.max) { bands[j].n++; if (isMe) bands[j].mine = true; break; }
        }
      }
      var zi = it.r <= cut1 ? 0 : (it.r <= cut2 ? 1 : (it.r <= cut3 ? 2 : 3));
      zones[zi].n++;
      if (myRank != null && it.r === myRank) zones[zi].mine = true;
    }
    return {
      n: n, myRank: myRank, myScore: myScore, same: same, bands: bands, zones: zones,
      myPct: (myRank != null && n) ? Math.round(myRank / n * 1000) / 10 : null,
      aboveScore: above, belowScore: below,
      aboveGap: (above != null && myScore != null) ? Math.round((above - myScore) * 10) / 10 : null,
      belowGap: (below != null && myScore != null) ? Math.round((myScore - below) * 10) / 10 : null,
      cut1: cut1, cut2: cut2, cut3: cut3
    };
  }
  var rankPending = {};
  function rankStatOf(ex, c, force) {
    var k = ex.id + ':' + String(c.courseId);
    if (force) { delete S.examRank[k]; delete rankPending[k]; }
    if (S.examRank[k]) return Promise.resolve(S.examRank[k]);
    if (rankPending[k]) return rankPending[k];
    var ckKey = ck('rk:' + k);
    rankPending[k] = fetchClassRanks(ex.id, c.courseId).then(function (res) {
      delete rankPending[k];
      if (res.err) return { err: res.err };
      var st = rankStats(c, res.list);
      if (!st) return { err: '暂无班级排名数据' };
      S.examRaw[k] = res.list;
      S.examRank[k] = st;
      try { K.set(ckKey, { at: Date.now(), st: st }); } catch (e) { }
      return st;
    }, function () { delete rankPending[k]; return { err: '网络不太顺畅，请重试' }; });
    return rankPending[k];
  }
  function ensureExamRank(ex, c) {
    if (!ex || !c) return;
    var k = ex.id + ':' + String(c.courseId);
    if (S.examRank[k]) return;
    rankStatOf(ex, c).then(function (st) {
      if (!st) return;
      if (!S.examRank[k]) S.examRank[k] = st;
      if (S.detail && S.detail.type === 'exam' && String(S.detail.exam.id) === String(ex.id) && String(S.examSel) === String(c.courseId) && !S.sub) render();
    });
  }
  function rankBarSvg(st, col) {
    var W = 340, H = 46, L = 10, R = 10, Y = 21, BH = 12;
    var n = Math.max(1, st.n || 1), my = st.myRank;
    var WD = W - L - R;
    function X(rank) { return L + (Math.max(0, Math.min(n, rank)) / n) * WD; }
    var out = '<svg class="rkbar" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet">';
    var cuts = [st.cut1 || 0, st.cut2 || 0, st.cut3 || 0, n], prev = 0;
    for (var i = 0; i < cuts.length; i++) {
      var xa = X(prev), xb = X(cuts[i]);
      if (xb - xa > 1) {
        var mineZone = (my != null && my > prev && my <= cuts[i]);
        out += '<rect x="' + xa.toFixed(1) + '" y="' + Y + '" width="' + Math.max(2, xb - xa - 1.6).toFixed(1) + '" height="' + BH + '" rx="4" ' +
          (mineZone ? 'style="fill:' + col + ';fill-opacity:.82"' : 'class="hb"') + '/>';
      }
      prev = cuts[i];
    }
    out += '<text class="rkl" x="' + L + '" y="' + (H - 4) + '" text-anchor="start">第 1 名</text>';
    out += '<text class="rkl" x="' + (W - R) + '" y="' + (H - 4) + '" text-anchor="end">共 ' + n + ' 人</text>';
    if (my != null) {
      var cx = L + ((Math.max(1, Math.min(n, my)) - 0.5) / n) * WD;
      var anc = cx < 46 ? 'start' : (cx > W - 46 ? 'end' : 'middle');
      var tx = Math.max(L, Math.min(W - R, cx));
      out += '<circle cx="' + cx.toFixed(1) + '" cy="' + (Y + BH / 2) + '" r="7" fill="#fff" style="stroke:' + col + ';stroke-width:3"/>';
      out += '<text class="rkm" x="' + tx.toFixed(1) + '" y="' + (Y - 6) + '" text-anchor="' + anc + '">你 · 第 ' + my + ' 名</text>';
    }
    return out + '</svg>';
  }
  function clsNameOf(rec) {
    if (!rec) return '';
    var keys = ['studentName', 'studentRealName', 'realName', 'stuName', 'name', 'userName', 'studentNo', 'studentNumber', 'stuNo', 'examNumber', 'admissionNumber'];
    var i, k, v;
    for (i = 0; i < keys.length; i++) { v = rec[keys[i]]; if (v != null && String(v).trim() !== '') return String(v).trim(); }
    for (k in rec) {
      if (!Object.prototype.hasOwnProperty.call(rec, k)) continue;
      if (/name/i.test(k) && !/class|course|grade|school|exam|subject|type/i.test(k)) { v = rec[k]; if (v != null && String(v).trim() !== '') return String(v).trim(); }
    }
    return '';
  }
  function clsIsMe(rec) {
    if (!rec || !S.profile) return false;
    var ids = [S.profile.studentId, S.profile.studentCode], i, k, me;
    var keys = ['studentId', 'stuId', 'studentCode', 'studentNo', 'studentNumber', 'userId', 'id'];
    for (i = 0; i < ids.length; i++) {
      me = ids[i] == null ? '' : String(ids[i]); if (!me) continue;
      for (k = 0; k < keys.length; k++) { if (rec[keys[k]] != null && String(rec[keys[k]]) === me) return true; }
    }
    return false;
  }
  function clsDetailHtml(rk, raw, key) {
    if (!raw || !raw.length) return '';
    var items = [], i, rec, score, rank, grade, nm, keys = {};
    for (i = 0; i < raw.length; i++) {
      rec = (raw[i] && raw[i].raw) ? raw[i].raw : (raw[i] || {});
      for (var kk in rec) if (Object.prototype.hasOwnProperty.call(rec, kk)) keys[kk] = 1;
      score = num(rec.score != null ? rec.score : (rec.totalScore != null ? rec.totalScore : rec.studentScore));
      rank = num(rec.classRank != null ? rec.classRank : (rec.rank != null ? rec.rank : rec.classOrder));
      grade = num(rec.gradeRank != null ? rec.gradeRank : (rec.gradeOrder != null ? rec.gradeOrder : rec.schoolRank));
      nm = clsNameOf(rec);
      items.push({ name: nm, score: score, rank: rank, grade: grade, me: clsIsMe(rec) });
    }
    items.sort(function (a, b) {
      var ar = a.rank == null ? 1e9 : a.rank, br = b.rank == null ? 1e9 : b.rank;
      if (ar !== br) return ar - br;
      return (b.score == null ? -1e9 : b.score) - (a.score == null ? -1e9 : a.score);
    });
    var hasName = items.some(function (x) { return !!x.name; });
    var open = !!S.clsOpen[key];
    var h = '<div class="cls-wrap"><button class="ghost-btn cls-toggle" data-act="toggleCls" data-key="' + esc(key) + '">' + (open ? '收起本班成绩明细' : '查看本班成绩明细（' + items.length + ' 人）') + '</button>';
    if (open) {
      h += '<div class="cls-list"><div class="cls-head"><span>班名</span><span>姓名</span><span>分数</span><span>年级</span></div>';
      h += items.map(function (x, idx) {
        return '<div class="cls-row' + (x.me ? ' me' : '') + '"><span class="cr">' + (x.rank != null ? x.rank : (idx + 1)) + '</span><span class="cn">' + esc(x.name || '—') + (x.me ? '<em>我</em>' : '') + '</span><span class="cs">' + (x.score != null ? fmt(x.score) : '—') + '</span><span class="cg">' + (x.grade != null ? x.grade : '—') + '</span></div>';
      }).join('');
      if (!hasName) h += '<div class="dist-note">接口未返回姓名字段（返回字段：' + esc(Object.keys(keys).join(', ')) + '）</div>';
      h += '<div class="dist-note">本班成绩明细仅本机查看，不上传不同步。</div></div>';
    }
    return h + '</div>';
  }
  function rankCardHtml(c, rk, raw, key) {
    if (!rk) return '<div class="skel" style="height:240px;border-radius:22px;margin-bottom:12px"></div>';
    if (rk.err) return '<section class="card rank-card"><div class="card-h"><h3>' + I.target + ' 班级排名段</h3></div><div class="empty" style="padding:16px 6px">' + esc(rk.err) + '</div></section>';
    var col = colorOf(c.courseName), st = rk;
    var h = '<section class="card rank-card"><div class="card-h"><h3>' + I.target + ' 班级排名段</h3><span class="dim" style="font-size:12px">本班 ' + st.n + ' 人</span></div>';
    if (st.myRank != null) {
      var pos = st.myPct <= 10 ? '位于前 10%' : (st.myPct <= 25 ? '位于前 25%' : (st.myPct <= 50 ? '位于中上' : '位于后半段'));
      h += '<div class="rk-hero"><b>第 ' + st.myRank + ' 名</b><span>班级前 ' + fmt(st.myPct) + '% · ' + pos + '</span></div>';
    }
    h += rankBarSvg(st, col);
    h += '<div class="rk-zones">' + st.zones.map(function (z) { return '<span class="rkz' + (z.mine ? ' on' : '') + '">' + z.label + '<b>' + z.n + ' 人</b></span>'; }).join('') + '</div>';
    var facts = [];
    if (st.myRank != null) {
      if (st.same > 1) facts.push(['同分', st.same + ' 人']);
      if (st.myRank <= 1) facts.push(['上一名', '已是班级第 1']);
      else if (st.aboveGap != null && st.aboveGap > 0.001) facts.push(['距上一名', '差 ' + fmt(st.aboveGap) + ' 分（' + fmt(st.aboveScore) + ' 分）']);
      else if (st.aboveGap != null) facts.push(['距上一名', '分差为 0（并列）']);
      if (st.belowGap != null) facts.push(['领先下一名', st.belowGap > 0.001 ? fmt(st.belowGap) + ' 分' : '分差为 0（并列）']);
      facts.push(['年级排名', '第 ' + (c.gradeRank != null ? c.gradeRank : '--') + ' 名' + (c.percentLevel != null ? ' · 超越 ' + fmt(c.percentLevel) + '%' : '')]);
    }
    if (facts.length) h += '<div class="rk-facts">' + facts.map(function (f) { return '<div class="rkf"><span>' + f[0] + '</span><b>' + f[1] + '</b></div>'; }).join('') + '</div>';
    var hasBands = st.bands && st.bands.some(function (b) { return b.n > 0; });
    if (hasBands) {
      var maxN = 1; st.bands.forEach(function (b) { if (b.n > maxN) maxN = b.n; });
      h += '<div class="dist-sub">班级分数段<span>按得分率统计 · 共 ' + st.n + ' 人</span></div>';
      h += '<div class="seg-bars">' + st.bands.map(function (b) {
        return '<div class="seg-row' + (b.mine ? ' mine' : '') + '"><span class="sl">' + b.label + '</span><span class="sb"><i style="width:' + (b.n ? Math.max(4, b.n / maxN * 100).toFixed(1) : 0) + '%;' + (b.mine ? 'background:' + col : '') + '"></i></span><span class="sn">' + b.n + ' 人</span></div>';
      }).join('') + '</div>';
    }
    return h + '<div class="dist-note">按本班提交了本科成绩的同学统计</div>' + (key ? clsDetailHtml(st, raw, key) : '') + '</section>';
  }
  function subHeroHtml(c) {
    var col = colorOf(c.courseName);
    var rate = c.totalScore ? c.score / c.totalScore : 0;
    return '<div class="card sub-hero">' + ringSvg(rate, col) +
      '<div class="sh-info"><div class="sh-score"><b style="color:' + col + '">' + fmt(c.score) + '</b><span>/ ' + fmt(c.totalScore) + '</span></div>' +
      '<div class="sh-name">' + esc(c.courseName) + ' · 满分 ' + fmt(c.totalScore) + '</div>' +
      '<div class="sh-tags"><span class="tagv hi">班级第 ' + (c.classRank != null ? c.classRank : '--') + ' 名</span>' +
      '<span class="tagv">年级第 ' + (c.gradeRank != null ? c.gradeRank : '--') + ' 名</span>' +
      (c.percentLevel != null ? '<span class="tagv">超越 ' + fmt(c.percentLevel) + '%</span>' : '') + '</div></div></div>';
  }
  function subStatHtml(c) {
    var dCls = c.classAvgScore != null ? c.score - c.classAvgScore : null;
    var dGr = c.gradeAvgScore != null ? c.score - c.gradeAvgScore : null;
    return '<div class="stat-grid">' +
      '<div class="sg"><small>班级平均</small><b>' + fmt(c.classAvgScore) + '</b><em class="' + (dCls != null && dCls >= 0 ? 'up' : 'down') + '">' + (dCls != null ? (dCls >= 0 ? '高出 ' : '低于 ') + fmt(Math.abs(dCls)) + ' 分' : '--') + '</em></div>' +
      '<div class="sg"><small>班级最高</small><b>' + fmt(c.classMaxScore) + '</b><em>差距 ' + fmt(c.classMaxScore != null && c.score != null ? c.classMaxScore - c.score : null) + ' 分</em></div>' +
      '<div class="sg"><small>年级平均</small><b>' + fmt(c.gradeAvgScore) + '</b><em class="' + (dGr != null && dGr >= 0 ? 'up' : 'down') + '">' + (dGr != null ? (dGr >= 0 ? '高出 ' : '低于 ') + fmt(Math.abs(dGr)) + ' 分' : '--') + '</em></div>' +
      '<div class="sg"><small>年级最高</small><b>' + fmt(c.gradeMaxScore) + '</b><em>年级排名第 ' + (c.gradeRank != null ? c.gradeRank : '--') + ' 名</em></div>' +
      '</div>';
  }
  function subMoreHtml(c, skipBasic) {
    var items = [];
    function add(label, val, note) {
      items.push('<div class="ms-item"><small>' + label + '</small><b>' + val + '</b><em>' + note + '</em></div>');
    }
    if (c.classMinScore != null) add('班级最低', fmt(c.classMinScore), '班均 ' + fmt(c.classAvgScore));
    if (c.classMedian != null) add('班级中位数', fmt(c.classMedian), '一半同学低于此分');
    if (c.gradeMinScore != null) add('年级最低', fmt(c.gradeMinScore), '年级均 ' + fmt(c.gradeAvgScore));
    if (c.gradeMedian != null) add('年级中位数', fmt(c.gradeMedian), '一半同学低于此分');
    if (!skipBasic) {
      if (c.objectScore != null) add('客观题得分', fmt(c.objectScore) + ' 分', '选择题等客观题');
      if (c.subjectScore != null) add('主观题得分', fmt(c.subjectScore) + ' 分', '填空/解答等主观题');
      if (c.tScore != null) add('T 分', fmt(c.tScore), '标准分（50 为平均）');
      if (c.academicGrade) add('学业等级', esc(c.academicGrade), '老师给定的等级');
    }
    if (!items.length) return '';
    return '<details class="card more-stats"><summary><span>更多统计</span><em>最低分 · 中位数' + (skipBasic ? '' : ' · 客观/主观 · T 分') + '</em></summary>' +
      '<div class="ms-grid">' + items.join('') + '</div></details>';
  }
  function openSubReport(cid) {
    var d = S.detail; if (!d || d.type !== 'exam' || !S.examReport) return;
    var c = null;
    S.examReport.courses.forEach(function (x) { if (String(x.courseId) === String(cid)) c = x; });
    if (!c) return;
    S.sub = { examId: String(d.exam.id), courseId: String(c.courseId), loading: true, err: '', data: null };
    render(); window.scrollTo(0, 0);
    loadSubReport(d.exam, c);
  }
  async function loadSubReport(ex, c, force) {
    var sub = S.sub; if (!sub || sub.examId !== String(ex.id) || sub.courseId !== String(c.courseId)) return;
    var key = ck('sub:' + ex.id + ':' + c.courseId);
    if (force) { delete sub.data; sub.err = ''; K.del(key); }
    if (!sub.data && !sub.err) {
      var cached = K.get(key);
      if (cached && cached.data) { sub.data = cached.data; sub.loading = false; render(); }
    }
    sub.loading = true; if (!sub.data) render();
    var sid = S.profile.studentId;
    var rs = await Promise.all([
      api('POST', '/api/v3/server_exam_report/report/student/courseScore/detail', null, { examId: ex.id, studentId: sid, courseId: c.courseId }),
      fetchClassRanks(ex.id, c.courseId)
    ]);
    var sub2 = S.sub; if (!sub2 || sub2.examId !== String(ex.id) || sub2.courseId !== String(c.courseId)) return;
    sub2.loading = false;
    var o = null;
    if (rs[0] && rs[0].code === 200) o = normSubDetail(rs[0].data);
    var dErr = (!o) ? friendlyMsg(rs[0] && rs[0].msg, '题型数据加载失败') : '';
    if (!o) o = { types: [], qs: [] };
    if (rs[1] && rs[1].list) {
      S.examSubRaw[ex.id + ':' + c.courseId] = rs[1].list;
      var st = rankStats(c, rs[1].list); o.rk = st || { err: '暂无班级排名数据' };
    }
    else o.rk = { err: (rs[1] && rs[1].err) || '排名段数据加载失败' };
    if (!o.types.length && !o.qs.length && dErr && o.rk && o.rk.err) { sub2.err = dErr; sub2.data = null; return render(); }
    sub2.err = ''; sub2.data = o;
    try { K.set(key, { at: Date.now(), data: o }); } catch (e) { }
    render();
  }
  function viewSubReport() {
    var sub = S.sub, d = S.detail, ex = d && d.exam, c = null;
    if (S.examReport) S.examReport.courses.forEach(function (x) { if (String(x.courseId) === String(sub.courseId)) c = x; });
    var h = '<div class="page"><div class="topbar"><button class="icon-btn" data-act="back" aria-label="返回">' + I.back + '</button>' +
      '<div class="tb-title">单科报告' + (c ? ' · ' + esc(c.courseName) : '') + '</div>' +
      '<button class="icon-btn' + (sub.loading ? ' spin' : '') + '" data-act="refreshSub" aria-label="刷新">' + I.refresh + '</button></div>';
    if (!c || !ex) return h + '<div class="card empty"><b>没有找到这一科的成绩</b></div></div>';
    h += subHeroHtml(c) + subStatHtml(c) + subMoreHtml(c, false);
    if (sub.err && !sub.data) {
      return h + '<div class="card empty err"><b>单科报告加载失败</b>' + esc(sub.err) + '<button class="err-btn" data-act="refreshSub">重试</button></div></div>';
    }
    if (!sub.data) {
      return h + '<div class="skel" style="height:186px;border-radius:22px;margin-bottom:12px"></div><div class="skel" style="height:246px;border-radius:22px;margin-bottom:12px"></div>' + skelRows(3) + '</div>';
    }
    var data = sub.data;
    if (data.types && data.types.length) {
      h += '<section class="card qtype-card"><div class="card-h"><h3>' + I.chart + ' 题型得分</h3><span class="dim" style="font-size:12px">共 ' + data.types.length + ' 个题型</span></div>';
      data.types.forEach(function (t) {
        var r = t.max ? t.score / t.max : 0;
        var cls = r >= 0.85 ? 'good' : (r >= 0.6 ? 'mid' : 'bad');
        h += '<div class="qty-row"><div class="qty-top"><span class="qty-name">' + esc(t.name) + '</span>' +
          '<span class="qty-sc"><b>' + fmt(t.score) + '</b>/' + fmt(t.max) + '<em class="' + cls + '">' + pct(r) + '</em></span></div>' +
          '<div class="qty-bar"><i class="' + cls + '" style="width:' + Math.max(2, Math.min(100, r * 100)).toFixed(1) + '%"></i></div></div>';
      });
      h += '</section>';
    }
    h += rankCardHtml(c, data.rk, S.examSubRaw[sub.examId + ':' + sub.courseId], 'sub:' + sub.examId + ':' + sub.courseId);
    if (data.qs && data.qs.length) {
      var lost = data.qs.filter(function (q) { return q.max > 0 && q.score < q.max - 0.001; });
      h += '<section class="card lost-card"><div class="card-h"><h3>' + I.target + ' 失分题与答案</h3><span class="dim" style="font-size:12px">' + (lost.length ? '共 ' + lost.length + ' 题未拿满分' : '全部答对') + '</span></div>';
      if (!lost.length) h += '<div class="empty" style="padding:14px 6px">本科目没有失分题 🎉</div>';
      else lost.forEach(function (q) {
        h += '<div class="lq-row"><div class="lq-head"><span class="qno">' + esc(q.no) + '</span>' + (q.type ? '<span class="qtype">' + esc(q.type) + '</span>' : '') +
          '<span class="qscore ' + (q.score > 0 ? 'part' : 'bad') + '"><b>' + fmt(q.score) + '</b>/' + fmt(q.max) + '</span></div>';
        if (q.mine) h += '<div class="lq-ans"><span class="la me">我的</span><em>' + esc(q.mine) + '</em></div>';
        if (q.correct) h += '<div class="lq-ans"><span class="la right">正确</span><em>' + esc(q.correct) + '</em></div>';
        else if (q.subj) h += '<div class="lq-ans"><span class="la subj">主观题</span><em class="dim">以老师批改和原卷为准</em></div>';
        else h += '<div class="lq-ans"><span class="la subj">答案</span><em class="dim">未录入</em></div>';
        h += '</div>';
      });
      h += '</section>';
    }
    return h + '<div class="dist-note" style="text-align:center">数据来自新教育网页端学生报告接口，仅供本人学习参考。</div></div>';
  }

  function diffCard(qs, ai) {
    if (!ai || !qs || !qs.length) return '';
    var arr = [];
    qs.forEach(function (q) { var d = qDelta(q, ai); if (d != null) arr.push({ q: q, d: d }); });
    if (!arr.length) return '';
    var below = arr.filter(function (x) { return x.d < -0.05; }).sort(function (a, b) { return a.d - b.d; });
    var above = arr.filter(function (x) { return x.d > 0.05; }).sort(function (a, b) { return b.d - a.d; });
    var lose = 0, gain = 0;
    below.forEach(function (x) { lose += -x.d; });
    above.forEach(function (x) { gain += x.d; });
    function row(x, cls) {
      return '<div class="qd-row"><span class="qd-no">' + esc(x.q.no) + '</span><span class="qd-sc">' + fmt(x.q.score) + '/' + fmt(x.q.max) + ' 分</span><span class="qd-d ' + cls + '">' + (cls === 'up' ? '+' : '−') + fmt(Math.abs(x.d)) + ' 分</span></div>';
    }
    var h = '<div class="card qdiff"><div class="card-h"><h3>' + I.target + ' 得分差对比</h3><span class="dim" style="font-size:12px">相对班级平均</span></div>';
    h += '<div class="qd-lead">共 <b>' + arr.length + '</b> 道可对比的题：低于班均 <b class="down">' + below.length + '</b> 道（合计少 ' + fmt(lose) + ' 分），高于班均 <b class="up">' + above.length + '</b> 道（合计多 ' + fmt(gain) + ' 分）。</div>';
    if (below.length) h += '<div class="qd-h down">拉分最多</div>' + below.slice(0, 3).map(function (x) { return row(x, 'down'); }).join('');
    if (above.length) h += '<div class="qd-h up">领先最多</div>' + above.slice(0, 3).map(function (x) { return row(x, 'up'); }).join('');
    return h + '</div>';
  }
  function rptHero(ex, t) {
    function bar(label, v, cls) {
      var w = Math.max(0, Math.min(100, (v || 0) / (t.totalScore || 1) * 100));
      return '<div class="rh-bar"><span class="lb">' + label + '</span><span class="tk"><i class="' + (cls || '') + '" style="width:' + w.toFixed(1) + '%"></i></span><span class="vl">' + fmt(v) + '</span></div>';
    }
    return '<div class="rpt-hero">' +
      '<div class="rh-top"><span class="rh-type">' + esc(ex.typeName || '考试') + '</span><span class="rh-date">' + esc(ex.date) + '</span></div>' +
      '<div class="rh-name">' + esc(ex.name) + '</div>' +
      deltaLine(ex) +
      '<div class="rh-main"><div class="rh-score"><b>' + fmt(t.score) + '</b><span>/ ' + fmt(t.totalScore) + '</span></div>' +
      '<div class="rh-side">' +
      '<div><small>班级排名</small><b>' + (t.classRank != null ? t.classRank : '--') + '<i>名</i></b></div>' +
      '<div><small>年级排名</small><b>' + (t.gradeRank != null ? t.gradeRank : '--') + '<i>名</i></b></div>' +
      '<div><small>超越</small><b>' + fmt(t.percentLevel) + '<i>%</i></b></div>' +
      '</div></div>' +
      '<div class="rh-bars">' + bar('我的得分', t.score) + bar('班级平均', t.classAvgScore, 'avg') + bar('年级平均', t.gradeAvgScore, 'avg') + '</div>' +
      '</div>';
  }
  function subjectRow(c) {
    var col = colorOf(c.courseName);
    var rate = c.totalScore ? c.score / c.totalScore * 100 : 0;
    var avgP = (c.totalScore && c.classAvgScore != null) ? c.classAvgScore / c.totalScore * 100 : null;
    var d = (c.score != null && c.classAvgScore != null) ? c.score - c.classAvgScore : null;
    return '<div class="sub-row" data-act="selCourse" data-cid="' + esc(c.courseId) + '">' +
      '<div class="sub-name"><i style="background:' + col + '"></i>' + esc(c.courseName) + '</div>' +
      '<div class="sub-bar"><div class="sb-track"><i style="width:' + Math.max(2, Math.min(100, rate)).toFixed(1) + '%;background:' + col + '"></i>' +
      (avgP != null ? '<b style="left:' + Math.max(0, Math.min(100, avgP)).toFixed(1) + '%"></b>' : '') + '</div>' +
      '<div class="sub-ranks">班排 #' + (c.classRank != null ? c.classRank : '--') + ' · 年排 #' + (c.gradeRank != null ? c.gradeRank : '--') + '</div></div>' +
      '<div class="sub-score"><b>' + fmt(c.score) + '</b><span>/' + fmt(c.totalScore) + '</span></div>' +
      '<div class="sub-delta ' + (d != null && d >= 0 ? 'up' : 'down') + '">' + (d == null ? '' : (d >= 0 ? '▲' : '▼') + fmt(Math.abs(d))) + '</div>' +
      '</div>';
  }
  function insight(t, arr) {
    var wd = arr.filter(function (c) { return c.delta != null && c.totalScore; });
    if (!wd.length) return '本场考试暂无可对比的学科数据。';
    var sorted = wd.slice().sort(function (a, b) { return (b.delta / b.totalScore) - (a.delta / a.totalScore); });
    var best = sorted[0], worst = sorted[sorted.length - 1];
    var totalD = t.classAvgScore != null ? t.score - t.classAvgScore : null;
    var parts = [];
    parts.push('总分 <b>' + fmt(t.score) + '</b>' + (totalD != null ? (totalD >= 0 ? '，比班级平均高 <b>' + fmt(totalD) + '</b> 分' : '，比班级平均低 <b>' + fmt(-totalD) + '</b> 分') : '') +
      '，班级第 <b>' + (t.classRank != null ? t.classRank : '--') + '</b> 名、年级第 <b>' + (t.gradeRank != null ? t.gradeRank : '--') + '</b> 名。');
    if (best.delta > 0) parts.push('发挥最好的是 <b>' + esc(best.courseName) + '</b>，高出班级平均 <b>' + fmt(best.delta) + '</b> 分（班排 #' + best.classRank + '）。');
    if (worst !== best && worst.delta < 0) parts.push('最需要补的是 <b>' + esc(worst.courseName) + '</b>，低于班级平均 <b>' + fmt(Math.abs(worst.delta)) + '</b> 分（班排 #' + worst.classRank + '）。');
    if (best === worst) parts.push('<b>' + esc(best.courseName) + '</b> 与班级平均基本持平。');
    return parts.join(' ');
  }
  function examOverview(t, courses, ex) {
    var arr = courses.map(function (c) {
      var o = {}; for (var k in c) o[k] = c[k];
      o.delta = (c.score != null && c.classAvgScore != null) ? c.score - c.classAvgScore : null;
      return o;
    });
    if (ex && ex.id != null) ensureExamRank(ex, t);
    var h = '<div class="stat-grid">' +
      '<div class="sg"><small>班级排名</small><b>' + (t.classRank != null ? t.classRank : '--') + '<i>名</i></b><em>班级平均 ' + fmt(t.classAvgScore) + ' 分</em></div>' +
      '<div class="sg"><small>年级排名</small><b>' + (t.gradeRank != null ? t.gradeRank : '--') + '<i>名</i></b><em>年级平均 ' + fmt(t.gradeAvgScore) + ' 分</em></div>' +
      '<div class="sg"><small>班级最高</small><b>' + fmt(t.classMaxScore) + '</b><em>与第一名差 ' + fmt(t.classMaxScore != null && t.score != null ? t.classMaxScore - t.score : null) + ' 分</em></div>' +
      '<div class="sg"><small>年级最高</small><b>' + fmt(t.gradeMaxScore) + '</b><em>超越 ' + fmt(t.percentLevel) + '% 的同学</em></div>' +
      '</div>';
    h += '<section class="card"><div class="card-h"><h3>各科成绩</h3><span class="dim" style="font-size:12px">竖线为班级平均</span></div>' + arr.map(subjectRow).join('') + '</section>';
    if (ex && t.totalScore) { var rkKey = ex.id + ':' + String(t.courseId); h += rankCardHtml(t, S.examRank[rkKey], S.examRaw[rkKey], 'exam:' + rkKey); }
    h += '<section class="card insight"><div class="card-h"><h3>' + I.spark + ' 成绩解读</h3></div><p>' + insight(t, arr) + '</p></section>';
    return h;
  }
  function examQCard(q, ai) {
    var st = q.score >= q.max ? 'ok' : (q.score > 0 ? 'part' : 'bad');
    var mineOk = q.score >= q.max;
    var ans = '';
    if (q.mine) ans += '<span class="ac me ' + (mineOk ? 'ok' : 'bad') + '">我的 ' + esc(q.mine) + '</span>';
    if (q.correct) ans += '<span class="ac right">正确 ' + esc(q.correct) + '</span>';
    else if (!q.subj) ans += '<span class="ac subj">答案未录入</span>';
    if (q.subj) ans += '<span class="ac subj">主观题</span>';
    var dq = qDelta(q, ai), devHtml = '';
    if (dq != null) {
      if (Math.abs(dq) < 0.05) devHtml = '<span class="qdev">与班均持平</span>';
      else devHtml = '<span class="qdev ' + (dq > 0 ? 'up' : 'down') + '">' + (dq > 0 ? '高于' : '低于') + '班均 ' + fmt(Math.abs(dq)) + ' 分</span>';
    }
    return '<div class="card qc ' + st + '">' +
      '<div class="qc-head"><span class="qno">' + esc(q.no) + '</span>' + (q.type ? '<span class="qtype">' + esc(q.type) + '</span>' : '') +
      '<span class="qscore ' + st + '"><b>' + fmt(q.score) + '</b>/' + fmt(q.max) + '</span></div>' +
      (ans ? '<div class="qc-ans">' + ans + '</div>' : '') +
      '<div class="qc-meta">' + devHtml + '<span>班级平均 ' + fmt(q.clsAvg) + ' 分</span>' + (q.clsRatio != null ? '<span>班级得分率 ' + fmt(q.clsRatio) + '%</span>' : '') +
      (q.grRatio != null ? '<span>年级得分率 ' + fmt(q.grRatio) + '%</span>' : '') + '</div>' +
      ((q.raw || q.excellent) ? '<div class="qc-imgs">' +
        (q.raw ? '<div class="qimg" data-act="viewImg" data-url="' + esc(q.raw) + '"><img src="' + esc(q.raw) + '" loading="lazy" onerror="__imgErr(this)" alt="我的作答"><span>我的作答</span></div>' : '') +
        (q.excellent ? '<div class="qimg" data-act="viewImg" data-url="' + esc(q.excellent) + '"><img src="' + esc(q.excellent) + '" loading="lazy" onerror="__imgErr(this)" alt="优秀答卷"><span>优秀答卷</span></div>' : '') +
        '</div>' : '') +
      '</div>';
  }
  function subjectView(ex, c) {
    var col = colorOf(c.courseName);
    var rate = c.totalScore ? c.score / c.totalScore : 0;
    var h = subHeroHtml(c) + subStatHtml(c);
    var tags = [];
    if (c.objectScore != null) tags.push('<span class="tagv">客观题<b>' + fmt(c.objectScore) + '</b>分</span>');
    if (c.subjectScore != null) tags.push('<span class="tagv">主观题<b>' + fmt(c.subjectScore) + '</b>分</span>');
    if (c.tScore != null) tags.push('<span class="tagv">T 分<b>' + fmt(c.tScore) + '</b></span>');
    if (c.academicGrade) tags.push('<span class="tagv">等级<b>' + esc(c.academicGrade) + '</b></span>');
    if (tags.length) h += '<div class="card"><div class="tag-row">' + tags.join('') + '</div></div>';
    h += subMoreHtml(c, true);
    h += '<button class="card sub-report-entry" data-act="openSubReport" data-cid="' + esc(c.courseId) + '">' +
      '<span class="sre-ico">' + I.chart + '</span><span class="sre-txt"><b>单科报告</b><i>题型得分 · 班级排名段与分数段 · 失分题答案</i></span><span class="chev">' + I.chevR + '</span></button>';
    var extra = S.examX[ex.id + ':' + c.courseId];
    h += distCard(c, extra);
    var ai = extra && extra.ai;
    var qs = S.examQs[c.courseId], err = S.examQErr[c.courseId];
    var segHtml = '';
    if (qs && qs.length) {
      var wrongN = qs.filter(function (q) { return !(q.score >= q.max); }).length;
      var belowN = 0;
      if (ai) qs.forEach(function (q) { var d = qDelta(q, ai); if (d != null && d < -0.05) belowN++; });
      segHtml = '<div class="seg small"><button class="' + (S.examQFilter === 'all' ? 'on' : '') + '" data-act="qfilter" data-f="all">全部 ' + qs.length + '</button>' +
        '<button class="' + (S.examQFilter === 'wrong' ? 'on' : '') + '" data-act="qfilter" data-f="wrong">错题 ' + wrongN + '</button>' +
        (belowN ? '<button class="' + (S.examQFilter === 'below' ? 'on' : '') + '" data-act="qfilter" data-f="below">低于班均 ' + belowN + '</button>' : '') + '</div>';
    }
    h += '<div class="sec"><div class="sec-h"><h3>逐题作答</h3>' + segHtml + '</div>';
    if (qs) {
      if (!qs.length) h += '<div class="card empty">本场考试暂无逐题数据</div>';
      else {
        h += diffCard(qs, ai);
        var f = S.examQFilter;
        var list = qs;
        if (f === 'wrong') list = qs.filter(function (q) { return !(q.score >= q.max); });
        else if (f === 'below') list = qs.filter(function (q) { var d = qDelta(q, ai); return d != null && d < -0.05; });
        if (!qs.some(function (q) { return q.hasContent; })) h += '<div class="hint">该考试未上传题目文字，点开下方原卷图片可查看题目</div>';
        h += list.length ? list.map(function (q) { return examQCard(q, ai); }).join('') : '<div class="card empty">' + (f === 'below' ? '没有低于班级平均的题 👍' : '没有错题，全部正确 🎉') + '</div>';
      }
    } else if (err) {
      h += '<div class="card empty"><b>逐题数据加载失败</b>' + esc(err) + '<br><button class="ghost-btn" style="margin:14px auto 0;max-width:140px" data-act="reloadQs" data-cid="' + esc(c.courseId) + '">重试</button></div>';
    } else {
      h += skelRows(4);
    }
    return h + '</div>';
  }
  function viewExamDetail() {
    var d = S.detail, ex = d.exam, rep = S.examReport;
    var h = '<div class="page"><div class="topbar"><button class="icon-btn" data-act="back">' + I.back + '</button><div class="tb-title">' + esc(ex.name) + '</div>' +
      '<button class="icon-btn' + (d.loading ? ' spin' : '') + '" data-act="refreshExam">' + I.refresh + '</button></div>';
    if (d.err && !rep) {
      return h + '<div class="card empty" style="margin-top:24px"><b>暂无成绩报告</b>' + esc(d.err) + '<br><button class="ghost-btn" style="margin:14px auto 0;max-width:140px" data-act="retryExam">重新加载</button></div></div>';
    }
    if (!rep) {
      return h + '<div class="skel sk-card" style="height:264px"></div><div class="chips"><div class="skel" style="width:62px;height:36px;border-radius:20px;flex:none"></div><div class="skel" style="width:62px;height:36px;border-radius:20px;flex:none"></div><div class="skel" style="width:62px;height:36px;border-radius:20px;flex:none"></div><div class="skel" style="width:62px;height:36px;border-radius:20px;flex:none"></div></div>' +
        '<div class="stat-grid"><div class="skel" style="height:84px;border-radius:18px"></div><div class="skel" style="height:84px;border-radius:18px"></div><div class="skel" style="height:84px;border-radius:18px"></div><div class="skel" style="height:84px;border-radius:18px"></div></div>' + skelRows(3) + '</div>';
    }
    var total = rep.total, courses = rep.courses;
    if (!courses.length && !total) {
      return h + '<div class="card empty" style="margin-top:24px"><b>暂无成绩报告</b>该考试没有可显示的成绩</div></div>';
    }
    var sel = S.examSel;
    if (sel !== '1' && !courses.some(function (c) { return String(c.courseId) === String(sel); })) sel = '1';
    var hero = total || courses[0];
    h += rptHero(ex, hero);
    h += '<button class="ghost-btn export-exam" data-act="exportExam">' + I.down + ' 生成成绩单长图</button>';
    if (courses.length > 1 || !total) {
      h += '<div class="chips">';
      if (total) h += '<button class="chip' + (sel === '1' ? ' on' : '') + '" data-act="selCourse" data-cid="1">总分</button>';
      h += courses.map(function (c) { return '<button class="chip' + (String(sel) === String(c.courseId) ? ' on' : '') + '" data-act="selCourse" data-cid="' + esc(c.courseId) + '">' + esc(c.courseName) + '</button>'; }).join('');
      h += '</div>';
    }
    if (sel === '1' && courses.length > 1 && total) {
      h += examOverview(total, courses, ex);
    } else {
      var c = null;
      for (var i = 0; i < courses.length; i++) if (String(courses[i].courseId) === String(sel === '1' ? (courses[0] && courses[0].courseId) : sel)) c = courses[i];
      if (!c) c = courses[0];
      h += subjectView(ex, c);
    }
    return h + '</div>';
  }

  /* ---------------- 作业列表 ---------------- */
  function viewHw() {
    var all = S.hw;
    var h = '<header class="hd"><div><h2>作业</h2><p class="hd-sub">' + (all ? (S.hwTotal + ' 条记录') : '加载中…') + (all && all.length ? ' · 平均得分率 ' + pct(avg(all.filter(function (x) { return x.show && x.max > 0; }).map(function (x) { return x.score / x.max; }))) : '') + '</p></div>' +
      '<button class="icon-btn' + (S.loading ? ' spin' : '') + '" data-act="refresh">' + I.refresh + '</button></header>';
    if (!all) return h + (S.loadErr ? errCard(S.loadErr, 'refresh') : '<div class="skel" style="height:38px;border-radius:20px;margin-bottom:12px"></div>' + skelRows(6));
    if (!all.length) return h + '<div class="card empty"><b>还没有作业记录</b>老师批改的作业会出现在这里</div>';
    var counts = {};
    all.forEach(function (x) { counts[x.course] = (counts[x.course] || 0) + 1; });
    var courses = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
    h += '<div class="tool-row"><div class="search-box"><span class="si">' + I.search + '</span><input id="hwSearch" type="search" placeholder="搜索作业名称 / 科目" value="' + esc(S.hwQuery || '') + '" autocomplete="off"></div></div>';
    h += '<div class="chips"><button class="chip' + (S.filterCourse === 'all' ? ' on' : '') + '" data-act="hwfilter" data-c="all">全部 ' + S.hwTotal + '</button>' +
      courses.map(function (c) { return '<button class="chip' + (S.filterCourse === c ? ' on' : '') + '" data-act="hwfilter" data-c="' + esc(c) + '">' + esc(c) + ' ' + counts[c] + (S.hw.length < S.hwTotal ? '+' : '') + '</button>'; }).join('') + '</div>';
    h += '<div class="chips range"><button class="chip' + (S.hwRange === 'all' ? ' on' : '') + '" data-act="hwrange" data-r="all">全部时间</button>' +
      '<button class="chip' + (S.hwRange === '7' ? ' on' : '') + '" data-act="hwrange" data-r="7">近 7 天</button>' +
      '<button class="chip' + (S.hwRange === '30' ? ' on' : '') + '" data-act="hwrange" data-r="30">近 30 天</button></div>';
    h += '<div id="hwList">' + hwListHtml() + '</div>';
    return h;
  }
  /* 作业列表：科目筛选 + 时间范围 + 关键词，搜索时只换列表不整页重绘 */
  function hwFiltered() {
    var all = S.hw || [];
    var list = S.filterCourse === 'all' ? all : all.filter(function (x) { return x.course === S.filterCourse; });
    if (S.hwRange === '7' || S.hwRange === '30') {
      var lim = addDays(todayStr(), S.hwRange === '7' ? -7 : -30);
      list = list.filter(function (x) { return String(x.date) >= lim; });
    }
    var q = (S.hwQuery || '').trim().toLowerCase();
    if (q) list = list.filter(function (x) { return (String(x.name) + ' ' + String(x.course)).toLowerCase().indexOf(q) >= 0; });
    return list;
  }
  function hwListHtml() {
    var all = S.hw || [];
    var list = hwFiltered(), shown = list.slice(0, S.hwLimit);
    var html = shown.length ? shown.map(hwCard).join('') : '<div class="card empty"><b>没有匹配的作业</b>换个关键词或时间范围试试</div>';
    if (shown.length < list.length) html += '<button class="more" data-act="hwMore">展开剩余 ' + (list.length - shown.length) + ' 条</button>';
    else if (all.length < S.hwTotal) html += '<button class="more" data-act="hwMore">加载更多（已显示 ' + all.length + ' / ' + S.hwTotal + '）</button>';
    return html;
  }
  function hwCard(h) {
    var c = colorOf(h.course);
    var rate = Math.max(0, Math.min(100, h.ratio * 100)), avgR = Math.max(0, Math.min(100, h.clsRatio * 100));
    return '<div class="card hwc" data-act="openHw" data-id="' + esc(h.id) + '">' +
      '<i class="hwc-bar" style="background:' + c + '"></i>' +
      '<div class="hwc-main"><div class="hwc-top"><span class="hwc-course" style="color:' + c + '">' + esc(h.course) + '</span><span class="hwc-date">' + esc(h.date.slice(5)) + '</span></div>' +
      '<div class="hwc-name">' + esc(h.name) + '</div>' +
      '<div class="hwc-meta">' + (h.count ? h.count + ' 题 · ' : '') + '班级平均 ' + fmt(h.clsAvg) + '</div>' +
      (h.show && h.max > 0 ? '<div class="cmpbar"><i class="cmp-me" style="width:' + rate.toFixed(1) + '%;background:' + c + '"></i><b class="cmp-avg" style="left:' + avgR.toFixed(1) + '%"></b></div>' : '') +
      '</div>' +
      '<div class="hwc-right">' + (h.show && h.isSetScore && h.score != null
        ? '<b style="color:' + c + '">' + fmt(h.score) + '</b><i>/ ' + fmt(h.max) + '</i><em class="' + (h.ratio >= h.clsRatio ? 'up' : 'down') + '">' + pct(h.ratio) + '</em>'
        : '<span class="noscore">未公布</span>') + '</div>' +
      '</div>';
  }
  async function moreHw() {
    var all = S.hw || [];
    var list = hwFiltered();
    if (S.hwLimit < list.length) { S.hwLimit += 20; render(); return; }
    if (all.length < S.hwTotal) {
      toast('加载中…');
      await loadHomework(S.hwPage + 1, true);
      render();
    }
  }

  /* ---------------- 作业详情 ---------------- */
  function openHw(id) {
    var h = null, arr = S.hw || [];
    for (var i = 0; i < arr.length; i++) if (String(arr[i].id) === String(id)) h = arr[i];
    if (!h) return;
    S.hwDetail = { hw: h, items: null, loading: !!(h.show && h.isSetScore), err: '', cmp: null };
    S.hwRep = false;
    S.hwCls = null;
    S.detail = null; S.viewer = null;
    S.hwQFilter = 'all';
    if (h.show && h.isSetScore) {
      var cached = K.get(ck('hwans:' + h.id));
      if (cached && cached.data) S.hwDetail.items = cached.data;
      var cc = K.get(ck('hwcmp:' + h.id));
      if (cc && cc.data) S.hwDetail.cmp = cc.data;
    }
    render(); window.scrollTo(0, 0); lastViewKey = currentKey();
    if (h.show && h.isSetScore) { loadHwDetail(false, true); loadHwCmp(h); }
  }
  async function loadHwCmp(h, force) {
    if (!h.show || !h.isSetScore) return;
    var d = S.hwDetail; if (!d || d.hw.id !== h.id) return;
    if (force) d.cmp = null;
    if (d.cmp) return;
    var r = await api('GET', '/api/v3/server_homework/homework/learning/analysis/student/question/info', { homeworkId: h.id, studentId: S.profile.studentId }, null);
    if (!S.hwDetail || S.hwDetail.hw.id !== h.id) return;
    if (r.code === 200 && Array.isArray(r.data) && r.data.length) {
      var m = {};
      r.data.forEach(function (x) {
        var k = String(x.questionNumber || ''); if (!k) return;
        m[k] = { avg: num(x.avgScore), dev: num(x.deviationFromAverage), max: num(x.maxScore), score: num(x.score), clsRate: num(x.scoreClassAverageRate), grRate: num(x.scoreGradeAverageRate) };
      });
      d.cmp = m; K.set(ck('hwcmp:' + h.id), { at: Date.now(), data: m });
    } else if (r.code === 200) { d.cmp = {}; }
    render();
  }
  function hwDelta(x, cmp) {
    var c = cmp && cmp[String(x.no)];
    if (c && c.dev != null) return c.dev;
    if (x.clsAvg != null && x.score != null) return Math.round((x.score - x.clsAvg) * 10) / 10;
    if (c && c.avg != null && x.score != null) return Math.round((x.score - c.avg) * 10) / 10;
    return null;
  }
  function hwAvg(x, cmp) {
    if (x.clsAvg != null) return x.clsAvg;
    var c = cmp && cmp[String(x.no)];
    return c ? c.avg : null;
  }
  async function loadHwDetail(force, noRender) {
    var d = S.hwDetail; if (!d) return;
    var h = d.hw;
    if (!h.show || !h.isSetScore) return;
    if (force) d.items = null;
    d.loading = true; d.err = '';
    if (!noRender) render();   // 刚从 openHw 渲染过（已是加载态）就不再重绘一次，避免入场动画被冲掉
    var r = await api('GET', '/api/v3/server_homework/homework/answer/sheet/student/questions/answer',
      { answerSheetId: h.sheet, studentId: S.profile.studentId, templateId: h.tpl }, null);
    if (!S.hwDetail || S.hwDetail.hw.id !== h.id) return;
    d.loading = false;
    if (r.code === 200 && Array.isArray(r.data)) {
      var items = r.data.map(normHwQ).sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
      d.items = items; K.set(ck('hwans:' + h.id), { at: Date.now(), data: items });
    } else {
      d.err = friendlyMsg(r.msg, '作业逐题数据加载失败');
    }
    render();
  }
  function hwQCard(x, cmp) {
    var ok = x.isCorrect || (x.max > 0 && x.score >= x.max);
    var st = ok ? 'ok' : (x.score > 0 ? 'part' : 'bad');
    var ans = '';
    if (x.mine) ans += '<span class="ac me ' + (ok ? 'ok' : 'bad') + '">我的 ' + esc(x.mine) + '</span>';
    if (x.correct) ans += '<span class="ac right">正确 ' + esc(x.correct) + '</span>';
    else if (!x.subj) ans += '<span class="ac subj">答案未录入</span>';
    if (x.subj) ans += '<span class="ac subj">主观题</span>';
    var avg = hwAvg(x, cmp), dv = hwDelta(x, cmp), devHtml = '';
    if (dv != null) {
      if (Math.abs(dv) < 0.05) devHtml = '<span class="qdev">与班均持平</span>';
      else devHtml = '<span class="qdev ' + (dv > 0 ? 'up' : 'down') + '">' + (dv > 0 ? '高于' : '低于') + '班均 ' + fmt(Math.abs(dv)) + ' 分</span>';
    }
    return '<div class="card qc ' + st + '">' +
      '<div class="qc-head"><span class="qno">' + esc(x.no) + '</span>' + (x.type ? '<span class="qtype">' + esc(x.type) + '</span>' : '') +
      '<span class="qscore ' + st + '"><b>' + fmt(x.score) + '</b>/' + fmt(x.max) + '</span></div>' +
      (ans ? '<div class="qc-ans">' + ans + '</div>' : '') +
      '<div class="qc-meta">' + devHtml + (avg != null ? '<span>班级平均 ' + fmt(avg) + ' 分</span>' : '') +
      (x.clsRatio != null ? '<span>班级得分率 ' + fmt(x.clsRatio) + '%</span>' : '') +
      (x.grRatio != null ? '<span>年级得分率 ' + fmt(x.grRatio) + '%</span>' : '') + '</div>' +
      (x.raw ? '<div class="qc-imgs"><div class="qimg" data-act="viewImg" data-url="' + esc(x.raw) + '"><img src="' + esc(x.raw) + '" loading="lazy" onerror="__imgErr(this)" alt="我的作答"><span>我的作答</span></div></div>' : '') +
      '</div>';
  }
  function hwDiffCard(items, cmp) {
    var arr = [];
    items.forEach(function (x) { var d = hwDelta(x, cmp); if (d != null) arr.push({ q: x, d: d }); });
    if (!arr.length) return '';
    var below = arr.filter(function (x) { return x.d < -0.05; }).sort(function (a, b) { return a.d - b.d; });
    var above = arr.filter(function (x) { return x.d > 0.05; }).sort(function (a, b) { return b.d - a.d; });
    var lose = 0, gain = 0;
    below.forEach(function (x) { lose += -x.d; });
    above.forEach(function (x) { gain += x.d; });
    function row(x, cls) {
      return '<div class="qd-row"><span class="qd-no">' + esc(x.q.no) + '</span><span class="qd-sc">' + fmt(x.q.score) + '/' + fmt(x.q.max) + ' 分</span><span class="qd-d ' + cls + '">' + (cls === 'up' ? '+' : '−') + fmt(Math.abs(x.d)) + ' 分</span></div>';
    }
    var h = '<div class="card qdiff"><div class="card-h"><h3>' + I.target + ' 作业班级对比</h3><span class="dim" style="font-size:12px">相对班级平均</span></div>';
    h += '<div class="qd-lead">共 <b>' + arr.length + '</b> 道可对比的题：低于班均 <b class="down">' + below.length + '</b> 道（合计少 ' + fmt(lose) + ' 分），高于班均 <b class="up">' + above.length + '</b> 道（合计多 ' + fmt(gain) + ' 分）。</div>';
    if (below.length) h += '<div class="qd-h down">低于班均最多</div>' + below.slice(0, 3).map(function (x) { return row(x, 'down'); }).join('');
    if (above.length) h += '<div class="qd-h up">高于班均最多</div>' + above.slice(0, 3).map(function (x) { return row(x, 'up'); }).join('');
    return h + '</div>';
  }
  function viewHwDetail() {
    var d = S.hwDetail, h = d.hw, col = colorOf(h.course);
    var htm = '<div class="page"><div class="topbar"><button class="icon-btn" data-act="back">' + I.back + '</button><div class="tb-title">作业详情</div>' +
      '<button class="icon-btn' + (d.loading ? ' spin' : '') + '" data-act="refreshHw">' + I.refresh + '</button></div>';
    var rate = h.max ? (h.score || 0) / h.max : 0;
    var dlt = (h.score != null && h.clsAvg != null) ? h.score - h.clsAvg : null;
    htm += '<div class="card hw-hero">' +
      '<div class="hw-h1"><span class="hwc-course" style="color:' + col + '">● ' + esc(h.course) + '</span><span class="hwc-date">' + esc(h.date) + '</span>' + (h.count ? '<span class="hwc-date">· ' + h.count + ' 题</span>' : '') + '</div>' +
      '<div class="hw-h2">' + esc(h.name) + '</div>' +
      '<div class="hw-h3">' + ringSvg(rate, col) +
      '<div class="hw-h3-r"><div class="hw-big"><b>' + fmt(h.score) + '</b><span>/ ' + fmt(h.max) + '</span></div>' +
      '<div class="hw-cmp"><span>班级平均 ' + fmt(h.clsAvg) + '（' + pct(h.clsRatio) + '）</span>' +
      (dlt != null ? '<span class="' + (dlt >= 0 ? 'up' : 'down') + '">' + (dlt >= 0 ? '高于' : '低于') + '班级平均 ' + fmt(Math.abs(dlt)) + ' 分</span>' : '') + '</div></div></div>' +
      '<div class="hw-actions"><button class="ghost-btn" data-act="viewHwPaper">' + I.img + ' 查看原卷' + (h.raw.length ? '（' + h.raw.length + ' 页）' : '') + '</button></div>' +
      '</div>';
    if (!h.show || !h.isSetScore) {
      return htm + '<div class="card empty"><b>老师暂未公布分数</b>公布后可以在这里查看逐题得分与原卷</div></div>';
    }
    htm += '<button class="card sub-report-entry" data-act="openHwReport"><span class="sre-ico">' + I.chart + '</span><span class="sre-txt"><b>作业报告</b><i>总得分率 · 题型得分 · 失分题分析 · 班级对比</i></span><span class="chev">' + I.chevR + '</span></button>';
    htm += '<button class="card sub-report-entry" data-act="openHwCls"><span class="sre-ico">' + I.user + '</span><span class="sre-txt"><b>本班作业成绩</b><i>同学总分榜 · 我的排名 · 得分率分布</i></span><span class="chev">' + I.chevR + '</span></button>';
    var items = d.items, cmp = d.cmp;
    if (items) {
      var wrongN = items.filter(function (x) { return !(x.isCorrect || (x.max > 0 && x.score >= x.max)); }).length;
      var belowN = 0;
      items.forEach(function (x) { var dv = hwDelta(x, cmp); if (dv != null && dv < -0.05) belowN++; });
      var f = S.hwQFilter;
      htm += '<div class="sec"><div class="sec-h"><h3>逐题作答</h3><div class="seg small">' +
        '<button class="' + (f === 'all' ? 'on' : '') + '" data-act="hwqfilter" data-f="all">全部 ' + items.length + '</button>' +
        '<button class="' + (f === 'wrong' ? 'on' : '') + '" data-act="hwqfilter" data-f="wrong">错题 ' + wrongN + '</button>' +
        (belowN ? '<button class="' + (f === 'below' ? 'on' : '') + '" data-act="hwqfilter" data-f="below">低于班均 ' + belowN + '</button>' : '') + '</div></div>';
      htm += hwDiffCard(items, cmp);
      var list = items;
      if (f === 'wrong') list = items.filter(function (x) { return !(x.isCorrect || (x.max > 0 && x.score >= x.max)); });
      else if (f === 'below') list = items.filter(function (x) { var dv = hwDelta(x, cmp); return dv != null && dv < -0.05; });
      htm += list.length ? list.map(function (x) { return hwQCard(x, cmp); }).join('') : '<div class="card empty">' + (f === 'below' ? '全部题目都高于班级平均 👍' : '没有错题，全部正确 🎉') + '</div>';
      return htm + '</div></div>';
    }
    if (d.err) {
      return htm + '<div class="card empty"><b>逐题数据加载失败</b>' + esc(d.err) + '<br><button class="ghost-btn" style="margin:14px auto 0;max-width:140px" data-act="reloadHw">重试</button></div></div>';
    }
    return htm + '<div class="sec">' + skelRows(5) + '</div></div>';
  }
  function hwReportTypeRows(items) {
    var map = {}, arr = [];
    items.forEach(function (x) {
      var k = x.type || '其他题型';
      var o = map[k];
      if (!o) { o = map[k] = { name: k, n: 0, score: 0, max: 0 }; arr.push(o); }
      o.n++; o.score += (x.score || 0); o.max += (x.max || 0);
    });
    arr.sort(function (a, b) { return (b.max ? b.score / b.max : 0) - (a.max ? a.score / a.max : 0); });
    return arr;
  }
  function viewHwReport() {
    var d = S.hwDetail, h = d.hw, col = colorOf(h.course);
    var htm = '<div class="page"><div class="topbar"><button class="icon-btn" data-act="back" aria-label="返回">' + I.back + '</button><div class="tb-title">作业报告' + (h.course ? ' · ' + esc(h.course) : '') + '</div><button class="icon-btn' + (d.loading ? ' spin' : '') + '" data-act="refreshHw" aria-label="刷新">' + I.refresh + '</button></div>';
    var rate = h.max ? (h.score || 0) / h.max : 0;
    var dlt = (h.score != null && h.clsAvg != null) ? h.score - h.clsAvg : null;
    htm += '<div class="card sub-hero">' + ringSvg(rate, col) +
      '<div class="sh-info"><div class="sh-score"><b style="color:' + col + '">' + fmt(h.score) + '</b><span>/ ' + fmt(h.max) + '</span></div>' +
      '<div class="sh-name">' + esc(h.name) + ' · 得分率 ' + pct(h.ratio) + '</div>' +
      '<div class="sh-tags"><span class="tagv hi">班级平均 ' + fmt(h.clsAvg) + '</span>' +
      (dlt != null ? '<span class="tagv">' + (dlt >= 0 ? '高于' : '低于') + '班均 ' + fmt(Math.abs(dlt)) + ' 分</span>' : '') +
      '<span class="tagv">班级平均得分率 ' + pct(h.clsRatio) + '</span></div></div></div>';
    var items = d.items, cmp = d.cmp;
    var wrongN = null, lostScore = 0;
    if (items) {
      wrongN = 0;
      items.forEach(function (x) { if (!(x.isCorrect || (x.max > 0 && x.score >= x.max))) { wrongN++; lostScore += Math.max(0, (x.max || 0) - (x.score || 0)); } });
    }
    htm += '<div class="stat-grid">' +
      '<div class="sg"><small>题目数</small><b>' + (items ? items.length : (h.count || '--')) + '</b><em>' + (wrongN != null ? '失分 ' + wrongN + ' 题' : '正在统计') + '</em></div>' +
      '<div class="sg"><small>失分合计</small><b>' + (items ? fmt(lostScore) : '--') + '</b><em>满分 ' + fmt(h.max) + ' 分</em></div>' +
      '<div class="sg"><small>班级平均</small><b>' + fmt(h.clsAvg) + '</b><em>得分率 ' + pct(h.clsRatio) + '</em></div>' +
      '<div class="sg"><small>我的得分率</small><b>' + pct(h.ratio) + '</b><em>' + (dlt != null ? (dlt >= 0 ? '高于' : '低于') + '班均 ' + fmt(Math.abs(dlt)) + ' 分' : '--') + '</em></div>' +
      '</div>';
    if (d.err && !items) {
      return htm + '<div class="card empty err"><b>作业报告加载失败</b>' + esc(d.err) + '<button class="err-btn" data-act="reloadHw">重试</button></div></div>';
    }
    if (!items) {
      return htm + '<div class="skel" style="height:186px;border-radius:22px;margin-bottom:12px"></div>' + skelRows(4) + '</div>';
    }
    var types = hwReportTypeRows(items);
    if (types.length) {
      htm += '<section class="card qtype-card"><div class="card-h"><h3>' + I.chart + ' 题型得分</h3><span class="dim" style="font-size:12px">共 ' + types.length + ' 个题型</span></div>';
      types.forEach(function (t) {
        var r = t.max ? t.score / t.max : 0;
        var cls = r >= 0.85 ? 'good' : (r >= 0.6 ? 'mid' : 'bad');
        htm += '<div class="qty-row"><div class="qty-top"><span class="qty-name">' + esc(t.name) + '</span>' +
          '<span class="qty-sc"><b>' + fmt(t.score) + '</b>/' + fmt(t.max) + '<em class="' + cls + '">' + pct(r) + '</em></span></div>' +
          '<div class="qty-bar"><i class="' + cls + '" style="width:' + Math.max(2, Math.min(100, r * 100)).toFixed(1) + '%"></i></div></div>';
      });
      htm += '</section>';
    }
    var lost = items.filter(function (x) { return !(x.isCorrect || (x.max > 0 && x.score >= x.max)); }).sort(function (a, b) { return ((b.max || 0) - (b.score || 0)) - ((a.max || 0) - (a.score || 0)); });
    htm += '<section class="card lost-card"><div class="card-h"><h3>' + I.target + ' 失分题与答案</h3><span class="dim" style="font-size:12px">' + (lost.length ? '共 ' + lost.length + ' 题未拿满分' : '全部答对') + '</span></div>';
    if (!lost.length) htm += '<div class="empty" style="padding:14px 6px">本次作业全部答对 🎉</div>';
    else lost.forEach(function (q) {
      htm += '<div class="lq-row"><div class="lq-head"><span class="qno">' + esc(q.no) + '</span>' + (q.type ? '<span class="qtype">' + esc(q.type) + '</span>' : '') +
        '<span class="qscore ' + (q.score > 0 ? 'part' : 'bad') + '"><b>' + fmt(q.score) + '</b>/' + fmt(q.max) + '</span></div>';
      if (q.mine) htm += '<div class="lq-ans"><span class="la me">我的</span><em>' + esc(q.mine) + '</em></div>';
      if (q.correct) htm += '<div class="lq-ans"><span class="la right">正确</span><em>' + esc(q.correct) + '</em></div>';
      else if (q.subj) htm += '<div class="lq-ans"><span class="la subj">主观题</span><em class="dim">以老师批改和原卷为准</em></div>';
      else htm += '<div class="lq-ans"><span class="la subj">答案</span><em class="dim">未录入</em></div>';
      htm += '</div>';
    });
    htm += '</section>';
    htm += hwDiffCard(items, cmp);
    return htm + '<div class="dist-note" style="text-align:center">作业报告基于新教育作业接口的得分与逐题班均数据生成，仅供本人学习参考。</div></div>';
  }
  /* ---------------- 本班作业成绩 ---------------- */
  function openHwCls() {
    if (!S.hwDetail) return;
    S.hwCls = { loading: true, err: '', code: null, meta: null, rows: [], maxScore: 0 };
    render(); window.scrollTo(0, 0);
    loadHwCls();
  }
  async function loadHwCls() {
    var d = S.hwDetail, c = S.hwCls; if (!d || !c) return;
    var h = d.hw, p = S.profile || {};
    c.loading = true; c.err = ''; c.code = null; render();
    var cid = h.classId || p.classId || '';
    var maxScore = num(h.max); if (maxScore == null || maxScore <= 0) maxScore = 100;
    var body = {
      classIds: cid !== '' ? [cid] : [],
      templateId: h.tpl || '',
      schoolId: h.schoolId || p.schoolId || '',
      schoolYear: h.schoolYear || (S.year && S.year.name) || p.schoolYearName || '',
      up: maxScore, down: 0,
      gradeId: h.gradeId || p.gradeId || '',
      studentId: p.studentId || ''
    };
    c.maxScore = maxScore;
    var r = null;
    try { r = await bridge.call('POST', '/api/v3/server_homework/homework/report/class/compare/student', null, body); }
    catch (e) { r = { code: -1, msg: '网络不可用：' + (e && e.message ? e.message : e) }; }
    if (!S.hwCls || S.hwCls !== c) return;
    c.loading = false;
    if (r && r.code === 200 && r.data) {
      var dt = r.data || {};
      var info = Array.isArray(dt.info) ? dt.info : (Array.isArray(dt.list) ? dt.list : (Array.isArray(dt.records) ? dt.records : []));
      c.meta = { size: num(dt.size) != null ? num(dt.size) : info.length, avg: num(dt.avgScore), max: num(dt.maxScore), min: num(dt.minScore) };
      var myName = p.name || '', myCode = p.studentCode || '';
      var rows = info.map(function (rec) {
        rec = rec || {};
        var sc = num(rec.totalScore != null ? rec.totalScore : (rec.score != null ? rec.score : rec.studentScore));
        var nm = clsNameOf(rec), code = rec.studentCode || rec.studentNo || rec.stuNo || rec.examNumber || '';
        var me = clsIsMe(rec) || (myName && nm && nm === myName) || (myCode && code && String(code) === String(myCode));
        return { rec: rec, name: nm, score: sc, code: code, me: !!me };
      });
      rows.sort(function (a, b) { return (b.score == null ? -1e9 : b.score) - (a.score == null ? -1e9 : a.score); });
      var prevScore = null, prevRank = 0;
      rows.forEach(function (x, idx) {
        if (x.score == null) { x.rank = null; return; }
        if (prevScore != null && x.score === prevScore) x.rank = prevRank;
        else { x.rank = idx + 1; prevRank = x.rank; prevScore = x.score; }
      });
      c.rows = rows;
    } else {
      c.code = r && r.code != null ? r.code : -1;
      c.err = (r && r.msg) ? String(r.msg) : '接口返回失败';
    }
    render();
  }
  function hwBandOf(rank, total) {
    if (rank == null || !total) return '';
    var r = rank / total;
    if (r <= 0.1) return '前 10%';
    if (r <= 0.25) return '前 25%';
    if (r <= 0.5) return '前 50%';
    return '后 50%';
  }
  function viewHwCls() {
    var d = S.hwDetail, c = S.hwCls, h = d.hw, col = colorOf(h.course);
    var htm = '<div class="page"><div class="topbar"><button class="icon-btn" data-act="back" aria-label="返回">' + I.back + '</button><div class="tb-title">本班作业成绩</div><button class="icon-btn' + (c.loading ? ' spin' : '') + '" data-act="refreshHwCls" aria-label="刷新">' + I.refresh + '</button></div>';
    htm += '<div class="card hw-hero"><div class="hw-h1"><span class="hwc-course" style="color:' + col + '">● ' + esc(h.course) + '</span><span class="hwc-date">' + esc(h.name) + '</span></div>' +
      '<div class="dist-note" style="margin-top:10px;text-align:left">查看本班同学这次作业的总分、排名和分数分布；仅本机展示，不上传、不同步、不缓存。</div></div>';
    if (c.loading) return htm + skelRows(4) + '</div>';
    if (c.err) {
      return htm + '<div class="card empty err"><b>暂时拉不到本班成绩</b>' +
        '<div style="margin-top:8px;word-break:break-all">' + esc(c.err) + '</div>' +
        '<button class="err-btn" data-act="refreshHwCls">重试</button></div></div>';
    }
    if (!c.rows.length) {
      return htm + '<div class="card empty"><b>本班名单为空</b>' +
        '<div class="dist-note" style="margin-top:8px;text-align:left">服务器返回成功，但没有同学的成绩记录。</div>' +
        '<button class="err-btn" data-act="refreshHwCls">重试</button></div></div>';
    }
    var m = c.meta || {}, total = c.rows.length;
    var valid = c.rows.filter(function (x) { return x.score != null; });
    var sum = 0; valid.forEach(function (x) { sum += x.score; });
    var avg = m.avg != null ? m.avg : (valid.length ? sum / valid.length : null);
    var mx = m.max != null ? m.max : (valid.length ? Math.max.apply(null, valid.map(function (x) { return x.score; })) : null);
    var mn = m.min != null ? m.min : (valid.length ? Math.min.apply(null, valid.map(function (x) { return x.score; })) : null);
    var maxScore = c.maxScore || num(h.max) || 100;
    htm += '<div class="stat-grid">' +
      '<div class="sg"><small>名单人数</small><b>' + total + '</b><em>本班同学</em></div>' +
      '<div class="sg"><small>班级平均</small><b>' + (avg != null ? fmt(avg) : '--') + '</b><em>' + (m.avg != null ? '服务器统计' : '本机计算') + '</em></div>' +
      '<div class="sg"><small>最高分</small><b>' + (mx != null ? fmt(mx) : '--') + '</b><em>班级最高</em></div>' +
      '<div class="sg"><small>最低分</small><b>' + (mn != null ? fmt(mn) : '--') + '</b><em>班级最低</em></div>' +
      '</div>';
    var my = null;
    for (var i = 0; i < c.rows.length; i++) if (c.rows[i].me) { my = c.rows[i]; break; }
    if (my && my.score != null) {
      var rate = maxScore > 0 ? my.score / maxScore * 100 : null;
      var diff = avg != null ? my.score - avg : null;
      var ahead = 0, behind = 0;
      c.rows.forEach(function (x) { if (x.score == null) return; if (x.score > my.score) ahead++; else if (x.score < my.score) behind++; });
      htm += '<section class="card"><div class="card-h"><h3>' + I.user + ' 我的成绩</h3><span class="dim" style="font-size:12px">' + (my.rank != null ? hwBandOf(my.rank, total) : '') + '</span></div>' +
        '<div class="hwc-me"><div><div class="hwc-me-title">我的总分</div><div class="hwc-me-score">' + fmt(my.score) + '<small> / ' + fmt(maxScore) + '</small></div></div>' +
        '<div class="hwc-me-rank"><b>' + (my.rank != null ? '第 ' + my.rank : '—') + '</b><small>共 ' + total + ' 人</small></div></div>' +
        '<div class="stat-grid" style="margin-bottom:0">' +
        '<div class="sg"><small>得分率</small><b>' + (rate != null ? fmt(rate) + '%' : '--') + '</b><em>我的得分 / 满分</em></div>' +
        '<div class="sg"><small>与班均差</small><b class="' + (diff == null ? '' : (diff >= 0 ? 'up' : 'down')) + '">' + (diff != null ? (diff > 0 ? '+' : '') + fmt(diff) : '--') + '</b><em>' + (diff != null ? (diff >= 0 ? '高于' : '低于') + '班级平均' : '暂无数据') + '</em></div>' +
        '<div class="sg"><small>超过人数</small><b>' + behind + '</b><em>同班共 ' + total + ' 人</em></div>' +
        '<div class="sg"><small>排在我前面</small><b>' + ahead + '</b><em>分数高于我</em></div>' +
        '</div></section>';
    }
    var buckets = [
      { lb: '≥ 90%', min: 90, max: 1e9 }, { lb: '80–89%', min: 80, max: 90 }, { lb: '70–79%', min: 70, max: 80 },
      { lb: '60–69%', min: 60, max: 70 }, { lb: '< 60%', min: -1, max: 60 }
    ];
    buckets.forEach(function (b) { b.n = 0; });
    valid.forEach(function (x) {
      var r = maxScore > 0 ? x.score / maxScore * 100 : 0;
      for (var j = 0; j < buckets.length; j++) if (r >= buckets[j].min && r < buckets[j].max) { buckets[j].n++; break; }
    });
    var bmax = 0; buckets.forEach(function (b) { if (b.n > bmax) bmax = b.n; });
    htm += '<section class="card"><div class="card-h"><h3>' + I.chart + ' 得分率分布</h3><span class="dim" style="font-size:12px">满分 ' + fmt(maxScore) + ' 分</span></div><div class="hwc-bar">';
    buckets.forEach(function (b) {
      var w = bmax ? Math.max(b.n ? 4 : 0, Math.round(b.n / bmax * 100)) : 0;
      var p = valid.length ? Math.round(b.n / valid.length * 100) : 0;
      htm += '<div class="hwc-bar-row"><span class="lb">' + b.lb + '</span><span class="bt"><i style="width:' + w + '%"></i></span><span class="nm">' + b.n + '人 · ' + p + '%</span></div>';
    });
    htm += '</div></section>';
    htm += '<section class="card"><div class="card-h"><h3>' + I.user + ' 同学总分榜</h3><span class="dim" style="font-size:12px">从高到低 · 同分并列</span></div>';
    htm += '<div class="cls-list"><div class="cls-head"><span>排名</span><span>姓名</span><span>总分</span><span>学号</span></div>';
    htm += c.rows.map(function (x) {
      var me = !!x.me;
      return '<div class="cls-row' + (me ? ' me' : '') + '"><span class="cr">' + (x.rank != null ? x.rank : '—') + '</span>' +
        '<span class="cn">' + esc(x.name || '—') + (me ? '<em>我</em>' : '') + '</span>' +
        '<span class="cs">' + (x.score != null ? fmt(x.score) : '—') + '</span>' +
        '<span class="cg" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(x.code || '—') + '</span></div>';
    }).join('');
    htm += '</div>';
    htm += '<div class="dist-note">数据来自新教育服务器返回，仅本机查看，不上传、不同步、不缓存。</div></section></div>';
    return htm;
  }
  async function openHwPaper() {
    var d = S.hwDetail; if (!d) return;
    var h = d.hw, urls = h.raw.slice();
    toast('正在加载原卷…');
    try {
      var r = await api('GET', '/api/v3/server_homework/homework/answer/sheet/rawScan',
        { answerSheetId: h.sheet, schoolId: h.schoolId || S.profile.schoolId, schoolYearName: (S.year && S.year.name) || S.profile.schoolYearName }, null);
      if (r.code === 200 && r.data && r.data.length) {
        var traced = String(r.data[0].rawScan || '').split(',').filter(Boolean);
        if (traced.length) urls = traced;
      }
    } catch (e) { }
    if (!urls.length) { toast('暂无原卷图片'); return; }
    S.viewer = { urls: urls, idx: 0, title: h.course + ' · 原卷', zoom: 1 }; render();
  }

  /* ---------------- 学习诊断 ---------------- */
  function findExam(id) {
    var arr = S.exams || [];
    for (var i = 0; i < arr.length; i++) if (String(arr[i].id) === String(id)) return arr[i];
    return null;
  }
  function openAna(tab) {
    S.analysis = { tab: tab || 'trend', subject: '总分', mode: 'rate', cmpA: '', cmpB: '', typeSubject: '', goalScore: '', goalRank: '', goalRes: null, ready: false, loading: true, progress: '' };
    S.detail = null; S.hwDetail = null; S.hwRep = false; S.hwCls = null; S.viewer = null; S.about = false; S.yearPick = false;
    render(); window.scrollTo(0, 0);
    ensureAnalysisData(true);
  }
  async function ensureAnalysisData(first) {
    var a = S.analysis; if (!a) return;
    if (a.loading && !first) return;
    var need = (S.exams || []).filter(function (e) { return !reportOf(e.id); });
    if (!need.length) {
      a.loading = false; a.ready = true; render();
      if (S.analysis === a && a.tab === 'type') ensureTypeScan(a.typeSubject);
      return;
    }
    a.loading = true; a.progress = '0/' + need.length;
    if (!first) render();   // 刚从 openAna 渲染过（已是加载态）就不再重绘一次，避免入场动画被冲掉
    try {
      await loadReports(S.exams || [], function (d, t) {
        if (S.analysis === a) { a.progress = d + '/' + t; render(); }
      });
    } catch (e) { }
    a.loading = false;
    if (S.analysis !== a) return;
    a.ready = true; render();
    if (a.tab === 'type') ensureTypeScan(a.typeSubject);
  }
  function repCoursesAll() {
    var set = {}, list = [];
    (S.exams || []).forEach(function (e) {
      var r = reportOf(e.id); if (!r || !r.courses) return;
      r.courses.forEach(function (c) { if (c.courseName && !set[c.courseName]) { set[c.courseName] = 1; list.push(c.courseName); } });
    });
    list.sort(function (a, b) {
      var ia = SUBJECT_ORDER.indexOf(a), ib = SUBJECT_ORDER.indexOf(b);
      if (ia < 0) ia = 99; if (ib < 0) ib = 99;
      return ia - ib;
    });
    return list;
  }
  function seriesFor(subject) {
    var arr = (S.exams || []).slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    var out = [];
    arr.forEach(function (e) {
      if (subject === '总分') {
        if (!e.multi || e.total == null || e.score == null) return;
        out.push({ date: e.date, name: e.name, score: e.score, total: e.total, rate: e.score / e.total * 100, classRank: e.classRank, gradeRank: e.gradeRank, clsAvg: e.classAvg, delta: (e.classAvg != null ? e.score - e.classAvg : null), did: e.id });
        return;
      }
      var r = reportOf(e.id); if (!r || !r.courses || !r.courses.length) return;
      for (var i = 0; i < r.courses.length; i++) {
        var c = r.courses[i];
        if (c.courseName === subject && c.totalScore && c.score != null) {
          out.push({ date: e.date, name: e.name, score: c.score, total: c.totalScore, rate: c.score / c.totalScore * 100, classRank: c.classRank, gradeRank: c.gradeRank, clsAvg: c.classAvgScore, delta: (c.classAvgScore != null ? c.score - c.classAvgScore : null), did: e.id });
        }
      }
    });
    return out;
  }
  function latestBigReport() {
    var best = null;
    (S.exams || []).forEach(function (e) {
      var r = reportOf(e.id); if (!r || !r.courses || r.courses.length < 2) return;
      if (!best || r.courses.length > best.r.courses.length || (r.courses.length === best.r.courses.length && String(e.date) > String(best.e.date))) best = { e: e, r: r };
    });
    return best;
  }
  function radarSvg(items) {
    var W = 340, H = 304, cx = 170, cy = 152, R = 88, n = items.length;
    if (n < 3) return '';
    function ang(i) { return (-90 + i * 360 / n) * Math.PI / 180; }
    function pt(i, v) { var a = ang(i), rr = R * Math.max(0, Math.min(1, v / 100)); return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]; }
    function poly(vals) { return vals.map(function (v, i) { var p = pt(i, v); return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); }
    var s = '<svg class="radar" viewBox="0 0 ' + W + ' ' + H + '">';
    [25, 50, 75, 100].forEach(function (lv) {
      s += '<polygon points="' + poly(items.map(function () { return lv; })) + '" fill="none" style="stroke:var(--line)" stroke-width="1"/>';
    });
    for (var i = 0; i < n; i++) { var pe = pt(i, 100); s += '<line x1="' + cx + '" y1="' + cy + '" x2="' + pe[0].toFixed(1) + '" y2="' + pe[1].toFixed(1) + '" style="stroke:var(--line)" stroke-width="1"/>'; }
    s += '<polygon points="' + poly(items.map(function (x) { return x.avg || 0; })) + '" fill="rgba(154,161,185,.20)" stroke="#9AA1B9" stroke-width="1.6" stroke-dasharray="4 3"/>';
    s += '<polygon points="' + poly(items.map(function (x) { return x.me || 0; })) + '" fill="rgba(91,108,255,.22)" stroke="#5B6CFF" stroke-width="2.2" stroke-linejoin="round"/>';
    items.forEach(function (x, i) {
      var p = pt(i, 100), a = ang(i), cs = Math.cos(a), sn = Math.sin(a);
      var lx = cx + (R + 26) * cs, ly = cy + (R + 26) * sn;
      var anchor = Math.abs(cs) < 0.25 ? 'middle' : (cs > 0 ? 'start' : 'end');
      var dy = sn > 0.5 ? 10 : (sn < -0.5 ? -4 : 0);
      s += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="0" fill="none"/>';
      s += '<text x="' + lx.toFixed(1) + '" y="' + (ly + dy).toFixed(1) + '" text-anchor="' + anchor + '" font-size="11.5" font-weight="700" style="fill:var(--text)">' + esc(x.name) + '</text>';
      s += '<text x="' + lx.toFixed(1) + '" y="' + (ly + dy + 13).toFixed(1) + '" text-anchor="' + anchor + '" font-size="10" style="fill:var(--text3)">' + Math.round(x.me) + '% / 均' + Math.round(x.avg) + '%</text>';
    });
    return s + '</svg>';
  }
  function anaTrend(a) {
    var subs = ['总分'].concat(repCoursesAll());
    if (subs.indexOf(a.subject) < 0) a.subject = '总分';
    var pts = seriesFor(a.subject);
    var h = '';
    var lb = latestBigReport();
    if (lb) {
      var items = lb.r.courses.filter(function (c) { return c.totalScore && c.score != null; }).map(function (c) {
        return { name: c.courseName, me: c.score / c.totalScore * 100, avg: (c.classAvgScore != null ? c.classAvgScore / c.totalScore * 100 : 0) };
      });
      if (items.length >= 3) {
        var diffCnt = items.filter(function (x) { return x.me >= x.avg; }).length;
        h += '<section class="card radar-card"><div class="card-h"><h3>各科得分率雷达</h3><span class="dim" style="font-size:12px">' + esc(lb.e.date) + '</span></div>' + radarSvg(items) +
          '<div class="radar-legend"><span><i class="rl me"></i>我的得分率</span><span><i class="rl avg"></i>班级平均</span></div>' +
          '<p class="radar-tip">这次考试有 <b>' + diffCnt + '</b> / ' + items.length + ' 科达到或超过班级平均。</p></section>';
      }
    }
    h += '<div class="chips">' + subs.map(function (s) { return '<button class="chip' + (a.subject === s ? ' on' : '') + '" data-act="anaSubject" data-s="' + esc(s) + '">' + esc(s) + '</button>'; }).join('') + '</div>';
    var modes = { rate: '得分率', classRank: '班级排名', gradeRank: '年级排名' };
    h += '<section class="card trend-card"><div class="card-h"><h3>' + esc(a.subject) + '走势</h3><div class="seg small">' +
      Object.keys(modes).map(function (k) { return '<button class="' + (a.mode === k ? 'on' : '') + '" data-act="anaMode" data-mode="' + k + '">' + modes[k] + '</button>'; }).join('') + '</div></div>';
    var valid = pts.filter(function (p) { return a.mode === 'rate' ? p.rate != null : p[a.mode] != null; });
    if (valid.length >= 2) {
      h += chartSvg(valid.map(function (p) { return a.mode === 'rate' ? p.rate : p[a.mode]; }), valid.map(function (p) { return mdShort(p.date); }), {
        w: 560, h: 186, invert: a.mode !== 'rate', stroke: '#5B6CFF', dot: '#5B6CFF',
        fmt: a.mode === 'rate' ? function (v) { return Math.round(v) + '%'; } : function (v) { return '#' + Math.round(v); }
      });
    } else if (valid.length === 1) {
      h += '<div class="hint" style="margin:18px 0 10px;text-align:center">目前只有 1 次记录，多考几次就能看到曲线</div>';
    } else {
      h += '<div class="hint" style="margin:18px 0 10px;text-align:center">还没有「' + esc(a.subject) + '」的可用记录</div>';
    }
    h += '</section>';
    if (pts.length) {
      h += '<section class="card"><div class="card-h"><h3>历次记录</h3><span class="dim" style="font-size:12px">共 ' + pts.length + ' 次</span></div>';
      h += pts.slice().reverse().map(function (p) {
        var d = p.delta, dr = (d != null && p.total) ? d / p.total * 100 : null;
        return '<div class="pt-row"><div class="pt-main"><b>' + fmt(p.score) + '</b><span>/' + fmt(p.total) + '</span><i>' + esc(p.name) + '</i></div>' +
          '<div class="pt-side"><span>' + esc(p.date) + ' · ' + p.rate.toFixed(1) + '%</span>' +
          (d != null ? '<em class="' + (d >= 0 ? 'up' : 'down') + '">' + (d >= 0 ? '高于班均 +' : '低于班均 ') + fmt(d) + (dr != null ? '（' + (dr >= 0 ? '+' : '') + fmt(dr) + '个百分点）' : '') + '</em>' : '') +
          '</div></div>';
      }).join('') + '</section>';
    }
    return h;
  }
  /* ---- 题型得分率 ---- */
  async function getExamQsCached(examId, cid) {
    var key = ck('qs:' + examId + ':' + cid);
    var c = K.get(key); if (c && c.data) return c.data;
    var r = await api('POST', '/api/v3/server_exam_new/sheet/question/student/course/answer/list', null, { examId: examId, studentId: S.profile.studentId, courseId: cid });
    if (r && r.code === 200 && Array.isArray(r.data)) {
      var qs = r.data.map(normExamQ).sort(function (a, b) { return a.order - b.order; });
      K.set(key, { at: Date.now(), data: qs });
      return qs;
    }
    return [];
  }
  async function getHwQsCached(hw) {
    var key = ck('hwans:' + hw.id);
    var c = K.get(key); if (c && c.data) return c.data;
    var r = await api('GET', '/api/v3/server_homework/homework/answer/sheet/student/questions/answer', { answerSheetId: hw.sheet, studentId: S.profile.studentId, templateId: hw.tpl }, null);
    if (r && r.code === 200 && Array.isArray(r.data)) {
      var items = r.data.map(normHwQ).sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
      K.set(key, { at: Date.now(), data: items });
      return items;
    }
    return [];
  }
  function ensureTypeScan(subject) {
    if (!subject || !S.analysis) return;
    if (!S.anaType[subject]) startTypeScan(subject);
  }
  async function startTypeScan(subject) {
    if (!S.analysis) return;
    var st = S.anaType[subject] = { loading: true, done: 0, total: 0, types: null, err: '' };
    render();
    var tasks = [];
    var examsDesc = (S.exams || []).slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    examsDesc.forEach(function (e) {
      var r = reportOf(e.id); if (!r || !r.courses) return;
      var c = null; r.courses.forEach(function (x) { if (x.courseName === subject) c = x; });
      if (c && c.courseId) tasks.push({ kind: 'exam', examId: e.id, cid: c.courseId });
    });
    (S.hw || []).filter(function (x) { return x.course === subject && x.show && x.isSetScore && x.sheet && x.tpl; }).slice(0, 12).forEach(function (hw) { tasks.push({ kind: 'hw', hw: hw }); });
    st.total = tasks.length;
    if (!tasks.length) { st.loading = false; st.types = []; if (S.analysis) render(); return; }
    var map = {};
    function add(type, score, max, kind) {
      type = String(type || '未分类').trim() || '未分类'; if (!max) return;
      var o = map[type] || (map[type] = { name: type, score: 0, max: 0, n: 0 });
      o.score += score; o.max += max; o.n++; o[kind] = (o[kind] || 0) + 1;
    }
    for (var i = 0; i < tasks.length; i++) {
      if (S.anaType[subject] !== st) return;
      var t = tasks[i];
      try {
        if (t.kind === 'exam') {
          var qs = await getExamQsCached(t.examId, t.cid);
          (qs || []).forEach(function (q) { add(q.type, q.score, q.max, 'exam'); });
        } else {
          var items = await getHwQsCached(t.hw);
          (items || []).forEach(function (q) { add(q.type, q.score, q.max, 'hw'); });
        }
      } catch (e) { }
      st.done = i + 1;
      if (S.anaType[subject] !== st) return;
      if (S.analysis && S.analysis.tab === 'type') render();
    }
    st.loading = false;
    st.types = Object.keys(map).map(function (k) {
      var o = map[k]; o.ratio = o.max ? o.score / o.max * 100 : 0; return o;
    }).sort(function (p, q) { return p.ratio - q.ratio; });
    if (S.analysis) render();
  }
  function anaType(a) {
    var subs = repCoursesAll();
    if (!subs.length) return '<div class="card empty"><b>暂无科目数据</b>等有考试报告后再来</div>';
    if (subs.indexOf(a.typeSubject) < 0) a.typeSubject = subs[0];
    var h = '<div class="chips">' + subs.map(function (s) { return '<button class="chip' + (a.typeSubject === s ? ' on' : '') + '" data-act="anaTypeSub" data-s="' + esc(s) + '">' + esc(s) + '</button>'; }).join('') + '</div>';
    var st = S.anaType[a.typeSubject];
    if (!st || (!st.types && st.loading)) {
      return h + '<div class="card empty" style="padding:30px 20px"><b>正在统计「' + esc(a.typeSubject) + '」的题型得分率…</b><span class="dim" style="font-size:13px;display:block;margin-top:6px">' + (st && st.total ? ('已读 ' + st.done + ' / ' + st.total + ' 份试卷') : '准备中') + '</span><div class="skel" style="height:8px;border-radius:6px;margin-top:16px"></div></div>' + skelRows(3);
    }
    if (st.err) return h + '<div class="card empty"><b>统计失败</b>' + esc(friendlyMsg(st.err, '题型统计没跑完，请重试')) + '<button class="err-btn" data-act="anaRefresh">重试</button></div>';
    if (!st.types || !st.types.length) return h + '<div class="card empty"><b>还没有「' + esc(a.typeSubject) + '」的逐题数据</b>等老师上传带逐题批改的考试或作业后再来看看</div>';
    h += '<section class="card"><div class="card-h"><h3>' + esc(a.typeSubject) + ' · 题型得分率</h3><span class="dim" style="font-size:12px">' + st.total + ' 份试卷</span></div>';
    h += st.types.map(function (t) {
      var col = t.ratio >= 85 ? 'var(--green)' : (t.ratio >= 60 ? 'var(--amber)' : 'var(--red)');
      return '<div class="ty-row"><div class="ty-top"><b>' + esc(t.name) + '</b><span>' + t.n + ' 题 · ' + fmt(t.score) + '/' + fmt(t.max) + ' 分</span><em style="color:' + col + '">' + t.ratio.toFixed(1) + '%</em></div>' +
        '<div class="ty-bar"><i style="width:' + Math.max(2, Math.min(100, t.ratio)).toFixed(1) + '%;background:' + col + '"></i></div></div>';
    }).join('') + '</section>';
    h += '<div class="hint hint-l">统计范围：本学年「' + esc(a.typeSubject) + '」的所有考试，以及最近最多 12 次已批改作业的逐题数据。按得分率从低到高排，红 = 低于 60%，黄 = 60%～85%，绿 = 85% 以上。这部分数据来自逐题批改，仅供参考。</div>';
    return h;
  }
  /* ---- 跨考试对比 ---- */
  function anaCmp(a) {
    var withRep = (S.exams || []).filter(function (e) { var r = reportOf(e.id); return r && r.courses && r.courses.length; });
    if (withRep.length < 2) return '<div class="card empty"><b>至少需要 2 次有成绩的考试</b>才能对比，等下次考完再来</div>';
    withRep.sort(function (x, y) { return String(x.date).localeCompare(String(y.date)); });
    var ids = withRep.map(function (e) { return String(e.id); });
    if (ids.indexOf(String(a.cmpA)) < 0) a.cmpA = ids[ids.length - 2];
    if (ids.indexOf(String(a.cmpB)) < 0) a.cmpB = ids[ids.length - 1];
    function opts(sel) {
      return withRep.map(function (e) {
        var nm = e.name.length > 15 ? e.name.slice(0, 15) + '…' : e.name;
        return '<option value="' + esc(e.id) + '"' + (String(e.id) === String(sel) ? ' selected' : '') + '>' + esc(e.date + ' ' + nm) + '</option>';
      }).join('');
    }
    var h = '<section class="card"><div class="cmp-sel"><label><small>考试 A（较早）</small><select id="cmpA">' + opts(a.cmpA) + '</select></label><div class="cmp-arrow">→</div><label><small>考试 B（较新）</small><select id="cmpB">' + opts(a.cmpB) + '</select></label></div></section>';
    var exA = findExam(a.cmpA), exB = findExam(a.cmpB);
    if (!exA || !exB) return h;
    if (String(exA.id) === String(exB.id)) return h + '<div class="card empty"><b>两次选了同一场考试</b>换一场再对比</div>';
    var rA = reportOf(exA.id), rB = reportOf(exB.id);
    var rows = [];
    if (rA.total && rB.total && rA.total.totalScore && rB.total.totalScore) {
      rows.push({ name: '总分', total: true, rateA: rA.total.score / rA.total.totalScore * 100, rateB: rB.total.score / rB.total.totalScore * 100, dA: rA.total.classAvgScore != null ? rA.total.score - rA.total.classAvgScore : null, dB: rB.total.classAvgScore != null ? rB.total.score - rB.total.classAvgScore : null, rankA: rA.total.classRank, rankB: rB.total.classRank, gA: rA.total.gradeRank, gB: rB.total.gradeRank, sA: rA.total.score, sB: rB.total.score, tA: rA.total.totalScore, tB: rB.total.totalScore });
    }
    (rB.courses || []).forEach(function (cb) {
      var ca = null; (rA.courses || []).forEach(function (x) { if (x.courseName === cb.courseName) ca = x; });
      if (!ca || !ca.totalScore || !cb.totalScore || ca.score == null || cb.score == null) return;
      rows.push({ name: cb.courseName, rateA: ca.score / ca.totalScore * 100, rateB: cb.score / cb.totalScore * 100, dA: ca.classAvgScore != null ? ca.score - ca.classAvgScore : null, dB: cb.classAvgScore != null ? cb.score - cb.classAvgScore : null, rankA: ca.classRank, rankB: cb.classRank, gA: ca.gradeRank, gB: cb.gradeRank, sA: ca.score, sB: cb.score, tA: ca.totalScore, tB: cb.totalScore });
    });
    var subs = rows.filter(function (x) { return !x.total; });
    h += '<section class="card"><div class="card-h"><h3>对比结果</h3><span class="dim" style="font-size:12px">' + esc(mdShort(exA.date)) + ' → ' + esc(mdShort(exB.date)) + '</span></div>';
    if (!rows.length) return h + '<div class="hint" style="margin:12px 0 0;text-align:left">两场考试没有共同的科目，无法对比</div></section>';
    if (subs.length) {
      var sorted = subs.slice().sort(function (p, q) { return (q.rateB - q.rateA) - (p.rateB - p.rateA); });
      var best = sorted[0], worst = sorted[sorted.length - 1];
      var tips = '';
      if (best.rateB - best.rateA > 0.01) tips += '<span class="cmp-tip up">进步最大：' + esc(best.name) + ' 得分率 +' + fmt(best.rateB - best.rateA) + ' 个百分点</span>';
      if (worst.rateB - worst.rateA < -0.01) tips += '<span class="cmp-tip down">退步最大：' + esc(worst.name) + ' 得分率 ' + fmt(worst.rateB - worst.rateA) + ' 个百分点</span>';
      if (tips) h += '<div class="cmp-sum">' + tips + '</div>';
    }
    h += rows.map(function (r) {
      var dRate = r.rateB - r.rateA, dd = (r.dA != null && r.dB != null) ? r.dB - r.dA : null;
      var sTxt = (r.sA != null ? '<span class="cmp-sc">' + fmt(r.sA) + ' → ' + fmt(r.sB) + '</span>' : '');
      return '<div class="cmp-row' + (r.total ? ' tot' : '') + '">' +
        '<div class="cr-top"><b>' + esc(r.name) + '</b>' + sTxt + '<em class="' + (dRate >= 0 ? 'up' : 'down') + '">' + (dRate >= 0 ? '+' : '') + fmt(dRate) + ' 个百分点</em></div>' +
        '<div class="cr-mid"><div class="cr-rates"><span>' + r.rateA.toFixed(1) + '%</span><i>→</i><span>' + r.rateB.toFixed(1) + '%</span></div>' +
        '<div class="cr-sub">' + (r.dA != null && r.dB != null ? ('较班均 ' + (r.dA >= 0 ? '+' : '') + fmt(r.dA) + ' → ' + (r.dB >= 0 ? '+' : '') + fmt(r.dB) + (dd != null ? '（' + (dd >= 0 ? '+' : '') + fmt(dd) + '）' : '')) : '') + '</div></div>' +
        '<div class="cr-rank">班 #' + (r.rankA != null ? r.rankA : '--') + '→#' + (r.rankB != null ? r.rankB : '--') + ' · 年 #' + (r.gA != null ? r.gA : '--') + '→#' + (r.gB != null ? r.gB : '--') + '</div>' +
        '</div>';
    }).join('');
    return h + '</section>';
  }
  /* ---- 目标测算 ---- */
  function goalBase() {
    var multi = (S.exams || []).filter(function (e) { return e.multi && e.total > 0; }).sort(function (x, y) { return String(y.date).localeCompare(String(x.date)); });
    for (var i = 0; i < multi.length; i++) { var r = reportOf(multi[i].id); if (r && r.total && r.courses && r.courses.length && r.total.totalScore) return { e: multi[i], r: r }; }
    return null;
  }
  function anaGoal(a) {
    var lb = goalBase();
    if (!lb) return '<div class="card empty"><b>还没有多科校考成绩</b>有校考成绩后才能做目标测算</div>';
    var t = lb.r.total;
    var nm = lb.e.name.length > 12 ? lb.e.name.slice(0, 12) + '…' : lb.e.name;
    var h = '<section class="card goal-card"><div class="card-h"><h3>目标测算</h3><span class="dim" style="font-size:12px">基准：' + esc(lb.e.date + ' ' + nm) + '</span></div>' +
      '<div class="goal-base"><div><small>当前总分</small><b>' + fmt(t.score) + '<i> / ' + fmt(t.totalScore) + '</i></b></div><div><small>班级排名 / 年级排名</small><b>#' + (t.classRank != null ? t.classRank : '--') + '<i> / </i>#' + (t.gradeRank != null ? t.gradeRank : '--') + '</b></div></div>' +
      '<div class="goal-inputs"><label><small>目标总分</small><input id="goalScore" type="number" inputmode="decimal" placeholder="如 650" value="' + esc(a.goalScore) + '"></label>' +
      '<label><small>目标年级名次</small><input id="goalRank" type="number" inputmode="numeric" placeholder="如 200" value="' + esc(a.goalRank) + '"></label></div>' +
      '<button class="btn-grad goal-btn" data-act="goalCalc">' + I.target + ' 开始测算</button>' +
      '<div class="hint hint-l" style="margin-top:12px">目标总分、目标年级名次填一个或两个都填。名次按你本学年各次校考的「得分率 — 年级名次」关系粗略估算。</div></section>';
    if (a.goalRes && a.goalRes.html) h += a.goalRes.html;
    return h;
  }
  function buildPlan(courses, need) {
    var list = courses.filter(function (c) { return c.totalScore && c.score != null; }).map(function (c) {
      return { courseName: c.courseName, from: c.score, total: c.totalScore, gap: c.classAvgScore != null ? Math.max(0, c.classAvgScore - c.score) : 0, prev: 0 };
    });
    var plan = [], remain = need;
    list.filter(function (x) { return x.gap > 0; }).sort(function (p, q) { return q.gap - p.gap; }).forEach(function (x) {
      if (remain <= 0.05) return;
      var take = Math.min(x.gap, remain);
      plan.push({ courseName: x.courseName, from: x.from, add: take, reason: '先补到班级平均' });
      x.prev = take; remain -= take;
    });
    if (remain > 0.05) {
      var roomList = list.map(function (x) { return { x: x, room: Math.max(0, x.total - x.from - x.prev) }; }).filter(function (o) { return o.room > 0.5; });
      var sumRoom = roomList.reduce(function (s, o) { return s + o.room; }, 0);
      if (sumRoom > 0) {
        var capped = Math.min(remain, sumRoom);
        roomList.forEach(function (o) {
          var add = capped * o.room / sumRoom; if (add < 0.5) return;
          var ex = null; plan.forEach(function (p) { if (p.courseName === o.x.courseName) ex = p; });
          if (ex) { ex.add += add; ex.reason = '补到班均，再按剩余空间加练'; }
          else plan.push({ courseName: o.x.courseName, from: o.x.from, add: add, reason: '离满分还有空间，按空间分配' });
        });
      }
    }
    plan.forEach(function (p) { p.add = Math.round(p.add * 10) / 10; p.to = Math.round((p.from + p.add) * 10) / 10; });
    plan.sort(function (p, q) { return q.add - p.add; });
    return plan;
  }
  function calcGoal(a) {
    var lb = goalBase(); if (!lb) return null;
    var t = lb.r.total, my = t.score, full = t.totalScore;
    var tScore = (a.goalScore !== '' && a.goalScore != null) ? Number(a.goalScore) : null;
    var tRank = (a.goalRank !== '' && a.goalRank != null) ? Number(a.goalRank) : null;
    if ((tScore != null && (!isFinite(tScore) || tScore <= 0)) || (tRank != null && (!isFinite(tRank) || tRank <= 0))) return { html: '<div class="card empty" style="margin-top:12px"><b>请输入有效的数字</b></div>' };
    if (tScore == null && tRank == null) return { html: '<div class="card empty" style="margin-top:12px"><b>先填一个目标</b>目标总分或目标年级名次至少填一个</div>' };
    var notes = ['以上只是基于你最近一次校考成绩的粗略估算，仅供参考，不是承诺。'];
    var needScore = null, rankInfo = '';
    if (tRank != null) {
      var pts = [];
      (S.exams || []).forEach(function (e) { if (!e.multi || !e.total || e.gradeRank == null || e.score == null) return; pts.push({ rate: e.score / e.total * 100, rank: e.gradeRank }); });
      if (pts.length) {
        pts.sort(function (p, q) { return p.rank - q.rank; });
        var best = pts[0], worst = pts[pts.length - 1], needRate = null, extra = '';
        if (tRank <= best.rank) {
          if (pts.length >= 2) { var k = (pts[0].rate - pts[1].rate) / Math.max(1, (pts[1].rank - pts[0].rank)); needRate = pts[0].rate + k * (best.rank - tRank); extra = '，已超出历史最好名次，按趋势外推'; }
          else { needRate = best.rate; extra = '，至少达到历史最好水平'; }
        } else if (tRank >= worst.rank) {
          needRate = worst.rate; extra = '，比你历史较差的成绩要求还低';
        } else {
          for (var j = 0; j < pts.length - 1; j++) {
            if (tRank >= pts[j].rank && tRank <= pts[j + 1].rank) {
              var f = (tRank - pts[j].rank) / Math.max(1, (pts[j + 1].rank - pts[j].rank));
              needRate = pts[j].rate + f * (pts[j + 1].rate - pts[j].rate); break;
            }
          }
        }
        if (needRate == null) needRate = worst.rate;
        needRate = Math.max(0, Math.min(100, needRate));
        var estScore = full * needRate / 100;
        rankInfo = '要进年级前 <b>' + Math.round(tRank) + '</b> 名：按本学年 ' + pts.length + ' 次校考的名次和得分率关系估算，总分大约要到 <b>' + fmt(estScore) + '</b> 分（得分率约 ' + fmt(needRate) + '%）' + extra + '。';
        notes.push('名次估算只用了 ' + pts.length + ' 个数据点，误差可能较大。');
        needScore = estScore - my;
      } else {
        notes.push('暂无年级名次数据，无法估算名次目标。');
      }
    }
    if (tScore != null) { var n2 = tScore - my; if (needScore == null || n2 > needScore) needScore = n2; }
    var html = '<section class="card goal-res">';
    if (needScore == null) return { html: html + '<div class="hint" style="text-align:left;margin:6px 0">无法计算，请检查输入。</div></section>' };
    if (needScore <= 0.05) {
      html += '<div class="card-h"><h3>目标已经达到</h3></div><p class="gr-lead">按最近一次校考（' + fmt(my) + ' 分）看，已经不低于你的目标，保持住就好。</p>';
    } else {
      html += '<div class="card-h"><h3>测算结果</h3></div>';
      html += '<div class="gr-big">还差 <b>' + fmt(Math.round(needScore * 10) / 10) + '</b> 分</div>';
      if (rankInfo) html += '<p class="gr-lead">' + rankInfo + '</p>';
      if (tScore != null) html += '<p class="gr-lead">目标总分 <b>' + fmt(tScore) + '</b> 分，比最近校考（' + fmt(my) + '）' + (tScore > my ? '高 <b>' + fmt(tScore - my) + '</b> 分' : '低 <b>' + fmt(my - tScore) + '</b> 分') + '。</p>';
      var gapAvg = 0;
      lb.r.courses.forEach(function (c) { if (c.score != null && c.classAvgScore != null) gapAvg += Math.max(0, c.classAvgScore - c.score); });
      if (gapAvg > 0) html += '<p class="gr-lead">离「每科都达到班级平均」一共还差 <b>' + fmt(gapAvg) + '</b> 分。</p>';
      var plan = buildPlan(lb.r.courses, needScore);
      if (plan.length) {
        html += '<div class="gr-plan-h">每一科建议怎么提</div>';
        html += plan.map(function (p) {
          return '<div class="gr-row"><div class="gr-n"><i style="background:' + colorOf(p.courseName) + '"></i>' + esc(p.courseName) + '</div><div class="gr-m">' + fmt(p.from) + ' → <b>' + fmt(p.to) + '</b><em>+' + fmt(p.add) + '</em></div><span class="gr-tag">' + esc(p.reason) + '</span></div>';
        }).join('');
      } else {
        html += '<div class="hint hint-l">各科已经没有可分配的提分空间了。</div>';
      }
    }
    html += '<p class="gr-note">' + notes.join(' ') + '</p></section>';
    return { html: html };
  }
  function doGoalCalc() {
    var a = S.analysis; if (!a) return;
    var s = document.getElementById('goalScore'), r = document.getElementById('goalRank');
    a.goalScore = s ? s.value.trim() : ''; a.goalRank = r ? r.value.trim() : '';
    a.goalRes = calcGoal(a); render();
    setTimeout(function () { var el = document.querySelector('.goal-res'); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: S.reduceMotion ? 'auto' : 'smooth', block: 'start' }); }, 80);
  }
  function viewAnalysis() {
    var a = S.analysis;
    if (!a) return '';
    var h = '<div class="page ana"><div class="topbar"><button class="icon-btn" data-act="back">' + I.back + '</button><div class="tb-title">学习诊断</div><button class="icon-btn' + (a.loading ? ' spin' : '') + '" data-act="anaRefresh">' + I.refresh + '</button></div>';
    var tabs = [['trend', '走势雷达'], ['type', '题型得分'], ['cmp', '考试对比'], ['goal', '目标测算']];
    h += '<div class="seg ana-seg">' + tabs.map(function (t) { return '<button class="' + (a.tab === t[0] ? 'on' : '') + '" data-act="anaTab" data-tab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>';
    if (!a.ready) {
      h += '<div class="card empty" style="padding:34px 20px"><b>正在读取各次考试成绩…</b><span class="dim" style="font-size:13px;display:block;margin-top:6px">' + esc(a.progress || '') + '</span><div class="skel" style="height:8px;border-radius:6px;margin-top:16px"></div></div>' + skelRows(3);
      return h + '</div>';
    }
    if (!S.exams || !S.exams.length) return h + '<div class="card empty"><b>暂无考试数据</b>等有成绩后再来看诊断</div></div>';
    if (a.tab === 'trend') h += anaTrend(a);
    else if (a.tab === 'type') h += anaType(a);
    else if (a.tab === 'cmp') h += anaCmp(a);
    else h += anaGoal(a);
    return h + '</div>';
  }

  /* ---------------- 导出：CSV / 成绩单长图 ---------------- */
  async function exportCsv() {
    if (!S.exams || !S.exams.length) { toast('暂无成绩数据'); return; }
    toast('正在整理成绩数据…');
    try { await loadReports(S.exams); } catch (e) { }
    var q = function (s) { s = String(s == null ? '' : s); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    var lines = ['考试名称,考试日期,类型,科目,得分,满分,得分率,班级平均,班级排名,年级排名'];
    (S.exams || []).slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); }).forEach(function (ex) {
      var rep = reportOf(ex.id); if (!rep || !rep.courses || !rep.courses.length) return;
      function push(c) {
        lines.push([q(ex.name), ex.date, q(ex.typeName), q(c.courseName), c.score, c.totalScore, (c.totalScore && c.score != null) ? (c.score / c.totalScore * 100).toFixed(1) + '%' : '', c.classAvgScore == null ? '' : c.classAvgScore, c.classRank == null ? '' : c.classRank, c.gradeRank == null ? '' : c.gradeRank].join(','));
      }
      if (rep.total) push(rep.total);
      rep.courses.forEach(push);
    });
    if (lines.length <= 1) { toast('没有可导出的成绩'); return; }
    var csv = '\ufeff' + lines.join('\r\n');
    try {
      var r = await bridge.shareText(csv, '新教育++ 成绩导出');
      toast(r && r.code === 200 ? '已导出（' + (lines.length - 1) + ' 行）' : '已取消');
    } catch (e) { toast('导出失败'); }
  }
  function rrPath(x, l, t, w, hh, r) {
    r = Math.min(r, w / 2, hh / 2);
    x.beginPath();
    x.moveTo(l + r, t); x.lineTo(l + w - r, t); x.arcTo(l + w, t, l + w, t + r, r);
    x.lineTo(l + w, t + hh - r); x.arcTo(l + w, t + hh, l + w - r, t + hh, r);
    x.lineTo(l + r, t + hh); x.arcTo(l, t + hh, l, t + hh - r, r);
    x.lineTo(l, t + r); x.arcTo(l, t, l + r, t, r);
    x.closePath();
  }
  function wrapLines(ctx, text, maxW, maxLines) {
    var out = [], cur = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text[i], test = cur + ch;
      if (ctx.measureText(test).width > maxW && cur) {
        out.push(cur); cur = ch;
        if (out.length === maxLines) break;
      } else cur = test;
    }
    if (out.length < maxLines && cur) out.push(cur);
    if (out.length === maxLines) {
      while (ctx.measureText(out[maxLines - 1]).width > maxW) out[maxLines - 1] = out[maxLines - 1].slice(0, -1);
    }
    return out;
  }
function drawExamCard(ex, rep) {
    var W = 750;
    var t = rep.total || (rep.courses.length === 1 ? rep.courses[0] : null);
    var courses = (rep.courses || []).filter(function (c) { return c.totalScore && c.score != null; });
    var cvs = document.createElement('canvas');
    var x = cvs.getContext('2d');
    x.textBaseline = 'middle';
    // 先量标题，动态决定高度
    x.font = '700 32px sans-serif';
    var nameLines = wrapLines(x, ex.name || '考试', W - 88, 2);
    var scoreCenter = 200 + (nameLines.length - 1) * 46;
    var bodyTop = scoreCenter + 54;
    var rowH = 86, headH = courses.length ? 74 : 46, footH = 96;
    var bodyH = headH + courses.length * rowH + 24;
    var H = bodyTop + bodyH + footH;
    cvs.width = W; cvs.height = H;
    // 背景 + 顶部渐变
    x.fillStyle = '#F3F4F9'; x.fillRect(0, 0, W, H);
    var g = x.createLinearGradient(0, 0, W, bodyTop + 70);
    g.addColorStop(0, '#5B6CFF'); g.addColorStop(.5, '#7B66FF'); g.addColorStop(1, '#9A5CF0');
    x.fillStyle = g; x.fillRect(0, 0, W, bodyTop + 70);
    x.fillStyle = 'rgba(255,255,255,.09)'; x.beginPath(); x.arc(W - 30, 0, 180, 0, Math.PI * 2); x.fill();
    x.fillStyle = 'rgba(255,255,255,.07)'; x.beginPath(); x.arc(30, 290, 120, 0, Math.PI * 2); x.fill();
    // 顶部：类型 pill 与日期
    var typeStr = (ex.typeName || '考试') + (ex.multi ? ' · ' + ex.courses + ' 科' : '');
    x.font = '600 24px sans-serif';
    var tw = x.measureText(typeStr).width;
    rrPath(x, 44, 38, tw + 36, 46, 23); x.fillStyle = 'rgba(255,255,255,.22)'; x.fill();
    x.fillStyle = '#fff'; x.fillText(typeStr, 62, 62);
    x.textAlign = 'right'; x.font = '500 24px sans-serif'; x.fillStyle = 'rgba(255,255,255,.88)'; x.fillText(ex.date || '', W - 44, 62); x.textAlign = 'left';
    // 考试名称
    x.fillStyle = '#fff'; x.font = '700 32px sans-serif';
    nameLines.forEach(function (ln, i) { x.fillText(ln, 44, 120 + i * 42); });
    // 大分数
    var sc = t && t.score != null ? fmt(t.score) : '--';
    x.font = '800 88px sans-serif'; x.fillStyle = '#fff'; x.fillText(sc, 44, scoreCenter + 2);
    var sw = x.measureText(sc).width;
    x.font = '500 28px sans-serif'; x.fillStyle = 'rgba(255,255,255,.88)'; x.fillText('/ ' + fmt(t && t.totalScore != null ? t.totalScore : '--'), 44 + sw + 14, scoreCenter + 28);
    // 右侧三项排名
    var ranks = [['班级排名', t && t.classRank != null ? '#' + t.classRank : '--'], ['年级排名', t && t.gradeRank != null ? '#' + t.gradeRank : '--'], ['超越', t && t.percentLevel != null ? fmt(t.percentLevel) + '%' : '--']];
    var colW = 118, startX = W - 44 - ranks.length * colW;
    x.textAlign = 'center';
    ranks.forEach(function (r, i) {
      var cxx = startX + i * colW + colW / 2;
      x.font = '500 21px sans-serif'; x.fillStyle = 'rgba(255,255,255,.82)'; x.fillText(r[0], cxx, scoreCenter - 34);
      x.font = '800 32px sans-serif'; x.fillStyle = '#fff'; x.fillText(r[1], cxx, scoreCenter + 4);
    });
    x.textAlign = 'left';
    // 白色成绩卡片
    rrPath(x, 24, bodyTop, W - 48, bodyH, 30); x.fillStyle = '#fff'; x.fill();
    var titleY = bodyTop + 34;
    x.font = '700 26px sans-serif'; x.fillStyle = '#12162E'; x.fillText('各科成绩', 56, titleY);
    if (!courses.length) {
      x.font = '500 21px sans-serif'; x.fillStyle = '#9AA1B9'; x.fillText('这次考试暂时没有各科分数', 56, titleY + 40);
    } else {
      x.font = '500 20px sans-serif'; x.fillStyle = '#9AA1B9'; x.textAlign = 'right';
      x.fillText('细线 = 班级平均分', W - 56, titleY); x.textAlign = 'left';
      // 列标题
      var colY = bodyTop + 68;
      x.font = '500 19px sans-serif'; x.fillStyle = '#9AA1B9';
      x.fillText('科目', 78, colY);
      x.textAlign = 'right'; x.fillText('得分 / 满分', W - 60, colY); x.textAlign = 'left';
      // 每科一行
      var bx0 = 78, bx1 = W - 166, rowTop0 = bodyTop + 84;
      courses.forEach(function (c, i) {
        var rt = rowTop0 + i * rowH;
        var rate = c.totalScore ? Math.max(0, Math.min(1, c.score / c.totalScore)) : 0;
        var cy = rt + 20;
        x.beginPath(); x.arc(bx0 + 8, cy, 7, 0, Math.PI * 2); x.fillStyle = colorOf(c.courseName); x.fill();
        x.font = '700 27px sans-serif'; x.fillStyle = '#12162E'; x.fillText(c.courseName, bx0 + 26, cy + 1);
        x.textAlign = 'right'; x.font = '700 26px sans-serif'; x.fillStyle = '#12162E'; x.fillText(fmt(c.score) + ' / ' + fmt(c.totalScore), W - 60, cy + 1);
        var delta = c.classAvgScore != null ? c.score - c.classAvgScore : null;
        x.font = '600 19px sans-serif';
        if (delta != null) {
          x.fillStyle = delta >= 0 ? '#12B76A' : '#F04438';
          x.fillText((delta >= 0 ? '▲ +' : '▼ ') + fmt(delta) + ' 较班均', W - 60, cy + 27);
        } else {
          x.fillStyle = '#9AA1B9'; x.fillText('得分率 ' + Math.round(rate * 100) + '%', W - 60, cy + 27);
        }
        x.textAlign = 'left';
        // 进度条
        var by = rt + 56, bh = 10;
        rrPath(x, bx0, by, bx1 - bx0, bh, 5); x.fillStyle = '#E9ECF6'; x.fill();
        var fw = Math.max(6, (bx1 - bx0) * rate);
        rrPath(x, bx0, by, fw, bh, Math.min(5, fw / 2));
        x.fillStyle = rate >= 0.85 ? '#12B76A' : (rate >= 0.6 ? '#F79009' : '#F04438'); x.fill();
        if (c.classAvgScore != null) {
          var av = Math.max(0, Math.min(1, c.classAvgScore / c.totalScore));
          var mx = bx0 + (bx1 - bx0) * av;
          x.fillStyle = '#12162E'; rrPath(x, mx - 1.5, by - 6, 3, bh + 12, 1.5); x.fill();
        }
        });
    }
    // 底部
    x.textAlign = 'center'; x.font = '600 23px sans-serif'; x.fillStyle = '#5E6580';
    x.fillText('新教育++ · 非官方学生端', W / 2, H - footH + 34);
    x.font = '500 20px sans-serif'; x.fillStyle = '#9AA1B9';
    x.fillText('数据来自新教育网页端 · 以学校公布为准 · 生成于 ' + dateStr(new Date()), W / 2, H - footH + 68);
    x.textAlign = 'left';
    return cvs.toDataURL('image/png');
  }
  function dateStr(d) {
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  async function exportExamImage() {
    var d = S.detail; if (!d || d.type !== 'exam') return;
    var ex = d.exam, rep = S.examReport;
    if (!rep) { toast('成绩还没加载出来'); return; }
    try {
      var dataUrl = drawExamCard(ex, rep);
      toast('正在保存成绩单…');
      var r = await bridge.saveImage(dataUrl, '新教育_' + (ex.name || '考试').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 24), true);
      if (r && r.code === 200) toast(r.msg || '已保存，可分享'); else toast((r && r.msg) || '保存失败');
    } catch (e) { toast('生成图片失败'); }
  }

  /* ---------------- 学年切换 ---------------- */
  function viewYearPick() {
    var list = (S.year && S.year.list) || [];
    var cur = (S.year && S.year.name) || S.yearSel || '';
    var h = '<div class="page"><div class="topbar"><button class="icon-btn" data-act="back">' + I.back + '</button><div class="tb-title">切换学年</div><span style="width:36px"></span></div>';
    h += '<div class="card year-list">';
    if (!list.length) h += '<div class="empty" style="padding:24px 12px">暂无更多学年数据</div>';
    h += list.map(function (y) {
      var nm = y.name || y.schoolYearName || '';
      var on = nm === cur || nm === S.yearSel;
      var sub = (y.start ? y.start : '') + (y.end ? ' ~ ' + y.end : '');
      return '<button class="year-item' + (on ? ' on' : '') + '" data-act="pickYear" data-name="' + esc(nm) + '"><div><b>' + esc(nm) + ' 学年</b><small>' + esc(sub) + '</small></div>' + (on ? '<span class="yi-on">当前</span>' : I.chevR) + '</button>';
    }).join('') + '</div>';
    h += '<div class="hint hint-l">切到其他学年后，成绩、作业和学习诊断都会按该学年的数据重新加载；原有缓存不会被删除。</div></div>';
    return h;
  }
  function switchYear() {
    K.set(ck('yearSel'), S.yearSel || null);
    S.year = null; S.exams = null; S.hw = null; S.hwTotal = 0; S.hwPage = 1; S.hwLimit = 20;
    S.detail = null; S.hwDetail = null; S.hwRep = false; S.hwCls = null; S.viewer = null; S.examReport = null; S.examQs = {}; S.examQErr = {}; S.examQuery = '';
    S.newExams = {};
    render(); window.scrollTo(0, 0);
    refreshAll().then(function () { toast('已切换到 ' + (S.year ? S.year.name : S.yearSel) + ' 学年'); });
  }
  function pickYear(name) {
    S.yearPick = false;
    if (!name || (S.year && name === S.year.name)) { render(); return; }
    S.yearSel = name; S.reports = {}; S.anaType = {}; S.newExams = {};
    switchYear();
  }

  /* ---------------- 我的 ---------------- */
  function viewMe() {
    var p = S.profile;
    var exams = S.exams || [], hw = S.hw || [];
    var scored = hw.filter(function (x) { return x.show && x.max > 0; });
    var avgRate = avg(scored.map(function (x) { return x.score / x.max; }));
    var h = '<header class="hd"><div><h2>我的</h2></div></header>';
    h += '<div class="card prof"><div class="avatar">' + esc(String(p.name || '同').slice(0, 1)) + '</div>' +
      '<div><div class="pname">' + esc(p.name) + '</div><div class="psub">' + esc(p.schoolName) + ' · ' + esc(p.gradeName) + esc(p.className) + '</div></div></div>';
    var yList = (S.year && S.year.list) || [];
    var yName = (S.year && S.year.name) || p.schoolYearName || '--';
    h += '<div class="card kv">' +
      '<div class="krow"><span>账号</span><b>' + esc(p.username) + '</b></div>' +
      '<div class="krow"><span>学号</span><b>' + esc(p.studentCode || '--') + '</b></div>' +
      '<div class="krow"><span>学年</span>' + (yList.length > 1 ? '<button class="kbtn" data-act="yearPick"><b>' + esc(yName) + '</b>' + I.chevR + '</button>' : '<b>' + esc(yName) + '</b>') + '</div>' +
      '<div class="krow"><span>考试 / 作业</span><b>' + exams.length + ' 次 / ' + (S.hwTotal || hw.length) + ' 条</b></div>' +
      '<div class="krow"><span>作业平均得分率</span><b>' + (avgRate != null ? pct(avgRate) : '--') + '</b></div>' +
      '</div>';
    h += '<div class="set-title">显示与提醒</div>' +
      '<div class="menu set-menu" style="background:var(--card);border-radius:var(--radius);box-shadow:var(--shadow);margin-bottom:14px">' +
      '<div class="mrow"><span class="mi">' + I.lock + ' 应用锁</span><button class="switch' + (S.lockOn ? ' on' : '') + '" data-act="toggleLock" aria-label="应用锁"><i></i></button></div>' +
      '<div class="mrow-note">开启后，每次打开 App 需要输入 4 位数字密码；切到后台超过 1 分钟再回来也会重新上锁。密码只保存在本机，忘记后只能清除应用数据或重装。</div>' +
      '<div class="mrow"><span class="mi">' + I.moon + ' 深色模式</span><button class="switch' + (S.dark ? ' on' : '') + '" data-act="toggleDark" aria-label="深色模式"><i></i></button></div>' +
      '<div class="mrow"><span class="mi">' + I.spark + ' 减少动态效果</span><button class="switch' + (S.reduceMotion ? ' on' : '') + '" data-act="toggleMotion" aria-label="减少动态效果"><i></i></button></div>' +
      '<div class="mrow-note">关闭页面转场、入场动画、数字滚动等动效，界面切换直接到位；不喜欢动效或设备较卡时推荐开启。</div>' +
      '<div class="mrow"><span class="mi">' + I.cal + ' 字号</span><div class="seg">' +
      [[1, '标准'], [1.12, '大'], [1.25, '更大']].map(function (f) { return '<button class="' + (Math.abs(S.fontScale - f[0]) < 0.01 ? 'on' : '') + '" data-act="fontScale" data-v="' + f[0] + '">' + f[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="mrow-note">只放大文字、版式不变；看不太清的时候可以调大。</div>' +
      '<div class="mrow"><span class="mi">' + I.bell + ' 新成绩通知</span><button class="switch' + (S.notifyOn ? ' on' : '') + '" data-act="toggleNotify" aria-label="新成绩通知"><i></i></button></div>' +
      '<div class="mrow-note">开启后，前台会即时提醒，后台约每 30 分钟检查一次，有新的成绩或作业会发系统通知。' +
      (S.notifyOn && S.notifyGranted === false ? '<b class="warn-t">当前未获得系统通知权限，请在系统设置中允许「新教育++」发送通知。</b>' : '') + '</div>' +
      '</div>';
    h += '<div class="set-title">数据与工具</div>';
    h += '<div class="menu" style="background:var(--card);border-radius:var(--radius);box-shadow:var(--shadow);margin-bottom:12px">' +
      '<button data-act="refresh"><span style="display:flex;align-items:center;gap:10px">' + I.refresh + ' 刷新全部数据</span><span class="chev">' + I.chevR + '</span></button>' +
      '<button data-act="exportCsv"><span style="display:flex;align-items:center;gap:10px">' + I.down + ' 导出成绩 CSV</span><span class="chev">' + I.chevR + '</span></button>' +
      '<button data-act="clearCache"><span style="display:flex;align-items:center;gap:10px">' + I.trash + ' 清除本地缓存</span><span class="chev">' + I.chevR + '</span></button>' +
      '<button data-act="about"><span style="display:flex;align-items:center;gap:10px">' + I.shield + ' 关于与免责声明</span><span class="chev">' + I.chevR + '</span></button>' +
      '<button class="danger" data-act="logout"><span style="display:flex;align-items:center;gap:10px">' + I.logout + ' 退出登录</span><span class="chev">' + I.chevR + '</span></button>' +
      '</div>';
    h += '<p class="foot-note">新教育++ v' + APP_VER + ' · 非官方客户端<br>数据来自新教育网页端，仅供本人学习查询使用<br>账号信息只保存在本机，不会上传到任何第三方</p>';
    return h;
  }

  /* ---------------- v1.10：应用锁 ---------------- */
  var LOCK_AFTER_MS = 60 * 1000;   // 切到后台超过 1 分钟才重新上锁
  var lockHiddenAt = 0;
  function pinHash(pin) {
    var s = 'xjy-lock-v1#' + pin + '#xjy', h1 = 0x811c9dc5, h2 = 5381, i, c;
    for (i = 0; i < s.length; i++) {
      c = s.charCodeAt(i);
      h1 = ((h1 ^ c) * 16777619) >>> 0;
      h2 = ((h2 * 33) + c) >>> 0;
    }
    return ('0000000' + h1.toString(16)).slice(-8) + ('0000000' + h2.toString(16)).slice(-8);
  }
  function lockVerify(pin) { var saved = K.get('lockPin'); return !!saved && pinHash(pin) === saved; }
  function isLocked() { return !!(S.locked && S.lockOn && S.profile); }
  function lockNow() {
    if (!S.lockOn || !S.profile || S.locked) return;
    S.locked = true; S.lockBuf = ''; S.lockMsg = ''; S.pin = null; S.viewer = null;
    render(); window.scrollTo(0, 0);
  }
  function onAppHidden() { lockHiddenAt = Date.now(); }
  function onAppShown() {
    if (!lockHiddenAt) return;
    var away = Date.now() - lockHiddenAt; lockHiddenAt = 0;
    if (S.lockOn && S.profile && away >= LOCK_AFTER_MS) lockNow();
  }
  window.__onAppPause = onAppHidden;
  window.__onAppResume = onAppShown;
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) onAppHidden(); else onAppShown();
  });
  function pinDotsHtml(buf) {
    var out = '<div class="pin-dots">';
    for (var i = 0; i < 4; i++) out += '<i class="' + (i < (buf ? buf.length : 0) ? 'on' : '') + '"></i>';
    return out + '</div>';
  }
  function pinPadHtml() {
    var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'];
    return '<div class="pin-pad">' + keys.map(function (k) {
      if (!k) return '<span class="pkey-gap"></span>';
      if (k === 'back') return '<button class="pkey pkey-fn" data-act="pinBack" aria-label="删除">⌫</button>';
      return '<button class="pkey" data-act="pinKey" data-k="' + k + '">' + k + '</button>';
    }).join('') + '</div>';
  }
  function syncPinDots(buf, msg) {
    lastFullHtml = '';
    var dots = document.querySelectorAll('.pin-dots i');
    for (var i = 0; i < dots.length; i++) dots[i].classList.toggle('on', i < buf.length);
    var m = document.querySelector('.pin-msg');
    if (m && !msg) { m.classList.remove('show'); m.textContent = ''; }
  }
  function viewLock() {
    var p = S.profile;
    return '<div class="lock-page">' +
      '<div class="lock-top"><div class="lock-logo">' + LOGO + '</div><h2>应用已锁定</h2>' +
      '<p>' + (p ? esc(p.name) + (p.schoolName ? ' · ' + esc(p.schoolName) : '') : '') + '</p></div>' +
      pinDotsHtml(S.lockBuf) +
      '<div class="pin-msg' + (S.lockMsg ? ' show' : '') + '">' + esc(S.lockMsg || '') + '</div>' +
      pinPadHtml() +
      '<p class="lock-foot">输入 4 位数字密码解锁 · 密码只保存在本机</p>' +
      '</div>';
  }
  function viewPinPage() {
    var p = S.pin, mode = p.mode;
    var title = mode === 'off' ? '关闭应用锁' : (mode === 'confirm' ? '确认密码' : '设置应用锁');
    var tip = mode === 'off' ? '输入当前 4 位密码' : (mode === 'confirm' ? '再输入一次相同的密码' : '设置 4 位数字密码');
    return '<div class="page"><div class="topbar"><button class="icon-btn" data-act="pinCancel" aria-label="返回">' + I.back + '</button><div class="tb-title">' + title + '</div><span style="width:36px"></span></div>' +
      '<div class="lock-page inline"><div class="lock-top"><div class="lock-logo sm">' + LOGO + '</div><h2>' + tip + '</h2>' +
      '<p>开启后每次打开 App、或切到后台超过 1 分钟再回来，都要输入这个密码</p></div>' +
      pinDotsHtml(p.buf) +
      '<div class="pin-msg' + (p.msg ? ' show' : '') + '">' + esc(p.msg || '') + '</div>' +
      pinPadHtml() +
      '<p class="lock-foot">密码只保存在本机，忘记后只能清除应用数据或重装 App</p>' +
      '</div></div>';
  }
  function toggleLock() {
    if (S.lockOn) S.pin = { mode: 'off', buf: '', msg: '' };
    else S.pin = { mode: 'set', first: '', buf: '', msg: '' };
    render(); window.scrollTo(0, 0);
  }
  function pinPress(k) {
    k = String(k || ''); if (k.length !== 1) return;
    if (isLocked()) {
      if (S.lockBuf.length >= 4) return;
      S.lockBuf += k;
      if (S.lockBuf.length === 4) {
        if (lockVerify(S.lockBuf)) { S.locked = false; S.lockBuf = ''; S.lockMsg = ''; render(); window.scrollTo(0, 0); return; }
        S.lockBuf = ''; S.lockMsg = '密码错误，请重试'; render(); return;
      }
      return syncPinDots(S.lockBuf, '');
    }
    var p = S.pin; if (!p) return;
    if (p.buf.length >= 4) return;
    p.buf += k;
    if (p.buf.length === 4) {
      if (p.mode === 'set') { p.first = p.buf; p.buf = ''; p.mode = 'confirm'; p.msg = ''; render(); return; }
      if (p.mode === 'confirm') {
        if (p.buf === p.first) { K.set('lockPin', pinHash(p.buf)); S.lockOn = true; S.pin = null; S.locked = false; toast('应用锁已开启，下次打开需要输入密码'); render(); return; }
        S.pin = { mode: 'set', first: '', buf: '', msg: '两次输入不一致，请重新设置' }; render(); return;
      }
      if (p.mode === 'off') {
        if (lockVerify(p.buf)) { K.del('lockPin'); S.lockOn = false; S.pin = null; S.locked = false; toast('应用锁已关闭'); render(); return; }
        p.buf = ''; p.msg = '密码错误，请重试'; render(); return;
      }
    }
    return syncPinDots(p.buf, p.msg || '');
  }
  function pinDelete() {
    if (isLocked()) { if (S.lockBuf.length) { S.lockBuf = S.lockBuf.slice(0, -1); syncPinDots(S.lockBuf, ''); } return; }
    var p = S.pin; if (!p || !p.buf.length) return;
    p.buf = p.buf.slice(0, -1); syncPinDots(p.buf, p.msg || '');
  }

  /* ---------------- 关于与免责声明 ---------------- */
  var ABOUT_CLAUSES = [
    ['非官方声明', '本应用「新教育++」是个人出于学习与交流目的开发的非官方第三方客户端，与「新教育」平台及其运营方、开发者，以及学校、老师没有任何关联，未获其授权、认可或赞助。「新教育」名称及相关内容的权利归其权利人所有。'],
    ['数据来源', '所有成绩、排名、作业、原卷等数据，均来自新教育网页端面向当前登录账号本人开放查询的接口，本应用仅做整理与展示；不提供代查他人信息、抓取越权数据、修改或删除成绩等功能，也不会修改平台上的任何数据。'],
    ['仅供参考', '数据可能存在延迟、缺失、显示误差或与学校口径不一致的情况，一切以学校、老师和新教育官方公布的结果为准。因参考本应用数据作出的任何决定及其后果，本应用不承担责任。'],
    ['使用边界', '请仅用于查询本人学习数据，不得用于商业用途、批量传播或任何违反法律法规、平台规则的行为；本应用源码公开仅供学习交流，二次修改或分发请先联系开发者。'],
    ['责任限制', '本应用按「现状」提供，不对可用性、准确性、持续性作任何明示或默示保证。因网络故障、平台接口调整、设备问题或使用本应用造成的任何直接或间接损失，开发者与分发者均不承担责任。'],
    ['权利与更正', '若权利人认为本应用存在不当之处，或任何一方希望本应用停止传播，请通过关于页所列 QQ 群（1141665008）或 GitHub 仓库（x-zh666/xinjiaoyu-plus）联系开发者，将及时更正、停止提供或删除相关内容。'],
    ['接受条款', '下载、安装或使用本应用，即视为你已阅读、理解并同意以上全部内容；如不同意，请立即停止使用并卸载本应用。']
  ];
  var PRIVACY_ITEMS = [
    ['不收集、不上传', '本应用没有服务器，不收集、不上传任何个人信息，不含广告、统计或第三方 SDK。'],
    ['设备本地保存', '账号（用于下次自动填入）、加密后的密码（仅用于登录过期后自动续期）、登录凭证（token）以及页面查询缓存。'],
    ['密码保护', '密码使用设备标识派生的密钥加密后保存在应用私有目录，其他应用无法读取；退出登录会立即清除。'],
    ['如何删除', '在「我的 → 退出登录」或「清除本地缓存」可删除上述本地数据；卸载应用同样会全部删除。']
  ];
  /* ---------------- v1.5 检查更新 ---------------- */
  function openUrl(url) {
    try { if (window.Xjy && Xjy.openExternal) Xjy.openExternal(url); else window.open(url, '_blank'); }
    catch (e) { toast('打开失败，请复制链接：' + url); }
  }
  function updAvailable() { var u = S.updInfo; return !!(u && typeof u.versionCode === 'number' && u.versionCode > APP_CODE); }
  // 解析 version.json：既支持纯文本 JSON，也支持 GitHub API contents 返回的 base64 包装
  function parseManifestBody(body) {
    try {
      var j = JSON.parse(body);
      if (j && j.content && j.encoding === 'base64') {
        var bin = atob(String(j.content).replace(/\s+/g, ''));
        var arr = new Uint8Array(bin.length);
        for (var k = 0; k < bin.length; k++) arr[k] = bin.charCodeAt(k);
        j = JSON.parse(new TextDecoder('utf-8').decode(arr));
      }
      if (j && typeof j.versionCode === 'number' && j.versionCode > 0 && j.versionName) {
        // 只保留需要的字段并做基本校验：安装包地址一律由内置镜像前缀 + 文件名拼接，不信任清单里自带的外链
        var out = {
          versionCode: Math.floor(j.versionCode),
          versionName: String(j.versionName).slice(0, 40),
          size: (typeof j.size === 'number' && j.size > 0) ? j.size : 0,
          publishedAt: j.publishedAt ? String(j.publishedAt).slice(0, 20) : '',
          notes: Array.isArray(j.notes) ? j.notes.filter(function (x) { return typeof x === 'string'; }).slice(0, 12).map(function (x) { return x.slice(0, 200); }) : []
        };
        if (typeof j.apkName === 'string' && /^[A-Za-z0-9._-]+\.apk$/.test(j.apkName)) out.apkName = j.apkName;
        return out;
      }
    } catch (e) { }
    return null;
  }
  // 下载安装包的候选镜像（按顺序，点击「立即更新」时逐个确认可用后再打开）
  function updApkCandidates() {
    var u = S.updInfo || {}, list = [];
    function add(x) { if (x && list.indexOf(x) < 0) list.push(x); }
    if (u.apkName) {
      for (var i = 0; i < UPDATE_APK_BASES.length; i++) add(UPDATE_APK_BASES[i] + u.apkName);
    }
    return list;
  }
  async function checkUpdate(manual) {
    if (S.updChecking) { if (manual) toast('正在检查更新…'); return; }
    var now = Date.now();
    if (!manual) {
      var last = K.get('updAt') || 0;
      if (now - last < 12 * 3600 * 1000) return;
      if (!bridge.has('httpGet')) return;
    }
    S.updChecking = true;
    var info = null, i;
    var results = await Promise.all(UPDATE_URLS.map(function (u) {
      var sep = u.indexOf('?') >= 0 ? '&' : '?';
      return Promise.resolve().then(function () { return bridge.httpGet(u + sep + 't=' + now); }).then(function (r) {
        if (r && r.code === 200 && r.body) return parseManifestBody(r.body);
        return null;
      }, function () { return null; });
    }));
    for (i = 0; i < results.length; i++) {
      if (results[i] && (!info || results[i].versionCode > info.versionCode)) info = results[i];
    }
    if (info && info.apkName) {
      info.apkUrl = UPDATE_APK_BASES[0] + info.apkName;
    }
    S.updChecking = false;
    K.set('updAt', info ? now : now - 11 * 3600 * 1000);
    if (info) {
      S.updInfo = info;
      if (info.versionCode > APP_CODE) {
        if (manual || K.get('updSkip') !== info.versionCode) S.updShow = true;
        if (manual) toast('发现新版本 v' + info.versionName);
      } else if (manual) {
        toast('已是最新版本 v' + APP_VER);
      }
    } else if (manual) {
      toast('检查更新失败，请检查网络后重试');
    }
    render();
  }
  function viewUpdate() {
    var u = S.updInfo;
    if (!S.updShow || !updAvailable()) return '';
    var notes = (u.notes || []).map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('');
    var size = u.size ? (' · ' + (u.size / 1024).toFixed(0) + ' KB') : '';
    var dl = S.updDl, busy = !!(dl && dl.on);
    var inApp = bridge.has('installApk');
    return '<div class="upd-mask" data-act="updMask"><div class="upd-dlg" role="dialog" aria-modal="true">' +
      '<div class="upd-badge">发现新版本</div>' +
      '<div class="upd-title">v' + esc(u.versionName || '') + '</div>' +
      '<div class="upd-sub">当前 v' + APP_VER + (u.publishedAt ? ' · ' + esc(u.publishedAt) + ' 发布' : '') + size + '</div>' +
      (notes ? '<ul class="upd-notes">' + notes + '</ul>' : '') +
      (busy
        ? '<div class="upd-prog"><div class="upd-bar"><i style="width:' + (dl.pct || 0) + '%"></i></div><span>' + (dl.pct > 0 ? '正在下载 ' + dl.pct + '%' : '正在连接…') + '</span></div>'
        : (dl && dl.err ? '<div class="upd-err">' + esc(dl.err) + '</div>' : '')) +
      '<div class="upd-btns"><button class="upd-later" data-act="updLater"' + (busy ? ' disabled' : '') + '>稍后再说</button>' +
      '<button class="upd-go" data-act="updGo"' + (busy ? ' disabled' : '') + '>' + (busy ? '下载中…' : '立即更新') + '</button></div>' +
      '<button class="upd-copy" data-act="updCopy">下载不顺？复制下载链接</button>' +
      '<div class="upd-tip">' + (inApp
        ? '点「立即更新」会在应用内下载并直接拉起安装（首次需要允许「安装未知应用」）。签名与当前版本一致，可直接覆盖安装，数据不会丢失。'
        : '「立即更新」会调用系统浏览器下载新安装包，下载完点开安装即可。签名与当前版本一致，可直接覆盖安装，数据不会丢失。') + '</div>' +
      '</div></div>';
  }
  /* 应用内下载更新：原生下载 APK → 直接拉起系统安装；失败时提示原因并保留弹窗 */
  var updBusy = false;
  function startUpdate() {
    if (updBusy) return;
    var cands = updApkCandidates();
    if (!cands.length) { toast('更新地址缺失，请稍后再试'); return; }
    if (!bridge.has('installApk')) { browserUpdate(cands); return; }
    updBusy = true;
    S.updDl = { on: true, pct: 0, err: '' }; render();
    var res = null;
    bridge.installApk(cands, (S.updInfo && S.updInfo.apkName) || '').then(function (x) { res = x; },
      function (e) { res = { code: -1, msg: '下载失败：' + (e && e.message ? e.message : e) }; })
      .then(function () {
        updBusy = false;
        if (res && res.code === 200) {
          S.updDl = { on: false, pct: 100, err: '' };
          S.updShow = false; render();
          toast('安装包已下载完成，请在弹出的界面完成安装');
        } else {
          // code -2 是「需要先开未知来源权限」，原文提示更有用，不要翻译
          var msg = (res && res.code === -2) ? String(res.msg) : friendlyMsg(res && res.msg, '更新下载失败，请重试');
          S.updDl = { on: false, pct: 0, err: msg }; render();
          toast(msg);
        }
      });
  }
  /* 兜底：没有原生下载能力时（浏览器调试 / 很旧的壳）仍走浏览器下载 */
  function browserUpdate(cands) {
    toast('正在确认下载链接…');
    (async function () {
      var chosen = '';
      for (var ci = 0; ci < cands.length && !chosen; ci++) {
        try {
          var cr = await bridge.httpGet(cands[ci]);
          if (cr && cr.code === 200 && cr.body && cr.body.length > 500) chosen = cands[ci];
        } catch (ce) { }
      }
      if (chosen) {
        S.updInfo.apkUrl = chosen;
        openUrl(chosen);
        toast('已调起浏览器下载新版本，下载完成后点开安装');
      } else {
        toast('下载链接暂时不可用，请稍后重试，或复制链接到浏览器打开');
      }
    })();
  }
  /* 原生下载进度回调：只改进度条，不整页重绘 */
  window.__updProgress = function (p) {
    try {
      if (!S.updDl || !S.updDl.on) return;
      S.updDl.pct = Math.max(0, Math.min(100, p | 0));
      var bar = document.querySelector('.upd-bar i'), lab = document.querySelector('.upd-prog span');
      if (bar && lab) { bar.style.width = S.updDl.pct + '%'; lab.textContent = '正在下载 ' + S.updDl.pct + '%'; }
      else render();
    } catch (e) { }
  };
  function viewAbout() {
    var h = '<div class="page about">' +
      '<div class="topbar"><button class="icon-btn" data-act="back">' + I.back + '</button><div class="tb-title">关于与免责声明</div><span style="width:36px"></span></div>' +
      '<div class="about-hero"><div class="about-logo">' + LOGO + '</div><div class="about-name">新教育<em>++</em></div><div class="about-tag">v' + APP_VER + ' · 非官方第三方客户端</div></div>' +
      '<div class="about-warn">' + I.info + '<p>本应用为个人学习交流作品，<b>与“新教育”官方无关</b>，未获其授权、认可或赞助。所有数据以学校官方公布为准。</p></div>' +
      '<section class="card about-card why"><h3>为什么做这个</h3>' +
      '<p class="why-lead">学校用「新教育」查成绩，但官方手机端用起来实在难受：</p>' +
      '<ul class="why-list">' +
      '<li><b>太卡、太臃肿</b>：首页堆满各种入口和推送，学生真正要用的只有成绩、排名和作业。</li>' +
      '<li><b>界面老土</b>：信息挤在一起，查一次成绩要一层层点进去，总分、排名、平均分要自己找。</li>' +
      '<li><b>加载很慢</b>：打开要转圈，切页面也要等，急着看成绩的时候最磨人。</li>' +
      '</ul>' +
      '<p class="why-lead">所以就有了「新教育++」：直连网页端接口，只保留学生最常用的几件事，做成一个轻量、快、一眼能看懂的客户端——首页直接看到最近一次考试和排名；成绩报告把总分、班级平均、年级排名、各科对比和逐题作答摊开看；作业连带批改痕迹的原卷也能翻。</p>' +
      '<p class="why-lead"><b>更重要的是，把原版学生端没有集中提供、但对学习最有用的功能补上了：</b></p>' +
      '<ul class="why-list">' +
      '<li><b>全班同学成绩</b>：作业公布后可以看本班同学总分榜、名次段、分数段分布、班级平均和相差多少分，自己的名字会高亮（本班作业成绩）。</li>' +
      '<li><b>班级排名 / 年级排名与排名段</b>：总分和单科都能看班级排名、年级排名、超越比例、前 10% / 25% / 50% 区间、同分人数、距上一名差几分，以及班级分数段分布。</li>' +
      '<li><b>单科报告与逐题拆解</b>：题型得分、失分题和正确答案、拉分 / 领先题、四分位定位、每题班均差、班级 / 年级得分率，原卷支持缩放查看。</li>' +
      '<li><b>学习诊断与成绩趋势</b>：多次考试的得分率 / 排名走势、各科强弱雷达、目标分与名次估算、成绩单长图和 CSV 导出。</li>' +
      '<li><b>用起来更省心</b>：新成绩提醒、应用锁、桌面小组件、作业筛选与搜索；手表版「新教育+」纯原生适配没有 WebView 的手表。</li>' +
      '</ul>' +
      '<p class="why-lead">说明：以上数据都来自本人账号可访问的网页端学生端接口，不绕过权限、不破解账号，仅在本机展示，仅供本人学习参考。</p>' +
      '</section>' +
      '<section class="card about-card"><h3>免责声明</h3>' +
      ABOUT_CLAUSES.map(function (c, i) { return '<div class="cl"><div class="cl-t"><i>' + (i + 1) + '</i>' + c[0] + '</div><p>' + c[1] + '</p></div>'; }).join('') +
      '</section>' +
      '<section class="card about-card contact"><h3>联系与反馈</h3>' +
      '<div class="qq-box site-box" style="margin-bottom:10px"><div class="qq-info"><span>官方网站</span><b>xjyplus.netlify.app</b></div>' +
      '<div class="qq-btns"><button class="qq-join" data-act="openSite">打开官网</button><button class="qq-copy" data-act="copySite">复制网址</button></div></div>' +
      '<div class="qq-box"><div class="qq-info"><span>开发者 QQ 群</span><b>1141665008</b></div>' +
      '<div class="qq-btns"><button class="qq-join" data-act="joinQQ">一键加群</button><button class="qq-copy" data-act="copyQQ">复制群号</button></div></div>' +
      '<p class="contact-p">这个群是我自己建的，主要是给喜欢这个应用、愿意一起交流的同学准备的：<b>感兴趣想试用、有功能建议、发现 Bug</b>，或者<b>认为本应用有不妥之处、不希望它继续传播</b>，都可以在群里直接聊。点「一键加群」会跳转到 QQ 加群页面（需已安装 QQ）；如果链接失效，也可以复制群号在 QQ 里搜索。群里不收费、不卖资料、不提供任何代查服务，也不是广告群，请不要发广告或无关内容。</p>' +
      '</section>' +
      '<section class="card about-card"><h3>隐私说明</h3>' +
      PRIVACY_ITEMS.map(function (c) { return '<div class="cl"><div class="cl-t"><i>·</i>' + c[0] + '</div><p>' + c[1] + '</p></div>'; }).join('') +
      '</section>' +
      '<section class="card about-card"><h3>更新内容</h3><ul class="why-list' + (S.aboutUpdOpen ? '' : ' fold') + '">' +
      '<li><b>官网与双端开源（v2.0.4）</b>：关于页新增官方网站（xjyplus.netlify.app）和手机端、手表端开源仓库入口；手机端和手表端源码全部公开。</li>' +
      '<li><b>向导补全核心亮点（v2.0.3）</b>：首次启动向导首页补充展示原版没有集中提供的核心功能：全班同学成绩、班级/年段排名段、单科报告与逐题拆解、学习诊断与趋势；并说明轻量更快、数据只存本机。</li>' +
      '<li><b>关于页功能亮点（v2.0.2）</b>：关于页「为什么做这个」里补上原版学生端没有集中提供的核心功能：全班同学成绩、班级/年级排名段、单科报告与逐题拆解、学习诊断与成绩趋势；并注明数据来自本人账号可访问的接口，不绕过权限、不破解账号。</li>' +
      '<li><b>单科报告「更多统计」（v2.0.1）</b>：单科报告和科目成绩页新增可折叠的「更多统计」，补充展示班级最低、班级中位数、年级最低、年级中位数；单科报告中还包含客观题得分、主观题得分、T 分和学业等级。</li>' +
      '<li><b>2.0 全量版（v2.0.0）</b>：公开版与原自用版正式合并，功能全部开放。新增「本班作业成绩」：调用新教育网页端教师端同款的班级对比学生名单接口（POST /api/v3/server_homework/homework/report/class/compare/student），请求里补上当前学生的 studentId，学生账号无需教师权限即可拉取本班同学总分与排名；页面提供我的排名段、得分率、班均差、超过人数、得分率分布，并高亮本人。首次启动新增 5 步使用向导（开发目的、非官方声明、数据来源、使用边界、责任限制、隐私说明、接受条款与 QQ 群说明）；关于页更新内容改为折叠展示；本班作业成绩固定请求参数，去掉自动探测与调试输出。</li>' +
      '<li><b>向导文案补充（v1.11.1）</b>：欢迎页说明开发目的——原版软件看不了班级排名、年段排名和别的同学成绩，这里集中整理方便查看；末尾补充 QQ 群说明，群是给喜欢这个应用、愿意一起交流的同学准备的，不收费、不卖资料、不提供代查，也请不要发广告或无关内容。</li>' +
      '<li><b>全量版与启动向导（v1.11.0）</b>：原自用版的全部功能合并到公开版（本班作业成绩、单科报告、排名段与分数段、应用锁等）；首次启动新增 5 步使用向导，逐步展示非官方声明、数据来源、使用边界、责任限制与隐私说明，需勾选同意后才能继续使用。</li>' +
      '<li><b>本班作业成绩正式版（v1.10.5）</b>：固定使用已调通的请求参数；去掉实验字样、自动探测和调试信息，改成正式页面；新增我的排名与排名段、得分率、与班级平均分差、超过人数、得分率分布，并在同学总分榜中高亮本人。</li>' +
      '<li><b>本班作业成绩参数探测（v1.10.4）</b>：移除会 400 的教师详情接口调用；按学生端常见参数自动依次尝试 studentId、homeworkId、courseId、classId、schoolYearName 等组合，并在失败页列出每次尝试的结果。</li>' +
      '<li><b>本班作业成绩接口修正（v1.10.3）</b>：改为先获取教师端同款作业详情补全 gradeId、schoolId、schoolYear 等参数，并传入有效分数段，修复 500「参数不能为空」。</li>' +
      '<li><b>本班作业成绩（实验，v1.10.2）</b>：作业详情可尝试通过班级对比学生名单接口拉取本班同学总分与排名；仅本机展示，不上传不同步不缓存。</li>' +
      '<li><b>作业报告与原卷缩放（v1.10.2）</b>：作业详情新增作业汇总报告（总得分率、题型得分、失分题答案、班级对比）；查看原卷支持双指自由放大缩小，按钮缩放不再整页重绘。</li>' +
      '<li><b>返回键修复（v1.10.1）</b>：修复按系统返回键时先回到上一页、紧接着 App 又被切到后台（看起来像直接退出）的问题；现在返回上一页后会停留在该页，只有在首页再按一次返回才退到后台。</li>' +
      '<li><b>单科报告（v1.10.0）</b>：在成绩报告里选中某一科，点「单科报告」查看该科题型得分、班级排名段与分数段、失分题及参考答案。</li>' +
      '<li><b>排名段可视化（v1.10.0）</b>：总分与各科都能看到自己在班级的排名段（前 10% / 25% / 50% / 后 50%）、同分人数、距上一名差几分，以及班级分数段分布（按得分率分档，只显示人数不显示姓名）。</li>' +
      '<li><b>应用锁（v1.10.0）</b>：「我的 → 应用锁」可设置 4 位数字密码；每次打开 App 或切到后台超过 1 分钟再回来，需要输入密码才能查看成绩。密码只保存在本机，忘记后只能清除应用数据或重装。</li>' +
      '<li><b>应用内下载更新</b>：点「立即更新」直接在 App 内下载安装包并拉起系统安装，带下载进度；首次需要允许「安装未知应用」，下载不顺时仍可复制链接用浏览器下载。</li>' +
      '<li><b>成绩变化标记</b>：成绩列表和报告顶部显示与上一次同学科、同类型考试相比的分数增减，以及班排 / 年排变化。</li>' +
      '<li><b>作业搜索与时间筛选</b>：作业页可按名称 / 科目搜索，并按「全部时间 / 近 7 天 / 近 30 天」筛选。</li>' +
      '<li><b>下拉刷新</b>：首页和列表页在顶部下拉即可刷新当前页。</li>' +
      '<li><b>字号调节</b>：「我的」里可选标准 / 大 / 更大，只放大文字、版式不变。</li>' +
      '<li><b>错误提示统一</b>：加载失败不再直接甩服务器原文，改成一句说明加「重试」按钮；断网时不会一直转圈。</li>' +
      '<li><b>图片本地缓存</b>：原卷与作答图改为下载到本地缓存后读取，大图更快、更省内存。</li>' +
      '<li><b>稳定性修复</b>：修复详情页加载时反复闪烁；修复侧边滑动返回会直接退出 App；修复隔一天再打开提示「请重新登录」；网页异常白屏时自动恢复。</li>' +
      '<li><b>减少动态效果</b>：新增开关，关闭页面转场、入场动画、数字滚动等动效；没手动选过时跟随系统设置。</li>' +
      '<li><b>开源</b>：完整源码公开在 GitHub（x-zh666/xinjiaoyu-plus），「开源说明」放在关于页最底部，点击可展开查看仓库并一键打开或复制地址。</li>' +
      '<li><b>联系与反馈</b>：关于页有开发者 QQ 群（1141665008），支持「一键加群」和「复制群号」，欢迎反馈建议、Bug，或就不当之处 / 停止传播直接联系我。</li>' +
      '<li><b>登录保持（v1.9.0）</b>：会话标识改为随令牌一起保存，重启 App 不再被服务端判「重新登录」；接入官方续期接口，令牌快过期时自动换新，不再反复用密码重登；新增对「请重新登录 / 请先登录」状态码与空响应的识别。</li>' +
      '</ul><button class="updlog-btn' + (S.aboutUpdOpen ? ' open' : '') + '" data-act="toggleUpdLog" aria-expanded="' + (S.aboutUpdOpen ? 'true' : 'false') + '"><span>' + (S.aboutUpdOpen ? '收起更新内容' : '展开全部更新内容') + '</span>' + I.chevR + '</button></section>' +
      '<section class="card about-card"><h3>应用信息</h3><div class="kv about-kv">' +
      '<div class="krow"><span>应用名称</span><b>新教育++（非官方）</b></div>' +
      '<div class="krow"><span>版本</span><b>v' + APP_VER + '（2027-01-02）</b></div>' +
      '<div class="krow"><span>官网</span><b><button class="upd-check" data-act="openSite">xjyplus.netlify.app</button></b></div>' +
      '<div class="krow"><span>包名</span><b>com.xinjiaoyu.plus</b></div>' +
      '<div class="krow"><span>数据来源</span><b>www.xinjiaoyu.com 网页端接口</b></div>' +
      '<div class="krow"><span>申请权限</span><b>联网、网络状态、通知（可选）、存储（保存成绩单图片）、安装应用（仅用于应用内更新）</b></div>' +
      '<div class="krow"><span>技术实现</span><b>Android WebView + 原生接口桥</b></div>' +
      '<div class="krow"><span>检查更新</span><b><button class="upd-check' + (updAvailable() ? ' has' : '') + '" data-act="checkUpd">' + (S.updChecking ? '检查中…' : (updAvailable() ? '发现 v' + esc(S.updInfo.versionName) + '，点击查看' : '检查更新')) + '</button></b></div>' +
      '</div></section>' +
      '<section class="card about-card os-card"><button class="os-head" data-act="toggleOs" aria-expanded="' + (S.aboutOs ? 'true' : 'false') + '"><span class="os-title">开源说明</span><span class="os-right"><span>' + (S.aboutOs ? '收起' : '源码公开 · 查看') + '</span><span class="os-arrow' + (S.aboutOs ? ' open' : '') + '">' + I.chevR + '</span></span></button>' +
      (S.aboutOs ? '<div class="os-body">' +
        '<p class="why-lead">本项目源码公开在 GitHub，仅供学习交流；欢迎查看、提 Issue，也欢迎直接联系我。手机版和手表版都已开源。</p>' +
        '<div class="qq-box gh-box"><div class="qq-info"><span>GitHub 仓库 · 手机版新教育++</span><b>x-zh666/xinjiaoyu-plus</b></div>' +
        '<div class="qq-btns"><button class="qq-join" data-act="openRepo">在浏览器打开</button><button class="qq-copy" data-act="copyRepo">复制仓库地址</button></div></div>' +
        '<div class="qq-box gh-box"><div class="qq-info"><span>GitHub 仓库 · 手表版新教育+</span><b>x-zh666/xinjiaoyu-wear</b></div>' +
        '<div class="qq-btns"><button class="qq-join" data-act="openWearRepo">在浏览器打开</button><button class="qq-copy" data-act="copyWearRepo">复制仓库地址</button></div></div>' +
        '<p class="contact-p">仓库里有全部源码和构建说明，App 的自动检测更新也通过手机版仓库的 version.json 与 apk 目录分发。发现 Bug、有想法，或认为哪里不妥，欢迎提 Issue 或在 QQ 群（1141665008）联系我。</p>' +
      '</div>' : '') + '</section>' +
      '<p class="foot-note">最后更新：2027-01-02<br>继续使用即表示你已阅读并同意以上条款</p>' +
      '</div>';
    return h;
  }

  /* ---------------- 图片查看器 ---------------- */
  var vPinch = null;
  function applyViewerZoom(z, cx, cy, focal) {
    var v = S.viewer; if (!v) return;
    z = Math.max(1, Math.min(6, Math.round(z * 100) / 100));
    var img = document.getElementById('vImg'), st = document.getElementById('vStage');
    if (!img || !st) { v.zoom = z; render(); return; }
    if (cx == null || cy == null) {
      var sr0 = st.getBoundingClientRect();
      cx = sr0.left + sr0.width / 2; cy = sr0.top + sr0.height / 2;
    }
    if (!focal) {
      var ir0 = img.getBoundingClientRect();
      focal = { fx: (cx - ir0.left) / Math.max(1, ir0.width), fy: (cy - ir0.top) / Math.max(1, ir0.height) };
    }
    v.zoom = z;
    img.style.transition = 'none';
    img.style.width = Math.round(z * 1000) / 10 + '%';
    var sr = st.getBoundingClientRect(), ir = img.getBoundingClientRect();
    var contentX = ir.left - sr.left + st.scrollLeft;
    var contentY = ir.top - sr.top + st.scrollTop;
    st.scrollLeft = Math.max(0, contentX + focal.fx * ir.width - (cx - sr.left));
    st.scrollTop = Math.max(0, contentY + focal.fy * ir.height - (cy - sr.top));
    img.style.transition = '';
    var lab = document.getElementById('vZoomLabel'); if (lab) lab.textContent = Math.round(z * 100) + '%';
  }
  function viewViewer() {
    var v = S.viewer; if (!v) return '';
    var url = v.urls[v.idx];
    return '<div class="viewer">' +
      '<div class="v-bar"><button data-act="closeViewer" aria-label="关闭">' + I.close + '</button><span>' + esc(v.title || '原卷') + ' · ' + (v.idx + 1) + '/' + v.urls.length + '</span><span style="width:36px"></span></div>' +
      '<div class="v-stage" id="vStage"><img id="vImg" src="' + esc(url) + '" style="width:' + Math.round(v.zoom * 100) + '%" onerror="__imgErr(this)" alt="原卷"></div>' +
      '<div class="v-ctrl">' +
      '<button data-act="vPrev"' + (v.idx <= 0 ? ' disabled' : '') + '>‹ 上一页</button>' +
      '<button data-act="vZoomOut">−</button>' +
      '<button data-act="vZoomReset" id="vZoomLabel">' + Math.round(v.zoom * 100) + '%</button>' +
      '<button data-act="vZoomIn">＋</button>' +
      '<button data-act="vNext"' + (v.idx >= v.urls.length - 1 ? ' disabled' : '') + '>下一页 ›</button>' +
      '</div></div>';
  }
  function openViewer(urls, idx, title) {
    if (!urls || !urls.length) return;
    S.viewer = { urls: urls, idx: idx || 0, title: title || '原卷', zoom: 1 };
    render();
    var st = document.getElementById('vStage'); if (st) { st.scrollTop = 0; st.scrollLeft = 0; }
  }

  /* ---------------- 渲染 ---------------- */
  function currentKey() {
    if (!S.onboarded) return 'onboard:' + (S.onboardStep || 0);
    if (isLocked()) return 'lock';
    if (S.pin) return 'pin';
    if (S.sub) return 'sub:' + S.sub.examId + ':' + S.sub.courseId;
    if (S.about) return 'about';
    if (S.analysis) return 'ana';
    if (S.yearPick) return 'yearpick';
    if (S.detail && S.detail.type === 'exam') return 'exam:' + S.detail.exam.id;
    if (S.hwCls && S.hwDetail) return 'hwcls:' + S.hwDetail.hw.id;
    if (S.hwRep && S.hwDetail) return 'hwrep:' + S.hwDetail.hw.id;
    if (S.hwDetail) return 'hw:' + S.hwDetail.hw.id;
    return 'tab:' + S.tab;
  }
  var lastSubKey = '';
  function subKeyOf() {
    var s = '';
    if (S.sub) s += '|sr' + (S.sub.loading ? '1' : '0') + (S.sub.err || '');
    if (S.pin) s += '|p' + S.pin.mode;
    if (S.detail && S.detail.type === 'exam') s += '|c' + S.examSel + '|q' + S.examQFilter;
    if (S.hwDetail) s += '|q' + S.hwQFilter + (S.hwRep ? '|hr' : '') + (S.hwCls ? '|hc' + (S.hwCls.loading ? '1' : '0') + (S.hwCls.err || '') + (S.hwCls.rows ? S.hwCls.rows.length : 0) : '');
    if (S.analysis) s += '|a' + S.analysis.tab + '|' + (S.analysis.subject || '') + '|' + (S.analysis.mode || '') + '|' + (S.analysis.typeSubject || '');
    s += '|t' + S.trendMode + '|f' + S.filterCourse;
    return s;
  }
  var lastFullHtml = '';
  function render() {
    var hadSkel = !!app.querySelector('.skel');
    var prevKey = lastViewKey, prevSub = lastSubKey;
    var html, key;
    if (!S.onboarded) { html = viewOnboard(); key = 'onboard:' + (S.onboardStep || 0); }
    else if (isLocked()) { html = viewLock(); key = 'lock'; }
    else if (S.pin) { html = viewPinPage(); key = 'pin'; }
    else if (S.sub) { html = viewSubReport(); key = 'sub:' + S.sub.examId + ':' + S.sub.courseId; }
    else if (S.about) { html = viewAbout(); key = 'about'; }
    else if (!S.profile) { html = viewLogin(); key = 'login'; }
    else if (S.analysis) { html = viewAnalysis(); key = 'ana'; }
    else if (S.yearPick) { html = viewYearPick(); key = 'yearpick'; }
    else if (S.detail && S.detail.type === 'exam') { html = viewExamDetail(); key = 'exam:' + S.detail.exam.id; }
    else if (S.hwCls && S.hwDetail) { html = viewHwCls(); key = 'hwcls:' + S.hwDetail.hw.id; }
    else if (S.hwRep && S.hwDetail) { html = viewHwReport(); key = 'hwrep:' + S.hwDetail.hw.id; }
    else if (S.hwDetail) { html = viewHwDetail(); key = 'hw:' + S.hwDetail.hw.id; }
    else { html = viewMain(); key = 'tab:' + S.tab; }
    var sub = subKeyOf();
    var same = key === lastViewKey;
    var keepY = same ? window.scrollY : 0;
    var full = html + viewViewer() + ((isLocked() || S.pin || !S.onboarded) ? '' : viewUpdate());
    // 内容完全没变就不动 DOM：加载期间会多次 render()，反复重建 DOM 会让图片重新加载、输入框失焦、动画重播
    if (same && full === lastFullHtml) { lastSubKey = sub; syncTabbar(); return; }
    lastFullHtml = full;
    // 复用已经加载完成的图片节点：重绘时不再重新请求/解码，图片不会闪一下
    var pool = {}, olds = app.querySelectorAll('img');
    for (var i = 0; i < olds.length; i++) { var os = olds[i].getAttribute('data-origin') || olds[i].getAttribute('src'); if (os && !pool[os]) pool[os] = olds[i]; }
    app.classList.remove('mv-in'); // 先清掉上一次的入场标记，避免同一页面内重绘时重复播放动画
    app.innerHTML = full;
    var news = app.querySelectorAll('img');
    for (var j = 0; j < news.length; j++) {
      var np = news[j];
      if (np.closest && np.closest('.viewer')) continue;      // 查看器里的图有缩放内联样式，不能替换
      var ns = np.getAttribute('src'), old = ns && pool[ns];
      if (!old || !old.complete || !old.naturalWidth) continue;
      try { old.className = np.className; old.alt = np.alt; np.replaceWith(old); } catch (e) { }
    }
    syncTabbar();
    if (window.Motion) Motion.onRender(app, { key: key, prevKey: prevKey, sub: sub, prevSub: prevSub, same: same, fromSkel: hadSkel, viewer: !!S.viewer });
    lastViewKey = key; lastSubKey = sub;
    if (S.viewer) return;
    if (!same) { window.scrollTo(0, 0); } else { window.scrollTo(0, keepY); }
  }
  function goBack() {
    if (!S.onboarded) {
      if ((S.onboardStep || 0) > 0) { S.onboardStep--; S.onboardAgree = false; render(); window.scrollTo(0, 0); }
      return true;
    }
    if (isLocked()) return true;                       // 锁屏界面按返回不退出、也不跳页
    if (S.pin) { S.pin = null; render(); window.scrollTo(0, 0); return true; }
    if (S.viewer) { S.viewer = null; render(); return true; }
    if (S.sub) { S.sub = null; render(); window.scrollTo(0, 0); return true; }
    if (S.about) { S.about = false; S.aboutOs = false; S.aboutUpdOpen = false; render(); window.scrollTo(0, 0); return true; }
    if (S.analysis) { S.analysis = null; render(); window.scrollTo(0, 0); return true; }
    if (S.yearPick) { S.yearPick = false; render(); window.scrollTo(0, 0); return true; }
    if (S.hwCls) { S.hwCls = null; render(); window.scrollTo(0, 0); return true; }
    if (S.hwRep) { S.hwRep = false; render(); window.scrollTo(0, 0); return true; }
    if (S.detail || S.hwDetail) {
      S.detail = null; S.examReport = null; S.examQs = {}; S.examQErr = {}; S.examX = {}; S.hwDetail = null; S.hwRep = false; S.hwCls = null;
      render(); window.scrollTo(0, 0); return true;
    }
    if (S.tab !== 'home') { S.tab = 'home'; render(); window.scrollTo(0, 0); return true; }
    return false;
  }
  window.__handleBack = function () { return goBack(); };

  /* 图片加载失败时走原生桥：一级走本地缓存（content://，不占内存），二级退回 base64 */
  window.__imgErr = function (img) {
    try {
      if (!img) return;
      var step = img.getAttribute('data-fb') || '0';
      if (step === '2' || step === '3') { img.style.opacity = '.3'; return; }
      var url = img.getAttribute('data-origin') || img.getAttribute('src');
      if (!url || url.indexOf('http') !== 0) { img.style.opacity = '.3'; return; }
      img.setAttribute('data-origin', url); // 记下原始地址，重绘时好把已经加载好的这张图复用回去
      var useData = (step === '1') && bridge.has('getImageData');   // 原生方法名是 getImageData
      if (step === '1' && !useData) { img.style.opacity = '.3'; return; }
      img.setAttribute('data-fb', step === '0' ? '1' : '2');
      var fn = useData ? bridge.imageData : bridge.image;
      fn(url).then(function (r) {
        if (r && r.code === 200 && r.data) {
          img.onerror = function () { window.__imgErr(img); };   // 这一级还是失败 → 再降一级
          img.src = r.data; img.style.opacity = '1';
        } else window.__imgErr(img);
      }).catch(function () { window.__imgErr(img); });
    } catch (e) { }
  };

  /* ---------------- 事件 ---------------- */
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el) return;
    var act = el.getAttribute('data-act');
    try {
      if (act === 'obNext') {
        if ((S.onboardStep || 0) < ONBOARD_TOTAL - 1) { S.onboardStep = (S.onboardStep || 0) + 1; S.onboardAgree = false; render(); window.scrollTo(0, 0); }
      } else if (act === 'obPrev') {
        if ((S.onboardStep || 0) > 0) { S.onboardStep--; S.onboardAgree = false; render(); window.scrollTo(0, 0); }
      } else if (act === 'obAgree') {
        S.onboardAgree = !S.onboardAgree; render();
      } else if (act === 'obDone') {
        if (!S.onboardAgree) return;
        S.onboarded = true; S.onboardStep = 0; S.onboardAgree = false; K.set('onboarded', 1);
        render(); window.scrollTo(0, 0);
      }
      else if (act === 'tab') {
        switchTab(el.getAttribute('data-tab'));
      } else if (act === 'about') {
        S.about = true; S.aboutOs = false; S.aboutUpdOpen = false; S.detail = null; S.hwDetail = null; S.hwRep = false; S.hwCls = null; S.viewer = null; S.analysis = null; S.yearPick = false; S.sub = null; S.pin = null; render(); window.scrollTo(0, 0);
      } else if (act === 'toggleLock') { toggleLock(); }
      else if (act === 'pinKey') { pinPress(el.getAttribute('data-k')); }
      else if (act === 'pinBack') { pinDelete(); }
      else if (act === 'pinCancel') { S.pin = null; render(); window.scrollTo(0, 0); }
      else if (act === 'openSubReport') { openSubReport(el.getAttribute('data-cid')); }
      else if (act === 'refreshSub') {
        if (S.sub && S.detail && S.detail.type === 'exam' && S.examReport) {
          var sc = null;
          S.examReport.courses.forEach(function (x) { if (String(x.courseId) === String(S.sub.courseId)) sc = x; });
          if (sc) { loadSubReport(S.detail.exam, sc, true); toast('已刷新'); }
        }
      } else if (act === 'openAna') { openAna(); }
      else if (act === 'anaTab') {
        var a = S.analysis; if (!a) return;
        a.tab = el.getAttribute('data-tab'); render();
        if (a.ready && a.tab === 'type') ensureTypeScan(a.typeSubject);
      } else if (act === 'anaRefresh') {
        var a2 = S.analysis; if (a2) { a2.ready = false; a2.goalRes = null; ensureAnalysisData(); }
      } else if (act === 'anaSubject') { var a3 = S.analysis; if (a3) { a3.subject = el.getAttribute('data-s'); render(); } }
      else if (act === 'anaMode') { var a4 = S.analysis; if (a4) { a4.mode = el.getAttribute('data-mode'); render(); } }
      else if (act === 'anaTypeSub') { var a5 = S.analysis; if (a5) { a5.typeSubject = el.getAttribute('data-s'); ensureTypeScan(a5.typeSubject); render(); } }
      else if (act === 'goalCalc') { doGoalCalc(); }
      else if (act === 'exportCsv') { exportCsv(); }
      else if (act === 'exportExam') { exportExamImage(); }
      else if (act === 'yearPick') { S.yearPick = true; render(); window.scrollTo(0, 0); }
      else if (act === 'pickYear') { pickYear(el.getAttribute('data-name')); }
      else if (act === 'toggleDark') { S.dark = !S.dark; K.set('dark', S.dark ? 1 : 0); applyTheme(); render(); }
      else if (act === 'toggleMotion') {
        S.reduceMotion = !S.reduceMotion; K.set('reduceMotion', S.reduceMotion ? 1 : 0);
        applyMotion(); render();
        toast(S.reduceMotion ? '已开启减少动态效果' : '已恢复动效');
      }
      else if (act === 'fontScale') {
        var fv = parseFloat(el.getAttribute('data-v')) || 1;
        S.fontScale = fv; K.set('fontScale', fv); applyFont(); render();
        toast(fv === 1 ? '已恢复标准字号' : '字号已调大');
      }
      else if (act === 'copyQQ') { copyText(QQ_GROUP); }
      else if (act === 'openSite') { openUrl(OFFICIAL_SITE); }
      else if (act === 'copySite') { copyText(OFFICIAL_SITE); }
      else if (act === 'openRepo') { openUrl(GITHUB_REPO); }
      else if (act === 'copyRepo') { copyText(GITHUB_REPO); }
      else if (act === 'openWearRepo') { openUrl(WEAR_REPO); }
      else if (act === 'copyWearRepo') { copyText(WEAR_REPO); }
      else if (act === 'toggleOs') { S.aboutOs = !S.aboutOs; render(); }
      else if (act === 'toggleUpdLog') { S.aboutUpdOpen = !S.aboutUpdOpen; render(); }
      else if (act === 'checkUpd') { checkUpdate(true); }
      else if (act === 'updLater' || act === 'updMask') {
        if (act === 'updMask' && e.target !== el) return;
        if (S.updDl && S.updDl.on) return;            // 正在下载，别把弹窗关掉
        S.updShow = false; if (S.updInfo) K.set('updSkip', S.updInfo.versionCode); render();
      } else if (act === 'updGo') {
        startUpdate();
      } else if (act === 'updCopy') {
        var copyList = updApkCandidates();
        if (copyList.length) copyText(copyList[0]);
      }
      else if (act === 'joinQQ') {
        try { if (window.Xjy && Xjy.openExternal) Xjy.openExternal(QQ_GROUP_URL); else window.open(QQ_GROUP_URL, '_blank'); }
        catch (e) { toast('打开失败，请复制群号：' + QQ_GROUP); }
      }
      else if (act === 'toggleNotify') { toggleNotify(); }
      else if (act === 'pin') { togglePin(el.getAttribute('data-id')); }
      else if (act === 'refresh') { refreshAll(); toast('已刷新'); }
      else if (act === 'doLogin') { doLogin(); }
      else if (act === 'eye') { toggleEye(); }
      else if (act === 'openExam') { openExam(el.getAttribute('data-id')); }
      else if (act === 'back') { goBack(); }
      else if (act === 'selCourse') { selectCourse(el.getAttribute('data-cid')); }
      else if (act === 'toggleCls') { var ck2 = el.getAttribute('data-key'); if (ck2) { S.clsOpen[ck2] = !S.clsOpen[ck2]; render(); } }
      else if (act === 'trend') { S.trendMode = el.getAttribute('data-mode'); render(); }
      else if (act === 'qfilter') { S.examQFilter = el.getAttribute('data-f'); render(); }
      else if (act === 'hwqfilter') { S.hwQFilter = el.getAttribute('data-f'); render(); }
      else if (act === 'hwfilter') { S.filterCourse = el.getAttribute('data-c'); S.hwLimit = 20; render(); }
      else if (act === 'hwrange') { S.hwRange = el.getAttribute('data-r') || 'all'; S.hwLimit = 20; render(); }
      else if (act === 'hwMore') { moreHw(); }
      else if (act === 'openHw') { openHw(el.getAttribute('data-id')); }
      else if (act === 'openHwReport') { if (S.hwDetail && !S.hwRep) { S.hwRep = true; S.hwCls = null; render(); window.scrollTo(0, 0); } }
      else if (act === 'openHwCls') { if (S.hwDetail && !S.hwCls) openHwCls(); }
      else if (act === 'refreshHwCls') { if (S.hwCls) loadHwCls(); }
      else if (act === 'refreshExam' || act === 'retryExam') {
        if (S.detail && S.detail.type === 'exam') { if (S.detail.err) S.examReport = null; loadExamReport(S.detail.exam); toast('已刷新'); }
      } else if (act === 'reloadQs') {
        if (S.detail && S.detail.type === 'exam') { loadExamQs(S.detail.exam, el.getAttribute('data-cid'), true); }
      } else if (act === 'refreshHw') { loadHwDetail(true); if (S.hwDetail) loadHwCmp(S.hwDetail.hw, true); toast('已刷新'); }
      else if (act === 'reloadHw') { loadHwDetail(true); if (S.hwDetail) loadHwCmp(S.hwDetail.hw, true); }
      else if (act === 'viewHwPaper') { openHwPaper(); }
      else if (act === 'viewImg') {
        var u = el.getAttribute('data-url');
        openViewer([u], 0, u && u.indexOf('exam.xinjiaoyu') >= 0 ? '考试原卷' : '作答图片');
      } else if (act === 'closeViewer') { S.viewer = null; render(); }
      else if (act === 'vPrev') { if (S.viewer && S.viewer.idx > 0) { S.viewer.idx--; S.viewer.zoom = 1; render(); var st1 = document.getElementById('vStage'); if (st1) { st1.scrollTop = 0; st1.scrollLeft = 0; } } }
      else if (act === 'vNext') { if (S.viewer && S.viewer.idx < S.viewer.urls.length - 1) { S.viewer.idx++; S.viewer.zoom = 1; render(); var st2 = document.getElementById('vStage'); if (st2) { st2.scrollTop = 0; st2.scrollLeft = 0; } } }
      else if (act === 'vZoomIn') { if (S.viewer) applyViewerZoom(S.viewer.zoom + 0.5); }
      else if (act === 'vZoomOut') { if (S.viewer) applyViewerZoom(S.viewer.zoom - 0.5); }
      else if (act === 'vZoomReset') { if (S.viewer) { applyViewerZoom(1); var stz = document.getElementById('vStage'); if (stz) { stz.scrollTop = 0; stz.scrollLeft = 0; } } }
      else if (act === 'logout') { doLogout(); }
      else if (act === 'clearCache') {
        K.clearCaches(); S.exams = null; S.hw = null; S.year = null;
        S.reports = {}; S.anaType = {}; S.newExams = {}; S.analysis = null; S.pinned = []; S.yearPick = false; S.examX = {};
        S.examRank = {}; S.examRaw = {}; S.examSubRaw = {}; S.clsOpen = {}; S.sub = null;
        toast('缓存已清除，正在重新加载'); render(); refreshAll(true);
      }
    } catch (err) { console.error(err); toast('操作出错：' + (err && err.message ? err.message : err)); }
  });
  function togglePin(id) {
    id = String(id);
    var i = S.pinned.indexOf(id);
    if (i >= 0) S.pinned.splice(i, 1); else S.pinned.unshift(id);
    K.set(ck('pinned'), S.pinned);
    render(); toast(i >= 0 ? '已取消置顶' : '已置顶，会排在成绩列表最前面');
  }
  function toggleNotify() {
    if (!bridge.has('setNotify')) { toast('当前版本不支持通知'); return; }
    var on = !S.notifyOn;
    bridge.setNotify(on).then(function (r) {
      if (r && r.code === 200) {
        S.notifyOn = on; syncNotifyState(); render();
        toast(on ? '已开启新成绩通知' : '已关闭新成绩通知');
      } else { syncNotifyState(); render(); toast((r && r.msg) || '需要系统通知权限'); }
    }).catch(function () { toast('设置失败'); });
  }
  function applyExamFilter() {
    var cont = document.getElementById('examList'); if (!cont) return;
    app.classList.remove('mv-in'); app.removeAttribute('data-mv'); // 搜索时直接换列表，不播放入场动画
    lastFullHtml = ''; // 列表被直接改过，下一次 render 必须重建
    var list = examListSorted();
    cont.innerHTML = list.length ? list.map(examRow).join('') : '<div class="card empty"><b>没有匹配的考试</b>换个关键词试试</div>';
  }
  function applyHwFilter() {
    var cont = document.getElementById('hwList'); if (!cont) return;
    app.classList.remove('mv-in'); app.removeAttribute('data-mv'); // 搜索时直接换列表，不播放入场动画
    lastFullHtml = '';
    cont.innerHTML = hwListHtml();
  }
  document.addEventListener('input', function (e) {
    if (!e.target) return;
    if (e.target.id === 'loginUser') S.loginU = e.target.value;
    else if (e.target.id === 'loginPwd') S.loginP = e.target.value;
    else if (e.target.id === 'examSearch') { S.examQuery = e.target.value; applyExamFilter(); }
    else if (e.target.id === 'hwSearch') { S.hwQuery = e.target.value; applyHwFilter(); }
    else if (e.target.id === 'goalScore' && S.analysis) S.analysis.goalScore = e.target.value;
    else if (e.target.id === 'goalRank' && S.analysis) S.analysis.goalRank = e.target.value;
  });
  document.addEventListener('change', function (e) {
    if (!e.target || !S.analysis) return;
    if (e.target.id === 'cmpA') { S.analysis.cmpA = e.target.value; render(); }
    else if (e.target.id === 'cmpB') { S.analysis.cmpB = e.target.value; render(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target && (e.target.id === 'loginPwd' || e.target.id === 'loginUser')) { doLogin(); }
  });

  /* ---------------- 下拉刷新 ---------------- */
  var ptr = { on: false, active: false, startY: 0, dy: 0 };
  function ptrEl() { return document.getElementById('ptr'); }
  function ptrSet(dy, busy, dragging) {
    var el = ptrEl(); if (!el) return;
    var d = Math.max(0, Math.min(110, dy));
    el.classList.toggle('drag', !!dragging);          // 手指拖着走时不加过渡，跟手
    el.style.transform = 'translate3d(0,' + (d - 56) + 'px,0)';
    el.classList.toggle('show', d > 4 || !!busy);
    el.classList.toggle('ready', d > 64);
    el.classList.toggle('busy', !!busy);
    var lab = el.querySelector('span');
    if (lab) lab.textContent = busy ? '正在刷新…' : (d > 64 ? '松手即可刷新' : '下拉刷新');
  }
  function ptrAllowed() {
    return !!(S.profile && !S.viewer && !S.updShow && !S.loading && !S.logging && !isLocked() && !S.pin && !S.sub);
  }
  function ptrTrigger() {
    if (S.detail && S.detail.type === 'exam') { loadExamReport(S.detail.exam); toast('已刷新'); }
    else if (S.hwDetail) { loadHwDetail(true); if (S.hwDetail) loadHwCmp(S.hwDetail.hw, true); toast('已刷新'); }
    else if (S.analysis) { S.analysis.ready = false; S.analysis.goalRes = null; ensureAnalysisData(); toast('已刷新'); }
    else { refreshAll(); toast('已刷新'); }
  }
  document.addEventListener('touchstart', function (e) {
    ptr.on = false; ptr.active = false;
    if (!ptrAllowed() || !e.touches || e.touches.length !== 1) return;
    if (window.scrollY > 0) return;
    var t = e.target;
    if (t && t.closest && t.closest('#tabbar, .upd-dlg, #viewer')) return;   // 底栏拖动、弹窗里不触发
    ptr.on = true; ptr.startY = e.touches[0].clientY; ptr.dy = 0;
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (!ptr.on) return;
    var dy = e.touches[0].clientY - ptr.startY;
    if (dy <= 0 || window.scrollY > 0) {
      if (ptr.active) { ptr.active = false; ptrSet(0, false); }
      return;
    }
    ptr.active = true;
    ptr.dy = dy * 0.55;              // 阻尼：拉起来不费劲
    ptrSet(ptr.dy, false, true);
    if (e.cancelable) e.preventDefault();
  }, { passive: false });
  function ptrEnd() {
    if (!ptr.on) return;
    ptr.on = false;
    if (ptr.active && ptr.dy > 64 && ptrAllowed()) {
      ptrSet(64, true);
      ptrTrigger();
      setTimeout(function () { ptrSet(0, false); }, 900);
    } else { ptr.active = false; ptrSet(0, false); }
  }
  document.addEventListener('touchend', ptrEnd, { passive: true });
  document.addEventListener('touchcancel', ptrEnd, { passive: true });
  /* 原卷查看器：双指捏合缩放（以两指中点为锚点，1x–6x） */
  document.addEventListener('touchstart', function (e) {
    if (!S.viewer || !e.touches || e.touches.length !== 2) return;
    var t = e.target;
    if (t && t.closest && !t.closest('#vStage')) return;
    var st = document.getElementById('vStage'), img = document.getElementById('vImg');
    if (!st || !img) return;
    var t1 = e.touches[0], t2 = e.touches[1];
    var cx = (t1.clientX + t2.clientX) / 2, cy = (t1.clientY + t2.clientY) / 2;
    var ir = img.getBoundingClientRect();
    vPinch = {
      d0: Math.max(1, Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY)),
      z0: S.viewer.zoom || 1,
      fx: (cx - ir.left) / Math.max(1, ir.width),
      fy: (cy - ir.top) / Math.max(1, ir.height)
    };
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (!vPinch || !S.viewer || !e.touches || e.touches.length < 2) return;
    var t1 = e.touches[0], t2 = e.touches[1];
    var dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
    var cx = (t1.clientX + t2.clientX) / 2, cy = (t1.clientY + t2.clientY) / 2;
    applyViewerZoom(vPinch.z0 * dist / vPinch.d0, cx, cy, { fx: vPinch.fx, fy: vPinch.fy });
    if (e.cancelable) e.preventDefault();
  }, { passive: false });
  function vPinchEnd(e) {
    if (!vPinch) return;
    if (e.touches && e.touches.length >= 2) return;
    vPinch = null;
    var img = document.getElementById('vImg'); if (img) img.style.transition = '';
  }
  document.addEventListener('touchend', vPinchEnd, { passive: true });
  document.addEventListener('touchcancel', vPinchEnd, { passive: true });

  /* 页面脚本出错导致白屏时自动重载一次（只重载一次，避免死循环） */
  function autoRecover() {
    try {
      var a = document.getElementById('app');
      if (!a || a.children.length > 0) return;      // 有内容就不动，只在真的白屏时救一次
      var n = parseInt(sessionStorage.getItem('xjy:recover') || '0', 10);
      if (n >= 1) return;
      sessionStorage.setItem('xjy:recover', String(n + 1));
      setTimeout(function () { location.reload(); }, 500);
    } catch (e) { }
  }
  window.addEventListener('error', function () { autoRecover(); });
  window.addEventListener('unhandledrejection', function () { autoRecover(); });

  /* ---------------- 启动 ---------------- */
  function boot() {
    S.onboarded = !!K.get('onboarded');
    S.onboardStep = 0; S.onboardAgree = false;
    S.loginU = K.get('lastUser') || '';
    S.dark = !!K.get('dark');
    S.lockOn = !!K.get('lockPin');
    var rm = K.get('reduceMotion');
    S.reduceMotion = (rm === null || rm === undefined) ? sysReduceMotion() : !!rm;
    var fs = K.get('fontScale');
    S.fontScale = (typeof fs === 'number' && fs > 0.8 && fs < 1.6) ? fs : 1;
    applyTheme();
    applyMotion();
    applyFont();
    syncNotifyState();
    buildTabbar();
    setTimeout(function () { checkUpdate(false); }, 1500);
    try {
      var sess = bridge.session();
      if (sess && sess.loggedIn && sess.info) {
        var p = profileFromInfo(sess.info);
        var old = K.get('profile');
        if (old && old.studentId && old.studentId !== p.studentId) K.clearAll();
        S.profile = p; K.set('profile', p);
        if (S.lockOn) { S.locked = true; S.lockBuf = ''; S.lockMsg = ''; }   // 冷启动：开了应用锁就先锁上
        hydrateFromCache(); render(); refreshAll(true);
        return;
      }
    } catch (e) { console.error(e); }
    render();
  }
  boot();
})();
