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
public class HomePage extends Page {
    private static final String[] RANGES = {"7d", "30d", "3m", "1y"};
    private int range = 0;
    private Me me;
    private JsonObject data;
    private JsonArray notes = new JsonArray(), owners = new JsonArray();

    @Override void build() {
        scroll();
        avatar();
        title("Dashboard");
        observe("me", (Me x) -> { me = x; render(); });
        observe("over", (JsonElement x) -> { data = Kit.obj(x); render(); });
        observe("notes", (JsonElement x) -> { notes = Kit.arr(x); render(); });
        observe("owners", (JsonElement x) -> { owners = Kit.arr(x); render(); });
    }
    @Override void load() {
        vm.load("me", Api.service.me());
        vm.load("over", Api.service.get((Session.isAdmin() ? "api/admin/dashboard" : "api/dashboard/overview")
                + "?range=" + RANGES[range] + "&tz=" + Kit.tz()));
        if (!Session.isAdmin()) vm.load("notes", Api.service.get("api/notifications?limit=30"));
        else vm.load("owners", Api.service.get("api/admin/users?role=user"));
    }
    private void render() {
        if (me == null || data == null) return;
        boolean admin = Session.isAdmin();
        Context c = requireContext();
        title(Kit.L("Halo,") + " " + me.user.name.split(" ")[0] + "!");
        subtitle(admin ? "Ringkasan seluruh sistem." : "Selamat datang di WarungKu");
        action("bell", me.unread_notifications, () -> open(NotificationsPage.class));
        body.removeAllViews();
        JsonObject totals = Kit.obj(data, "totals"), counts = Kit.obj(data, "counts"), prev = Kit.obj(data, "prev");
        Double revenueChange = Kit.change(Kit.n(totals, "revenue"), Kit.n(prev, "revenue"));
        Double unitsChange = Kit.change(Kit.n(totals, "units"), Kit.n(prev, "units"));

        // kartu ringkasan: tampilan sama untuk pemilik warung dan admin
        LinearLayout row1 = Kit.box(body, true), row2 = Kit.box(body, true);
        if (admin) {
            stat(row1, "users", R.color.greenBg, R.color.green, "Pemilik Warung", String.valueOf((long) Kit.n(counts, "users")), null, false);
            stat(row1, "box", R.color.blueBg, R.color.blueFg, "Produk Aktif", String.valueOf((long) Kit.n(counts, "products")), null, false);
        } else {
            stat(row1, "box", R.color.greenBg, R.color.green, "Produk", String.valueOf((long) Kit.n(counts, "products")), null, false);
            stat(row1, "wallet", R.color.blueBg, R.color.blueFg, "Laba Bersih", Kit.rp(Kit.n(totals, "profit")), null, false);
        }
        stat(row2, "receipt", R.color.orangeBg, R.color.orange, "Unit Terjual", String.valueOf((long) Kit.n(totals, "units")), unitsChange, true);
        stat(row2, "chart", R.color.purpleBg, R.color.purpleFg, "Total Omzet", Kit.rp(Kit.n(totals, "revenue")), revenueChange, true);

        LinearLayout graph = Kit.card(body, R.color.surface);
        Kit.heading(graph, admin ? "Omzet seluruh toko" : "Grafik Penjualan");
        Kit.chips(graph, Arrays.asList("7 Hari", "30 Hari", "3 Bulan", "1 Tahun"), range, i -> { range = i; load(); });
        JsonArray series = Kit.arr(data.get("series"));
        float[] values = new float[series.size()];
        String[] labels = new String[series.size()];
        for (int i = 0; i < values.length; i++) {
            values[i] = (float) Kit.n(Kit.obj(series.get(i)), "revenue");
            labels[i] = Kit.s(Kit.obj(series.get(i)), "label");
        }
        ChartView.add(graph, new float[][]{values}, labels, false, "Grafik omzet");

        Feed.finance(body, totals, revenueChange);

        if (!admin) {
            LinearLayout quick = Kit.titled(body, "Pintasan", "Langsung ke fitur yang sering dipakai", null);
            LinearLayout r = Kit.box(quick, true);
            shortcut(r, "plus", "Produk Baru", () -> open(ProductFormPage.class, "id", 0));
            shortcut(r, "receipt", "Catat Penjualan", () -> open(SalesPage.class));
            shortcut(r, "calc", "Kalkulator", () -> open(CalculatorPage.class));
            shortcut(r, "chart", "Laporan", () -> open(ReportPage.class));
        }
        LinearLayout top = Kit.titled(body, "Produk terlaris", "Berdasarkan penjualan periode ini", () -> open(ProductsPage.class));
        Feed.top(top, Kit.arr(data.get("top")));

        if (!admin) {
            LinearLayout n = Kit.titled(body, "Notifikasi", null, () -> open(NotificationsPage.class));
            int shown = 0;
            for (JsonElement e : notes) {
                JsonObject x = Kit.obj(e);
                if (x.get("is_read").getAsBoolean() || shown++ >= 2) continue;
                LinearLayout r = Kit.box(n, true);
                r.setPadding(0, Kit.dp(c, 8), 0, 0);
                r.addView(Kit.tile(c, "megaphone", R.color.orangeBg, R.color.orange, 40));
                LinearLayout mid = new LinearLayout(c);
                mid.setOrientation(LinearLayout.VERTICAL);
                mid.setPadding(Kit.dp(c, 12), 0, 0, 0);
                r.addView(mid, new LinearLayout.LayoutParams(0, -2, 1));
                Kit.text(mid, Kit.s(x, "title"), 14, R.color.text, true);
                Kit.small(mid, Kit.date(Kit.s(x, "created_at")));
            }
            if (shown == 0) Kit.small(n, "Tidak ada notifikasi baru.");
        }
        Feed.activity(Kit.titled(body, "Aktivitas terbaru", "Kejadian terakhir di akun Anda", () -> open(ActivityPage.class)),
                Kit.arr(data.get("activity")), 6);

        if (admin) {
            LinearLayout o = Kit.titled(body, "Pemilik warung terbaru", null, () -> open(UsersPage.class));
            for (int i = 0; i < Math.min(5, owners.size()); i++) {
                JsonObject u = Kit.obj(owners.get(i));
                LinearLayout r = Kit.box(o, true);
                r.setPadding(0, Kit.dp(c, 8), 0, Kit.dp(c, 8));
                r.addView(Kit.avatar(c, Kit.s(u, "name"), 40, R.color.soft, R.color.green));
                LinearLayout mid = new LinearLayout(c);
                mid.setOrientation(LinearLayout.VERTICAL);
                mid.setPadding(Kit.dp(c, 12), 0, 0, 0);
                r.addView(mid, new LinearLayout.LayoutParams(0, -2, 1));
                Kit.text(mid, Kit.s(u, "name"), 14, R.color.text, true);
                Kit.small(mid, Kit.s(u, "email"));
                Kit.badge(r, Kit.s(u, "status").equals("active") ? Kit.L("Aktif") : Kit.L("Nonaktif"), Kit.s(u, "status").equals("active") ? "good" : "low");
            }
        }
    }
    private void stat(LinearLayout row, String icon, int bg, int fg, String label, String value, Double delta, boolean showDelta) {
        Context c = requireContext();
        LinearLayout card = Kit.card(new LinearLayout(c), R.color.surface); // dibuat lepas lalu dipindah ke baris
        View wrapper = (View) card.getParent();
        ((ViewGroup) wrapper.getParent()).removeView(wrapper);
        card.addView(Kit.tile(c, icon, bg, fg, 44), 0);
        Kit.small(card, label).setPadding(0, Kit.dp(c, 8), 0, 0);
        Kit.text(card, value, 18, R.color.text, true);
        if (showDelta) Kit.delta(card, delta);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
        lp.setMargins(Kit.dp(c, 6), 0, Kit.dp(c, 6), 0);
        row.addView(wrapper, lp);
    }
    private void shortcut(LinearLayout row, String icon, String label, Runnable r) {
        Context c = requireContext();
        LinearLayout col = new LinearLayout(c);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setGravity(Gravity.CENTER_HORIZONTAL);
        col.addView(Kit.tile(c, icon, R.color.soft, R.color.green, 56));
        TextView t = Kit.text(col, label, 11, R.color.text, false);
        t.setGravity(Gravity.CENTER);
        t.setMaxLines(2);
        t.setPadding(0, Kit.dp(c, 8), 0, Kit.dp(c, 2));
        col.setPadding(0, Kit.dp(c, 6), 0, Kit.dp(c, 6));
        col.setOnClickListener(v -> r.run());
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
        lp.setMargins(Kit.dp(c, 6), 0, Kit.dp(c, 6), 0); // jarak antar pintasan
        row.addView(col, lp);
    }
}
