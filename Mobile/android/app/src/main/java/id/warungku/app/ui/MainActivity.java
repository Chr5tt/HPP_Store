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
import androidx.fragment.app.Fragment;
import com.google.android.material.bottomnavigation.BottomNavigationView;

/** Tiga tab: Dashboard, Menu (semua fitur), Profil. */
public class MainActivity extends BaseActivity {
    private BottomNavigationView nav;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        setContentView(R.layout.activity_main);
        nav = findViewById(R.id.nav);
        nav.getMenu().add(0, 1, 0, Kit.L("Dashboard")).setIcon(R.drawable.ic_home);
        nav.getMenu().add(0, 2, 1, Kit.L("Menu")).setIcon(R.drawable.ic_dashboard);
        nav.getMenu().add(0, 3, 2, Kit.L("Profil")).setIcon(R.drawable.ic_user);
        nav.setOnItemSelectedListener(item -> {
            Fragment f = item.getItemId() == 2 ? new MenuPage() : item.getItemId() == 3 ? new ProfilePage() : new HomePage();
            getSupportFragmentManager().beginTransaction().setCustomAnimations(R.anim.fade_in, R.anim.fade_out)
                    .replace(R.id.host, f).commit();
            return true;
        });
        if (b == null) nav.setSelectedItemId(1);
    }
    @Override protected void onStart() {
        super.onStart();
        Api.send(Api.service.me(), me -> {
            Session.setRole(me.user.role);
            if (me.user.must_change_password) PageActivity.open(this, PasswordPage.class, "forced", 1);
        }, (c, m) -> { if (c == 401) logoutLocal("Sesi berakhir, silakan masuk lagi."); });
    }
}
