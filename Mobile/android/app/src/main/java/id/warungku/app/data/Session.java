package id.warungku.app.data;

import android.content.Context;
import android.content.SharedPreferences;
import androidx.security.crypto.EncryptedSharedPreferences;
import androidx.security.crypto.MasterKey;

/** Sesi login disimpan terenkripsi (AES-256) di SharedPreferences. */
public final class Session {
    private static final String DEFAULT_URL = "http://10.0.2.2:3000/"; // localhost komputer dari emulator
    private static SharedPreferences pref;

    public static void init(Context c) {
        try {
            MasterKey key = new MasterKey.Builder(c).setKeyScheme(MasterKey.KeyScheme.AES256_GCM).build();
            pref = EncryptedSharedPreferences.create(c, "session", key,
                    EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
                    EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM);
        } catch (Exception e) {
            throw new IllegalStateException("Penyimpanan aman tidak tersedia", e);
        }
    }
    public static String token() { return pref.getString("token", null); }
    public static void save(String token) { pref.edit().putString("token", token).apply(); }
    public static void clear() { pref.edit().remove("token").remove("role").apply(); }
    public static String url() { return pref.getString("url", DEFAULT_URL); }
    public static void setUrl(String u) { pref.edit().putString("url", u).apply(); }
    public static boolean isAdmin() { return "admin".equals(pref.getString("role", "")); }
    public static void setRole(String r) { pref.edit().putString("role", r).apply(); }
    public static boolean flag(String key, boolean def) { return pref.getBoolean(key, def); }
    public static void setFlag(String key, boolean v) { pref.edit().putBoolean(key, v).apply(); }
    public static String lang() { return pref.getString("lang", "id"); }
    public static void setLang(String l) { pref.edit().putString("lang", l).apply(); }
}
