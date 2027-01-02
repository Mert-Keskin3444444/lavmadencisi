package tr.com.lavaminer;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Iterator;

/**
 * The files of the game in one language: the copy inside the app, or a newer one downloaded from the site.
 * The site's surum.json lists every file with its hash. A new version is used only once all of it is here and every hash fits,
 * so the game never runs on a mix of two versions and always opens without a connection.
 */
final class Paket {
    /** Opens a file by its path inside the game folder, or throws when it is not there. */
    interface Kaynak { InputStream ac(String yol) throws IOException; }

    static final String LISTE = "surum.json";
    private static final int EN_BUYUK = 20 << 20;

    private final Kaynak gomulu;
    private final File kok;
    private volatile File indirilen; // null: the copy inside the app

    /** kok: where downloads of this language are kept, one folder for each version. */
    Paket(Kaynak gomulu, File kok) {
        this.gomulu = gomulu;
        this.kok = kok;
        File[] hepsi = kok.listFiles();
        if (hepsi != null) for (File d : hepsi) {
            // a folder gets its final name only when it is complete
            if (indirilen == null && !d.getName().endsWith(".yarim") && new File(d, LISTE).isFile()) indirilen = d;
            else sil(d);
        }
    }

    boolean indirilmisMi() { return indirilen != null; }

    InputStream ac(String yol) throws IOException {
        if (!temiz(yol)) throw new IOException("bad path");
        File d = indirilen;
        return d == null ? gomulu.ac(yol) : new FileInputStream(new File(d, yol));
    }

    /** Goes back to the copy inside the app. */
    synchronized void birak() {
        indirilen = null;
        File[] hepsi = kok.listFiles();
        if (hepsi != null) for (File d : hepsi) sil(d);
    }

    /** Looks for a newer version and downloads it. True when the game now reads from a new version. */
    synchronized boolean guncelle(Kaynak site) throws IOException, JSONException {
        byte[] ham = oku(site.ac(LISTE));
        JSONObject yeni = new JSONObject(new String(ham, StandardCharsets.UTF_8));
        JSONObject simdi = new JSONObject(new String(oku(ac(LISTE)), StandardCharsets.UTF_8));
        String v = yeni.getString("v");
        if (v.equals(simdi.getString("v"))) return false;
        if (!v.matches("[0-9a-f]{8,64}")) throw new IOException("bad version");
        JSONObject dosyalar = yeni.getJSONObject("files"), eski = simdi.getJSONObject("files");
        if (!dosyalar.has("index.html")) throw new IOException("bad list");

        File yarim = new File(kok, v + ".yarim"), tam = new File(kok, v);
        sil(yarim);
        try {
            for (Iterator<String> i = dosyalar.keys(); i.hasNext(); ) {
                String yol = i.next(), ozet = dosyalar.getString(yol);
                if (!temiz(yol)) throw new IOException("bad path");
                byte[] b = ozet.equals(eski.optString(yol)) ? oku(ac(yol)) : null;
                if (b == null || !ozet(b).equals(ozet)) b = oku(site.ac(yol));
                if (!ozet(b).equals(ozet)) throw new IOException("half published: " + yol); // the next look tries again
                yaz(new File(yarim, yol), b);
            }
            yaz(new File(yarim, LISTE), ham);
            sil(tam);
            if (!yarim.renameTo(tam)) throw new IOException("rename");
        } finally {
            sil(yarim);
        }
        // the folder before this one stays until the next start: the page may still be reading from it
        indirilen = tam;
        File[] hepsi = kok.listFiles();
        if (hepsi != null) for (File d : hepsi) if (!d.equals(tam)) new File(d, LISTE).delete();
        return true;
    }

    static boolean temiz(String yol) {
        if (yol.isEmpty() || yol.startsWith("/") || !yol.matches("[\\w./-]+")) return false;
        for (String p : yol.split("/", -1)) if (p.isEmpty() || p.equals(".") || p.equals("..")) return false;
        return true;
    }

    static String ozet(byte[] b) {
        try {
            byte[] h = MessageDigest.getInstance("SHA-256").digest(b);
            StringBuilder s = new StringBuilder();
            for (int i = 0; i < 8; i++) s.append(Character.forDigit(h[i] >> 4 & 15, 16)).append(Character.forDigit(h[i] & 15, 16));
            return s.toString();
        } catch (NoSuchAlgorithmException e) { throw new AssertionError(e); }
    }

    static byte[] oku(InputStream in) throws IOException {
        try (InputStream i = in) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] t = new byte[16384];
            for (int n; (n = i.read(t)) > 0; ) { o.write(t, 0, n); if (o.size() > EN_BUYUK) throw new IOException("too big"); }
            return o.toByteArray();
        }
    }

    private static void yaz(File f, byte[] b) throws IOException {
        File d = f.getParentFile();
        if (!d.isDirectory() && !d.mkdirs()) throw new IOException("mkdirs");
        try (FileOutputStream o = new FileOutputStream(f)) { o.write(b); o.getFD().sync(); }
    }

    private static void sil(File f) {
        File[] ic = f.listFiles();
        if (ic != null) for (File x : ic) sil(x);
        f.delete();
    }
}
