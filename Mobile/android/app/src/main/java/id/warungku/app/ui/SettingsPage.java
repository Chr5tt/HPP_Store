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
import androidx.appcompat.app.AppCompatDelegate;

public class SettingsPage extends Page {
    @Override boolean live() { return false; }
    @Override void build() {
        scroll();
        title("Pengaturan");
        subtitle("Atur preferensi akun dan pengalaman aplikasi.");
        send(Api.service.get("api/settings"), x -> {
            JsonObject s = Kit.obj(x);
            LinearLayout look = Kit.card(body, R.color.surface);
            Kit.heading(look, "Tampilan aplikasi");
            Kit.small(look, "Sesuaikan tampilan sesuai kenyamanan Anda.");
            item(look, s, "dark_mode", "Mode Gelap");
            item(look, s, "animations", "Animasi");
            item(look, s, "click_sound", "Suara Klik");
            LinearLayout lang = Kit.card(body, R.color.surface);
            Kit.heading(lang, "Bahasa");
            Kit.small(lang, "Pilih bahasa antarmuka aplikasi.");
            Kit.chips(lang, Arrays.asList("Indonesia", "English"), "en".equals(Session.lang()) ? 1 : 0, i -> {
                String code = i == 1 ? "en" : "id";
                if (code.equals(Session.lang())) return;
                send(Api.service.put("api/settings", Kit.map("language", code)), y -> {
                    Session.setLang(code);
                    startActivity(new Intent(requireContext(), MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK));
                });
            });
            LinearLayout notif = Kit.card(body, R.color.surface);
            Kit.heading(notif, Session.isAdmin() ? "Notifikasi admin" : "Preferensi notifikasi");
            Kit.small(notif, Session.isAdmin() ? "Pilih aktivitas pengguna yang ingin Anda terima sebagai notifikasi." : "Pilih notifikasi yang ingin Anda terima.");
            if (Session.isAdmin()) {
                item(notif, s, "notif_admin_product_new", "Produk baru");
                item(notif, s, "notif_admin_product_edit", "Produk diubah");
                item(notif, s, "notif_admin_sale", "Penjualan");
            } else {
                item(notif, s, "notif_orders", "Pesanan dan penjualan");
                item(notif, s, "notif_hpp", "Perubahan HPP");
                item(notif, s, "notif_weekly", "Ringkasan mingguan");
                item(notif, s, "notif_promo", "Info promo");
            }
            LinearLayout about = Kit.card(body, R.color.surface);
            Kit.heading(about, "Tentang Aplikasi");
            Kit.pair(about, "WarungKu HPP", "1.0.0");
        });
    }
    private void item(LinearLayout parent, JsonObject settings, String key, String label) {
        boolean on = settings.has(key) && !settings.get(key).isJsonNull() && settings.get(key).getAsBoolean();
        boolean local = key.equals("dark_mode") || key.equals("animations") || key.equals("click_sound");
        Kit.toggle(parent, label, local ? Session.flag(key, on) : on, value -> {
            if (local) Session.setFlag(key, value);
            send(Api.service.put("api/settings", Kit.map(key, value)), y -> {});
            if (key.equals("dark_mode"))
                AppCompatDelegate.setDefaultNightMode(value ? AppCompatDelegate.MODE_NIGHT_YES : AppCompatDelegate.MODE_NIGHT_NO);
        });
    }
}
