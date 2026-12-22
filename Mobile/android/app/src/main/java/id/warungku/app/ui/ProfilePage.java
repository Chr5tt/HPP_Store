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
public class ProfilePage extends Page {
    @Override boolean live() { return true; }
    @Override void build() {
        scroll();
        title("Profil");
        observe("me", this::render);
    }
    @Override void load() { vm.load("me", Api.service.me()); }

    private void render(Me me) {
        Context c = requireContext();
        // foto profil (huruf pertama nama) menyatu dengan header hijau
        LinearLayout head = headerExtra();
        head.removeAllViews();
        TextView avatar = Kit.avatar(c, me.user.name, 92, R.color.white, R.color.green);
        head.addView(avatar);
        Kit.text(head, me.user.name, 22, R.color.white, true).setGravity(Gravity.CENTER);
        Kit.text(head, me.user.email, 13, R.color.white, false).setGravity(Gravity.CENTER);
        TextView role = Kit.badge(head, Session.isAdmin() ? "Administrator" : Kit.L("Pemilik Warung"), "good");

        body.removeAllViews();
        LinearLayout info = Kit.card(body, R.color.surface);
        Kit.heading(info, "Informasi Akun");
        Kit.pair(info, "Telepon", or(me.user.phone));
        Kit.pair(info, "Alamat", or(me.user.address));
        if (!Session.isAdmin() && me.store != null) Kit.pair(info, "Toko", or(me.store.name));
        LinearLayout menus = Kit.menuGroup(body, R.color.surface);
        Kit.menuItem(menus, "edit", "Ubah Profil", false, false, () -> open(EditHubPage.class));
        Kit.menuItem(menus, "gear", "Pengaturan", true, false, () -> open(SettingsPage.class));
        Kit.menuItem(menus, "info", "Bantuan", true, false, () -> open(ContactPage.class));
        BaseActivity a = (BaseActivity) requireActivity();
        LinearLayout out = Kit.menuGroup(body, R.color.dangerBg); // lebar & tinggi baris sama dengan menu di atas
        Kit.menuItem(out, "logout", "Keluar", false, true, () -> Kit.confirm(a, "Keluar?", "Kamu perlu masuk lagi.",
                () -> Api.send(Api.service.logout(), x -> a.logoutLocal(null), (code, m) -> a.logoutLocal(null))));
    }
    private static String or(String s) { return s == null || s.isEmpty() ? "-" : s; }
}
