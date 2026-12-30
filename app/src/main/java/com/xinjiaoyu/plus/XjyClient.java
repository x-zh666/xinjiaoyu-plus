package com.xinjiaoyu.plus;

import android.content.Context;
import android.content.SharedPreferences;
import android.provider.Settings;
import android.util.Base64;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import javax.crypto.Cipher;
import javax.crypto.spec.SecretKeySpec;

/**
 * 新教育网页端接口客户端（纯标准库实现）。
 * 协议：AES-256-ECB 加密账号密码；safeCode + t + clientSession + "front" 做 md5 签名；
 * 登录后所有请求携带 Authorization: JBY <token> 与 accessToken 两个请求头。
 */
public class XjyClient {

    private static final String BASE = "https://www.xinjiaoyu.com";
    private static final String AES_KEY = "6f0c5ba452b24fa28989e9524d77407a";
    private static final String CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    private static final String SP = "xjy_plus_prefs";

    private final SharedPreferences sp;
    private final Context appCtx;
    private final String deviceKeySeed;

    private String clientSession;
    private String safeCode;
    private long safeCodeAt;
    private String token;
    private String accessToken;
    private long expireAt;
    private long reloginFailAt;
    /** 上次续期失败是不是因为网络（断网/超时），而不是账号密码被拒 */
    private boolean lastReloginWasNetwork;
    /** 上次尝试续期的时间，避免每个请求都去撞续期接口 */
    private long lastRenewTryAt;
    private JSONObject info;

    /** 安全码按 20 分钟刷新一次：App 长时间挂在后台后，内存里那一份可能已经失效 */
    private static final long SAFE_CODE_TTL = 20 * 60 * 1000L;
    /** 令牌提前 12 小时续期（走官方续期接口，不需要密码） */
    private static final long REFRESH_AHEAD = 12 * 3600 * 1000L;
    /** 两次续期尝试的最小间隔 */
    private static final long RENEW_INTERVAL = 10 * 60 * 1000L;
    /** 重新登录失败后的冷却时间 */
    private static final long RELOGIN_COOLDOWN = 30 * 1000L;
    /** 令牌默认有效期 30 天（服务端没给 tokenEffectDuration 时的兜底） */
    private static final long DEFAULT_TTL = 30L * 24 * 3600 * 1000L;
    /** 进程内共享一个客户端：后台轮询和前台页面用同一份会话，避免各自为政 */
    private static volatile XjyClient shared;

    public static class Resp {
        public int status;
        public String text;
    }

    public XjyClient(Context ctx) {
        appCtx = ctx.getApplicationContext();
        sp = ctx.getApplicationContext().getSharedPreferences(SP, Context.MODE_PRIVATE);
        String aid = "";
        try {
            aid = Settings.Secure.getString(ctx.getContentResolver(), Settings.Secure.ANDROID_ID);
        } catch (Throwable ignored) {
        }
        deviceKeySeed = "xjyplus::" + (aid == null ? "device" : aid);
        // 会话标识必须跟 token 一起持久化：服务端把 token 绑死在 clientSession 上，
        // 重启后换了新的 clientSession，请求会被直接判 416「请重新登录」
        clientSession = sp.getString("clientSession", null);
        if (clientSession == null || clientSession.isEmpty()) {
            clientSession = newSessionId();
            sp.edit().putString("clientSession", clientSession).apply();
        }
        token = sp.getString("token", null);
        accessToken = sp.getString("accessToken", null);
        expireAt = sp.getLong("expireAt", 0);
        String infoStr = sp.getString("info", null);
        if (infoStr != null) {
            try {
                info = new JSONObject(infoStr);
            } catch (JSONException ignored) {
            }
        }
    }

    /** 进程内唯一实例：MainActivity 与 PollReceiver 共用同一个会话，避免后台轮询自己换会话 */
    public static XjyClient get(Context ctx) {
        XjyClient c = shared;
        if (c == null) {
            synchronized (XjyClient.class) {
                c = shared;
                if (c == null) {
                    Context app = ctx.getApplicationContext();
                    c = new XjyClient(app == null ? ctx : app);
                    shared = c;
                }
            }
        }
        return c;
    }

    // ------------------------------------------------------------------ crypto

