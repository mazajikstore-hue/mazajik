package com.mazajik.app;

import android.os.Build;
import android.os.Bundle;
import android.view.Display;
import android.view.WindowManager;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setHighRefreshRate();
        enableVideoAutoplay();
    }

    private void enableVideoAutoplay() {
        WebView webView = getBridge().getWebView();
        webView.getSettings().setMediaPlaybackRequiresUserGesture(false);
    }

    private void setHighRefreshRate() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            Display display = getWindowManager().getDefaultDisplay();
            Display.Mode[] modes = display.getSupportedModes();
            int maxRes = 0;
            for (Display.Mode m : modes) {
                int res = m.getPhysicalWidth() * m.getPhysicalHeight();
                if (res > maxRes) maxRes = res;
            }
            Display.Mode best = null;
            for (Display.Mode m : modes) {
                int res = m.getPhysicalWidth() * m.getPhysicalHeight();
                if (res == maxRes && (best == null || m.getRefreshRate() > best.getRefreshRate())) {
                    best = m;
                }
            }
            if (best != null) {
                WindowManager.LayoutParams params = getWindow().getAttributes();
                params.preferredDisplayModeId = best.getModeId();
                getWindow().setAttributes(params);
            }
        }
    }
}