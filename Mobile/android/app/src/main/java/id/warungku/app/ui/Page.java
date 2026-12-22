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
import androidx.core.widget.NestedScrollView;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;
import androidx.recyclerview.widget.DefaultItemAnimator;
import androidx.recyclerview.widget.ItemTouchHelper;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout;
import java.util.function.Consumer;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RectF;
import retrofit2.Call;

/** Dasar semua halaman: header hijau, isi, pull-to-refresh, dan muat ulang otomatis (realtime). */
public abstract class Page extends Fragment {
    protected DataViewModel vm;
    protected LinearLayout controls, body;
    private View root;
    private SwipeRefreshLayout swipe;

    abstract void build();
    void load() {}
    /** false untuk halaman formulir agar isian tidak tertimpa saat sinkron. */
    boolean live() { return true; }

    @Nullable @Override public View onCreateView(@NonNull LayoutInflater in, @Nullable ViewGroup parent, @Nullable Bundle state) {
        return in.inflate(R.layout.page, parent, false);
    }
    @Override public void onViewCreated(@NonNull View view, @Nullable Bundle state) {
        root = view;
        vm = new ViewModelProvider(this).get(DataViewModel.class);
        controls = view.findViewById(R.id.controls);
        swipe = view.findViewById(R.id.swipe);
        if (requireActivity() instanceof PageActivity) {
            ImageView back = view.findViewById(R.id.back);
            back.setImageResource(R.drawable.ic_arrow_left);
            back.setColorFilter(0xFFFFFFFF);
            back.setVisibility(View.VISIBLE);
            back.setOnClickListener(v -> requireActivity().getOnBackPressedDispatcher().onBackPressed());
        }
        vm.error.observe(getViewLifecycleOwner(), m -> {
            swipe.setRefreshing(false);
            if (m != null) { Kit.fail(requireContext(), m); vm.error.setValue(null); }
        });
        vm.expired.observe(getViewLifecycleOwner(), x -> ((BaseActivity) requireActivity()).logoutLocal("Sesi berakhir, silakan masuk lagi."));
        swipe.setEnabled(live());
        swipe.setOnRefreshListener(() -> { load(); swipe.postDelayed(() -> swipe.setRefreshing(false), 1200); });
        build();
        LiveSync.changes().observe(getViewLifecycleOwner(), t -> { if (live()) load(); });
    }
    @Override public void onStart() { super.onStart(); load(); }

