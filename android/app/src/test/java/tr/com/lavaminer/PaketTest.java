package tr.com.lavaminer;

import static org.junit.Assert.*;

import org.json.JSONException;
import org.json.JSONObject;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

public class PaketTest {
    @Rule public TemporaryFolder gecici = new TemporaryFolder();
    private final List<String> inen = new ArrayList<>();
    private File kok;

    private static Map<String, byte[]> surum(String v, String... d) {
        Map<String, byte[]> m = new TreeMap<>(); JSONObject f = new JSONObject();
        try {
        for (int i = 0; i < d.length; i += 2) { m.put(d[i], d[i + 1].getBytes()); f.put(d[i], Paket.ozet(d[i + 1].getBytes())); }
        m.put("surum.json", new JSONObject().put("v", v).put("files", f).toString().getBytes()); return m;
        } catch (JSONException e) { throw new AssertionError(e); }
    }
    private Paket.Kaynak kaynak(Map<String, byte[]> m) {
        return y -> { inen.add(y); byte[] b = m.get(y); if (b == null) throw new FileNotFoundException(y); return new ByteArrayInputStream(b); };
    }
    private static String yazi(Paket p, String y) throws IOException { return new String(Paket.oku(p.ac(y))); }

    private final Map<String, byte[]> bir = surum("aaaaaaaa", "index.html", "1", "src/a.js", "ayni");
    private final Map<String, byte[]> iki = surum("bbbbbbbb", "index.html", "2", "src/a.js", "ayni", "src/b.js", "yeni");
    private Paket p;

    @Before public void kur() throws Exception { kok = gecici.newFolder(); p = new Paket(kaynak(bir), kok); }

    @Test public void ayniSurumInmez() throws Exception { assertFalse(p.guncelle(kaynak(bir))); assertFalse(p.indirilmisMi()); assertEquals("1", yazi(p, "index.html")); }

    @Test public void yalnizDegisenIner() throws Exception {
        List<String> site = new ArrayList<>();
        assertTrue(p.guncelle(y -> { site.add(y); return kaynak(iki).ac(y); }));
        assertEquals("2", yazi(p, "index.html")); assertEquals("yeni", yazi(p, "src/b.js")); assertEquals("ayni", yazi(p, "src/a.js"));
        assertFalse(site.contains("src/a.js"));
        assertEquals("2", yazi(new Paket(kaynak(bir), kok), "index.html")); // still there after a restart
    }

    @Test public void yarimYayinKullanilmaz() throws Exception {
        iki.put("src/b.js", "baska".getBytes());
        try { p.guncelle(kaynak(iki)); fail(); } catch (IOException e) { /* expected */ }
        assertEquals("1", yazi(p, "index.html")); assertEquals(0, kok.list().length);
        iki.put("src/b.js", "yeni".getBytes()); assertTrue(p.guncelle(kaynak(iki)));
    }

    @Test public void ucuncuSurumEskisiniSiler() throws Exception {
        p.guncelle(kaynak(iki)); p.guncelle(kaynak(surum("cccccccc", "index.html", "3")));
        assertEquals("3", yazi(p, "index.html")); assertEquals("3", yazi(new Paket(kaynak(bir), kok), "index.html")); assertEquals(1, kok.list().length);
    }

    @Test public void birakinceGomuluyeDoner() throws Exception { p.guncelle(kaynak(iki)); p.birak(); assertEquals("1", yazi(p, "index.html")); assertEquals("1", yazi(new Paket(kaynak(bir), kok), "index.html")); }

    @Test public void disariCikanYolOlmaz() throws Exception {
        for (String y : new String[]{"../x", "a/../../x", "/etc/x", "", "a//b", "a\\..\\b", "./a"}) assertFalse(y, Paket.temiz(y));
        try { p.guncelle(kaynak(surum("dddddddd", "index.html", "1", "../kacak", "x"))); fail(); } catch (IOException e) { /* expected */ }
        assertFalse(new File(kok.getParentFile(), "kacak").exists());
    }
}
