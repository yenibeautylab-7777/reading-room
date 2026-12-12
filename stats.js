// 기록실: 통계 분석 · 랭킹 · 플래너 · 설정
// 다른 이용자 데이터는 서버가 없는 데모라서 시연용 가상 인물 2,400명으로 만듭니다.
(() => {
'use strict';
const RR = window.RR; if (!RR) return;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pad2 = n => String(Math.floor(n)).padStart(2, '0');
const hm = s => { s = Math.max(0, s); const h = Math.floor(s / 3600), m = Math.floor(s / 60 % 60); return h ? `${h}시간 ${m}분` : `${m}분`; };
const hms = s => pad2(s / 3600) + ':' + pad2(s / 60 % 60) + ':' + pad2(s % 60);
const clock = h => { h = ((h % 24) + 24) % 24; return `${Math.floor(h)}시 ${pad2((h % 1) * 60)}분`; };
const pctTxt = p => p < 10 ? p.toFixed(1).replace(/\.0$/, '') : String(Math.round(p));
const fmtN = n => n.toLocaleString('ko-KR');
const SUBC = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#9887ef'];
const CATS = ['수능', '공무원', '고시', '자격증', '대학생', '어학'];
const CATW = [.3, .2, .08, .15, .17, .1];
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
};
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gauss = r => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const hash = x => (Math.imul(x | 0, 2654435761) >>> 0) % 100;

/* ---------- 하루 경계: 새벽 5시 ---------- */
const SHIFT = 5 * 3600e3, DAY = 864e5;
function dayStart(t) { const d = new Date(t - SHIFT); d.setHours(0, 0, 0, 0); return d.getTime() + SHIFT; }
let T0 = dayStart(Date.now());
const sd = () => new Date(Date.now() - SHIFT);          // '공부 날짜' 기준 오늘
const weekIdx = () => (sd().getDay() + 6) % 7;           // 월=0
const monthIdx = () => sd().getDate() - 1;

/* ---------- 설정 ---------- */
const settings = Object.assign({ nick: '', cat: '수능', ddayName: '', ddayDate: '', subjects: ['국어', '수학', '영어'], sample: true }, LS.get('rr-settings-v1', {}));
if (!Array.isArray(settings.subjects) || !settings.subjects.length) settings.subjects = ['공부'];
const saveSettings = () => LS.set('rr-settings-v1', settings);
const myName = () => settings.nick.trim() || '나';
const subColor = s => SUBC[Math.max(0, settings.subjects.indexOf(s)) % SUBC.length];

/* ---------- 내 기록 (공부한 구간) ---------- */
let segs = LS.get('rr-log-v1', []).filter(x => x && x.s && x.e);
let cur = null, subject = settings.subjects[0], lastSave = 0;
function persist() { const cut = Date.now() - 95 * DAY; segs = segs.filter(x => x.e > cut); LS.set('rr-log-v1', segs); }
addEventListener('pagehide', persist);
document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });

function myDay(ds) {
  const de = ds + DAY;
  const list = segs.filter(x => x.e > ds && x.s < de).map(x => ({ s: Math.max(x.s, ds), e: Math.min(x.e, de), sub: x.sub, cam: x.cam })).sort((a, b) => a.s - b.s);
  const total = list.reduce((a, x) => a + (x.e - x.s), 0) / 1000;
  const sessions = [];
  for (const x of list) { const l = sessions[sessions.length - 1]; if (l && x.s - l.e < 120e3) { l.e = Math.max(l.e, x.e); l.t += (x.e - x.s) / 1000; } else sessions.push({ s: x.s, e: x.e, t: (x.e - x.s) / 1000 }); }
  return { total, list, sessions, first: list.length ? list[0].s : null, last: list.length ? Math.max(...list.map(x => x.e)) : null, sample: false };
}
function sampleDay(k) {
  const ds = T0 - k * DAY, r = rng(9001 + k * 7919);
  if (r() < .12) return { total: 0, list: [], sessions: [], first: null, last: null, sample: true };
  const tot = clamp(4.3 * Math.exp(.42 * gauss(r)), .6, 11) * 3600;
  let t = ds + (clamp(8.6 + gauss(r) * 1.3, 6, 15) - 5) * 3600e3, left = tot;
  const sessions = [], list = [];
  let i = Math.floor(r() * 3);
  while (left > 300) {
    const len = Math.min(left, clamp(50 * 60 * Math.exp(.5 * gauss(r)), 600, 3 * 3600));
    sessions.push({ s: t, e: t + len * 1000, t: len });
    list.push({ s: t, e: t + len * 1000, sub: settings.subjects[i++ % settings.subjects.length], cam: true });
    t += len * 1000 + (5 + r() * 30) * 60e3; left -= len;
  }
  return { total: tot, list, sessions, first: sessions[0].s, last: t, sample: true };
}
function myHist(k) {
  const d = myDay(T0 - k * DAY);
  if (k === 0) { d.total = Math.max(d.total, RR.me.today); return d; }
  return d.total > 0 || !settings.sample ? d : sampleDay(k);
}
function excludedToday() { const d = myDay(T0); return d.total > 20 * 3600 || d.sessions.some(x => x.t > 9 * 3600); }
function camShareToday() { const d = myDay(T0); if (!d.total) return 0; return d.list.filter(x => x.cam).reduce((a, x) => a + (x.e - x.s), 0) / 1000 / d.total; }

window.RRS = {
  tick(rdt, studying, cam) {
    const now = Date.now();
    if (dayStart(now) !== T0) { T0 = dayStart(now); buildWeeks(); }
    if (studying) {
      if (cur && cur.sub === subject && cur.cam === !!cam && now - cur.e < 3000) cur.e = now;
      else { cur = { s: now - Math.round(rdt * 1000), e: now, sub: subject, cam: !!cam }; segs.push(cur); }
    } else cur = null;
    if (now - lastSave > 5000) { lastSave = now; persist(); }
  },
  get subject() { return subject; },
  dayTotal(k) { return myDay(T0 - (k || 0) * DAY).total; },  // 실제 기록만(예시 제외)
  daySegs(k) { return myDay(T0 - (k || 0) * DAY).list; },
  get subjects() { return settings.subjects.slice(); },
  dayStartOf(k) { return T0 - (k || 0) * DAY; },
};

