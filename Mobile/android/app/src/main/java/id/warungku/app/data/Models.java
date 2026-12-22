package id.warungku.app.data;

import java.util.List;

/** Bentuk JSON dari API; di-parse otomatis oleh GSON. */
public final class Models {
    public static class Envelope<T> { public T data; }
    public static class Auth { public String token; public User user; }
    public static class User { public int id; public String name, email, phone, address, role; public boolean must_change_password; }
    public static class Store { public String name, open_time, close_time, address; }
    public static class Me { public User user; public Store store; public int unread_notifications; }
    public static class Summary { public int products_count; public long total_sales, total_revenue; }
    public static class Category {
        public Integer id; public String name;
        public Category(Integer id, String name) { this.id = id; this.name = name; }
        @Override public String toString() { return name; }
    }
    public static class Cost {
        public String kind, name, emoji; public long amount;
        public Cost(String kind, String name, String emoji, long amount) {
            this.kind = kind; this.name = name; this.emoji = emoji; this.amount = amount;
        }
    }
    public static class Product {
        public int id, portions, stock; public Integer category_id;
        public String name, emoji; public Category category;
        public long selling_price, hpp_per_portion, profit_per_portion;
        public Double margin_percent; public List<Cost> items; public User User;
        public List<History> history;
    }
    public static class History { public long hpp_per_portion, selling_price; public Double margin_percent; public String created_at; }
    public static class ProductBody {
        public double target_margin = 50;
        public String name, emoji; public Integer category_id;
        public int portions; public long selling_price; public List<Cost> items;
    }
    public static class Sale {
        public int id, quantity; public long unit_price, unit_hpp; public String sold_at; public Product product;
    }
}
