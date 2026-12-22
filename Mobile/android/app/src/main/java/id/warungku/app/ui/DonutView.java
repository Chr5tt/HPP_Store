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
import android.graphics.*;

/** Donat ringkasan keuangan: laba (hijau) dan HPP (oranye); teks di tengah. */
public class DonutView extends View {
    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
    private float[] values;
    private int[] colors;
    private String top, middle, bottom;

    public DonutView(Context c) { super(c); }

    static void add(ViewGroup parent, float[] values, int[] colors, String top, String middle, String bottom) {
        DonutView d = new DonutView(parent.getContext());
        d.values = values; d.colors = colors; d.top = top; d.middle = middle; d.bottom = bottom;
        d.setContentDescription(top + " " + middle + " " + bottom);
        int size = Kit.dp(parent.getContext(), 190);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(size, size);
        lp.gravity = Gravity.CENTER_HORIZONTAL;
        parent.addView(d, lp);
    }
    @Override protected void onDraw(Canvas c) {
        float w = getWidth(), stroke = w * .11f, total = 0;
        for (float v : values) total += v;
        RectF r = new RectF(stroke, stroke, w - stroke, w - stroke);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(stroke);
        p.setColor(Kit.color(getContext(), R.color.line));
        c.drawOval(r, p);
        float start = -90;
        for (int i = 0; total > 0 && i < values.length; i++) {
            float sweep = values[i] / total * 360;
            p.setColor(colors[i]);
            c.drawArc(r, start, Math.max(0, sweep - 1.5f), false, p);
            start += sweep;
        }
        p.setStyle(Paint.Style.FILL);
        p.setTextAlign(Paint.Align.CENTER);
        p.setColor(Kit.color(getContext(), R.color.muted));
        p.setTextSize(w * .07f);
        c.drawText(top, w / 2, w * .44f, p);
        p.setColor(Kit.color(getContext(), R.color.text));
        p.setTextSize(w * .105f);
        p.setFakeBoldText(true);
        c.drawText(middle, w / 2, w * .56f, p);
        p.setFakeBoldText(false);
        p.setColor(Kit.color(getContext(), R.color.muted));
        p.setTextSize(w * .07f);
        c.drawText(bottom, w / 2, w * .66f, p);
    }
}
