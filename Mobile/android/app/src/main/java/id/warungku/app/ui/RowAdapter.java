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
import androidx.recyclerview.widget.RecyclerView;
import java.util.function.BiConsumer;
import java.util.function.Consumer;

/** Adapter RecyclerView (pola ViewHolder) dengan header opsional dan pesan kosong. */
class RowAdapter<T> extends RecyclerView.Adapter<RecyclerView.ViewHolder> {
    static class Holder extends RecyclerView.ViewHolder {
        final View tile;
        final ImageView tileIcon;
        final TextView title, tag, sub, value, value2;
        final LinearLayout actions;
        Runnable onDelete; // dipakai gesture geser untuk hapus
        Holder(View v) {
            super(v);
            tile = v.findViewById(R.id.tile); tileIcon = v.findViewById(R.id.tileIcon);
            title = v.findViewById(R.id.title); tag = v.findViewById(R.id.tag); sub = v.findViewById(R.id.sub);
            value = v.findViewById(R.id.value); value2 = v.findViewById(R.id.value2); actions = v.findViewById(R.id.actions);
        }
        /** icon: "p:bowl" untuk ikon produk, atau nama ikon biasa. */
        void set(String icon, String t, String s, String v) { tone(R.color.soft, R.color.green); icon(icon); title.setText(t); sub.setText(s); value.setText(v); }
        void icon(String name) { tileIcon.setImageResource(Kit.iconRes(itemView.getContext(), name)); }
        void tone(int bg, int fg) {
            tile.setBackground(Kit.shape(itemView.getContext(), bg, 16));
            tileIcon.setColorFilter(Kit.color(itemView.getContext(), fg));
        }
        void tag(String s) {
            tag.setText(s);
            tag.setTextColor(Kit.color(itemView.getContext(), R.color.orange));
            tag.setBackground(Kit.shape(itemView.getContext(), R.color.orangeBg, 8));
            tag.setVisibility(View.VISIBLE);
        }
        void value2(String s) { value2.setText(s); }
        /** Tombol aksi di baris (hapus, ubah, dll) yang selalu terlihat. */
        void action(String icon, String desc, boolean danger, Runnable r) {
            if (icon.equals("trash")) { onDelete = r; return; } // hapus lewat geser, tanpa ikon sampah di baris
            actions.setVisibility(View.VISIBLE);
            Kit.actionIcon(actions, icon, desc, danger ? R.color.danger : R.color.green, r);
        }
        void reset() { onDelete = null; tag.setVisibility(View.GONE); value2.setText(""); actions.removeAllViews(); actions.setVisibility(View.GONE); }
    }
    private static final int HEADER = 0, ITEM = 1, EMPTY = 2;
    private final List<T> items = new ArrayList<>();
    private final BiConsumer<Holder, T> binder;
    private final Consumer<T> click;
    private View header;
    private String empty = "";

    RowAdapter(BiConsumer<Holder, T> binder, Consumer<T> click) { this.binder = binder; this.click = click; }
    void header(View v) { header = v; notifyDataSetChanged(); }
    private String print = "";
    private List<String> keys = new ArrayList<>();
    /** Indeks baris yang hilang bila daftar baru = daftar lama tanpa satu baris; selain itu -1. */
    private static int removedIndex(List<String> old, List<String> now) {
        if (old.size() != now.size() + 1 || now.isEmpty()) return -1;
        int i = 0;
        while (i < now.size() && old.get(i).equals(now.get(i))) i++;
        for (int j = i; j < now.size(); j++) if (!old.get(j + 1).equals(now.get(j))) return -1;
        return i;
    }
    /** Hanya baris yang berubah (tanpa kedip); header dan fokus ketik tidak ikut dibuat ulang. */
    void set(List<T> list, String emptyText) {
        String fp = new Gson().toJson(list) + "|" + emptyText;
        if (fp.equals(print)) return;
        print = fp;
        Gson gson = new Gson();
        List<String> now = new ArrayList<>();
        for (T t : list) now.add(gson.toJson(t));
        int gone = removedIndex(keys, now);
        keys = now;
        int oldN = Math.max(1, items.size());
        items.clear();
        items.addAll(list);
        empty = emptyText;
        if (gone >= 0) { notifyItemRemoved(offset() + gone); return; } // baris terhapus menghilang dengan halus
        int newN = Math.max(1, items.size());
        notifyItemRangeChanged(offset(), Math.min(oldN, newN));
        if (newN > oldN) notifyItemRangeInserted(offset() + oldN, newN - oldN);
        else if (newN < oldN) notifyItemRangeRemoved(offset() + newN, oldN - newN);
    }

    private int offset() { return header == null ? 0 : 1; }
    @Override public int getItemViewType(int i) { return header != null && i == 0 ? HEADER : items.isEmpty() ? EMPTY : ITEM; }
    @NonNull @Override public RecyclerView.ViewHolder onCreateViewHolder(@NonNull ViewGroup p, int type) {
        if (type == HEADER) {
            if (header.getParent() instanceof ViewGroup) ((ViewGroup) header.getParent()).removeView(header);
            header.setLayoutParams(new RecyclerView.LayoutParams(-1, -2));
            return new RecyclerView.ViewHolder(header) {};
        }
        if (type == EMPTY) {
            TextView t = new TextView(p.getContext());
            t.setGravity(Gravity.CENTER);
            t.setPadding(0, Kit.dp(p.getContext(), 40), 0, 0);
            t.setTextColor(Kit.color(p.getContext(), R.color.muted));
            t.setLayoutParams(new RecyclerView.LayoutParams(-1, -2));
            return new RecyclerView.ViewHolder(t) {};
        }
        return new Holder(LayoutInflater.from(p.getContext()).inflate(R.layout.item_row, p, false));
    }
    @Override public void onBindViewHolder(@NonNull RecyclerView.ViewHolder vh, int i) {
        int type = getItemViewType(i);
        if (type == EMPTY) { ((TextView) vh.itemView).setText(Kit.L(empty)); return; }
        if (type == HEADER) return;
        Holder h = (Holder) vh;
        T item = items.get(i - offset());
        h.reset();
        binder.accept(h, item);
        h.itemView.setOnClickListener(v -> click.accept(item));
    }
    @Override public int getItemCount() { return offset() + (items.isEmpty() ? 1 : items.size()); }
}
