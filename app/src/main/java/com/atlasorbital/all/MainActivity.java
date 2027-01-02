package com.atlasorbital.all;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.DownloadManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.graphics.Color;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.util.Base64;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.Settings;
import android.util.Log;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.util.Locale;

/**
 * Atlas Orbital: a single-activity WebView shell around the bundled offline atlases.
 * All map tiles, scripts and styles live in assets/ so the atlases work without a network;
 * only optional high-res photo streaming and update checks use the network.
 */
public class MainActivity extends Activity {
    private static final String TAG = "AtlasOrbital";
    private static final String HOME_URL = "file:///android_asset/index.html";
    private static final String[] UPDATE_REPOS = {
            "ares-atlas", "luna-atlas", "mercury-atlas", "rhea-atlas", "atlas-orbital"
    };

    private WebView web;
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private String pendingSpeech = null;
    private Uri pendingInstallUri = null;
    private boolean waitingForInstallPermission = false;
    // Solar-wind ambience plays natively: WebView fetch()+Blob autoplay of the
    // base64 asset was unreliable on device, so decode once and loop MediaPlayer.
    private MediaPlayer solarWind;
    private boolean onSelector = true;
    private boolean solarWindEnabled = true;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window window = getWindow();
        window.setStatusBarColor(Color.parseColor("#050E24"));
        window.setNavigationBarColor(Color.parseColor("#050E24"));

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#050E24"));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setHorizontalScrollBarEnabled(false);
        web.setVerticalScrollBarEnabled(false);
        // Keep the default (hardware-accelerated by manifest) WebView layer. Forcing an
        // extra LAYER_TYPE_HARDWARE surface can composite as black on some TV GPUs.

