package tw.bacon.kuriwater;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.lang.ref.WeakReference;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

/** 畫面本體是 assets/web 裡的網頁，這裡只負責開它，和手機功能接起來。 */
public class MainActivity extends Activity {
    private static final String HOME = "https://kuri.invalid/";
    private static final int SAVE = 1, OPEN = 2, ASK = 3;
    private static WeakReference<MainActivity> now = new WeakReference<>(null);
    private WebView web;
    private String backup;
    private boolean front;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        now = new WeakReference<>(this);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.sky));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setTextZoom(100);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.addJavascriptInterface(new Bridge(), "KuriNative");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return asset(r.getUrl()); }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
        });
        setContentView(web);
        web.loadUrl(HOME + "index.html");
        Events.refresh(this);
    }

    private WebResourceResponse asset(Uri u) {
        String p = u.getPath() == null ? "" : u.getPath().substring(1);
        String type = p.endsWith(".html") ? "text/html" : p.endsWith(".css") ? "text/css" : p.endsWith(".js") ? "text/javascript" : p.endsWith(".woff2") ? "font/woff2" : "application/octet-stream";
        try { if ("kuri.invalid".equals(u.getHost()) && !p.contains("..")) return new WebResourceResponse(type, p.endsWith(".woff2") ? null : "utf-8", getAssets().open("web/" + p)); } catch (IOException ignored) { }
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
    }

    private void js(String code) { runOnUiThread(() -> { if (web != null) web.evaluateJavascript(code, null); }); }
    /** 通知或小工具記了一杯，而 App 正在畫面上；在背景的話，回來時 onResume 會接上。 */
    static void changed() { MainActivity a = now.get(); if (a != null && a.front) a.js("window.kuriReload&&kuriReload()"); }

    @Override protected void onResume() { super.onResume(); front = true; web.onResume(); js("window.kuriReload&&kuriReload()"); }
    @Override protected void onPause() { front = false; web.onPause(); super.onPause(); }
    @Override protected void onDestroy() { if (now.get() == this) now = new WeakReference<>(null); WebView w = web; web = null; w.destroy(); super.onDestroy(); }
    @Override public void onBackPressed() { web.evaluateJavascript("window.kuriBack?kuriBack():false", r -> { if (!"true".equals(r)) moveTaskToBack(true); }); }

    private boolean notifyOn() { return getSystemService(NotificationManager.class).areNotificationsEnabled(); }

    @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) { if (code == ASK) js("kuriNotify(" + notifyOn() + ")"); }

    @Override protected void onActivityResult(int code, int result, Intent i) {
        super.onActivityResult(code, result, i);
        if (result != RESULT_OK || i == null || i.getData() == null) return;
        if (code == SAVE && backup != null) {
            boolean ok = false;
            try (OutputStream o = getContentResolver().openOutputStream(i.getData(), "wt")) { o.write(backup.getBytes(StandardCharsets.UTF_8)); ok = true; } catch (IOException | RuntimeException ignored) { }
            js("kuriSaved(" + ok + ")");
        } else if (code == OPEN) {
            String t = "";
            try (InputStream in = getContentResolver().openInputStream(i.getData())) {
                ByteArrayOutputStream o = new ByteArrayOutputStream();
                byte[] buf = new byte[65536];
                for (int n; (n = in.read(buf)) > 0 && o.size() < 20 << 20; ) o.write(buf, 0, n);
                t = o.toString("UTF-8");
            } catch (IOException | RuntimeException ignored) { }
            js("kuriImport(" + JSONObject.quote(t) + ")");
        }
    }

    private void go(Intent i, int code) { try { if (code > 0) startActivityForResult(i, code); else startActivity(i); } catch (ActivityNotFoundException ignored) { } }

    /** 網頁那邊叫得到的手機功能。 */
    private final class Bridge {
        @JavascriptInterface public String load() { return Store.text(MainActivity.this); }
        @JavascriptInterface public void save(String t) { if (!Store.save(MainActivity.this, t)) throw new IllegalStateException("save"); runOnUiThread(() -> { if (front) Events.cancel(MainActivity.this); Events.refresh(MainActivity.this); }); }
        @JavascriptInterface public boolean canNotify() { return notifyOn(); }
        @JavascriptInterface public void askNotify() {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) requestPermissions(new String[] {Manifest.permission.POST_NOTIFICATIONS}, ASK);
                else js("kuriNotify(" + notifyOn() + ")");
            });
        }
        @JavascriptInterface public void openSettings(boolean note) {
            runOnUiThread(() -> go(note ? new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()) : new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null)), 0));
        }
        @JavascriptInterface public void backup(String t, String name) { runOnUiThread(() -> { backup = t; go(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, name), SAVE); }); }
        @JavascriptInterface public void restore() { runOnUiThread(() -> go(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), OPEN)); }
        @JavascriptInterface public void bars(String top, String bottom, boolean light) {
            runOnUiThread(() -> {
                try { getWindow().setStatusBarColor(Color.parseColor(top)); getWindow().setNavigationBarColor(Color.parseColor(bottom)); } catch (IllegalArgumentException e) { return; }
                getWindow().getDecorView().setSystemUiVisibility(light ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0);
            });
        }
    }
}
