package tw.bacon.kuriwater;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.graphics.BitmapFactory;
import android.os.Build;
import android.os.SystemClock;
import android.widget.Toast;
import java.time.LocalDate;
import java.time.ZoneId;
import org.json.JSONObject;

/** 鬧鐘、開機、通知按鈕、小工具按鈕，全部進到這裡。 */
public class Events extends BroadcastReceiver {
    static final String REMIND = "tw.bacon.kuriwater.REMIND", LOOK = "tw.bacon.kuriwater.LOOK", DRINK = "tw.bacon.kuriwater.DRINK", LATER = "tw.bacon.kuriwater.LATER", UNDO = "tw.bacon.kuriwater.UNDO";
    private static final int NOTE = 1;
    private static long lastTap;

    @Override public void onReceive(Context c, Intent i) {
        String a = i.getAction() == null ? "" : i.getAction();
        long now = System.currentTimeMillis();
        switch (a) {
            case REMIND: {
                JSONObject s = Store.read(c);
                if (Logic.should(s, now, ZoneId.systemDefault())) remind(c, s, now);
                break;
            }
            case DRINK: {
                // 連點兩下只算一杯
                long up = SystemClock.elapsedRealtime();
                if (lastTap != 0 && up - lastTap < 900) return;
                lastTap = up;
                String id = Store.add(c, now);
                if (id == null) { Toast.makeText(c, "沒有存成功，請打開 App 記錄", Toast.LENGTH_LONG).show(); return; }
                if (i.getBooleanExtra("note", false)) done(c, id, now); else { cancel(c); JSONObject p = Logic.preset(Store.read(c)); Toast.makeText(c, "記下了：" + p.optString("name") + " " + p.optInt("ml") + " ml", Toast.LENGTH_SHORT).show(); }
                MainActivity.changed();
                break;
            }
            case UNDO:
                if (i.getStringExtra("id") != null) Store.remove(c, i.getStringExtra("id"));
                cancel(c);
                MainActivity.changed();
                break;
            case LATER:
                cancel(c);
                alarm(c, now + 20 * 60000L, REMIND, 3);
                Widget.all(c);
                return;
            default:
        }
        refresh(c);
    }

    /** 紀錄或設定變了：重排下一次提醒，更新小工具。 */
    static void refresh(Context c) {
        long now = System.currentTimeMillis();
        ZoneId z = ZoneId.systemDefault();
        JSONObject s = Store.read(c);
        long t = Logic.next(s, now, z);
        AlarmManager m = c.getSystemService(AlarmManager.class);
        if (t > 0) alarm(c, t, REMIND, 1); else m.cancel(broadcast(c, new Intent(REMIND), 1));
        if (!Logic.on(s)) m.cancel(broadcast(c, new Intent(REMIND), 3));
        if (Widget.any(c)) m.set(AlarmManager.RTC, Logic.nextLook(now, z) + 1000, broadcast(c, new Intent(LOOK), 2));
        Widget.all(c);
    }

    private static void alarm(Context c, long t, String action, int code) {
        AlarmManager m = c.getSystemService(AlarmManager.class);
        PendingIntent p = broadcast(c, new Intent(action), code);
        if (Build.VERSION.SDK_INT < 31 || m.canScheduleExactAlarms()) m.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, p);
        else m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, p);
    }

    static PendingIntent broadcast(Context c, Intent i, int code) { return PendingIntent.getBroadcast(c, code, i.setClass(c, Events.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE); }
    static PendingIntent open(Context c) { return PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE); }
    static void cancel(Context c) { c.getSystemService(NotificationManager.class).cancel(NOTE); }

    private static Notification.Builder note(Context c, String channel, String title, String text) {
        NotificationManager m = c.getSystemService(NotificationManager.class);
        NotificationChannel a = new NotificationChannel("remind", "喝水提醒", NotificationManager.IMPORTANCE_HIGH), b = new NotificationChannel("done", "記錄完成", NotificationManager.IMPORTANCE_LOW);
        a.setDescription("時間到了，栗子叫你喝水");
        m.createNotificationChannel(a);
        m.createNotificationChannel(b);
        return new Notification.Builder(c, channel).setSmallIcon(R.drawable.drop).setColor(0xFFA85B24).setContentTitle(title).setContentText(text).setContentIntent(open(c)).setAutoCancel(true).setCategory(Notification.CATEGORY_REMINDER);
    }

    static void remind(Context c, JSONObject s, long now) {
        ZoneId z = ZoneId.systemDefault();
        LocalDate d = Logic.at(now, z).toLocalDate();
        int ml = Logic.total(s, d, z), goal = Logic.goal(s, d);
        JSONObject p = Logic.preset(s);
        String[] says = ml == 0 ? new String[] {"第一杯，等你一起", "先喝一口，再開始忙"} : ml * 4 >= goal * 3 ? new String[] {"快到了，再喝一點點", "差一點就有瓜子了"} : new String[] {"休息一下，喝口水", "口渴前先喝一口", "我端著水瓶等你"};
        String text = ml >= goal ? "今天喝了 " + ml + " ml" : "今天 " + ml + " ml，還差 " + (goal - ml) + " ml";
        Notification n = note(c, "remind", says[(int) (now / 60000 % says.length)], text)
            .setLargeIcon(BitmapFactory.decodeResource(c.getResources(), R.drawable.k_head))
            .addAction(new Notification.Action.Builder(null, "喝了" + p.optString("name") + " " + p.optInt("ml") + " ml", broadcast(c, new Intent(DRINK).putExtra("note", true), 11)).build())
            .addAction(new Notification.Action.Builder(null, "20 分鐘後", broadcast(c, new Intent(LATER), 12)).build())
            .setTimeoutAfter(3 * 3600000L).build();
        c.getSystemService(NotificationManager.class).notify(NOTE, n);
    }

    private static void done(Context c, String id, long now) {
        ZoneId z = ZoneId.systemDefault();
        LocalDate d = Logic.at(now, z).toLocalDate();
        JSONObject s = Store.read(c), p = Logic.preset(s);
        int ml = Logic.total(s, d, z), goal = Logic.goal(s, d);
        Notification n = note(c, "done", "記下了：" + p.optString("name") + " " + p.optInt("ml") + " ml", ml >= goal ? "今天 " + ml + " ml，達標了！" : "今天 " + ml + " ml，還差 " + (goal - ml) + " ml")
            .setLargeIcon(BitmapFactory.decodeResource(c.getResources(), R.drawable.k_head)).addAction(new Notification.Action.Builder(null, "復原", broadcast(c, new Intent(UNDO).putExtra("id", id), 13)).build()).setTimeoutAfter(10000).build();
        c.getSystemService(NotificationManager.class).notify(NOTE, n);
    }
}
