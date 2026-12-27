package com.xinjiaoyu.plus;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;
import java.io.IOException;

/**
 * 极简文件 Provider：给系统安装器和 WebView 提供 content:// 地址。
 * 项目没有引入 AndroidX，所以这里自己实现一个最小版本（只读、只允许访问本应用的私有目录）。
 */
public class XjyFileProvider extends ContentProvider {

    public static final String AUTHORITY = "com.xinjiaoyu.plus.files";

    public static Uri uriFor(Context ctx, File f) {
        return new Uri.Builder()
                .scheme("content")
                .authority(AUTHORITY)
                .appendPath("f")
                .appendPath(f.getAbsolutePath())
                .build();
    }

    private File resolve(Uri uri) throws FileNotFoundException {
        String p = uri.getPath();
        if (p == null || !p.startsWith("/f/")) throw new FileNotFoundException("bad uri");
        File f = new File(p.substring(2));
        Context ctx = getContext();
        if (ctx == null) throw new FileNotFoundException("no context");
        try {
            String canon = f.getCanonicalPath();
            String cache = ctx.getCacheDir().getCanonicalPath();
            String files = ctx.getFilesDir().getCanonicalPath();
            File ext = ctx.getExternalFilesDir(null);
            String extPath = ext == null ? null : ext.getCanonicalPath();
            boolean ok = canon.startsWith(cache) || canon.startsWith(files) || (extPath != null && canon.startsWith(extPath));
            if (!ok) throw new FileNotFoundException("not allowed");
            return f;
        } catch (IOException e) {
            throw new FileNotFoundException("io");
        }
    }

    @Override
    public boolean onCreate() {
        return true;
    }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        File f = resolve(uri);
        if (!f.exists()) throw new FileNotFoundException("not found");
        return ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override
    public Cursor query(Uri uri, String[] projection, String selection, String[] selectionArgs, String sortOrder) {
        File f;
        try {
            f = resolve(uri);
        } catch (Exception e) {
            return null;
        }
        String[] cols = {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
        MatrixCursor c = new MatrixCursor(cols, 1);
        c.addRow(new Object[]{f.getName(), f.length()});
        return c;
    }

    @Override
    public String getType(Uri uri) {
        String p = uri.getPath();
        String name = p == null ? "" : p.toLowerCase();
        if (name.endsWith(".apk")) return "application/vnd.android.package-archive";
        if (name.endsWith(".png")) return "image/png";
        if (name.endsWith(".jpg") || name.endsWith(".jpeg")) return "image/jpeg";
        if (name.endsWith(".webp")) return "image/webp";
        return "application/octet-stream";
    }

    @Override
    public Uri insert(Uri uri, ContentValues values) {
        throw new UnsupportedOperationException();
    }

    @Override
    public int delete(Uri uri, String selection, String[] selectionArgs) {
        return 0;
    }

    @Override
    public int update(Uri uri, ContentValues values, String selection, String[] selectionArgs) {
        return 0;
    }
}