/* ---------- 가상 이용자 2,400명 ---------- */
const N = 2400, HD = 62;
const ADJ = ['새벽', '조용한', '꾸준한', '느린', '단단한', '반짝', '오늘도', '불꽃', '차분한', '성실한', '집중', '합격', '도전', '푸른', '고요한', '묵묵한', '용감한', '맑은', '따뜻한', '끈기'];
const NOUN = ['거북이', '수험생', '올빼미', '다람쥐', '독서가', '연필', '공부러', '고래', '여우', '참새', '등대', '나무', '곰돌이', '토끼', '별빛', '고양이', '펭귄', '노트', '책벌레', '나침반'];
const pop = [];
{
  const r = rng(20261212), used = new Set(RR.people.map(p => p.name));
  for (let i = 0; i < N; i++) {
    let c = r(), ci = 0; while (ci < 5 && c > CATW[ci]) { c -= CATW[ci]; ci++; }
    const cat = CATS[ci];
    const boost = { 수능: 1.15, 공무원: 1.25, 고시: 1.5, 자격증: .9, 대학생: .7, 어학: .75 }[cat];
    const lvl = clamp(Math.exp(1.0 + .55 * gauss(r)) * boost, .25, 13);
    const pAct = clamp(.42 + .06 * lvl + .12 * gauss(r), .15, .98);
    const m = r(), sh = m < .3 ? 8.2 + gauss(r) * .8 : m < .55 ? 13.5 + gauss(r) : 19.4 + gauss(r);
    const sess = clamp(Math.exp(Math.log(40) + .45 * gauss(r)) * (.8 + .07 * lvl), 8, 300);
    const hist = new Float32Array(HD);
    for (let k = 1; k < HD; k++) hist[k] = r() < pAct ? clamp(lvl * Math.exp(.4 * gauss(r)), .1, 19.5) * 3600 : 0;
    const tgt = r() < pAct ? clamp(lvl * Math.exp(.4 * gauss(r)), .1, 19.5) * 3600 : 0;
    let name; do name = ADJ[Math.floor(r() * ADJ.length)] + NOUN[Math.floor(r() * NOUN.length)] + (r() < .7 ? Math.floor(r() * 999) : ''); while (used.has(name)); used.add(name);
    pop.push({ i, cat, name, lvl, sh, st: clamp(sh + gauss(r) * .7, 5.5, 27), sess, hist, tgt, cam: r() < .72, seed: Math.floor(r() * 1e9), npc: null, wk: 0, mo: 0 });
  }
}
function todayAt(u, t) { const ch = 5 + (t - T0) / 3600e3; const span = u.tgt / 3600 * 1.3; if (!u.tgt) return 0; return u.tgt * clamp((ch - u.st) / span, 0, 1); }
function studyingAt(u, t) { if (!u.tgt) return false; const ch = 5 + (t - T0) / 3600e3, f = (ch - u.st) / (u.tgt / 3600 * 1.3); return f > 0 && f < 1 && hash(u.seed + Math.floor(t / 600e3)) < 82; }
function buildWeeks() { const wi = weekIdx(), mi = monthIdx(); for (const u of pop) { let w = 0, m = 0; for (let k = 1; k <= mi && k < HD; k++) { m += u.hist[k]; if (k <= wi) w += u.hist[k]; } u.wk = w; u.mo = m; } }
buildWeeks();
const goalCat = g => /수능|의대/.test(g) ? '수능' : /공무원|행정/.test(g) ? '공무원' : /변호사|회계사|임용/.test(g) ? '고시' : /토익/.test(g) ? '어학' : /전공|대학원|편입/.test(g) ? '대학생' : '자격증';
RR.people.filter(p => !p.isMe).forEach((p, j) => {
  const u = pop[j]; u.npc = p; u.name = p.name; u.cat = goalCat(p.goal); u.cam = true;
  const t = Math.max(p.streak, todayAt(u, Date.now()));
  p.today = t; p.week = t + u.wk; p.month = t + u.mo;
});
const today = (u, t) => u.npc ? u.npc.today : todayAt(u, t);
const val = (u, per, t) => { const d = today(u, t); return per === 'today' ? d : per === 'week' ? d + u.wk : d + u.mo; };
const live = (u, t) => u.npc ? (u.npc.mode === 'sit' && u.npc.state === 'study') : studyingAt(u, t);
const group = cat => cat === '전체' ? pop : pop.filter(u => u.cat === cat);
const myVal = per => per === 'today' ? RR.me.today : per === 'week' ? RR.me.week : RR.me.month;
function sortedAsc(a) { return Float64Array.from(a).sort(); }
function above(sorted, v) { let lo = 0, hi = sorted.length; while (lo < hi) { const m = (lo + hi) >> 1; if (sorted[m] <= v) lo = m + 1; else hi = m; } return sorted.length - lo; }
// 같은 시간인 사람과는 가장 낮은 순위로 계산 (0분이면 상위 100%)
function atLeast(sorted, v) { let lo = 0, hi = sorted.length; while (lo < hi) { const m = (lo + hi) >> 1; if (sorted[m] < v) lo = m + 1; else hi = m; } return sorted.length - lo; }
const topPct = (sorted, v) => clamp((atLeast(sorted, Math.max(v, 1e-9)) + 1) / (sorted.length + 1) * 100, .1, 100);
const median = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };

