package com.xinjiaoyu.plus;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

import org.json.JSONObject;

/** 桌面小组件：显示最近一次考试成绩，点一下打开 App。 */
public class XjyWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        updateAll(context);
    }

    public static void updateAll(Context ctx) {
        try {
            AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
            ComponentName cn = new ComponentName(ctx, XjyWidget.class);
            int[] ids = mgr.getAppWidgetIds(cn);
            if (ids == null || ids.length == 0) return;
            SharedPreferences sp = ctx.getSharedPreferences("xjy_plus_prefs", Context.MODE_PRIVATE);
            String js = sp.getString("xjy_widget", null);
            for (int id : ids) mgr.updateAppWidget(id, build(ctx, js));
        } catch (Throwable ignored) {
        }
    }

    private static RemoteViews build(Context ctx, String js) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_xjy);
        String name = "新教育++", score = "--", total = "", rate = "", rank = "", date = "";
        try {
            if (js != null) {
                JSONObject o = new JSONObject(js);
                name = o.optString("name", name);
                score = o.optString("score", score);
                total = o.optString("total", "");
                rate = o.optString("rate", "");
                String c = o.optString("clsRank", "");
                String g = o.optString("gradeRank", "");
                if (!c.isEmpty() || !g.isEmpty()) rank = "班排 #" + (c.isEmpty() ? "--" : c) + "  ·  年排 #" + (g.isEmpty() ? "--" : g);
                date = o.optString("date", "");
            }
        } catch (Throwable ignored) {
        }
        v.setTextViewText(R.id.w_name, name);
        v.setTextViewText(R.id.w_score, score);
        v.setTextViewText(R.id.w_total, total.isEmpty() ? "" : ("/ " + total));
        v.setTextViewText(R.id.w_rate, rate.isEmpty() ? "" : ("得分率 " + rate));
        v.setTextViewText(R.id.w_rank, rank);
        v.setTextViewText(R.id.w_date, date.isEmpty() ? "打开 App 查看最新成绩" : date);

        Intent it = new Intent(ctx, MainActivity.class);
        it.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(ctx, 1, it, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        v.setOnClickPendingIntent(R.id.w_root, pi);
        return v;
    }
}