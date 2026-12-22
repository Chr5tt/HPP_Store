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
import android.app.DatePickerDialog;
import android.app.TimePickerDialog;
import java.time.*;

public class SalesPage extends Page {
    private RowAdapter<Sale> adapter;
    private List<Sale> all = new ArrayList<>();
    private List<Product> products = new ArrayList<>();
    private int range = 0;
    private String query = "";
    private TextView total, count, profitV, when, auto;
    private Spinner product;
    private LocalDateTime picked; // null = otomatis (waktu sekarang)

    @Override void build() {
        title("Penjualan");
        subtitle("Catat transaksi dan pantau riwayat penjualan.");
        LinearLayout head = new LinearLayout(requireContext());
        head.setOrientation(LinearLayout.VERTICAL);
        form(head);
        Kit.chips(head, Arrays.asList("Hari ini", "7 Hari", "30 Hari", "Semua"), range, i -> { range = i; filter(); });
        summary(head);
        Kit.input(head, "Cari penjualan", query, Kit.TEXT, "search").addTextChangedListener(Kit.watch(q -> { query = q.trim().toLowerCase(); filter(); }));
        Kit.text(head, "Riwayat penjualan", 17, R.color.text, true).setPadding(0, Kit.dp(requireContext(), 10), 0, 0);
        adapter = list((h, s) -> {
            h.set("p:" + (s.product == null ? "" : s.product.emoji), name(s), Kit.date(s.sold_at) + "\n" + s.quantity + " " + Kit.L("porsi")
                    + ", " + Kit.rp(s.unit_price), Kit.rp((double) s.quantity * s.unit_price));
            h.value2(Kit.L("Laba") + " " + Kit.rp((double) s.quantity * (s.unit_price - s.unit_hpp)));
            h.action("trash", "Hapus catatan", true, () -> remove(s));
        }, s -> {});
        adapter.header(head);
        observe("sales", (List<Sale> x) -> { all = x; filter(); });
        observe("products", (List<Product> x) -> { products = x; fillProducts(); });
    }
    @Override void load() {
        vm.load("sales", Api.service.sales());
        vm.load("products", Api.service.products("", "name"));
    }
    /** Ringkasan penjualan: kartu hijau dengan total besar, lalu jumlah transaksi dan laba. */
    private void summary(LinearLayout head) {
        Context c = requireContext();
        LinearLayout card = Kit.card(head, R.color.header);
        LinearLayout top = Kit.box(card, true);
        top.addView(Kit.tile(c, "wallet", R.color.navIndicator, R.color.white, 44));
        LinearLayout lab = new LinearLayout(c);
        lab.setOrientation(LinearLayout.VERTICAL);
        lab.setPadding(Kit.dp(c, 12), 0, 0, 0);
        top.addView(lab, new LinearLayout.LayoutParams(0, -2, 1));
        TextView l = Kit.text(lab, "Total Penjualan", 13, R.color.onHeader, false);
        l.setAlpha(.8f);
        total = Kit.text(lab, "", 26, R.color.white, true);
        LinearLayout stats = Kit.box(card, true);
        stats.setPadding(0, Kit.dp(c, 12), 0, 0);
        count = statBox(stats, "receipt", "Transaksi", 0);
        profitV = statBox(stats, "trendup", "Laba", Kit.dp(c, 10));
    }
    private TextView statBox(LinearLayout row, String icon, String label, int leftMargin) {
        Context c = requireContext();
        LinearLayout b = new LinearLayout(c);
        b.setOrientation(LinearLayout.VERTICAL);
        b.setBackground(Kit.shape(c, R.color.navIndicator, 14));
        b.setPadding(Kit.dp(c, 12), Kit.dp(c, 10), Kit.dp(c, 12), Kit.dp(c, 10));
        LinearLayout t = Kit.box(b, true);
        Kit.icon(t, icon, 14, R.color.white);
        TextView lt = Kit.text(t, label, 12, R.color.onHeader, false);
        lt.setPadding(Kit.dp(c, 5), 0, 0, 0);
        lt.setAlpha(.85f);
        TextView v = Kit.text(b, "", 16, R.color.white, true);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
        lp.leftMargin = leftMargin;
        row.addView(b, lp);
        return v;
    }
    /** Formulir "Catat penjualan baru" seperti di website. */
    private void form(LinearLayout head) {
        Context c = requireContext();
        LinearLayout card = Kit.card(head, R.color.surface);
        Kit.heading(card, "Catat penjualan baru");
        product = Kit.select(card, "Pilih produk", new ArrayList<>(Collections.singletonList(Kit.L("Pilih produk"))), 0);
        EditText qty = Kit.input(card, "Jumlah", "1", Kit.NUMBER);
        LinearLayout t = Kit.box(card, true);
        t.setPadding(0, Kit.dp(c, 10), 0, 0);
        LinearLayout lab = new LinearLayout(c);
        lab.setOrientation(LinearLayout.VERTICAL);
        t.addView(lab, new LinearLayout.LayoutParams(0, -2, 1));
        Kit.small(lab, "Tanggal & waktu");
        when = Kit.text(lab, "", 15, R.color.text, true);
        auto = Kit.text(lab, "otomatis", 12, R.color.green, true);
        auto.setOnClickListener(v -> { picked = null; clock(); });
        Kit.actionIcon(t, "calendar", "Pilih tanggal", R.color.green, this::pickTime);
        clock();
        Kit.button(card, "Catat", 0, "receipt", () -> {
            int i = product.getSelectedItemPosition() - 1;
            if (i < 0) { Kit.toast(c, "Pilih produk"); return; }
            Product p = products.get(i);
            long n = Kit.num(qty);
            if (n < 1) { Kit.toast(c, "Jumlah harus angka bulat minimal 1."); return; }
            if (n > p.stock) { Kit.toast(c, "Jumlah melebihi sisa porsi."); return; }
            Kit.confirm(c, "Catat penjualan", Kit.L("Catat penjualan") + " " + p.name + ", " + n + " " + Kit.L("porsi") + ", " + Kit.rp(n * p.selling_price) + "?", () -> {
                LocalDateTime at = picked == null ? LocalDateTime.now() : picked;
                send(Api.service.sell(p.id, Kit.map("quantity", n, "sold_at", at.atZone(ZoneId.systemDefault()).toInstant().toString())), x -> {
                    Kit.toast(c, "Penjualan dicatat.");
                    qty.setText("1");
                    picked = null;
                    clock();
                    load();
                });
            });
        });
    }
    private void clock() {
        LocalDateTime t = picked == null ? LocalDateTime.now() : picked;
        when.setText(java.time.format.DateTimeFormatter.ofPattern("d MMMM yyyy, HH:mm", "en".equals(Session.lang()) ? Locale.US : Kit.ID).format(t));
        auto.setText(picked == null ? Kit.L("otomatis") : Kit.L("Atur otomatis"));
        auto.setCompoundDrawablesWithIntrinsicBounds(picked == null ? requireContext().getDrawable(R.drawable.ic_clock) : requireContext().getDrawable(R.drawable.ic_refresh), null, null, null);
        for (android.graphics.drawable.Drawable d : auto.getCompoundDrawables()) if (d != null) d.setTint(Kit.color(requireContext(), R.color.green));
        auto.setCompoundDrawablePadding(Kit.dp(requireContext(), 4));
    }
    private void pickTime() {
        Context c = requireContext();
        LocalDate d = picked == null ? LocalDate.now() : picked.toLocalDate();
        DatePickerDialog dp = new DatePickerDialog(c, (v, y, m, day) -> new TimePickerDialog(c, (tv, h, min) -> {
            picked = LocalDateTime.of(y, m + 1, day, h, min);
            clock();
        }, LocalTime.now().getHour(), LocalTime.now().getMinute(), true).show(), d.getYear(), d.getMonthValue() - 1, d.getDayOfMonth());
        dp.getDatePicker().setMaxDate(System.currentTimeMillis());
        dp.show();
    }
    private void fillProducts() {
        List<String> names = new ArrayList<>(Collections.singletonList(Kit.L("Pilih produk")));
        for (Product p : products)
            names.add(p.name + " (" + Kit.rp(p.selling_price) + "), " + (p.stock > 0 ? Kit.L("sisa {n} porsi").replace("{n}", String.valueOf(p.stock)) : Kit.L("habis")));
        int keep = product.getSelectedItemPosition();
        product.setAdapter(new ArrayAdapter<>(requireContext(), android.R.layout.simple_spinner_dropdown_item, names));
        product.setSelection(keep < names.size() ? keep : 0);
    }
    private static String name(Sale s) { return s.product == null ? "Produk dihapus" : s.product.name; }
    private void filter() {
        int[] days = {0, 6, 29};
        Instant from = range == 3 ? Instant.EPOCH : LocalDate.now().minusDays(days[range]).atStartOfDay(ZoneId.systemDefault()).toInstant();
        List<Sale> out = new ArrayList<>();
        double sum = 0, profit = 0;
        for (Sale s : all)
            if (!Instant.parse(s.sold_at).isBefore(from) && name(s).toLowerCase().contains(query)) {
                out.add(s);
                sum += (double) s.quantity * s.unit_price;
                profit += (double) s.quantity * (s.unit_price - s.unit_hpp);
            }
        total.setText(Kit.rp(sum));
        count.setText(String.valueOf(out.size()));
        profitV.setText(Kit.rp(profit));
        show(adapter, out, "Belum ada penjualan.");
    }
    private void remove(Sale s) {
        Kit.ask(requireContext(), "Hapus catatan penjualan", "Alasan (min. 5 huruf)", Kit.TEXT, "", "Hapus", true, reason ->
                send(Api.service.deleteSale(s.id, Kit.map("reason", reason, "tz", ZoneId.systemDefault().getId())), x -> {
                    Kit.toast(requireContext(), "Catatan penjualan dihapus, stok porsi dikembalikan, dan admin sudah diberi tahu.");
                    load();
                }));
    }
}
