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
public class AuditPage extends Page {
    private RowAdapter<JsonObject> adapter;
    private JsonArray all = new JsonArray();
    private String query = "";

    @Override void build() {
        title("Audit Log Aktivitas");
        subtitle("Pantau aktivitas penting yang dilakukan pada sistem (200 terbaru).");
        Kit.input(controls, "Cari email atau tindakan...", "", Kit.TEXT, "search").addTextChangedListener(Kit.watch(q -> { query = q.trim().toLowerCase(); filter(); }));
        adapter = list((h, a) -> {
            String action = Kit.s(a, "action");
            h.set("shield", Feed.label(action), Kit.s(a, "actor_email") + "\n" + Kit.date(Kit.s(a, "created_at")), "");
            h.tone(R.color.blueBg, R.color.blueFg);
            h.value2(Kit.s(a, "ip"));
        }, a -> Kit.info(requireContext(), Feed.label(Kit.s(a, "action")), "IP: " + Kit.s(a, "ip") + "\n" + Kit.L("Perangkat") + ": "
                + Kit.s(a, "device") + "\n" + Kit.s(a, "entity") + "\n" + Kit.s(a, "meta")));
        observe("audit", (JsonElement x) -> { all = Kit.arr(x); filter(); });
    }
    @Override void load() { vm.load("audit", Api.service.get("api/admin/audit-logs")); }
    private void filter() {
        List<JsonObject> out = new ArrayList<>();
        for (JsonElement e : all) {
            JsonObject a = Kit.obj(e);
            if ((Kit.s(a, "actor_email") + " " + Kit.s(a, "action") + " " + Feed.label(Kit.s(a, "action"))).toLowerCase().contains(query)) out.add(a);
        }
        show(adapter, out, "Tidak ada data.");
    }
}
