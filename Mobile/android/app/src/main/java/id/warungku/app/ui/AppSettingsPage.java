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
public class AppSettingsPage extends Page {
    @Override boolean live() { return false; }
    @Override void build() {
        scroll();
        title("Pengaturan Aplikasi");
        subtitle("Kelola konfigurasi umum dan informasi kontak aplikasi.");
        send(Api.service.get("api/public/config"), x -> {
            JsonObject config = Kit.obj(x), c = Kit.obj(config, "contact");
            boolean[] open = {config.get("registration_open").getAsBoolean()};
            LinearLayout reg = Kit.card(body, R.color.surface);
            Kit.heading(reg, "Pendaftaran pengguna");
            Kit.toggle(reg, "Izinkan pemilik warung membuat akun baru", open[0], v -> open[0] = v);
            LinearLayout card = Kit.card(body, R.color.surface);
            Kit.heading(card, "Informasi kontak");
            EditText wa = Kit.input(card, "WhatsApp", Kit.s(c, "whatsapp"), Kit.TEXT, "whatsapp"), email = Kit.input(card, "Email", Kit.s(c, "email"), Kit.EMAIL, "mail"),
                    ig = Kit.input(card, "Instagram", Kit.s(c, "instagram"), Kit.TEXT, "instagram"), web = Kit.input(card, "Website", Kit.s(c, "website"), Kit.TEXT, "globe");
            Kit.button(body, "Simpan Perubahan", 0, "check", () -> send(Api.service.put("api/admin/app-settings", Kit.map("registration_open", open[0],
                    "contact_whatsapp", Kit.str(wa), "contact_email", Kit.str(email), "contact_instagram", Kit.str(ig),
                    "contact_website", Kit.str(web))), y -> close("Pengaturan disimpan.")));
        });
    }
}
