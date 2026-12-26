package tw.bacon.kuriwater;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import org.json.JSONArray;
import org.json.JSONObject;

/** 和 web/core.js 同一套規則，給通知和小工具用（App 沒開時也要會算）。 */
final class Logic {
    private Logic() {}

    static ZonedDateTime at(long t, ZoneId z) { return Instant.ofEpochMilli(t).atZone(z); }

    static int goal(JSONObject s, LocalDate d) {
        JSONArray a = s.optJSONArray("goals");
        int ml = 2000;
        if (a != null) for (int i = 0; i < a.length(); i++) {
            JSONObject g = a.optJSONObject(i);
            if (g != null && (i == 0 || g.optString("d").compareTo(d.toString()) <= 0)) ml = g.optInt("ml", ml);
        }
        return ml;
    }

    static int total(JSONObject s, LocalDate d, ZoneId z) {
        JSONArray a = s.optJSONArray("entries");
        long from = d.atStartOfDay(z).toInstant().toEpochMilli(), to = d.plusDays(1).atStartOfDay(z).toInstant().toEpochMilli(), n = 0;
        if (a != null) for (int i = 0; i < a.length(); i++) {
            JSONObject e = a.optJSONObject(i);
            if (e != null && e.optLong("t") >= from && e.optLong("t") < to) n += Math.round(e.optInt("ml") * e.optDouble("p", 100) / 100);
        }
        return (int) n;
    }

    static long lastDrink(JSONObject s, long now) {
        JSONArray a = s.optJSONArray("entries");
        long t = 0;
        if (a != null) for (int i = 0; i < a.length(); i++) {
            JSONObject e = a.optJSONObject(i);
            if (e != null && e.optLong("t") <= now) t = Math.max(t, e.optLong("t"));
        }
        return t;
    }

    private static JSONObject remind(JSONObject s) { JSONObject r = s.optJSONObject("remind"); return r == null ? new JSONObject() : r; }
    private static LocalTime time(JSONObject r, String k, String or) { try { return LocalTime.parse(r.optString(k, or)); } catch (RuntimeException e) { return LocalTime.parse(or); } }
    private static int every(JSONObject r) { return Math.max(15, r.optInt("every", 90)); }

    private static boolean dayOk(JSONObject r, LocalDate d) {
        JSONArray a = r.optJSONArray("days");
        if (a == null) return true;
        for (int i = 0; i < a.length(); i++) if (a.optInt(i, -1) == d.getDayOfWeek().getValue() % 7) return true;
        return false;
    }

    static boolean on(JSONObject s) { return remind(s).optBoolean("on", false); }

    /** 時間到了，該不該出聲：達標了或剛喝過就不吵。 */
    static boolean should(JSONObject s, long now, ZoneId z) {
        JSONObject r = remind(s);
        LocalDateTime t = at(now, z).toLocalDateTime();
        LocalTime m = t.toLocalTime().withSecond(0).withNano(0);
        if (!on(s) || !dayOk(r, t.toLocalDate()) || m.isBefore(time(r, "from", "08:00")) || m.isAfter(time(r, "to", "21:00"))) return false;
        if (r.optBoolean("stop", true) && total(s, t.toLocalDate(), z) >= goal(s, t.toLocalDate())) return false;
        long last = lastDrink(s, now);
        return last == 0 || now - last >= (long) (Math.min(45, every(r) / 2.0) * 60000);
    }

    /** 下一次提醒的時刻；沒有就回 0。 */
    static long next(JSONObject s, long now, ZoneId z) {
        if (!on(s)) return 0;
        JSONObject r = remind(s);
        int from = time(r, "from", "08:00").toSecondOfDay() / 60, to = time(r, "to", "21:00").toSecondOfDay() / 60, step = every(r);
        LocalDate d = at(now, z).toLocalDate();
        for (int i = 0; i < 8; i++, d = d.plusDays(1)) {
            if (!dayOk(r, d)) continue;
            for (int m = from; m <= to; m += step) {
                long t = d.atTime(m / 60, m % 60).atZone(z).toInstant().toEpochMilli();
                if (t > now) return t;
            }
        }
        return 0;
    }

    /** 光線的四個時段，和 App 畫面同樣的分界。 */
    static String period(long now, ZoneId z) { int m = at(now, z).toLocalTime().toSecondOfDay() / 60; return m < 330 || m >= 1110 ? "night" : m < 480 ? "dawn" : m >= 990 ? "dusk" : "day"; }

    /** 小工具該換樣子的下一刻：午夜歸零、換光線、起床、睡覺。 */
    static long nextLook(long now, ZoneId z) {
        ZonedDateTime t = at(now, z);
        LocalDate d = t.toLocalDate();
        for (LocalDateTime q : new LocalDateTime[] {d.atTime(5, 30), d.atTime(6, 0), d.atTime(8, 0), d.atTime(16, 30), d.atTime(18, 30), d.atTime(22, 30), d.plusDays(1).atStartOfDay()}) {
            long m = q.atZone(z).toInstant().toEpochMilli();
            if (m > now) return m;
        }
        return now + 3600000;
    }

    static boolean asleep(long now, ZoneId z) { LocalTime t = at(now, z).toLocalTime(); return t.getHour() < 6 || !t.isBefore(LocalTime.of(22, 30)); }

    static JSONObject preset(JSONObject s) {
        JSONObject p = s.optJSONObject("now");
        try { return p != null && p.optInt("ml") > 0 ? p : new JSONObject().put("k", "water").put("ml", 500).put("p", 100).put("name", "水"); } catch (org.json.JSONException e) { throw new IllegalStateException(e); }
    }

    static String add(JSONObject s, long now) {
        try {
            JSONObject p = preset(s);
            JSONArray a = s.optJSONArray("entries");
            if (a == null) s.put("entries", a = new JSONArray());
            String id = "n" + Long.toString(now, 36) + a.length();
            a.put(new JSONObject().put("id", id).put("t", now).put("k", p.optString("k", "water")).put("ml", p.optInt("ml", 500)).put("p", p.optDouble("p", 100)));
            return id;
        } catch (org.json.JSONException e) { throw new IllegalStateException(e); }
    }

    static boolean remove(JSONObject s, String id) {
        JSONArray a = s.optJSONArray("entries");
        if (a != null) for (int i = a.length() - 1; i >= 0; i--) { JSONObject e = a.optJSONObject(i); if (e != null && id.equals(e.optString("id"))) { a.remove(i); return true; } }
        return false;
    }
}
