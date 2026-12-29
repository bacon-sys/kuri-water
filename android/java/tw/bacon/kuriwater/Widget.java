package tw.bacon.kuriwater;

import android.app.WallpaperColors;
import android.app.WallpaperManager;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.appwidget.AppWidgetProviderInfo;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.os.Build;
import android.os.Bundle;
import android.util.SizeF;
import android.view.View;
import android.widget.RemoteViews;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.Map;
import org.json.JSONObject;

/** 主畫面小工具：看進度、按一下記一杯。四種可以挑：甲（栗子在旁邊）和丙（坐在進度條上），各有寬版和小版。 */
public class Widget extends AppWidgetProvider {
    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { Events.refresh(c); }
    @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) { m.updateAppWidget(id, view(c, m, id)); }

    private static final Class<?>[] KINDS = {Widget.class, WidgetSit.class, WidgetSmall.class, WidgetSitSmall.class};
    private static int[] ids(Context c, Class<?> k) { return AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, k)); }
    static boolean any(Context c) { for (Class<?> k : KINDS) if (ids(c, k).length > 0) return true; return false; }
    static void all(Context c) { AppWidgetManager m = AppWidgetManager.getInstance(c); for (Class<?> k : KINDS) for (int id : ids(c, k)) m.updateAppWidget(id, view(c, m, id)); }
    private static boolean sits(AppWidgetManager m, int id) { AppWidgetProviderInfo i = m.getAppWidgetInfo(id); return i != null && i.provider.getClassName().contains("Sit"); }

    /** 一種配色：底、字、淡字、按鈕、按鈕字、進度條兩色；shadow 表示字要有陰影。 */
    private static final class Look {
        int ground, ink, soft, pill, on, fill, track; boolean shadow;
        Look(int ground, int ink, int soft, int pill, int on, int fill, int track, boolean shadow) { this.ground = ground; this.ink = ink; this.soft = soft; this.pill = pill; this.on = on; this.fill = fill; this.track = track; this.shadow = shadow; }
    }

    private static Look look(Context c, JSONObject s, long now, ZoneId z) {
        JSONObject l = s.optJSONObject("look");
        String kind = l == null ? "clear" : l.optString("widget", "clear"), ink = l == null ? "auto" : l.optString("ink", "auto");
        if ("time".equals(kind)) switch (Logic.period(now, z)) {
            case "night": return new Look(R.drawable.sky_night, 0xFFFBEBD2, 0xFFD3C3A8, R.drawable.pill_night, 0xFF38200A, 0xFF6DB4D4, 0x38FFFFFF, false);
            case "dawn": return day(R.drawable.sky_dawn);
            case "dusk": return day(R.drawable.sky_dusk);
            default: return day(R.drawable.sky_day);
        }
        if ("card".equals(kind)) return null;
        if ("dark".equals(ink) || "auto".equals(ink) && paleWallpaper(c)) return new Look(R.drawable.clear, 0xFF2E1D0D, 0xFF4A3018, R.drawable.pill_day, 0xFFFFFFFF, 0xFF2F7FA3, 0x33000000, false);
        return new Look(R.drawable.clear, 0xFFFFFFFF, 0xFFF6EBD8, R.drawable.pill_day, 0xFFFFFFFF, 0xFF8FD0EE, 0x66FFFFFF, true);
    }
    private static Look day(int ground) { return new Look(ground, 0xFF432A12, 0xFF6A4522, R.drawable.pill_day, 0xFFFFFFFF, 0xFF4F9DC0, 0x33432A12, false); }

    /** 桌布夠亮就用深色字。 */
    private static boolean paleWallpaper(Context c) {
        if (Build.VERSION.SDK_INT < 31) return false;
        try { WallpaperColors w = WallpaperManager.getInstance(c).getWallpaperColors(WallpaperManager.FLAG_SYSTEM); return w != null && (w.getColorHints() & WallpaperColors.HINT_SUPPORTS_DARK_TEXT) != 0; } catch (RuntimeException e) { return false; }
    }

    private static RemoteViews view(Context c, AppWidgetManager m, int id) {
        long now = System.currentTimeMillis();
        ZoneId z = ZoneId.systemDefault();
        JSONObject s = Store.read(c);
        Look k = look(c, s, now, z);
        boolean q = k != null && k.shadow;
        boolean sit = sits(m, id);
        int mini = q ? R.layout.w_mini_clear : R.layout.w_mini, row = q ? R.layout.w_row_clear : R.layout.w_row;
        int small = sit ? (q ? R.layout.w_sit_small_clear : R.layout.w_sit_small) : q ? R.layout.w_small_clear : R.layout.w_small;
        int low = q ? R.layout.w_low_clear : R.layout.w_low;
        int mid = sit ? (q ? R.layout.w_sit_mid_clear : R.layout.w_sit_mid) : q ? R.layout.w_mid_clear : R.layout.w_mid;
        int wide = sit ? (q ? R.layout.w_sit_clear : R.layout.w_sit) : q ? R.layout.w_wide_clear : R.layout.w_wide;
        // left：0 不寫、1「目標 2000，還差 750」、2「/ 2000 ml」
        if (Build.VERSION.SDK_INT >= 31) {
            Map<SizeF, RemoteViews> v = new LinkedHashMap<>();
            v.put(new SizeF(100, 40), fill(c, s, k, now, z, mini, true, 0));
            v.put(new SizeF(230, 40), fill(c, s, k, now, z, row, false, 0));
            if (!sit) v.put(new SizeF(100, 130), fill(c, s, k, now, z, low, false, 0));
            v.put(new SizeF(100, sit ? 138 : 166), fill(c, s, k, now, z, small, false, sit ? 2 : 0));
            v.put(new SizeF(230, 115), fill(c, s, k, now, z, mid, false, 0));
            v.put(new SizeF(230, sit ? 165 : 150), fill(c, s, k, now, z, wide, false, 1));
            return new RemoteViews(v);
        }
        Bundle o = m.getAppWidgetOptions(id);
        int w = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250), h = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 110), l = w >= 230 ? (h >= 165 ? wide : h >= 115 ? mid : row) : h >= (sit ? 138 : 166) ? small : !sit && h >= 130 ? low : mini;
        return fill(c, s, k, now, z, l, l == mini, l == wide ? 1 : l == small && sit ? 2 : 0);
    }

    private static RemoteViews fill(Context c, JSONObject s, Look k, long now, ZoneId z, int layout, boolean mini, int left) {
        LocalDate d = Logic.at(now, z).toLocalDate();
        JSONObject p = Logic.preset(s);
        int ml = Logic.total(s, d, z), goal = Math.max(1, Logic.goal(s, d));
        boolean met = ml >= goal, fresh = now - Logic.lastDrink(s, now) < 120000;
        String wear = worn(s, "wear");
        int pose = fresh ? (met ? 1 : 2) : Logic.asleep(now, z) ? 3 : met ? 1 : ml == 0 ? 4 : 0, pic = PICS["scarf".equals(wear) ? 1 : "shades".equals(wear) ? 2 : "hat".equals(wear) ? 3 : 0][pose], prop = prop(worn(s, "decor"));
        RemoteViews v = new RemoteViews(c.getPackageName(), layout);
        String cup = p.optString("name") + " " + p.optInt("ml") + " ml";
        v.setTextViewText(R.id.total, String.valueOf(ml));
        v.setTextViewText(R.id.add, mini ? "＋" : "＋ " + cup);
        v.setContentDescription(R.id.add, "喝一杯，記錄" + cup);
        v.setOnClickPendingIntent(R.id.add, Events.broadcast(c, new Intent(Events.DRINK), 21));
        v.setOnClickPendingIntent(R.id.root, Events.open(c));
        if (!mini) { v.setImageViewResource(R.id.kuri, pic); v.setViewVisibility(R.id.decor, prop == 0 ? View.GONE : View.VISIBLE); if (prop != 0) v.setImageViewResource(R.id.decor, prop); v.setProgressBar(R.id.bar, goal, Math.min(ml, goal), false); }
        if (left == 2) v.setTextViewText(R.id.left, "/ " + goal + " ml");
        if (left == 1) v.setTextViewText(R.id.left, met ? "達標了，瓜子收好了" : "目標 " + goal + "，還差 " + (goal - ml));
        // 每次都把顏色寫滿：桌面會重複使用同一塊畫面，換樣式時舊顏色才不會留下來
        v.setInt(R.id.root, "setBackgroundResource", k == null ? R.drawable.card : k.ground);
        v.setInt(R.id.add, "setBackgroundResource", k == null ? R.drawable.pill : k.pill);
        color(c, v, R.id.total, k == null ? 0 : k.ink, R.color.ink);
        if (left != 2) color(c, v, R.id.ml, k == null ? 0 : k.soft, R.color.soft);
        color(c, v, R.id.add, k == null ? 0 : k.on, R.color.on);
        if (left > 0) color(c, v, R.id.left, k == null ? 0 : k.soft, R.color.soft);
        if (!mini && Build.VERSION.SDK_INT >= 31) {
            if (k == null) { v.setColorStateList(R.id.bar, "setProgressTintList", R.color.fill); v.setColorStateList(R.id.bar, "setProgressBackgroundTintList", R.color.track); }
            else { v.setColorStateList(R.id.bar, "setProgressTintList", ColorStateList.valueOf(k.fill)); v.setColorStateList(R.id.bar, "setProgressBackgroundTintList", ColorStateList.valueOf(k.track)); }
        }
        return v;
    }

    // 一列一種裝扮（沒有、圍巾、墨鏡、毛線帽），一欄一種姿勢（坐著、開心、喝水、睡覺、招手）
    private static final int[][] PICS = {
        {R.drawable.k_sit, R.drawable.k_happy, R.drawable.k_sip, R.drawable.k_sleep, R.drawable.k_wave},
        {R.drawable.k_sit_scarf, R.drawable.k_happy_scarf, R.drawable.k_sip_scarf, R.drawable.k_sleep_scarf, R.drawable.k_wave_scarf},
        {R.drawable.k_sit_shades, R.drawable.k_happy_shades, R.drawable.k_sip_shades, R.drawable.k_sleep_shades, R.drawable.k_wave_shades},
        {R.drawable.k_sit_hat, R.drawable.k_happy_hat, R.drawable.k_sip_hat, R.drawable.k_sleep_hat, R.drawable.k_wave_hat},
    };
    private static String worn(JSONObject s, String what) { JSONObject l = s.optJSONObject("look"); return l == null ? "" : l.optString(what); }
    private static int prop(String d) { switch (d) { case "plant": return R.drawable.d_plant; case "lantern": return R.drawable.d_lantern; case "wheel": return R.drawable.d_wheel; case "hut": return R.drawable.d_hut; default: return 0; } }
    /** 通知上的大頭照，也戴同樣的帽子或墨鏡。 */
    static int face(JSONObject s) { String w = worn(s, "wear"); return "hat".equals(w) ? R.drawable.k_head_hat : "shades".equals(w) ? R.drawable.k_head_shades : R.drawable.k_head; }

    private static void color(Context c, RemoteViews v, int id, int color, int res) {
        if (color != 0) v.setTextColor(id, color); else if (Build.VERSION.SDK_INT >= 31) v.setColor(id, "setTextColor", res); else v.setTextColor(id, c.getColor(res));
    }
}
