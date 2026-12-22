package id.warungku.app;

import android.app.Application;
import androidx.appcompat.app.AppCompatDelegate;
import id.warungku.app.data.Api;
import id.warungku.app.data.Session;

public class App extends Application {
    @Override public void onCreate() {
        super.onCreate();
        Session.init(this);
        Api.rebuild();
        id.warungku.app.ui.Lang.init(this);
        AppCompatDelegate.setDefaultNightMode(Session.flag("dark_mode", false)
                ? AppCompatDelegate.MODE_NIGHT_YES : AppCompatDelegate.MODE_NIGHT_NO);
    }
}
