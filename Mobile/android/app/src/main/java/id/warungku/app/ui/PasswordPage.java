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
import androidx.activity.OnBackPressedCallback;

public class PasswordPage extends Page {
    @Override boolean live() { return false; }
    @Override void build() {
        scroll();
        title("Ganti password");
        subtitle("Gunakan password yang kuat dan belum pernah Anda pakai.");
        boolean forced = requireArguments().getInt("forced") == 1;
        LinearLayout card = Kit.card(body, R.color.surface);
        if (forced) {
            Kit.text(card, "Anda memakai password sementara. Buat password baru untuk melanjutkan.", 14, R.color.danger, true);
            requireActivity().getOnBackPressedDispatcher().addCallback(getViewLifecycleOwner(), new OnBackPressedCallback(true) {
                @Override public void handleOnBackPressed() { requireActivity().finishAffinity(); }
            });
        }
        EditText old = Kit.input(card, "Password saat ini", "", Kit.PASSWORD, "lock"),
                fresh = Kit.input(card, "Password baru", "", Kit.PASSWORD, "key"), confirm = Kit.input(card, "Ulangi password baru", "", Kit.PASSWORD, "key");
        Kit.small(card, "Minimal 8 karakter, berisi huruf dan angka.");
        Kit.button(card, "Ganti Password", 0, "check", () -> send(Api.service.post("api/auth/change-password", Kit.map(
                "current_password", old.getText().toString(), "new_password", fresh.getText().toString(),
                "confirm_password", confirm.getText().toString())), x -> close("Password diganti.")));
    }
}
