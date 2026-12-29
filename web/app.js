{
const C = Core, $ = (q, e = document) => e.querySelector(q), native = window.KuriNative ?? null;
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = n => Math.round(n).toLocaleString('en-US').replace(/,/g, Math.abs(n) >= 10000 ? ',' : ''), L = n => (n / 1000).toFixed(n >= 1e5 ? 0 : 1);
const KEY = 'kuri-water-v1', WD = '日一二三四五六';

// ---- 存取 ----
let s, saveBad = false, lastText = '';
const load = () => { let t = null; try { t = native ? native.load() : localStorage.getItem(KEY); } catch {} lastText = t; if (t) { try { const o = JSON.parse(t); s = C.mend(o); s.sample = !native && !!o.sample; return; } catch {} } s = native ? C.fresh() : C.sample(Date.now()); };
const save = () => { try { const p = C.presetOf(s), d = C.drinkOf(s, p.k), t = JSON.stringify(native ? { ...s, now: { ...p, p: d.p, name: d.name } } : s); lastText = t; native ? native.save(t) : localStorage.setItem(KEY, t); saveBad = false; } catch { if (!saveBad) toast('這個瀏覽器不讓網頁存資料，關掉後紀錄會不見'); saveBad = true; } };
const today = () => C.keyOf(Date.now());
const clock = t => { const d = new Date(t); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const dayName = (k, short) => { const d = C.dateOf(k), t = today(); return (k === t ? '今天' : k === C.shift(t, -1) ? '昨天' : `${d.getMonth() + 1}月${d.getDate()}日`) + (short ? '' : ` 星期${WD[d.getDay()]}`); };

// ---- 時段與栗子的心情 ----
const todOf = () => { if (s.look.theme !== 'auto') return s.look.theme; const h = new Date().getHours() + new Date().getMinutes() / 60; return h < 5.5 || h >= 18.5 ? 'night' : h >= 16.5 ? 'dusk' : 'day'; };
const tod4 = () => { const h = new Date().getHours() + new Date().getMinutes() / 60; return h < 5.5 || h >= 18.5 ? 'night' : h < 8 ? 'dawn' : h >= 16.5 ? 'dusk' : 'day'; };
const napTime = () => { const h = new Date().getHours() + new Date().getMinutes() / 60; return h >= 22.5 || h < 6; };
const IDLE = [{ pose: 0 }, { pose: 5, say: '頰囊鼓鼓的，藏了好東西' }, { pose: 2, say: '洗把臉，精神好' }, { pose: 4, say: '嗨，你來啦' }, { pose: 6, say: '站高一點，看看水瓶' }, { pose: 9, say: '呵——欠——' }, { pose: 1, say: '肚子借你摸一下' }, { pose: 8, say: '找得到我嗎？' }, { pose: 3, say: '喀滋喀滋，瓜子最香' }, { pose: 11, say: '趴一下，等你一起喝' }, { pose: 10, say: '最喜歡跟你一起喝水' }];
const REACT = {
  water: { pose: 12, sip: true, say: ['咕嚕咕嚕……', '水水的，好舒服', '一起乾杯'] }, tea: { hold: 1, steam: 1, say: ['茶好香', '捧著暖暖的'] }, coffee: { hold: 1, face: 'wide', say: ['眼睛都亮了！', '精神來了！'] },
  milk: { hold: 1, face: 'shut', say: ['喝完好好睡', '奶香奶香的'] }, soup: { hold: 1, steam: 1, puff: 1.22, face: 'shut', say: ['呼——呼——，小心燙', '熱湯暖到肚子裡'] }, juice: { hold: 1, face: 'shut', say: ['酸酸甜甜！', '水果的味道'] },
  sport: { hold: 1, say: ['流汗後補一下', '再跑一圈滾輪！'] }, soda: { hold: 1, face: 'wide', say: ['泡泡在跳舞', '啵啵啵！'] }, cola: { hold: 1, puff: 1.2, say: ['嗝！不好意思', '偶爾喝一下'] }, cocoa: { hold: 1, steam: 1, face: 'shut', say: ['甜甜暖暖的', '像曬到太陽'] },
  yogurt: { hold: 1, say: ['濃濃的一口', '涼涼滑滑的'] }, beer: { hold: 1, face: 'blush', say: ['今天辛苦了，也喝點水喔', '配一杯水更好'] }, wine: { hold: 1, face: 'blush', say: ['小酌就好，也喝點水', '臉紅紅的'] }, spirit: { hold: 1, face: 'blush', say: ['慢慢喝，旁邊放杯水', '小口就好'] },
};
let mood = null, moodTimer = 0, tapN = 0;
const wear = () => s.look.wear ? { [s.look.wear]: true } : {};
const idleSay = () => {
  const k = today(), ml = C.totalOn(s, k), g = C.goalOn(s, k), r = ml / g, h = new Date().getHours();
  if (r >= 1) return ['今天達標了，瓜子收好了', '喝夠了，舒舒服服'][h % 2]; if (!ml) return h < 11 ? '早安，先來一杯吧' : '第一杯，等你一起';
  if (r >= .75) return `快到了，再 ${fmt(g - ml)} ml`; if (r >= .5) return '超過一半了，很順'; return ['慢慢喝就好', '水瓶在這裡，隨時都行', '還沒渴就先喝一點'][h % 3];
};
const petState = async () => {
  if (mood) { const m = mood, d = { seeds: 0, pose: 0, ...wear(), ...m.d }; if (m.drink) { const im = await Icons.image(m.drink); if (im) { d.hold = [im, 52, 61, m.drink.id + m.drink.c + m.drink.v]; } if (m.drink && s.look.wear === 'shades' && d.face) delete d.shades; } return [d, m.say, m.sip]; }
  if (napTime()) return [{ seeds: 0, pose: 0, asleep: true, ...wear() }, 'zzz……（點牠會醒）'];
  return [{ seeds: 0, pose: 0, ...wear() }, idleSay()];
};
const setMood = (m, ms) => { clearTimeout(moodTimer); mood = m; paintPet(); if (m) moodTimer = setTimeout(() => { mood = null; paintPet(); }, ms); };
let petRun = 0;
const paintPet = async () => {
  if (tab !== 'today') return; const run = ++petRun, [d, say, sip] = await petState(); if (run !== petRun || !$('#pet')) return;
  Kuri.draw($('#pet canvas'), d); $('#say').textContent = say; $('#say').hidden = !say; $('#pet').classList.toggle('sip', !!sip); $('.scene').classList.toggle('sipping', !!sip); $('#pet').classList.toggle('hop', !!mood?.hop);
  const w = $('.scene').clientWidth; $('#pet').style.transform = `translate(${w - (sip ? 304 : 326)}px,${404 - 32 - 238}px)`;
};

// ---- 畫面 ----
let tab = 'today', mode = 'day', at = today(), sheet = null, pickBar = null;
const TABS = [['today', '今天', '<path d="M12 3c4 5 7 8 7 11.500a7 7 0 0 1-14 0C5 11 8 8 12 3z"/>'], ['log', '記錄', '<path d="M5 20v-7M12 20V5M19 20v-10"/>'], ['prize', '成就', '<circle cx="12" cy="9" r="6"/><path d="M8.500 14L7 21l5-2.500L17 21l-1.500-7"/>'], ['set', '設定', '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>']];
const svgIco = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const seedIco = '<svg viewBox="-8 -13 16 26" aria-hidden="true"><path d="M0-11C5-5 6.400 3 4.400 7.600 3 11-3 11-4.400 7.600-6.400 3-5-5 0-11z" fill="#3B332E"/><path d="M0-11Q-5 0-2.500 10M0-11V10M0-11Q5 0 2.500 10" stroke="#E8DCC4" fill="none" stroke-width="1.300"/></svg>';
const itemRow = e => { const d = C.drinkOf(s, e.k), w = C.waterOf(e); return `<button class="item row" data-a="edit" data-id="${e.id}" aria-label="修改 ${clock(e.t)} ${esc(d.name)} ${e.ml} ml"><span class="ico">${Icons.svg(d)}</span><span class="grow">${esc(d.name)} <span class="num">${e.ml} ml</span>${w !== e.ml ? `<br><span class="soft small num">含水 ${w} ml</span>` : ''}</span><span class="soft num">${clock(e.t)}</span><span class="soft" aria-hidden="true">›</span></button>`; };

const VIEW = {
  today() {
    const k = today(), d = new Date(), ml = C.totalOn(s, k), g = C.goalOn(s, k), list = C.entriesOn(s, k).reverse(), pre = C.presetOf(s), pd = C.drinkOf(s, pre.k);
    return `<section class="scene"><canvas id="back"></canvas>
      <div class="head"><p>${d.getMonth() + 1}月${d.getDate()}日 星期${WD[d.getDay()]}</p><b class="num" id="total">${fmt(ml)}</b><span class="unit">ml</span><p id="left">${leftText(ml, g)}</p></div>
      <p class="say" id="say" hidden></p>
      <div id="pet"><canvas></canvas><button data-a="pet" aria-label="跟栗子玩"></button></div>
      <canvas id="front" style="z-index:3"></canvas>
      <svg id="bottle" viewBox="0 0 174 300" role="img" aria-label="水瓶：今天喝到目標的 ${Math.round(ml / g * 100)}%"><defs><clipPath id="in"><rect x="78" y="4" width="92" height="196" rx="24"/></clipPath></defs>
        <rect x="78" y="4" width="92" height="196" rx="24" fill="#E4EFF0" opacity=".88"/><g clip-path="url(#in)"><g id="level"><path id="wave" d="M60 4q15-8 30 0t30 0t30 0t30 0t30 0t30 0V230H60z" fill="#5FA9CB"/></g><g fill="#D5EDF5"><circle class="bub" cx="110" cy="180" r="5"/><circle class="bub" cx="130" cy="188" r="4" style="animation-delay:.35s"/><circle class="bub" cx="144" cy="178" r="6" style="animation-delay:.7s"/></g></g>
        <path d="M158 53h12M152 102h18M158 151h12" stroke="#4A7F96" stroke-width="2.500"/><rect x="78" y="4" width="92" height="196" rx="24" fill="none" stroke="#9DBAC2" stroke-width="3"/><path d="M88 34v110" stroke="#FFF" stroke-width="5" stroke-linecap="round" opacity=".6"/>
        <text x="118" y="112" text-anchor="middle" font-size="25" id="pct" fill="#173F52">${Math.round(ml / g * 100)}%</text>
        <rect x="90" y="196" width="68" height="22" rx="7" fill="#B8692F"/><path d="M96 204h56" stroke="#D98E50" stroke-width="3" stroke-linecap="round"/><path d="M124 218v12q0 14-16 15l-58 5" fill="none" stroke="#8E989D" stroke-width="10" stroke-linecap="round"/><path d="M121 220v9q0 11-14 12l-52 4" fill="none" stroke="#D3DADD" stroke-width="3" stroke-linecap="round"/><circle cx="46" cy="250" r="6.500" fill="#B9C2C6"/></svg></section>
      <div class="panel">${s.sample ? '<div class="trial row"><span class="grow">現在是示範資料</span><button class="link" data-a="zero">從零開始</button></div>' : ''}
        <button class="btn" data-a="drinkup" aria-label="喝一杯，直接記錄${esc(pd.name)} ${pre.ml} ml">＋ 喝一杯</button>
        <div class="row fixed"><span class="ico">${Icons.svg(pd)}</span><span class="grow">${esc(pd.name)}<br><span class="num soft">${pre.ml} ml</span></span><button class="btn" data-a="preset" aria-label="編輯固定的飲料和水量">編輯</button></div>
        <div class="card"><h2>今天喝的</h2>${list.length ? list.map(itemRow).join('') : '<p class="soft" style="margin-top:8px">還沒有紀錄</p>'}</div></div>`;
  },
  log() {
    const t = today(), st = C.stats(s, mode, at), d = C.dateOf(at), a = st.days[0].k, b = st.days[st.days.length - 1].k, D = q => { const x = C.dateOf(q); return `${x.getMonth() + 1}/${x.getDate()}`; };
    const title = mode === 'day' ? dayName(at) : mode === 'week' ? `${D(a)} – ${D(b)}` : mode === 'month' ? `${d.getFullYear()}年${d.getMonth() + 1}月` : `${d.getFullYear()}年`;
    const goal = C.goalOn(s, at), list = mode === 'day' ? C.entriesOn(s, at).reverse() : [];
    const facts = mode === 'day' ? [['喝了', `${fmt(st.total)} ml`], ['目標', `${fmt(goal)} ml`], st.total >= goal ? ['達成', `${Math.round(st.total / goal * 100)}%`] : ['還差', `${fmt(goal - st.total)} ml`]] : [['每天平均', `${fmt(st.avg)} ml`], ['達標', `${st.met} 天`], ['總共', `${L(st.total)} L`]];
    const most = st.share[0]?.[1] || 1;
    return `<div class="page"><h1>記錄</h1><div class="seg">${[['day', '天'], ['week', '週'], ['month', '月'], ['year', '年']].map(([k, n]) => `<button data-a="mode" data-v="${k}" aria-pressed="${mode === k}">${n}</button>`).join('')}</div>
      <div class="nav"><button data-a="step" data-v="-1" aria-label="往前">‹</button><span>${title}</span><button data-a="step" data-v="1" aria-label="往後" ${b >= t ? 'disabled' : ''}>›</button></div>
      <div class="card"><div class="facts num">${facts.map(([n, v]) => `<div><span class="soft small">${n}</span><b>${v}</b></div>`).join('')}</div><svg class="chart" id="chart" role="img"></svg><p class="soft small" id="tip" aria-live="polite"></p></div>
      ${mode === 'month' ? `<div class="card"><h2>瓜子月曆</h2><div class="cal">${'一二三四五六日'.split('').map(w => `<span class="soft" style="min-height:28px">${w}</span>`).join('')}${'<span></span>'.repeat((C.dateOf(a).getDay() + 6) % 7)}${st.days.map(q => { const met = q.ml > 0 && q.ml >= q.goal; return `<button class="${q.k > t ? 'dim' : ''} ${q.k === t ? 'now' : ''}" data-a="day" data-k="${q.k}" ${q.k > t ? 'disabled' : ''} aria-label="${D(q.k)}，${fmt(q.ml)} ml${met ? '，達標' : ''}">${C.dateOf(q.k).getDate()}<em>${met ? seedIco : q.ml ? '·' : ''}</em></button>`; }).join('')}</div></div>` : ''}
      ${mode === 'day' ? `<div class="card"><div class="row"><h2 class="grow">紀錄</h2><button class="link" data-a="add" data-day="${at}">＋ 補記</button></div>${list.length ? list.map(itemRow).join('') : '<p class="soft">這天沒有紀錄</p>'}</div>` : st.share.length ? `<div class="card"><h2>都喝些什麼</h2>${st.share.slice(0, 6).map(([k, ml]) => { const q = C.drinkOf(s, k); return `<div class="bar"><span class="ico">${Icons.svg(q)}</span><span>${esc(q.name)}</span><span><i style="width:${Math.max(4, ml / most * 100)}%"></i></span><span class="num soft">${L(ml)} L</span></div>`; }).join('')}</div>` : ''}</div>`;
  },
  prize() {
    const n = C.metDays(s).length, st = C.streaks(s, today()), next = C.REWARDS.find(r => r.n > n), groups = C.badges(s, today()), got = groups.flatMap(g => g.items).filter(x => x.got).length;
    return `<div class="page"><h1>成就</h1><div class="card jar"><div><span class="soft">達標一天，存一顆瓜子</span><br><b class="num">${n}</b> 顆</div><p class="soft" style="padding-bottom:8px;text-align:right;white-space:nowrap">連續 ${st.now} 天<br>最長 ${st.best} 天</p><canvas id="pile"></canvas></div>
      <div class="card"><h2>幫栗子布置</h2><p class="soft">${next ? `再 ${next.n - n} 顆瓜子，就有${next.name}` : '全部都拿到了！'}</p><div class="gifts">${C.REWARDS.map(r => { const on = s.look[r.kind] === r.id, has = n >= r.n; return `<button class="gift" data-a="gift" data-id="${r.id}" aria-pressed="${on}" ${has ? '' : 'disabled'}><canvas data-pre="${r.id}"></canvas>${r.name}<span class="soft small">${has ? on ? '使用中' : r.kind === 'wear' ? '點一下穿上' : '點一下擺上' : `${r.n} 顆瓜子`}</span></button>`; }).join('')}</div></div>
      <div class="row"><h2 class="grow">徽章</h2><span class="soft num">${got} / ${groups.reduce((a, g) => a + g.items.length, 0)}</span></div>
      ${groups.map(g => `<div class="card"><div class="row"><span class="grow">${g.name}</span><span class="soft num">${g.unit ? `目前 ${g.now} ${g.unit}` : `${g.items.filter(x => x.got).length} / ${g.items.length}`}</span></div><div class="medals">${g.items.map(x => `<div class="medal ${x.got ? 'got' : ''}"><i aria-hidden="true">${x.n}</i>${x.name}<span class="soft">${x.got ? '' : '<br>還沒'}</span></div>`).join('')}</div></div>`).join('')}</div>`;
  },
  set() {
    const r = s.remind, g = C.goalOn(s, today()), sw = (a, on, name, sub = '') => `<button class="set" role="switch" aria-checked="${on}" data-a="${a}"><span>${name}${sub ? `<br><span class="soft small">${sub}</span>` : ''}</span><span class="sw"></span></button>`, times = C.remindTimes(r);
    return `<div class="page"><h1>設定</h1>
      <div class="card"><h2>每日目標</h2><div class="amount" style="margin-top:10px"><button data-a="goal" data-v="-100" aria-label="減 100">－</button><label class="num"><span style="font-size:40px">${fmt(g)}</span> ml</label><button data-a="goal" data-v="100" aria-label="加 100">＋</button></div><p class="soft small" style="margin-top:8px">改了從今天開始算，之前的達標紀錄不變。</p></div>
      <div class="card"><h2>提醒</h2>${sw('r-on', r.on, '栗子提醒我喝水', r.on ? `每天 ${times.length} 次` : '')}${r.on ? `
        <label class="set"><span>開始</span><input type="time" id="r-from" value="${r.from}"></label><label class="set"><span>結束</span><input type="time" id="r-to" value="${r.to}"></label>${times.length ? '' : '<p class="err">結束時間要比開始時間晚</p>'}
        <div class="set" style="display:block;padding:12px 0"><p style="margin-bottom:8px">多久一次</p><div class="pick">${[[45, '45 分'], [60, '1 小時'], [90, '1.5 小時'], [120, '2 小時'], [180, '3 小時']].map(([v, n]) => `<button data-a="r-every" data-v="${v}" aria-pressed="${r.every === v}">${n}</button>`).join('')}</div></div>
        <div class="set" style="display:block;padding:12px 0"><p style="margin-bottom:8px">哪幾天</p><div class="pick days">${[1, 2, 3, 4, 5, 6, 0].map(v => `<button data-a="r-day" data-v="${v}" aria-pressed="${r.days.includes(v)}" aria-label="星期${WD[v]}">${WD[v]}</button>`).join('')}</div></div>
        ${sw('r-stop', r.stop, '達標後就不再提醒')}<p class="soft small">剛喝過的話會跳過那一次。</p>` : ''}${native ? (r.on && !native.canNotify() ? '<button class="btn" style="width:100%;margin-top:12px" data-a="allow">手機還沒允許通知，點這裡開啟</button>' : r.on ? '<button class="link" data-a="late">提醒常常遲到或沒跳？</button>' : '') : '<p class="soft small" style="margin-top:6px">試用版可以先調好習慣，正式 App 才會跳通知。</p>'}</div>
      <div class="card"><h2>我的杯子</h2><div class="pick" style="margin-top:12px">${s.cups.map(c => `<button data-a="cup-edit" data-v="${c}" class="num">${c} ml</button>`).join('')}${s.cups.length < 12 ? '<button data-a="cup-edit">＋ 新增</button>' : ''}</div></div>
      <div class="card"><h2>飲料種類</h2><p class="soft small">百分比是算進喝水量的比例，點進去可以改。</p>${C.drinks(s).map(d => `<button class="item row" data-a="drink" data-k="${d.id}"><span class="ico" ${s.hidden.includes(d.id) ? 'style="opacity:.35"' : ''}>${Icons.svg(d)}</span><span class="grow">${esc(d.name)}</span><span class="soft num">${s.hidden.includes(d.id) ? '已隱藏' : d.p + '%'}</span><span class="soft" aria-hidden="true">›</span></button>`).join('')}<button class="btn line" style="width:100%;margin-top:12px" data-a="drink">＋ 新增飲料</button></div>
      <div class="card"><h2>主畫面小工具</h2><p class="soft small">長按手機主畫面 → 小工具 → 栗子喝水，有寬版、小版共四種可以挑。在「成就」幫栗子選的裝飾和擺飾，小工具也會跟著換。</p><div class="wall"><div class="wd ${s.look.widget} ${tod4()} ${s.look.ink === 'dark' ? 'dk' : ''}"><canvas id="wk"></canvas><div><b class="num">1250</b> ml<i></i><span>＋ ${esc(C.drinkOf(s, C.presetOf(s).k).name)} ${C.presetOf(s).ml} ml</span></div></div></div>
        <div class="pick" style="margin-top:12px">${[['clear', '透明'], ['time', '跟著時間'], ['card', '卡片']].map(([v, n]) => `<button data-a="widget" data-v="${v}" aria-pressed="${s.look.widget === v}">${n}</button>`).join('')}</div>
        ${s.look.widget === 'clear' ? `<p style="margin:14px 0 8px">字的顏色</p><div class="pick">${[['auto', '看桌布決定'], ['white', '白字'], ['dark', '深色字']].map(([v, n]) => `<button data-a="ink" data-v="${v}" aria-pressed="${s.look.ink === v}">${n}</button>`).join('')}</div>` : s.look.widget === 'time' ? '<p class="soft small" style="margin-top:10px">清晨、白天、傍晚、夜晚各有不同的光線。</p>' : ''}</div>
      <div class="card"><h2>畫面明暗</h2><div class="pick" style="margin-top:12px">${[['auto', '跟著時間'], ['day', '白天'], ['night', '夜晚']].map(([v, n]) => `<button data-a="theme" data-v="${v}" aria-pressed="${s.look.theme === v}">${n}</button>`).join('')}</div></div>
      ${native ? `<div class="card"><h2>備份</h2><p class="soft small">紀錄只存在這支手機。換手機或移除 App 前，先存一份備份檔。</p><div class="pick" style="margin-top:12px"><button data-a="backup">存備份檔</button><button data-a="restore">讀備份檔</button></div></div>` : ''}
      <button class="btn red" data-a="wipe">清除所有紀錄</button></div>`;
  },
};
const leftText = (ml, g) => ml >= g ? `目標 ${fmt(g)}，達標了` : `目標 ${fmt(g)}，還差 ${fmt(g - ml)}`;

const render = (top = false) => {
  document.documentElement.dataset.tod = todOf(); { const v = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), top = v(tab === 'today' ? '--sky' : '--bg'); $('meta[name=theme-color]').content = top; native?.bars(top, v('--nav'), todOf() !== 'night'); }
  const y = scrollY; $('#view').innerHTML = VIEW[tab]();
  $('#tabs').innerHTML = TABS.map(([k, n, p]) => `<button data-a="tab" data-v="${k}" ${tab === k ? 'aria-current="page"' : ''}>${svgIco(p)}${n}</button>`).join('');
  if (tab === 'today') { paintScene(); paintPet(); setLevel(); }
  if (tab === 'log') chart(); if (tab === 'prize') paintPrize(); if (tab === 'set') Kuri.draw($('#wk'), { seeds: 0, pose: 0, ...wear() }); scrollTo(0, top ? 0 : y);
};
const paintScene = () => Kuri.scene($('#back'), $('#front'), $('.scene').clientWidth, 404, todOf(), s.look.decor, 372);
const paintPrize = () => { const w = $('.jar').clientWidth; Kuri.pile($('#pile'), C.metDays(s).length, w, Math.min(150, 34 + Math.ceil(C.metDays(s).length / 14) * 13)); for (const c of document.querySelectorAll('[data-pre]')) Kuri.preview(c, c.dataset.pre, 120, 92); };
let shown = 0;
const setLevel = (from = shown) => { const k = today(), ml = C.totalOn(s, k), g = C.goalOn(s, k), e = $('#level'), y = r => `translateY(${196 * (1 - Math.min(1, r)) + (r >= 1 ? -8 : 0)}px)`; e.style.transition = 'none'; e.style.transform = y(from / g); e.getBoundingClientRect(); e.style.transition = ''; e.style.transform = y(ml / g); shown = ml; };

// ---- 圖表 ----
const nice = v => { for (const n of [500, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 6000, 8000, 10000, 15000, 20000, 40000]) if (n >= v) return n; return v; };
const chart = () => {
  const e = $('#chart'), W = Math.max(260, e.closest('.card').clientWidth - 36), H = 220, l = 44, r = W - 6, t = 14, b = H - 26, css = n => `var(--${n})`; let o = '', label = '';
  const goal = C.goalOn(s, at), grid = (max, y) => [0, max / 2, max].map(v => `<path d="M${l} ${y(v)}H${r}" stroke="${css('line')}"/><text x="${l - 8}" y="${y(v) + 5}" text-anchor="end">${v ? (v / 1000).toFixed(v % 1000 % 500 ? 2 : v % 1000 ? 1 : 0) + 'L' : 0}</text>`).join('') + `<path d="M${l} ${y(goal)}H${r}" stroke="${css('main')}" stroke-width="2" stroke-dasharray="3 6" stroke-linecap="round"/>`;
  if (mode === 'day') {
    let sum = 0; const list = C.entriesOn(s, at), base = +C.dateOf(at), pts = list.map(q => ({ h: (q.t - base) / 36e5, y: sum += C.waterOf(q), q })), max = nice(Math.max(goal, sum) * 1.06), X = h => l + (r - l - 8) * h / 24, Y = v => b - (b - t) * v / max;
    o = grid(max, Y) + [0, 6, 12, 18, 24].map(h => `<text x="${X(h)}" y="${H - 4}" text-anchor="middle">${h}時</text>`).join('');
    if (pts.length) { const line = `M${X(pts[0].h)} ${Y(0)}` + pts.map((p, i) => `L${X(p.h)} ${Y(p.y)}`).join(''); o += `<path d="${line}L${X(pts[pts.length - 1].h)} ${Y(0)}z" fill="${css('fill')}" opacity=".28"/><path d="${line}" fill="none" stroke="${css('fill')}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>` + pts.map((p, i) => `<g data-a="bar" data-v="${i}" style="cursor:pointer"><circle cx="${X(p.h)}" cy="${Y(p.y)}" r="20" fill="transparent"/><circle cx="${X(p.h)}" cy="${Y(p.y)}" r="${pickBar === i ? 8 : 5.5}" fill="${css('fill')}" stroke="${css('card')}" stroke-width="2.5"/></g>`).join(''); const p = pts[pickBar]; label = p ? `${clock(p.q.t)} ${C.drinkOf(s, p.q.k).name} ${p.q.ml} ml，累積 ${fmt(p.y)} ml` : '點圓點看每一杯，虛線是目標'; } else label = '虛線是目標';
  } else {
    const st = C.stats(s, mode, at), bars = mode === 'year' ? C.months(s, at).map(m => ({ v: m.avg, n: m.m, k: `${at.slice(0, 4)}-${String(m.m).padStart(2, '0')}-01`, t: `${m.m}月 平均 ${fmt(m.avg)} ml，達標 ${m.met} 天` })) : st.days.map((d, i) => { const x = C.dateOf(d.k); return { v: d.ml, goal: d.goal, n: mode === 'week' ? WD[x.getDay()] : (i === 0 || (i + 1) % 5 === 0) ? i + 1 : '', k: d.k, t: `${x.getMonth() + 1}/${x.getDate()}（${WD[x.getDay()]}）${fmt(d.ml)} ml` }; });
    const max = nice(Math.max(goal, ...bars.map(q => q.v)) * 1.06), Y = v => b - (b - t) * v / max, step = (r - l) / bars.length, bw = Math.min(30, step * .68);
    o = grid(max, Y) + bars.map((q, i) => { const x = l + step * (i + .5), h = Math.max(q.v ? 3 : 0, b - Y(q.v)), rr = Math.min(6, bw / 2, h); return `<g data-a="bar" data-v="${i}" style="cursor:pointer"><rect x="${x - step / 2}" y="${t}" width="${step}" height="${b - t + 24}" fill="transparent"/>${q.v ? `<path d="M${x - bw / 2} ${b}V${b - h + rr}q0-${rr} ${rr}-${rr}h${bw - 2 * rr}q${rr} 0 ${rr} ${rr}V${b}z" fill="${pickBar === i ? css('main') : q.v >= (q.goal ?? goal) ? css('fill') : css('pale')}"/>` : ''}<text x="${x}" y="${H - 4}" text-anchor="middle">${q.n}</text></g>`; }).join('');
    label = bars[pickBar] ? bars[pickBar].t + (bars[pickBar].v ? '，再點一次看細節' : '') : '深藍是達標，虛線是目標'; e.bars = bars;
  }
  e.setAttribute('viewBox', `0 0 ${W} ${H}`); e.innerHTML = o; e.setAttribute('aria-label', $('.facts').textContent); $('#tip').textContent = label;
};

// ---- 提示條 ----
let toastTimer = 0, undo = null;
const toast = (t, back) => { const e = $('#toast'); undo = back ?? null; e.innerHTML = `<span></span>${back ? '<button data-a="undo">復原</button>' : ''}`; $('span', e).textContent = t; e.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => { e.classList.remove('on'); undo = null; }, 5000); };

