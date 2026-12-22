package id.warungku.app.data;

import android.os.Build;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import java.io.IOException;
import java.net.SocketTimeoutException;
import java.util.concurrent.TimeUnit;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.logging.HttpLoggingInterceptor;
import retrofit2.*;
import retrofit2.converter.gson.GsonConverterFactory;

/** Klien Retrofit + penanganan error (401, 404, timeout). Retrofit berjalan di background thread. */
public final class Api {
    public static OkHttpClient http;
    public static ApiService service;

    public interface Ok<T> { void run(T data); }
    public interface Fail { void run(int code, String message); }

    public static void rebuild() {
        HttpLoggingInterceptor log = new HttpLoggingInterceptor();
        log.setLevel(HttpLoggingInterceptor.Level.BASIC); // tampil di Logcat, tanpa password/token
        http = new OkHttpClient.Builder()
                .connectTimeout(10, TimeUnit.SECONDS).readTimeout(20, TimeUnit.SECONDS)
                .addInterceptor(chain -> {
                    Request.Builder b = chain.request().newBuilder()
                            .header("X-Device-Model", Build.MODEL.replaceAll("[^\\x20-\\x7E]", ""));
                    if (Session.token() != null) b.header("Authorization", "Bearer " + Session.token());
                    return chain.proceed(b.build());
                })
                .addInterceptor(log).build();
        service = new Retrofit.Builder().baseUrl(Session.url()).client(http)
                .addConverterFactory(GsonConverterFactory.create()).build().create(ApiService.class);
    }

    public static <T> void send(Call<Models.Envelope<T>> call, Ok<T> ok, Fail fail) {
        call.enqueue(new Callback<Models.Envelope<T>>() {
            @Override public void onResponse(Call<Models.Envelope<T>> c, Response<Models.Envelope<T>> r) {
                if (r.isSuccessful() && r.body() != null) ok.run(r.body().data);
                else fail.run(r.code(), message(r));
            }
            @Override public void onFailure(Call<Models.Envelope<T>> c, Throwable t) {
                if (c.isCanceled()) return;
                fail.run(0, t instanceof SocketTimeoutException ? "Server terlalu lama merespons."
                        : "Tidak bisa terhubung ke server. Periksa jaringan dan alamat server.");
            }
        });
    }

    private static String message(Response<?> r) {
        try {
            JsonObject e = JsonParser.parseString(r.errorBody().string()).getAsJsonObject().getAsJsonObject("error");
            if (e.has("details") && e.get("details").isJsonObject()) {
                for (String k : e.getAsJsonObject("details").keySet())
                    return e.getAsJsonObject("details").get(k).getAsString();
            }
            return e.get("message").getAsString();
        } catch (IOException | RuntimeException ex) {
            return r.code() == 404 ? "Data tidak ditemukan." : "Terjadi kesalahan (" + r.code() + ").";
        }
    }
}
