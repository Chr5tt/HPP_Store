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
public class StorePage extends Page {
    @Override boolean live() { return false; }
    @Override void build() {
        scroll();
        title("Data toko");
        subtitle("Nama, jam operasional, dan alamat warung Anda.");
        send(Api.service.get("api/store"), x -> {
            JsonObject s = Kit.obj(x);
            LinearLayout card = Kit.card(body, R.color.surface);
            EditText name = Kit.input(card, "Nama toko", Kit.s(s, "name"), Kit.TEXT, "store"),
                    open = Kit.input(card, "Jam buka", cut(Kit.s(s, "open_time")), InputType.TYPE_CLASS_DATETIME, "clock"),
                    end = Kit.input(card, "Jam tutup", cut(Kit.s(s, "close_time")), InputType.TYPE_CLASS_DATETIME, "clock"),
                    address = Kit.input(card, "Alamat toko", Kit.s(s, "address"), Kit.TEXT, "pin");
            Kit.button(card, "Simpan Perubahan", 0, "check", () -> {
                Map<String, Object> m = Kit.map("name", Kit.str(name), "address", Kit.str(address));
                if (!Kit.str(open).isEmpty()) m.put("open_time", Kit.str(open));
                if (!Kit.str(end).isEmpty()) m.put("close_time", Kit.str(end));
                send(Api.service.put("api/store", m), y -> close("Data warung tersimpan."));
            });
        });
    }
    private static String cut(String t) { return t.length() > 5 ? t.substring(0, 5) : t; }
}
