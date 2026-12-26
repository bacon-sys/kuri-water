// 計算核心：不碰畫面，手機版與測試共用
(root => {
  const DAY = 864e5;
  // p 是每 100 ml 約含多少水。水、茶、牛奶照原本 App 的比例，其他是約略值，設定裡可以改
  const DRINKS = [
    { id: 'water', name: '水', p: 100, c: '#5FA9CB' }, { id: 'tea', name: '茶', p: 92, c: '#7FA650' },
    { id: 'coffee', name: '咖啡', p: 92, c: '#8A5A3A' }, { id: 'milk', name: '牛奶', p: 87, c: '#C9B68E' },
    { id: 'soup', name: '湯', p: 92, c: '#D0713F' }, { id: 'juice', name: '果汁', p: 88, c: '#EE9B22' },
    { id: 'sport', name: '運動飲料', p: 94, c: '#4E8F9C' }, { id: 'soda', name: '蘇打水', p: 100, c: '#7CB9C9' },
    { id: 'cola', name: '碳酸飲料', p: 89, c: '#7B3B2E' }, { id: 'cocoa', name: '可可', p: 84, c: '#9A6240' },
    { id: 'yogurt', name: '優格', p: 85, c: '#B9A6C9' }, { id: 'beer', name: '啤酒', p: 92, c: '#DDA323' },
    { id: 'wine', name: '葡萄酒', p: 86, c: '#93304A' }, { id: 'spirit', name: '烈酒', p: 65, c: '#B9762B' },
  ];
  const fresh = () => ({ v: 1, entries: [], goals: [{ d: '2000-01-01', ml: 2000 }], cups: [100, 200, 250, 300, 500], preset: { k: 'water', ml: 500 }, pct: {}, hidden: [], custom: [],
    remind: { on: false, from: '08:00', to: '21:00', every: 90, days: [1, 2, 3, 4, 5, 6, 0], stop: true }, look: { wear: '', decor: '', theme: 'auto', widget: 'clear', ink: 'auto' }, seen: [], started: false });

  const two = n => String(n).padStart(2, '0');
  const keyOf = t => { const d = new Date(t); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
  const dateOf = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const shift = (k, n) => { const d = dateOf(k); d.setDate(d.getDate() + n); return keyOf(d); };

  const drinks = s => [...DRINKS, ...s.custom].map(d => ({ ...d, p: s.pct[d.id] ?? d.p }));
  const drinkOf = (s, id) => drinks(s).find(d => d.id === id) ?? { id, name: '其他', p: 100, c: '#999999' };
  const waterOf = e => Math.round(e.ml * e.p / 100);
  const goalOn = (s, k) => { let ml = s.goals[0].ml; for (const g of s.goals) if (g.d <= k) ml = g.ml; return ml; };
  // 改目標只影響今天以後，過去的達標紀錄不變
  const setGoal = (s, ml, today) => { s.goals = s.goals.filter(g => g.d !== today); s.goals.push({ d: today, ml }); s.goals.sort((a, b) => a.d < b.d ? -1 : 1); };

  const byDay = s => { const m = new Map(); for (const e of s.entries) { const k = keyOf(e.t); m.set(k, (m.get(k) ?? 0) + waterOf(e)); } return m; };
  const entriesOn = (s, k) => s.entries.filter(e => keyOf(e.t) === k).sort((a, b) => a.t - b.t);
  const totalOn = (s, k) => entriesOn(s, k).reduce((n, e) => n + waterOf(e), 0);
  const metDays = s => [...byDay(s)].filter(([k, ml]) => ml >= goalOn(s, k)).map(([k]) => k).sort();

  const streaks = (s, today) => {
    const met = new Set(metDays(s)); let best = 0;
    for (const k of met) if (!met.has(shift(k, -1))) { let n = 0, q = k; while (met.has(q)) { n++; q = shift(q, 1); } best = Math.max(best, n); }
    let now = 0, q = met.has(today) ? today : shift(today, -1);
    while (met.has(q)) { now++; q = shift(q, -1); }
    return { now, best };
  };

  // 記過的「飲料＋水量」，最近用的在前
  const recents = (s, n = 8) => { const seen = new Set(), out = []; for (const e of [...s.entries].sort((a, b) => b.t - a.t)) { const k = e.k + e.ml; if (seen.has(k) || s.hidden.includes(e.k)) continue; seen.add(k); out.push({ k: e.k, ml: e.ml }); if (out.length === n) break; } return out; };

  const spanOf = (mode, k) => {
    const d = dateOf(k), list = [];
    if (mode === 'day') return [k];
    if (mode === 'week') { const a = shift(k, -((d.getDay() + 6) % 7)); for (let i = 0; i < 7; i++) list.push(shift(a, i)); return list; }
    if (mode === 'month') { const n = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); for (let i = 1; i <= n; i++) list.push(`${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(i)}`); return list; }
    let q = `${d.getFullYear()}-01-01`; while (q.slice(0, 4) === String(d.getFullYear()).padStart(4, '0')) { list.push(q); q = shift(q, 1); } return list;
  };
  const stepOf = (mode, k, n) => {
    if (mode === 'day') return shift(k, n); if (mode === 'week') return shift(k, 7 * n);
    const d = dateOf(k); return keyOf(mode === 'month' ? new Date(d.getFullYear(), d.getMonth() + n, 1) : new Date(d.getFullYear() + n, 0, 1));
  };
  const stats = (s, mode, k) => {
    const days = spanOf(mode, k), all = byDay(s), a = days[0], b = days[days.length - 1];
    const used = days.filter(q => all.has(q)), total = used.reduce((n, q) => n + all.get(q), 0), share = {};
    for (const e of s.entries) { const q = keyOf(e.t); if (q >= a && q <= b) share[e.k] = (share[e.k] ?? 0) + e.ml; }
    return { days: days.map(q => ({ k: q, ml: all.get(q) ?? 0, goal: goalOn(s, q) })), total, used: used.length, avg: used.length ? Math.round(total / used.length) : 0,
      met: used.filter(q => all.get(q) >= goalOn(s, q)).length, share: Object.entries(share).sort((x, y) => y[1] - x[1]) };
  };
  const months = (s, k) => { const y = k.slice(0, 4); return Array.from({ length: 12 }, (_, i) => { const m = stats(s, 'month', `${y}-${two(i + 1)}-01`); return { m: i + 1, avg: m.avg, met: m.met, used: m.used }; }); };

  const GROUPS = [
    { name: '新習慣', unit: '', of: m => m.kinds, steps: [[1, '第一杯'], [3, '喝過 3 種飲料'], [6, '喝過 6 種飲料']] },
    { name: '記錄天數', unit: '天', of: m => m.days, steps: [3, 5, 10, 15, 30, 60, 100, 200, 365].map(n => [n, `記錄 ${n} 天`]) },
    { name: '達標天數', unit: '天', of: m => m.met, steps: [1, 3, 7, 14, 30, 60, 100, 200, 365].map(n => [n, `達標 ${n} 天`]) },
    { name: '連續達標', unit: '天', of: m => m.best, steps: [2, 3, 5, 7, 14, 30].map(n => [n, `連續 ${n} 天`]) },
    { name: '累積水量', unit: 'L', of: m => m.liters, steps: [10, 50, 100, 200, 365, 500].map(n => [n, `${n} 公升`]) },
  ];
  const badges = (s, today) => {
    const m = { kinds: new Set(s.entries.map(e => e.k)).size, days: byDay(s).size, met: metDays(s).length, best: streaks(s, today).best, liters: Math.floor(s.entries.reduce((n, e) => n + waterOf(e), 0) / 1000) };
    return GROUPS.map(g => ({ name: g.name, unit: g.unit, now: g.of(m), items: g.steps.map(([n, name]) => ({ id: g.name + n, n, name, got: g.of(m) >= n })) }));
  };

  const REWARDS = [
    { n: 3, id: 'scarf', kind: 'wear', name: '紅圍巾' }, { n: 5, id: 'plant', kind: 'decor', name: '小盆栽' }, { n: 10, id: 'shades', kind: 'wear', name: '墨鏡' },
    { n: 15, id: 'lantern', kind: 'decor', name: '暖光燈籠' }, { n: 20, id: 'hat', kind: 'wear', name: '毛線帽' }, { n: 30, id: 'wheel', kind: 'decor', name: '木滾輪' }, { n: 50, id: 'hut', kind: 'decor', name: '小木屋' },
  ];

  const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const remindTimes = r => { const a = mins(r.from), b = mins(r.to), out = []; for (let t = a; t <= b && out.length < 60; t += Math.max(15, r.every)) out.push(`${two(Math.floor(t / 60))}:${two(t % 60)}`); return out; };
  // 該不該提醒：不在選的日子、達標了、或剛喝過就不吵
  const shouldRemind = (s, t) => {
    const r = s.remind, d = new Date(t), m = d.getHours() * 60 + d.getMinutes(), k = keyOf(t);
    if (!r.on || !r.days.includes(d.getDay()) || m < mins(r.from) || m > mins(r.to)) return false;
    if (r.stop && totalOn(s, k) >= goalOn(s, k)) return false;
    return !s.entries.some(e => e.t <= t && t - e.t < Math.min(45, r.every / 2) * 6e4);
  };
  // 首頁固定的那一杯；飲料被隱藏或刪掉就退回水
  const presetOf = s => { const ok = drinks(s).some(d => d.id === s.preset.k) && !s.hidden.includes(s.preset.k); return { k: ok ? s.preset.k : 'water', ml: s.preset.ml }; };
  const lastHour = (s, t) => s.entries.filter(e => e.t <= t && t - e.t < 36e5).reduce((n, e) => n + e.ml, 0);

  // 讀回存檔：缺的補預設，壞的丟掉
  const mend = o => {
    const s = fresh(); if (!o || typeof o !== 'object') return s;
    const num = (v, a, b) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b;
    const isDay = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v), isTime = v => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
    if (Array.isArray(o.custom)) s.custom = o.custom.filter(d => d && /^my\d+$/.test(d.id) && typeof d.name === 'string' && num(d.p, 0, 100)).map(d => ({ id: d.id, name: d.name.slice(0, 12), p: d.p, c: /^#[0-9a-f]{6}$/i.test(d.c) ? d.c : '#8E8583', v: ['mug', 'glass', 'togo', 'bottle', 'bowl'].includes(d.v) ? d.v : 'mug' }));
    const ids = new Set([...DRINKS, ...s.custom].map(d => d.id)), used = new Set();
    if (Array.isArray(o.entries)) s.entries = o.entries.filter(e => e && num(e.t, 0, 9e12) && num(e.ml, 1, 5000) && num(e.p, 0, 100) && typeof e.k === 'string').map(e => { let id = String(e.id ?? ''); if (!/^[\w-]{1,40}$/.test(id) || used.has(id)) id = 'x' + used.size; used.add(id); return { id, t: e.t, k: /^\w{1,20}$/.test(e.k) ? e.k : 'other', ml: Math.round(e.ml), p: e.p }; }).sort((a, b) => a.t - b.t);
    if (Array.isArray(o.goals)) { const g = o.goals.filter(g => g && isDay(g.d) && num(g.ml, 200, 6000)); if (g.length) s.goals = g.sort((a, b) => a.d < b.d ? -1 : 1).map(g => ({ d: g.d, ml: g.ml })); }
    if (Array.isArray(o.cups)) { const c = [...new Set(o.cups.filter(v => num(v, 10, 3000)).map(Math.round))].slice(0, 12); if (c.length) s.cups = c.sort((a, b) => a - b); }
    if (o.pct && typeof o.pct === 'object') for (const id of ids) if (num(o.pct[id], 0, 100)) s.pct[id] = o.pct[id];
    if (Array.isArray(o.hidden)) s.hidden = o.hidden.filter(id => ids.has(id) && id !== 'water');
    if (o.preset && ids.has(o.preset.k) && num(o.preset.ml, 10, 3000)) s.preset = { k: o.preset.k, ml: Math.round(o.preset.ml) };
    const r = o.remind ?? {}; for (const k of ['on', 'stop']) if (typeof r[k] === 'boolean') s.remind[k] = r[k]; for (const k of ['from', 'to']) if (isTime(r[k])) s.remind[k] = r[k];
    if (num(r.every, 15, 480)) s.remind.every = r.every; if (Array.isArray(r.days)) s.remind.days = [...new Set(r.days.filter(d => Number.isInteger(d) && d >= 0 && d < 7))];
    const l = o.look ?? {}, has = (k, v) => REWARDS.some(x => x.kind === k && x.id === v); if (has('wear', l.wear)) s.look.wear = l.wear; if (has('decor', l.decor)) s.look.decor = l.decor; if (['auto', 'day', 'night'].includes(l.theme)) s.look.theme = l.theme; if (['clear', 'time', 'card'].includes(l.widget)) s.look.widget = l.widget; if (['auto', 'white', 'dark'].includes(l.ink)) s.look.ink = l.ink;
    if (Array.isArray(o.seen)) s.seen = o.seen.filter(x => typeof x === 'string').slice(0, 200); s.started = !!o.started; return s;
  };

  // 示範資料：只有試用版會用到
  const sample = now => {
    const s = fresh(); let r = 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, today = keyOf(now); s.started = true; s.sample = true;
    const plan = [[7.6, 'water', 300], [8.8, 'coffee', 250], [10.3, 'water', 300], [12.4, 'soup', 250], [14.2, 'tea', 300], [15.8, 'water', 500], [17.4, 'tea', 200], [19.6, 'water', 300], [21.2, 'milk', 200]];
    for (let i = 75; i >= 0; i--) { const k = shift(today, -i), base = +dateOf(k); if (rnd() < .06 && i) continue; const lazy = rnd() < .24;
      for (const [h, d, ml] of plan) { const t = Math.round(base + (h + (rnd() - .5) * .8) * 36e5); if (t > now - 6e5 || rnd() < (lazy ? .5 : .1)) continue; s.entries.push({ id: `d${s.entries.length}`, t, k: d, ml: rnd() < .2 ? ml + 100 : ml, p: DRINKS.find(x => x.id === d).p }); } }
    s.look = { ...s.look, wear: 'scarf', decor: 'plant' }; s.seen = badges(s, today).flatMap(g => g.items.filter(x => x.got).map(x => x.id)); return s;
  };

  const api = { DRINKS, REWARDS, DAY, fresh, keyOf, dateOf, shift, drinks, drinkOf, waterOf, goalOn, setGoal, byDay, entriesOn, totalOn, metDays, streaks, recents, spanOf, stepOf, stats, months, badges, remindTimes, shouldRemind, presetOf, lastHour, mend, sample };
  if (typeof module !== 'undefined') module.exports = api; else root.Core = api;
})(globalThis);
