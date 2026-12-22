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
public class CategoriesPage extends Page {
    @Override void build() {
        title("Kategori Produk");
        subtitle("Atur kategori produk yang digunakan seluruh pengguna.");
        RowAdapter<Category> adapter = list((h, c) -> {
            h.set("tag", c.name, "", "");
            h.action("trash", "Hapus kategori", true, () -> Kit.confirm(requireContext(), "Hapus kategori", "Hapus kategori \"" + c.name
                    + "\"? Produk yang memakai kategori ini tidak ikut terhapus, tetapi kategorinya menjadi \"Tanpa kategori\".",
                    () -> send(Api.service.del("api/admin/categories/" + c.id), x -> load())));
        }, c -> {});
        fab(() -> Kit.ask(requireContext(), "Tambah kategori", "Nama kategori", Kit.TEXT,
                name -> send(Api.service.post("api/admin/categories", Kit.map("name", name)), x -> { Kit.toast(requireContext(), "Kategori ditambahkan."); load(); })));
        observe("categories", (List<Category> x) -> show(adapter, x, "Belum ada kategori."));
    }
    @Override void load() { vm.load("categories", Api.service.categories()); }
}
