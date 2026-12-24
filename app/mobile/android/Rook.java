package io.github.godshadoxv1.rook;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** The game is the web page of this repository, packed into the program and shown by the web engine of Android. */
public final class Rook extends Activity {
    private static final String HOME = "https://appassets.androidplatform.net/"; // kept by Google for the pages inside a program: no site answers there
    private static final int OPEN = 1, SAVE = 2;
    private WebView web;
    private ValueCallback<Uri[]> opened;
    private String written;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true); // for essai.mjs
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.paper));
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowContentAccess(false);
        // the page chooses its own width, to suit the screen. The size of text set in Android would enlarge the words alone, out of their buttons
        web.getSettings().setUseWideViewPort(true);
        web.getSettings().setLoadWithOverviewMode(true);
        web.getSettings().setTextZoom(100);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                return url.startsWith(HOME) ? page(request.getUrl().getPath()) : null;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (url.toString().startsWith(HOME)) return false;
                if ("https".equals(url.getScheme())) launch(new Intent(Intent.ACTION_VIEW, url), 0);
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> then, FileChooserParams asked) {
                if (opened != null) opened.onReceiveValue(null);
                opened = then;
                // a file saved elsewhere often comes without its kind: any may be chosen, and the page checks what it reads
                boolean photo = asked.getAcceptTypes().length > 0 && asked.getAcceptTypes()[0].startsWith("image/");
                launch(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(photo ? "image/*" : "*/*"), OPEN);
                return true;
            }
        });
        web.addJavascriptInterface(this, "RookApp");
        setContentView(web);
        web.loadUrl(HOME + "index.html");
    }

    private WebResourceResponse page(String path) {
        try {
            String kind = path.endsWith(".html") ? "text/html" : path.endsWith(".js") ? "text/javascript" : path.endsWith(".svg") ? "image/svg+xml"
                : path.endsWith(".webp") ? "image/webp" : path.endsWith(".png") ? "image/png" : path.endsWith(".woff2") ? "font/woff2" : "text/plain";
            return new WebResourceResponse(kind, "utf-8", getAssets().open("pages" + path));
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
        }
    }

    /** Called by the page: the account, to be put where its owner wants it. */
    @JavascriptInterface
    public void save(String name, String text) {
        runOnUiThread(() -> {
            written = text;
            launch(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, name), SAVE);
        });
    }

    private void launch(Intent what, int code) {
        try {
            startActivityForResult(what, code);
        } catch (ActivityNotFoundException e) {
            onActivityResult(code, RESULT_CANCELED, null);
        }
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        Uri at = result == RESULT_OK && data != null ? data.getData() : null;
        if (code == OPEN && opened != null) {
            opened.onReceiveValue(at == null ? null : new Uri[] {at});
            opened = null;
        }
        if (code == SAVE && at != null && written != null) {
            String said = "Fichier enregistré. L’ouvrir dans Rook, sur l’autre appareil.";
            try (OutputStream out = getContentResolver().openOutputStream(at, "wt")) {
                out.write(written.getBytes(StandardCharsets.UTF_8));
            } catch (IOException | RuntimeException e) {
                said = "Le fichier n’a pas pu être enregistré.";
            }
            android.widget.Toast.makeText(this, said, android.widget.Toast.LENGTH_LONG).show();
        }
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }
}
