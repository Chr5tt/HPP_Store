package id.warungku.app.data;

import android.os.Handler;
import android.os.Looper;
import androidx.lifecycle.LiveData;
import androidx.lifecycle.MutableLiveData;
import java.util.concurrent.TimeUnit;
import okhttp3.Request;
import okhttp3.Response;
import okhttp3.sse.EventSource;
import okhttp3.sse.EventSourceListener;
import okhttp3.sse.EventSources;

/**
 * Realtime dengan website: mendengarkan GET /api/events (Server-Sent Events).
 * Setiap kali data berubah (dari web atau HP), layar yang aktif memuat ulang datanya.
 */
public final class LiveSync {
    private static final Handler main = new Handler(Looper.getMainLooper());
    private static final MutableLiveData<Long> tick = new MutableLiveData<>();
    private static final Runnable emit = () -> tick.setValue(System.nanoTime());
    private static final Runnable retry = LiveSync::connect;
    private static EventSource source;
    private static int screens;

    public static LiveData<Long> changes() { return tick; }
    public static void start() { if (screens++ == 0) connect(); }
    public static void stop() {
        if (--screens > 0) return;
        main.removeCallbacks(retry);
        if (source != null) source.cancel();
        source = null;
    }

    private static void connect() {
        if (screens <= 0 || Session.token() == null) return;
        Request req = new Request.Builder().url(Session.url() + "api/events").build();
        source = EventSources.createFactory(Api.http.newBuilder().readTimeout(0, TimeUnit.SECONDS).build())
                .newEventSource(req, new EventSourceListener() {
                    @Override public void onEvent(EventSource s, String id, String type, String data) {
                        // "ready" = baru tersambung (ulang), "change" = ada data berubah
                        main.removeCallbacks(emit);
                        main.postDelayed(emit, 300);
                    }
                    @Override public void onClosed(EventSource s) { again(s); }
                    @Override public void onFailure(EventSource s, Throwable t, Response r) { again(s); }
                });
    }

    private static void again(EventSource failed) {
        main.post(() -> {
            if (failed != source) return;
            main.removeCallbacks(retry);
            main.postDelayed(retry, 3000);
        });
    }
}
