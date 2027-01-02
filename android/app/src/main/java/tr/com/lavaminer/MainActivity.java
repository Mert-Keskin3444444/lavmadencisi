package tr.com.lavaminer;

import android.annotation.SuppressLint;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.webkit.WebViewCompat;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.HashMap;
import java.util.Map;

/**
 * The game of lavaminer.com.tr as an app. Its files come from the app itself (Paket), under the address of the site:
 * the game opens without a connection, and everything that depends on the address (live update, play counts) works as on the site.
 */
public final class MainActivity extends ComponentActivity {
    static final String SITE = "https://lavaminer.com.tr/";
    private static final String[] YOLLAR = {"en/oyun/", "pt/oyun/", "oyun/"};
    private static final int EN_ESKI_WEBVIEW = 89; // import maps
    private static final long ARALIK = 5 * 60_000;

    private final Map<String, Paket> paketler = new HashMap<>();
    private SharedPreferences ayar;
    private FrameLayout cerceve;
    private WebView web;
    private String yol;
    private volatile boolean onde;
    private Thread bakan;
    private long geriZamani;
    private volatile int cokme; // times the page's process died since the game last opened

    @Override protected void onCreate(Bundle s) {
        super.onCreate(s);
        ayar = getSharedPreferences("uygulama", MODE_PRIVATE);
        yol = getString(R.string.yol);
        cerceve = new FrameLayout(this);
        cerceve.setBackgroundColor(getColor(R.color.zemin));
        setContentView(cerceve);
        tamEkran();
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() { geri(); }
        });
        if (webviewEskiMi()) { uyari(R.string.eski_webview, R.string.guncelle, v -> disari(Uri.parse("https://play.google.com/store/apps/details?id=com.google.android.webview"))); return; }

        File kok = new File(getNoBackupFilesDir(), "oyun");
        // a newly installed version of the app brings its own, newer copy of the game
        long kurulum = kurulumZamani();
        boolean yeniUygulama = ayar.getLong("kurulum", 0) != kurulum;
        for (String y : YOLLAR) {
            Paket p = new Paket(d -> getAssets().open("site/" + y + d), new File(kok, y.replace('/', '_')));
            if (yeniUygulama) p.birak();
            paketler.put(y, p);
        }
        // a downloaded version that did not open three times in a row is dropped
        int deneme = yeniUygulama ? 0 : ayar.getInt("deneme", 0);
        if (deneme >= 3) { paketler.get(yol).birak(); deneme = 0; }
        ayar.edit().putLong("kurulum", kurulum).putInt("deneme", deneme + 1).apply();
        ac();
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"}) // only the game's own files ever run in this view
    private void ac() {
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.zemin));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        WebSettings a = web.getSettings();
        a.setJavaScriptEnabled(true);
        a.setDomStorageEnabled(true);
        a.setMediaPlaybackRequiresUserGesture(false);
        a.setAllowFileAccess(false);
        a.setAllowContentAccess(false);
        a.setTextZoom(100); // the layout follows the screen size, large system text would break it
        web.addJavascriptInterface(new Kopru(), "LavaMinerApp");
        web.setWebViewClient(new Istemci());
        cerceve.addView(web, new FrameLayout.LayoutParams(-1, -1));
        web.loadUrl(SITE + yol);
    }

    // ---------- the files of the game
    private final class Istemci extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            // HEAD is the game asking the site for the right time
            if (!"https".equals(u.getScheme()) || !Uri.parse(SITE).getHost().equals(u.getHost()) || !"GET".equals(r.getMethod())) return null;
            String p = String.valueOf(u.getPath()).substring(1);
            for (String y : YOLLAR) if (p.startsWith(y)) {
                String d = p.substring(y.length());
                if (d.isEmpty()) d = "index.html";
                Map<String, String> b = new HashMap<>();
                b.put("Cache-Control", "no-store"); // the files are on the phone already
                try { return new WebResourceResponse(tur(d), d.endsWith(".woff2") ? null : "utf-8", 200, "OK", b, paketler.get(y).ac(d)); }
                catch (IOException e) { break; }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<>(), new ByteArrayInputStream(new byte[0]));
        }

        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            String u = r.getUrl().toString();
            for (String y : YOLLAR) if (u.startsWith(SITE + y)) return false;
            disari(r.getUrl());
            return true;
        }

        @Override public void onPageFinished(WebView v, String u) { v.evaluateJavascript(EK, null); }

        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            // low memory or a crash: the progress is stored, open the game again
            cerceve.removeView(v);
            v.destroy();
            if (v != web) return true;
            web = null;
            if (++cokme >= 3) uyari(R.string.acilamadi, R.string.yeniden, x -> { cokme = 0; cerceve.removeAllViews(); ac(); });
            else if (onde) ac();
            return true;
        }
    }

    static String tur(String d) {
        String u = d.substring(d.lastIndexOf('.') + 1);
        switch (u) {
            case "html": return "text/html";
            case "js": case "mjs": return "text/javascript";
            case "css": return "text/css";
            case "json": return "application/json";
            case "woff2": return "font/woff2";
            case "svg": return "image/svg+xml";
            case "png": return "image/png";
            case "webp": return "image/webp";
            case "jpg": return "image/jpeg";
            case "txt": return "text/plain";
            default: return "application/octet-stream";
        }
    }

    // What the view lacks: sharing. And a word back once the game has really opened.
    private static final String EK = "(function(){if(window.__lmApp)return;window.__lmApp=1;"
            + "if(!navigator.share)navigator.share=function(d){LavaMinerApp.paylas([d.text,d.url].filter(Boolean).join(' '));return Promise.resolve()};"
            + "var n=setInterval(function(){if(window.__lmStarted&&!document.getElementById('boot')){clearInterval(n);LavaMinerApp.acildi()}},500)})()";

    private final class Kopru {
        @JavascriptInterface public void acildi() { cokme = 0; ayar.edit().putInt("deneme", 0).apply(); }

        @JavascriptInterface public void paylas(String yazi) {
            runOnUiThread(() -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, yazi), getString(R.string.paylas))));
        }
    }

    // ---------- live update: once a new version is here, the game itself notices it (oyun/src/update.js) and shows the lava
    private void bak() {
        bakan = new Thread(() -> {
            try {
                Thread.sleep(8000); // the opening first
                while (onde) {
                    long bekle = ARALIK;
                    try { paketler.get(yol).guncelle(d -> siteden(yol + d)); } catch (Exception e) { bekle = 60000; /* offline, or not everywhere yet: look again soon */ }
                    Thread.sleep(bekle);
                }
            } catch (InterruptedException e) { /* the app left the screen */ }
        }, "guncelleme");
        bakan.setPriority(Thread.MIN_PRIORITY);
        bakan.start();
    }

    private static InputStream siteden(String d) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(SITE + d).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(20000);
        c.setUseCaches(false);
        c.setInstanceFollowRedirects(false);
        if (c.getResponseCode() != 200) { c.disconnect(); throw new IOException("HTTP " + c.getResponseCode()); }
        return c.getInputStream();
    }

    // ---------- the phone
    private void geri() {
        if (web == null) { finish(); return; }
        long simdi = SystemClock.elapsedRealtime(); // when it was pressed: a busy page may answer late
        // closes the open window, or opens the break menu, or on the title screen leaves
        web.evaluateJavascript("(function(){var u=document.querySelector('.lm');if(!u||document.querySelector('.fault')||u.classList.contains('titled')&&!u.classList.contains('modal-on'))return 1;"
                + "window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',cancelable:true}));return 0})()", r -> {
            if ("1".equals(r) || simdi - geriZamani < 2000) { geriZamani = 0; moveTaskToBack(true); return; }
            geriZamani = simdi;
            Toast.makeText(this, R.string.cikis, Toast.LENGTH_SHORT).show();
        });
    }

    private void tamEkran() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30 ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(p);
        }
        cubuklariGizle();
        // the keyboard (name for the ranking, feedback, save code) must not cover the field
        ViewCompat.setOnApplyWindowInsetsListener(cerceve, (v, i) -> {
            Insets k = i.getInsets(WindowInsetsCompat.Type.ime());
            v.setPadding(0, 0, 0, k.bottom);
            return k.bottom > 0 ? new WindowInsetsCompat.Builder(i).setInsets(WindowInsetsCompat.Type.ime(), Insets.NONE).build() : i;
        });
    }

    private void cubuklariGizle() {
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), cerceve);
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        c.hide(WindowInsetsCompat.Type.systemBars());
    }

    @Override public void onWindowFocusChanged(boolean var) { super.onWindowFocusChanged(var); if (var) cubuklariGizle(); }

    @Override protected void onStart() {
        super.onStart();
        onde = true;
        if (paketler.isEmpty()) return;
        if (web == null && cokme < 3) ac();
        if (web == null) return;
        web.onResume();
        bak();
    }

    @Override protected void onStop() {
        onde = false;
        if (bakan != null) bakan.interrupt();
        if (web != null) web.onPause(); // the page sees that it is hidden, stores the game and goes quiet
        super.onStop();
    }

    @Override protected void onDestroy() {
        if (web != null) { cerceve.removeView(web); web.destroy(); web = null; }
        super.onDestroy();
    }

    private void disari(Uri u) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { /* nothing to open it with */ }
    }

    private long kurulumZamani() {
        try { return getPackageManager().getPackageInfo(getPackageName(), 0).lastUpdateTime; } catch (PackageManager.NameNotFoundException e) { return 1; }
    }

    private boolean webviewEskiMi() {
        PackageInfo p = WebViewCompat.getCurrentWebViewPackage(this);
        if (p == null || p.versionName == null) return false; // unknown: let the game try
        try { return Integer.parseInt(p.versionName.split("\\.")[0]) < EN_ESKI_WEBVIEW; } catch (NumberFormatException e) { return false; }
    }

    private void uyari(int yazi, int dugme, View.OnClickListener is) {
        LinearLayout k = new LinearLayout(this);
        k.setOrientation(LinearLayout.VERTICAL);
        k.setGravity(Gravity.CENTER);
        int b = (int) (28 * getResources().getDisplayMetrics().density);
        k.setPadding(b, b, b, b);
        TextView t = new TextView(this);
        t.setText(yazi);
        t.setTextColor(Color.WHITE);
        t.setTextSize(18);
        t.setGravity(Gravity.CENTER);
        t.setPadding(0, 0, 0, b);
        Button g = new Button(this);
        g.setText(dugme);
        g.setOnClickListener(is);
        k.addView(t);
        k.addView(g, new LinearLayout.LayoutParams(-2, -2));
        cerceve.addView(k, new FrameLayout.LayoutParams(-1, -1));
    }
}
