package com.xinjiaoyu.plus;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;

/** 系统通知：渠道创建、权限判断、发送新成绩/新作业提醒。 */
public class Notifier {

    public static final String CHANNEL_ID = "xjy_new_score";
    public static final int NOTIFY_ID = 1001;

    public static void ensureChannel(Context ctx) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null || nm.getNotificationChannel(CHANNEL_ID) != null) return;
        NotificationChannel ch = new NotificationChannel(CHANNEL_ID, "新成绩与新作业", NotificationManager.IMPORTANCE_DEFAULT);
        ch.setDescription("有新考试成绩公布或有新作业时提醒");
        ch.enableVibration(true);
        nm.createNotificationChannel(ch);
    }

    public static boolean hasPermission(Context ctx) {
        if (Build.VERSION.SDK_INT >= 33) {
            if (ctx.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return false;
        }
        try {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            return nm == null || nm.areNotificationsEnabled();
        } catch (Throwable e) {
            return true;
        }
    }

    public static void show(Context ctx, String title, String text) {
        try {
            if (!hasPermission(ctx)) return;
            ensureChannel(ctx);
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            Intent it = new Intent(ctx, MainActivity.class);
            it.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent pi = PendingIntent.getActivity(ctx, 0, it, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                    ? new Notification.Builder(ctx, CHANNEL_ID) : new Notification.Builder(ctx);
            String t = title == null || title.isEmpty() ? "新教育++" : title;
            String m = text == null ? "" : text;
            b.setSmallIcon(R.drawable.ic_stat_xjy)
                    .setContentTitle(t)
                    .setContentText(m)
                    .setStyle(new Notification.BigTextStyle().bigText(m))
                    .setAutoCancel(true)
                    .setContentIntent(pi)
                    .setShowWhen(true);
            nm.notify(NOTIFY_ID, b.build());
        } catch (Throwable ignored) {
        }
    }
}