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
public class EditProfilePage extends Page {
    @Override boolean live() { return false; }
    @Override void build() {
        scroll();
        title("Profil akun");
        subtitle("Data pribadi yang tampil di akun Anda.");
        send(Api.service.me(), me -> {
            LinearLayout card = Kit.card(body, R.color.surface);
            EditText name = Kit.input(card, "Nama", me.user.name, Kit.TEXT, "user"), email = Kit.input(card, "Email", me.user.email, Kit.EMAIL, "mail"),
                    phone = Kit.input(card, "Telepon", me.user.phone, InputType.TYPE_CLASS_PHONE, "phone"),
                    address = Kit.input(card, "Alamat", me.user.address, Kit.TEXT, "pin");
            Kit.button(card, "Simpan Perubahan", 0, "check", () -> send(Api.service.updateProfile(Kit.map("name", Kit.str(name),
                    "email", Kit.str(email), "phone", Kit.str(phone), "address", Kit.str(address))), x -> close("Profil tersimpan.")));
        });
    }
}