/* ---------- 화면 뼈대 ---------- */
const css = document.createElement('style');
css.textContent = `
#sheet{position:fixed;inset:0;z-index:40;background:rgba(14,10,7,.62);display:none}
#sheet.open{display:block}
#sheet .wrap{position:absolute;inset:12px;max-width:820px;margin:0 auto;background:#211a13;border:1px solid var(--line);border-radius:18px;display:flex;flex-direction:column;overflow:hidden}
#sheet .head{display:flex;align-items:center;gap:8px;padding:10px 10px 0 14px;border-bottom:1px solid rgba(201,164,92,.22)}
#sheet .tabs{display:flex;gap:2px;overflow-x:auto;flex:1}
#sheet .tabs button{flex:0 0 auto;min-height:46px;padding:0 14px;background:none;border:0;border-bottom:3px solid transparent;color:var(--mute);font-weight:500;font-size:15px;white-space:nowrap}
#sheet .tabs button.on{color:var(--ink);border-bottom-color:var(--brass);font-weight:700}
#sheet .x{position:static}
#shBody{overflow:auto;padding:16px 16px 40px;flex:1;-webkit-overflow-scrolling:touch}
#shBody h2{font:800 24px/1.2 "Nanum Myeongjo",serif;color:var(--brass);margin:4px 0 4px}
#shBody h3{font-size:17px;margin:0 0 2px;line-height:1.35}
#shBody .sub{color:var(--mute);font-size:13px;margin:0 0 10px}
#shBody .sec{font:800 19px "Nanum Myeongjo",serif;color:var(--brass);margin:26px 0 2px}
.cardx{background:#2a2118;border:1px solid rgba(201,164,92,.18);border-radius:14px;padding:14px;margin:10px 0}
.cardx .t{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap}
.cardx .big{font-size:22px;font-weight:700;color:var(--brass);font-variant-numeric:tabular-nums}
.badge{display:inline-block;font-size:12px;padding:0 7px;border-radius:9px;border:1px solid rgba(201,164,92,.4);color:var(--mute);margin-left:6px;vertical-align:2px}
.nudge{margin-top:10px;padding:10px 12px;border-radius:10px;background:rgba(212,176,106,.1);font-size:14px}
.nudge b{color:var(--brass)}
.chipsx{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 8px}
.chipsx button{min-height:38px;padding:0 13px;border-radius:19px;background:transparent;border:1px solid var(--line);font-size:13px}
.chipsx button.on{background:var(--ink);color:#1d150c;border-color:var(--ink);font-weight:700}
.cardx svg{display:block;width:100%;overflow:visible}
.cardx svg text{fill:var(--mute);font-size:12px;font-family:inherit}
.seg{display:flex;gap:2px;height:30px;border-radius:8px;overflow:hidden;margin-top:6px}
.seg div{display:flex;align-items:center;justify-content:center;font-size:12px;color:#1d150c;font-weight:700;min-width:0;overflow:hidden;white-space:nowrap}
.segl{display:flex;gap:2px;font-size:12px;color:var(--mute);margin-top:4px}
.segl div{text-align:center;min-width:0;overflow:hidden;white-space:nowrap}
.rows{display:grid;gap:8px;margin-top:6px}
.rowx{display:grid;grid-template-columns:7.5em minmax(0,1fr) 5.5em;gap:8px;align-items:center;font-size:14px}
.rowx .bar{height:10px;border-radius:5px;background:rgba(255,255,255,.06);overflow:hidden}
.rowx .bar i{display:block;height:100%;border-radius:5px;background:rgba(212,176,106,.45)}
.rowx.hl .bar i{background:var(--brass)}
.rowx.hl{font-weight:700}
.rowx span:last-child{text-align:right;font-variant-numeric:tabular-nums}
.boxes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:8px}
.boxes div{border:1px solid var(--line);border-radius:12px;padding:10px;text-align:center}
.boxes small{display:block;color:var(--mute);font-size:12px}
.boxes b{font-size:17px;color:var(--brass)}
.cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;margin-top:8px}
.cal div{aspect-ratio:1.15;border-radius:6px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:12px;background:rgba(255,255,255,.04);color:var(--mute);line-height:1.2}
.cal div b{color:var(--ink);font-size:13px}
.cal .hd{background:none;aspect-ratio:auto;padding:2px 0}
.ctable{width:100%;border-collapse:collapse;font-size:14px;margin-top:6px}
.ctable th{color:var(--mute);font-weight:400;font-size:12px;text-align:right;padding:4px}
.ctable td{padding:7px 4px;border-top:1px solid rgba(201,164,92,.12);text-align:right;font-variant-numeric:tabular-nums}
.ctable td:first-child,.ctable th:first-child{text-align:left}
.ctable tr.me td{color:var(--brass);font-weight:700}
.foot{color:var(--mute);font-size:12px;margin-top:22px;line-height:1.6}
.podium{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;align-items:end;margin:12px 0}
.podium>div{text-align:center;padding:10px 4px;border-radius:12px;background:#2a2118;border:1px solid rgba(201,164,92,.18);min-width:0}
.podium .m{width:42px;height:42px;border-radius:50%;margin:0 auto 6px;display:grid;place-items:center;font-weight:800;color:#1d150c;font-size:18px}
.podium .n{font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.podium .v{font-weight:700;color:var(--brass);font-variant-numeric:tabular-nums}
.podium .p1{padding-top:18px}
.rlist{list-style:none;margin:0;padding:0}
.rlist li{display:grid;grid-template-columns:2.6em minmax(0,1fr) auto;gap:10px;align-items:center;padding:9px 6px;border-bottom:1px solid rgba(201,164,92,.12)}
.rlist .rk{font-weight:800;color:var(--brass);text-align:center;font-variant-numeric:tabular-nums}
.rlist .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rlist .nm small{color:var(--mute);font-size:12px;margin-right:6px}
.rlist .bar{height:5px;border-radius:3px;background:rgba(255,255,255,.06);margin-top:5px;overflow:hidden}
.rlist .bar i{display:block;height:100%;background:var(--brass);border-radius:3px}
.rlist .tv{font-weight:700;font-variant-numeric:tabular-nums}
.rlist li.me{background:rgba(212,176,106,.14);border-radius:10px}
.rlist li.pin{position:sticky;bottom:0;background:#3a2d1c}
.dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--green);margin-right:5px;vertical-align:1px}
.sel{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:4px 0}
.sel select,.form input,.form select{min-height:44px;font:inherit;font-size:16px;color:var(--ink);background:#2a2118;border:1px solid var(--line);border-radius:10px;padding:0 10px}
.chk{display:flex;align-items:center;gap:8px;font-size:14px;min-height:44px}
.chk input{width:20px;height:20px;accent-color:#d4b06a}
.summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:10px 0}
.summary div{background:#2a2118;border-radius:12px;padding:10px;border:1px solid rgba(201,164,92,.18)}
.summary small{display:block;color:var(--mute);font-size:12px}
.summary b{font-size:17px;font-variant-numeric:tabular-nums}
.plan{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}
@media(max-width:640px){.plan{grid-template-columns:minmax(0,1fr)}.rowx{grid-template-columns:6em minmax(0,1fr) 5em}#sheet .wrap{inset:0;border-radius:0}}
.grid24{display:grid;grid-template-columns:2.2em repeat(6,minmax(0,1fr));gap:1px;font-size:11px;color:var(--mute)}
.grid24 i{height:20px;background:rgba(255,255,255,.045);display:block}
.grid24 span{text-align:right;padding-right:5px;line-height:20px;font-size:12px}
.todo{list-style:none;padding:0;margin:6px 0}
.todo li{display:flex;align-items:center;gap:8px;min-height:44px;border-bottom:1px solid rgba(201,164,92,.12)}
.todo li.done span{text-decoration:line-through;color:var(--mute)}
.todo button.del{margin-left:auto;background:none;border:0;color:var(--mute);min-width:44px;min-height:44px;font-size:18px}
.form{display:grid;gap:14px;max-width:460px}
.form label{display:grid;gap:6px;font-size:14px;color:var(--mute)}
.subs{display:flex;gap:6px;flex-wrap:wrap}
.subs span{display:inline-flex;align-items:center;gap:6px;padding:0 4px 0 12px;min-height:40px;border-radius:20px;border:1px solid var(--line)}
.subs button{background:none;border:0;color:var(--mute);min-width:36px;min-height:36px;font-size:16px}
.bline{display:flex;gap:8px;flex-wrap:wrap}
.btn2{min-height:44px;padding:0 16px;border-radius:12px;border:1px solid var(--line);background:transparent;font-weight:500}
.btn2.pri{background:var(--brass);color:#1d150c;border:0;font-weight:700}
.btn2.warn{border-color:var(--red);color:var(--red)}
#tip{position:fixed;z-index:60;pointer-events:none;background:#f3e9d4;color:#1d150c;font-size:13px;padding:5px 9px;border-radius:8px;display:none;max-width:240px;box-shadow:0 4px 16px rgba(0,0,0,.35)}
#subRow{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:10px;font-size:13px;color:var(--mute)}
#subRow button{min-height:36px;padding:0 12px;border-radius:18px;background:transparent;border:1px solid var(--line);font-size:13px;display:inline-flex;align-items:center;gap:6px}
#subRow button.on{border-color:var(--ink);background:rgba(243,233,212,.12);color:var(--ink);font-weight:700}
#subRow i{width:9px;height:9px;border-radius:50%;display:inline-block}
#dd{font-size:13px;color:var(--brass);margin-top:4px;font-weight:700}
`;
document.head.append(css);
const sheet = document.createElement('div'); sheet.id = 'sheet';
sheet.innerHTML = `<div class="wrap" role="dialog" aria-label="기록실"><div class="head"><div class="tabs" role="tablist">
<button type="button" data-t="stats">통계 분석</button><button type="button" data-t="rank">랭킹</button><button type="button" data-t="plan">플래너</button><button type="button" data-t="set">설정</button></div>
<button class="x" type="button" id="shX" aria-label="닫기">×</button></div><div id="shBody"></div></div>`;
document.body.append(sheet);
const tip = document.createElement('div'); tip.id = 'tip'; document.body.append(tip);
const body = $('#shBody');
let tab = 'stats';
const ui = { statCat: '전체', distPer: 'today', streakTh: 1, rhythm: 'start', rCat: '전체', rPer: 'today', rCam: false, planK: 0 };
function open(t) { tab = t || tab; sheet.classList.add('open'); render(); }
function close() { sheet.classList.remove('open'); tip.style.display = 'none'; }
$('#shX').onclick = close;
sheet.addEventListener('click', e => { if (e.target === sheet) close(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && sheet.classList.contains('open')) close(); });
sheet.querySelector('.tabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.t; body.scrollTop = 0; render(); };
sheet.addEventListener('pointermove', e => {
  const t = e.target.closest('[data-tip]');
  if (!t) { tip.style.display = 'none'; return; }
  tip.textContent = t.getAttribute('data-tip'); tip.style.display = 'block';
  const x = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8), y = Math.max(8, e.clientY - tip.offsetHeight - 12);
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
});
sheet.addEventListener('pointerleave', () => tip.style.display = 'none');
setInterval(() => { if (sheet.classList.contains('open') && (tab === 'rank' || tab === 'stats') && !document.hidden) render(true); }, 5000);
addEventListener('resize', () => { if (sheet.classList.contains('open')) render(true); });

// 상단 버튼
{
  const tools = $('#tools');
  const b = document.createElement('button'); b.type = 'button'; b.id = 'bStats'; b.textContent = '통계';
  tools.insertBefore(b, $('#bDay'));
  b.onclick = () => open('stats');
  const p = document.createElement('button'); p.type = 'button'; p.textContent = '플래너';
  tools.insertBefore(p, $('#bDay'));
  p.onclick = () => open('plan');
  $('#bRank').onclick = () => open('rank');
  const dd = document.createElement('div'); dd.id = 'dd'; $('#top h1').after(dd);
}
function ddayTxt() {
  if (!settings.ddayDate) return '';
  const d = new Date(settings.ddayDate + 'T00:00:00'); if (isNaN(d)) return '';
  const t = sd(); t.setHours(0, 0, 0, 0);
  const n = Math.round((d - t) / DAY);
  return (n > 0 ? `D-${n}` : n === 0 ? 'D-DAY' : `D+${-n}`) + (settings.ddayName ? ' · ' + settings.ddayName : '');
}
function refreshTop() { $('#dd').textContent = ddayTxt(); $('#dd').style.display = $('#dd').textContent ? '' : 'none'; }
refreshTop();

// 공부 패널: 과목 선택
const subRow = document.createElement('div'); subRow.id = 'subRow';
$('#chips').after(subRow);
function renderSubs() {
  if (!settings.subjects.includes(subject)) subject = settings.subjects[0];
  const tod = myDay(T0);
  const by = {}; for (const x of tod.list) by[x.sub] = (by[x.sub] || 0) + (x.e - x.s) / 1000;
  subRow.innerHTML = '<span>과목</span>' + settings.subjects.map(s => `<button type="button" data-s="${esc(s)}" class="${s === subject ? 'on' : ''}"><i style="background:${subColor(s)}"></i>${esc(s)} <small>${hm(by[s] || 0)}</small></button>`).join('');
}
subRow.onclick = e => { const b = e.target.closest('button'); if (!b) return; subject = b.dataset.s; cur = null; renderSubs(); };
renderSubs();
setInterval(() => { if ($('#study').style.display === 'block' && !document.hidden) renderSubs(); }, 10000);
$('#sit').addEventListener('click', () => setTimeout(renderSubs, 50));

