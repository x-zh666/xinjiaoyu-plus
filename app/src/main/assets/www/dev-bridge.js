/* 仅用于在电脑浏览器里调试（配合 tools/devserver.js）。
   APK 内由 Android 原生注入 window.Xjy，这段代码不会生效。 */
(function () {
  if (window.Xjy || location.protocol === 'file:') return;

  function post(payload, id) {
    fetch('/__bridge', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      .then(function (r) { return r.text(); })
      .then(function (t) {
        if (payload.m === 'saveImage' || payload.m === 'shareText' || payload.m === 'notify') {
          try { console.log('[dev-bridge] ' + payload.m + ' →', t); } catch (e) { }
        }
        if (id != null && window.__bridge) window.__bridge(id, t);
      })
      .catch(function (e) { if (id != null && window.__bridge) window.__bridge(id, JSON.stringify({ code: -1, msg: '调试服务异常：' + e.message })); });
  }
  function syncCall(payload, fallback) {
    try {
      var x = new XMLHttpRequest();
      x.open('POST', '/__bridge', false);
      x.setRequestHeader('Content-Type', 'application/json');
      x.send(JSON.stringify(payload));
      return x.responseText;
    } catch (e) { return fallback; }
  }
  var syncId = 900000;
  window.Xjy = {
    login: function (id, u, p) { post({ m: 'login', u: u, p: p }, id); },
    call: function (id, method, path, query, body) { post({ m: 'call', method: method, path: path, query: query, body: body }, id); },
    relogin: function (id) { post({ m: 'relogin' }, id); },
    logout: function () { post({ m: 'logout' }); },
    session: function () { return syncCall({ m: 'session' }, '{"loggedIn":false}'); },
    getImage: function (id, url) { post({ m: 'getImage', url: url }, id); },
    getImageData: function (id, url) { post({ m: 'getImageData', url: url }, id); },
    /* 应用内下载更新（调试：模拟下载进度后直接返回成功） */
    installApk: function (id, urlsJson, name) { post({ m: 'installApk', urls: urlsJson, name: name || '' }, id); },
    /* 注意：这里故意不实现 setFontScale，让浏览器走 CSS 兜底，方便肉眼验证字号缩放 */
    openExternal: function (url) { window.open(url, '_blank'); },
    httpGet: function (id, url) { post({ m: 'httpGet', url: url }, id); },
    toast: function (m) { /* 调试模式下用页面上的 toast 即可 */ },

    /* ---- v1.3 新增 ---- */
    notify: function (id, title, text) {
      post({ m: 'notify', title: title, text: text }, id);
      try { if (window.Notification && Notification.permission === 'granted') new Notification(title || '新教育++', { body: text || '' }); } catch (e) { }
    },
    notifyState: function () { return syncCall({ m: 'notifyState' }, '{"granted":false,"enabled":false}'); },
    setNotify: function (id, on) { post({ m: 'setNotify', on: !!on }, id); },
    saveImage: function (id, dataUrl, name, share) { post({ m: 'saveImage', dataUrl: dataUrl, name: name, share: !!share }, id); },
    shareText: function (id, text, title) { post({ m: 'shareText', text: text, title: title || '' }, id); },
    setTheme: function (dark) { post({ m: 'setTheme', dark: !!dark }); },
    syncSeen: function (json) { post({ m: 'syncSeen', json: json }); },
    saveWidget: function (json) { post({ m: 'saveWidget', json: json }); }
  };
})();