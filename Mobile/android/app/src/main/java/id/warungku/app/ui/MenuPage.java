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
/** Tab tengah: semua menu, menyesuaikan peran pengguna atau admin. */
public class MenuPage extends Page {
    @Override boolean live() { return false; }
    @Override void build() {
        scroll();
        title("Menu");
        subtitle(Session.isAdmin() ? "Semua fitur administrasi" : "Semua fitur warung Anda");
        if (Session.isAdmin()) {
            tile("box", "Semua Produk", "Lihat produk semua toko", ProductsPage.class);
            tile("users", "Pengguna", "Kelola akun dan akses", UsersPage.class);
            tile("chart", "Laporan", "Per pengguna, unduh file", ReportPage.class);
            tile("tag", "Kategori Produk", "Atur kategori", CategoriesPage.class);
            tile("megaphone", "Notifikasi Massal", "Kirim pengumuman", BroadcastPage.class);
            tile("shield", "Audit Log", "Pantau aktivitas sistem", AuditPage.class);
            tile("gear", "Pengaturan Aplikasi", "Pendaftaran dan kontak", AppSettingsPage.class);
            tile("bell", "Notifikasi", "Pemberitahuan Anda", NotificationsPage.class);
        } else {
            tile("box", "Produk", "Bahan, biaya, dan harga", ProductsPage.class);
            tile("receipt", "Penjualan", "Catat dan lihat riwayat", SalesPage.class);
            tile("chart", "Laporan", "Omzet, HPP, dan laba", ReportPage.class);
            tile("calc", "Kalkulator HPP", "Hitung tanpa menyimpan", CalculatorPage.class);
            tile("bell", "Notifikasi", "Pemberitahuan Anda", NotificationsPage.class);
            tile("clock", "Riwayat Aktivitas", "Kejadian terakhir", ActivityPage.class);
        }
        flush();
    }
    private LinearLayout pending;
    private void tile(String icon, String title, String sub, Class<? extends Page> page) {
        Context c = requireContext();
        if (pending == null || pending.getChildCount() == 2) {
            pending = new LinearLayout(c);
            body.addView(pending, new LinearLayout.LayoutParams(-1, -2));
        }
        LinearLayout holder = new LinearLayout(c);
        LinearLayout card = Kit.card(holder, R.color.surface);
        View wrapper = (View) card.getParent();
        holder.removeView(wrapper);
        card.addView(Kit.tile(c, icon, R.color.soft, R.color.green, 52), 0);
        Kit.text(card, title, 15, R.color.text, true).setPadding(0, Kit.dp(c, 10), 0, 0);
        Kit.small(card, sub);
        wrapper.setOnClickListener(v -> open(page));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
        lp.setMargins(Kit.dp(c, 6), Kit.dp(c, 6), Kit.dp(c, 6), Kit.dp(c, 6));
        pending.addView(wrapper, lp);
    }
    /** Jika jumlah menu ganjil, baris terakhir diberi ruang kosong agar kartu tidak melebar. */
    private void flush() {
        if (pending != null && pending.getChildCount() == 1) pending.addView(new View(requireContext()), new LinearLayout.LayoutParams(0, 1, 1));
        reveal();
    }
}