// ---- 記一杯 ----
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const cheer = (k, ml, wasMet) => {
  const d = C.drinkOf(s, k), r = REACT[k] ?? { hold: 1, face: 'shut', say: ['這杯看起來不錯'] }, day = today(), met = C.totalOn(s, day) >= C.goalOn(s, day), much = C.lastHour(s, Date.now()) > 1200;
  const badge = C.badges(s, day).flatMap(g => g.items).filter(b => b.got && !s.seen.includes(b.id)); s.seen.push(...badge.map(b => b.id));
  const say = much ? '這小時喝很多了，先歇一歇' : r.say[Math.floor(Math.random() * r.say.length)];
  setMood({ d: { pose: r.pose ?? 0, face: r.face, puff: r.puff, steam: r.steam }, drink: r.hold ? d : null, sip: r.sip, say }, met && !wasMet ? 3600 : 6500);
  if (met && !wasMet) setTimeout(() => setMood({ d: { pose: 10 }, hop: true, say: '達標！瓜子存一顆' }, 7000), 3600);
  if (badge.length) setTimeout(() => toast(`拿到徽章：${badge.map(b => b.name).join('、')}`), met && !wasMet ? 5200 : 2600);
};
const add = (k, ml, t = Date.now()) => {
  const day = today(), wasMet = C.totalOn(s, day) >= C.goalOn(s, day), e = { id: uid(), t, k, ml, p: C.drinkOf(s, k).p }; s.entries.push(e); s.entries.sort((a, b) => a.t - b.t);
  const isToday = C.keyOf(t) === day; if (isToday && tab !== 'today') tab = 'today', render(true); else render();
  if (isToday) { scrollTo({ top: 0, behavior: 'smooth' }); cheer(k, ml, wasMet); } save();
  toast(`記下了：${C.drinkOf(s, k).name} ${ml} ml`, () => { s.entries = s.entries.filter(q => q.id !== e.id); save(); setMood(null); render(); });
};

