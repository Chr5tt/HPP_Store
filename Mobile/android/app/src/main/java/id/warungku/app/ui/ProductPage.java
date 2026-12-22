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
public class ProductPage extends Page {
    @Override void build() {
        scroll();
        title("Detail produk");
        observe("product", this::render);
    }
    @Override void load() { vm.load("product", Api.service.product(argId())); }

    /** Satu catatan riwayat: tanggal, HPP, harga jual, dan lencana margin (seperti tabel di website). */
    private void historyRow(LinearLayout parent, History h, boolean latest) {
        Context c = requireContext();
        Double m = h.margin_percent;
        if (m == null && h.selling_price > 0) m = Math.round((h.selling_price - h.hpp_per_portion) * 1000.0 / h.selling_price) / 10.0;
        LinearLayout row = Kit.box(parent, true);
        row.setBackground(Kit.shape(c, R.color.panel, 16));
        row.setPadding(Kit.dp(c, 12), Kit.dp(c, 12), Kit.dp(c, 12), Kit.dp(c, 12));
        ((LinearLayout.LayoutParams) row.getLayoutParams()).topMargin = Kit.dp(c, 10);
        row.addView(Kit.tile(c, "clock", latest ? R.color.green : R.color.soft, latest ? R.color.white : R.color.green, 40));
        LinearLayout info = new LinearLayout(c);
        info.setOrientation(LinearLayout.VERTICAL);
        info.setPadding(Kit.dp(c, 12), 0, Kit.dp(c, 8), 0);
        row.addView(info, new LinearLayout.LayoutParams(0, -2, 1));
        Kit.text(info, Kit.date(h.created_at) + (latest ? "  ·  " + Kit.L("Terbaru") : ""), 14, R.color.text, true);
        Kit.small(info, "HPP " + Kit.rp(h.hpp_per_portion) + "  ·  " + Kit.L("Harga jual") + " " + Kit.rp(h.selling_price));
        TextView b = Kit.badge(row, m == null ? "-" : Kit.pct(m), Hpp.level(m));
        b.setTextSize(12);
        b.setPadding(Kit.dp(c, 10), Kit.dp(c, 4), Kit.dp(c, 10), Kit.dp(c, 4));
    }

    private void render(Product p) {
        Context c = requireContext();
        body.removeAllViews();
        LinearLayout head = Kit.card(body, R.color.surface);
        LinearLayout top = Kit.box(head, true);
        top.addView(Kit.tile(c, "p:" + p.emoji, R.color.soft, R.color.green, 64));
        LinearLayout mid = new LinearLayout(c);
        mid.setOrientation(LinearLayout.VERTICAL);
        mid.setPadding(Kit.dp(c, 14), 0, 0, 0);
        top.addView(mid, new LinearLayout.LayoutParams(0, -2, 1));
        Kit.text(mid, p.name, 22, R.color.text, true);
        Kit.badge(mid, p.category == null ? Kit.L("Tanpa kategori") : p.category.name, "fair");
        if (p.User != null) Kit.small(mid, Kit.L("Pemilik toko:") + " " + p.User.name);

        LinearLayout stats = Kit.card(body, R.color.surface);
        Kit.pair(stats, "Harga jual", Kit.rp(p.selling_price));
        Kit.pair(stats, "HPP per porsi", Kit.rp(p.hpp_per_portion));
        Kit.pair(stats, "Laba per porsi", Kit.rp(p.profit_per_portion));
        LinearLayout m = Kit.box(stats, true);
        TextView l = Kit.text(m, "Margin", 14, R.color.muted, false);
        m.removeView(l);
        m.addView(l, new LinearLayout.LayoutParams(0, -2, 1));
        Kit.badge(m, Kit.marginText(p.margin_percent), Hpp.level(p.margin_percent));
        Kit.pair(stats, "Sisa Porsi", p.stock + " " + Kit.L("porsi"));

        if (!Session.isAdmin()) {
            LinearLayout sale = Kit.card(body, R.color.panel);
            Kit.heading(sale, "Catat penjualan");
            Kit.small(sale, "Harga jual dan HPP saat ini disimpan bersama transaksi.");
            Kit.button(sale, "Catat penjualan", 0, "receipt", () -> Kit.ask(requireContext(), "Catat penjualan", "Jumlah porsi", Kit.NUMBER, q ->
                    send(Api.service.sell(p.id, Kit.map("quantity", q)), x -> { Kit.toast(requireContext(), "Penjualan dicatat."); load(); })));
            Kit.button(sale, "Tambah stok", 4, "plus", () -> Kit.ask(requireContext(), "Tambah stok", "Jumlah porsi", Kit.NUMBER, q ->
                    send(Api.service.addStock(p.id, Kit.map("quantity", q)), x -> load())));
        }
        Kit.button(body, "Edit Produk", 4, "edit", () -> open(ProductFormPage.class, "id", p.id));
        Kit.button(body, "Hapus", 5, "trash", () -> Kit.confirm(requireContext(), "Hapus produk",
                "Hapus \"" + p.name + "\"? Riwayat penjualan tetap tersimpan.", () -> send(Api.service.delete(p.id), x -> close("Produk dihapus."))));

        LinearLayout costs = Kit.card(body, R.color.surface);
        Kit.heading(costs, "Komponen biaya produksi");
        if (p.items == null || p.items.isEmpty()) Kit.small(costs, "Belum ada komponen.");
        else for (Cost cost : p.items) Kit.pair(costs, cost.name + " (" + Kit.L("bahan".equals(cost.kind) ? "Bahan" : "Biaya") + ")", Kit.rp(cost.amount));
        LinearLayout history = Kit.card(body, R.color.surface);
        Kit.heading(history, "Riwayat perubahan HPP");
        Kit.small(history, "Catatan setiap perubahan HPP, harga jual, dan margin produk.");
        if (p.history == null || p.history.isEmpty()) Kit.small(history, "Belum ada riwayat.");
        else {
            boolean first = true;
            for (History h : p.history) { historyRow(history, h, first); first = false; }
        }
    }
}
