package com.xinjiaoyu.plus;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

/** 开机 / 应用更新后，如果用户开过新成绩通知，就重新安排后台轮询。 */
public class BootReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        try {
            Context app = context.getApplicationContext();
            SharedPreferences sp = app.getSharedPreferences("xjy_plus_prefs", Context.MODE_PRIVATE);
            if (sp.getBoolean("poll_enabled", false) && sp.getString("token", null) != null) {
                PollScheduler.schedule(app, 60000L);
            }
        } catch (Throwable ignored) {
        }
    }
}