/* ---------- 차트 도구 ---------- */
const BR = '#d4b06a', INK = '#f3e9d4', SURF = '#2a2118';
const cw = () => Math.max(260, Math.min(788, body.clientWidth - 32) - 30);
function lineSVG({ W, H = 170, pts, xMin, xMax, yTicks, xTicks, inv = true, yMin = 1, yMax = 100, mark }) {
  const L = 38, Rr = 14, T = 12, B = 24, iw = W - L - Rr, ih = H - T - B;
  const X = v => L + (v - xMin) / (xMax - xMin || 1) * iw;
  const Y = v => inv ? T + (v - yMin) / (yMax - yMin) * ih : T + (1 - (v - yMin) / (yMax - yMin)) * ih;
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img">`;
  for (const [v, l] of yTicks) s += `<line x1="${L}" x2="${W - Rr}" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(243,233,212,.08)"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${l}</text>`;
  for (const [v, l] of xTicks) s += `<text x="${X(v)}" y="${H - 6}" text-anchor="middle">${l}</text>`;
  const ok = pts.filter(p => p.y != null);
  if (ok.length > 1) s += `<path d="${ok.map((p, i) => (i ? 'L' : 'M') + X(p.x).toFixed(1) + ' ' + Y(p.y).toFixed(1)).join('')}" fill="none" stroke="${BR}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
  for (const p of ok) { if (p.label) s += `<text x="${X(p.x)}" y="${Y(p.y) - 9}" text-anchor="middle" style="fill:${INK}">${p.label}</text>`; }
  const last = mark != null ? ok.find(p => p.x === mark) : ok[ok.length - 1];
  if (last) s += `<circle cx="${X(last.x)}" cy="${Y(last.y)}" r="5" fill="${BR}" stroke="${SURF}" stroke-width="2"/>`;
  for (const p of ok) s += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="11" fill="transparent" data-tip="${esc(p.tip || '')}"/>`;
  return s + '</svg>';
}
function densitySVG({ W, H = 170, vals, x0, x1, me, med, xTicks, tipFmt, meLabel }) {
  const L = 8, Rr = 8, T = 22, B = 24, iw = W - L - Rr, ih = H - T - B, nb = 48;
  const bins = new Array(nb).fill(0);
  for (const v of vals) { const b = Math.floor((v - x0) / (x1 - x0) * nb); if (b >= 0 && b < nb) bins[b]++; else if (b >= nb) bins[nb - 1]++; }
  const sm = bins.map((_, i) => (bins[i - 2] || 0) * .1 + (bins[i - 1] || 0) * .2 + bins[i] * .4 + (bins[i + 1] || 0) * .2 + (bins[i + 2] || 0) * .1);
  const mx = Math.max(...sm, 1);
  const X = v => L + (v - x0) / (x1 - x0) * iw, bx = i => L + (i + .5) / nb * iw, by = c => T + ih - c / mx * ih;
  const d = `M${L} ${T + ih}` + sm.map((c, i) => `L${bx(i).toFixed(1)} ${by(c).toFixed(1)}`).join('') + `L${L + iw} ${T + ih}Z`;
  const mxp = clamp(X(me), L, L + iw), id = 'c' + Math.random().toString(36).slice(2, 7);
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img"><defs><clipPath id="${id}a"><rect x="0" y="0" width="${mxp}" height="${H}"/></clipPath><clipPath id="${id}b"><rect x="${mxp}" y="0" width="${W}" height="${H}"/></clipPath></defs>`;
  s += `<path d="${d}" fill="rgba(212,176,106,.5)" clip-path="url(#${id}a)"/><path d="${d}" fill="rgba(212,176,106,.16)" clip-path="url(#${id}b)"/>`;
  s += `<line x1="${L}" x2="${L + iw}" y1="${T + ih}" y2="${T + ih}" stroke="rgba(243,233,212,.2)"/>`;
  if (med != null) { const x = X(med); s += `<line x1="${x}" x2="${x}" y1="${T}" y2="${T + ih}" stroke="rgba(243,233,212,.5)" stroke-dasharray="4 4"/><text x="${x}" y="${T - 8}" text-anchor="middle">중간</text>`; }
  s += `<line x1="${mxp}" x2="${mxp}" y1="${T - 4}" y2="${T + ih}" stroke="${INK}" stroke-width="2"/><text x="${clamp(mxp, 40, W - 40)}" y="${T - 8}" text-anchor="middle" style="fill:${INK};font-weight:700">${esc(meLabel)}</text>`;
  for (const [v, l] of xTicks) s += `<text x="${clamp(X(v), 12, W - 12)}" y="${H - 6}" text-anchor="middle">${l}</text>`;
  bins.forEach((c, i) => { const a = x0 + (x1 - x0) * i / nb, b = x0 + (x1 - x0) * (i + 1) / nb; s += `<rect x="${L + i / nb * iw}" y="${T}" width="${iw / nb}" height="${ih}" fill="transparent" data-tip="${esc(tipFmt(a, b) + ' · ' + fmtN(c) + '명')}"/>`; });
  return s + '</svg>';
}
function histSVG({ W, H = 150, bins, xTicks }) {
  const L = 4, Rr = 4, T = 8, B = 24, iw = W - L - Rr, ih = H - T - B, n = bins.length, bw = iw / n;
  const mx = Math.max(...bins.map(b => b.v), 1);
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img">`;
  bins.forEach((b, i) => {
    const h = b.v / mx * ih, x = L + i * bw + 1, w = Math.max(1, bw - 2), y = T + ih - h;
    const r = Math.min(3, w / 2, h);
    if (h > .5) s += `<path d="M${x} ${T + ih}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${T + ih}Z" fill="${b.hl ? INK : 'rgba(212,176,106,.5)'}"/>`;
    s += `<rect x="${L + i * bw}" y="${T}" width="${bw}" height="${ih}" fill="transparent" data-tip="${esc(b.tip)}"/>`;
  });
  s += `<line x1="${L}" x2="${L + iw}" y1="${T + ih}" y2="${T + ih}" stroke="rgba(243,233,212,.2)"/>`;
  for (const [i, l] of xTicks) s += `<text x="${clamp(L + i * bw, 14, W - 14)}" y="${H - 6}" text-anchor="middle">${l}</text>`;
  return s + '</svg>';
}
const card = (title, right, inner, badge) => `<div class="cardx"><div class="t"><h3>${title}${badge ? `<span class="badge">${badge}</span>` : ''}</h3>${right ? `<span class="big">${right}</span>` : ''}</div>${inner}</div>`;
const chips = (key, opts, curv) => `<div class="chipsx" data-k="${key}">${opts.map(([v, l]) => `<button type="button" data-v="${esc(v)}" class="${String(v) === String(curv) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
body.addEventListener('click', e => {
  const b = e.target.closest('.chipsx button'); if (!b) return;
  const k = b.parentElement.dataset.k; let v = b.dataset.v;
  if (typeof ui[k] === 'number') v = Number(v);
  ui[k] = v; render(true);
});
const yPct = [[1, '1%'], [50, '50%'], [100, '100%']];

