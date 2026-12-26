package tw.bacon.kuriwater;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.util.SizeF;
import android.widget.RemoteViews;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.Map;
import org.json.JSONObject;

/** 主畫面小工具：看進度、按一下記一杯。 */
public class Widget extends AppWidgetProvider {
    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { Events.refresh(c); }
    @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) { m.updateAppWidget(id, view(c, m, id)); }

    private static int[] ids(Context c) { return AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, Widget.class)); }
    static boolean any(Context c) { return ids(c).length > 0; }
    static void all(Context c) { AppWidgetManager m = AppWidgetManager.getInstance(c); for (int id : ids(c)) m.updateAppWidget(id, view(c, m, id)); }

    private static RemoteViews view(Context c, AppWidgetManager m, int id) {
        if (Build.VERSION.SDK_INT >= 31) {
            Map<SizeF, RemoteViews> v = new LinkedHashMap<>();
            v.put(new SizeF(100, 40), fill(c, R.layout.w_mini));
            v.put(new SizeF(230, 40), fill(c, R.layout.w_row));
            v.put(new SizeF(100, 130), fill(c, R.layout.w_small));
            v.put(new SizeF(230, 115), fill(c, R.layout.w_mid));
            v.put(new SizeF(230, 155), fill(c, R.layout.w_wide));
            return new RemoteViews(v);
        }
        Bundle o = m.getAppWidgetOptions(id);
        int w = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250), h = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 110);
        return fill(c, w >= 230 ? (h >= 155 ? R.layout.w_wide : h >= 115 ? R.layout.w_mid : R.layout.w_row) : h >= 130 ? R.layout.w_small : R.layout.w_mini);
    }

    private static RemoteViews fill(Context c, int layout) {
        long now = System.currentTimeMillis();
        ZoneId z = ZoneId.systemDefault();
        LocalDate d = Logic.at(now, z).toLocalDate();
        JSONObject s = Store.read(c), p = Logic.preset(s);
        int ml = Logic.total(s, d, z), goal = Math.max(1, Logic.goal(s, d));
        boolean met = ml >= goal, fresh = now - Logic.lastDrink(s, now) < 120000;
        int pic = fresh ? (met ? R.drawable.k_happy : R.drawable.k_sip) : Logic.asleep(now, z) ? R.drawable.k_sleep : met ? R.drawable.k_happy : ml == 0 ? R.drawable.k_wave : R.drawable.k_sit;
        RemoteViews v = new RemoteViews(c.getPackageName(), layout);
        String cup = p.optString("name") + " " + p.optInt("ml") + " ml";
        v.setTextViewText(R.id.total, String.valueOf(ml));
        v.setTextViewText(R.id.add, layout == R.layout.w_mini ? "＋" : "＋ " + cup);
        v.setContentDescription(R.id.add, "喝一杯，記錄" + cup);
        v.setOnClickPendingIntent(R.id.add, Events.broadcast(c, new Intent(Events.DRINK), 21));
        v.setOnClickPendingIntent(R.id.root, Events.open(c));
        if (layout != R.layout.w_mini) { v.setImageViewResource(R.id.kuri, pic); v.setProgressBar(R.id.bar, goal, Math.min(ml, goal), false); }
        if (layout == R.layout.w_wide) v.setTextViewText(R.id.left, met ? "達標了，瓜子收好了" : "目標 " + goal + "，還差 " + (goal - ml));
        return v;
    }
}
