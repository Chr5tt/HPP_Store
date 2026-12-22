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
public class CalculatorPage extends Page {
    @Override boolean live() { return false; }
    @Override void build() {
        scroll();
        title("Kalkulator HPP");
        subtitle("Simulasikan biaya produksi tanpa menyimpan produk.");
        LinearLayout hint = Kit.card(body, R.color.soft);
        LinearLayout r = Kit.box(hint, true);
        Kit.icon(r, "info", 22, R.color.green);
        Kit.text(r, "Hitung HPP dengan mudah tanpa menyimpan produk.", 14, R.color.text, false).setPadding(Kit.dp(requireContext(), 10), 0, 0, 0);
        LinearLayout input = Kit.card(body, R.color.surface);
        Kit.heading(input, "Input perhitungan");
        EditText portions = Kit.stepper(input, "Jumlah porsi", "1");
        EditText price = Kit.input(input, "Harga jual (Rp)", "", Kit.NUMBER, "wallet");
        EditText target = Kit.input(input, "Target margin (%)", "50", Kit.NUMBER);
        LinearLayout result = Kit.box(body, false);
        CostEditor[] editor = new CostEditor[1];
        Runnable update = () -> {
            if (editor[0] == null) return;
            result.removeAllViews();
            double t = Kit.num(target);
            Kit.hppSummary(result, Hpp.calc(Math.max(1, Kit.num(portions)), editor[0].costs(), Kit.num(price), t), t,
                    suggested -> price.setText(String.valueOf(suggested)));
        };
        editor[0] = new CostEditor(body, update);
        body.removeView(result);
        body.addView(result);
        editor[0].add(new Cost("bahan", "", "", 0));
        for (EditText e : new EditText[]{portions, price, target}) e.addTextChangedListener(Kit.watch(s -> update.run()));
        update.run();
        Kit.button(body, "Hitung Lagi", 1, "refresh", update);
    }
}
