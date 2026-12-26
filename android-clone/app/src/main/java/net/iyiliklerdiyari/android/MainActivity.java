package net.iyiliklerdiyari.android;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.ActivityManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * İyilikler Diyarı — Android 5.0–15+ (API 21–35) Tam Ekran Kiosk & Çevrimdışı WebView Kabuğu.
 * Özellikler:
 *  - Sanal HTTPS kök sunumu (appassets.iyiliklerdiyari.local) -> ES/fetch/Audio CORS sorunsuz.
 *  - Kiosk Modu: Tam ekran immersive mod, isteğe bağlı ekran sabitleme (Lock Task) ve
 *    varsayılan ana ekran (Launcher) rolü ile diğer uygulamalara geçişi engelleme.
 *  - Telefon Aramaları Serbest: tel: bağlantıları ve Telefon Çevirici her zaman açılır;
 *    gelen/giden arama sırasında kiosk geri zıplatması otomatik duraklar.
 *  - Ebeveyn Parolası: Geri tuşu veya çıkış denemeleri Web arayüzündeki PIN kilidini çağırır.
 */
public class MainActivity extends Activity {

    public static final String KIOSK_PREFS = "iyilikler_kiosk_prefs";
    public static final String PREF_AUTO_START = "auto_start_on_boot";
    public static final String PREF_KIOSK_LOCKED = "kiosk_locked";

    private static final String VIRTUAL_HOST = "appassets.iyiliklerdiyari.local";
    private static final String ENTRY_URL = "https://" + VIRTUAL_HOST + "/index.html";

    private FrameLayout rootContainer;
    private WebView webView;
    private View customFullscreenView;
    private WebChromeClient.CustomViewCallback customViewCallback;

    private boolean kioskLocked = false;
    private boolean allowTemporaryLeaveForPhone = false;
    private long phoneLeaveTimestampMs = 0L;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        SharedPreferences prefs = getSharedPreferences(KIOSK_PREFS, MODE_PRIVATE);
        kioskLocked = prefs.getBoolean(PREF_KIOSK_LOCKED, false);