    private boolean revealed;
    /** Isi halaman muncul bertahap (sekali saja per halaman). */
    void reveal() {
        if (revealed || body == null || body.getChildCount() == 0 || !Session.flag("animations", true)) return;
        revealed = true;
        float dy = Kit.dp(requireContext(), 28);
        for (int i = 0; i < body.getChildCount(); i++) {
            View v = body.getChildAt(i);
            v.setAlpha(0);
            v.setTranslationY(dy);
            v.animate().alpha(1).translationY(0).setStartDelay(Math.min(i, 8) * 55L).setDuration(320).start();
        }
    }
    /** Area tambahan di dalam header hijau (mis. foto profil). */
    LinearLayout headerExtra() {
        LinearLayout h = root.findViewById(R.id.headerExtra);
        h.setVisibility(View.VISIBLE);
        return h;
    }
    void title(String t) { ((TextView) root.findViewById(R.id.pageTitle)).setText(Kit.L(t)); }
    void subtitle(String t) {
        TextView s = root.findViewById(R.id.subtitle);
        s.setText(Kit.L(t));
        s.setVisibility(View.VISIBLE);
    }
    /** Ikon di kanan header (mis. lonceng) dengan lencana angka. */
    void action(String icon, int badge, Runnable r) {
        root.findViewById(R.id.actionBox).setVisibility(View.VISIBLE);
        ImageView a = root.findViewById(R.id.action);
        a.setImageResource(Kit.iconRes(requireContext(), icon));
        a.setColorFilter(0xFFFFFFFF);
        a.setOnClickListener(v -> r.run());
        TextView b = root.findViewById(R.id.badge);
        b.setVisibility(badge > 0 ? View.VISIBLE : View.GONE);
        b.setText(String.valueOf(badge));
    }
    void avatar() { root.findViewById(R.id.avatar).setVisibility(View.VISIBLE); }
    void fab(Runnable r) {
        View f = root.findViewById(R.id.fab);
        f.setVisibility(View.VISIBLE);
        f.setOnClickListener(v -> r.run());
    }
    /** Isi berupa kolom yang bisa digulir. */
    void scroll() {
        NestedScrollView s = new NestedScrollView(requireContext());
        body = new LinearLayout(requireContext());
        body.setOrientation(LinearLayout.VERTICAL);
        int p = Kit.dp(requireContext(), 16);
        body.setPadding(p, p, p, p * 3);
        s.addView(body);
        swipe.addView(s);
    }
    <T> RowAdapter<T> list(java.util.function.BiConsumer<RowAdapter.Holder, T> bind, Consumer<T> click) {
        Context c = requireContext();
        RecyclerView r = new RecyclerView(c);
        r.setLayoutManager(new LinearLayoutManager(c));
        int p = Kit.dp(c, 18);
        r.setPadding(p, p / 2, p, p * 5);
        r.setClipToPadding(false);
        DefaultItemAnimator animator = new DefaultItemAnimator();
        animator.setSupportsChangeAnimations(false);
        r.setItemAnimator(animator);
        RowAdapter<T> a = new RowAdapter<>(bind, click);
        r.setAdapter(a);
        swipe.addView(r);
        // geser baris untuk menghapus: latar merah muncul, baris SELALU kembali sendiri saat dilepas,
        // lalu popup konfirmasi tampil bila geserannya cukup jauh (jadi tidak ada baris yang tersangkut)
        new ItemTouchHelper(new ItemTouchHelper.SimpleCallback(0, ItemTouchHelper.LEFT | ItemTouchHelper.RIGHT) {
            private float lastDx;
            @Override public int getSwipeDirs(@NonNull RecyclerView rv, @NonNull RecyclerView.ViewHolder vh) {
                return vh instanceof RowAdapter.Holder && ((RowAdapter.Holder) vh).onDelete != null ? super.getSwipeDirs(rv, vh) : 0;
            }
            @Override public boolean onMove(@NonNull RecyclerView rv, @NonNull RecyclerView.ViewHolder a1, @NonNull RecyclerView.ViewHolder b1) { return false; }
            @Override public void onSwiped(@NonNull RecyclerView.ViewHolder vh, int dir) {} // tidak dipakai: baris tidak pernah dilepas dari daftar
            @Override public float getSwipeThreshold(@NonNull RecyclerView.ViewHolder vh) { return 10f; }
            @Override public float getSwipeEscapeVelocity(float v) { return Float.MAX_VALUE; }
            @Override public float getSwipeVelocityThreshold(float v) { return Float.MAX_VALUE; }
            @Override public void onChildDraw(@NonNull Canvas cv, @NonNull RecyclerView rv, @NonNull RecyclerView.ViewHolder vh, float dX, float dY, int state, boolean active) {
                View v = vh.itemView;
                float max = v.getWidth() * .45f;
                float dx = Math.max(-max, Math.min(max, dX));
                if (active) lastDx = dx;
                if (dx != 0) {
                    Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
                    paint.setColor(Kit.color(c, R.color.redBtn));
                    RectF box = dx > 0 ? new RectF(v.getLeft(), v.getTop(), v.getLeft() + dx, v.getBottom())
                            : new RectF(v.getRight() + dx, v.getTop(), v.getRight(), v.getBottom());
                    float rad = Kit.dp(c, 18);
                    cv.drawRoundRect(box, rad, rad, paint);
                    android.graphics.drawable.Drawable icon = c.getDrawable(R.drawable.ic_trash).mutate();
                    int size = Kit.dp(c, 26), cy = (v.getTop() + v.getBottom()) / 2;
                    int x = dx > 0 ? v.getLeft() + Kit.dp(c, 22) : v.getRight() - Kit.dp(c, 22) - size;
                    icon.setTint(0xFFFFFFFF);
                    icon.setBounds(x, cy - size / 2, x + size, cy + size / 2);
                    if (Math.abs(dx) > size + Kit.dp(c, 28)) icon.draw(cv);
                }
                super.onChildDraw(cv, rv, vh, dx, dY, state, active);
            }
            @Override public void clearView(@NonNull RecyclerView rv, @NonNull RecyclerView.ViewHolder vh) {
                super.clearView(rv, vh);
                View v = vh.itemView;
                v.setTranslationX(0f);
                float dx = lastDx;
                lastDx = 0;
                if (Math.abs(dx) >= v.getWidth() * .3f && vh instanceof RowAdapter.Holder && ((RowAdapter.Holder) vh).onDelete != null)
                    v.post(((RowAdapter.Holder) vh).onDelete);
            }
        }).attachToRecyclerView(r);
        return a;
    }
    <T> void show(RowAdapter<T> a, List<T> items, String emptyText) {
        a.set(items, emptyText);
        swipe.setRefreshing(false);
    }
    <T> void observe(String key, Consumer<T> c) {
        vm.<T>live(key).observe(getViewLifecycleOwner(), x -> { c.accept(x); swipe.setRefreshing(false); reveal(); });
    }
    /** Kirim perubahan (POST/PUT/DELETE) lalu jalankan done bila sukses. */
    <T> void send(Call<Envelope<T>> call, Consumer<T> done) {
        okhttp3.Request rq = call.request();
        Api.send(call, x -> {
            if (!isAdded()) return;
            int before = Kit.popupCount();
            done.accept(x);
            autoNotify(rq.method(), rq.url().encodedPath(), before);
            reveal();
        }, (c, m) -> { if (isAdded()) vm.fail(c, m); });
    }
    /** Setiap perubahan data (tambah, ubah, hapus) selalu diberi pop up, kecuali halaman sudah menampilkan pesannya sendiri. */
    private void autoNotify(String method, String path, int before) {
        if (method.equals("GET") || Kit.popupCount() != before || getContext() == null) return;
        if (path.endsWith("/read")) return; // membuka notifikasi tidak perlu pop up
        String m;
        if (method.equals("DELETE")) {
            m = path.contains("products") ? "Produk berhasil dihapus." : path.contains("notifications") ? "Notifikasi berhasil dihapus."
                    : path.contains("categories") ? "Kategori berhasil dihapus." : path.contains("users") ? "Akun berhasil dihapus." : "Data berhasil dihapus.";
        } else if (method.equals("POST")) {
            m = path.contains("stock") ? "Stok berhasil ditambah." : path.contains("read-all") ? "Semua notifikasi ditandai dibaca."
                    : path.contains("reset-password") ? "Password berhasil direset." : path.contains("admin/users") ? "Akun berhasil dibuat."
                    : path.contains("products") ? "Produk berhasil ditambahkan." : "Berhasil disimpan.";
        } else m = path.contains("settings") ? "Pengaturan berhasil disimpan." : "Perubahan berhasil disimpan.";
        Kit.pop(getContext(), m, 0);
    }
    void open(Class<? extends Page> page, Object... args) { PageActivity.open(requireContext(), page, args); }
    int argId() { return requireArguments().getInt("id"); }
    void close(String message) {
        if (message != null) Kit.later(message); // tampil di halaman sebelumnya
        requireActivity().finish();
    }
}
