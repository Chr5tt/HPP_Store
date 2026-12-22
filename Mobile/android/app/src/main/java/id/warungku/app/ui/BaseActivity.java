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
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.view.WindowCompat;

/** Realtime aktif hanya saat layar terlihat. Bar sistem (atas dan bawah) berwarna hijau tema. */
public abstract class BaseActivity extends AppCompatActivity {
    @Override protected void onStart() {
        super.onStart();
        LiveSync.start();
        View decor = getWindow().getDecorView();
        WindowCompat.getInsetsController(getWindow(), decor).setAppearanceLightNavigationBars(false);
        WindowCompat.getInsetsController(getWindow(), decor).setAppearanceLightStatusBars(false);
    }
    @Override protected void onResume() { super.onResume(); Kit.flushPending(this); }
    @Override protected void onStop() { LiveSync.stop(); super.onStop(); }

    void logoutLocal(String message) {
        Session.clear();
        if (message != null) Kit.later(message);
        startActivity(new Intent(this, AuthActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK));
    }
}