/* ---------- 통계 분석 ---------- */
function statsHTML() {
  const now = Date.now(), W = cw();
  const cat = ui.statCat, G = group(cat), gName = cat === '전체' ? '전체' : cat;
  const myT = RR.me.today;
  const todayVals = G.map(u => today(u, now)), sT = sortedAsc(todayVals);
  const pNow = topPct(sT, myT);
  const usingSample = settings.sample && [1, 2, 3, 4, 5].some(k => myDay(T0 - k * DAY).total === 0);
  const ex = usingSample ? '예시' : '';
  let h = `<h2>공부 분석 리포트</h2><p class="sub">${fmtN(G.length)}명의 ${gName} 기록과 비교해요 · 하루는 새벽 5시에 바뀌어요</p>`;
  h += chips('statCat', [['전체', '전체'], ...(settings.cat ? [[settings.cat, settings.cat]] : [])], cat);

  // 1. 오늘 · 실시간 내 위치
  const zero = todayVals.filter(v => v < 60).length / G.length;
  const pts = [];
  const tday = myDay(T0);
  for (let t = T0 + 15 * 60e3; t <= now; t += 15 * 60e3) {
    let m = 0; for (const x of tday.list) if (x.s < t) m += (Math.min(x.e, t) - x.s) / 1000;
    if (t + 15 * 60e3 > now) m = Math.max(m, myT);
    const arr = sortedAsc(G.map(u => todayAt(u, t)));
    const p = topPct(arr, m);
    pts.push({ x: 5 + (t - T0) / 3600e3, y: p, tip: `${clock(5 + (t - T0) / 3600e3)} · ${hm(m)} · 상위 ${pctTxt(p)}%` });
  }
  if (pts.length > 96) { const k = Math.ceil(pts.length / 96); for (let i = pts.length - 2; i > 0; i--) if (i % k) pts.splice(i, 1); }
  if (pts.length) pts[pts.length - 1].label = '나';
  const b1 = todayVals.filter(v => v >= 60 && v < 3600).length / G.length, b2 = todayVals.filter(v => v >= 3600 && v < 3 * 3600).length / G.length, b3 = 1 - zero - b1 - b2;
  const myB = myT < 60 ? 0 : myT < 3600 ? 1 : myT < 10800 ? 2 : 3;
  const parts = [[zero, '0분'], [b1, '1시간 미만'], [b2, '1~3시간'], [b3, '3시간+']];
  const seg = `<div class="seg">${parts.map(([v], i) => `<div style="flex:${Math.max(v, .04)};background:${i === myB ? INK : `rgba(212,176,106,${.25 + i * .18})`}" data-tip="${parts[i][1]} · ${Math.round(v * 100)}%">${i === myB ? '나 ' : ''}${Math.round(v * 100)}%</div>`).join('')}</div><div class="segl">${parts.map(([v, l]) => `<div style="flex:${Math.max(v, .04)}">${l}</div>`).join('')}</div>`;
  const p1 = topPct(sT, myT + 3600);
  h += `<div class="sec">오늘</div><p class="sub">${gName} ${fmtN(G.length)}명 중 ${Math.round(zero * 100)}%는 아직 0분이에요</p>`;
  h += card('실시간 내 위치', `상위 ${pctTxt(pNow)}%`,
    (pts.length > 1 ? lineSVG({ W, pts, xMin: 5, xMax: 29, yTicks: yPct, xTicks: [[5, '5시'], [9, '9시'], [13, '13시'], [17, '17시'], [21, '21시'], [25, '1시'], [29, '5시']] }) : '<p class="sub">아직 오늘 기록이 짧아요. 15분마다 점이 찍혀요.</p>')
    + seg + `<div class="nudge">지금 1시간 더 하면 <b>상위 ${pctTxt(pNow)}% → ${pctTxt(p1)}%</b></div>`, '지금');

  // 2. 공부 시간 분포
  const per = ui.distPer, pv = G.map(u => val(u, per, now)).filter(v => v >= 60), sP = sortedAsc(pv), mv = myVal(per);
  const x1 = Math.max(sP[Math.floor(sP.length * .985)] || 3600, mv * 1.1, 3600);
  const step = per === 'today' ? 2 : per === 'week' ? 10 : 40;
  const ticks = []; for (let v = 0; v <= x1 / 3600; v += step) ticks.push([v * 3600, v + '시간']);
  const pp = topPct(sP, mv), addH = per === 'today' ? 1 : per === 'week' ? 5 : 15;
  h += card('공부 시간 분포', `상위 ${pctTxt(pp)}%`, chips('distPer', [['today', '오늘'], ['week', '이번 주'], ['month', '이번 달']], per)
    + densitySVG({ W, vals: pv, x0: 0, x1, me: mv, med: median(pv), xTicks: ticks, meLabel: '나 ' + hm(mv), tipFmt: (a, b) => `${hm(a)}~${hm(b)}` })
    + `<p class="sub">공부를 시작한 ${fmtN(pv.length)}명 기준 · 지금 기준이라 들어올 때마다 바뀌어요</p><div class="nudge">${addH}시간 더 하면 <b>상위 ${pctTxt(pp)}% → ${pctTxt(topPct(sP, mv + addH * 3600))}%</b></div>`);

  // 3. 지금 1분의 가치
  const up = [...sT].filter(v => v > myT);
  const inMin = up.filter(v => v <= myT + 60).length;
  const need = k => up.length >= k ? Math.max(1, Math.ceil((up[k - 1] - myT) / 60)) : null;
  h += card('지금 1분의 가치', `${fmtN(inMin)}명`, `<p class="sub">지금 1분 더 할 때마다 앞지르는 사람 수예요</p><div class="boxes">${[100, 300, 1000].map(k => { const n = need(k); return `<div><small>${n ? '+' + hm(n * 60) : '—'}</small><b>${fmtN(k)}명</b><small>추월</small></div>`; }).join('')}</div>`
    + (need(100) ? `<div class="nudge">${hm(need(100) * 60)}만 더 하면 <b>100명</b>을 앞질러요</div>` : ''));

  // 4. 꾸준함
  const th = ui.streakTh * 3600;
  const streakOf = arr => { let s = 0; for (let k = 0; k < arr.length; k++) { if (arr[k] >= th) s++; else if (k === 0) continue; else break; } return s; };
  const popSt = G.map(u => { const a = [today(u, now)]; for (let k = 1; k < HD; k++) a.push(u.hist[k]); return streakOf(a); });
  const myArr = []; for (let k = 0; k < 60; k++) myArr.push(myHist(k).total);
  const mySt = streakOf(myArr), sSt = sortedAsc(popSt), pSt = topPct(sSt, mySt - .5);
  const seven = popSt.filter(s => s >= 7).length;
  const spts = []; for (let d = 1; d <= 30; d++) { const c = popSt.filter(s => s >= d).length; spts.push({ x: d, y: c, tip: `${d}일 이상 연속 · ${fmtN(c)}명` }); }
  const ymax = Math.max(spts[0].y, 1);
  const curve = lineSVG({ W, H: 150, pts: spts.map(p => ({ ...p, label: p.x === Math.min(30, Math.max(1, mySt)) ? '나' : '' })), xMin: 1, xMax: 30, inv: false, yMin: 0, yMax: ymax, mark: Math.min(30, Math.max(1, mySt)), yTicks: [[0, '0'], [Math.round(ymax / 2), fmtN(Math.round(ymax / 2))], [ymax, fmtN(ymax)]], xTicks: [[1, '1일'], [7, '7일'], [14, '14일'], [21, '21일'], [30, '30일']] });
  const todayShort = th - myT;
  h += `<div class="sec">꾸준함</div><p class="sub">7일 연속 하루 ${ui.streakTh}시간 이상 공부한 사람은 ${fmtN(seven)}명이에요</p>`;
  h += card(`${mySt}일 연속`, `상위 ${pctTxt(pSt)}%`, chips('streakTh', [[1, '1시간'], [2, '2시간'], [3, '3시간'], [4, '4시간']], ui.streakTh) + curve
    + (todayShort > 0 ? `<div class="nudge">오늘 ${hm(todayShort)}만 더 하면 <b>${mySt + (myArr[0] >= th ? 0 : 1)}일 연속</b>이 돼요</div>` : `<div class="nudge">오늘 ${ui.streakTh}시간을 채웠어요. <b>${mySt}일째</b> 이어지는 중</div>`), ex);

  // 5. 하루 리듬
  const act = G.filter(u => u.lvl > 0);
  const rv = ui.rhythm === 'start' ? act.map(u => u.st) : act.map(u => u.st + u.lvl * 1.3);
  const myDays = []; for (let k = 0; k < 30; k++) { const d = myHist(k); if (d.total > 0 && d.first) myDays.push(d); }
  const myR = myDays.length ? median(myDays.map(d => 5 + ((ui.rhythm === 'start' ? d.first : d.last) - dayStart(d.first)) / 3600e3)) : null;
  const top10 = [...act].sort((a, b) => b.lvl - a.lvl).slice(0, Math.ceil(act.length * .1));
  const t10 = median(top10.map(u => u.st));
  const early = act.filter(u => u.st < 9).length / act.length;
  h += `<div class="sec">하루와 습관</div><p class="sub">공부 많이 한 상위 10%는 보통 ${clock(t10)}에 시작해요</p>`;
  h += card('하루 리듬', myR != null ? clock(myR) : '', chips('rhythm', [['start', '시작'], ['end', '마침']], ui.rhythm)
    + densitySVG({ W, vals: rv, x0: 5, x1: 29, me: myR != null ? myR : 5, med: median(rv), xTicks: [[5, '5시'], [9, '9시'], [13, '13시'], [17, '17시'], [21, '21시'], [25, '1시'], [29, '5시']], meLabel: myR != null ? '나' : '기록 없음', tipFmt: (a, b) => `${clock(a)}~${clock(b)}` })
    + `<p class="sub">최근 30일 동안 공부한 날의 ${ui.rhythm === 'start' ? '시작' : '마침'} 시각 (사람마다 평균)</p><div class="nudge">아침 9시 전에 시작하는 사람은 <b>${Math.round(early * 100)}%</b>예요</div>`, ex);

  // 6. 한 번에 앉은 시간
  const sessAll = []; for (const u of act) { const r = rng(u.seed); for (let j = 0; j < 3; j++) sessAll.push(clamp(u.sess * Math.exp(.5 * gauss(r)), 5, 359)); }
  const mySess = myDays.flatMap(d => d.sessions.map(s => s.t / 60)).filter(v => v >= 3);
  const myAvg = mySess.length ? mySess.reduce((a, b) => a + b, 0) / mySess.length : null;
  const hb = new Array(36).fill(0); for (const v of sessAll) hb[Math.min(35, Math.floor(v / 10))]++;
  const myBin = myAvg != null ? Math.min(35, Math.floor(myAvg / 10)) : -1;
  const over60 = act.filter(u => u.sess > 60).length / act.length;
  const byLvl = [...act].sort((a, b) => b.lvl - a.lvl);
  const avgS = list => list.reduce((a, u) => a + u.sess, 0) / Math.max(1, list.length);
  const s1 = avgS(byLvl.slice(0, Math.ceil(act.length * .01))), s10 = avgS(byLvl.slice(0, Math.ceil(act.length * .1))), sMid = avgS(byLvl.slice(Math.floor(act.length * .45), Math.ceil(act.length * .55)));
  const cmp = [['나', myAvg || 0, true], ['상위 1%', s1], ['상위 10%', s10], ['중간', sMid]];
  const cm = Math.max(...cmp.map(c => c[1]), 1);
  h += card('한 번에 앉은 시간', myAvg != null ? `평균 ${hm(myAvg * 60)}` : '', histSVG({ W, bins: hb.map((v, i) => ({ v, hl: i === myBin, tip: `${i * 10}~${i * 10 + 10}분 · ${fmtN(v)}회${i === myBin ? ' · 나의 평균' : ''}` })), xTicks: [[0, '0'], [6, '1시간'], [12, '2시간'], [18, '3시간'], [24, '4시간'], [30, '5시간'], [36, '6시간']] })
    + `<p class="sub">밝은 막대가 나의 평균이에요. 2분 넘게 쉬면 새로 앉은 것으로 봐요</p>`
    + `<div class="rows">${cmp.map(([l, v, me]) => `<div class="rowx${me ? ' hl' : ''}"><span>${l}</span><div class="bar"><i style="width:${(v / cm * 100).toFixed(1)}%"></i></div><span>${v ? hm(v * 60) : '—'}</span></div>`).join('')}</div>`
    + `<div class="nudge">한 번에 1시간을 넘기는 사람은 <b>상위 ${Math.round(over60 * 100)}%</b>예요${myAvg != null && myAvg < s10 ? ` · ${hm((s10 - myAvg) * 60)}만 더 앉으면 상위 10% 평균만큼` : ''}</div>`, ex);

  // 7. 4시간 넘긴 날의 공통점
  const days4 = []; for (let k = 0; k < 60; k++) { const d = myHist(k); if (d.total >= 4 * 3600) days4.push({ d, k }); }
  if (days4.length >= 3) {
    const f = fn => days4.filter(fn).length / days4.length;
    const facts = [
      ['오전 10시 전에 시작', f(x => 5 + (x.d.first - dayStart(x.d.first)) / 3600e3 < 10)],
      ['한 번에 1시간 넘게 공부', f(x => x.d.sessions.some(s => s.t >= 3600))],
      ['쉬는 비율 20% 아래', f(x => { const span = (x.d.last - x.d.first) / 1000; return span > 0 && (span - x.d.total) / span < .2; })],
      ['평일', f(x => { const dd = new Date(T0 - x.k * DAY - SHIFT + 6 * 3600e3).getDay(); return dd > 0 && dd < 6; })],
    ].sort((a, b) => b[1] - a[1]);
    h += card('내가 4시간 넘긴 날의 공통점', `${days4.length}일`, `<div class="rows">${facts.map(([l, v], i) => `<div class="rowx${i === 0 ? ' hl' : ''}"><span>${l}</span><div class="bar"><i style="width:${(v * 100).toFixed(0)}%"></i></div><span>${Math.round(v * 100)}%</span></div>`).join('')}</div><div class="nudge">4시간 넘긴 날은 <b>"${facts[0][0]}"</b>인 날이 가장 많았어요</div>`, ex);
  }

  // 8. 기간: 요일별, 최근 30일, 달력
  const wi = weekIdx(), WD = ['월', '화', '수', '목', '금', '토', '일'];
  const dayPct = k => { const my = myHist(k).total; const arr = sortedAsc(G.map(u => k === 0 ? today(u, now) : u.hist[k])); return { p: topPct(arr, my), my }; };
  const wpts = []; for (let i = 0; i <= wi; i++) { const k = wi - i, r = dayPct(k); wpts.push({ x: i, y: r.p, label: pctTxt(r.p) + '%', tip: `${WD[i]} · ${hm(r.my)} · 상위 ${pctTxt(r.p)}%` }); }
  h += `<div class="sec">기간</div><p class="sub">그날 하루 공부 시간만으로 매긴 순위예요</p>`;
  h += card('이번 주 요일별', `상위 ${pctTxt(wpts[wpts.length - 1].y)}%`, lineSVG({ W, H: 160, pts: wpts, xMin: 0, xMax: 6, yTicks: yPct, xTicks: WD.map((d, i) => [i, d]) }), ex);
  // 최근 30일 누적 순위
  const rpts = [];
  const myRoll = j => { let s = 0; for (let k = j; k < j + 30; k++) s += myHist(k).total; return s; };
  for (let j = 29; j >= 0; j -= 1) {
    const arr = sortedAsc(G.map(u => { let s = j === 0 ? today(u, now) : 0; for (let k = Math.max(1, j); k < j + 30 && k < HD; k++) s += u.hist[k]; return s; }));
    const m = myRoll(j), p = topPct(arr, m);
    rpts.push({ x: -j, y: p, tip: `${j ? j + '일 전' : '오늘'}까지 30일 · ${hm(m)} · 상위 ${pctTxt(p)}%` });
  }
  rpts[rpts.length - 1].label = '나';
  h += card('최근 30일 누적', `상위 ${pctTxt(rpts[rpts.length - 1].y)}%`, lineSVG({ W, H: 160, pts: rpts, xMin: -29, xMax: 0, yTicks: yPct, xTicks: [[-29, '30일 전'], [-19, '20일 전'], [-9, '10일 전'], [0, '오늘']] }) + `<p class="sub">점 하나는 그날까지 30일 동안 쌓은 시간의 순위예요</p>`, ex);
  // 달력
  const md = sd(), y0 = md.getFullYear(), m0 = md.getMonth(), mi = monthIdx();
  const firstWd = (new Date(y0, m0, 1).getDay() + 6) % 7, nd = new Date(y0, m0 + 1, 0).getDate();
  let cal = WD.map(d => `<div class="hd">${d}</div>`).join('') + '<div style="background:none"></div>'.repeat(firstWd);
  for (let dn = 1; dn <= nd; dn++) {
    const k = mi - (dn - 1);
    if (k < 0) { cal += `<div>${dn}</div>`; continue; }
    const r = dayPct(k), a = r.my < 60 ? .05 : r.p <= 5 ? .95 : r.p <= 20 ? .7 : r.p <= 50 ? .45 : .25;
    cal += `<div style="background:rgba(212,176,106,${a})${a > .6 ? ';color:#1d150c' : ''}" data-tip="${m0 + 1}월 ${dn}일 · ${hm(r.my)} · 상위 ${pctTxt(r.p)}%"><b style="${a > .6 ? 'color:#1d150c' : ''}">${dn}</b>${r.my >= 60 ? pctTxt(r.p) + '%' : ''}</div>`;
  }
  h += card(`${m0 + 1}월 달력`, '', `<div class="cal">${cal}</div><p class="sub" style="margin-top:8px">칸이 진할수록 그날 순위가 높아요 · 상위 5% / 20% / 50% / 그 아래</p><div class="nudge">오늘 1시간 더 하면 <b>오늘 칸이 상위 ${pctTxt(pNow)}% → ${pctTxt(p1)}%</b></div>`, ex);

  // 9. 다른 길을 가는 사람들
  let my30 = 0, myAct = 0; for (let k = 1; k <= 30; k++) { const t = myHist(k).total; my30 += t; if (t > 0) myAct++; }
  const myAvgDay = my30 / 30;
  const rowsC = CATS.map(c => { const g = group(c); const avgs = g.map(u => { let s = 0; for (let k = 1; k <= 30; k++) s += u.hist[k]; return s / 30; }); return { c, avg: avgs.reduce((a, b) => a + b, 0) / avgs.length, p: topPct(sortedAsc(avgs), myAvgDay) }; });
  h += card('다른 길을 가는 사람들', '', `<table class="ctable"><thead><tr><th>카테고리</th><th>하루 평균</th><th>내가 여기면</th></tr></thead><tbody>${rowsC.map(r => `<tr class="${r.c === settings.cat ? 'me' : ''}"><td>${r.c}${r.c === settings.cat ? ' (나)' : ''}</td><td>${hm(r.avg)}</td><td>상위 ${pctTxt(r.p)}%</td></tr>`).join('')}</tbody></table><p class="sub" style="margin-top:8px">최근 30일 하루 평균 기준 · 나의 하루 평균 ${hm(myAvgDay)}</p>`, ex);

  h += `<p class="foot">다른 이용자 기록은 서버가 없는 데모라서 시연용 가상 인물 ${fmtN(N)}명으로 만들었어요. ${usingSample ? '내 지난 기록 중 비어 있는 날은 예시 기록으로 채웠어요(설정에서 끌 수 있어요). ' : ''}오늘 기록은 실제로 이 브라우저에서 공부한 시간이에요.</p>`;
  return h;
}

