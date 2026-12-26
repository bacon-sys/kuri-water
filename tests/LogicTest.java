package tw.bacon.kuriwater;

import java.time.*;
import org.json.*;

public class LogicTest {
    static int ok, all; static final ZoneId Z = ZoneId.of("Asia/Taipei");
    static void is(String n, Object a, Object b) { all++; if (a.equals(b)) ok++; else System.out.println("✗ " + n + "：" + a + " ≠ " + b); }
    static long t(String s) { return LocalDateTime.parse(s).atZone(Z).toInstant().toEpochMilli(); }
    static JSONObject e(String s, int ml, int p) { return new JSONObject().put("id", s + ml).put("t", t(s)).put("k", "x").put("ml", ml).put("p", p); }
    public static void main(String[] a) {
        JSONObject r = new JSONObject().put("on", true).put("from", "08:00").put("to", "21:00").put("every", 90).put("days", new JSONArray("[1,2,3,4,5,6,0]")).put("stop", true);
        JSONObject s = new JSONObject().put("goals", new JSONArray().put(new JSONObject().put("d", "2000-01-01").put("ml", 2000)).put(new JSONObject().put("d", "2026-12-27").put("ml", 2500))).put("remind", r).put("entries", new JSONArray().put(e("2026-12-26T09:00:00", 200, 87)).put(e("2026-12-26T23:59:59", 200, 92)).put(e("2026-12-27T00:00:00", 300, 100)));
        LocalDate d = LocalDate.parse("2026-12-26");
        is("當天總量", Logic.total(s, d, Z), 358); is("隔天總量", Logic.total(s, d.plusDays(1), Z), 300); is("舊目標", Logic.goal(s, d), 2000); is("新目標", Logic.goal(s, d.plusDays(1)), 2500);
        is("下一次", Logic.next(s, t("2026-12-26T09:29:59"), Z), t("2026-12-26T09:30:00")); is("剛好那一刻要排下一個", Logic.next(s, t("2026-12-26T09:30:00"), Z), t("2026-12-26T11:00:00")); is("晚上排到明天", Logic.next(s, t("2026-12-26T21:00:00"), Z), t("2026-12-27T08:00:00"));
        is("剛喝過不吵", Logic.should(s, t("2026-12-26T09:30:00"), Z), false); is("該提醒", Logic.should(s, t("2026-12-26T11:00:20"), Z), true); is("21:00 仍提醒", Logic.should(s, t("2026-12-26T21:00:30"), Z), true); is("太晚不吵", Logic.should(s, t("2026-12-26T21:01:00"), Z), false);
        r.put("days", new JSONArray("[1]")); is("只選星期一", Logic.next(s, t("2026-12-26T10:00:00"), Z), t("2026-12-28T08:00:00")); is("沒選的日子不吵", Logic.should(s, t("2026-12-26T11:00:00"), Z), false); r.put("days", new JSONArray("[0]")); is("星期日", Logic.next(s, t("2026-12-26T10:00:00"), Z), t("2026-12-27T08:00:00"));
        r.put("days", new JSONArray("[6]")).put("on", false); is("關掉", Logic.next(s, t("2026-12-26T10:00:00"), Z), 0L); r.put("on", true);
        s.put("now", new JSONObject().put("k", "tea").put("ml", 300).put("p", 92).put("name", "茶")); String id = Logic.add(s, t("2026-12-26T12:00:00")); is("記一杯茶", Logic.total(s, d, Z), 634); is("復原", Logic.remove(s, id) && Logic.total(s, d, Z) == 358, true);
        s.getJSONArray("entries").put(e("2026-12-26T12:00:00", 1700, 100)); is("達標不吵", Logic.should(s, t("2026-12-26T14:00:00"), Z), false); r.put("stop", false); is("達標仍提醒", Logic.should(s, t("2026-12-26T14:00:00"), Z), true);
        JSONObject x = new JSONObject(); is("空白存檔", Logic.total(x, d, Z) + Logic.goal(x, d) + Logic.next(x, 0, Z), 2000L); is("預設水 500", Logic.preset(x).getInt("ml"), 500); r.put("from", "22:00").put("to", "08:00"); is("時間顛倒不當機", Logic.next(s, t("2026-12-26T10:00:00"), Z), 0L);
        is("午夜換畫面", Logic.nextLook(t("2026-12-26T23:00:00"), Z), t("2026-12-27T00:00:00")); is("睡覺", Logic.asleep(t("2026-12-26T22:30:00"), Z), true);
        is("清晨", Logic.period(t("2026-12-26T05:30:00"), Z), "dawn"); is("白天", Logic.period(t("2026-12-26T08:00:00"), Z), "day"); is("傍晚", Logic.period(t("2026-12-26T16:30:00"), Z), "dusk"); is("夜晚", Logic.period(t("2026-12-26T18:30:00"), Z), "night"); is("凌晨", Logic.period(t("2026-12-26T05:29:59"), Z), "night"); is("下次換光線", Logic.nextLook(t("2026-12-26T08:00:00"), Z), t("2026-12-26T16:30:00"));
        System.out.println(ok + "/" + all + " 通過"); if (ok < all) System.exit(1);
    }
}
