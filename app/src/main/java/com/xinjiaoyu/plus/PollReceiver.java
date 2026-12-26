package com.xinjiaoyu.plus;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Date;
import java.util.Iterator;
import java.util.Locale;

/**
 * 后台轮询：App 不在前台时，定时检查考试列表与作业列表，
 * 对比上次快照；有新成绩或新作业就发系统通知，并顺便刷新桌面小组件。
 */
public class PollReceiver extends BroadcastReceiver {

    public static final String SP = "xjy_plus_prefs";

    @Override
    public void onReceive(Context context, Intent intent) {
        final Context app = context.getApplicationContext();
        final PendingResult pr = goAsync();
        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    runCheck(app);
                } catch (Throwable ignored) {
                } finally {
                    try {
                        pr.finish();
                    } catch (Throwable ignored2) {
                    }
                }
            }
        }).start();
    }

    public static void runCheck(Context ctx) {
        SharedPreferences sp = ctx.getSharedPreferences(SP, Context.MODE_PRIVATE);
        boolean enabled = sp.getBoolean("poll_enabled", false);
        if (!enabled || sp.getString("token", null) == null) {
            PollScheduler.cancel(ctx);
            return;
        }
        String infoStr = sp.getString("info", null);
        if (infoStr == null) return;

        String studentId = "", schoolId = "", yearName = "";
        try {
            JSONObject info = new JSONObject(infoStr);
            JSONObject school = info.optJSONObject("school");
            if (school != null) {
                studentId = school.optString("studentId", "");
                schoolId = school.optString("schoolId", "");
                yearName = school.optString("schoolYearName", "");
            }
        } catch (Throwable ignored) {
        }
        if (studentId.isEmpty()) return;

        XjyClient client = new XjyClient(ctx);

        // 1) 考试列表（最近 10 条）
        JSONArray records = null;
        try {
            JSONObject body = new JSONObject();
            body.put("pageNum", 1);
            body.put("pageSize", 10);
            if (!yearName.isEmpty()) body.put("schoolYearName", yearName);
            JSONObject r = new JSONObject(client.call("POST", "/api/v3/server_exam_new/exam/situation/student/page", null, body.toString()));
            if (r.optInt("code") == 200 && r.optJSONObject("data") != null) records = r.optJSONObject("data").optJSONArray("records");
        } catch (Throwable ignored) {
        }

        // 2) 作业列表（最近 5 条）
        JSONArray hwRecs = null;
        try {
            JSONObject q = new JSONObject();
            q.put("studentId", studentId);
            q.put("current", 1);
            q.put("size", 5);
            q.put("schoolYearName", yearName);
            q.put("isOnlineHomework", false);
            q.put("homeworkParamType", "");
            q.put("homeworkTypes", "0,1,2");
            q.put("schoolId", schoolId);
            q.put("startDate", schoolYearStart());
            q.put("endDate", today());
            JSONObject r = new JSONObject(client.call("GET", "/api/v3/server_homework/student/homework/list", q.toString(), null));
            if (r.optInt("code") == 200 && r.optJSONObject("data") != null) hwRecs = r.optJSONObject("data").optJSONArray("records");
        } catch (Throwable ignored) {
        }

        // 两个都失败：可能没网，等下次
        if (records == null && hwRecs == null) return;

        // 读取 JS 同步来的快照（与页面端同一份数据）
        JSONObject seen;
        try {
            seen = new JSONObject(sp.getString("seen", "{}"));
        } catch (Throwable e) {
            seen = new JSONObject();
        }
        JSONObject prevEx = seen.optJSONObject("exams");
        if (prevEx == null) prevEx = new JSONObject();
        JSONObject prevHw = seen.optJSONObject("hw");
        if (prevHw == null) prevHw = new JSONObject();
        boolean hasPrev = prevEx.length() > 0 || prevHw.length() > 0;

        ArrayList<String> exMsgs = new ArrayList<>();
        ArrayList<String> hwMsgs = new ArrayList<>();
        JSONObject curEx = new JSONObject();
        JSONObject curHw = new JSONObject();

        if (records != null) {
            for (int i = 0; i < records.length(); i++) {
                JSONObject e = records.optJSONObject(i);
                if (e == null) continue;
                String id = e.optString("examId", "");
                if (id.isEmpty()) continue;
                boolean hasScore = !e.isNull("score");
                String sc = hasScore ? numStr(e.opt("score")) : "";
                try {
                    curEx.put(id, sc);
                } catch (Throwable ignored) {
                }
                if (hasPrev && hasScore) {
                    String name = e.optString("examName", "考试") + " " + sc + "/" + numStr(e.opt("totalScore"));
                    if (!prevEx.has(id)) exMsgs.add(name);
                    else if (prevEx.optString(id, "").isEmpty()) exMsgs.add(name);
                }
            }
        }
        if (hwRecs != null) {
            for (int i = 0; i < hwRecs.length(); i++) {
                JSONObject h = hwRecs.optJSONObject(i);
                if (h == null) continue;
                String id = h.optString("homeworkId", "");
                if (id.isEmpty()) continue;
                try {
                    curHw.put(id, 1);
                } catch (Throwable ignored) {
                }
                if (hasPrev && !prevHw.has(id)) hwMsgs.add(h.optString("courseName", "") + " · " + h.optString("homeworkName", "作业"));
            }
        }

        // 合并快照（保留之前的旧条目，避免把页面已见过的东西当成新的）
        try {
            JSONObject mergedEx = new JSONObject();
            Iterator<String> it1 = prevEx.keys();
            while (it1.hasNext()) {
                String k = it1.next();
                mergedEx.put(k, prevEx.opt(k));
            }
            if (records != null) {
                Iterator<String> it2 = curEx.keys();
                while (it2.hasNext()) {
                    String k = it2.next();
                    mergedEx.put(k, curEx.opt(k));
                }
            }
            JSONObject mergedHw = new JSONObject();
            Iterator<String> it3 = prevHw.keys();
            while (it3.hasNext()) {
                String k = it3.next();
                mergedHw.put(k, prevHw.opt(k));
            }
            if (hwRecs != null) {
                Iterator<String> it4 = curHw.keys();
                while (it4.hasNext()) {
                    String k = it4.next();
                    mergedHw.put(k, curHw.opt(k));
                }
            }
            JSONObject snap = new JSONObject();
            snap.put("exams", mergedEx);
            snap.put("hw", mergedHw);
            sp.edit().putString("seen", snap.toString()).apply();
        } catch (Throwable ignored) {
        }

        // 通知
        if (hasPrev && !exMsgs.isEmpty()) {
            String text = exMsgs.size() == 1 ? exMsgs.get(0) : (exMsgs.size() + " 条新成绩：" + exMsgs.get(0) + (exMsgs.size() > 1 ? " 等" : ""));
            Notifier.show(ctx, "新成绩", text);
        } else if (hasPrev && exMsgs.isEmpty() && !hwMsgs.isEmpty()) {
            String text = hwMsgs.size() == 1 ? hwMsgs.get(0) : ("新增 " + hwMsgs.size() + " 条作业：" + hwMsgs.get(0) + (hwMsgs.size() > 1 ? " 等" : ""));
            Notifier.show(ctx, "新作业", text);
        }

        // 刷新桌面小组件（取最近一次考试）
        if (records != null && records.length() > 0) {
            JSONObject e = records.optJSONObject(0);
            if (e != null) {
                try {
                    JSONObject w = new JSONObject();
                    double s = e.optDouble("score", Double.NaN);
                    double t = e.optDouble("totalScore", Double.NaN);
                    w.put("name", e.optString("examName", ""));
                    w.put("score", e.isNull("score") ? "--" : trimNum(s));
                    w.put("total", e.isNull("totalScore") ? "--" : trimNum(t));
                    w.put("rate", (!e.isNull("score") && !e.isNull("totalScore") && t > 0 && !Double.isNaN(s)) ? trimNum(Math.round(s / t * 1000) / 10.0) + "%" : "");
                    w.put("clsRank", e.isNull("classRank") ? "" : String.valueOf(e.optInt("classRank")));
                    w.put("gradeRank", e.isNull("gradeRank") ? "" : String.valueOf(e.optInt("gradeRank")));
                    String d = e.optString("examStartTime", "");
                    if (d.length() > 10) d = d.substring(0, 10);
                    w.put("date", d);
                    sp.edit().putString("xjy_widget", w.toString()).apply();
                    XjyWidget.updateAll(ctx);
                } catch (Throwable ignored) {
                }
            }
        }

        // 安排下一次
        PollScheduler.schedule(ctx, PollScheduler.INTERVAL_MS);
    }

    static String numStr(Object o) {
        if (o == null || o == JSONObject.NULL) return "";
        if (o instanceof Number) return trimNum(((Number) o).doubleValue());
        String s = String.valueOf(o).trim();
        if (s.equals("null")) return "";
        return s.replaceAll("\\.0+$", "");
    }

    static String trimNum(double d) {
        if (Double.isNaN(d) || Double.isInfinite(d)) return "";
        if (d == Math.floor(d)) return String.valueOf((long) d);
        String s = String.format(Locale.US, "%.1f", d);
        return s.endsWith(".0") ? s.substring(0, s.length() - 2) : s;
    }

    static String today() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    static String schoolYearStart() {
        Calendar c = Calendar.getInstance();
        int y = c.get(Calendar.YEAR);
        int m = c.get(Calendar.MONTH) + 1;
        if (m < 8) y -= 1;
        return y + "-08-01";
    }
}