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
import com.google.gson.reflect.TypeToken;

public class ProductsPage extends Page {
    private static final String[] SORTS = {"newest", "best_selling", "margin_desc", "margin_asc", "name"};
    private RowAdapter<Product> adapter;
    private String query = "";
    private int sort, category;
    private List<Product> all = new ArrayList<>();
    private final List<Integer> categoryIds = new ArrayList<>(Collections.singletonList(0));
    private final Runnable search = this::load;

    @Override void build() {
        boolean admin = Session.isAdmin();
        title(admin ? "Semua Produk" : "Produk");
        subtitle(admin ? "Lihat, ubah, dan hapus produk dari semua toko." : "Kelola produk, bahan, biaya, dan harga jual.");
        EditText input = Kit.input(controls, admin ? "Cari nama produk atau toko..." : "Cari nama produk...", query, Kit.TEXT, "search");
        input.addTextChangedListener(Kit.watch(q -> {
            query = q.trim();
            controls.removeCallbacks(search);
            controls.postDelayed(search, 350); // debounce
        }));
        LinearLayout categories = Kit.box(controls, false);
        if (!admin) Kit.chips(controls, Arrays.asList("Terbaru", "Terlaris", "Margin tinggi", "Margin rendah", "Nama"), sort, i -> { sort = i; load(); });
        adapter = list((h, p) -> {
            h.set("p:" + p.emoji, p.name, (p.User != null ? Kit.L("Pemilik") + ": " + p.User.name + "\n" : "")
                    + "HPP: " + Kit.rp(p.hpp_per_portion) + ", Margin: " + (p.margin_percent == null ? "-" : Kit.pct(p.margin_percent))
                    + (admin ? "" : "\n" + (p.stock > 0 ? Kit.L("Sisa Porsi") + ": " + p.stock : Kit.L("Habis"))), Kit.rp(p.selling_price));
            h.tag(p.category == null ? Kit.L("Tanpa kategori") : p.category.name);
            if (!admin) h.action("plus", "Tambah stok", false, () -> Kit.ask(requireContext(), "Tambah stok", "Jumlah porsi", Kit.NUMBER, n ->
                    send(Api.service.addStock(p.id, Kit.map("quantity", n)), x -> load())));
            h.action("edit", "Ubah", false, () -> open(ProductFormPage.class, "id", p.id));
            h.action("trash", "Hapus", true, () -> Kit.confirm(requireContext(), "Hapus produk",
                    "Hapus \"" + p.name + "\"? Riwayat penjualan tetap tersimpan.", () -> send(Api.service.delete(p.id), x -> load())));
        }, p -> open(ProductPage.class, "id", p.id));
        if (!admin) fab(() -> open(ProductFormPage.class, "id", 0));
        observe("products", (List<Product> x) -> { all = x; filter(); });
        observe("adminProducts", (JsonElement x) -> {
            all = new Gson().fromJson(x, new TypeToken<List<Product>>() {}.getType());
            filter();
        });
        observe("categories", (List<Category> list) -> {
            categories.removeAllViews();
            categoryIds.clear();
            categoryIds.add(0);
            List<String> names = new ArrayList<>(Collections.singletonList("Semua kategori"));
            for (Category c : list) { names.add(c.name); categoryIds.add(c.id); }
            Kit.chips(categories, names, Math.max(0, categoryIds.indexOf(category)), i -> { category = categoryIds.get(i); filter(); });
        });
    }
    @Override void load() {
        if (Session.isAdmin()) vm.load("adminProducts", Api.service.get("api/admin/products?q=" + android.net.Uri.encode(query)));
        else vm.load("products", Api.service.products(query, SORTS[sort]));
        vm.load("categories", Api.service.categories());
    }
    private void filter() {
        List<Product> out = new ArrayList<>();
        for (Product p : all)
            if (category == 0 || (p.category_id != null && p.category_id == category)) out.add(p);
        show(adapter, out, query.isEmpty() && category == 0 ? "Belum ada produk" : "Tidak ada produk yang cocok dengan pencarian.");
    }
}
