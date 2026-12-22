package id.warungku.app.ui;

import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.text.InputType;
import android.view.*;
import android.widget.*;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import com.google.gson.*;
import id.warungku.app.R;
import id.warungku.app.data.*;
import id.warungku.app.data.Models.*;
import java.util.*;
import android.os.Handler;
import android.os.Looper;
import androidx.appcompat.app.AppCompatActivity;

public class SplashActivity extends AppCompatActivity {
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable next = () -> {
        startActivity(new Intent(this, Session.token() == null ? AuthActivity.class : MainActivity.class));
        finish();
    };
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        setContentView(R.layout.activity_splash);
        getWindow().setStatusBarColor(Kit.color(this, R.color.header));
        View card = findViewById(R.id.logoCard), name = findViewById(R.id.name), tag = findViewById(R.id.tagline), loading = findViewById(R.id.loading);
        card.setScaleX(.5f); card.setScaleY(.5f); card.setAlpha(0); card.setRotation(-8);
        card.animate().scaleX(1).scaleY(1).alpha(1).rotation(0).setDuration(700).setInterpolator(new android.view.animation.OvershootInterpolator(1.4f)).start();
        View[] rise = {name, tag, loading};
        for (int i = 0; i < rise.length; i++) {
            rise[i].setAlpha(0);
            rise[i].setTranslationY(Kit.dp(this, 24));
            rise[i].animate().alpha(1).translationY(0).setStartDelay(350 + i * 140L).setDuration(500).start();
        }
        // lingkaran dekorasi bergerak pelan
        findViewById(R.id.c1).animate().translationX(-Kit.dp(this, 24)).translationY(Kit.dp(this, 24)).setDuration(1800).start();
        findViewById(R.id.c2).animate().translationX(Kit.dp(this, 24)).translationY(-Kit.dp(this, 24)).setDuration(1800).start();
    }
    @Override protected void onResume() { super.onResume(); handler.postDelayed(next, 2000); }
    @Override protected void onPause() { handler.removeCallbacks(next); super.onPause(); }
}
