#!/usr/bin/env python3
"""產生小工具的版面檔。改大小、字級都改這裡，再執行一次：python3 android/layouts.py
每個版面有三份：w_x（一般）、w_x_clear（透明底，文字加陰影）、p_x（挑小工具時的預覽）。"""
import os, re
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'res/layout')
NS = 'xmlns:android="http://schemas.android.com/apk/res/android"'
W, M = 'wrap_content', 'match_parent'

def at(**k): return ' '.join(f'android:{a}="{v}"' for a, v in k.items())
def size(w, h, **k): return at(layout_width=w, layout_height=h, **k)
def text(id, t, sp, color, w=W, **k): return f'<TextView android:id="@+id/{id}" {size(w, W)} {at(text=t, textColor="@color/" + color, textSize=f"{sp}sp", includeFontPadding="false", maxLines=1, **k)}/>'
def kuri(w, h, fit='fitCenter', **k): return f'<ImageView android:id="@+id/kuri" {size(w, h)} {at(scaleType=fit, src="@drawable/k_sit", contentDescription="栗子", **k)}/>'
def total(sp, ml=True, w=W, **k): return f'<LinearLayout {size(w, W, orientation="horizontal", baselineAligned="true", **k)}>{text("total", "0", sp, "ink")}{text("ml", "ml", max(14, sp // 2), "soft", layout_marginStart="4dp")}</LinearLayout>' if ml else text('total', '0', sp, 'ink')
def bar(top): return f'<ProgressBar android:id="@+id/bar" style="@android:style/Widget.ProgressBar.Horizontal" {size(M, "10dp", layout_marginTop=f"{top}dp", progressDrawable="@drawable/bar", max=2000, progress=0)}/>'
def button(h, sp, top=0, w=M, t='＋ 水 500 ml', pad=10): return f'<TextView android:id="@+id/add" {size(w, h, layout_marginTop=f"{top}dp", background="@drawable/pill", gravity="center", text=t, textColor="@color/on", textSize=f"{sp}sp", maxLines=1, ellipsize="end", paddingStart=f"{pad}dp", paddingEnd=f"{pad}dp")}/>'
def left(sp, t='目標 2000，還差 750', top=0): return text('left', t, sp, 'soft', layout_marginTop=f'{top}dp')
def column(inner, **k): return f'<LinearLayout {size("0dp", W, layout_weight=1, orientation="vertical", **k)}>{inner}</LinearLayout>'
def root(o, pad, inner): return f'<LinearLayout {NS} android:id="@+id/root" {size(M, M, orientation=o, gravity="center_vertical", background="@drawable/card", clipToOutline="true", padding=f"{pad}dp")}>{inner}</LinearLayout>'
# 擺飾（盆栽、燈籠、滾輪、小木屋）：沒選就不顯示
def decor(s, gravity, **k): return f'<ImageView android:id="@+id/decor" {size(f"{s}dp", f"{s}dp", layout_gravity=gravity, scaleType="fitEnd", visibility="gone", contentDescription="栗子的擺飾", **k)}/>'
# 甲：擺飾站在進度條右端
def shelf(words, top, s): return f'<FrameLayout {size(M, W)}><LinearLayout {size(M, W, orientation="vertical", layout_gravity="bottom")}>{words}{bar(top)}</LinearLayout>{decor(s, "bottom|end", layout_marginEnd="6dp", layout_marginBottom="8dp")}</FrameLayout>'
# 甲的小版：栗子在數字上面，擺飾在牠左邊
def nook(s, **k): return f'<FrameLayout {size(M, "0dp", layout_weight=1)}>{decor(s, "bottom|start")}{kuri(M, M, **k)}</FrameLayout>'
# 栗子坐在進度條右端：牠畫在最上層，腳剛好踩在條上
def perch(words, kw, kh, end, s, back): return f'<FrameLayout {size(M, W)}><LinearLayout {size(M, W, orientation="vertical", layout_gravity="bottom")}>{words}{bar(6)}</LinearLayout>{decor(s, "bottom|end", layout_marginEnd=f"{end + kw - back}dp", layout_marginBottom="8dp")}{kuri(f"{kw}dp", f"{kh}dp", layout_gravity="bottom|end", layout_marginEnd=f"{end}dp", layout_marginBottom="7dp", fit="fitEnd")}</FrameLayout>'

LAYOUTS = {
    # 甲：栗子在旁邊
    'wide': root('horizontal', 12, kuri('0dp', '118dp', layout_weight=0.52) + column(shelf(total(34) + left(14, top=2), 6, 50) + button('44dp', 17, 9), layout_marginStart='12dp')),
    'mid': root('horizontal', 10, kuri('0dp', '80dp', layout_weight=0.4) + column(shelf(total(28), 3, 36) + button('40dp', 17, 7), layout_marginStart='10dp')),
    'small': root('vertical', 10, nook(42, paddingTop='8dp') + total(26, w=M, gravity='center_horizontal') + bar(4) + button('42dp', 15, 7)),
    'low': root('vertical', 8, nook(32) + total(21, w=M, gravity='center_horizontal') + bar(2) + button('36dp', 15, 5)),
    # 丙：坐在進度條上
    'sit': root('vertical', 14, perch(total(36) + left(14, top=2), 68, 88, 12, 52, 5) + button('46dp', 17, 9)),
    'sit_mid': root('vertical', 10, perch(total(27), 41, 46, 12, 32, 3) + button('38dp', 16, 6)),
    'sit_small': root('vertical', 11, perch(total(30, ml=False) + left(13, '/ 2000 ml', 1), 58, 66, 2, 42, 15) + button('42dp', 15, 8)),
    # 拉得很矮時，兩種共用
    'row': root('horizontal', 8, kuri('46dp', M) + column(total(24) + bar(4), layout_marginStart='8dp', layout_marginEnd='10dp') + button('44dp', 16, w=W)),
    'mini': root('horizontal', 6, total(20, w='0dp', layout_weight=1, layout_marginStart='6dp') + button(M, 20, w='44dp', t='＋', pad=0)),
}
SHADOW = at(shadowColor='#A0000000', shadowDx=0, shadowDy=2, shadowRadius=7)
for f in os.listdir(OUT):
    if re.match(r'[wp]_', f): os.remove(os.path.join(OUT, f))
def put(n, s): open(os.path.join(OUT, n + '.xml'), 'w', encoding='utf8').write('<?xml version="1.0" encoding="utf-8"?>\n' + s.replace('><', '>\n<') + '\n')
for n, s in LAYOUTS.items():
    put('w_' + n, s)
    put(f'w_{n}_clear', re.sub(r'(<TextView android:id="@\+id/(?:total|ml|left)")', r'\1 ' + SHADOW, s))
    if n in ('wide', 'small', 'sit', 'sit_small'): put('p_' + n, s.replace('android:text="0"', 'android:text="1250"').replace('android:progress="0"', 'android:progress="1250"'))
