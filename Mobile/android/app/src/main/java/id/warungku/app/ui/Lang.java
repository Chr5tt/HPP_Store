package id.warungku.app.ui;

import android.content.Context;
import com.google.gson.Gson;
import com.google.gson.reflect.TypeToken;
import id.warungku.app.data.Session;
import java.io.InputStreamReader;
import java.util.Map;

/** Bahasa Indonesia/Inggris memakai kamus yang sama dengan website (assets/en.json). */
public final class Lang {
    private static Map<String, String> en;

    public static void init(Context c) {
        try (InputStreamReader r = new InputStreamReader(c.getAssets().open("en.json"), "UTF-8")) {
            en = new Gson().fromJson(r, new TypeToken<Map<String, String>>() {}.getType());
        } catch (Exception e) { en = null; }
    }
    static String t(String s) {
        if (s == null || en == null || !"en".equals(Session.lang())) return s;
        String v = en.get(s);
        return v == null ? s : v;
    }
}