        // Android 15 (targetSdk 35) enforces edge-to-edge. Inset the WebView ourselves so
        // controls are never hidden behind the status bar, navigation bar, cutout or keyboard.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            window.setDecorFitsSystemWindows(false);
            web.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets bars = insets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                Insets ime = insets.getInsets(WindowInsets.Type.ime());
                view.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, ime.bottom));
                return WindowInsets.CONSUMED;
            });
        }

        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(false);
        // The page and every subresource come from the local APK asset directory.
        settings.setAllowFileAccessFromFileURLs(true);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setTextZoom(100);
        // Local, bundled audio only: allow the player to start clips from the in-app
        // Sounds panel and auto-advance the playlist without extra WebView gestures.
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);

        boolean debuggable = (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        WebView.setWebContentsDebuggingEnabled(debuggable);

        web.addJavascriptInterface(new Bridge(), "Android");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
                // Ambience belongs to the planet selector only; duck/stop in worlds.
                onSelector = url != null && url.equals(HOME_URL);
                if (onSelector) startSolarWind(); else pauseSolarWind();
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return handleUrl(request.getUrl().toString());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handleUrl(url);
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage message) {
                if (debuggable) {
                    Log.d(TAG, message.message() + " (" + message.sourceId() + ":" + message.lineNumber() + ")");
                }
                return true;
            }
        });

        setContentView(web);
        IntentFilter downloadFilter = new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(downloadReceiver, downloadFilter, Context.RECEIVER_EXPORTED);
        } else {
            registerReceiver(downloadReceiver, downloadFilter);
        }
        solarWindEnabled = getSharedPreferences("atlas", MODE_PRIVATE)
                .getBoolean("solarWindEnabled", true);
        initTts();
        web.loadUrl(HOME_URL);
        startSolarWind();
    }

    private boolean handleUrl(String url) {
        if (url == null) return true;
        if (url.startsWith("file:///android_asset/")) return false;
        Uri uri = Uri.parse(url);
        String scheme = uri.getScheme();
        // Only hand well-known external links to other apps. Never launch arbitrary
        // schemes (intent:, javascript:, file:, content:) from web content.
        if ("https".equalsIgnoreCase(scheme) || "http".equalsIgnoreCase(scheme)
                || "mailto".equalsIgnoreCase(scheme)) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, uri));
            } catch (Exception e) {
                Log.w(TAG, "No activity for " + url);
            }
        } else {
            Log.w(TAG, "Blocked unsupported URL scheme: " + url);
        }
        return true;
    }


    // --- PS Portal / DualSense / gamepad button mapping -------------------
    // Buttons arrive as KeyEvents, sticks as joystick MotionEvents; both are
    // forwarded to assets/controller.js (AtlasController) on every screen.
    private void controllerAction(String name) {
        if (web != null) {
            web.evaluateJavascript(
                    "window.AtlasController && AtlasController.native('" + name + "')", null);
        }
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        int code = event.getKeyCode();
        String action = null;
        switch (code) {
            case KeyEvent.KEYCODE_DPAD_UP: action = "up"; break;
            case KeyEvent.KEYCODE_DPAD_DOWN: action = "down"; break;
            case KeyEvent.KEYCODE_DPAD_LEFT: action = "left"; break;
            case KeyEvent.KEYCODE_DPAD_RIGHT: action = "right"; break;
            case KeyEvent.KEYCODE_DPAD_CENTER:
            case KeyEvent.KEYCODE_BUTTON_A: action = "cross"; break;      // ✕
            case KeyEvent.KEYCODE_BUTTON_B: action = "circle"; break;     // ○
            case KeyEvent.KEYCODE_BUTTON_X: action = "square"; break;     // □
            case KeyEvent.KEYCODE_BUTTON_Y: action = "triangle"; break;   // △
            case KeyEvent.KEYCODE_BUTTON_L1: action = "l1"; break;
            case KeyEvent.KEYCODE_BUTTON_R1: action = "r1"; break;
            case KeyEvent.KEYCODE_BUTTON_L2: action = "l2"; break;
            case KeyEvent.KEYCODE_BUTTON_R2: action = "r2"; break;
            case KeyEvent.KEYCODE_BUTTON_THUMBL: action = "l3"; break;
            case KeyEvent.KEYCODE_BUTTON_THUMBR: action = "r3"; break;
            case KeyEvent.KEYCODE_BUTTON_START:
            case KeyEvent.KEYCODE_MENU: action = "options"; break;
            case KeyEvent.KEYCODE_BUTTON_SELECT: action = "share"; break;
            default: break;
        }
        if (action != null) {
            if (event.getAction() == KeyEvent.ACTION_DOWN && event.getRepeatCount() == 0) {
                controllerAction(action);
            }
            return true;
        }
        return super.dispatchKeyEvent(event);
    }

    @Override
    public boolean onGenericMotionEvent(MotionEvent event) {
        if ((event.getSource() & InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK
                && event.getAction() == MotionEvent.ACTION_MOVE && web != null) {
            float lx = axis(event, MotionEvent.AXIS_X);
            float ly = axis(event, MotionEvent.AXIS_Y);
            float rx = axis(event, MotionEvent.AXIS_Z);
            float ry = axis(event, MotionEvent.AXIS_RZ);
            // D-pad hat on some controllers (incl. Portal-style pads)
            float hx = event.getAxisValue(MotionEvent.AXIS_HAT_X);
            float hy = event.getAxisValue(MotionEvent.AXIS_HAT_Y);
            if (hx < -0.5f) controllerAction("left");
            else if (hx > 0.5f) controllerAction("right");
            if (hy < -0.5f) controllerAction("up");
            else if (hy > 0.5f) controllerAction("down");
            web.evaluateJavascript(String.format(Locale.US,
                    "window.AtlasController && AtlasController.nativeAxes(%.3f,%.3f,%.3f,%.3f)",
                    lx, ly, rx, ry), null);
            return true;
        }
        return super.onGenericMotionEvent(event);
    }

    private float axis(MotionEvent event, int axisId) {
        float v = event.getAxisValue(axisId);
        return Math.abs(v) < 0.12f ? 0f : v; // dead zone
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (web == null) {
            super.onBackPressed();
            return;
        }
        // Let the page close its topmost sheet first; finish only when nothing is open.
        web.evaluateJavascript(
                "(function(){try{return !!(window.aresHandleBack && window.aresHandleBack());}catch(e){return false;}})()",
                value -> {
                    if (!"true".equals(value)) {
                        finish();
                    }
                });
    }

    @Override
    protected void onPause() {
        // Never keep a narration recording playing once the user leaves the app.
        if (web != null) {
            web.evaluateJavascript("window.aresPauseAudio && window.aresPauseAudio();", null);
            if (tts != null) tts.stop();
            pauseSolarWind();
            web.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
        if (onSelector) startSolarWind();
        if (waitingForInstallPermission) {
            waitingForInstallPermission = false;
            Uri apk = pendingInstallUri;
            pendingInstallUri = null;
            if (apk != null) {
                if (canInstallPackages()) {
                    launchInstaller(apk);
                } else {
                    Toast.makeText(this, "Allow installs from Atlas Orbital, then tap Update again", Toast.LENGTH_LONG).show();
                }
            }
        }
    }

    @Override
    protected void onDestroy() {
        try { unregisterReceiver(downloadReceiver); } catch (Exception ignored) { }
        if (tts != null) { tts.stop(); tts.shutdown(); tts = null; }
        if (solarWind != null) { solarWind.release(); solarWind = null; }
        if (web != null) {
            web.removeJavascriptInterface("Android");
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }


    private synchronized void startSolarWind() {
        if (!solarWindEnabled || !onSelector) return;
        try {
            if (solarWind == null) {
                File mp3 = new File(getCacheDir(), "solar-wind.mp3");
                if (!mp3.exists() || mp3.length() == 0) {
                    StringBuilder b64 = new StringBuilder();
                    try (InputStream in = getAssets().open("solar-wind.mp3.b64")) {
                        byte[] buf = new byte[8192]; int n;
                        while ((n = in.read(buf)) > 0) b64.append(new String(buf, 0, n, "UTF-8"));
                    }
                    byte[] data = Base64.decode(b64.toString(), Base64.DEFAULT);
                    try (FileOutputStream out = new FileOutputStream(mp3)) { out.write(data); }
                }
                solarWind = new MediaPlayer();
                solarWind.setAudioAttributes(new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build());
                solarWind.setDataSource(mp3.getAbsolutePath());
                solarWind.setLooping(true);
                solarWind.setVolume(0.30f, 0.30f);
                solarWind.prepare();
            }
            if (!solarWind.isPlaying()) solarWind.start();
        } catch (Exception e) {
            Log.w(TAG, "Solar wind playback failed", e);
        }
    }

    private synchronized void pauseSolarWind() {
        try { if (solarWind != null && solarWind.isPlaying()) solarWind.pause(); }
        catch (Exception ignored) { }
    }

    private void setSolarWindEnabled(boolean enabled) {
        solarWindEnabled = enabled;
        getSharedPreferences("atlas", MODE_PRIVATE).edit()
                .putBoolean("solarWindEnabled", enabled).apply();
        if (enabled) startSolarWind(); else pauseSolarWind();
    }

    private void initTts() {
        tts = new TextToSpeech(this, status -> {
            if (status == TextToSpeech.SUCCESS) {
                tts.setLanguage(Locale.US);
                tts.setSpeechRate(0.98f);
                tts.setPitch(0.95f);
                ttsReady = true;
                if (pendingSpeech != null) {
                    speakNow(pendingSpeech);
                    pendingSpeech = null;
                }
            }
        });
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String id) { }
            @Override public void onDone(String id) { voiceDone(); }
            @Override public void onError(String id) { voiceDone(); }
        });
    }

    private void speakNow(String text) {
        if (tts == null) return;
        if (!ttsReady) { pendingSpeech = text; return; }
        tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "ares-desc");
    }

    private void voiceDone() {
        runOnUiThread(() -> {
            if (web != null) web.evaluateJavascript("window.aresVoiceDone && window.aresVoiceDone();", null);
        });
    }

    private long updateDownloadId = -1;
    private final BroadcastReceiver downloadReceiver = new BroadcastReceiver() {
        @Override public void onReceive(Context context, Intent intent) {
            long id = intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1);
            if (id != updateDownloadId) return;
            updateDownloadId = -1;
            DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
            Uri apk = dm == null ? null : dm.getUriForDownloadedFile(id);
            if (apk == null) {
                Toast.makeText(MainActivity.this, "Update download failed", Toast.LENGTH_SHORT).show();
                return;
            }
            requestInstall(apk);
        }
    };

    private boolean canInstallPackages() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return true;
        return getPackageManager().canRequestPackageInstalls();
    }

    private void requestInstall(Uri apk) {
        if (canInstallPackages()) {
            launchInstaller(apk);
            return;
        }
        pendingInstallUri = apk;
        waitingForInstallPermission = true;
        Toast.makeText(this, "Allow installs from Atlas Orbital to finish updating", Toast.LENGTH_LONG).show();
        try {
            Intent settings = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + getPackageName()));
            startActivity(settings);
        } catch (Exception e) {
            waitingForInstallPermission = false;
            Toast.makeText(this, "Could not open install permission settings", Toast.LENGTH_SHORT).show();
        }
    }

    private void launchInstaller(Uri apk) {
        Intent install = new Intent(Intent.ACTION_VIEW);
        install.setDataAndType(apk, "application/vnd.android.package-archive");
        install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            startActivity(install);
            Toast.makeText(this, "Tap Install — Atlas Orbital restarts after updating", Toast.LENGTH_LONG).show();
        } catch (Exception e) {
            Toast.makeText(this, "Could not open installer", Toast.LENGTH_SHORT).show();
        }
    }

    private boolean isTrustedUpdateUrl(String url) {
        Uri uri = Uri.parse(url);
        if (!"https".equalsIgnoreCase(uri.getScheme()) || !"github.com".equalsIgnoreCase(uri.getHost())) {
            return false;
        }
        String path = uri.getPath();
        if (path == null || !path.toLowerCase(Locale.US).endsWith(".apk")) return false;
        for (String repo : UPDATE_REPOS) {
            if (path.startsWith("/Superdrizzle/" + repo + "/releases/download/")) return true;
        }
        return false;
    }

    private void startUpdateDownload(String url) {
        if (url == null || !isTrustedUpdateUrl(url)) {
            Toast.makeText(this, "Blocked untrusted update link", Toast.LENGTH_SHORT).show();
            return;
        }
        try {
            DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
            if (dm == null) throw new IllegalStateException("DownloadManager unavailable");
            DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
            req.setTitle("Atlas Orbital update");
            req.setDescription("Downloading the latest Atlas Orbital");
            req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            req.setMimeType("application/vnd.android.package-archive");
            req.setAllowedOverRoaming(false);
            String fileName = "AtlasOrbital-update-" + System.currentTimeMillis() + ".apk";
            req.setDestinationInExternalFilesDir(this, Environment.DIRECTORY_DOWNLOADS, fileName);
            updateDownloadId = dm.enqueue(req);
            Toast.makeText(this, "Downloading update…", Toast.LENGTH_SHORT).show();
        } catch (Exception e) {
            Log.w(TAG, "Update download failed", e);
            Toast.makeText(this, "Update download failed to start", Toast.LENGTH_SHORT).show();
        }
    }

    private void forceRestart() {
        Intent launch = new Intent(this, MainActivity.class);
        launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        PendingIntent pi = PendingIntent.getActivity(this, 42, launch,
                PendingIntent.FLAG_CANCEL_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        AlarmManager am = (AlarmManager) getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.set(AlarmManager.RTC, System.currentTimeMillis() + 350, pi);
        finish();
        android.os.Process.killProcess(android.os.Process.myPid());
    }

    /** Small, deliberately narrow bridge exposed to the local atlas pages. */
    public class Bridge {
        @JavascriptInterface
        public void share(final String text) {
            runOnUiThread(() -> {
                try {
                    Intent send = new Intent(Intent.ACTION_SEND);
                    send.setType("text/plain");
                    send.putExtra(Intent.EXTRA_SUBJECT, "Atlas Orbital");
                    send.putExtra(Intent.EXTRA_TEXT, text == null ? "" : text);
                    Intent chooser = Intent.createChooser(send, "Share this place");
                    chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(chooser);
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "No share apps available", Toast.LENGTH_SHORT).show();
                }
            });
        }

        @JavascriptInterface
        public boolean isSolarWindEnabled() { return solarWindEnabled; }

        @JavascriptInterface
        public void setSolarWind(final boolean enabled) {
            runOnUiThread(() -> setSolarWindEnabled(enabled));
        }

        @JavascriptInterface
        public void speak(final String text) {
            runOnUiThread(() -> speakNow(text));
        }

        @JavascriptInterface
        public void stopSpeaking() {
            runOnUiThread(() -> { pendingSpeech = null; if (tts != null) tts.stop(); });
        }

        @JavascriptInterface
        public String getVersion() {
            try {
                PackageInfo info = getPackageManager().getPackageInfo(getPackageName(), 0);
                return info.versionName == null ? "" : info.versionName;
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public void downloadUpdate(final String url) {
            runOnUiThread(() -> startUpdateDownload(url));
        }

        @JavascriptInterface
        public void restartApp() {
            runOnUiThread(() -> forceRestart());
        }
    }
}
