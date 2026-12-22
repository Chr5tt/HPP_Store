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
import android.app.Dialog;

public class ProductFormPage extends Page {
    private String icon = "bowl";
    @Override boolean live() { return false; }

    @Override void build() {
        scroll();
        int id = argId();
        title(id == 0 ? "Produk Baru" : "Edit Produk");
        // kategori dulu, baru produk, agar pilihan tidak tertimpa kosong
        send(Api.service.categories(), categories -> {
            if (id == 0) form(categories, null);
            else send(Api.service.product(id), p -> form(categories, p));
        });
    }
    private void form(List<Category> categories, @Nullable Product old) {
        Context c = requireContext();
        if (old != null) icon = old.emoji;
        LinearLayout info = Kit.card(body, R.color.surface);
        Kit.heading(info, "Informasi produk");
        EditText name = Kit.input(info, "Nama produk", old == null ? "" : old.name, Kit.TEXT, "tag");
        LinearLayout iconRow = Kit.box(info, true);
        iconRow.setPadding(0, Kit.dp(c, 12), 0, Kit.dp(c, 4));
        FrameLayout[] tile = {Kit.tile(c, "p:" + icon, R.color.soft, R.color.green, 56)};
        iconRow.addView(tile[0]);
        TextView pick = Kit.text(iconRow, "Pilih ikon produk", 15, R.color.green, true);
        pick.setPadding(Kit.dp(c, 12), 0, 0, 0);
        pick.setOnClickListener(v -> pickIcon(key -> {
            icon = key;
            iconRow.removeView(tile[0]);
            tile[0] = Kit.tile(c, "p:" + key, R.color.soft, R.color.green, 56);
            iconRow.addView(tile[0], 0);
        }));
        List<String> names = new ArrayList<>(Collections.singletonList(Kit.L("Tanpa kategori")));
        int selected = 0;
        for (Category cat : categories) {
            names.add(cat.name);
            if (old != null && cat.id.equals(old.category_id)) selected = names.size() - 1;
        }
        Spinner category = Kit.select(info, "Kategori", names, selected);

        LinearLayout price = Kit.card(body, R.color.surface);
        EditText portions = Kit.stepper(price, "Jumlah Porsi", old == null ? "1" : String.valueOf(old.portions));
        EditText sell = Kit.input(price, "Harga jual per porsi (Rp)", old == null ? "" : String.valueOf(old.selling_price), Kit.NUMBER, "wallet");
        EditText target = Kit.input(price, "Target margin (%)", "50", Kit.NUMBER);
        LinearLayout summary = Kit.box(body, false);
        CostEditor[] editor = new CostEditor[1];
        Runnable update = () -> {
            if (editor[0] == null) return;
            summary.removeAllViews();
            double t = Kit.num(target);
            Kit.hppSummary(summary, Hpp.calc(Math.max(1, Kit.num(portions)), editor[0].costs(), Kit.num(sell), t), t,
                    suggested -> sell.setText(String.valueOf(suggested)));
        };
        editor[0] = new CostEditor(body, update);
        body.removeView(summary); // ringkasan tampil setelah daftar biaya
        body.addView(summary);
        if (old != null && old.items != null) for (Cost cost : old.items) editor[0].add(cost);
        else { editor[0].add(new Cost("bahan", "", "", 0)); }
        for (EditText e : new EditText[]{portions, sell, target}) e.addTextChangedListener(Kit.watch(s -> update.run()));
        update.run();
        Kit.button(body, "Simpan Produk", 0, "check", () -> {
            ProductBody b = new ProductBody();
            b.name = Kit.str(name);
            b.emoji = icon;
            int index = category.getSelectedItemPosition();
            b.category_id = index == 0 ? null : categories.get(index - 1).id;
            b.portions = (int) Math.min(Integer.MAX_VALUE, Kit.num(portions));
            b.selling_price = Kit.num(sell);
            b.target_margin = Kit.num(target);
            b.items = editor[0].costs();
            send(old == null ? Api.service.create(b) : Api.service.update(old.id, b), x -> close("Produk tersimpan."));
        });
    }
    /** Pemilih ikon berkelompok, sama dengan website. */
    private void pickIcon(java.util.function.Consumer<String> chosen) {
        Context c = requireContext();
        ScrollView scroll = new ScrollView(c);
        LinearLayout col = new LinearLayout(c);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setPadding(Kit.dp(c, 16), 0, Kit.dp(c, 16), 0);
        scroll.addView(col);
        Dialog[] dialog = new Dialog[1];
        for (String[] group : IconCatalog.GROUPS) {
            Kit.text(col, group[0], 14, R.color.muted, true).setPadding(0, Kit.dp(c, 12), 0, Kit.dp(c, 4));
            GridLayout grid = new GridLayout(c);
            grid.setColumnCount(5);
            for (int i = 1; i < group.length; i += 2) {
                String key = group[i];
                FrameLayout t = Kit.tile(c, "p:" + key, key.equals(icon) ? R.color.green : R.color.soft, key.equals(icon) ? R.color.onGreen : R.color.green, 52);
                t.setContentDescription(group[i + 1]);
                t.setOnClickListener(v -> { chosen.accept(key); dialog[0].dismiss(); });
                GridLayout.LayoutParams lp = new GridLayout.LayoutParams();
                lp.setMargins(Kit.dp(c, 4), Kit.dp(c, 4), Kit.dp(c, 4), Kit.dp(c, 4));
                grid.addView(t, lp);
            }
            col.addView(grid);
        }
        scroll.setLayoutParams(new LinearLayout.LayoutParams(-1, Kit.dp(c, 380)));
        dialog[0] = Kit.sheet(c, "box", false, "Pilih ikon produk", null, scroll, "Batal", null, true, null, null);
    }
}
