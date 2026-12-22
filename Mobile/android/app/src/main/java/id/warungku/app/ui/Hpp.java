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
/** Rumus HPP yang sama dengan website dan backend. */
final class Hpp {
    static final class Result {
        long totalBahan, totalBiaya, total, perPortion, profit, suggested;
        Double margin;
    }
    static String level(Double m) {
        if (m == null) return "unknown";
        if (m < 0) return "loss";
        if (m < 30) return "low";
        if (m < 50) return "fair";
        return "good";
    }
    static Result calc(long portions, List<Cost> items, long price, double target) {
        Result r = new Result();
        for (Cost c : items) if ("bahan".equals(c.kind)) r.totalBahan += c.amount; else r.totalBiaya += c.amount;
        r.total = r.totalBahan + r.totalBiaya;
        r.perPortion = portions > 0 ? Math.round((double) r.total / portions) : 0;
        r.profit = price - r.perPortion;
        r.margin = price > 0 ? Math.round(r.profit * 1000.0 / price) / 10.0 : null;
        double t = Math.min(95, Math.max(0, target));
        r.suggested = r.perPortion > 0 ? (long) Math.ceil(r.perPortion / (1 - t / 100) / 500) * 500 : 0;
        return r;
    }
}
