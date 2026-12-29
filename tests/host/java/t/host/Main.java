package t.host;

import android.app.Activity;
import android.appwidget.*;
import android.content.ComponentName;
import android.os.Bundle;
import android.util.SizeF;
import android.view.ViewGroup;
import android.widget.*;
import java.util.*;

public class Main extends Activity {
    private AppWidgetHost host;
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); l.setBackground(new android.graphics.drawable.GradientDrawable(android.graphics.drawable.GradientDrawable.Orientation.TOP_BOTTOM, new int[] {0xFF8FA3A8, 0xFF71868E, 0xFF4F6A5C})); l.setPadding(30, 30, 30, 30); setContentView(l);
        AppWidgetManager m = AppWidgetManager.getInstance(this); host = new AppWidgetHost(this, 7); host.deleteHost(); host = new AppWidgetHost(this, 7); host.startListening();
        float k = getResources().getDisplayMetrics().density;
        String[] names = {"Widget", "WidgetSit", "WidgetSmall", "WidgetSitSmall"}; LinearLayout line = null;
        for (int[] z : getIntent().getBooleanExtra("dress", false) ? new int[][] {{340, 190, 0}, {340, 190, 1}, {165, 190, 2}, {165, 190, 3}, {165, 145, 2}, {165, 145, 3}, {340, 62, 0}} : getIntent().getBooleanExtra("more", false) ? new int[][] {{340, 118, 0}, {340, 118, 1}, {340, 62, 1}, {165, 145, 2}, {165, 145, 3}, {165, 62, 3}} : new int[][] {{340, 190, 0}, {340, 190, 1}, {165, 190, 2}, {165, 190, 3}, {150, 170, 2}, {150, 170, 3}}) {
            ComponentName n = new ComponentName("tw.bacon.kuriwater", "tw.bacon.kuriwater." + names[z[2]]); if (z[0] > 200 || line == null || line.getChildCount() == 2) { line = new LinearLayout(this); l.addView(line); }
            int id = host.allocateAppWidgetId(); Bundle o = new Bundle();
            o.putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, z[0]); o.putInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, z[0]); o.putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, z[1]); o.putInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, z[1]);
            o.putParcelableArrayList(AppWidgetManager.OPTION_APPWIDGET_SIZES, new ArrayList<>(List.of(new SizeF(z[0], z[1]))));
            if (!m.bindAppWidgetIdIfAllowed(id, n, o)) { TextView t = new TextView(this); t.setText("bind failed"); l.addView(t); continue; }
            AppWidgetHostView v = host.createView(this, id, m.getAppWidgetInfo(id)); v.setPadding(0, 0, 0, 0);
            LinearLayout.LayoutParams p = new LinearLayout.LayoutParams((int) (z[0] * k), (int) (z[1] * k)); p.bottomMargin = 24; p.rightMargin = 24; line.addView(v, p); if (z[0] > 200) line = null;
        }
    }
}
