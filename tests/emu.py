# 在模擬手機上實際操作 App：記一杯、允許通知、等鬧鐘響、從通知和小工具記錄
import subprocess as sp, re, time, json, os, datetime as dt, xml.etree.ElementTree as ET
os.makedirs('shots', exist_ok=True); log = []; ok = all_ = 0; P = 'tw.bacon.kuriwater'
def sh(c, t=60):
    try: return sp.run(['adb', 'shell', c], capture_output=True, text=True, timeout=t).stdout.strip()
    except sp.TimeoutExpired: return ''
def say(*a): print(*a, flush=True); log.append(' '.join(map(str, a)))
def T(n, c, more=''):
    global ok, all_; all_ += 1; ok += bool(c); say('✓' if c else '✗', n, '' if c else more)
def shot(n): time.sleep(1.2); open(f'shots/{n}.png', 'wb').write(sp.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True, timeout=60).stdout)
def nodes():
    for _ in range(4):
        sh('uiautomator dump /sdcard/u.xml'); x = sp.run(['adb', 'exec-out', 'cat', '/sdcard/u.xml'], capture_output=True).stdout
        try: return list(ET.fromstring(x).iter('node'))
        except ET.ParseError: time.sleep(1)
    return []
def find(t, tries=8):
    for _ in range(tries):
        for n in nodes():
            if re.search(t, n.get('text') or '') or re.search(t, n.get('content-desc') or ''):
                a, b, c, d = map(int, re.findall(r'\d+', n.get('bounds')))
                if c > a and d > b: return (a + c) // 2, (b + d) // 2
        time.sleep(1)
def tap(t, tries=8):
    p = find(t, tries)
    if not p: say('  找不到', t); return False
    sh(f'input tap {p[0]} {p[1]}'); time.sleep(1); return True
def state():
    try: return json.loads(sh(f'cat /data/data/{P}/files/state.json'))
    except Exception: return {}
def alarms(): return [int(x) for x in re.findall(r'origWhen[= ](\d{13})', sh(f"dumpsys alarm | grep -A4 'REMIND' "))]
def setclock(t): sh(f"date {t:%m%d%H%M%Y.%S}"); time.sleep(2)

sp.run(['adb', 'root']); time.sleep(4); sp.run(['adb', 'wait-for-device'])
for c in ['settings put global auto_time 0', 'settings put global hide_error_dialogs 1', 'settings put global window_animation_scale 0', 'settings put global transition_animation_scale 0', 'settings put system time_12_24 24', 'settings put secure immersive_mode_confirmations confirmed']: sh(c)
time.sleep(90); setclock(dt.datetime(2026, 12, 28, 9, 5));  # 剛開機時 Google Play 服務會重啟，連帶關掉用到 WebView 的 App，等它安定 sh('logcat -G 16M'); sh('logcat -b all -c')
print(sp.run(['adb', 'install', '-r', 'android/out/kuri-water.apk'], capture_output=True, text=True))
sh(f'am start -W -n {P}/.MainActivity'); time.sleep(6); shot('01-hello')
T('第一次打開有打招呼', tap('好，提醒我')); shot('02-permission')
T('跳出通知權限', tap('^Allow$|^允許$')); time.sleep(2); shot('03-today')
s = state(); T('提醒打開', s.get('remind', {}).get('on') is True, s); T('通知權限拿到', 'granted=true' in sh(f'dumpsys package {P} | grep POST_NOTIFICATIONS'))
T('按一下就記一杯', tap('＋ 喝一杯|喝一杯，直接記錄') and len(state().get('entries', [])) == 1, state().get('entries')); shot('04-drink')
say('鬧鐘', sh(f"dumpsys alarm | grep -B2 -A6 'REMIND' | head -30"))
T('編輯面板', tap('編輯')); shot('05-edit'); T('選茶', tap('^茶$')); tap('^300$'); tap('固定這杯'); T('固定成茶 300', state().get('now') == {'k': 'tea', 'ml': 300, 'p': 92, 'name': '茶'}, state().get('now')); shot('06-fixed')
sh('input keyevent 3'); sh('am kill ' + P); time.sleep(2)
# 9:05 喝過 → 9:30 那次該跳過；11:00 該響
setclock(dt.datetime(2026, 12, 28, 9, 29, 55)); time.sleep(12); T('剛喝過，9:30 不吵', 'FLAG_AUTO_CANCEL' not in sh(f'dumpsys notification --noredact | grep -A12 "pkg={P}"'))
setclock(dt.datetime(2026, 12, 28, 10, 59, 55)); time.sleep(12); n = sh('dumpsys notification --noredact | grep -E "android.title=|android.text="'); T('11:00 跳提醒', 'ml' in n, n); shot('07-headsup')
sh('cmd statusbar expand-notifications'); time.sleep(2); shot('08-shade')
if not find('喝了茶', 2): tap('Expand|展開', 2)
T('通知上直接記一杯', tap('喝了茶 300 ml') and len(state().get('entries', [])) == 2, state().get('entries')); time.sleep(1); shot('09-done')
T('通知可以復原', tap('復原') and len(state().get('entries', [])) == 1, state().get('entries')); sh('cmd statusbar collapse')
# 重開機後要重新排
sh('am broadcast -a android.intent.action.BOOT_COMPLETED -p ' + P); time.sleep(2); a = sh("dumpsys alarm | grep -A6 'REMIND' | head -20"); T('重開機後鬧鐘還在', 'REMIND' in a, a)
# 小工具
print(sp.run(['adb', 'install', '-r', 'tests/host/host.apk'], capture_output=True, text=True)); sh('appwidget grantbind --package t.host --user 0'); sh('am start -W -n t.host/.Main'); time.sleep(5); shot('10-widgets')
k = len(state().get('entries', [])); T('小工具記一杯', tap('喝一杯，記錄|＋ 茶') and len(state().get('entries', [])) == k + 1, state().get('entries')); time.sleep(1); shot('11-widgets-drink')
def style(key, val, t, n):
    # 捲到分頁列上方看得到的地方才按，按完核對存檔
    sh(f'am start -W -n {P}/.MainActivity'); time.sleep(3)
    if not find('^主畫面小工具$', 1): tap('^設定$')
    for _ in range(14):
        p = find(t, 1)
        if p and 350 < p[1] < 1900: sh(f'input tap {p[0]} {p[1]}'); time.sleep(1.5); break
        sh('input swipe 500 1500 500 950 400'); time.sleep(.8)
    shot(n); return state().get('look', {}).get(key) == val
