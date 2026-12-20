package com.fitapp.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/**
 * Оболочка FitApp. Два режима:
 *
 * 1. Автономный (по умолчанию, APP_URL пуст): интерфейс лежит в ассетах APK (assets/www),
 *    данные — в хранилище устройства. Сервер и интернет не нужны.
 * 2. Серверный (APP_URL задан при сборке): приложение открывает сайт по этому адресу.
 *
 * Нативных библиотек нет — один APK подходит и для armeabi-v7a, и для arm64-v8a.
 */
public class MainActivity extends Activity {

    /** Виртуальный адрес, с которого WebView «загружает» ассеты в автономном режиме. */
    private static final String LOCAL_HOST = "fitapp.local";
    private static final Map<String, String> MIME = new HashMap<>();

    static {
        MIME.put("html", "text/html");
        MIME.put("js", "text/javascript");
        MIME.put("css", "text/css");
        MIME.put("json", "application/json");
        MIME.put("map", "application/json");
        MIME.put("txt", "text/plain");
        MIME.put("webmanifest", "application/manifest+json");
        MIME.put("svg", "image/svg+xml");
        MIME.put("png", "image/png");
        MIME.put("jpg", "image/jpeg");
        MIME.put("jpeg", "image/jpeg");
        MIME.put("ico", "image/x-icon");
        MIME.put("woff2", "font/woff2");
        MIME.put("woff", "font/woff");
    }

    private WebView web;
    private View loader;
    private boolean bundled;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(0xFF070707);
        getWindow().setNavigationBarColor(0xFF070707);
        setContentView(R.layout.activity_main);

        bundled = BuildConfig.APP_URL.isEmpty();
        final String startUrl = bundled ? "https://" + LOCAL_HOST + "/" : BuildConfig.APP_URL;
        final String appHost = Uri.parse(startUrl).getHost();

        web = findViewById(R.id.web);
        loader = findViewById(R.id.loader);

        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true); // localStorage: здесь живут данные пользователя
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setTextZoom(100); // системный масштаб шрифта не должен ломать вёрстку
        web.setBackgroundColor(0xFF070707);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.addJavascriptInterface(new Bridge(), "FitAppNative");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (!bundled || !LOCAL_HOST.equals(uri.getHost())) return null;
                return serveAsset(uri.getPath());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String host = request.getUrl().getHost();
                if (host != null && host.equals(appHost)) {
                    return false; // внутренние переходы остаются в приложении
                }
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, request.getUrl()));
                } catch (Exception ignored) {
                    // нет браузера — остаёмся в приложении
                }
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                loader.setVisibility(View.GONE);
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) {
                    loader.setVisibility(View.GONE);
                }
            }
        });

        if (savedInstanceState != null) {
            web.restoreState(savedInstanceState);
        } else {
            web.loadUrl(startUrl);
        }
    }

    /** Методы, доступные интерфейсу как window.FitAppNative. Вызываются не из UI-потока. */
    private class Bridge {
        @JavascriptInterface
        public void keepScreenOn(final boolean on) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                }
            });
        }

        @JavascriptInterface
        public void haptic(int ms) {
            try {
                Vibrator vibrator = (Vibrator) getSystemService(VIBRATOR_SERVICE);
                if (vibrator == null || !vibrator.hasVibrator()) return;
                int duration = Math.max(1, Math.min(ms, 400));
                vibrator.vibrate(VibrationEffect.createOneShot(duration, VibrationEffect.DEFAULT_AMPLITUDE));
            } catch (Exception ignored) {
                // вибрация — необязательное удобство
            }
        }
    }

    /** Отдаёт файл из assets/www по пути запроса. */
    private WebResourceResponse serveAsset(String path) {
        if (path == null || path.isEmpty()) path = "/";
        if (path.contains("..")) return notFound();
        if (path.endsWith("/")) path = path + "index.html";

        String asset = "www" + path;
        InputStream in = open(asset);
        if (in == null && !asset.contains(".")) {
            asset = asset + ".html";
            in = open(asset);
        }
        if (in == null) return notFound();

        String ext = asset.substring(asset.lastIndexOf('.') + 1).toLowerCase();
        String mime = MIME.get(ext);
        if (mime == null) mime = "application/octet-stream";
        boolean text = mime.startsWith("text/") || mime.contains("json") || mime.contains("svg");
        return new WebResourceResponse(mime, text ? "UTF-8" : null, in);
    }

    private InputStream open(String asset) {
        try {
            return getAssets().open(asset);
        } catch (IOException e) {
            return null;
        }
    }

    private static WebResourceResponse notFound() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (web != null) web.saveState(outState);
    }

    /**
     * Системная «Назад»: сначала спрашиваем интерфейс (закрыть окно, поставить тренировку
     * на паузу, вернуться на главную). Если закрывать нечего — приложение сворачивается,
     * а не уничтожается: состояние остаётся в памяти.
     */
    @Override
    public void onBackPressed() {
        if (web == null) {
            super.onBackPressed();
            return;
        }
        web.evaluateJavascript(
                "(function(){try{return !!(window.__fitappBack&&window.__fitappBack())}catch(e){return false}})()",
                value -> {
                    if (!"true".equals(value)) moveTaskToBack(true);
                });
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (web != null) web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    @Override
    protected void onDestroy() {
        if (web != null) web.destroy();
        super.onDestroy();
    }
}
