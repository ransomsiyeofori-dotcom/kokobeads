package com.kokobeads.app;

import android.os.Bundle;
import android.graphics.Color;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        SplashScreen.installSplashScreen(this);
        super.onCreate(savedInstanceState);

        getBridge().getWebView().setBackgroundColor(Color.rgb(251, 213, 227));
        getWindow().getDecorView().setBackgroundColor(Color.rgb(251, 213, 227));
    }
}