def widgets(n): sh('am start -W -n t.host/.Main'); time.sleep(3); shot(n)
sh('am force-stop t.host; am start -W -n t.host/.Main --ez more true'); time.sleep(4); shot('11-widgets-more'); T('四種小工具都放得上去', not find('bind failed', 1) and find('喝一杯，記錄', 3)); sh('am force-stop t.host')
T('換成跟著時間', style('widget', 'time', '^跟著時間$', '12-time-set'), state().get('look'))
for h, m, n in [(12, 0, 'day'), (17, 0, 'dusk'), (20, 0, 'night')]: setclock(dt.datetime(2026, 12, 28, h, m)); widgets('12-w-' + n)
setclock(dt.datetime(2026, 12, 29, 6, 30)); time.sleep(3); shot('12-w-dawn')
T('換成卡片', style('widget', 'card', '^卡片$', '12-card-set'), state().get('look')); widgets('12-w-card')
T('換回透明', style('widget', 'clear', '^透明$', '12-clear-set'), state().get('look')); widgets('12-w-clear')
T('透明加深色字', style('ink', 'dark', '^深色字$', '12-dark-set'), state().get('look')); widgets('12-w-dark')
setclock(dt.datetime(2026, 12, 28, 11, 5)); sh(f'am start -W -n {P}/.MainActivity'); time.sleep(3); tap('^今天$')
# 裝扮：先給足夠的達標天數，再從成就頁點選，小工具要跟著換
sh('am force-stop ' + P); d = state(); d['entries'] = [{'id': f'f{i}', 't': int(dt.datetime(2026, 10, 1, 4).timestamp() * 1000) + i * 86400000, 'k': 'water', 'ml': 2100, 'p': 100} for i in range(55)] + d['entries']; json.dump(d, open('/tmp/state.json', 'w'))
sp.run(['adb', 'push', '/tmp/state.json', '/data/local/tmp/s.json']); sh(f'cat /data/local/tmp/s.json > /data/data/{P}/files/state.json'); sh(f'am start -W -n {P}/.MainActivity'); time.sleep(3); tap('^成就$')
def pick(t):
    for _ in range(10):
        p = find('^' + t, 1)
        if p and 350 < p[1] < 1900: sh(f'input tap {p[0]} {p[1]}'); time.sleep(1.2); return
        sh('input swipe 500 1500 500 1050 400'); time.sleep(.6)
