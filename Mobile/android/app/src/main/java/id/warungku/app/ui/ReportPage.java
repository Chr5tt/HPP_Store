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
import android.net.Uri;
import androidx.core.content.FileProvider;
import java.io.*;
import java.time.*;
import java.time.format.TextStyle;
import okhttp3.Call;
import okhttp3.Callback;
import okhttp3.Response;

public class ReportPage extends Page {
    private int mode = 2, monthsIdx = 1, who;
    private LocalDate anchor = LocalDate.now();
    private final int[] MONTHS = {3, 6, 12, 24};
    private List<Integer> userIds = new ArrayList<>();
    private LinearLayout filters, result;

    @Override void build() {
        scroll();
        title("Laporan Penjualan");
        subtitle(Session.isAdmin() ? "Ringkasan omzet, HPP, dan laba seluruh pengguna atau per pengguna." : "Ringkasan omzet, HPP, dan laba berdasarkan periode.");
        filters = Kit.box(body, false);
        result = Kit.box(body, false);
        drawFilters(new ArrayList<>());
        if (Session.isAdmin()) observe("owners", (JsonElement x) -> {
            List<String> names = new ArrayList<>(Collections.singletonList(Kit.L("Semua pengguna")));
            userIds = new ArrayList<>(Collections.singletonList(0));
            for (JsonElement e : Kit.arr(x)) {
                JsonObject u = Kit.obj(e);
                names.add(Kit.s(u, "name") + " (" + Kit.s(u, "email") + ")");
                userIds.add(u.get("id").getAsInt());
            }
            drawFilters(names);
        });
        observe("report", this::render);
    }
    /** [dari, sampai) dalam waktu lokal, dan label periode. */
    private LocalDate[] span() {
        LocalDate from, to;
        if (mode == 0) { from = anchor; to = anchor.plusDays(1); }
        else if (mode == 1) { from = anchor.minusDays((anchor.getDayOfWeek().getValue() + 6) % 7); to = from.plusDays(7); }
        else if (mode == 2) { from = anchor.withDayOfMonth(1); to = from.plusMonths(1); }
        else { to = LocalDate.now().plusDays(1); from = to.minusMonths(MONTHS[monthsIdx]); }
        return new LocalDate[]{from, to};
    }
    private String label() {
        LocalDate[] s = span();
        Locale l = "en".equals(Session.lang()) ? Locale.US : Kit.ID;
        if (mode == 0) return s[0].format(java.time.format.DateTimeFormatter.ofPattern("EEEE, d MMMM yyyy", l));
        if (mode == 1) return s[0].format(java.time.format.DateTimeFormatter.ofPattern("d MMM", l)) + " – " + s[1].minusDays(1).format(java.time.format.DateTimeFormatter.ofPattern("d MMM yyyy", l));
        if (mode == 2) return s[0].format(java.time.format.DateTimeFormatter.ofPattern("MMMM yyyy", l));
        return MONTHS[monthsIdx] + " " + Kit.L("bulan") + " " + Kit.L("terakhir");
    }
    private String params() {
        LocalDate[] s = span();
        ZoneId z = ZoneId.systemDefault();
        String p = "from=" + s[0].atStartOfDay(z).toInstant() + "&to=" + s[1].atStartOfDay(z).toInstant();
        if (Session.isAdmin() && who > 0 && who < userIds.size()) p += "&user_id=" + userIds.get(who);
        return p;
    }
    private void drawFilters(List<String> users) {
        filters.removeAllViews();
        Context c = requireContext();
        LinearLayout card = Kit.card(filters, R.color.surface);
        if (Session.isAdmin() && !users.isEmpty()) {
            Spinner s = Kit.select(card, "Laporan milik", users, who);
            s.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener() {
                @Override public void onItemSelected(AdapterView<?> p, View v, int i, long id) { if (i != who) { who = i; load(); } }
                @Override public void onNothingSelected(AdapterView<?> p) {}
            });
        }
        Kit.chips(card, Arrays.asList("Harian", "Mingguan", "Bulanan", "Beberapa bulan"), mode, i -> { mode = i; anchor = LocalDate.now(); drawFilters(users); load(); });
        LinearLayout nav = Kit.box(card, true);
        nav.setPadding(0, Kit.dp(c, 8), 0, 0);
        if (mode == 3) {
            List<String> opts = new ArrayList<>();
            for (int m : MONTHS) opts.add(m + " " + Kit.L("bulan") + " " + Kit.L("terakhir"));
            Spinner s = Kit.select(nav, "", opts, monthsIdx);
            s.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener() {
                @Override public void onItemSelected(AdapterView<?> p, View v, int i, long id) { if (i != monthsIdx) { monthsIdx = i; load(); } }
                @Override public void onNothingSelected(AdapterView<?> p) {}
            });
            return;
        }
        Kit.actionIcon(nav, "arrow_left", "Sebelumnya", R.color.green, () -> { shift(-1); drawFilters(users); load(); });
        TextView l = Kit.text(nav, label(), 15, R.color.text, true);
        l.setGravity(Gravity.CENTER);
        nav.removeView(l);
        nav.addView(l, new LinearLayout.LayoutParams(0, -2, 1));
        Kit.actionIcon(nav, "calendar", "Pilih tanggal", R.color.green, () -> {
            DatePickerDialog d = new DatePickerDialog(c, (v, y, m, day) -> { anchor = LocalDate.of(y, m + 1, day); drawFilters(users); load(); },
                    anchor.getYear(), anchor.getMonthValue() - 1, anchor.getDayOfMonth());
            d.getDatePicker().setMaxDate(System.currentTimeMillis());
            d.show();
        });
        ImageView next = Kit.actionIcon(nav, "arrowright", "Berikutnya", R.color.green, () -> { shift(1); drawFilters(users); load(); });
        if (!span()[1].isBefore(LocalDate.now().plusDays(1)) && span()[1].isAfter(LocalDate.now())) next.setAlpha(.3f);
    }
    private void shift(int dir) {
        LocalDate n = mode == 0 ? anchor.plusDays(dir) : mode == 1 ? anchor.plusDays(7L * dir) : anchor.withDayOfMonth(1).plusMonths(dir);
        if (n.isAfter(LocalDate.now()) && !(mode == 2 && n.getMonth() == LocalDate.now().getMonth() && n.getYear() == LocalDate.now().getYear())) return;
        anchor = n;
    }
    @Override void load() {
        if (Session.isAdmin()) vm.load("owners", Api.service.get("api/admin/users?role=user"));
        vm.load("report", Api.service.get("api/reports/summary?" + params()));
    }
    private void render(JsonElement json) {
        result.removeAllViews();
        JsonObject data = Kit.obj(json), sum = Kit.obj(data, "summary");
        JsonArray sales = Kit.arr(data.get("sales"));
        double revenue = Kit.n(sum, "revenue"), hpp = Kit.n(sum, "hpp"), profit = Kit.n(sum, "profit");
        LinearLayout row = Kit.box(result, true);
        for (Object[] x : new Object[][]{{"Omzet", revenue, R.color.soft}, {"Total HPP", hpp, R.color.orangeBg}, {"Laba", profit, R.color.surface}}) {
            LinearLayout card = Kit.card(new LinearLayout(requireContext()), (Integer) x[2]);
            View wrapper = (View) card.getParent();
            ((ViewGroup) wrapper.getParent()).removeView(wrapper);
            Kit.text(card, (String) x[0], 12, R.color.muted, false);
            Kit.text(card, Kit.rp((Double) x[1]), 14, R.color.text, true);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
            lp.setMargins(Kit.dp(requireContext(), 3), 0, Kit.dp(requireContext(), 3), 0);
            row.addView(wrapper, lp);
        }
        JsonObject totals = new JsonObject();
        totals.addProperty("revenue", revenue); totals.addProperty("cost", hpp); totals.addProperty("profit", profit);
        Feed.finance(result, totals, null);

        // tren omzet dan laba: per jam (harian), per hari (mingguan/bulanan), per bulan (beberapa bulan)
        TreeMap<Integer, float[]> groups = new TreeMap<>();
        Map<Integer, String> names = new HashMap<>();
        LocalDate from = span()[0];
        Locale loc = "en".equals(Session.lang()) ? Locale.US : Kit.ID;
        if (mode == 1) for (int i = 0; i < 7; i++) {
            groups.put(i, new float[2]);
            names.put(i, from.plusDays(i).getDayOfWeek().getDisplayName(TextStyle.SHORT, loc) + " " + from.plusDays(i).getDayOfMonth());
        }
        for (JsonElement e : sales) {
            JsonObject s = Kit.obj(e);
            ZonedDateTime d = Instant.parse(Kit.s(s, "sold_at")).atZone(ZoneId.systemDefault());
            int key; String name;
            if (mode == 0) { key = d.getHour(); name = String.format(Locale.US, "%02d.00", key); }
            else if (mode == 1) { key = (int) java.time.temporal.ChronoUnit.DAYS.between(from, d.toLocalDate()); name = names.get(key); }
            else if (mode == 2) { key = d.getDayOfMonth(); name = String.valueOf(key); }
            else { key = d.getYear() * 12 + d.getMonthValue(); name = d.getMonth().getDisplayName(TextStyle.SHORT, loc); }
            float[] v = groups.computeIfAbsent(key, k -> new float[2]);
            v[0] += Kit.n(s, "quantity") * Kit.n(s, "unit_price");
            v[1] += Kit.n(s, "quantity") * (Kit.n(s, "unit_price") - Kit.n(s, "unit_hpp"));
            names.put(key, name);
        }
        LinearLayout trend = Kit.card(result, R.color.surface);
        Kit.heading(trend, "Tren omzet dan laba");
        if (groups.isEmpty()) Kit.small(trend, "Belum ada penjualan pada periode ini.");
        else {
            float[][] series = new float[2][groups.size()];
            String[] labels = new String[groups.size()];
            int i = 0;
            for (Map.Entry<Integer, float[]> g : groups.entrySet()) {
                series[0][i] = g.getValue()[0];
                series[1][i] = Math.max(0, g.getValue()[1]);
                labels[i++] = names.get(g.getKey());
            }
            ChartView.add(trend, series, labels, true, "Tren omzet dan laba");
            LinearLayout lg = Kit.box(trend, true);
            Kit.dot(lg, Kit.color(requireContext(), R.color.barMid));
            Kit.small(lg, "  " + Kit.L("Omzet") + "      ");
            Kit.dot(lg, Kit.color(requireContext(), R.color.green));
            Kit.small(lg, "  " + Kit.L("Laba"));
        }
        LinearLayout period = Kit.card(result, R.color.surface);
        Kit.heading(period, "Ringkasan periode");
        int tx = sales.size();
        Kit.pair(period, "Unit terjual", String.valueOf((long) Kit.n(sum, "units")));
        Kit.pair(period, "Transaksi", String.valueOf(tx));
        Kit.pair(period, "Rata-rata omzet", Kit.rp(tx > 0 ? revenue / tx : 0));
        Kit.pair(period, "Margin laba", revenue > 0 ? Kit.pct(Math.round(profit * 1000 / revenue) / 10.0) : "-");
        Kit.button(period, "Export Excel", 0, "download", () -> export("xlsx", "Excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
        Kit.button(period, "Export PDF", 0, "download", () -> export("pdf", "PDF", "application/pdf"));
        Kit.button(period, "Export CSV", 1, "download", () -> export("csv", "CSV", "text/csv"));
    }
    private void export(String format, String name, String mime) {
        Kit.confirm(requireContext(), "Unduh laporan", Kit.L("Unduh laporan") + " " + name + " " + label() + "?", () -> download(format, mime));
    }
    private void download(String format, String mime) {
        Context app = requireContext().getApplicationContext();
        String url = Session.url() + "api/reports/export?format=" + format + "&" + params() + "&tz=" + Uri.encode(ZoneId.systemDefault().getId())
                + "&label=" + Uri.encode(label());
        Kit.toast(app, "Menyiapkan file...");
        // OkHttp enqueue berjalan di background thread, jadi aman menulis file di sini
        Api.http.newCall(new okhttp3.Request.Builder().url(url).build()).enqueue(new Callback() {
            @Override public void onFailure(@NonNull Call call, @NonNull IOException e) { done(null); }
            @Override public void onResponse(@NonNull Call call, @NonNull Response response) {
                File file = new File(app.getExternalFilesDir("reports"), "laporan-" + LocalDate.now() + "." + format);
                try (Response r = response; OutputStream out = new FileOutputStream(file)) {
                    if (!r.isSuccessful()) throw new IOException("HTTP " + r.code());
                    out.write(r.body().bytes());
                    done(file);
                } catch (IOException e) { done(null); }
            }
            private void done(File file) {
                androidx.core.content.ContextCompat.getMainExecutor(app).execute(() -> {
                    if (!isAdded()) return;
                    if (file == null) { Kit.toast(app, "Gagal mengunduh laporan."); return; }
                    Uri uri = FileProvider.getUriForFile(app, app.getPackageName() + ".files", file);
                    Intent share = new Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM, uri)
                            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    startActivity(Intent.createChooser(share, Kit.L("Unduh")));
                });
            }
        });
    }
}
