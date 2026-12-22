package com.frostpine.plow;

import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        // Steering with the stick held produces no new touches, so don't let the screen dim or lock mid-drive.
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        WebView webView = getGameWebView();
        if (webView != null) {
            // The HUD uses fixed pixel sizes; ignore the system font-size setting so labels never overflow it.
            webView.getSettings().setTextZoom(100);
        }

        enterImmersiveMode();
    }

    @Override
    public void onResume() {
        super.onResume();
        WebView webView = getGameWebView();
        if (webView != null) {
            webView.onResume();
        }
        enterImmersiveMode();
    }

    @Override
    public void onPause() {
        // Hides the page (fires `visibilitychange`), so the game pauses itself and goes quiet in the background.
        WebView webView = getGameWebView();
        if (webView != null) {
            webView.onPause();
        }
        super.onPause();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            enterImmersiveMode();
        }
    }

    /** Full-screen play: hide the status and navigation bars; an edge swipe shows them briefly. */
    private void enterImmersiveMode() {
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        controller.hide(WindowInsetsCompat.Type.systemBars());
    }

    private WebView getGameWebView() {
        // The bridge is missing only when the device has no usable WebView (Capacitor shows its error screen).
        return getBridge() != null ? getBridge().getWebView() : null;
    }
}
