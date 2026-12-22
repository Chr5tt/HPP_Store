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
import androidx.activity.OnBackPressedCallback;
import androidx.appcompat.app.AppCompatActivity;
import com.google.android.material.button.MaterialButton;

/** Sambutan, login, registrasi, lupa password, reset password. */
public class AuthActivity extends AppCompatActivity {
    private LinearLayout body, heroBox;
    private OnBackPressedCallback back;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        setContentView(R.layout.activity_auth);
        getWindow().setStatusBarColor(Kit.color(this, R.color.header));
        body = findViewById(R.id.body);
        heroBox = findViewById(R.id.heroBox);
        back = new OnBackPressedCallback(false) { @Override public void handleOnBackPressed() { welcome(); } };
        getOnBackPressedDispatcher().addCallback(this, back);
        welcome();
    }
    @Override protected void onResume() { super.onResume(); Kit.flushPending(this); }
    /** Bagian atas hijau: logo di kartu putih, judul, dan kalimat singkat. big = layar sambutan. */
    private void start(String title, String sub, boolean big) {
        body.removeAllViews();
        heroBox.removeAllViews();
        back.setEnabled(!big);
        int size = big ? 150 : 76;
        FrameLayout card = new FrameLayout(this);
        card.setBackgroundResource(R.drawable.bg_logo_card);
        card.setElevation(Kit.dp(this, 10));
        ImageView image = new ImageView(this);
        image.setImageResource(R.drawable.logo);
        image.setContentDescription("Logo WarungKu");
        int pad = Kit.dp(this, big ? 12 : 6);
        image.setPadding(pad, pad, pad, pad);
        card.addView(image, new FrameLayout.LayoutParams(-1, -1));
        heroBox.addView(card, new LinearLayout.LayoutParams(Kit.dp(this, size), Kit.dp(this, size)));
        TextView t = Kit.text(heroBox, big ? "WarungKu" : title, big ? 34 : 24, R.color.white, true);
        t.setGravity(Gravity.CENTER);
        ((LinearLayout.LayoutParams) t.getLayoutParams()).topMargin = Kit.dp(this, 16);
        TextView s = Kit.text(heroBox, big ? "Kelola warung Anda lebih mudah dan efisien" : sub, 14, R.color.onHeader, false);
        s.setAlpha(.85f);
        s.setGravity(Gravity.CENTER);
        // animasi masuk: logo membesar, teks naik, isi menyusul
        card.setScaleX(.6f); card.setScaleY(.6f); card.setAlpha(0);
        card.animate().scaleX(1).scaleY(1).alpha(1).setDuration(520).setInterpolator(new android.view.animation.OvershootInterpolator(1.3f)).start();
        for (View v : new View[]{t, s}) {
            v.setAlpha(0);
            v.setTranslationY(Kit.dp(this, 14));
            v.animate().alpha(v == s ? .85f : 1f).translationY(0).setStartDelay(160).setDuration(420).start();
        }
    }
    /** Isi di bawah hero muncul bertahap. */
    private void reveal() {
        for (int i = 0; i < body.getChildCount(); i++) {
            View v = body.getChildAt(i);
            v.setAlpha(0);
            v.setTranslationY(Kit.dp(this, 20));
            v.animate().alpha(1).translationY(0).setStartDelay(220 + Math.min(i, 8) * 60L).setDuration(380).start();
        }
    }
    private void welcome() {
        start(null, null, true);
        Kit.text(body, "Selamat datang", 20, R.color.text, true).setGravity(Gravity.CENTER);
        Kit.small(body, "Masuk atau buat akun untuk mulai mengelola HPP, stok, dan penjualan warungmu.").setGravity(Gravity.CENTER);
        Kit.button(body, "Login", 0, "arrowright", this::login);
        Kit.button(body, "Registrasi", 4, this::register);
        TextView server = Kit.small(body, "Atur alamat server");
        server.setTextColor(Kit.color(this, R.color.green));
        server.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
        server.setGravity(Gravity.CENTER);
        server.setPadding(0, Kit.dp(this, 18), 0, Kit.dp(this, 10));
        server.setOnClickListener(v -> Kit.ask(this, "Server",
                "Alamat server", Kit.TEXT | InputType.TYPE_TEXT_VARIATION_URI, Session.url(), "Simpan", false, url -> {
            String full = url.endsWith("/") ? url : url + "/";
            if (okhttp3.HttpUrl.parse(full) == null) { Kit.fail(this, "Alamat tidak valid."); return; }
            Session.setUrl(full);
            Api.rebuild();
            welcome();
        }));
        // bantuan: ikon kontak yang langsung membuka aplikasinya
        LinearLayout help = Kit.box(body, false);
        help.setGravity(Gravity.CENTER_HORIZONTAL);
        Api.send(Api.service.get("api/public/config"), x -> {
            JsonObject c = Kit.obj(Kit.obj(x), "contact");
            boolean any = false;
            for (String[] k : Contacts.KINDS) any |= !Kit.s(c, k[1]).isEmpty();
            if (!any) return;
            help.removeAllViews();
            Kit.small(help, "Butuh bantuan?").setGravity(Gravity.CENTER);
            Contacts.bar(help, c);
        }, (code, m) -> {});
        Kit.small(body, "Versi 1.0.0").setGravity(Gravity.CENTER);
        reveal();
    }
    private void login() {
        start("Masuk ke warungmu", "Lanjutkan mengelola warungmu", false);
        EditText email = Kit.input(body, "Email", "", Kit.EMAIL, "mail"), pass = Kit.input(body, "Password", "", Kit.PASSWORD, "lock");
        submit("Login", () -> Api.service.login(Kit.map("email", Kit.str(email), "password", pass.getText().toString())));
        Kit.button(body, "Lupa password?", 4, this::forgot);
        reveal();
    }
    private void register() {
        start("Buat akun warung", "Daftar gratis dan mulai catat HPP", false);
        EditText name = Kit.input(body, "Nama lengkap", "", Kit.TEXT, "user"), store = Kit.input(body, "Nama warung", "", Kit.TEXT, "store"),
                phone = Kit.input(body, "Telepon", "", InputType.TYPE_CLASS_PHONE, "phone"), email = Kit.input(body, "Email", "", Kit.EMAIL, "mail"),
                pass = Kit.input(body, "Password (min. 8, huruf dan angka)", "", Kit.PASSWORD, "lock"),
                confirm = Kit.input(body, "Ulangi password", "", Kit.PASSWORD, "lock");
        submit("Daftar", () -> {
            if (!pass.getText().toString().equals(confirm.getText().toString())) {
                Kit.fail(this, "Konfirmasi password tidak cocok.");
                return null;
            }
            Map<String, Object> m = Kit.map("name", Kit.str(name), "store_name", Kit.str(store), "email", Kit.str(email),
                    "password", pass.getText().toString());
            if (!Kit.str(phone).isEmpty()) m.put("phone", Kit.str(phone));
            return Api.service.register(m);
        });
        reveal();
    }
    private interface Request { retrofit2.Call<Envelope<Auth>> create(); }

    private void submit(String label, Request request) {
        MaterialButton[] button = new MaterialButton[1];
        button[0] = Kit.button(body, label, 0, () -> {
            retrofit2.Call<Envelope<Auth>> call = request.create();
            if (call == null) return;
            button[0].setEnabled(false);
            Api.send(call, auth -> {
                Session.save(auth.token);
                Session.setRole(auth.user.role);
                startActivity(new Intent(this, MainActivity.class));
                finish();
            }, (c, m) -> { button[0].setEnabled(true); Kit.fail(this, m); });
        });
    }
    private void forgot() {
        start("Lupa password", "Kami bantu atur ulang passwordmu", false);
        Kit.text(body, "Kami kirim link reset ke email Anda. Link berlaku 30 menit.", 14, R.color.muted, false);
        EditText email = Kit.input(body, "Email", "", Kit.EMAIL, "mail");
        Kit.button(body, "Kirim link reset", 0, () -> Api.send(Api.service.post("api/auth/forgot-password", Kit.map("email", Kit.str(email))),
                x -> Kit.info(this, "Cek email", Kit.s(Kit.obj(x), "message")), (c, m) -> Kit.fail(this, m)));
        Kit.button(body, "Saya sudah punya link reset", 4, this::reset);
        reveal();
    }
    private void reset() {
        start("Password baru", "Buat password baru yang kuat", false);
        EditText link = Kit.input(body, "Tempel link reset dari email", "", Kit.TEXT, "key"),
                pass = Kit.input(body, "Password baru", "", Kit.PASSWORD, "lock"), confirm = Kit.input(body, "Ulangi password", "", Kit.PASSWORD, "lock");
        Kit.button(body, "Simpan password", 0, () -> {
            String token = Kit.str(link);
            int at = token.indexOf("token=");
            if (at >= 0) token = android.net.Uri.decode(token.substring(at + 6));
            Api.send(Api.service.post("api/auth/reset-password", Kit.map("token", token, "password", pass.getText().toString(),
                    "confirm_password", confirm.getText().toString())), x -> {
                Kit.toast(this, "Password diganti. Silakan login.");
                login();
            }, (c, m) -> Kit.fail(this, m));
        });
        reveal();
    }
}
