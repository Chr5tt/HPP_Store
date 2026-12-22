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
public class ActivityPage extends Page {
    @Override void build() {
        scroll();
        title("Aktivitas terbaru");
        subtitle("Kejadian terakhir di akun Anda");
        observe("activity", (JsonElement x) -> {
            body.removeAllViews();
            Feed.activity(Kit.card(body, R.color.surface), Kit.arr(Kit.obj(x).get("activity")), 50);
        });
    }
    @Override void load() { vm.load("activity", Api.service.get("api/dashboard/overview?tz=" + Kit.tz())); }
}