/* ---------- 랭킹 ---------- */
function rankHTML() {
  const now = Date.now(), { rCat, rPer, rCam } = ui;
  let arr = group(rCat).filter(u => !rCam || u.cam).map(u => ({ name: u.name, cat: u.cat, v: Math.min(val(u, rPer, now), rPer === 'today' ? 20 * 3600 : 1e9), live: live(u, now), npc: !!u.npc })).filter(x => x.v >= 60);
  const ex = excludedToday();
  const meOk = (rCat === '전체' || rCat === settings.cat) && (!rCam || camShareToday() >= .5) && !ex && myVal(rPer) >= 60;
  if (meOk) arr.push({ me: true, name: myName(), cat: settings.cat, v: myVal(rPer), live: RR.me.mode === 'sit' && RR.me.studyState === 'study' });
  arr.sort((a, b) => b.v - a.v);
  const studying = arr.filter(x => x.live).length;
  const mi = arr.findIndex(x => x.me);
  const perName = { today: '오늘', week: '이번 주', month: '이번 달' }[rPer];
  let h = `<h2>${rCat === '전체' ? '전체' : rCat} 랭킹</h2>`;
  h += `<div class="sel"><select id="rCat" aria-label="카테고리">${['전체', ...CATS].map(c => `<option${c === rCat ? ' selected' : ''}>${c}</option>`).join('')}</select><label class="chk"><input type="checkbox" id="rCam"${rCam ? ' checked' : ''}> 카메라 인증 기록만</label></div>`;
  h += chips('rPer', [['today', '일간'], ['week', '주간'], ['month', '월간']], rPer);
  h += `<div class="summary"><div><small>지금 공부 중</small><b>${fmtN(studying)}명</b></div><div><small>${perName} 공부한 사람</small><b>${fmtN(arr.length)}명</b></div><div><small>내 순위</small><b>${mi >= 0 ? `${fmtN(mi + 1)}위 · 상위 ${pctTxt((mi + 1) / arr.length * 100)}%` : '—'}</b></div></div>`;
  if (!meOk) h += `<p class="sub">${ex ? '오늘 기록이 이상치 기준에 걸려 랭킹에서 빠졌어요.' : rCam && camShareToday() < .5 ? '오늘 기록의 절반 이상이 카메라 인증이어야 이 랭킹에 올라가요.' : myVal(rPer) < 60 ? '1분 이상 공부하면 랭킹에 올라가요.' : `내 카테고리(${esc(settings.cat)})가 아니라서 이 랭킹에는 내가 없어요.`}</p>`;
  const top = arr.slice(0, 3), MED = ['#e8c15a', '#c9c9c9', '#c98b52'];
  if (top.length === 3) h += `<div class="podium">${[1, 0, 2].map(i => `<div class="${i === 0 ? 'p1' : ''}"><div class="m" style="background:${MED[i]}">${i + 1}</div><div class="n">${esc(top[i].name)}</div><div class="v">${rPer === 'today' ? hms(top[i].v) : hm(top[i].v)}</div></div>`).join('')}</div>`;
  const mx = arr.length ? arr[0].v : 1;
  const row = (x, i, pin) => `<li class="${x.me ? 'me' : ''}${pin ? ' pin' : ''}"><span class="rk">${i + 1}</span><div style="min-width:0"><div class="nm"><small>${esc(x.cat)}</small>${x.live ? '<span class="dot" title="공부 중"></span>' : ''}${esc(x.name)}${x.npc ? ' <small>· 이 열람실</small>' : ''}</div><div class="bar"><i style="width:${(x.v / mx * 100).toFixed(1)}%"></i></div></div><span class="tv">${rPer === 'today' ? hms(x.v) : hm(x.v)}</span></li>`;
  h += `<ol class="rlist">${arr.slice(0, 50).map((x, i) => row(x, i)).join('')}${mi >= 50 ? row(arr[mi], mi, true) : ''}</ol>`;
  h += `<p class="foot">초록 점은 지금 공부 중인 사람이에요. 하루 20시간 넘게 기록되거나 한 번에 9시간 넘게 앉은 날은 랭킹에서 빠져요. 다른 이용자는 시연용 가상 인물이에요.</p>`;
  return h;
}
body.addEventListener('change', e => {
  if (e.target.id === 'rCat') { ui.rCat = e.target.value; render(true); }
  if (e.target.id === 'rCam') { ui.rCam = e.target.checked; render(true); }
});

