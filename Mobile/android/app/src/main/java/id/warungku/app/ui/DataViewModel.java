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
import androidx.lifecycle.LiveData;
import androidx.lifecycle.MutableLiveData;
import androidx.lifecycle.ViewModel;
import retrofit2.Call;

/** MVVM: halaman mengamati LiveData; ViewModel memuat data dari API (Retrofit). */
public class DataViewModel extends ViewModel {
    public final MutableLiveData<String> error = new MutableLiveData<>();
    public final MutableLiveData<Boolean> expired = new MutableLiveData<>();
    private final Map<String, MutableLiveData<Object>> data = new HashMap<>();
    private final Map<String, Call<?>> running = new HashMap<>();
    private final Map<String, String> last = new HashMap<>();
    private final Gson gson = new Gson();

    @SuppressWarnings("unchecked")
    <T> LiveData<T> live(String key) {
        return (LiveData<T>) data.computeIfAbsent(key, k -> new MutableLiveData<>());
    }
    <T> void load(String key, Call<Envelope<T>> call) {
        live(key);
        Call<?> old = running.put(key, call);
        if (old != null) old.cancel(); // hasil lama tidak menimpa hasil baru
        Api.send(call, value -> {
            // data yang sama tidak diteruskan lagi, supaya layar tidak berkedip saat sinkron realtime
            String json = gson.toJson(value);
            if (json.equals(last.get(key))) return;
            last.put(key, json);
            data.get(key).setValue(value);
        }, this::fail);
    }
    void fail(int code, String message) {
        if (code == 401) expired.setValue(true); else error.setValue(message);
    }
}
