package com.xinjiaoyu.plus;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;

/** 用 AlarmManager 安排后台轮询（约每 30 分钟一次，不精确但省电、无需额外权限）。 */
public class PollScheduler {

    public static final String ACTION_POLL = "com.xinjiaoyu.plus.action.POLL";
    public static final long INTERVAL_MS = 30L * 60L * 1000L;

    private static PendingIntent pi(Context ctx) {
        Intent it = new Intent(ctx, PollReceiver.class);
        it.setAction(ACTION_POLL);
        return PendingIntent.getBroadcast(ctx, 100, it, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    public static void schedule(Context ctx, long delayMs) {
        try {
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            long at = System.currentTimeMillis() + Math.max(5000L, delayMs);
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi(ctx));
        } catch (Throwable ignored) {
        }
    }

    public static void cancel(Context ctx) {
        try {
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            if (am != null) am.cancel(pi(ctx));
        } catch (Throwable ignored) {
        }
    }
}