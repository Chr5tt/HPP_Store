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
/** Pusat perubahan data: profil, toko, password. */
public class EditHubPage extends Page {
    @Override boolean live() { return false; }
    @Override void build() {
        scroll();
        title("Ubah Profil");
        subtitle("Perbarui data akun Anda");
        Kit.menu(body, "user", "Profil akun", () -> open(EditProfilePage.class));
        if (!Session.isAdmin()) Kit.menu(body, "store", "Data toko", () -> open(StorePage.class));
        Kit.menu(body, "lock", "Ganti Password", () -> open(PasswordPage.class));
        reveal();
    }
}