    public static String md5(String s) {
        try {
            MessageDigest md = MessageDigest.getInstance("MD5");
            byte[] d = md.digest(s.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte b : d) sb.append(String.format(Locale.US, "%02x", b));
            return sb.toString();
        } catch (Exception e) {
            return "";
        }
    }

    private static String aes(String mode, String data) throws Exception {
        SecretKeySpec key = new SecretKeySpec(AES_KEY.getBytes(StandardCharsets.UTF_8), "AES");
        Cipher c = Cipher.getInstance("AES/ECB/PKCS5Padding");
        if ("enc".equals(mode)) {
            c.init(Cipher.ENCRYPT_MODE, key);
            byte[] out = c.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return Base64.encodeToString(out, Base64.NO_WRAP);
        } else {
            c.init(Cipher.DECRYPT_MODE, key);
            byte[] out = c.doFinal(Base64.decode(data, Base64.DEFAULT));
            return new String(out, StandardCharsets.UTF_8);
        }
    }

    public static String aesEncrypt(String s) throws Exception {
        return aes("enc", s);
    }

    public static String aesDecrypt(String s) throws Exception {
        return aes("dec", s);
    }

    private String localEncrypt(String s) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] k = md.digest(deviceKeySeed.getBytes(StandardCharsets.UTF_8));
            SecretKeySpec key = new SecretKeySpec(k, "AES");
            Cipher c = Cipher.getInstance("AES/ECB/PKCS5Padding");
            c.init(Cipher.ENCRYPT_MODE, key);
            return Base64.encodeToString(c.doFinal(s.getBytes(StandardCharsets.UTF_8)), Base64.NO_WRAP);
        } catch (Exception e) {
            return "";
        }
    }

    private String localDecrypt(String s) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] k = md.digest(deviceKeySeed.getBytes(StandardCharsets.UTF_8));
            SecretKeySpec key = new SecretKeySpec(k, "AES");
            Cipher c = Cipher.getInstance("AES/ECB/PKCS5Padding");
            c.init(Cipher.DECRYPT_MODE, key);
            return new String(c.doFinal(Base64.decode(s, Base64.DEFAULT)), StandardCharsets.UTF_8);
        } catch (Exception e) {
            return null;
        }
    }

    private static String newSessionId() {
        StringBuilder sb = new StringBuilder().append(System.currentTimeMillis());
        for (int i = 0; i < 10; i++) {
            sb.append(CHARS.charAt((int) (Math.random() * CHARS.length())));
        }
        return sb.toString();
    }

    // ------------------------------------------------------------------ http

    public Resp http(String method, String path, Map<String, String> query, Map<String, String> headers, String body) throws IOException {
        StringBuilder url = new StringBuilder(BASE).append(path);
        if (query != null && !query.isEmpty()) {
            boolean first = true;
            for (Map.Entry<String, String> e : query.entrySet()) {
                if (e.getValue() == null) continue;
                url.append(first ? '?' : '&');
                first = false;
                url.append(URLEncoder.encode(e.getKey(), "UTF-8")).append('=').append(URLEncoder.encode(e.getValue(), "UTF-8"));
            }
        }
        HttpURLConnection c = (HttpURLConnection) new URL(url.toString()).openConnection();
        c.setRequestMethod(method);
        c.setConnectTimeout(15000);
        c.setReadTimeout(30000);
        c.setInstanceFollowRedirects(false);
        c.setUseCaches(false);
        if (headers != null) {
            for (Map.Entry<String, String> e : headers.entrySet()) {
                c.setRequestProperty(e.getKey(), e.getValue());
            }
        }
        if (body != null && !"GET".equalsIgnoreCase(method)) {
            c.setDoOutput(true);
            c.setRequestProperty("Content-Type", "application/json;charset=UTF-8");
            byte[] b = body.getBytes(StandardCharsets.UTF_8);
            c.setFixedLengthStreamingMode(b.length);
            OutputStream os = c.getOutputStream();
            os.write(b);
            os.close();
        }
        Resp r = new Resp();
        try {
            r.status = c.getResponseCode();
            InputStream is = r.status >= 400 ? c.getErrorStream() : c.getInputStream();
            r.text = readAll(is);
        } catch (IOException e) {
            r.status = -1;
            r.text = "{\"code\":-1,\"msg\":\"" + esc("网络异常：" + e.getMessage()) + "\"}";
        } finally {
            c.disconnect();
        }
        return r;
    }

    private static String readAll(InputStream is) throws IOException {
        if (is == null) return "";
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n;
        while ((n = is.read(buf)) > 0) bos.write(buf, 0, n);
        is.close();
        return new String(bos.toByteArray(), StandardCharsets.UTF_8);
    }

    private static String esc(String s) {
        if (s == null) return "";
        return s.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", " ").replace("\r", " ");
    }

    // ------------------------------------------------------------------ protocol

    private static Map<String, String> baseHeaders() {
        Map<String, String> h = new HashMap<>();
        h.put("platformType", "1");
        h.put("deviceType", "web");
        h.put("device", "web");
        h.put("client", "front");
        h.put("Accept", "application/json, text/plain, */*");
        return h;
    }

    /** 换一套新的会话标识并落盘（只在真正重新登录 / 登出时调用：服务端把 token 绑死在 clientSession 上） */
    private synchronized void rotateSession() {
        safeCode = null;
        safeCodeAt = 0;
        clientSession = newSessionId();
        sp.edit().putString("clientSession", clientSession).apply();
    }

    private synchronized void ensureSafeCode() throws Exception {
        if (safeCode != null && System.currentTimeMillis() - safeCodeAt < SAFE_CODE_TTL) return;
        Resp r = fetchSafeCode();
        JSONObject o = parse(r.text);
        if (o == null || o.optInt("code") != 200) {
            // 还没登录时可以换一套会话标识再握手一次；已登录时绝不能换，否则 token 和会话就对不上了
            if (token == null) {
                rotateSession();
                r = fetchSafeCode();
                o = parse(r.text);
            }
            if (o == null || o.optInt("code") != 200) {
                throw new IOException("获取安全码失败：" + (o == null ? ("HTTP " + r.status) : o.optString("msg")));
            }
        }
        safeCode = aesDecrypt(o.getString("data"));
        safeCodeAt = System.currentTimeMillis();
    }

    private Resp fetchSafeCode() throws IOException {
        String t = String.valueOf(System.currentTimeMillis());
        Map<String, String> h = baseHeaders();
        h.put("clientSession", clientSession);
        h.put("t", t);
        h.put("encrypt", md5("front" + clientSession + t));
        return http("GET", "/api/v3/server_system/system/code", null, h, null);
    }

    private Map<String, String> signedHeaders(long t) {
        return signedHeaders(t, true);
    }

    /** withAuth=false 用于登录请求：绝不能带旧令牌，否则服务端按“令牌与当前会话不匹配”回 416 */
    private Map<String, String> signedHeaders(long t, boolean withAuth) {
        Map<String, String> h = baseHeaders();
        h.put("clientSession", clientSession);
        h.put("t", String.valueOf(t));
        h.put("encrypt", md5(safeCode + t + clientSession + "front"));
        if (withAuth && token != null) {
            h.put("Authorization", "JBY " + token);
            h.put("accessToken", accessToken == null ? "" : accessToken);
        }
        return h;
    }

    public synchronized String login(String username, String password) {
        try {
            ensureSafeCode();
            long t = System.currentTimeMillis();
            JSONObject body = new JSONObject();
            body.put("username", aesEncrypt(username));
            body.put("password", aesEncrypt(password));
            body.put("t", t);
            // 登录请求不能带旧的 Authorization / accessToken：带着旧令牌 + 新会话去登录，服务端会回 416
            Resp r = http("POST", "/api/v3/server_system/auth/login", null, signedHeaders(t, false), body.toString());
            JSONObject o = parse(r.text);
            if (o == null) {
                JSONObject err = new JSONObject();
                err.put("code", -1);
                err.put("msg", "服务器返回异常（HTTP " + r.status + "）");
                return err.toString();
            }
            if (o.optInt("code") == 200) {
                JSONObject data = o.optJSONObject("data");
                if (data == null) throw new IOException("登录返回数据为空");
                applyLoginData(data, username, password);
                // 只回传精简后的数据，避免 token 暴露给前端缓存
                JSONObject slim = new JSONObject();
                slim.put("code", 200);
                JSONObject d = new JSONObject();
                d.put("info", info == null ? new JSONObject() : info);
                d.put("expireAt", expireAt);
                slim.put("data", d);
                return slim.toString();
            }
            return o.toString();
        } catch (Exception e) {
            try {
                JSONObject err = new JSONObject();
                err.put("code", -1);
                err.put("msg", "登录失败：" + e.getMessage());
                return err.toString();
            } catch (JSONException ignored) {
                return "{\"code\":-1,\"msg\":\"登录失败\"}";
            }
        }
    }

    /** 登录 / 续期成功后统一落库；username、password 传 null 表示保持原值 */
    private void applyLoginData(JSONObject data, String username, String password) throws Exception {
        token = data.optString("token");
        accessToken = data.optString("accessToken");
        long dur = data.optLong("tokenEffectDuration", 0);
        if (dur > 0 && dur < 100000000L) dur *= 1000L; // 秒 → 毫秒 兜底
        expireAt = System.currentTimeMillis() + (dur > 0 ? dur : DEFAULT_TTL);
        JSONObject inf = data.optJSONObject("info");
        if (inf != null && inf.length() > 0) info = inf;
        reloginFailAt = 0;
        lastReloginWasNetwork = false;
        SharedPreferences.Editor ed = sp.edit();
        if (username != null) ed.putString("username", username);
        if (password != null) ed.putString("pwd", localEncrypt(password));
        ed.putString("token", token);
        ed.putString("accessToken", accessToken);
        ed.putLong("expireAt", expireAt);
        ed.putString("clientSession", clientSession);
        if (info != null) ed.putString("info", info.toString());
        ed.apply();
    }

    private boolean hasCreds() {
        return sp.getString("username", null) != null && sp.getString("pwd", null) != null;
    }

    /**
     * 官方续期接口：只要当前会话的三件套有效，传加密后的用户名就能换一对新的 token / accessToken，
     * 不需要密码。会话被服务端清掉（416）时续不了，只能回退到密码重新登录。
     */
    public synchronized boolean refresh() {
        if (token == null || accessToken == null) return false;
        String u = sp.getString("username", null);
        if (u == null || u.isEmpty()) return false;
        try {
            ensureSafeCode();
            long t = System.currentTimeMillis();
            JSONObject body = new JSONObject();
            body.put("username", aesEncrypt(u));
            Resp r = http("POST", "/api/v3/server_system/auth/refresh/login", null, signedHeaders(t, true), body.toString());
            JSONObject o = parse(r.text);
            if (o == null || o.optInt("code") != 200) return false;
            JSONObject data = o.optJSONObject("data");
            if (data == null || data.optString("token", "").isEmpty()) return false;
            applyLoginData(data, null, null);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    /** 续期优先走 refresh，不行再用保存的账号密码重新登录（会换一套新会话） */
    private synchronized boolean renew() {
        if (refresh()) return true;
        return relogin();
    }

    public synchronized boolean relogin() {
        if (!hasCreds()) return false;
        long now = System.currentTimeMillis();
        // 刚刚才失败过就别连环重试（免得每个请求都去打两次登录接口）
        if (reloginFailAt > 0 && now - reloginFailAt < RELOGIN_COOLDOWN) return false;
        String u = sp.getString("username", null);
        String p = localDecrypt(sp.getString("pwd", ""));
        if (p == null) {
            reloginFailAt = now;
            lastReloginWasNetwork = false;
            return false;
        }
        boolean netErr = false;
        // 重新登录必须换一套新的会话标识（旧会话可能已被服务端清掉）；网络异常时再试一次
        for (int attempt = 0; attempt < 2; attempt++) {
            rotateSession();
            try {
                JSONObject o = new JSONObject(login(u, p));
                int code = o.optInt("code");
                if (code == 200) {
                    reloginFailAt = 0;
                    lastReloginWasNetwork = false;
                    return true;
                }
                netErr = code == -1;
            } catch (Exception e) {
                netErr = true;
            }
            if (!netErr) break; // 服务端明确拒绝（密码错 / 账号异常），重试没意义
        }
        reloginFailAt = System.currentTimeMillis();
        lastReloginWasNetwork = netErr;
        return false;
    }

    /** 刚刚重登失败是不是因为网络（是的话给可重试提示，别把用户踢回登录页） */
    private boolean reloginCoolingDownByNetwork() {
        return reloginFailAt > 0 && lastReloginWasNetwork
                && System.currentTimeMillis() - reloginFailAt < RELOGIN_COOLDOWN;
    }

    /** 判断响应是不是“登录/鉴权出了问题”。strict=true 时只认明确的登录失效，用来决定是否放弃并让用户重新登录 */
    private static boolean authLike(String msg, boolean strict) {
        if (msg == null) return false;
        String m = msg.toLowerCase(Locale.US);
        if (m.contains("token") || m.contains("登录") || m.contains("未登录") || m.contains("失效") || m.contains("过期")
                || m.contains("签名") || m.contains("安全码")) return true;
        return !strict && (m.contains("鉴权") || m.contains("授权"));
    }

    private boolean maybeExpired(JSONObject o) {
        if (o == null) return false;
        int code = o.optInt("code", 0);
        int st = o.optInt("status", 0);
        // 410 请先登录 / 416 请重新登录：实测都是服务端判定会话失效时的返回码
        if (code == 401 || code == 403 || code == 410 || code == 416) return true;
        if (st == 401 || st == 403) return true;
        return authLike(o.optString("msg", ""), false);
    }

    private boolean hardExpired(JSONObject o) {
        if (o == null) return false;
        int code = o.optInt("code", 0);
        int st = o.optInt("status", 0);
        if (code == 401 || code == 403 || code == 410 || code == 416) return true;
        if (st == 401 || st == 403) return true;
        return authLike(o.optString("msg", ""), true);
    }

    public synchronized String call(String method, String path, String queryJson, String bodyJson) {
        try {
            if (token == null || accessToken == null) {
                JSONObject o = new JSONObject();
                o.put("code", 401);
                o.put("msg", "未登录");
                return o.toString();
            }
            JSONObject query = queryJson == null || queryJson.isEmpty() ? null : new JSONObject(queryJson);
            String body = bodyJson == null || bodyJson.isEmpty() ? null : bodyJson;
            long now = System.currentTimeMillis();
            // 令牌快过期就提前续期，别等第一枪请求失败
            if (expireAt > 0 && now > expireAt - REFRESH_AHEAD && hasCreds()
                    && now - lastRenewTryAt > RENEW_INTERVAL) {
                lastRenewTryAt = now;
                renew();
            }
            ensureSafeCode();
            String res = doCall(method, path, query, body);
            JSONObject o = parse(res);
            if (maybeExpired(o)) {
                // 令牌过期 / 会话失效（410 请先登录、416 请重新登录、空响应体）：
                // 先走官方续期接口（保留当前会话），不行再用保存的账号密码重新登录，然后重试一次
                lastRenewTryAt = System.currentTimeMillis();
                if (renew()) {
                    res = doCall(method, path, query, body);
                    o = parse(res);
                }
                if (maybeExpired(o)) {
                    if (reloginCoolingDownByNetwork()) {
                        // 刚才重登失败是断网 / 超时，不是账号问题：给可重试提示，别直接踢回登录页。
                        // 注意提示文案不能出现“登录 / token / 失效”等字眼，否则前端会当成登录失效强制登出。
                        return "{\"code\":-1,\"msg\":\"会话恢复中，请稍后重试\"}";
                    }
                    // 续期后仍然被拒：明确告诉前端是登录问题，让它回登录页，而不是卡在“加载失败”
                    return "{\"code\":401,\"msg\":\"登录已过期，请重新登录\"}";
                }
            }
            return res;
        } catch (Exception e) {
            try {
                JSONObject err = new JSONObject();
                err.put("code", -1);
                err.put("msg", "请求失败：" + e.getMessage());
                return err.toString();
            } catch (JSONException ignored) {
                return "{\"code\":-1,\"msg\":\"请求失败\"}";
            }
        }
    }

    private String doCall(String method, String path, JSONObject query, String body) throws Exception {
        if (path == null || !path.startsWith("/api/")) {
            return "{\"code\":-1,\"msg\":\"非法路径\"}";
        }
        Map<String, String> q = null;
        if (query != null) {
            q = new HashMap<>();
            Iterator<String> it = query.keys();
            while (it.hasNext()) {
                String k = it.next();
                Object v = query.opt(k);
                if (v == null || v == JSONObject.NULL) continue;
                q.put(k, String.valueOf(v));
            }
        }
        long t = System.currentTimeMillis();
        Resp r = http(method, path, q, signedHeaders(t), body);
        if (r.status == 401 || r.status == 403) {
            return "{\"code\":" + r.status + ",\"msg\":\"登录已过期，请重新登录\"}";
        }
        if (r.text == null || r.text.trim().isEmpty()) {
            // 实测：token 与 accessToken 不配对（或会话已被换掉）时，服务端回 200 + 空响应体，
            // 这里按“会话失效”返回，交给 call() 去续期 / 重新登录，而不是直接报加载失败
            if (r.status == 200) return "{\"code\":416,\"msg\":\"会话已失效\"}";
            return "{\"code\":-1,\"msg\":\"空响应（HTTP " + r.status + "）\"}";
        }
        char first = r.text.trim().charAt(0);
        if (first != '{' && first != '[') {
            return "{\"code\":-1,\"msg\":\"非JSON响应（HTTP " + r.status + "）\"}";
        }
        return r.text;
    }

    private static JSONObject parse(String s) {
        if (s == null) return null;
        try {
            return new JSONObject(s.trim());
        } catch (JSONException e) {
            return null;
        }
    }

    // ------------------------------------------------------------------ session

    public synchronized String session() {
        try {
            JSONObject o = new JSONObject();
            boolean logged = token != null && accessToken != null && info != null;
            if (logged && expireAt > 0 && System.currentTimeMillis() > expireAt - 60000 && hasCreds()) {
                logged = renew();
            }
            o.put("loggedIn", logged && token != null && info != null);
            o.put("info", logged && info != null ? info : JSONObject.NULL);
            o.put("expireAt", expireAt);
            o.put("username", sp.getString("username", ""));
            return o.toString();
        } catch (Exception e) {
            return "{\"loggedIn\":false}";
        }
    }

    public synchronized String currentInfo() {
        return info == null ? "null" : info.toString();
    }

    public synchronized void logout() {
        token = null;
        accessToken = null;
        info = null;
        expireAt = 0;
        reloginFailAt = 0;
        lastReloginWasNetwork = false;
        lastRenewTryAt = 0;
        rotateSession();
        SharedPreferences.Editor ed = sp.edit();
        ed.remove("token");
        ed.remove("accessToken");
        ed.remove("expireAt");
        ed.remove("info");
        ed.remove("pwd");
        ed.putBoolean("poll_enabled", false);
        ed.apply();
        try {
            PollScheduler.cancel(appCtx);
        } catch (Throwable ignored) {
        }
    }

    // ------------------------------------------------------------------ image proxy

    public synchronized String fetchImage(String url) {
        try {
            if (url == null || !(url.startsWith("https://exam.xinjiaoyu.com/") || url.startsWith("https://homework.xinjiaoyu.com/") || url.startsWith("https://file.xinjiaoyu.com/"))) {
                return "{\"code\":-1,\"msg\":\"图片域名不受信任\"}";
            }
            HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
            c.setConnectTimeout(15000);
            c.setReadTimeout(30000);
            c.setRequestProperty("Referer", "https://www.xinjiaoyu.com/");
            int st = c.getResponseCode();
            if (st != 200) {
                c.disconnect();
                return "{\"code\":" + st + ",\"msg\":\"图片加载失败\"}";
            }
            InputStream is = c.getInputStream();
            String ct = c.getContentType();
            ByteArrayOutputStream bos = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int n;
            while ((n = is.read(buf)) > 0) bos.write(buf, 0, n);
            is.close();
            c.disconnect();
            String mime = ct != null && ct.startsWith("image/") ? ct : "image/jpeg";
            String b64 = Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP);
            JSONObject o = new JSONObject();
            o.put("code", 200);
            o.put("data", "data:" + mime + ";base64," + b64);
            return o.toString();
        } catch (Exception e) {
            try {
                JSONObject err = new JSONObject();
                err.put("code", -1);
                err.put("msg", "图片加载失败：" + e.getMessage());
                return err.toString();
            } catch (JSONException ignored) {
                return "{\"code\":-1,\"msg\":\"图片加载失败\"}";
            }
        }
    }

    // ------------------------------------------------------------------ image cache

    private File imgDir() {
        File d = new File(appCtx.getCacheDir(), "xjy-img");
        if (!d.exists()) d.mkdirs();
        return d;
    }

    /** 图片缓存：下载到本地缓存目录，返回 content:// 地址；命中缓存时直接返回，不再走网络。 */
    public synchronized String fetchImageCached(String url) {
        try {
            if (url == null || !(url.startsWith("https://exam.xinjiaoyu.com/") || url.startsWith("https://homework.xinjiaoyu.com/") || url.startsWith("https://file.xinjiaoyu.com/"))) {
                return "{\"code\":-1,\"msg\":\"图片域名不受信任\"}";
            }
            File dir = imgDir();
            String ext = ".jpg";
            int q = url.indexOf('?');
            String path = q > 0 ? url.substring(0, q) : url;
            int dot = path.lastIndexOf('.');
            if (dot > 0 && dot > path.lastIndexOf('/')) {
                String e = path.substring(dot).toLowerCase(Locale.US);
                if (e.equals(".jpg") || e.equals(".jpeg") || e.equals(".png") || e.equals(".webp")) ext = e;
            }
            File f = new File(dir, md5(url) + ext);
            if (!f.exists() || f.length() < 512) {
                HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                c.setConnectTimeout(15000);
                c.setReadTimeout(30000);
                c.setRequestProperty("Referer", "https://www.xinjiaoyu.com/");
                int st = c.getResponseCode();
                if (st != 200) {
                    c.disconnect();
                    return "{\"code\":" + st + ",\"msg\":\"图片加载失败\"}";
                }
                InputStream is = c.getInputStream();
                File tmp = new File(dir, f.getName() + ".part");
                OutputStream os = new FileOutputStream(tmp);
                byte[] buf = new byte[16384];
                int n;
                while ((n = is.read(buf)) > 0) os.write(buf, 0, n);
                os.close();
                is.close();
                c.disconnect();
                if (tmp.length() < 512) {
                    tmp.delete();
                    return "{\"code\":-1,\"msg\":\"图片加载失败\"}";
                }
                if (f.exists() && !f.delete()) {
                    tmp.delete();
                    return "{\"code\":-1,\"msg\":\"图片写入失败\"}";
                }
                if (!tmp.renameTo(f)) {
                    tmp.delete();
                    return "{\"code\":-1,\"msg\":\"图片写入失败\"}";
                }
                f.setLastModified(System.currentTimeMillis());
            }
            JSONObject o = new JSONObject();
            o.put("code", 200);
            o.put("data", XjyFileProvider.uriFor(appCtx, f).toString());
            return o.toString();
        } catch (Exception e) {
            try {
                JSONObject err = new JSONObject();
                err.put("code", -1);
                err.put("msg", "图片加载失败：" + e.getMessage());
                return err.toString();
            } catch (JSONException ignored) {
                return "{\"code\":-1,\"msg\":\"图片加载失败\"}";
            }
        }
    }

    /** 清理图片缓存：超过 14 天的直接删；总量超过 120MB 时从最旧的开始删到 80MB 以内。 */
    public void trimImageCache() {
        try {
            File dir = imgDir();
            File[] fs = dir.listFiles();
            if (fs == null || fs.length == 0) return;
            long now = System.currentTimeMillis();
            long total = 0;
            List<File> keep = new ArrayList<>();
            for (File f : fs) {
                if (f.getName().endsWith(".part")) {
                    f.delete();
                    continue;
                }
                if (now - f.lastModified() > 14L * 24 * 3600 * 1000) {
                    f.delete();
                    continue;
                }
                total += f.length();
                keep.add(f);
            }
            if (total > 120L * 1024 * 1024) {
                Collections.sort(keep, new Comparator<File>() {
                    @Override
                    public int compare(File a, File b) {
                        return Long.compare(a.lastModified(), b.lastModified());
                    }
                });
                for (File f : keep) {
                    if (total <= 80L * 1024 * 1024) break;
                    long len = f.length();
                    if (f.delete()) total -= len;
                }
            }
        } catch (Throwable ignored) {
        }
    }
}