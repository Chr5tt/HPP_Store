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
public class UserPage extends Page {
    @Override boolean live() { return false; }
    @Override void build() {
        scroll();
        title(argId() == 0 ? "Akun baru" : "Profil Pengguna");
        if (argId() == 0) form(new JsonObject());
        else send(Api.service.get("api/admin/users/" + argId()), x -> form(Kit.obj(x)));
    }
    private void form(JsonObject data) {
        Context c = requireContext();
        int id = argId();
        JsonObject u = id == 0 ? new JsonObject() : Kit.obj(data, "user"), store = Kit.obj(data, "store"), stats = Kit.obj(data, "stats");
        boolean active = !Kit.s(u, "status").equals("disabled");
        if (id != 0) {
            LinearLayout head = Kit.card(body, R.color.surface);
            LinearLayout center = new LinearLayout(c);
            center.setOrientation(LinearLayout.VERTICAL);
            center.setGravity(Gravity.CENTER_HORIZONTAL);
            head.addView(center, new LinearLayout.LayoutParams(-1, -2));
            center.addView(Kit.avatar(c, Kit.s(u, "name"), 76, R.color.soft, R.color.green));
            Kit.text(center, Kit.s(u, "name"), 20, R.color.text, true);
            Kit.small(center, Kit.s(u, "email"));
            Kit.badge(center, active ? Kit.L("Aktif") : Kit.L("Nonaktif"), active ? "good" : "low");
            Kit.pair(head, "Bergabung", Kit.date(Kit.s(u, "created_at")));
            Kit.pair(head, "Login terakhir", Kit.s(u, "last_login_at").isEmpty() ? Kit.L("Belum pernah") : Kit.date(Kit.s(u, "last_login_at")));
            Kit.pair(head, "Password", u.has("must_change_password") && u.get("must_change_password").getAsBoolean() ? Kit.L("Sementara, belum diganti") : Kit.L("Sudah diatur pengguna"));
            LinearLayout st = Kit.card(body, R.color.surface);
            Kit.pair(st, "Produk", String.valueOf((long) Kit.n(stats, "products")));
            Kit.pair(st, "Unit terjual", String.valueOf((long) Kit.n(stats, "units")));
            Kit.pair(st, "Total omzet", Kit.rp(Kit.n(stats, "revenue")));
            if (!Kit.s(store, "name").isEmpty()) {
                LinearLayout sc = Kit.card(body, R.color.surface);
                Kit.heading(sc, "Toko");
                Kit.pair(sc, Kit.s(store, "name"), Kit.s(store, "open_time").length() >= 5 ? Kit.s(store, "open_time").substring(0, 5) + " - " + Kit.s(store, "close_time").substring(0, 5) : "");
                Kit.small(sc, Kit.s(store, "address").isEmpty() ? Kit.L("Alamat belum diisi") : Kit.s(store, "address"));
            }
        }
        LinearLayout card = Kit.card(body, R.color.surface);
        Kit.heading(card, id == 0 ? "Akun baru" : "Ubah Data");
        EditText name = Kit.input(card, "Nama", Kit.s(u, "name"), Kit.TEXT, "user"), email = Kit.input(card, "Email", Kit.s(u, "email"), Kit.EMAIL, "mail"),
                phone = Kit.input(card, "Telepon", Kit.s(u, "phone"), InputType.TYPE_CLASS_PHONE, "phone"),
                address = Kit.input(card, "Alamat", Kit.s(u, "address"), Kit.TEXT, "pin");
        EditText shop = id == 0 ? Kit.input(card, "Nama toko", "", Kit.TEXT, "store") : null;
        EditText password = id == 0 ? Kit.input(card, "Password (kosong = dibuat otomatis)", "", Kit.PASSWORD, "lock") : null;
        Spinner role = Kit.select(card, "Role", Arrays.asList("user", "admin"), Kit.s(u, "role").equals("admin") ? 1 : 0),
                status = Kit.select(card, "Status akun", Arrays.asList("active", "disabled"), active ? 0 : 1);
        Kit.button(card, id == 0 ? "Buat akun" : "Simpan Perubahan", 0, "check", () -> {
            Map<String, Object> m = Kit.map("name", Kit.str(name), "email", Kit.str(email), "phone", Kit.str(phone),
                    "address", Kit.str(address), "role", role.getSelectedItem(), "status", status.getSelectedItem());
            if (id == 0) {
                m.put("store_name", Kit.str(shop));
                m.put("password", password.getText().toString());
                send(Api.service.post("api/admin/users", m), x -> temporary(Kit.s(Kit.obj(x), "temporary_password")));
            } else send(Api.service.put("api/admin/users/" + id, m), x -> close("Data pengguna disimpan."));
        });
        if (id == 0) return;
        Kit.button(body, "Reset Password", 1, "key", () -> Kit.confirm(c, "Reset password", "Atur ulang password " + Kit.s(u, "email")
                + "? Password sementara baru akan dibuat dan sesi login lamanya berakhir.",
                () -> send(Api.service.post("api/admin/users/" + id + "/reset-password", Kit.map()), x -> temporary(Kit.s(Kit.obj(x), "temporary_password")))));
        Kit.button(body, active ? "Nonaktifkan akun" : "Aktifkan", 1, "ban", () -> Kit.confirm(c, active ? "Nonaktifkan akun" : "Aktifkan",
                active ? "Pengguna akan langsung keluar dari semua perangkat." : Kit.s(u, "email"),
                () -> send(Api.service.put("api/admin/users/" + id, Kit.map("status", active ? "disabled" : "active")), x -> close(active ? "Akun dinonaktifkan." : "Akun diaktifkan."))));
        Kit.button(body, "Hapus akun", 2, "trash", () -> Kit.ask(c, "Hapus akun permanen", "Ketik HAPUS untuk melanjutkan", Kit.TEXT, "", "Hapus", true, word -> {
            if (!word.equals("HAPUS")) { Kit.toast(c, "Ketik HAPUS untuk melanjutkan."); return; }
            send(Api.service.del("api/admin/users/" + id), x -> close("Akun dihapus."));
        }));
    }
    private void temporary(String password) {
        if (password.isEmpty()) { close("Akun dibuat."); return; }
        Kit.secret(requireContext(), "Password sementara", password, () -> close(null));
    }
}