def dress(w, d, n):
    sh(f'am start -W -n {P}/.MainActivity'); time.sleep(2); sh('input swipe 500 700 500 2000 200'); sh('input swipe 500 700 500 2000 200'); time.sleep(1); pick(w); pick(d); l = state().get('look', {}); sh('am force-stop t.host; am start -W -n t.host/.Main --ez dress true'); time.sleep(4); shot('21-' + n); return l
l = dress('紅圍巾', '小盆栽', 'scarf'); T('圍巾＋盆栽', l.get('wear') == 'scarf' and l.get('decor') == 'plant', l); l = dress('墨鏡', '木滾輪', 'shades'); T('墨鏡＋滾輪', l.get('wear') == 'shades' and l.get('decor') == 'wheel', l)
l = dress('毛線帽', '小木屋', 'hat'); T('毛線帽＋小木屋', l.get('wear') == 'hat' and l.get('decor') == 'hut', l); l = dress('毛線帽', '暖光燈籠', 'lantern'); T('再點一次脫下、換燈籠', l.get('wear') == '' and l.get('decor') == 'lantern', l)
sh('am force-stop t.host'); sh(f'am start -W -n {P}/.MainActivity'); time.sleep(3); tap('^今天$')
# 挑小工具的畫面
sh('input keyevent 3'); time.sleep(2); sh('input swipe 540 900 540 900 1500'); tap('^Widgets$', 3); time.sleep(2); [(sh('input swipe 540 2000 540 500 150'), time.sleep(.5)) for _ in range(7)]; T('挑選頁有栗子喝水', tap('栗子喝水', 3)); time.sleep(2); shot('19-picker'); sh('input swipe 540 1700 540 700 300'); time.sleep(1); shot('20-picker2'); sh('input keyevent 3'); sh(f'am start -W -n {P}/.MainActivity'); time.sleep(3); tap('^今天$')
# 自己新增飲料
tap('編輯'); T('選單裡有自己新增', tap('自己新增')); shot('12-new'); T('空名稱擋下', tap('^儲存$') and find('請填飲料名稱', 3)); tap('例如|^名稱$'); sh('input text Soy'); sh('input keyevent 4'); time.sleep(1); tap('手搖杯'); shot('12-new2')
T('存好回到選單', tap('^儲存$') and find('固定這杯', 4)); shot('12-new3'); T('固定新飲料', tap('固定這杯') and state().get('now', {}).get('name') == 'Soy', state().get('now')); c = state().get('custom'); T('容器存好', c and c[0]['v'] == 'togo', c)
sh('input keyevent 3'); time.sleep(1)
# 回到 App：接上小工具記的、各頁面、返回鍵
sh(f'am start -W -n {P}/.MainActivity'); time.sleep(4); shot('13-back-in-app'); T('App 接上小工具的紀錄', find('茶 300 ml', 3))
tap('^記錄$'); shot('14-log'); tap('^成就$'); shot('15-prize'); tap('^設定$'); shot('16-settings'); sh('input swipe 500 1500 500 500 200'); shot('17-settings2')
sh('input keyevent 4'); time.sleep(1); T('返回鍵回今天', find('喝一杯', 3)); sh('input keyevent 4'); time.sleep(1); T('再按離開 App', P not in sh('dumpsys activity activities | grep -m1 ResumedActivity'))
# 強制關掉再開，資料還在
k = len(state().get('entries', [])); sh('am force-stop ' + P); sh(f'am start -W -n {P}/.MainActivity'); time.sleep(4); T('關掉重開資料還在', len(state().get('entries', [])) == k); sh('input keyevent 3'); time.sleep(1); sh('input swipe 500 1800 500 500 200'); shot('18-launcher')
c = sh("logcat -d | grep -E 'Process: tw.bacon|ANR in tw.bacon|chromium.*(ERROR:CONSOLE|Uncaught)|E Kuri' | head -20"); T('沒有當機或錯誤訊息', not c, c); c = sh('logcat -b crash -d | grep -i bacon | head'); T('當機紀錄是空的', not c, c); open('shots/events.txt', 'w').write(sh("logcat -b events -d | grep -E 'wm_|am_' | grep -iE 'bacon|launcher|crash|anr' | cut -c1-200 | head -150"))
say(f'{ok}/{all_} 通過'); open('shots/log.txt', 'w').write('\n'.join(log))
