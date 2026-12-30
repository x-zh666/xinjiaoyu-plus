package com.xinjiaoyu.plus;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Base64;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends Activity {

    private static final String SP = "xjy_plus_prefs";
    private WebView webView;
    private XjyClient client;
    private Object backCallback;
    private boolean darkBoot;
    private final ExecutorService pool = Executors.newFixedThreadPool(4);

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        darkBoot = getSharedPreferences(SP, MODE_PRIVATE).getBoolean("dark", false);
        applySystemBars(darkBoot);

        client = XjyClient.get(this);
        setupWebView();

        // 顺手清理一次图片缓存（删掉过期文件、控制总体积）
        bg(new Runnable() {
            @Override
            public void run() {
                try {
                    client.trimImageCache();
                } catch (Throwable ignored) {
                }
            }
        });

        // Android 13+ 开启“预测式返回”后，系统不再调用 onBackPressed()，侧边滑动返回会直接把 Activity 关掉。
        // 清单里已关闭预测式返回（走经典 onBackPressed）；这里再注册一个回调兜底，
        // 万一某个系统强开了预测式返回，也不会按一下返回就退出 App。
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            try {
                OnBackInvokedCallback cb = new OnBackInvokedCallback() {
                    @Override
                    public void onBackInvoked() {
                        handleBack();
                    }
                };
                getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, cb);
                backCallback = cb;
            } catch (Throwable ignored) {
            }
        }
    }

    /** 创建（或重建）WebView 并加载页面；渲染进程崩溃后也走这里 */
    @SuppressLint("SetJavaScriptEnabled")
    private void setupWebView() {
        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor(darkBoot ? "#0F1220" : "#F3F4F9"));
        setContentView(webView);

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setLoadsImagesAutomatically(true);
        s.setBlockNetworkImage(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setTextZoom((int) Math.round(getSharedPreferences(SP, MODE_PRIVATE).getFloat("fontScale", 1f) * 100));
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            s.setSafeBrowsingEnabled(false);
        }

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage cm) {
                return true;
            }
        });

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                String scheme = u.getScheme();
                if ("file".equals(scheme) || "about".equals(scheme) || "data".equals(scheme) || "content".equals(scheme)) return false;
                if ("http".equals(scheme) || "https".equals(scheme)) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, u));
                    } catch (Exception ignored) {
                    }
                    return true;
                }
                return true;
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                // 渲染进程被系统回收或崩溃：重建 WebView 重新加载，避免白屏卡死
                recreateWebView();
                return true;
            }
        });

        webView.addJavascriptInterface(new Bridge(), "Xjy");
        webView.loadUrl("file:///android_asset/www/index.html");
    }

    /** WebView 渲染进程崩溃后的自愈：丢掉旧 WebView，重新建一个并加载页面 */
    private void recreateWebView() {
        try {
            if (webView != null) {
                ViewGroup parent = (ViewGroup) webView.getParent();
                if (parent != null) parent.removeView(webView);
                try {
                    webView.removeJavascriptInterface("Xjy");
                } catch (Throwable ignored) {
                }
                webView.destroy();
            }
        } catch (Throwable ignored) {
        }
        webView = null;
        try {
            setupWebView();
            if (webView != null) {
                webView.postDelayed(new Runnable() {
                    @Override
                    public void run() {
                        try {
                            webView.evaluateJavascript("window.Xjy && Xjy.toast && Xjy.toast('页面已自动恢复')", null);
                        } catch (Throwable ignored) {
                        }
                    }
                }, 1200);
            }
        } catch (Throwable e) {
            finish();
        }
    }

    /** 统一的返回处理：先交给网页（关闭查看器 / 返回上一页 / 回到首页），网页处理不了才退到后台 */
    private void handleBack() {
        if (webView == null) {
            moveTaskToBack(true);
            return;
        }
        try {
            // 注意：evaluateJavascript 的回调值是 JSON 编码后的结果。这里必须让表达式返回布尔值，
            // 回调才会是 "true"/"false"；如果返回字符串 'true'，回调会带引号（"\"true\""），
            // 导致永远判断为“网页没处理”，返回上一页后又被 moveTaskToBack 切到后台。
            webView.evaluateJavascript("(function(){try{return !!(window.__handleBack && window.__handleBack());}catch(e){return false;}})()", value -> {
                boolean handled = "true".equals(value) || "\"true\"".equals(value);
                if (!handled) {
                    moveTaskToBack(true);
                }
            });
        } catch (Throwable ignored) {
            moveTaskToBack(true);
        }
    }

    private void applySystemBars(boolean dark) {
        Window w = getWindow();
        int bg = Color.parseColor(dark ? "#0F1220" : "#F3F4F9");
        w.setStatusBarColor(bg);
        w.setNavigationBarColor(bg);
        View dv = w.getDecorView();
        int flags = dv.getSystemUiVisibility();
        flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        if (!dark) {
            flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        }
        dv.setSystemUiVisibility(flags);
    }

    private void reply(int id, String json) {
        if (webView == null) return;
        final String js = "window.__bridge && window.__bridge(" + id + "," + JSONObject.quote(json) + ")";
        try {
            webView.post(new Runnable() {
                @Override
                public void run() {
                    try {
                        webView.evaluateJavascript(js, null);
                    } catch (Throwable ignored) {
                    }
                }
            });
        } catch (Throwable ignored) {
        }
    }

    private void bg(final Runnable r) {
        pool.execute(r);
    }

    /** 更新下载进度回传给网页（节流由调用方控制） */
    private void postProgress(final int pct) {
        if (webView == null) return;
        try {
            webView.post(new Runnable() {
                @Override
                public void run() {
                    try {
                        webView.evaluateJavascript("window.__updProgress && window.__updProgress(" + pct + ")", null);
                    } catch (Throwable ignored) {
                    }
                }
            });
        } catch (Throwable ignored) {
        }
    }

    private static boolean isZip(File f) {
        InputStream in = null;
        try {
            in = new FileInputStream(f);
            int a = in.read();
            int b = in.read();
            return a == 0x50 && b == 0x4B;   // "PK"
        } catch (Throwable e) {
            return false;
        } finally {
            if (in != null) {
                try {
                    in.close();
                } catch (Throwable ignored) {
                }
            }
        }
    }

    /**
     * 应用内下载更新：依次尝试候选地址，下载到应用私有目录后直接拉起系统安装界面。
     * 结果通过 reply(id, ...) 回给网页（未知来源未授权时返回 code -2，网页提示用户去开权限）。
     */
    private void doInstallApk(final int id, String urlsJson, String fileName) {
        List<String> urls = new ArrayList<>();
        try {
            JSONArray arr = new JSONArray(urlsJson == null ? "[]" : urlsJson);
            for (int i = 0; i < arr.length(); i++) {
                String u = arr.optString(i, "");
                if (u.startsWith("https://")) urls.add(u);
            }
        } catch (Throwable ignored) {
        }
        if (urls.isEmpty()) {
            reply(id, errJson("更新地址缺失"));
            return;
        }

        String name = (fileName != null && fileName.matches("[A-Za-z0-9._-]+\\.apk")) ? fileName : "xinjiaoyu-plus-update.apk";
        File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
        if (dir == null) dir = getCacheDir();
        if (!dir.exists() && !dir.mkdirs()) {
            reply(id, errJson("无法创建下载目录"));
            return;
        }
        final File out = new File(dir, name);

        String lastErr = "下载失败";
        boolean ok = false;
        for (String url : urls) {
            HttpURLConnection conn = null;
            try {
                conn = (HttpURLConnection) new URL(url).openConnection();
                conn.setConnectTimeout(12000);
                conn.setReadTimeout(30000);
                conn.setInstanceFollowRedirects(true);
                conn.setRequestProperty("User-Agent", "XinJiaoYuPlus");
                int code = conn.getResponseCode();
                if (code != 200) {
                    lastErr = "下载失败（HTTP " + code + "）";
                    conn.disconnect();
                    continue;
                }
                long total = conn.getContentLengthLong();
                InputStream in = conn.getInputStream();
                File tmp = new File(dir, name + ".part");
                OutputStream os = new FileOutputStream(tmp);
                byte[] buf = new byte[16384];
                int n, done = 0, lastPct = -1;
                long lastPost = 0;
                while ((n = in.read(buf)) > 0) {
                    os.write(buf, 0, n);
                    done += n;
                    if (total > 0) {
                        int pct = (int) (done * 100L / total);
                        long now = System.currentTimeMillis();
                        if (pct != lastPct && now - lastPost > 250) {
                            lastPct = pct;
                            lastPost = now;
                            postProgress(pct);
                        }
                    }
                }
                os.flush();
                os.close();
                in.close();
                conn.disconnect();
                if (tmp.length() < 20000) {
                    tmp.delete();
                    lastErr = "下载的文件不完整";
                    continue;
                }
                if (!isZip(tmp)) {
                    tmp.delete();
                    lastErr = "下载的文件不是安装包";
                    continue;
                }
                if (out.exists() && !out.delete()) {
                    tmp.delete();
                    lastErr = "无法替换旧安装包";
                    continue;
                }
                if (!tmp.renameTo(out)) {
                    tmp.delete();
                    lastErr = "无法保存安装包";
                    continue;
                }
                ok = true;
                break;
            } catch (Throwable e) {
                String m = e.getMessage();
                lastErr = "下载失败：" + (m == null ? "网络异常" : m);
                if (conn != null) conn.disconnect();
            }
        }
        if (!ok) {
            reply(id, errJson(lastErr));
            return;
        }

        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                try {
                    if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
                        try {
                            startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())));
                        } catch (Throwable ignored) {
                        }
                        reply(id, "{\"code\":-2,\"msg\":\"请先在系统设置里允许「新教育++」安装应用，然后回来再点一次「立即更新」\"}");
                        return;
                    }
                    Intent it = new Intent(Intent.ACTION_VIEW);
                    it.setDataAndType(XjyFileProvider.uriFor(MainActivity.this, out), "application/vnd.android.package-archive");
                    it.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(it);
                    reply(id, "{\"code\":200,\"msg\":\"安装包已下载完成，请在弹出的界面完成安装\"}");
                } catch (Throwable e) {
                    reply(id, errJson("无法拉起安装：" + e.getMessage()));
                }
            }
        });
    }

    private static String errJson(String msg) {
        try {
            JSONObject o = new JSONObject();
            o.put("code", -1);
            o.put("msg", msg == null ? "失败" : msg);
            return o.toString();
        } catch (Exception e) {
            return "{\"code\":-1,\"msg\":\"失败\"}";
        }
    }

    /** 把 dataURL 图片存到相册（Android 10+ 用 MediaStore；更低版本存到应用目录） */
    private String doSaveImage(String dataUrl, String name, boolean share) {
        try {
            if (dataUrl == null) return errJson("图片数据为空");
            int comma = dataUrl.indexOf(',');
            String b64 = comma >= 0 ? dataUrl.substring(comma + 1) : dataUrl;
            byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
            if (bytes == null || bytes.length == 0) return errJson("图片数据为空");
            String safe = (name == null || name.trim().isEmpty()) ? ("新教育_" + System.currentTimeMillis()) : name.trim().replaceAll("[\\\\/:*?\"<>|\\s]+", "_");
            if (safe.length() > 40) safe = safe.substring(0, 40);

            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues cv = new ContentValues();
                cv.put(MediaStore.Images.Media.DISPLAY_NAME, safe + ".png");
                cv.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
                cv.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/新教育++");
                cv.put(MediaStore.Images.Media.IS_PENDING, 1);
                final Uri uri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, cv);
                if (uri == null) return errJson("无法写入相册");
                OutputStream os = getContentResolver().openOutputStream(uri);
                if (os == null) return errJson("无法写入相册");
                os.write(bytes);
                os.flush();
                os.close();
                cv.clear();
                cv.put(MediaStore.Images.Media.IS_PENDING, 0);
                getContentResolver().update(uri, cv, null, null);
                if (share) {
                    runOnUiThread(new Runnable() {
                        @Override
                        public void run() {
                            try {
                                Intent it = new Intent(Intent.ACTION_SEND);
                                it.setType("image/png");
                                it.putExtra(Intent.EXTRA_STREAM, uri);
                                it.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                                startActivity(Intent.createChooser(it, "分享成绩单"));
                            } catch (Throwable ignored) {
                            }
                        }
                    });
                    return "{\"code\":200,\"msg\":\"已保存到相册「新教育++」，已打开分享\"}";
                }
                return "{\"code\":200,\"msg\":\"已保存到相册「新教育++」\"}";
            } else {
                File dir = getExternalFilesDir(Environment.DIRECTORY_PICTURES);
                if (dir == null) dir = getFilesDir();
                if (!dir.exists()) dir.mkdirs();
                File f = new File(dir, safe + ".png");
                FileOutputStream fos = new FileOutputStream(f);
                fos.write(bytes);
                fos.flush();
                fos.close();
                return "{\"code\":200,\"msg\":\"已保存到 " + f.getAbsolutePath() + "\"}";
            }
        } catch (Throwable e) {
            return errJson("保存失败：" + e.getMessage());
        }
    }

    public class Bridge {

        @JavascriptInterface
        public void login(final int id, final String username, final String password) {
            bg(new Runnable() {
                @Override
                public void run() {
                    reply(id, client.login(username, password));
                }
            });
        }

        @JavascriptInterface
        public void call(final int id, final String method, final String path, final String queryJson, final String bodyJson) {
            bg(new Runnable() {
                @Override
                public void run() {
                    reply(id, client.call(method, path, queryJson, bodyJson));
                }
            });
        }

        @JavascriptInterface
        public void relogin(final int id) {
            bg(new Runnable() {
                @Override
                public void run() {
                    boolean ok = client.relogin();
                    reply(id, "{\"code\":" + (ok ? 200 : 401) + "}");
                }
            });
        }

        @JavascriptInterface
        public void logout() {
            bg(new Runnable() {
                @Override
                public void run() {
                    client.logout();
                }
            });
        }

        @JavascriptInterface
        public String session() {
            return client.session();
        }

        @JavascriptInterface
        public void getImage(final int id, final String url) {
            bg(new Runnable() {
                @Override
                public void run() {
                    reply(id, client.fetchImageCached(url));
                }
            });
        }

        /** 图片二级兜底：直接回 base64（本地缓存地址加载失败时用） */
        @JavascriptInterface
        public void getImageData(final int id, final String url) {
            bg(new Runnable() {
                @Override
                public void run() {
                    reply(id, client.fetchImage(url));
                }
            });
        }

        /** 应用内下载更新：urlsJson 是候选地址数组（JSON），下载完成后直接拉起系统安装 */
        @JavascriptInterface
        public void installApk(final int id, final String urlsJson, final String fileName) {
            bg(new Runnable() {
                @Override
                public void run() {
                    doInstallApk(id, urlsJson, fileName);
                }
            });
        }

        /** 字号缩放（1 = 标准，1.12 = 大，1.25 = 更大），走 WebView 的文字缩放 */
        @JavascriptInterface
        public void setFontScale(final float scale) {
            final float v = (scale < 0.8f || scale > 1.6f) ? 1f : scale;
            getSharedPreferences(SP, MODE_PRIVATE).edit().putFloat("fontScale", v).apply();
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        if (webView != null) webView.getSettings().setTextZoom((int) Math.round(v * 100));
                    } catch (Throwable ignored) {
                    }
                }
            });
        }

        @JavascriptInterface
        public void openExternal(final String url) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
            } catch (Exception ignored) {
            }
        }

        /* v1.5 检查更新：原生拉取远程 version.json（不依赖 WebView 的跨域策略） */
        @JavascriptInterface
        public void httpGet(final int id, final String url) {
            bg(new Runnable() {
                @Override
                public void run() {
                    HttpURLConnection conn = null;
                    try {
                        URL u = new URL(url);
                        conn = (HttpURLConnection) u.openConnection();
                        conn.setConnectTimeout(8000);
                        conn.setReadTimeout(8000);
                        conn.setRequestMethod("GET");
                        conn.setInstanceFollowRedirects(true);
                        conn.setRequestProperty("Accept", "application/json, text/plain, */*");
                        conn.setRequestProperty("User-Agent", "XinJiaoYuPlus");
                        int code = conn.getResponseCode();
                        if (code != 200) {
                            reply(id, errJson("HTTP " + code));
                            return;
                        }
                        InputStream in = conn.getInputStream();
                        ByteArrayOutputStream bos = new ByteArrayOutputStream();
                        byte[] buf = new byte[4096];
                        int n, total = 0;
                        while ((n = in.read(buf)) > 0) {
                            total += n;
                            if (total > 256 * 1024) break;
                            bos.write(buf, 0, n);
                        }
                        in.close();
                        JSONObject o = new JSONObject();
                        o.put("code", 200);
                        o.put("body", new String(bos.toByteArray(), "UTF-8"));
                        reply(id, o.toString());
                    } catch (Throwable e) {
                        reply(id, errJson("网络错误：" + e.getMessage()));
                    } finally {
                        if (conn != null) conn.disconnect();
                    }
                }
            });
        }

        @JavascriptInterface
        public void toast(final String msg) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    Toast.makeText(MainActivity.this, msg, Toast.LENGTH_SHORT).show();
                }
            });
        }

        /* ---------------- v1.3 新增 ---------------- */

        @JavascriptInterface
        public void notify(final int id, final String title, final String text) {
            if (!Notifier.hasPermission(MainActivity.this)) {
                reply(id, "{\"code\":403,\"msg\":\"系统通知权限未开启\"}");
                return;
            }
            Notifier.show(MainActivity.this, title, text);
            reply(id, "{\"code\":200}");
        }

        @JavascriptInterface
        public String notifyState() {
            boolean granted = Notifier.hasPermission(MainActivity.this);
            boolean enabled = getSharedPreferences(SP, MODE_PRIVATE).getBoolean("poll_enabled", false);
            return "{\"granted\":" + granted + ",\"enabled\":" + enabled + "}";
        }

        @JavascriptInterface
        public void setNotify(final int id, final boolean on) {
            final SharedPreferences sp = getSharedPreferences(SP, MODE_PRIVATE);
            if (!on) {
                sp.edit().putBoolean("poll_enabled", false).apply();
                PollScheduler.cancel(MainActivity.this);
                reply(id, "{\"code\":200}");
                return;
            }
            if (!Notifier.hasPermission(MainActivity.this)) {
                if (Build.VERSION.SDK_INT >= 33) {
                    runOnUiThread(new Runnable() {
                        @Override
                        public void run() {
                            try {
                                requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS}, 1001);
                            } catch (Throwable ignored) {
                            }
                        }
                    });
                    reply(id, "{\"code\":403,\"msg\":\"已弹出通知权限请求，允许后再点一次开关即可开启\"}");
                } else {
                    reply(id, "{\"code\":403,\"msg\":\"请在系统设置中允许「新教育++」发送通知\"}");
                }
                return;
            }
            Notifier.ensureChannel(MainActivity.this);
            sp.edit().putBoolean("poll_enabled", true).apply();
            PollScheduler.schedule(MainActivity.this, PollScheduler.INTERVAL_MS);
            // 开启后马上在后台安静地跑一次检查（同时把座位快照和小组件更新）
            new Thread(new Runnable() {
                @Override
                public void run() {
                    try {
                        PollReceiver.runCheck(MainActivity.this);
                    } catch (Throwable ignored) {
                    }
                }
            }).start();
            reply(id, "{\"code\":200}");
        }

        @JavascriptInterface
        public void setTheme(final boolean dark) {
            getSharedPreferences(SP, MODE_PRIVATE).edit().putBoolean("dark", dark).apply();
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    applySystemBars(dark);
                    if (webView != null) webView.setBackgroundColor(Color.parseColor(dark ? "#0F1220" : "#F3F4F9"));
                }
            });
        }

        @JavascriptInterface
        public void syncSeen(final String json) {
            if (json == null || json.isEmpty()) return;
            try {
                // 只接受合法 JSON，防止脏数据覆盖快照
                new JSONObject(json);
                getSharedPreferences(SP, MODE_PRIVATE).edit().putString("seen", json).apply();
            } catch (Throwable ignored) {
            }
        }

        @JavascriptInterface
        public void saveWidget(final String json) {
            if (json == null || json.isEmpty()) return;
            try {
                new JSONObject(json);
                getSharedPreferences(SP, MODE_PRIVATE).edit().putString("xjy_widget", json).apply();
                XjyWidget.updateAll(MainActivity.this);
            } catch (Throwable ignored) {
            }
        }

        @JavascriptInterface
        public void saveImage(final int id, final String dataUrl, final String name, final boolean share) {
            bg(new Runnable() {
                @Override
                public void run() {
                    reply(id, doSaveImage(dataUrl, name, share));
                }
            });
        }

        @JavascriptInterface
        public void shareText(final int id, final String text, final String title) {
            if (text == null) {
                reply(id, "{\"code\":-1,\"msg\":\"内容为空\"}");
                return;
            }
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        Intent it = new Intent(Intent.ACTION_SEND);
                        it.setType("text/plain");
                        it.putExtra(Intent.EXTRA_SUBJECT, title == null || title.isEmpty() ? "新教育++" : title);
                        it.putExtra(Intent.EXTRA_TEXT, text);
                        startActivity(Intent.createChooser(it, title == null || title.isEmpty() ? "分享" : title));
                        reply(id, "{\"code\":200,\"msg\":\"已打开分享\"}");
                    } catch (Throwable e) {
                        reply(id, "{\"code\":-1,\"msg\":\"无法打开分享\"}");
                    }
                }
            });
        }
    }

    /** 前后台切换通知网页：应用锁据此判断切后台多久后重新上锁 */
    private void evalJs(final String js) {
        if (webView == null) return;
        try {
            webView.post(new Runnable() {
                @Override
                public void run() {
                    try {
                        webView.evaluateJavascript(js, null);
                    } catch (Throwable ignored) {
                    }
                }
            });
        } catch (Throwable ignored) {
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        evalJs("window.__onAppPause && window.__onAppPause()");
    }

    @Override
    protected void onResume() {
        super.onResume();
        evalJs("window.__onAppResume && window.__onAppResume()");
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        handleBack();   // Android 12 及以下、以及未开启预测式返回的设备走这里
    }

    @Override
    protected void onDestroy() {
        try {
            if (backCallback != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback((OnBackInvokedCallback) backCallback);
                backCallback = null;
            }
        } catch (Throwable ignored) {
        }
        try {
            pool.shutdownNow();
            if (webView != null) {
                webView.removeJavascriptInterface("Xjy");
                webView.destroy();
            }
        } catch (Throwable ignored) {
        }
        super.onDestroy();
    }
}