// Copyright (C) 2024-2026 Justin Marty (RLT-Newside). Licensed under GPL-3.0.
package com.rltnewside.jgym;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/**
 * Ongoing notification for the running workout: the next set, its weight from last time
 * and the PR, readable on the lock screen. It asks to be promoted to an Android 16 Live
 * Update, which is what Samsung's Now Bar and the status bar chip show; where that is not
 * available it stays a regular ongoing notification.
 */
@CapacitorPlugin(
    name = "WorkoutNotification",
    permissions = {
        @Permission(strings = { Manifest.permission.POST_NOTIFICATIONS }, alias = WorkoutNotificationPlugin.PERMISSION)
    }
)
public class WorkoutNotificationPlugin extends Plugin {

    static final String PERMISSION = "notifications";
    private static final String CHANNEL_ID = "workout_session";
    private static final int NOTIFICATION_ID = 4711;

    // areNotificationsEnabled() covers the runtime permission on Android 13+.
    @SuppressLint("MissingPermission")
    @PluginMethod
    public void update(PluginCall call) {
        Context context = getContext();
        String sessionId = call.getString("sessionId", "");
        if (WorkoutNotificationDismissReceiver.isDismissed(context, sessionId)
            || !NotificationManagerCompat.from(context).areNotificationsEnabled()) {
            resolveShown(call, false);
            return;
        }
        ensureChannel(context);

        String text = call.getString("text", "");
        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_jgym)
            .setContentTitle(call.getString("title", "JGym"))
            .setContentText(text)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(text))
            .setCategory(NotificationCompat.CATEGORY_WORKOUT)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            // The system ticks the session timer itself, no updates needed while the phone is locked.
            .setWhen(call.getLong("startTime", System.currentTimeMillis()))
            .setShowWhen(true)
            .setUsesChronometer(true)
            .setContentIntent(openAppIntent(context))
            .setDeleteIntent(WorkoutNotificationDismissReceiver.intentFor(context, sessionId))
            .setRequestPromotedOngoing(true);

        String chip = call.getString("chip");
        if (chip != null && !chip.isEmpty()) builder.setShortCriticalText(chip);

        int total = call.getInt("total", 0);
        if (total > 0) builder.setProgress(total, Math.min(call.getInt("done", 0), total), false);

        String color = call.getString("color");
        if (color != null) {
            try {
                builder.setColor(Color.parseColor(color));
            } catch (IllegalArgumentException ignored) {
                // Keep the system default accent.
            }
        }

        NotificationManagerCompat.from(context).notify(NOTIFICATION_ID, builder.build());
        resolveShown(call, true);
    }

    @PluginMethod
    public void clear(PluginCall call) {
        NotificationManagerCompat.from(getContext()).cancel(NOTIFICATION_ID);
        call.resolve();
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        // Below Android 13 posting needs no runtime permission, only notifications switched on.
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU || getPermissionState(PERMISSION) == PermissionState.GRANTED) {
            resolveGranted(call);
            return;
        }
        requestPermissionForAlias(PERMISSION, call, "permissionResult");
    }

    @PermissionCallback
    private void permissionResult(PluginCall call) {
        resolveGranted(call);
    }

    private void resolveGranted(PluginCall call) {
        JSObject result = new JSObject();
        result.put("granted", NotificationManagerCompat.from(getContext()).areNotificationsEnabled());
        call.resolve(result);
    }

    private static void resolveShown(PluginCall call, boolean shown) {
        JSObject result = new JSObject();
        result.put("shown", shown);
        call.resolve(result);
    }

    private static void ensureChannel(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (manager == null || manager.getNotificationChannel(CHANNEL_ID) != null) return;
        // Default importance keeps it on the lock screen (Live Updates must not be MIN);
        // no sound or vibration, since it changes with every logged set.
        NotificationChannel channel =
            new NotificationChannel(CHANNEL_ID, "Active workout", NotificationManager.IMPORTANCE_DEFAULT);
        channel.setDescription("Next set, last time's weight and your PR while you train");
        channel.setSound(null, null);
        channel.enableVibration(false);
        channel.setShowBadge(false);
        channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        manager.createNotificationChannel(channel);
    }

    private static PendingIntent openAppIntent(Context context) {
        Intent intent = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        if (intent == null) intent = new Intent(context, MainActivity.class);
        return PendingIntent.getActivity(
            context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
