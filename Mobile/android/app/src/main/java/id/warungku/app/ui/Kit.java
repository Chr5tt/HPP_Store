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
import android.app.Activity;
import android.app.Dialog;
import android.content.ContextWrapper;
import android.view.animation.OvershootInterpolator;
import android.content.ClipData;
import android.graphics.drawable.ColorDrawable;
import android.content.ClipboardManager;
import android.content.res.ColorStateList;
import android.graphics.Typeface;
import android.text.Editable;
import android.text.TextWatcher;
import android.util.TypedValue;
import androidx.core.content.ContextCompat;
import com.google.android.material.button.MaterialButton;
import com.google.android.material.card.MaterialCardView;
import com.google.android.material.chip.Chip;
import com.google.android.material.chip.ChipGroup;
import com.google.android.material.dialog.MaterialAlertDialogBuilder;
import com.google.android.material.materialswitch.MaterialSwitch;
import com.google.android.material.textfield.TextInputEditText;
import com.google.android.material.textfield.TextInputLayout;
import java.text.NumberFormat;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.function.Consumer;
import java.util.function.IntConsumer;

/** Komponen UI bersama: ikon vektor (sama dengan website), kartu, tombol, badge, ringkasan HPP. */
final class Kit {
    static final Locale ID = new Locale("id", "ID");
    static String L(String s) { return Lang.t(s); }
    static String rp(double n) { return "Rp " + NumberFormat.getIntegerInstance(ID).format(Math.round(n)); }
    static String pct(double n) {
        return (n == Math.rint(n) ? String.valueOf((long) n) : String.valueOf(n).replace('.', ',')) + "%";
    }
    static String date(String iso) {
        if (iso == null || iso.isEmpty()) return "-";
        return DateTimeFormatter.ofPattern("d MMM, HH:mm", "en".equals(Session.lang()) ? Locale.US : ID).withZone(ZoneId.systemDefault()).format(Instant.parse(iso));
    }
    static int tz() { return TimeZone.getDefault().getOffset(System.currentTimeMillis()) / 60000; }
    static int dp(Context c, int n) { return Math.round(n * c.getResources().getDisplayMetrics().density); }
    static int color(Context c, int res) { return ContextCompat.getColor(c, res); }