/* ---------- 플래너 ---------- */
let todos = LS.get('rr-todo-v1', {});
function planHTML() {
  const k = ui.planK, d = myHist(k), ds = T0 - k * DAY, date = new Date(ds - SHIFT + 6 * 3600e3);
  const key = date.getFullYear() + '-' + (date.getMonth() + 1) + '-' + date.getDate();
  const WD = ['일', '월', '화', '수', '목', '금', '토'];
  const by = {}; for (const x of d.list) by[x.sub] = (by[x.sub] || 0) + (x.e - x.s) / 1000;
  const subs = Object.keys(by).sort((a, b) => by[b] - by[a]);
  const total = k === 0 ? Math.max(d.total, RR.me.today) : d.total;
  const mx = Math.max(1, ...Object.values(by));
  let h = `<div class="sel" style="justify-content:space-between"><button class="btn2" type="button" data-pk="1" aria-label="이전 날">‹</button><h2 style="margin:0">${date.getMonth() + 1}월 ${date.getDate()}일 (${WD[date.getDay()]})</h2><button class="btn2" type="button" data-pk="-1" aria-label="다음 날"${k === 0 ? ' disabled' : ''}>›</button></div>`;
  h += `<p class="sub">${ddayTxt() ? esc(ddayTxt()) + ' · ' : ''}${d.sample ? '예시 기록이에요' : '이날 공부한 기록'}</p>`;
  h += `<div class="plan"><div>`;
  h += card('공부 시간', hm(total), `<div class="rows">${subs.length ? subs.map(s => `<div class="rowx"><span><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${subColor(s)};margin-right:6px"></i>${esc(s)}</span><div class="bar"><i style="width:${(by[s] / mx * 100).toFixed(0)}%;background:${subColor(s)}"></i></div><span>${hm(by[s])}</span></div>`).join('') : '<p class="sub">기록이 없어요</p>'}</div>`);
  const list = todos[key] || [];
  h += card('할 일', `${list.filter(t => t.d).length}/${list.length}`, `<ul class="todo">${list.map((t, i) => `<li class="${t.d ? 'done' : ''}"><input type="checkbox" data-ti="${i}"${t.d ? ' checked' : ''} aria-label="완료"><span>${esc(t.t)}</span><button class="del" type="button" data-td="${i}" aria-label="삭제">×</button></li>`).join('')}</ul><form id="tf" class="sel"><input id="ti" placeholder="할 일 추가" maxlength="60" style="flex:1;min-height:44px;font-size:16px;color:var(--ink);background:#2a2118;border:1px solid var(--line);border-radius:10px;padding:0 10px"><button class="btn2 pri" type="submit">추가</button></form>`);
  h += `</div><div>`;
  let g = '';
  for (let r = 0; r < 24; r++) {
    const hr = (r + 5) % 24; g += `<span>${hr}</span>`;
    for (let c = 0; c < 6; c++) {
      const a = ds + (r * 6 + c) * 600e3, b = a + 600e3; const m = {};
      for (const x of d.list) { const o = Math.min(b, x.e) - Math.max(a, x.s); if (o > 0) m[x.sub] = (m[x.sub] || 0) + o; }
      const top = Object.keys(m).sort((p, q) => m[q] - m[p])[0], mins = top ? Object.values(m).reduce((p, q) => p + q, 0) / 60e3 : 0;
      g += top ? `<i style="background:${subColor(top)};opacity:${mins >= 5 ? 1 : .45}" data-tip="${hr}시 ${c * 10}분 · ${esc(top)} ${Math.round(mins)}분"></i>` : '<i></i>';
    }
  }
  h += card('타임테이블', '', `<div class="grid24">${g}</div><p class="sub" style="margin-top:8px">한 칸은 10분이에요. 새벽 5시부터 다음 날 새벽 5시까지</p>`);
  h += `</div></div>`;
  return h;
}
body.addEventListener('click', e => {
  const pk = e.target.closest('[data-pk]'); if (pk) { ui.planK = clamp(ui.planK + Number(pk.dataset.pk), 0, 59); render(); return; }
  const td = e.target.closest('[data-td]'); if (td) { const key = planKey(); (todos[key] || []).splice(Number(td.dataset.td), 1); LS.set('rr-todo-v1', todos); render(); }
});
body.addEventListener('change', e => { if (e.target.dataset.ti != null) { const t = (todos[planKey()] || [])[Number(e.target.dataset.ti)]; if (t) { t.d = e.target.checked; LS.set('rr-todo-v1', todos); render(); } } });
body.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'tf') { const v = $('#ti').value.trim(); if (!v) return; const key = planKey(); (todos[key] = todos[key] || []).push({ t: v, d: false }); LS.set('rr-todo-v1', todos); render(); setTimeout(() => { const i = $('#ti'); i && i.focus(); }, 0); }
  if (e.target.id === 'sf') saveForm();
});
function planKey() { const date = new Date(T0 - ui.planK * DAY - SHIFT + 6 * 3600e3); return date.getFullYear() + '-' + (date.getMonth() + 1) + '-' + date.getDate(); }

