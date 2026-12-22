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
public class NotificationsPage extends Page {
    private RowAdapter<JsonObject> adapter;
    private JsonArray all = new JsonArray();
    private int tab; // 0 = belum dibaca, 1 = semua
    private com.google.android.material.button.MaterialButton readAll;

    @Override void build() {
        title("Notifikasi");
        subtitle("Informasi aktivitas dan pembaruan akun Anda.");
        Kit.chips(controls, Arrays.asList("Belum dibaca", "Semua"), tab, i -> { tab = i; filter(); });
        readAll = Kit.button(controls, "Tandai semua dibaca", 4, null, () -> Kit.confirm(requireContext(), "Tandai semua dibaca?", "Semua notifikasi akan ditandai sudah dibaca.",
                () -> send(Api.service.post("api/notifications/read-all", Kit.map()), x -> load())));
        adapter = list((h, n) -> {
            boolean read = n.get("is_read").getAsBoolean();
            String kind = Kit.s(n, "kind");
            h.set(kind.equals("direct") ? "user" : kind.equals("promo") ? "tag" : "megaphone", Kit.s(n, "title"),
                    Kit.s(n, "body").split("\n")[0] + "\n" + Kit.date(Kit.s(n, "created_at")), "");
            if (!read) h.tone(R.color.orangeBg, R.color.orange);
            if (!read) h.action("check", "Tandai dibaca", false, () -> send(Api.service.post("api/notifications/" + n.get("id").getAsInt() + "/read", Kit.map()), x -> load()));
            h.action("trash", "Hapus", true, () -> Kit.confirm(requireContext(), "Hapus notifikasi", "Hapus notifikasi \"" + Kit.s(n, "title") + "\"?",
                    () -> send(Api.service.del("api/notifications/" + n.get("id").getAsInt()), x -> load())));
        }, this::detail);
        observe("notes", (JsonElement x) -> { all = Kit.arr(x); filter(); });
    }
    @Override void load() { vm.load("notes", Api.service.get("api/notifications?limit=100")); }
    private void filter() {
        List<JsonObject> out = new ArrayList<>();
        int unread = 0;
        for (JsonElement e : all) {
            JsonObject n = Kit.obj(e);
            if (!n.get("is_read").getAsBoolean()) unread++;
            if (tab == 1 || !n.get("is_read").getAsBoolean()) out.add(n);
        }
        readAll.setEnabled(unread > 0); // hanya bisa diklik bila ada pesan yang belum dibaca
        readAll.setAlpha(unread > 0 ? 1f : .45f);
        show(adapter, out, tab == 0 ? "Tidak ada notifikasi baru." : "Belum ada notifikasi.");
    }
    private void detail(JsonObject n) {
        if (!n.get("is_read").getAsBoolean()) send(Api.service.post("api/notifications/" + n.get("id").getAsInt() + "/read", Kit.map()), x -> load());
        Kit.info(requireContext(), Kit.s(n, "title"), Kit.s(n, "body"));
    }
}
