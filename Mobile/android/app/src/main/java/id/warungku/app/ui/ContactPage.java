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
public class ContactPage extends Page {
    @Override boolean live() { return false; }
    @Override void build() {
        scroll();
        title("Bantuan");
        subtitle("Hubungi kami lewat salah satu kontak berikut.");
        send(Api.service.get("api/public/config"), x -> {
            JsonObject c = Kit.obj(Kit.obj(x), "contact");
            LinearLayout icons = Kit.card(body, R.color.surface);
            Kit.heading(icons, "Hubungi kami");
            Contacts.bar(icons, c);
            LinearLayout list = Kit.card(body, R.color.surface);
            for (String[] k : Contacts.KINDS) {
                String v = Kit.s(c, k[1]);
                if (v.isEmpty()) continue;
                Kit.pair(list, k[2], v).setOnClickListener(view -> Contacts.open(requireContext(), k[0], v));
            }
        });
    }
}
