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
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends Activity {

    private static final String SP = "xjy_plus_prefs";
    private WebView webView;
    private XjyClient client;
    private final ExecutorService pool = Executors.newFixedThreadPool(4);

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        boolean darkBoot = getSharedPreferences(SP, MODE_PRIVATE).getBoolean("dark", false);
        applySystemBars(darkBoot);

        client = new XjyClient(this);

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
        s.setTextZoom(100);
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
                if ("file".equals(scheme) || "about".equals(scheme) || "data".equals(scheme)) return false;
                if ("http".equals(scheme) || "https".equals(scheme)) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, u));
                    } catch (Exception ignored) {
                    }
                    return true;
                }
                return true;
            }
        });

        webView.addJavascriptInterface(new Bridge(), "Xjy");
        webView.loadUrl("file:///android_asset/www/index.html");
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
        final String js = "window.__bridge && window.__bridge(" + id + "," + JSONObject.quote(json) + ")";
        webView.post(new Runnable() {
            @Override
            public void run() {
                try {
                    webView.evaluateJavascript(js, null);
                } catch (Throwable ignored) {
                }
            }
        });
    }

    private void bg(final Runnable r) {
        pool.execute(r);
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
                    reply(id, client.fetchImage(url));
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

    @Override
    public void onBackPressed() {
        if (webView == null) {
            super.onBackPressed();
            return;
        }
        webView.evaluateJavascript("(window.__handleBack && window.__handleBack()) ? 'true' : 'false'", value -> {
            if (!"true".equals(value)) {
                moveTaskToBack(true);
            }
        });
    }

    @Override
    protected void onDestroy() {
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