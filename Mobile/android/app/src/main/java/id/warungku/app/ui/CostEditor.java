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
/** Dua daftar seperti di website: Bahan Baku dan Biaya Tambahan. */
class CostEditor {
    private final LinearLayout bahan, biaya;
    private final Runnable changed;

    CostEditor(ViewGroup parent, Runnable changed) {
        this.changed = changed;
        LinearLayout card = Kit.card(parent, R.color.surface);
        bahan = section(card, "Bahan Baku", "bahan");
        biaya = section(card, "Biaya Tambahan", "biaya");
    }
    private LinearLayout section(LinearLayout card, String title, String kind) {
        LinearLayout head = Kit.box(card, true);
        TextView t = Kit.text(head, title, 16, R.color.text, true);
        head.removeView(t);
        head.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        TextView add = Kit.text(head, "+ Tambah", 14, R.color.green, true);
        LinearLayout rows = Kit.box(card, false);
        add.setOnClickListener(v -> add(new Cost(kind, "", "", 0)));
        return rows;
    }
    void add(Cost c) {
        LinearLayout rows = "bahan".equals(c.kind) ? bahan : biaya;
        Context ctx = rows.getContext();
        LinearLayout row = Kit.box(rows, true);
        row.setTag(c);
        LinearLayout a = new LinearLayout(ctx), b = new LinearLayout(ctx);
        row.addView(a, new LinearLayout.LayoutParams(0, -2, 1));
        row.addView(b, new LinearLayout.LayoutParams(0, -2, 1));
        EditText name = Kit.input(a, "bahan".equals(c.kind) ? "Nama bahan" : "Nama biaya", c.name, Kit.TEXT);
        EditText amount = Kit.input(b, "Rp", c.amount == 0 ? "" : String.valueOf(c.amount), Kit.NUMBER);
        Kit.actionIcon(row, "trash", "Hapus baris", R.color.danger, () -> { rows.removeView(row); changed.run(); });
        name.addTextChangedListener(Kit.watch(s -> c.name = s.trim()));
        amount.addTextChangedListener(Kit.watch(s -> { c.amount = Kit.num(amount); changed.run(); }));
        changed.run();
    }
    List<Cost> costs() {
        List<Cost> list = new ArrayList<>();
        for (LinearLayout rows : new LinearLayout[]{bahan, biaya})
            for (int i = 0; i < rows.getChildCount(); i++) {
                Cost c = (Cost) rows.getChildAt(i).getTag();
                if (!c.name.isEmpty() || c.amount > 0) list.add(c);
            }
        return list;
    }
}
