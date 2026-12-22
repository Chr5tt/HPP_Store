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
public class BroadcastPage extends Page {
    @Override boolean live() { return false; }
    @Override void build() {
        scroll();
        title("Notifikasi Massal");
        subtitle("Kirim pengumuman kepada seluruh pemilik warung aktif.");
        send(Api.service.get("api/admin/users?role=user&status=active"), x -> {
            List<String> names = new ArrayList<>();
            List<Integer> ids = new ArrayList<>();
            for (JsonElement e : Kit.arr(x)) {
                names.add(Kit.s(Kit.obj(e), "name"));
                ids.add(Kit.obj(e).get("id").getAsInt());
            }
            String[] kinds = {"announcement", "promo", "direct"};
            LinearLayout card = Kit.card(body, R.color.surface);
            Kit.heading(card, "Buat pengumuman");
            Spinner kind = Kit.select(card, "Jenis pesan", Arrays.asList(Kit.L("Pengumuman (semua pengguna aktif)"),
                    Kit.L("Promo & tips (hanya yang mengaktifkan Info promo)"), Kit.L("Pesan ke satu pengguna")), 0);
            Spinner user = Kit.select(card, "Penerima", names, 0);
            Kit.enable(user, false); // hanya aktif untuk "Pesan ke satu pengguna"
            kind.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener() {
                @Override public void onItemSelected(AdapterView<?> p, View v, int i, long id) { Kit.enable(user, i == 2); }
                @Override public void onNothingSelected(AdapterView<?> p) {}
            });
            EditText title = Kit.input(card, "Judul notifikasi", "", Kit.TEXT),
                    message = Kit.input(card, "Isi pesan", "", Kit.TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE);
            Kit.button(card, "Kirim", 0, null, () -> {
                boolean single = kind.getSelectedItemPosition() == 2;
                Map<String, Object> m = Kit.map("title", Kit.str(title), "body", Kit.str(message), "kind", kinds[kind.getSelectedItemPosition()]);
                if (single && !ids.isEmpty()) m.put("user_id", ids.get(user.getSelectedItemPosition()));
                Kit.confirm(requireContext(), "Kirim broadcast", single ? Kit.L("Kirim notifikasi ini ke") + " " + (names.isEmpty() ? "" : names.get(user.getSelectedItemPosition())) + "?"
                        : "Kirim notifikasi ini ke semua pemilik warung aktif?",
                        () -> send(Api.service.post("api/admin/notifications/broadcast", m), r -> {
                            JsonObject o = Kit.obj(r);
                            close(Kit.L("Terkirim ke") + " " + (long) Kit.n(o, "sent") + " " + Kit.L("pengguna") + ".");
                        }));
            });
        });
    }
}
