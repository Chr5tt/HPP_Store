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
import android.net.Uri;

/** Kontak bantuan: tampil sebagai ikon dan langsung membuka aplikasi tujuan (WhatsApp, email, Instagram, browser). */
final class Contacts {
    /** Nomor WhatsApp lokal (08...) diubah ke format internasional (62...). */
    static String whatsapp(String raw) {
        String d = raw.replaceAll("\\D", "");
        if (d.startsWith("00")) d = d.substring(2);
        if (d.startsWith("0")) d = "62" + d.substring(1);
        else if (d.startsWith("8")) d = "62" + d;
        return d;
    }
    static void open(Context c, String key, String value) {
        String url;
        switch (key) {
            case "whatsapp": url = "https://wa.me/" + whatsapp(value); break;
            case "mail": url = "mailto:" + value; break;
            case "instagram": url = value.contains("instagram.com") ? value : "https://www.instagram.com/" + value.replace("@", "") + "/"; break;
            default: url = value.startsWith("http") ? value : "https://" + value;
        }
        try {
            c.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); // Intent implisit
        } catch (Exception e) { Kit.toast(c, "Tidak ada aplikasi untuk membuka kontak ini."); }
    }
    static final String[][] KINDS = {{"whatsapp", "whatsapp", "WhatsApp"}, {"mail", "email", "Email"}, {"instagram", "instagram", "Instagram"}, {"globe", "website", "Website"}};

    /** Baris ikon bulat; setiap ikon membuka aplikasinya. */
    static void bar(ViewGroup parent, JsonObject contact) {
        Context c = parent.getContext();
        LinearLayout row = new LinearLayout(c);
        row.setGravity(Gravity.CENTER);
        for (String[] k : KINDS) {
            String value = Kit.s(contact, k[1]);
            if (value.isEmpty()) continue;
            FrameLayout t = Kit.tile(c, k[0], R.color.soft, R.color.green, 52);
            t.setContentDescription(k[2]);
            t.setOnClickListener(v -> open(c, k[0], value));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(Kit.dp(c, 52), Kit.dp(c, 52));
            lp.setMargins(Kit.dp(c, 8), 0, Kit.dp(c, 8), 0);
            row.addView(t, lp);
        }
        if (row.getChildCount() > 0) parent.addView(row, new LinearLayout.LayoutParams(-1, -2));
    }
}
