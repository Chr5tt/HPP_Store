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
/** Daftar aktivitas dan baris produk terlaris yang dipakai di beranda dan halaman lain. */
final class Feed {
    private static final Object[][] ACTIONS = {
        {"product.create", "Produk baru ditambahkan", "box", "green"}, {"product.update", "Perhitungan HPP diperbarui", "calc", "blue"},
        {"product.delete", "Produk dihapus", "trash", "red"}, {"product.stock_add", "Stok produk ditambah", "box", "blue"},
        {"sale.delete", "Penjualan dihapus", "trash", "red"}, {"auth.login", "Login", "key", "blue"},
        {"auth.register", "Pendaftaran", "userplus", "green"}, {"auth.password_reset", "Password direset", "lock", "orange"},
        {"auth.password_reset_request", "Permintaan reset password", "key", "orange"}, {"admin.user_delete", "Akun dihapus admin", "trash", "red"},
        {"admin.notification_broadcast", "Broadcast dikirim", "megaphone", "purple"}, {"category.delete", "Kategori dihapus", "trash", "red"},
    };
    static int[] tone(String t) {
        switch (t) {
            case "green": return new int[]{R.color.greenBg, R.color.green};
            case "red": return new int[]{R.color.dangerBg, R.color.danger};
            case "orange": return new int[]{R.color.orangeBg, R.color.orange};
            case "purple": return new int[]{R.color.purpleBg, R.color.purpleFg};
            default: return new int[]{R.color.blueBg, R.color.blueFg};
        }
    }
    static String label(String action) {
        for (Object[] a : ACTIONS) if (a[0].equals(action)) return (String) a[1];
        return action;
    }
    static void activity(ViewGroup p, JsonArray items, int limit) {
        Context c = p.getContext();
        if (items.size() == 0) Kit.text(p, "Belum ada aktivitas.", 13, R.color.muted, false);
        for (int i = 0; i < Math.min(limit, items.size()); i++) {
            JsonObject a = Kit.obj(items.get(i));
            String kind = Kit.s(a, "kind"), icon = "bell", tone = "orange", title, text = "";
            if (kind.equals("sale")) {
                icon = "receipt"; tone = "green"; title = "Penjualan baru";
                text = Kit.s(a, "name") + ", " + (long) Kit.n(a, "quantity") + " " + Kit.L("porsi") + ", " + Kit.rp(Kit.n(a, "amount"));
            } else if (kind.equals("notif")) { title = "Notifikasi"; text = Kit.s(a, "title"); }
            else {
                title = Kit.s(a, "action"); icon = "info"; tone = "blue";
                for (Object[] x : ACTIONS) if (x[0].equals(title)) { title = (String) x[1]; icon = (String) x[2]; tone = (String) x[3]; }
                text = Kit.s(a, "actor").isEmpty() ? Kit.s(a, "name") : Kit.s(a, "actor");
            }
            int[] col = tone(tone);
            LinearLayout row = Kit.box(p, true);
            row.setPadding(0, Kit.dp(c, 8), 0, Kit.dp(c, 8));
            row.addView(Kit.tile(c, icon, col[0], col[1], 42));
            LinearLayout mid = new LinearLayout(c);
            mid.setOrientation(LinearLayout.VERTICAL);
            mid.setPadding(Kit.dp(c, 12), 0, Kit.dp(c, 8), 0);
            row.addView(mid, new LinearLayout.LayoutParams(0, -2, 1));
            Kit.text(mid, title, 15, R.color.text, true);
            Kit.text(mid, text, 13, R.color.muted, false);
            Kit.text(row, Kit.date(Kit.s(a, "at")), 12, R.color.muted, false);
        }
    }
    static void top(ViewGroup p, JsonArray items) {
        Context c = p.getContext();
        if (items.size() == 0) Kit.text(p, "Belum ada penjualan.", 13, R.color.muted, false);
        double max = 1;
        for (JsonElement e : items) max = Math.max(max, Kit.n(Kit.obj(e), "units"));
        for (int i = 0; i < items.size(); i++) {
            JsonObject t = Kit.obj(items.get(i));
            LinearLayout row = Kit.box(p, true);
            row.setPadding(0, Kit.dp(c, 8), 0, Kit.dp(c, 8));
            Kit.text(row, String.valueOf(i + 1), 13, R.color.muted, true).setPadding(0, 0, Kit.dp(c, 10), 0);
            row.addView(Kit.tile(c, "p:" + Kit.s(t, "emoji"), R.color.soft, R.color.green, 40));
            LinearLayout mid = new LinearLayout(c);
            mid.setOrientation(LinearLayout.VERTICAL);
            mid.setPadding(Kit.dp(c, 12), 0, 0, 0);
            row.addView(mid, new LinearLayout.LayoutParams(0, -2, 1));
            LinearLayout line = Kit.box(mid, true);
            TextView name = Kit.text(line, Kit.s(t, "name") + (t.has("deleted") && t.get("deleted").getAsBoolean() ? " (dihapus)" : ""), 14, R.color.text, true);
            line.removeView(name);
            line.addView(name, new LinearLayout.LayoutParams(0, -2, 1));
            if (t.has("revenue")) Kit.text(line, Kit.rp(Kit.n(t, "revenue")), 14, R.color.text, true);
            Kit.text(mid, (long) Kit.n(t, "units") + " " + Kit.L("porsi"), 12, R.color.muted, false);
            View bar = new View(c);
            bar.setBackground(Kit.shape(c, R.color.green, 4));
            mid.addView(bar, new LinearLayout.LayoutParams((int) (Kit.dp(c, 200) * Kit.n(t, "units") / max), Kit.dp(c, 6)));
        }
    }
    /** Kartu ringkasan keuangan: donat HPP vs laba dan catatan performa. */
    static void finance(ViewGroup parent, JsonObject totals, Double change) {
        Context c = parent.getContext();
        LinearLayout card = Kit.titled(parent, "Ringkasan keuangan", "Omzet, HPP, dan laba periode ini", null);
        double profit = Kit.n(totals, "profit"), cost = Kit.n(totals, "cost"), revenue = Kit.n(totals, "revenue");
        String margin = revenue > 0 ? Kit.pct(Math.round(profit * 1000 / revenue) / 10.0) : "0%";
        DonutView.add(card, new float[]{(float) Math.max(0, profit), (float) Math.max(0, cost)},
                new int[]{Kit.color(c, R.color.green), 0xFFE08026}, Kit.L("Laba bersih"), Kit.rp(profit), margin);
        legend(card, 0xFF7A8FD1, "Omzet", revenue);
        legend(card, 0xFFE08026, "Total HPP", cost);
        legend(card, Kit.color(c, R.color.green), "Laba", profit);
        if (change == null && revenue == 0 && cost == 0) return;
        boolean down = change != null && change < 0;
        LinearLayout note = Kit.box(card, true);
        note.setBackground(Kit.shape(c, down ? R.color.dangerBg : R.color.soft, 14));
        note.setPadding(Kit.dp(c, 14), Kit.dp(c, 12), Kit.dp(c, 14), Kit.dp(c, 12));
        Kit.icon(note, down ? "trenddown" : "trendup", 20, down ? R.color.danger : R.color.green);
        String text = change == null ? Kit.L("Penjualan mulai tercatat pada periode ini.")
                : change > 0 ? "Performa penjualan meningkat " + Kit.pct(change) + " dari periode sebelumnya."
                : change < 0 ? "Performa penjualan turun " + Kit.pct(-change) + " dari periode sebelumnya."
                : "Performa penjualan sama dengan periode sebelumnya.";
        TextView t = Kit.text(note, text, 13, down ? R.color.danger : R.color.green, true);
        t.setPadding(Kit.dp(c, 10), 0, 0, 0);
    }
    private static void legend(ViewGroup p, int color, String label, double value) {
        Context c = p.getContext();
        LinearLayout r = Kit.box(p, true);
        r.setPadding(0, Kit.dp(c, 6), 0, Kit.dp(c, 6));
        View dot = new View(c);
        GradientDrawable g = new GradientDrawable();
        g.setShape(GradientDrawable.OVAL);
        g.setColor(color);
        dot.setBackground(g);
        r.addView(dot, new LinearLayout.LayoutParams(Kit.dp(c, 12), Kit.dp(c, 12)));
        TextView l = Kit.text(r, label, 15, R.color.muted, false);
        l.setPadding(Kit.dp(c, 10), 0, 0, 0);
        r.removeView(l);
        r.addView(l, new LinearLayout.LayoutParams(0, -2, 1));
        Kit.text(r, Kit.rp(value), 15, R.color.text, true);
    }
}