// ---- 下方面板 ----
const closeSheet = () => { sheet = null; $('#shade').hidden = true; $('#shade').innerHTML = ''; };
const local = t => { const d = new Date(t); return `${C.keyOf(t)}T${clock(t)}`; };
const head = t => `<div class="row"><h2 class="grow" style="font-size:24px">${t}</h2><button class="x" data-a="close" aria-label="關閉">×</button></div>`;
const amount = v => `<div class="amount"><button data-a="ml" data-v="-10" aria-label="減 10">－</button><label><input type="number" id="ml" inputmode="numeric" min="10" max="3000" value="${v}" aria-label="水量" aria-describedby="err"> ml</label><button data-a="ml" data-v="10" aria-label="加 10">＋</button></div><input type="range" id="mlr" min="10" max="1000" step="10" value="${Math.min(1000, v)}" aria-label="拖動調整水量">`;
const TINTS = ['#5A8F7B', '#C2705A', '#8A7BB0', '#D59B3A', '#5B86A8', '#B5657E', '#7A5A44', '#93A34E'], SHAPES = [['mug', '馬克杯'], ['glass', '玻璃杯'], ['togo', '手搖杯'], ['bottle', '瓶子'], ['bowl', '碗']];
const mark = b => { for (const x of b.parentNode.children) x.setAttribute('aria-pressed', x === b); $('#look').innerHTML = Icons.svg({ id: 'new', c: sheet.c, v: sheet.v }); };
// 常喝的排前面；正在改的那種一定看得到
const ranked = k => { const n = {}; for (const e of s.entries) n[e.k] = (n[e.k] ?? 0) + 1; const l = C.drinks(s).filter(x => !s.hidden.includes(x.id) || x.id === k).map((x, i) => [x, i]).sort((a, b) => (n[b[0].id] ?? 0) - (n[a[0].id] ?? 0) || a[1] - b[1]).map(x => x[0]), i = l.findIndex(x => x.id === sheet.k0); if (i > 6) l.splice(6, 0, ...l.splice(i, 1)); return l; };
const SHEET = {
  drink() {
    const q = sheet, d = C.drinkOf(s, q.k), all = ranked(q.k), list = q.more ? all : all.slice(0, 7), w = Math.round(q.ml * (q.p ?? d.p) / 100);
    const rec = q.fix ? C.recents(s) : [];
    return `${head(q.id ? '修改這一杯' : q.fix ? '固定喝哪一杯' : '補記一杯')}${rec.length ? `<div class="chips" aria-label="最近喝過，點一下就固定">${rec.map(r => { const x = C.drinkOf(s, r.k); return `<button class="chip" data-a="pick" data-k="${r.k}" data-ml="${r.ml}">${Icons.svg(x)}<span>${esc(x.name)}<br><span class="num">${r.ml} ml</span></span></button>`; }).join('')}</div>` : ''}<div class="grid">${list.map(x => `<button data-a="kind" data-k="${x.id}" aria-pressed="${x.id === q.k}">${Icons.svg(x)}${esc(x.name)}</button>`).join('')}<button data-a="kind-new" class="plus"><b aria-hidden="true">＋</b>自己新增</button>${list.length < all.length ? '<button class="more" data-a="more">其他飲料</button>' : ''}</div>
      <div class="pick" id="cups" aria-label="杯子，長按可以改">${s.cups.map(c => `<button data-a="cup" data-v="${c}" aria-pressed="${c === q.ml}" class="num">${c}</button>`).join('')}</div>${amount(q.ml)}
      ${q.fix ? '' : `<div class="row"><label for="when">時間</label><input class="grow" type="datetime-local" id="when" value="${local(q.t)}" max="${local(Date.now())}"></div>`}<p class="soft" id="water" style="min-height:28px">${waterText(w, q.ml)}</p><p class="err" id="err" aria-live="polite"></p>
      <div class="foot">${q.id ? '<button class="btn red" data-a="del">刪除</button>' : q.fix ? '<button class="btn line" data-a="once">只喝這次</button>' : ''}<button class="btn" data-a="${q.fix ? 'fix' : 'ok'}">${q.id ? '儲存' : q.fix ? '固定這杯' : '記下來'}</button></div>`;
  },
  cup() { return `${head(sheet.old ? '修改杯子' : '新增杯子')}${amount(sheet.ml)}<p class="err" id="err" aria-live="polite"></p><div class="foot">${sheet.old && s.cups.length > 1 ? '<button class="btn red" data-a="cup-del">刪除</button>' : ''}<button class="btn" data-a="cup-ok">儲存</button></div>`; },
  kind() {
    const d = sheet.k ? C.drinkOf(s, sheet.k) : { name: '', p: 90 }, mine = !sheet.k || /^my/.test(sheet.k); if (mine) { sheet.c ??= d.c ?? TINTS[s.custom.length % TINTS.length]; sheet.v ??= d.v ?? 'mug'; }
    return `${head(sheet.k ? esc(d.name) : '新增飲料')}${mine ? `<div class="row"><span class="ico" id="look" style="width:52px">${Icons.svg({ id: 'new', c: sheet.c, v: sheet.v })}</span><label class="grow">名稱<br><input type="text" id="dn" maxlength="12" value="${esc(d.name)}" style="width:100%" placeholder="例如：豆漿" aria-describedby="err"></label></div>
      <div class="grid five" aria-label="容器">${SHAPES.map(([v, n]) => `<button data-a="shape" data-v="${v}" aria-pressed="${v === sheet.v}">${Icons.svg({ id: 'new', c: '#A9825A', v })}${n}</button>`).join('')}</div>
      <div class="tints" aria-label="顏色">${TINTS.map((c, i) => `<button data-a="tint" data-v="${c}" aria-pressed="${c === sheet.c}" aria-label="顏色 ${i + 1}" style="background:${c}"></button>`).join('')}</div>` : ''}
      <label>每 100 ml 算多少水<span class="num" id="dpv" style="float:right">${d.p} ml</span><input type="range" id="dp" min="0" max="100" value="${d.p}"></label><p class="soft small">${sheet.k ? '改了只影響之後的紀錄。' : '不確定就不用動，大多數飲料差不多是 90。'}</p><p class="err" id="err" aria-live="polite"></p>
      <div class="foot">${!sheet.k ? '' : mine ? '<button class="btn red" data-a="kind-del">刪除</button>' : sheet.k === 'water' ? '' : `<button class="btn line" data-a="kind-hide">${s.hidden.includes(sheet.k) ? '重新顯示' : '隱藏'}</button>`}<button class="btn" data-a="kind-ok">儲存</button></div>`;
  },
  ask() { return `${head(sheet.title)}<p>${sheet.text}</p><div class="foot"><button class="btn line" data-a="close">取消</button><button class="btn" data-a="yes">${sheet.yes}</button></div>`; },
  hello() { return `<div style="text-align:center"><canvas id="face"></canvas></div><h2 style="text-align:center;font-size:26px">嗨，我是栗子</h2><p style="text-align:center">要不要我提醒你喝水？<br>早上 8 點到晚上 9 點，每 1.5 小時一次，達標就停。</p><p class="soft small" style="text-align:center">之後都可以在「設定」改。</p><div class="foot"><button class="btn line" data-a="hello" data-v="0">先不用</button><button class="btn" data-a="hello" data-v="1">好，提醒我</button></div>`; },
};
const waterText = (w, ml) => w === ml ? '' : `含水約 ${w} ml`;
const openSheet = o => { sheet = o; if (o.type === 'drink') o.k0 ??= o.k; const e = $('#shade'); e.hidden = false; e.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${SHEET[o.type]()}</div>`; if (o.type === 'hello') { const c = $('#face'); Kuri.draw(c, { seeds: 0, pose: 4 }); } (o.type === 'hello' ? $('.btn:last-child', e) : $('.x', e))?.focus({ preventScroll: true }); };
const redraw = () => { const y = $('.sheet').scrollTop; $('.sheet').style.animation = 'none'; $('.sheet').innerHTML = SHEET[sheet.type](); $('.sheet').scrollTop = y; };
const err = t => { $('#err').textContent = t; return false; };
const readMl = () => { const v = Math.round(+$('#ml').value); if (!$('#ml').value || !(v >= 10 && v <= 3000)) return err('水量請填 10 到 3000 ml') || 0; return v; };
const syncMl = v => { sheet.ml = v; if ($('#mlr')) $('#mlr').value = v; for (const b of document.querySelectorAll('#cups button')) b.setAttribute('aria-pressed', +b.dataset.v === v); if ($('#water')) $('#water').textContent = waterText(Math.round(v * (sheet.p ?? C.drinkOf(s, sheet.k).p) / 100), v); $('#err').textContent = ''; };

const DO = {
  tab: v => { if (v === tab) { scrollTo({ top: 0, behavior: 'smooth' }); return; } tab = v; if (v === 'log') { mode = 'day'; at = today(); } pickBar = null; render(true); },
  pet: () => { const asleep = !mood && napTime(); if (asleep) return setMood({ d: { pose: 9 }, say: '嗯……你也還沒睡呀' }, 5000); tapN = tapN % (IDLE.length - 1) + 1; const m = IDLE[tapN]; setMood({ d: { pose: m.pose }, say: m.say }, 7000); },
  add: (v, b) => { const last = C.recents(s, 1)[0] ?? { k: 'water', ml: 300 }, day = b.dataset.day; openSheet({ type: 'drink', k: last.k, ml: last.ml, t: day && day !== today() ? +C.dateOf(day) + 12 * 36e5 : Date.now() }); },
  // 連點兩下只算一杯
  drinkup: () => { if (Date.now() - lastUp < 700) return; lastUp = Date.now(); const p = C.presetOf(s); add(p.k, p.ml); },
  preset: () => { const p = C.presetOf(s); openSheet({ type: 'drink', fix: true, k: p.k, ml: p.ml, t: Date.now() }); },
  pick: (v, b) => setPreset(b.dataset.k, +b.dataset.ml), fix: () => { const ml = readMl(); if (ml) setPreset(sheet.k, ml); }, once: () => { const ml = readMl(), k = sheet.k; if (ml) { closeSheet(); add(k, ml); } },
  edit: (v, b) => { const e = s.entries.find(q => q.id === b.dataset.id); if (e) openSheet({ type: 'drink', ...e }); },
  kind: (v, b) => { const w = $('#when')?.value; if (b.dataset.k !== sheet.k) { sheet.k = b.dataset.k; delete sheet.p; } redraw(); if (w) $('#when').value = w; },
  more: () => { const w = $('#when')?.value; sheet.more = true; redraw(); if (w) $('#when').value = w; },
  cup: v => { $('#ml').value = v; syncMl(+v); }, ml: v => { const n = Math.min(3000, Math.max(10, (Math.round(+$('#ml').value) || 0) + +v)); $('#ml').value = n; syncMl(n); },
  ok: () => {
    const ml = readMl(); if (!ml) return; const t0 = $('#when').value, t = t0 === local(sheet.t) ? sheet.t : +new Date(t0); if (!t0 || !Number.isFinite(t)) return err('請選時間'); if (t > Date.now() + 6e4) return err('時間不能是未來');
    const q = sheet; closeSheet(); if (!q.id) return add(q.k, ml, t);
    const e = s.entries.find(x => x.id === q.id), old = { ...e }; Object.assign(e, { k: q.k, ml, t, p: q.p ?? C.drinkOf(s, q.k).p }); s.entries.sort((a, b) => a.t - b.t); save(); render(); toast('改好了', () => { Object.assign(e, old); s.entries.sort((a, b) => a.t - b.t); save(); render(); });
  },
  del: () => { const i = s.entries.findIndex(q => q.id === sheet.id), e = s.entries[i]; closeSheet(); s.entries.splice(i, 1); save(); render(); toast('刪掉了', () => { s.entries.push(e); s.entries.sort((a, b) => a.t - b.t); save(); render(); }); },
  undo: () => { const f = undo; $('#toast').classList.remove('on'); undo = null; f?.(); }, close: () => { const b = sheet?.back; b ? openSheet(b) : closeSheet(); }, yes: () => { const f = sheet.go; closeSheet(); f(); },
  mode: v => { mode = v; pickBar = null; if (at > today()) at = today(); render(); }, step: v => { at = C.stepOf(mode, at, +v); if (at > today()) at = today(); pickBar = null; render(); }, day: (v, b) => { mode = 'day'; at = b.dataset.k; pickBar = null; render(true); },
  bar: v => { const i = +v; if (mode !== 'day' && pickBar === i && $('#chart').bars[i].v) { at = $('#chart').bars[i].k; mode = mode === 'year' ? 'month' : 'day'; pickBar = null; return render(true); } pickBar = pickBar === i ? null : i; chart(); },
  gift: (v, b) => { const r = C.REWARDS.find(x => x.id === b.dataset.id); s.look[r.kind] = s.look[r.kind] === r.id ? '' : r.id; save(); render(); },
  goal: v => { const g = C.goalOn(s, today()) + +v; if (g < 500 || g > 5000) return toast('目標可以設 500 到 5000 ml'); C.setGoal(s, g, today()); save(); render(); },
  'r-on': () => { s.remind.on = !s.remind.on; save(); render(); if (s.remind.on) native?.askNotify(); }, 'r-stop': () => { s.remind.stop = !s.remind.stop; save(); render(); }, 'r-every': v => { s.remind.every = +v; save(); render(); },
  'r-day': v => { const d = s.remind.days, n = +v; s.remind.days = d.includes(n) ? d.filter(x => x !== n) : [...d, n]; if (!s.remind.days.length) { s.remind.days = [n]; toast('至少要選一天'); } save(); render(); },
  'cup-edit': v => openSheet({ type: 'cup', old: +v || 0, ml: +v || 350, back: null }),
  'cup-ok': () => { const ml = readMl(); if (!ml) return; if (ml !== sheet.old && s.cups.includes(ml)) return err('已經有這個杯子了'); s.cups = [...s.cups.filter(c => c !== sheet.old), ml].sort((a, b) => a - b); cupDone(ml); }, 'cup-del': () => { s.cups = s.cups.filter(c => c !== sheet.old); cupDone(); },
  drink: (v, b) => openSheet({ type: 'kind', k: b.dataset.k }),
  'kind-ok': () => {
    const p = +$('#dp').value, back = sheet.back; let k = sheet.k;
    if ($('#dn')) {
      const name = $('#dn').value.trim(), o = s.custom.find(d => d.id === k); if (!name) return err('請填飲料名稱'); if (C.drinks(s).some(d => d.name === name && d.id !== k)) return err('已經有這個名稱了');
      if (o) { Object.assign(o, { name, p, c: sheet.c, v: sheet.v }); delete s.pct[k]; } else { const n = Math.max(0, ...s.custom.map(d => +d.id.slice(2)), ...s.entries.map(e => /^my\d+$/.test(e.k) ? +e.k.slice(2) : 0)) + 1; k = 'my' + n; s.custom.push({ id: k, name, p, c: sheet.c, v: sheet.v }); }
    } else s.pct[k] = p;
    closeSheet(); save(); render(); if (back) { delete back.k0; delete back.p; openSheet({ ...back, k }); }
  },
  // 從飲料選單直接新增，存好就回到選單並選好它
  'kind-new': () => { const w = $('#when')?.value, back = { ...sheet, ml: Math.round(+$('#ml').value) || sheet.ml }; if (w && Number.isFinite(+new Date(w))) back.t = +new Date(w); openSheet({ type: 'kind', back }); },
  shape: (v, b) => { sheet.v = v; mark(b); }, tint: (v, b) => { sheet.c = v; mark(b); },
  widget: v => { s.look.widget = v; save(); render(); }, ink: v => { s.look.ink = v; save(); render(); },
  'kind-hide': () => { const k = sheet.k; s.hidden = s.hidden.includes(k) ? s.hidden.filter(x => x !== k) : [...s.hidden, k]; closeSheet(); save(); render(); },
  'kind-del': () => { const k = sheet.k; if (s.entries.some(e => e.k === k)) return err('已經有這種飲料的紀錄，不能刪除'); s.custom = s.custom.filter(d => d.id !== k); closeSheet(); save(); render(); },
  theme: v => { s.look.theme = v; save(); render(); },
  zero: () => openSheet({ type: 'ask', title: '從零開始？', text: '示範資料會清掉，改成你自己的紀錄。', yes: '清掉，開始', go: reset }), wipe: () => openSheet({ type: 'ask', title: '清除所有紀錄？', text: '喝水紀錄、瓜子和徽章都會清掉，不能復原。目標、杯子和提醒會留著。', yes: '全部清除', go: () => { s.entries = []; s.seen = []; s.look.wear = s.look.decor = ''; s.sample = false; save(); setMood(null); render(true); } }),
  hello: v => { s.remind.on = v === '1'; s.started = true; closeSheet(); save(); render(); if (s.remind.on) native?.askNotify(); },
  allow: () => native.openSettings(true), late: () => openSheet({ type: 'ask', title: '讓提醒準時', text: '三星手機會讓少用的 App 休眠。到「應用程式資訊 → 電池」，選「不受限制」，提醒就不容易被擋掉。', yes: '帶我去設定', go: () => native.openSettings(false) }),
  backup: () => native.backup(JSON.stringify(s), `栗子喝水備份-${today()}.json`), restore: () => native.restore(),
};
let lastUp = 0;
const setPreset = (k, ml) => { s.preset = { k, ml }; closeSheet(); save(); render(); toast(`固定好了：${C.drinkOf(s, k).name} ${ml} ml`); };
const reset = () => { s = C.fresh(); shown = 0; save(); tab = 'today'; setMood(null); render(true); openSheet({ type: 'hello' }); };
const cupDone = v => { const b = sheet.back; save(); if (b) { openSheet(b); if (v) { $('#ml').value = v; syncMl(v); } } else closeSheet(); render(); };

addEventListener('click', e => { if (held) { held = false; return; } if (e.target.id === 'shade' && sheet?.type !== 'hello') return closeSheet(); const b = e.target.closest('[data-a]'); if (b && !b.disabled) DO[b.dataset.a]?.(b.dataset.v, b); });
addEventListener('keydown', e => { if (e.key === 'Escape' && sheet && sheet.type !== 'hello') closeSheet(); });
addEventListener('input', e => { const t = e.target; if (t.id === 'mlr') { $('#ml').value = t.value; syncMl(+t.value); } if (t.id === 'ml') syncMl(Math.round(+t.value) || 0); if (t.id === 'dp') $('#dpv').textContent = t.value + ' ml'; });
addEventListener('change', e => { const t = e.target; if ((t.id === 'r-from' || t.id === 'r-to') && t.value) { s.remind[t.id.slice(2)] = t.value; save(); render(); } });
// 長按杯子可以改
let hold = 0, held = false;
addEventListener('pointerdown', e => { held = false; const b = e.target.closest('#cups [data-a=cup]'); if (b) hold = setTimeout(() => { held = true; const back = { ...sheet }; openSheet({ type: 'cup', old: +b.dataset.v, ml: +b.dataset.v, back }); }, 550); });
for (const n of ['pointerup', 'pointercancel', 'scroll']) addEventListener(n, () => clearTimeout(hold), true); addEventListener('contextmenu', e => { if (e.target.closest('#cups')) e.preventDefault(); });
// 手機返回鍵：先關面板，再回今天（正式 App 會用到）
window.kuriBack = () => { if (sheet) { if (sheet.type !== 'hello') closeSheet(); return true; } if (tab !== 'today') { DO.tab('today'); return true; } return false; };

// 從通知或主畫面小工具記的，回到 App 時接上
window.kuriReload = () => {
  if (!native) return; const t = native.load(); if (!t || t === lastText) { if (tab === 'set' && !sheet) render(); return; }
  const old = new Set(s.entries.map(e => e.id)), day = today(), wasMet = C.totalOn(s, day) >= C.goalOn(s, day); load(); const e = s.entries.filter(q => !old.has(q.id)).pop(); render(); if (e && !sheet && Date.now() - e.t < 3e5) cheer(e.k, e.ml, wasMet), save();
};
window.kuriNotify = ok => { render(); toast(ok ? '好，時間到了我會叫你' : '沒有通知權限，我就叫不到你'); };
window.kuriSaved = ok => toast(ok ? '備份存好了' : '備份沒有存成功');
window.kuriImport = t => { let o = null; try { o = JSON.parse(t); } catch {} if (!o || !Array.isArray(o.entries)) return toast('這不是栗子喝水的備份檔'); const n = C.mend(o); openSheet({ type: 'ask', title: '換成這份備份？', text: `備份裡有 ${n.entries.length} 筆紀錄。現在手機裡的紀錄會被取代。`, yes: '換成備份', go: () => { n.started = true; s = n; shown = 0; save(); render(true); toast('備份讀回來了'); } }); };

// 過了午夜或換時段，畫面自己更新
let lastDay = today(), lastTod = '', lastNap = napTime();
const tick = () => { const d = today(), t = todOf(), n = napTime(); if (d !== lastDay || t !== lastTod || n !== lastNap) { if (at === lastDay) at = d; lastDay = d; lastTod = t; lastNap = n; if (!sheet) render(); } else if (tab === 'today' && !mood) paintPet(); };
setInterval(tick, 60000); addEventListener('visibilitychange', () => document.hidden || tick());
let wide = innerWidth; addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; if (!sheet) render(); } });

load(); lastTod = todOf(); render(true); if (!s.started) openSheet({ type: 'hello' });
}
