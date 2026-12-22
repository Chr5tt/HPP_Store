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
public class PageActivity extends BaseActivity {
    static void open(Context c, Class<? extends Page> page, Object... args) {
        Intent i = new Intent(c, PageActivity.class).putExtra("page", page.getName()); // Intent eksplisit
        for (int k = 0; k < args.length; k += 2) {
            if (args[k + 1] instanceof Integer) i.putExtra((String) args[k], (Integer) args[k + 1]);
            else i.putExtra((String) args[k], String.valueOf(args[k + 1]));
        }
        c.startActivity(i);
    }
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        FrameLayout host = new FrameLayout(this);
        host.setId(R.id.host);
        setContentView(host);
        if (b != null) return;
        Page page = (Page) getSupportFragmentManager().getFragmentFactory()
                .instantiate(getClassLoader(), getIntent().getStringExtra("page"));
        page.setArguments(getIntent().getExtras());
        getSupportFragmentManager().beginTransaction().replace(R.id.host, page).commit();
    }
}
