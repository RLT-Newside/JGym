// Copyright (C) 2024-2026 Justin Marty (RLT-Newside). Licensed under GPL-3.0.
package com.rltnewside.jgym;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * Remembers which session's workout notification the user swiped away, so later set
 * updates of that session do not bring it back. Live Updates must not be reposted after
 * a dismissal; a new session shows it again.
 */
public class WorkoutNotificationDismissReceiver extends BroadcastReceiver {

    private static final String PREFS = "workout_notification";
    private static final String KEY_DISMISSED = "dismissed_session";
    private static final String EXTRA_SESSION = "sessionId";

    @Override
    public void onReceive(Context context, Intent intent) {
        String sessionId = intent.getStringExtra(EXTRA_SESSION);
        if (sessionId == null) return;
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_DISMISSED, sessionId)
            .apply();
    }

    static boolean isDismissed(Context context, String sessionId) {
        String dismissed = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_DISMISSED, null);
        return sessionId.equals(dismissed);
    }

    static PendingIntent intentFor(Context context, String sessionId) {
        Intent intent = new Intent(context, WorkoutNotificationDismissReceiver.class).putExtra(EXTRA_SESSION, sessionId);
        return PendingIntent.getBroadcast(
            context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
