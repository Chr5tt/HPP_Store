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
public class UsersPage extends Page {
    private RowAdapter<JsonObject> adapter;
    private JsonArray all = new JsonArray();
    private String query = "";
    private int role;

    @Override void build() {
        title("Manajemen Pengguna");
        subtitle("Kelola akun pemilik warung dan hak akses.");
        Kit.input(controls, "Cari nama atau email", query, Kit.TEXT, "search").addTextChangedListener(Kit.watch(q -> { query = q.trim().toLowerCase(); filter(); }));
        Kit.chips(controls, Arrays.asList("Semua", "Pemilik", "Admin", "Nonaktif"), role, i -> { role = i; filter(); });
        adapter = list((h, u) -> {
            boolean active = Kit.s(u, "status").equals("active");
            h.set(Kit.s(u, "role").equals("admin") ? "shield" : "user", Kit.s(u, "name"), Kit.s(u, "email"), "");
            h.tag(active ? (Kit.s(u, "role").equals("admin") ? "Administrator" : Kit.L("Aktif")) : Kit.L("Nonaktif"));
            h.action("eye", "Lihat profil", false, () -> open(UserPage.class, "id", u.get("id").getAsInt()));
            h.action("trash", "Hapus akun", true, () -> delete(u));
        }, u -> open(UserPage.class, "id", u.get("id").getAsInt()));
        fab(() -> open(UserPage.class, "id", 0));
        observe("users", (JsonElement x) -> { all = Kit.arr(x); filter(); });
    }
    @Override void load() { vm.load("users", Api.service.get("api/admin/users")); }
    private void filter() {
        List<JsonObject> out = new ArrayList<>();
        for (JsonElement e : all) {
            JsonObject u = Kit.obj(e);
            boolean match = role == 0 || (role == 1 && Kit.s(u, "role").equals("user")) || (role == 2 && Kit.s(u, "role").equals("admin"))
                    || (role == 3 && !Kit.s(u, "status").equals("active"));
            if (match && (Kit.s(u, "name") + " " + Kit.s(u, "email")).toLowerCase().contains(query)) out.add(u);
        }
        show(adapter, out, "Pengguna tidak ditemukan.");
    }
    private void delete(JsonObject u) {
        Kit.ask(requireContext(), "Hapus akun permanen", "Ketik HAPUS untuk menghapus " + Kit.s(u, "email"), Kit.TEXT, "", "Hapus", true, word -> {
            if (!word.equals("HAPUS")) { Kit.toast(requireContext(), "Ketik HAPUS untuk melanjutkan."); return; }
            send(Api.service.del("api/admin/users/" + u.get("id").getAsInt()), x -> load());
        });
    }
}
