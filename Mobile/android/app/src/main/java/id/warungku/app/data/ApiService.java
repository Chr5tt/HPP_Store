package id.warungku.app.data;

import id.warungku.app.data.Models.*;
import java.util.List;
import java.util.Map;
import com.google.gson.JsonElement;
import retrofit2.Call;
import retrofit2.http.*;

public interface ApiService {
    @POST("api/auth/login") Call<Envelope<Auth>> login(@Body Map<String, Object> body);
    @POST("api/auth/register") Call<Envelope<Auth>> register(@Body Map<String, Object> body);
    @POST("api/auth/logout") Call<Envelope<Object>> logout();
    @GET("api/auth/me") Call<Envelope<Me>> me();
    @PUT("api/profile") Call<Envelope<User>> updateProfile(@Body Map<String, Object> body);
    @GET("api/dashboard") Call<Envelope<Summary>> summary();
    @GET("api/categories") Call<Envelope<List<Category>>> categories();

    @GET("api/products?limit=100") Call<Envelope<List<Product>>> products(@Query("q") String q, @Query("sort") String sort);
    @GET("api/products/{id}") Call<Envelope<Product>> product(@Path("id") int id);
    @POST("api/products") Call<Envelope<Product>> create(@Body ProductBody body);
    @PUT("api/products/{id}") Call<Envelope<Product>> update(@Path("id") int id, @Body ProductBody body);
    @DELETE("api/products/{id}") Call<Envelope<Object>> delete(@Path("id") int id);
    @POST("api/products/{id}/stock") Call<Envelope<Product>> addStock(@Path("id") int id, @Body Map<String, Object> body);

    @GET("api/sales?limit=200") Call<Envelope<List<Sale>>> sales();
    @POST("api/products/{id}/sales") Call<Envelope<Sale>> sell(@Path("id") int id, @Body Map<String, Object> body);
    @HTTP(method = "DELETE", path = "api/sales/{id}", hasBody = true)
    Call<Envelope<Object>> deleteSale(@Path("id") int id, @Body Map<String, Object> body);

    // Endpoint lain (laporan, notifikasi, pengaturan, admin)
    @GET Call<Envelope<JsonElement>> get(@Url String path);
    @POST Call<Envelope<JsonElement>> post(@Url String path, @Body Object body);
    @PUT Call<Envelope<JsonElement>> put(@Url String path, @Body Object body);
    @DELETE Call<Envelope<JsonElement>> del(@Url String path);
}
