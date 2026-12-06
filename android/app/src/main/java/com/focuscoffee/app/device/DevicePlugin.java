package com.focuscoffee.app.device;

import android.app.ActivityManager;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.provider.Settings;

import androidx.core.app.NotificationManagerCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Small device helpers for Focus Coffee (V1.2.1). Read-only status (ringer mode, Do Not
 * Disturb, notification permission, battery restriction), a short vibration and shortcuts
 * to the system settings screens. Needs no runtime permission (VIBRATE is a normal one).
 */
@CapacitorPlugin(name = "FocusDevice")
public class DevicePlugin extends Plugin {

    @PluginMethod
    public void getStatus(PluginCall call) {
        Context ctx = getContext();
        JSObject r = new JSObject();
        String ringer = "normal";
        AudioManager audio = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
        if (audio != null) {
            int mode = audio.getRingerMode();
            if (mode == AudioManager.RINGER_MODE_SILENT) ringer = "silent";
            else if (mode == AudioManager.RINGER_MODE_VIBRATE) ringer = "vibrate";
        }
        r.put("ringer", ringer);
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        int filter = nm != null ? nm.getCurrentInterruptionFilter() : NotificationManager.INTERRUPTION_FILTER_ALL;
        r.put("dnd", filter >= NotificationManager.INTERRUPTION_FILTER_PRIORITY);
        r.put("notificationsEnabled", NotificationManagerCompat.from(ctx).areNotificationsEnabled());
        boolean restricted = false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            ActivityManager am = ctx.getSystemService(ActivityManager.class);
            restricted = am != null && am.isBackgroundRestricted();
        }
        r.put("backgroundRestricted", restricted);
        call.resolve(r);
    }

    @PluginMethod
    public void vibrate(PluginCall call) {
        JSArray arr = call.getArray("pattern");
        long[] pattern;
        try {
            int n = arr == null ? 0 : Math.min(arr.length(), 12);
            pattern = new long[n + 1];
            pattern[0] = 0;
            for (int i = 0; i < n; i++) pattern[i + 1] = Math.max(0, Math.min(1000, arr.getLong(i)));
        } catch (Exception e) {
            pattern = new long[] { 0, 40 };
        }
        Vibrator v = vibrator(getContext());
        if (v != null && v.hasVibrator() && pattern.length > 1) {
            v.vibrate(VibrationEffect.createWaveform(pattern, -1));
        }
        call.resolve();
    }

    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        Context ctx = getContext();
        Intent i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
            .putExtra(Settings.EXTRA_APP_PACKAGE, ctx.getPackageName())
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        start(ctx, i, call);
    }

    /** Official addresses only (mirrors src/update/official.ts). Opens the system browser; installs nothing. */
    private static final java.util.Set<String> ALLOWED_HOSTS = new java.util.HashSet<>(java.util.Arrays.asList(
        "github.com", "focus-coffee.vitordutra1125.workers.dev", "play.google.com"));

    @PluginMethod
    public void openUrl(PluginCall call) {
        String url = call.getString("url", "");
        Uri uri = Uri.parse(url);
        if (!"https".equals(uri.getScheme()) || uri.getHost() == null || !ALLOWED_HOSTS.contains(uri.getHost())
                || uri.getUserInfo() != null || uri.getPort() != -1) {
            call.reject("not_allowed");
            return;
        }
        Intent i = new Intent(Intent.ACTION_VIEW, uri)
            .addCategory(Intent.CATEGORY_BROWSABLE)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        start(getContext(), i, call);
    }

    @PluginMethod
    public void openAppSettings(PluginCall call) {
        Context ctx = getContext();
        Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + ctx.getPackageName()))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        start(ctx, i, call);
    }

    private static void start(Context ctx, Intent i, PluginCall call) {
        try {
            ctx.startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("unavailable");
        }
    }

    private static Vibrator vibrator(Context ctx) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            VibratorManager vm = ctx.getSystemService(VibratorManager.class);
            return vm != null ? vm.getDefaultVibrator() : null;
        }
        return (Vibrator) ctx.getSystemService(Context.VIBRATOR_SERVICE);
    }
}