        getWindow().setBackgroundDrawable(new ColorDrawable(Color.parseColor("#121316")));
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            getWindow().setStatusBarColor(Color.parseColor("#121316"));
            getWindow().setNavigationBarColor(Color.parseColor("#121316"));
        }

        rootContainer = new FrameLayout(this);
        rootContainer.setBackgroundColor(Color.parseColor("#121316"));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#121316"));
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setScrollBarStyle(View.SCROLLBARS_INSIDE_OVERLAY);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setSupportZoom(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        }

        webView.addJavascriptInterface(new AndroidBridge(), "AndroidPlatform");
        webView.addJavascriptInterface(new KioskNativeBridge(), "IyiliklerNativeKiosk");

        webView.setWebViewClient(new LocalAssetWebViewClient(getAssets()));
        webView.setWebChromeClient(new LollipopChromeClient());

        rootContainer.addView(webView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
        ));
        setContentView(rootContainer);

        applyImmersiveFullscreen();

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(ENTRY_URL);
        }
    }

    private void applyImmersiveFullscreen() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                getWindow().setDecorFitsSystemWindows(false);
                WindowInsetsController controller = getWindow().getInsetsController();
                if (controller != null) {
                    controller.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                    controller.setSystemBarsBehavior(
                            WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                    );
                }
            } else {
                //noinspection deprecation
                getWindow().getDecorView().setSystemUiVisibility(
                        View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                                | View.SYSTEM_UI_FLAG_FULLSCREEN
                );
            }
        } catch (Exception ignored) {
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applyImmersiveFullscreen();
            allowTemporaryLeaveForPhone = false;
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) {
            webView.saveState(outState);
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        applyImmersiveFullscreen();
        allowTemporaryLeaveForPhone = false;
        if (webView != null) {
            webView.onResume();
            webView.resumeTimers();
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        // Telefon araması aktifken veya kullanıcı telefon çeviriciyi açtığında geri çekme yapma
        boolean recentPhoneIntent = allowTemporaryLeaveForPhone
                && (System.currentTimeMillis() - phoneLeaveTimestampMs) < 120000L;
        if (kioskLocked && !recentPhoneIntent && !isInPhoneCall()) {
            try {
                ActivityManager am = (ActivityManager) getSystemService(Context.ACTIVITY_SERVICE);
                if (am != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.HONEYCOMB) {
                    am.moveTaskToFront(getTaskId(), 0);
                }
            } catch (Exception ignored) {
            }
        }
        if (webView != null) {
            webView.onPause();
            webView.pauseTimers();
        }
    }

    private boolean isInPhoneCall() {
        try {
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (am == null) return false;
            int mode = am.getMode();
            return mode == AudioManager.MODE_IN_CALL
                    || mode == AudioManager.MODE_RINGTONE
                    || mode == AudioManager.MODE_IN_COMMUNICATION;
        } catch (Exception ignored) {
            return false;
        }
    }

    @Override
    public void onTrimMemory(int level) {
        super.onTrimMemory(level);
        if (webView != null && level >= TRIM_MEMORY_MODERATE) {
            webView.freeMemory();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            rootContainer.removeView(webView);
            webView.stopLoading();
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        if (customFullscreenView != null && customViewCallback != null) {
            customViewCallback.onCustomViewHidden();
            return;
        }
        if (kioskLocked) {
            // Kiosk açıkken çıkış için ebeveyn parolası ekranını aç
            if (webView != null) {
                webView.evaluateJavascript(
                        "window.dispatchEvent(new CustomEvent('iyilikler:kiosk-pin-request'));",
                        null
                );
            }
            return;
        }
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
            return;
        }
        Toast.makeText(this, "Çıkış için Kiosk menüsünden Kapat'ı kullanın.", Toast.LENGTH_SHORT).show();
    }

    private void openPhoneDialerInternal(String rawNumber) {
        try {
            allowTemporaryLeaveForPhone = true;
            phoneLeaveTimestampMs = System.currentTimeMillis();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                try {
                    stopLockTask();
                } catch (Exception ignored) {
                }
            }
            String clean = rawNumber == null ? "" : rawNumber.replaceAll("[^0-9+*#]", "");
            Uri uri = clean.isEmpty() ? Uri.parse("tel:") : Uri.parse("tel:" + clean);
            Intent dial = new Intent(Intent.ACTION_DIAL, uri);
            dial.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(dial);
        } catch (Exception ignored) {
            Toast.makeText(this, "Telefon uygulaması açılamadı.", Toast.LENGTH_SHORT).show();
        }
    }

    private void openExternalBrowser(String url) {
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(intent);
        } catch (Exception ignored) {
            Toast.makeText(this, "Bağlantı açılamadı.", Toast.LENGTH_SHORT).show();
        }
    }

    private boolean isDefaultHomeApp() {
        try {
            Intent intent = new Intent(Intent.ACTION_MAIN);
            intent.addCategory(Intent.CATEGORY_HOME);
            ResolveInfo info = getPackageManager().resolveActivity(intent, PackageManager.MATCH_DEFAULT_ONLY);
            return info != null && info.activityInfo != null
                    && getPackageName().equals(info.activityInfo.packageName);
        } catch (Exception ignored) {
            return false;
        }
    }

    private boolean isOverlayGranted() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            return Settings.canDrawOverlays(this);
        }
        return true;
    }

    private void applyLockTaskState(boolean lock) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.LOLLIPOP) return;
        try {
            if (lock) {
                startLockTask();
            } else {
                stopLockTask();
            }
        } catch (Exception ignored) {
        }
    }

    public class AndroidBridge {
        @JavascriptInterface
        public String getInfo() {
            return "{\"platform\":\"android\",\"sdkInt\":" + Build.VERSION.SDK_INT + ",\"minSdk\":21}";
        }

        @JavascriptInterface
        public void openExternalUrl(final String url) {
            if (url == null) return;
            if (url.startsWith("tel:")) {
                runOnUiThread(() -> openPhoneDialerInternal(url.substring(4)));
                return;
            }
            if (!kioskLocked && (url.startsWith("https://") || url.startsWith("http://"))) {
                runOnUiThread(() -> openExternalBrowser(url));
            }
        }

        @JavascriptInterface
        public void setKeepScreenOn(final boolean keepOn) {
            runOnUiThread(() -> {
                if (keepOn) {
                    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                } else {
                    getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                }
            });
        }

        @JavascriptInterface
        public void exitApp() {
            runOnUiThread(() -> {
                applyLockTaskState(false);
                finish();
            });
        }
    }

    public class KioskNativeBridge {
        @JavascriptInterface
        public boolean isKioskLocked() {
            return kioskLocked;
        }

        @JavascriptInterface
        public String getPermissionStatusJson() {
            SharedPreferences prefs = getSharedPreferences(KIOSK_PREFS, MODE_PRIVATE);
            boolean autoStart = prefs.getBoolean(PREF_AUTO_START, true);
            boolean overlay = isOverlayGranted();
            boolean defaultHome = isDefaultHomeApp();
            return "{\"platform\":\"android\""
                    + ",\"isLocked\":" + kioskLocked
                    + ",\"autoStartSupported\":true"
                    + ",\"autoStartEnabled\":" + autoStart
                    + ",\"overlayGranted\":" + overlay
                    + ",\"isDefaultHome\":" + defaultHome
                    + ",\"screenPinningActive\":" + kioskLocked
                    + ",\"phoneCallsAvailable\":true}";
        }

        @JavascriptInterface
        public void setKioskLocked(final boolean locked) {
            runOnUiThread(() -> {
                kioskLocked = locked;
                getSharedPreferences(KIOSK_PREFS, MODE_PRIVATE)
                        .edit()
                        .putBoolean(PREF_KIOSK_LOCKED, locked)
                        .apply();
                applyImmersiveFullscreen();
                applyLockTaskState(locked);
            });
        }

        @JavascriptInterface
        public void setAutoStartEnabled(final boolean enabled) {
            getSharedPreferences(KIOSK_PREFS, MODE_PRIVATE)
                    .edit()
                    .putBoolean(PREF_AUTO_START, enabled)
                    .apply();
        }

        @JavascriptInterface
        public void requestKioskPermissions() {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(MainActivity.this)) {
                    try {
                        Intent overlayIntent = new Intent(
                                Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                                Uri.parse("package:" + getPackageName())
                        );
                        startActivity(overlayIntent);
                        Toast.makeText(MainActivity.this, "Kiosk koruması için üstte gösterme iznini açın.", Toast.LENGTH_LONG).show();
                        return;
                    } catch (Exception ignored) {
                    }
                }
                if (!isDefaultHomeApp()) {
                    openHomeChooserInternal();
                    return;
                }
                applyLockTaskState(true);
                Toast.makeText(MainActivity.this, "Kiosk izinleri aktif!", Toast.LENGTH_SHORT).show();
            });
        }

        @JavascriptInterface
        public void openHomeChooser() {
            runOnUiThread(MainActivity.this::openHomeChooserInternal);
        }

        @JavascriptInterface
        public void openPhoneDialer(final String number) {
            runOnUiThread(() -> openPhoneDialerInternal(number));
        }

        @JavascriptInterface
        public void exitApp() {
            runOnUiThread(() -> {
                kioskLocked = false;
                getSharedPreferences(KIOSK_PREFS, MODE_PRIVATE)
                        .edit()
                        .putBoolean(PREF_KIOSK_LOCKED, false)
                        .apply();
                applyLockTaskState(false);
                finish();
            });
        }
    }

    private void openHomeChooserInternal() {
        try {
            Intent homeSettings = new Intent(Settings.ACTION_HOME_SETTINGS);
            homeSettings.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(homeSettings);
            Toast.makeText(this, "Diğer uygulamaları engellemek için varsayılan ana ekran olarak İyilikler Diyarı'nı seçin.", Toast.LENGTH_LONG).show();
        } catch (Exception ignored) {
            Toast.makeText(this, "Ana ekran ayarları açılamadı.", Toast.LENGTH_SHORT).show();
        }
    }

    private class LollipopChromeClient extends WebChromeClient {
        @Override
        public void onShowCustomView(View view, CustomViewCallback callback) {
            if (customFullscreenView != null) {
                callback.onCustomViewHidden();
                return;
            }
            customFullscreenView = view;
            customViewCallback = callback;
            webView.setVisibility(View.GONE);
            rootContainer.addView(view, new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    ViewGroup.LayoutParams.MATCH_PARENT
            ));
        }

        @Override
        public void onHideCustomView() {
            if (customFullscreenView == null) return;
            rootContainer.removeView(customFullscreenView);
            customFullscreenView = null;
            if (customViewCallback != null) {
                customViewCallback.onCustomViewHidden();
                customViewCallback = null;
            }
            webView.setVisibility(View.VISIBLE);
        }

        @Override
        public boolean onConsoleMessage(ConsoleMessage consoleMessage) {
            return true;
        }
    }

    private class LocalAssetWebViewClient extends WebViewClient {
        private final AssetManager assets;

        LocalAssetWebViewClient(AssetManager assets) {
            this.assets = assets;
        }

        private boolean handleExternal(String url) {
            if (url == null) return false;
            Uri uri = Uri.parse(url);
            String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.US);
            String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase(Locale.US);

            if (VIRTUAL_HOST.equalsIgnoreCase(host)) {
                return false;
            }
            // Telefon aramaları kiosk modunda bile her zaman serbest
            if ("tel".equals(scheme)) {
                openPhoneDialerInternal(url.substring(4));
                return true;
            }
            // YouTube / Vimeo gömülü oynatıcıları WebView içinde kalabilir
            if (host.contains("youtube-nocookie.com")
                    || host.contains("youtube.com")
                    || host.contains("player.vimeo.com")) {
                return false;
            }
            if ("http".equals(scheme) || "https".equals(scheme)) {
                if (kioskLocked) {
                    Toast.makeText(MainActivity.this, "Kiosk modu aktif: başka uygulama açılamaz.", Toast.LENGTH_SHORT).show();
                    return true;
                }
                openExternalBrowser(url);
                return true;
            }
            return true;
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return handleExternal(request.getUrl() != null ? request.getUrl().toString() : null);
        }

        @SuppressWarnings("deprecation")
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, String url) {
            return handleExternal(url);
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (uri == null || !VIRTUAL_HOST.equalsIgnoreCase(uri.getHost())) {
                return null;
            }

            String path = uri.getPath();
            if (path == null || path.isEmpty() || "/".equals(path)) {
                path = "/index.html";
            }

            if (path.contains("..") || path.contains("\\")) {
                return textResponse(403, "Forbidden");
            }

            if (path.startsWith("/api/") || path.equals("/install.php") || path.startsWith("/admin/")) {
                return jsonNotFoundResponse();
            }

            if (path.endsWith("/index.php")) {
                path = path.substring(0, path.length() - "index.php".length()) + "index.html";
            } else if (path.endsWith("/")) {
                path = path + "index.html";
            }

            String assetRel = "www" + path;
            try {
                InputStream is = assets.open(assetRel);
                String mime = detectMimeType(assetRel);
                Map<String, String> headers = new HashMap<>();
                headers.put("Access-Control-Allow-Origin", "*");
                headers.put("Cache-Control", "no-cache");
                return new WebResourceResponse(mime, "UTF-8", 200, "OK", headers, is);
            } catch (IOException e) {
                return textResponse(404, "Not Found");
            }
        }

        private WebResourceResponse jsonNotFoundResponse() {
            byte[] body = "{\"ok\":false,\"offline_android\":true}".getBytes(StandardCharsets.UTF_8);
            Map<String, String> headers = new HashMap<>();
            headers.put("Access-Control-Allow-Origin", "*");
            return new WebResourceResponse(
                    "application/json",
                    "UTF-8",
                    200,
                    "OK",
                    headers,
                    new ByteArrayInputStream(body)
            );
        }

        private WebResourceResponse textResponse(int code, String msg) {
            byte[] body = msg.getBytes(StandardCharsets.UTF_8);
            return new WebResourceResponse(
                    "text/plain",
                    "UTF-8",
                    code,
                    msg,
                    new HashMap<>(),
                    new ByteArrayInputStream(body)
            );
        }

        private String detectMimeType(String path) {
            String lower = path.toLowerCase(Locale.US);
            if (lower.endsWith(".html") || lower.endsWith(".htm")) return "text/html";
            if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "application/javascript";
            if (lower.endsWith(".css")) return "text/css";
            if (lower.endsWith(".json") || lower.endsWith(".webmanifest")) return "application/json";
            if (lower.endsWith(".svg")) return "image/svg+xml";
            if (lower.endsWith(".png")) return "image/png";
            if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
            if (lower.endsWith(".mp3")) return "audio/mpeg";
            if (lower.endsWith(".mp4")) return "video/mp4";
            if (lower.endsWith(".webm")) return "video/webm";
            if (lower.endsWith(".wav")) return "audio/wav";
            if (lower.endsWith(".ogg")) return "audio/ogg";
            if (lower.endsWith(".woff2")) return "font/woff2";
            return "application/octet-stream";
        }
    }
}