    // ---------- ikon ----------
    /** "box" = ikon antarmuka; "p:bowl" = ikon produk (sama dengan website). */
    static int iconRes(Context c, String name) {
        String n = name.startsWith("p:") ? "ic_p_" + name.substring(2) : "ic_" + name.replace('-', '_').toLowerCase();
        int id = c.getResources().getIdentifier(n, "drawable", c.getPackageName());
        return id == 0 ? R.drawable.ic_box : id;
    }
    static ImageView iconView(Context c, String name, int size, int colorRes) {
        ImageView v = new ImageView(c);
        v.setImageResource(iconRes(c, name));
        v.setColorFilter(color(c, colorRes));
        v.setLayoutParams(new LinearLayout.LayoutParams(dp(c, size), dp(c, size)));
        v.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        return v;
    }
    static ImageView icon(ViewGroup p, String name, int size, int colorRes) {
        ImageView v = iconView(p.getContext(), name, size, colorRes);
        p.addView(v);
        return v;
    }
    static GradientDrawable shape(Context c, int bgRes, int radiusDp) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(color(c, bgRes));
        g.setCornerRadius(dp(c, radiusDp));
        return g;
    }
    /** Kotak berwarna berisi ikon (dipakai di ringkasan, menu, aktivitas). */
    static FrameLayout tile(Context c, String icon, int bgRes, int fgRes, int size) {
        FrameLayout f = new FrameLayout(c);
        f.setBackground(shape(c, bgRes, 14));
        ImageView i = iconView(c, icon, size * 5 / 9, fgRes);
        f.addView(i, new FrameLayout.LayoutParams(dp(c, size * 5 / 9), dp(c, size * 5 / 9), Gravity.CENTER));
        f.setLayoutParams(new LinearLayout.LayoutParams(dp(c, size), dp(c, size)));
        return f;
    }
    /** Tombol ikon (hapus, ubah, dll). Selalu terlihat. */
    static ImageView actionIcon(ViewGroup p, String icon, String desc, int colorRes, Runnable click) {
        Context c = p.getContext();
        ImageView v = iconView(c, icon, 40, colorRes);
        v.setPadding(dp(c, 9), dp(c, 9), dp(c, 9), dp(c, 9));
        TypedValue tv = new TypedValue();
        c.getTheme().resolveAttribute(android.R.attr.selectableItemBackgroundBorderless, tv, true);
        v.setBackgroundResource(tv.resourceId);
        v.setContentDescription(L(desc));
        v.setOnClickListener(x -> click.run());
        p.addView(v);
        return v;
    }

    // ---------- teks dan tata letak ----------
    static TextView text(ViewGroup parent, String s, int sp, int colorRes, boolean bold) {
        Context c = parent.getContext();
        TextView t = new TextView(c);
        t.setText(L(s));
        t.setTextSize(sp);
        t.setTextColor(color(c, colorRes));
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setPadding(0, dp(c, 3), 0, dp(c, 3));
        parent.addView(t);
        return t;
    }
    static void heading(ViewGroup p, String s) { text(p, s, 17, R.color.text, true); }
    static TextView small(ViewGroup p, String s) { return text(p, s, 12, R.color.muted, false); }
    static LinearLayout box(ViewGroup parent, boolean horizontal) {
        LinearLayout l = new LinearLayout(parent.getContext());
        l.setOrientation(horizontal ? LinearLayout.HORIZONTAL : LinearLayout.VERTICAL);
        if (horizontal) l.setGravity(Gravity.CENTER_VERTICAL);
        parent.addView(l, new LinearLayout.LayoutParams(-1, -2));
        return l;
    }
    static LinearLayout card(ViewGroup parent, int colorRes) {
        Context c = parent.getContext();
        MaterialCardView card = new MaterialCardView(c);
        card.setRadius(dp(c, 20));
        card.setStrokeColor(color(c, R.color.line));
        card.setStrokeWidth(dp(c, 1));
        card.setCardBackgroundColor(color(c, colorRes));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.setMargins(0, dp(c, 8), 0, dp(c, 8));
        parent.addView(card, lp);
        LinearLayout inner = new LinearLayout(c);
        inner.setOrientation(LinearLayout.VERTICAL);
        inner.setPadding(dp(c, 18), dp(c, 16), dp(c, 18), dp(c, 16));
        card.addView(inner);
        return inner;
    }
    /** Judul kartu dengan tautan "Lihat Semua" di kanan. */
    static LinearLayout titled(ViewGroup parent, String title, String subtitle, Runnable seeAll) {
        LinearLayout c = card(parent, R.color.surface);
        LinearLayout head = box(c, true);
        LinearLayout t = new LinearLayout(parent.getContext());
        t.setOrientation(LinearLayout.VERTICAL);
        head.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        text(t, title, 17, R.color.text, true);
        if (subtitle != null) small(t, subtitle);
        head.setPadding(0, 0, 0, dp(parent.getContext(), 8));
        if (seeAll != null) {
            TextView s = text(head, "Lihat Semua", 13, R.color.green, true);
            s.setOnClickListener(v -> seeAll.run());
        }
        return c;
    }
    static TextView pair(ViewGroup p, String label, String value) {
        LinearLayout r = box(p, true);
        r.setPadding(0, dp(p.getContext(), 6), 0, dp(p.getContext(), 6));
        TextView l = text(r, label, 14, R.color.muted, false);
        r.removeView(l);
        r.addView(l, new LinearLayout.LayoutParams(0, -2, 1));
        TextView v = text(r, value, 15, R.color.text, true);
        v.setGravity(Gravity.END);
        return v;
    }
    static void divider(ViewGroup p) {
        View v = new View(p.getContext());
        v.setBackgroundColor(color(p.getContext(), R.color.line));
        p.addView(v, new LinearLayout.LayoutParams(-1, dp(p.getContext(), 1)));
    }
    static TextView badge(ViewGroup p, String s, String level) {
        Context c = p.getContext();
        int bg = R.color.soft, fg = R.color.green;
        if (level.equals("fair")) { bg = R.color.orangeBg; fg = R.color.orange; }
        else if (level.equals("low") || level.equals("loss")) { bg = R.color.dangerBg; fg = R.color.danger; }
        else if (level.equals("unknown")) { bg = R.color.line; fg = R.color.muted; }
        TextView t = new TextView(c);
        t.setText(s);
        t.setTextSize(13);
        t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setTextColor(color(c, fg));
        t.setBackground(shape(c, bg, 16));
        t.setPadding(dp(c, 14), dp(c, 5), dp(c, 14), dp(c, 5));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
        if (p instanceof LinearLayout && ((LinearLayout) p).getOrientation() == LinearLayout.VERTICAL) {
            lp.gravity = (((LinearLayout) p).getGravity() & Gravity.HORIZONTAL_GRAVITY_MASK) == Gravity.CENTER_HORIZONTAL ? Gravity.CENTER_HORIZONTAL : Gravity.START;
            lp.topMargin = dp(c, 6);
        }
        p.addView(t, lp);
        return t;
    }
    static String marginText(Double m) {
        String lv = Hpp.level(m);
        return m == null ? "-" : pct(m) + " · " + (lv.equals("good") ? "Good" : lv.equals("fair") ? "Fair" : lv.equals("low") ? "Low" : "Loss");
    }
    static Double change(double cur, double prev) {
        if (prev == 0) return cur == 0 ? Double.valueOf(0) : null;
        return Math.round((cur - prev) * 1000 / prev) / 10.0;
    }
    /** Perubahan persen dengan panah naik/turun (null = baru). */
    static void delta(ViewGroup p, Double v) {
        LinearLayout r = box(p, true);
        boolean down = v != null && v < 0, flat = v != null && v == 0;
        int col = down ? R.color.danger : flat ? R.color.muted : R.color.green;
        if (!flat) icon(r, down ? "trenddown" : "trendup", 14, col);
        TextView t = text(r, v == null ? "baru" : (v > 0 ? "+" : "") + String.valueOf(v).replace(".0", "").replace('.', ',') + "%", 12, col, true);
        t.setPadding(dp(p.getContext(), 3), 0, 0, 0);
    }
    static void stat(ViewGroup p, String label, String value, int bg) {
        LinearLayout c = card(p, bg);
        text(c, label, 13, R.color.muted, false);
        text(c, value, 22, R.color.text, true);
    }
    /** Ringkasan HPP: sama dengan komponen HppSummary di website. */
    static void hppSummary(ViewGroup p, Hpp.Result r, double target, Consumer<Long> use) {
        LinearLayout c = card(p, R.color.panel);
        text(c, L("Ringkasan HPP").toUpperCase(), 12, R.color.muted, true);
        pair(c, "Total bahan", rp(r.totalBahan));
        pair(c, "Total biaya", rp(r.totalBiaya));
        divider(c);
        text(c, L("HPP total").toUpperCase(), 12, R.color.muted, true).setPadding(0, dp(p.getContext(), 10), 0, 0);
        text(c, rp(r.total), 30, R.color.text, true);
        pair(c, "HPP per porsi", rp(r.perPortion)).setTextSize(17);
        pair(c, "Laba per porsi", rp(r.profit));
        LinearLayout m = box(c, true);
        TextView l = text(m, "Margin", 14, R.color.muted, false);
        m.removeView(l);
        m.addView(l, new LinearLayout.LayoutParams(0, -2, 1));
        badge(m, marginText(r.margin), Hpp.level(r.margin));
        LinearLayout s = box(c, true);
        s.setPadding(0, dp(p.getContext(), 8), 0, 0);
        LinearLayout lab = new LinearLayout(p.getContext());
        lab.setOrientation(LinearLayout.VERTICAL);
        s.addView(lab, new LinearLayout.LayoutParams(0, -2, 1));
        text(lab, "Saran harga jual", 14, R.color.muted, false);
        small(lab, L("margin {n}%").replace("{n}", pct(target).replace("%", "")));
        TextView price = text(s, rp(r.suggested), 18, R.color.green, true);
        if (use != null && r.suggested > 0) {
            TextView u = text(s, "Pakai", 14, R.color.green, true);
            u.setPadding(dp(p.getContext(), 10), 0, 0, 0);
            u.setOnClickListener(v -> use.accept(r.suggested));
        }
    }

    // ---------- tombol dan isian ----------
    /** style: 0 = utama, 1 = garis, 2 = bahaya (garis), 3 = keluar (merah penuh), 4 = isi hijau muda, 5 = isi merah muda */
    static MaterialButton button(ViewGroup p, String label, int style, Runnable click) { return button(p, label, style, null, click); }
    static MaterialButton button(ViewGroup p, String label, int style, String icon, Runnable click) {
        Context c = p.getContext();
        boolean filled = style == 0 || style == 3 || style == 4 || style == 5;
        MaterialButton b = filled ? new MaterialButton(c)
                : new MaterialButton(c, null, com.google.android.material.R.attr.materialButtonOutlinedStyle);
        b.setText(L(label));
        b.setMinHeight(dp(c, 54));
        b.setCornerRadius(dp(c, 16));
        int fg = style == 3 ? R.color.white : (style == 2 || style == 5) ? R.color.danger : (style == 1 || style == 4) ? R.color.green : R.color.onGreen;
        if (style == 3) b.setBackgroundTintList(ColorStateList.valueOf(color(c, R.color.redBtn)));
        if (style == 4) b.setBackgroundTintList(ColorStateList.valueOf(color(c, R.color.greenBg)));
        if (style == 5) b.setBackgroundTintList(ColorStateList.valueOf(color(c, R.color.dangerBg)));
        if (style == 4 || style == 5) { b.setElevation(0); b.setStateListAnimator(null); }
        if (style != 0) b.setTextColor(color(c, fg));
        if (icon != null && (style == 2 || style == 3 || style == 5)) { // ikon hanya untuk tombol hapus/keluar agar tampilan tidak ramai
            b.setIcon(c.getDrawable(iconRes(c, icon)));
            b.setIconTint(ColorStateList.valueOf(color(c, fg)));
            b.setIconGravity(MaterialButton.ICON_GRAVITY_TEXT_START); // ikon + teks sama-sama di tengah tombol
            b.setIconPadding(dp(c, 8));
        }
        b.setOnClickListener(v -> {
            if (Session.flag("click_sound", false)) v.playSoundEffect(SoundEffectConstants.CLICK);
            click.run();
        });
        b.setSoundEffectsEnabled(false);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.topMargin = dp(c, 12);
        p.addView(b, lp);
        return b;
    }
    static EditText input(ViewGroup p, String hint, String value, int type) { return input(p, hint, value, type, null); }
    static EditText input(ViewGroup p, String hint, String value, int type, String icon) {
        Context c = p.getContext();
        TextInputLayout l = new TextInputLayout(c, null, com.google.android.material.R.attr.textInputOutlinedStyle);
        l.setBoxBackgroundMode(TextInputLayout.BOX_BACKGROUND_OUTLINE);
        float r = dp(c, 16);
        l.setBoxCornerRadii(r, r, r, r);
        l.setBoxStrokeColor(color(c, R.color.green));
        l.setHint(L(hint));
        TextInputEditText e = new TextInputEditText(l.getContext());
        e.setInputType(type);
        e.setText(value == null ? "" : value);
        e.setPadding(dp(c, 16), dp(c, 16), dp(c, 16), dp(c, 16));
        l.addView(e);
        if ("search".equals(icon)) l.setStartIconDrawable(iconRes(c, icon));
        if ((type & InputType.TYPE_TEXT_VARIATION_PASSWORD) == InputType.TYPE_TEXT_VARIATION_PASSWORD)
            l.setEndIconMode(TextInputLayout.END_ICON_PASSWORD_TOGGLE);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.topMargin = dp(c, 12);
        p.addView(l, lp);
        return e;
    }
    static final int TEXT = InputType.TYPE_CLASS_TEXT;
    static final int PASSWORD = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD;
    static final int EMAIL = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS;
    static final int NUMBER = InputType.TYPE_CLASS_NUMBER;
    static String str(TextView v) { return v.getText().toString().trim(); }
    static long num(TextView v) { try { return Long.parseLong(str(v)); } catch (NumberFormatException e) { return 0; } }

    /** Isian jumlah dengan tombol - dan +. */
    static EditText stepper(ViewGroup p, String label, String value) {
        Context c = p.getContext();
        LinearLayout r = box(p, true);
        r.setPadding(0, dp(c, 10), 0, dp(c, 4));
        TextView l = text(r, label, 15, R.color.text, true);
        r.removeView(l);
        r.addView(l, new LinearLayout.LayoutParams(0, -2, 1));
        EditText e = new EditText(c);
        e.setInputType(NUMBER);
        e.setText(value);
        e.setGravity(Gravity.CENTER);
        e.setTextColor(color(c, R.color.text));
        ImageView minus = actionIcon(r, "minus", "Kurangi", R.color.green, () -> e.setText(String.valueOf(Math.max(1, num(e) - 1))));
        r.addView(e, new LinearLayout.LayoutParams(dp(c, 64), -2));
        actionIcon(r, "plus", "Tambah", R.color.green, () -> e.setText(String.valueOf(num(e) + 1)));
        r.removeView(minus);
        r.addView(minus, r.indexOfChild(e));
        return e;
    }
    static Spinner select(ViewGroup p, String label, List<String> items, int selected) {
        Context c = p.getContext();
        if (!label.isEmpty()) small(p, label).setPadding(0, dp(c, 10), 0, dp(c, 4));
        MaterialCardView box = new MaterialCardView(c);
        box.setRadius(dp(c, 16));
        box.setStrokeColor(color(c, R.color.line));
        box.setStrokeWidth(dp(c, 1));
        box.setCardBackgroundColor(color(c, R.color.surface));
        Spinner s = new Spinner(c);
        s.setAdapter(new ArrayAdapter<>(c, android.R.layout.simple_spinner_dropdown_item, items));
        if (selected >= 0 && selected < items.size()) s.setSelection(selected);
        s.setMinimumHeight(dp(c, 52));
        s.setPadding(dp(c, 8), 0, dp(c, 8), 0);
        box.addView(s);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.topMargin = dp(c, 4);
        p.addView(box, lp);
        s.setTag(box);
        return s;
    }
    /** Aktif/nonaktifkan pilihan beserta kotaknya. */
    static void enable(Spinner s, boolean on) {
        s.setEnabled(on);
        ((View) s.getTag()).setAlpha(on ? 1f : .45f);
    }
    /** Lingkaran berisi huruf pertama dari nama. */
    static TextView avatar(Context c, String name, int size, int bgRes, int fgRes) {
        StringBuilder b = new StringBuilder();
        for (String w : name.trim().split("\\s+")) if (!w.isEmpty() && b.length() < 2) b.append(Character.toUpperCase(w.charAt(0)));
        TextView t = new TextView(c);
        t.setText(b.length() == 0 ? "?" : b.toString());
        t.setGravity(Gravity.CENTER);
        t.setTextSize(size * .36f);
        t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setTextColor(color(c, fgRes));
        GradientDrawable g = new GradientDrawable();
        g.setShape(GradientDrawable.OVAL);
        g.setColor(color(c, bgRes));
        t.setBackground(g);
        t.setLayoutParams(new LinearLayout.LayoutParams(dp(c, size), dp(c, size)));
        return t;
    }
    static void dot(ViewGroup p, int color) {
        Context c = p.getContext();
        View v = new View(c);
        GradientDrawable g = new GradientDrawable();
        g.setShape(GradientDrawable.OVAL);
        g.setColor(color);
        v.setBackground(g);
        p.addView(v, new LinearLayout.LayoutParams(dp(c, 10), dp(c, 10)));
    }
    static void chips(ViewGroup p, List<String> labels, int selected, IntConsumer pick) {
        Context c = p.getContext();
        HorizontalScrollView scroll = new HorizontalScrollView(c);
        scroll.setHorizontalScrollBarEnabled(false);
        ChipGroup group = new ChipGroup(c);
        group.setSingleLine(true);
        group.setSingleSelection(true);
        group.setSelectionRequired(true);
        for (int i = 0; i < labels.size(); i++) {
            final int index = i;
            Chip chip = new Chip(c);
            chip.setId(View.generateViewId());
            chip.setText(L(labels.get(i)));
            chip.setCheckable(true);
            chip.setChipBackgroundColor(new ColorStateList(new int[][]{{android.R.attr.state_checked}, {}},
                    new int[]{color(c, R.color.green), color(c, R.color.surface)}));
            chip.setTextColor(new ColorStateList(new int[][]{{android.R.attr.state_checked}, {}},
                    new int[]{color(c, R.color.onGreen), color(c, R.color.text)}));
            chip.setCheckedIconVisible(false);
            group.addView(chip);
            if (i == selected) group.check(chip.getId());
            chip.setOnClickListener(v -> pick.accept(index));
        }
        scroll.addView(group);
        p.addView(scroll, new LinearLayout.LayoutParams(-1, -2));
    }
    static void menu(ViewGroup p, String icon, String label, Runnable click) {
        LinearLayout c = card(p, R.color.surface);
        LinearLayout r = box(c, true);
        r.addView(tile(p.getContext(), icon, R.color.soft, R.color.green, 40));
        TextView t = text(r, label, 15, R.color.text, false);
        t.setPadding(dp(p.getContext(), 12), 0, 0, 0);
        r.removeView(t);
        r.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        icon(r, "chevron_right", 20, R.color.muted);
        ((View) c.getParent()).setOnClickListener(v -> click.run());
    }
    /** Kotak menu berisi beberapa baris (satu kotak, dipisah garis tipis). Pakai bersama menuItem(). */
    static LinearLayout menuGroup(ViewGroup p, int bgRes) {
        LinearLayout c = card(p, bgRes);
        int h = dp(p.getContext(), 18);
        c.setPadding(h, dp(p.getContext(), 6), h, dp(p.getContext(), 6));
        return c;
    }
    /** Satu baris menu di dalam menuGroup(). danger = tampil merah (mis. Keluar). */
    static void menuItem(LinearLayout group, String icon, String label, boolean divider, boolean danger, Runnable click) {
        Context c = group.getContext();
        if (divider) divider(group);
        LinearLayout r = box(group, true);
        r.setPadding(0, dp(c, 10), 0, dp(c, 10));
        r.addView(tile(c, icon, danger ? R.color.white : R.color.soft, danger ? R.color.danger : R.color.green, 40));
        TextView t = text(r, label, 15, danger ? R.color.danger : R.color.text, danger);
        t.setPadding(dp(c, 12), 0, 0, 0);
        r.removeView(t);
        r.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        icon(r, "chevron_right", 20, danger ? R.color.danger : R.color.muted);
        TypedValue tv = new TypedValue();
        c.getTheme().resolveAttribute(android.R.attr.selectableItemBackground, tv, true);
        r.setBackgroundResource(tv.resourceId);
        r.setOnClickListener(v -> click.run());
    }
    static void toggle(ViewGroup p, String label, boolean on, Consumer<Boolean> changed) {
        MaterialSwitch s = new MaterialSwitch(p.getContext());
        s.setText(L(label));
        s.setChecked(on);
        s.setMinHeight(dp(p.getContext(), 52));
        s.setOnCheckedChangeListener((v, x) -> changed.accept(x));
        p.addView(s, new LinearLayout.LayoutParams(-1, -2));
    }
    static TextWatcher watch(Consumer<String> f) {
        return new TextWatcher() {
            public void beforeTextChanged(CharSequence s, int a, int b, int c) {}
            public void onTextChanged(CharSequence s, int a, int b, int c) {}
            public void afterTextChanged(Editable s) { f.accept(s.toString()); }
        };
    }
    // ---------- dialog ----------
    // ---------- popup pemberitahuan (animasi) ----------
    private static View popup;
    private static int popups;
    private static String pendingMsg;
    private static int pendingType;
    static int popupCount() { return popups; }

    /** Pesan singkat: jenis (berhasil / gagal / info) ditebak dari isi pesan. */
    static void toast(Context c, String m) { pop(c, m, guess(m)); }
    static void fail(Context c, String m) { pop(c, m, 1); }
    /** Tampilkan setelah halaman berikutnya muncul (dipakai saat halaman ini ditutup). */
    static void later(String m) { pendingMsg = m; pendingType = guess(m); popups++; }
    static void flushPending(Activity a) {
        if (pendingMsg == null) return;
        String m = pendingMsg;
        int t = pendingType;
        pendingMsg = null;
        a.getWindow().getDecorView().post(() -> pop(a, m, t));
    }
    /** 0 = berhasil, 1 = gagal, 2 = info */
    static int guess(String m) {
        String s = m == null ? "" : m.toLowerCase();
        for (String k : new String[]{"gagal", "tidak ", "harus", "melebihi", "ketik", "pilih", "konfirmasi", "terlalu", "kesalahan", "salah", "berakhir", "belum"})
            if (s.contains(k)) return 1;
        for (String k : new String[]{"dicatat", "disimpan", "tersimpan", "diganti", "ditambah", "tersalin", "berhasil", "dibuat", "diperbarui", "dikirim", "terkirim", "diubah", "dikembalikan", "diaktifkan", "dinonaktifkan", "dihapus", "ditandai"})
            if (s.contains(k)) return 0;
        return 2;
    }
    private static Activity activityOf(Context c) {
        while (c instanceof ContextWrapper) {
            if (c instanceof Activity) return (Activity) c;
            c = ((ContextWrapper) c).getBaseContext();
        }
        return null;
    }
    static void pop(Context c, String raw, int type) {
        Activity a = activityOf(c);
        ViewGroup root = a == null ? null : a.findViewById(android.R.id.content);
        if (a == null || root == null) { Toast.makeText(c, L(raw), Toast.LENGTH_LONG).show(); return; }
        popups++;
        if (a.isFinishing() || a.isDestroyed()) { pendingMsg = raw; pendingType = type; return; }
        if (popup != null && popup.getParent() instanceof ViewGroup) ((ViewGroup) popup.getParent()).removeView(popup);

        int bg = type == 1 ? R.color.dangerBg : type == 2 ? R.color.blueBg : R.color.greenBg;
        int fg = type == 1 ? R.color.danger : type == 2 ? R.color.blueFg : R.color.green;
        String icon = type == 1 ? "alert" : type == 2 ? "info" : "check";

        LinearLayout card = new LinearLayout(c);
        card.setOrientation(LinearLayout.HORIZONTAL);
        card.setGravity(Gravity.CENTER_VERTICAL);
        GradientDrawable shape = shape(c, R.color.surface, 22);
        shape.setStroke(dp(c, 1), color(c, R.color.line));
        card.setBackground(shape);
        card.setElevation(dp(c, 14));
        card.setPadding(dp(c, 14), dp(c, 12), dp(c, 18), dp(c, 12));

        FrameLayout badge = new FrameLayout(c);
        View ring = new View(c);
        GradientDrawable rg = new GradientDrawable();
        rg.setShape(GradientDrawable.OVAL);
        rg.setStroke(dp(c, 2), color(c, fg));
        ring.setBackground(rg);
        badge.addView(ring, new FrameLayout.LayoutParams(dp(c, 46), dp(c, 46), Gravity.CENTER));
        FrameLayout disc = new FrameLayout(c);
        GradientDrawable dg = new GradientDrawable();
        dg.setShape(GradientDrawable.OVAL);
        dg.setColor(color(c, bg));
        disc.setBackground(dg);
        ImageView ic = iconView(c, icon, 24, fg);
        disc.addView(ic, new FrameLayout.LayoutParams(dp(c, 24), dp(c, 24), Gravity.CENTER));
        badge.addView(disc, new FrameLayout.LayoutParams(dp(c, 46), dp(c, 46), Gravity.CENTER));
        card.addView(badge, new LinearLayout.LayoutParams(dp(c, 52), dp(c, 52)));

        LinearLayout texts = new LinearLayout(c);
        texts.setOrientation(LinearLayout.VERTICAL);
        texts.setPadding(dp(c, 12), 0, 0, 0);
        card.addView(texts, new LinearLayout.LayoutParams(0, -2, 1));
        text(texts, type == 1 ? "Gagal" : type == 2 ? "Info" : "Berhasil", 15, R.color.text, true);
        TextView msg = text(texts, raw, 13, R.color.muted, false);
        msg.setMaxLines(3);

        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(-1, -2, Gravity.TOP);
        lp.setMargins(dp(c, 16), dp(c, 12), dp(c, 16), 0);
        root.addView(card, lp);
        popup = card;

        card.setAlpha(0f);
        card.setTranslationY(-dp(c, 80));
        card.setScaleX(.92f);
        card.setScaleY(.92f);
        card.animate().alpha(1f).translationY(0).scaleX(1f).scaleY(1f).setDuration(380).setInterpolator(new OvershootInterpolator(1.1f)).start();
        disc.setScaleX(0f); disc.setScaleY(0f);
        disc.animate().scaleX(1f).scaleY(1f).setStartDelay(160).setDuration(450).setInterpolator(new OvershootInterpolator(2.4f)).start();
        ic.setScaleX(0f); ic.setScaleY(0f); ic.setRotation(-70);
        ic.animate().scaleX(1f).scaleY(1f).rotation(0).setStartDelay(260).setDuration(450).setInterpolator(new OvershootInterpolator(2f)).start();
        ring.setAlpha(.7f);
        ring.animate().scaleX(1.7f).scaleY(1.7f).alpha(0f).setStartDelay(280).setDuration(750).start();

        Runnable[] out = new Runnable[1];
        out[0] = () -> card.animate().alpha(0f).translationY(-dp(c, 50)).setStartDelay(0).setDuration(260).withEndAction(() -> {
            root.removeView(card);
            if (popup == card) popup = null;
        }).start();
        card.setOnClickListener(v -> { card.removeCallbacks(out[0]); out[0].run(); });
        card.postDelayed(out[0], Math.min(4500, 2000 + raw.length() * 25L));
    }

    /** Popup berkotak: ikon, judul, isi, lalu dua tombol berkotak (tidak polos). pos/neg boleh null. */
    static Dialog sheet(Context c, String icon, boolean danger, String title, String message, View content,
                        String neg, Runnable negAction, boolean negCloses, String pos, Runnable posAction) {
        Dialog d = new Dialog(c);
        d.requestWindowFeature(Window.FEATURE_NO_TITLE);
        LinearLayout root = new LinearLayout(c);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER_HORIZONTAL);
        root.setBackground(shape(c, R.color.surface, 28));
        root.setPadding(dp(c, 22), dp(c, 24), dp(c, 22), dp(c, 20));
        FrameLayout t = tile(c, icon, danger ? R.color.dangerBg : R.color.soft, danger ? R.color.danger : R.color.green, 60);
        root.addView(t);
        text(root, title, 19, R.color.text, true).setGravity(Gravity.CENTER);
        if (message != null) text(root, message, 14, R.color.muted, false).setGravity(Gravity.CENTER);
        if (content != null) root.addView(content, new LinearLayout.LayoutParams(-1, -2));
        LinearLayout row = new LinearLayout(c);
        row.setPadding(0, dp(c, 18), 0, 0);
        root.addView(row, new LinearLayout.LayoutParams(-1, -2));
        if (neg != null) {
            MaterialButton b = new MaterialButton(c, null, com.google.android.material.R.attr.materialButtonOutlinedStyle);
            b.setText(L(neg));
            b.setMinHeight(dp(c, 50));
            b.setCornerRadius(dp(c, 14));
            b.setTextColor(color(c, R.color.text));
            b.setOnClickListener(v -> { if (negCloses) d.dismiss(); if (negAction != null) negAction.run(); });
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
            lp.rightMargin = pos == null ? 0 : dp(c, 6);
            row.addView(b, lp);
        }
        if (pos != null) {
            MaterialButton b = new MaterialButton(c);
            b.setText(L(pos));
            b.setMinHeight(dp(c, 50));
            b.setCornerRadius(dp(c, 14));
            if (danger) { b.setBackgroundTintList(ColorStateList.valueOf(color(c, R.color.redBtn))); b.setTextColor(0xFFFFFFFF); }
            b.setOnClickListener(v -> { d.dismiss(); if (posAction != null) posAction.run(); });
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
            lp.leftMargin = neg == null ? 0 : dp(c, 6);
            row.addView(b, lp);
        }
        d.setContentView(root);
        d.getWindow().setBackgroundDrawable(new ColorDrawable(0));
        d.getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        d.getWindow().setWindowAnimations(android.R.style.Animation_Dialog);
        d.show();
        d.getWindow().setLayout((int) (c.getResources().getDisplayMetrics().widthPixels * .9f), ViewGroup.LayoutParams.WRAP_CONTENT);
        return d;
    }
    static void confirm(Context c, String title, String message, Runnable yes) {
        String lower = title.toLowerCase();
        boolean del = lower.startsWith("hapus"), out = lower.startsWith("keluar"), danger = del || out || lower.startsWith("nonaktif");
        sheet(c, del ? "trash" : out ? "logout" : danger ? "ban" : "info", danger, title, message, null, "Tidak", null, true,
                del ? "Hapus" : out ? "Keluar" : "Ya", yes);
    }
    static void info(Context c, String title, String message) {
        sheet(c, "info", false, title, message, null, null, null, true, "Tutup", null);
    }
    static void ask(Context c, String title, String hint, int type, Consumer<String> ok) { ask(c, title, hint, type, "", "Simpan", false, ok); }
    static void ask(Context c, String title, String hint, int type, String initial, String posLabel, boolean danger, Consumer<String> ok) {
        LinearLayout l = new LinearLayout(c);
        l.setOrientation(LinearLayout.VERTICAL);
        EditText e = input(l, hint, initial, type);
        sheet(c, danger ? "trash" : "edit", danger, title, null, l, "Batal", null, true, posLabel, () -> ok.accept(str(e)));
        e.requestFocus();
    }
    /** Password sementara dengan tombol salin. */
    static void secret(Context c, String title, String value, Runnable done) {
        TextView v = new TextView(c);
        v.setText(value);
        v.setTextSize(22);
        v.setTypeface(Typeface.MONOSPACE, Typeface.BOLD);
        v.setGravity(Gravity.CENTER);
        v.setTextColor(color(c, R.color.text));
        v.setBackground(shape(c, R.color.panel, 14));
        v.setPadding(dp(c, 12), dp(c, 16), dp(c, 12), dp(c, 16));
        v.setTextIsSelectable(true);
        sheet(c, "key", false, title, null, v, "Salin", () -> {
            ((ClipboardManager) c.getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("password", value));
            toast(c, "Tersalin.");
        }, false, "Sudah dicatat", done);
    }
    // ---------- pembacaan JSON (GSON) ----------
    static JsonObject obj(JsonElement e) { return e != null && e.isJsonObject() ? e.getAsJsonObject() : new JsonObject(); }
    static JsonObject obj(JsonObject o, String k) { return obj(o.get(k)); }
    static JsonArray arr(JsonElement e) { return e != null && e.isJsonArray() ? e.getAsJsonArray() : new JsonArray(); }
    static String s(JsonObject o, String k) { JsonElement e = o.get(k); return e == null || e.isJsonNull() ? "" : e.getAsString(); }
    static double n(JsonObject o, String k) { JsonElement e = o.get(k); return e == null || e.isJsonNull() ? 0 : e.getAsDouble(); }
    static Map<String, Object> map(Object... kv) {
        Map<String, Object> m = new HashMap<>();
        for (int i = 0; i < kv.length; i += 2) m.put((String) kv[i], kv[i + 1]);
        return m;
    }
}
