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
import android.animation.ValueAnimator;
import android.graphics.*;

/** Grafik garis (1 seri) atau batang berkelompok (1-2 seri). */
public class ChartView extends View {
    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
    private float[][] series = new float[0][];
    private String[] labels = new String[0];
    private boolean bars;
    private float grow = 1;

    public ChartView(Context c) { super(c); }

    static void add(ViewGroup parent, float[][] data, String[] labels, boolean bars, String description) {
        ChartView chart = new ChartView(parent.getContext());
        chart.series = data;
        chart.labels = labels;
        chart.bars = bars;
        chart.setContentDescription(description);
        parent.addView(chart, new LinearLayout.LayoutParams(-1, Kit.dp(parent.getContext(), 180)));
        if (Session.flag("animations", true)) {
            ValueAnimator a = ValueAnimator.ofFloat(0, 1);
            a.addUpdateListener(x -> { chart.grow = (float) x.getAnimatedValue(); chart.invalidate(); });
            a.setDuration(500).start();
        }
    }
    @Override protected void onDraw(Canvas c) {
        if (series.length == 0 || series[0].length == 0) return;
        int n = series[0].length;
        float w = getWidth(), h = getHeight() - Kit.dp(getContext(), 22), max = 1, step = w / n;
        for (float[] s : series) for (float v : s) max = Math.max(max, v);
        int green = Kit.color(getContext(), R.color.green), mid = Kit.color(getContext(), R.color.barMid);
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(2);
        p.setColor(Kit.color(getContext(), R.color.line));
        for (int i = 0; i <= 3; i++) c.drawLine(0, h * i / 3 + 2, w, h * i / 3 + 2, p);
        p.setStyle(Paint.Style.FILL);
        if (bars) {
            int k = series.length;
            float bw = step * .7f / k;
            for (int j = 0; j < k; j++) {
                p.setColor(k == 1 || j == 1 ? green : mid);
                for (int i = 0; i < n; i++) {
                    float x = step * i + step * .15f + bw * j, y = h - (h - 10) * (series[j][i] / max) * grow;
                    c.drawRoundRect(x, y, x + bw - 2, h, 8, 8, p);
                }
            }
        } else {
            Path path = new Path();
            for (int i = 0; i < n; i++) {
                float x = step * i + step / 2, y = h - (h - 10) * (series[0][i] / max) * grow;
                if (i == 0) path.moveTo(x, y); else path.lineTo(x, y);
            }
            Path fill = new Path(path);
            fill.lineTo(step * (n - 1) + step / 2, h);
            fill.lineTo(step / 2, h);
            fill.close();
            p.setShader(new LinearGradient(0, 0, 0, h, (green & 0x00FFFFFF) | 0x55000000, green & 0x00FFFFFF, Shader.TileMode.CLAMP));
            c.drawPath(fill, p);
            p.setShader(null);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(Kit.dp(getContext(), 3));
            p.setStrokeJoin(Paint.Join.ROUND);
            p.setColor(green);
            c.drawPath(path, p);
            p.setStyle(Paint.Style.FILL);
        }
        p.setColor(Kit.color(getContext(), R.color.muted));
        p.setTextSize(Kit.dp(getContext(), 10));
        p.setTextAlign(Paint.Align.CENTER);
        int every = Math.max(1, (int) Math.ceil(n / 7.0));
        for (int i = 0; i < n; i += every) c.drawText(labels[i], step * i + step / 2, getHeight() - 6, p);
    }
}