/* ---------- 설정 ---------- */
let resetArm = false;
function setHTML() {
  return `<h2>설정</h2><p class="sub">이 브라우저에만 저장돼요</p><form id="sf" class="form">
<label>닉네임 (랭킹에 표시)<input id="sNick" maxlength="14" value="${esc(settings.nick)}" placeholder="나"></label>
<label>카테고리<select id="sCat">${CATS.map(c => `<option${c === settings.cat ? ' selected' : ''}>${c}</option>`).join('')}</select></label>
<label>D-day 이름<input id="sDn" maxlength="16" value="${esc(settings.ddayName)}" placeholder="예: 수능"></label>
<label>D-day 날짜<input id="sDd" type="date" value="${esc(settings.ddayDate)}"></label>
<div><div style="font-size:14px;color:var(--mute);margin-bottom:6px">과목 (최대 6개)</div><div class="subs">${settings.subjects.map((s, i) => `<span><i style="width:9px;height:9px;border-radius:50%;background:${subColor(s)}"></i>${esc(s)}<button type="button" data-rs="${i}" aria-label="${esc(s)} 삭제"${settings.subjects.length < 2 ? ' disabled' : ''}>×</button></span>`).join('')}</div>
${settings.subjects.length < 6 ? `<div class="sel" style="margin-top:8px"><input id="sNew" maxlength="10" placeholder="새 과목" style="flex:1;min-height:44px;font-size:16px;color:var(--ink);background:#2a2118;border:1px solid var(--line);border-radius:10px;padding:0 10px"><button class="btn2" type="button" id="sAdd">과목 추가</button></div>` : ''}</div>
<label class="chk" style="color:var(--ink)"><input type="checkbox" id="sSample"${settings.sample ? ' checked' : ''}> 지난 기록이 비어 있는 날은 예시 기록으로 통계 보기</label>
<div class="bline"><button class="btn2 pri" type="submit">저장</button><button class="btn2 warn" type="button" id="sReset">${resetArm ? '한 번 더 누르면 내 기록이 모두 지워져요' : '내 기록 초기화'}</button></div>
</form>`;
}
function saveForm() {
  settings.nick = $('#sNick').value.trim(); settings.cat = $('#sCat').value;
  settings.ddayName = $('#sDn').value.trim(); settings.ddayDate = $('#sDd').value;
  settings.sample = $('#sSample').checked;
  saveSettings(); refreshTop(); renderSubs(); RR.toast('설정을 저장했어요.');
}
body.addEventListener('click', e => {
  if (e.target.id === 'sAdd') { const v = $('#sNew').value.trim(); if (v && !settings.subjects.includes(v) && settings.subjects.length < 6) { settings.subjects.push(v); saveSettings(); renderSubs(); render(); } return; }
  const rs = e.target.closest('[data-rs]'); if (rs && settings.subjects.length > 1) { settings.subjects.splice(Number(rs.dataset.rs), 1); saveSettings(); renderSubs(); render(); return; }
  if (e.target.id === 'sReset') {
    if (!resetArm) { resetArm = true; render(); setTimeout(() => { resetArm = false; if (tab === 'set') render(); }, 5000); return; }
    resetArm = false; segs = []; cur = null; todos = {}; LS.set('rr-log-v1', []); LS.set('rr-todo-v1', {});
    RR.me.today = RR.me.week = RR.me.month = RR.me.streak = 0;
    RR.toast('내 기록을 초기화했어요.'); render();
  }
});

/* ---------- 그리기 ---------- */
function render(keep) {
  if (!sheet.classList.contains('open')) return;
  if (keep && (document.activeElement && body.contains(document.activeElement) && /INPUT|SELECT/.test(document.activeElement.tagName))) return;
  for (const b of sheet.querySelectorAll('.tabs button')) { b.classList.toggle('on', b.dataset.t === tab); b.setAttribute('aria-selected', b.dataset.t === tab); }
  const st = body.scrollTop;
  try {
    body.innerHTML = tab === 'stats' ? statsHTML() : tab === 'rank' ? rankHTML() : tab === 'plan' ? planHTML() : setHTML();
  } catch (err) { body.innerHTML = `<p class="sub">화면을 그리는 중 문제가 생겼어요: ${esc(err.message)}</p>`; console.error(err); }
  if (keep) body.scrollTop = st;
}
})();
