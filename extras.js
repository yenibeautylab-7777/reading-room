// 부가 기능: 멤버십(무료 1시간) · 휴식/집중 사이클 · 배경음 · 꾸미기 · 목표/배지/교재 진도 · 도움말
// 서버가 없는 정적 데모입니다. 결제는 연결되어 있지 않고, 모든 데이터는 이 브라우저(localStorage)에만 저장됩니다.
(() => {
'use strict';
const RR = window.RR; if (!RR) return;
const me = RR.me;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
};
const pad2 = n => String(Math.floor(n)).padStart(2, '0');
const mmss = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${pad2(s % 60)}`; };
const hm = s => { s = Math.max(0, s); const h = Math.floor(s / 3600), m = Math.floor(s / 60 % 60); return h ? `${h}시간 ${m}분` : `${m}분`; };
const won = n => n.toLocaleString('ko-KR') + '원';
const ymd = t => { const d = new Date(t); return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`; };

/* ================= 스타일 ================= */
const css = document.createElement('style');
css.textContent = `
#xsheet{position:fixed;inset:0;z-index:41;background:rgba(14,10,7,.45);display:none}
#xsheet.open{display:block}
#xsheet .wrap{position:absolute;inset:12px;max-width:820px;margin:0 auto;background:#211a13;border:1px solid var(--line);border-radius:18px;display:flex;flex-direction:column;overflow:hidden}
#xsheet .head{display:flex;align-items:center;gap:8px;padding:10px 10px 0 14px;border-bottom:1px solid rgba(201,164,92,.22)}
#xsheet .tabs{display:flex;gap:2px;overflow-x:auto;flex:1}
#xsheet .tabs button{min-height:46px;padding:0 14px;background:none;border:0;border-bottom:3px solid transparent;color:var(--mute);font-weight:500;font-size:15px;white-space:nowrap}
#xsheet .tabs button.on{color:var(--ink);border-bottom-color:var(--brass);font-weight:700}
#xsheet .x{position:static}
#xsheet.look .wrap{right:auto;left:12px;width:min(400px,calc(100vw - 24px));margin:0}
#xBody{overflow:auto;padding:16px 16px 40px;flex:1;-webkit-overflow-scrolling:touch}
#xBody h2{font:800 24px/1.2 "Nanum Myeongjo",serif;color:var(--brass);margin:4px 0 4px}
#xBody h3{font-size:16px;margin:16px 0 6px}
#xBody p,#xBody li{font-size:14px;line-height:1.6}
#xBody .sub{color:var(--mute);font-size:13px;margin:0 0 10px}
.sw{display:flex;gap:8px;flex-wrap:wrap}
.sw button{width:38px;height:38px;border-radius:50%;border:2px solid transparent;padding:0;box-shadow:inset 0 0 0 1px rgba(0,0,0,.35)}
.sw button.on{border-color:var(--ink);outline:2px solid var(--brass);outline-offset:1px}
.opt{display:flex;gap:6px;flex-wrap:wrap}
.opt button{min-height:40px;padding:0 14px;border-radius:20px;background:transparent;border:1px solid var(--line);font-size:14px}
.opt button.on{background:var(--ink);color:#1d150c;border-color:var(--ink);font-weight:700}
.xcard{background:#2a2118;border:1px solid rgba(201,164,92,.18);border-radius:14px;padding:14px;margin:10px 0}
.plans{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:14px 0}
.plan-c{background:#2a2118;border:1px solid rgba(201,164,92,.3);border-radius:16px;padding:16px;display:flex;flex-direction:column;gap:6px}
.plan-c h4{margin:0;font-size:16px}
.plan-c .pr{font-size:26px;font-weight:800;color:var(--brass);font-variant-numeric:tabular-nums}
.plan-c .pr small{font-size:14px;font-weight:500;color:var(--mute)}
.plan-c .d{font-size:13px;color:var(--mute);line-height:1.55;flex:1}
.plan-c .tag{align-self:flex-start;font-size:12px;font-weight:700;padding:2px 8px;border-radius:9px;background:var(--brass);color:#1d150c}
.plan-c .btn{width:100%;margin-top:6px}
.plan-c s{color:var(--mute)}
@media(max-width:560px){.plans{grid-template-columns:minmax(0,1fr)}}
#pay{position:fixed;inset:0;z-index:60;background:rgba(14,10,7,.9);display:none;overflow:auto}
#pay.open{display:block}
#pay .box{max-width:620px;margin:6vh auto;padding:22px;background:#211a13;border:1px solid var(--line);border-radius:18px}
#pay h2{font:800 26px/1.25 "Nanum Myeongjo",serif;color:var(--brass);margin:0 0 6px}
#pay p{font-size:14px;line-height:1.6}
#pay .fine{font-size:12px;color:var(--mute);line-height:1.6}
#pay .confirm{display:none;margin-top:12px;padding:14px;border-radius:12px;background:rgba(212,176,106,.1);border:1px solid rgba(201,164,92,.35)}
#pay .confirm.open{display:block}
#freeLeft{margin-top:6px;font-size:12px;color:var(--mute);background:none;border:0;padding:0;min-height:24px;text-align:left;cursor:pointer}
#freeLeft b{color:var(--brass);font-variant-numeric:tabular-nums}
#restRow{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:10px;font-size:13px;color:var(--mute)}
#restRow button{min-height:36px;padding:0 12px;border-radius:18px;background:transparent;border:1px solid var(--line);font-size:13px}
#restRow button.on{border-color:var(--ink);background:rgba(243,233,212,.12);color:var(--ink);font-weight:700}
#restRow button:disabled{opacity:.4}
#restRow .sep{width:8px}
#snd{position:fixed;right:14px;z-index:30;padding:12px 14px;width:220px;display:none}
#snd.open{display:block}
#snd .opt button{min-height:36px;font-size:13px;padding:0 11px}
#snd label{display:block;font-size:12px;color:var(--mute);margin-top:10px}
#snd input{width:100%}
.ring{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
.ring svg{flex:0 0 auto}
.badges{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.bd{border:1px solid rgba(201,164,92,.2);border-radius:12px;padding:10px;font-size:13px;color:var(--mute)}
.bd b{display:block;color:var(--mute);font-size:14px;margin-bottom:2px}
.bd.got{border-color:var(--brass);background:rgba(212,176,106,.1);color:var(--ink)}
.bd.got b{color:var(--brass)}
.bk{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;align-items:center;padding:10px 0;border-top:1px solid rgba(201,164,92,.14)}
.bk .bar{grid-column:1/-1;height:8px;border-radius:4px;background:rgba(243,233,212,.1);overflow:hidden}
.bk .bar i{display:block;height:100%;background:var(--brass);border-radius:4px}
.bk .ctl{display:flex;gap:4px}
.bk .ctl button{min-width:40px;min-height:36px;border-radius:10px;background:transparent;border:1px solid var(--line)}
.form{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.form input,.form select{min-height:40px;border-radius:10px;border:1px solid var(--line);background:#1a140e;color:var(--ink);padding:0 10px;font:inherit;font-size:14px}
.form input[type=text]{flex:1 1 160px}
.form input[type=number]{width:90px}
.dots{display:flex;gap:6px;margin-top:8px}
.dots span{flex:1;text-align:center;font-size:11px;color:var(--mute)}
.dots i{display:block;height:26px;border-radius:7px;margin-bottom:3px;background:rgba(243,233,212,.08);border:1px solid rgba(201,164,92,.2)}
.dots i.ok{background:var(--brass);border-color:var(--brass)}
`;
document.head.append(css);

/* ================= 효과음(짧은 종소리) ================= */
let AC = null;
const ac = () => { if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (C) AC = new C(); } if (AC && AC.state === 'suspended') AC.resume(); return AC; };
function chime() {
  const a = ac(); if (!a) return;
  const t = a.currentTime;
  for (const [f, d] of [[880, 0], [1320, .18]]) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.18, t + d + .02); g.gain.exponentialRampToValueAtTime(.001, t + d + 1.2);
    o.connect(g).connect(a.destination); o.start(t + d); o.stop(t + d + 1.3);
  }
}

/* ================= 멤버십: 무료 1시간 → 월 14,900원 / 연간 70% 할인 ================= */
const FREE_SEC = 3600;
const PRICE_M = 14900;
const PRICE_Y_FULL = PRICE_M * 12;                 // 178,800원
const PRICE_Y = Math.round(PRICE_Y_FULL * 0.3);     // 53,640원 (70% 할인)
const PRICE_Y_PER_M = Math.round(PRICE_Y / 12);     // 4,470원
let mem = LS.get('rr-member-v1', { used: 0, plan: null, until: 0, demo: false });
const isMember = () => !!mem.plan && Date.now() < mem.until;
const saveMem = () => LS.set('rr-member-v1', mem);
let locked = false;

const top = $('#top');
const freeBtn = document.createElement('button'); freeBtn.id = 'freeLeft'; freeBtn.type = 'button';
top.append(freeBtn);
freeBtn.onclick = () => openX('member');

const pay = document.createElement('div'); pay.id = 'pay';
pay.setAttribute('role', 'dialog'); pay.setAttribute('aria-modal', 'true'); pay.setAttribute('aria-labelledby', 'payT');
document.body.append(pay);

function plansHTML(ctx) {
  return `<div class="plans">
  <div class="plan-c"><h4>월간 멤버십</h4><div class="pr">${won(PRICE_M)}<small> / 월</small></div>
    <div class="d">매월 같은 날 자동으로 결제돼요.<br>언제든 해지할 수 있고, 해지해도 남은 기간까지는 이용할 수 있어요.</div>
    <button class="btn" type="button" data-buy="m" data-ctx="${ctx}">월간으로 시작</button></div>
  <div class="plan-c"><span class="tag">70% 할인</span><h4>연간 멤버십</h4><div class="pr">${won(PRICE_Y)}<small> / 년</small></div>
    <div class="d">한 번에 1년 치를 결제해요. 매월 ${won(PRICE_Y_PER_M)} 꼴이에요.<br>정가 <s>${won(PRICE_Y_FULL)}</s>(월간 12개월)보다 ${won(PRICE_Y_FULL - PRICE_Y)} 싸요. 1년마다 자동 갱신돼요.</div>
    <button class="btn" type="button" data-buy="y" data-ctx="${ctx}">연간으로 시작</button></div>
</div>`;
}
const confirmHTML = ctx => `<div class="confirm" id="cf-${ctx}"><p style="margin:0 0 8px"><b id="cfT-${ctx}"></b></p>
<p class="fine" style="margin:0 0 10px">지금은 결제가 연결되지 않은 <b>데모</b>예요. 카드 정보를 받지 않고, 실제로 돈이 나가지 않아요. 아래 버튼을 누르면 체험용 멤버십이 이 브라우저에만 켜져요.</p>
<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" type="button" data-ok="${ctx}">체험용으로 켜기 (결제 없음)</button><button class="btn" type="button" data-no="${ctx}">취소</button></div></div>`;

function renderPay() {
  pay.innerHTML = `<div class="box">
  <h2 id="payT">무료 이용 1시간을 모두 썼어요</h2>
  <p>열람실을 계속 이용하려면 멤버십이 필요해요. 지금까지 쌓은 공부 기록은 그대로 남아 있어요.</p>
  ${plansHTML('pay')}
  ${confirmHTML('pay')}
  <p class="fine">표시된 가격은 부가세 포함 최종 금액이에요. 결제 후 7일 이내이고 이용하지 않았다면 전액 환불돼요. 자동 갱신 전에 미리 알려 드려요.<br>(데모 안내: 실제 서비스에서는 이 문구를 이용약관·환불 규정과 함께 확정해야 합니다.)</p>
</div>`;
}
let pending = null;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-buy],[data-ok],[data-no],[data-memreset]'); if (!b) return;
  if (b.dataset.buy) {
    pending = b.dataset.buy; const ctx = b.dataset.ctx;
    const cf = document.getElementById('cf-' + ctx); if (!cf) return;
    document.getElementById('cfT-' + ctx).textContent = pending === 'y' ? `연간 멤버십 · ${won(PRICE_Y)} / 년` : `월간 멤버십 · ${won(PRICE_M)} / 월`;
    cf.classList.add('open'); cf.scrollIntoView({ block: 'nearest' });
  } else if (b.dataset.ok) {
    if (!pending) return;
    mem.plan = pending; mem.demo = true;
    const d = new Date(); if (pending === 'y') d.setFullYear(d.getFullYear() + 1); else d.setMonth(d.getMonth() + 1);
    mem.until = d.getTime(); saveMem(); pending = null;
    unlock(); renderX(); RR.toast(`체험용 ${mem.plan === 'y' ? '연간' : '월간'} 멤버십이 켜졌어요. 실제 결제는 없었어요.`);
  } else if (b.dataset.no) {
    pending = null; const cf = document.getElementById('cf-' + b.dataset.no); if (cf) cf.classList.remove('open');
  } else if (b.dataset.memreset) {
    if (b.dataset.memreset === 'free') { mem.used = 0; }
    if (b.dataset.memreset === 'end') { mem.plan = null; mem.until = 0; mem.demo = false; }
    if (b.dataset.memreset === 'use') { mem.used = FREE_SEC - 20; }
    saveMem(); renderX(); updFree();
  }
});

function lock() {
  if (locked) return; locked = true;
  if (rest) endRest(false);
  RR.stand();
  closeX(); const sh = $('#sheet'); if (sh) sh.classList.remove('open');
  renderPay(); pay.classList.add('open');
  const b = pay.querySelector('button'); if (b) b.focus();
}
function unlock() { locked = false; pay.classList.remove('open'); updFree(); }
// 잠긴 동안에는 이동·앉기 단축키를 막음
addEventListener('keydown', e => { if (locked && !(e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) && e.key !== 'Tab' && e.key !== 'Enter' && e.key !== ' ') { e.stopImmediatePropagation(); e.preventDefault(); } }, true);

function updFree() {
  if (isMember()) freeBtn.innerHTML = `멤버십 이용 중 · ${mem.plan === 'y' ? '연간' : '월간'} · ${ymd(mem.until)}까지${mem.demo ? ' (체험용)' : ''}`;
  else freeBtn.innerHTML = `무료 이용 남은 시간 <b>${mmss(FREE_SEC - mem.used)}</b> · 멤버십 보기`;
}
let lastT = Date.now(), lastSaveM = 0;
setInterval(() => {
  const now = Date.now(), d = Math.min(2, (now - lastT) / 1000); lastT = now;
  if (isMember()) { if (locked) unlock(); updFree(); return; }
  if (mem.plan && now >= mem.until) { mem.plan = null; mem.demo = false; saveMem(); }
  if (!document.hidden && !locked) mem.used += d;
  if (now - lastSaveM > 5000) { lastSaveM = now; saveMem(); }
  if (mem.used >= FREE_SEC) { mem.used = FREE_SEC; saveMem(); lock(); }
  updFree();
}, 1000);
addEventListener('pagehide', saveMem);
updFree();
if (!isMember() && mem.used >= FREE_SEC) setTimeout(lock, 0);

/* ================= 휴식 · 집중 사이클 ================= */
const REST_MAX = 15;
let rest = null;                // { until, auto }
let pomo = LS.get('rr-pomo-v1', 'off');
let focusAcc = 0;
const POMO = { off: null, '25': [25, 5], '50': [50, 10] };
const row = document.createElement('div'); row.id = 'restRow';
const anchor = $('#subRow') || $('#chips');
anchor.after(row);
function renderRow() {
  const can = me.mode === 'sit' && (RR.camMode === 'manual' || RR.camMode === 'auto');
  const p = POMO[pomo];
  row.innerHTML = (rest
    ? `<span>휴식</span><button type="button" data-end>휴식 끝내고 공부하기</button>`
    : `<span>휴식</span>${[5, 10, 15].map(m => `<button type="button" data-rest="${m}" ${can ? '' : 'disabled'}>${m}분</button>`).join('')}`)
    + `<span class="sep"></span><span>집중 사이클</span>${['off', '25', '50'].map(k => `<button type="button" data-pomo="${k}" class="${pomo === k ? 'on' : ''}">${k === 'off' ? '끔' : `${POMO[k][0]}·${POMO[k][1]}`}</button>`).join('')}`
    + (p && !rest ? `<span style="flex-basis:100%">다음 휴식까지 공부 ${mmss(p[0] * 60 - focusAcc)}</span>` : '');
}
row.onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.rest) startRest(+b.dataset.rest, false);
  else if ('end' in b.dataset) endRest(true);
  else if (b.dataset.pomo) { pomo = b.dataset.pomo; focusAcc = 0; LS.set('rr-pomo-v1', pomo); renderRow(); }
};
function startRest(min, auto) {
  if (locked) return;
  min = Math.min(REST_MAX, min);
  rest = { until: Date.now() + min * 60e3, auto };
  RR.setStudyState('rest'); renderRow();
  RR.toast(auto ? `${POMO[pomo][0]}분 집중 완료! ${min}분 쉬어요. 휴식 중에는 연속 기록이 끊기지 않아요.` : `${min}분 휴식을 시작해요. 휴식 중에는 연속 기록이 끊기지 않아요.`);
}
function endRest(resume) {
  rest = null; focusAcc = 0;
  if (resume && me.mode === 'sit' && me.studyState === 'rest') {
    let st = 'study';
    if (RR.camMode === 'auto' && RR.engine) { const s = RR.engine.info().state; if (['study', 'drowsy', 'phone', 'away'].includes(s)) st = s; }
    RR.setStudyState(st);
  }
  renderRow();
}
let lastR = Date.now(), rowT = 0;
setInterval(() => {
  const now = Date.now(), d = Math.min(1, (now - lastR) / 1000); lastR = now;
  if (rest) {
    if (me.mode !== 'sit' || me.studyState !== 'rest') { rest = null; renderRow(); }
    else if (now >= rest.until) { endRest(true); chime(); RR.toast('휴식이 끝났어요. 다시 공부를 시작해요.'); }
  } else if (me.mode === 'sit' && me.studyState === 'study' && !document.hidden) {
    focusAcc += d;
    pts.sec += d; if ((pts._t = (pts._t || 0) + d) > 10) { pts._t = 0; savePts(); }
    const p = POMO[pomo];
    if (p && focusAcc >= p[0] * 60) { chime(); startRest(p[1], true); }
  }
  if (me.mode === 'sit' && (rowT += d) >= 1) { rowT = 0; renderRow(); }
}, 250);
window.RRX = {
  restText() { if (!rest) return ''; return `남은 휴식 ${mmss((rest.until - Date.now()) / 1000)} (최대 ${REST_MAX}분)`; },
  get locked() { return locked; },
};
renderRow();

/* ================= 배경음 (기기에서 직접 합성, 외부 음원 없음) ================= */
const tools = $('#tools');
const sndBtn = document.createElement('button'); sndBtn.type = 'button'; sndBtn.textContent = '배경음';
const moreBtn = document.createElement('button'); moreBtn.type = 'button'; moreBtn.textContent = '꾸미기·모임';
tools.append(sndBtn, moreBtn);
const snd = document.createElement('div'); snd.id = 'snd'; snd.className = 'panel';
document.body.append(snd);
const SOUNDS = { off: '끔', rain: '빗소리', fire: '장작불', white: '백색 소음', brown: '갈색 소음' };
let sndSet = LS.get('rr-sound-v1', { kind: 'off', vol: .5 });
let graph = null;
function noiseBuf(a, brown) {
  const n = a.sampleRate * 4, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
  let l = 0;
  for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (brown) { l = (l + .02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w; }
  return b;
}
function stopSound() { if (!graph) return; try { graph.stop(); } catch (e) {} graph = null; }
function playSound() {
  stopSound(); if (sndSet.kind === 'off') return;
  const a = ac(); if (!a) return;
  const out = a.createGain(); out.gain.value = sndSet.vol * .6; out.connect(a.destination);
  const nodes = []; let tm = 0;
  const src = brown => { const s = a.createBufferSource(); s.buffer = noiseBuf(a, brown); s.loop = true; s.start(); nodes.push(s); return s; };
  const k = sndSet.kind;
  if (k === 'white') { const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 9000; const g = a.createGain(); g.gain.value = .35; src(false).connect(f).connect(g).connect(out); }
  if (k === 'brown') { src(true).connect(out); }
  if (k === 'rain') {
    const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = .4;
    const g = a.createGain(); g.gain.value = .5; src(false).connect(bp).connect(g).connect(out);
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400; const g2 = a.createGain(); g2.gain.value = .5; src(true).connect(lp).connect(g2).connect(out);
    const lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = .13; lg.gain.value = .12; lfo.connect(lg).connect(g.gain); lfo.start(); nodes.push(lfo);
  }
  if (k === 'fire') {
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; src(true).connect(lp).connect(out);
    const pop = () => {
      const len = Math.floor(a.sampleRate * (.004 + Math.random() * .02)), b = a.createBuffer(1, len, a.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const s = a.createBufferSource(), hp = a.createBiquadFilter(), g = a.createGain();
      s.buffer = b; hp.type = 'highpass'; hp.frequency.value = 1200 + Math.random() * 2500; g.gain.value = .25 + Math.random() * .6;
      s.connect(hp).connect(g).connect(out); s.start();
    };
    const loop = () => { if (Math.random() < .6) pop(); if (Math.random() < .15) setTimeout(pop, 40); tm = setTimeout(loop, 60 + Math.random() * 420); };
    loop();
  }
  graph = { out, stop() { for (const n of nodes) try { n.stop(); } catch (e) {} clearTimeout(tm); out.disconnect(); }, setVol(v) { out.gain.value = v * .6; } };
}
function renderSnd() {
  snd.innerHTML = `<div style="font-weight:700;margin-bottom:8px">배경음</div><div class="opt">${Object.entries(SOUNDS).map(([k, v]) => `<button type="button" data-k="${k}" class="${sndSet.kind === k ? 'on' : ''}">${v}</button>`).join('')}</div>
<label for="sndV">음량</label><input id="sndV" type="range" min="0" max="1" step="0.05" value="${sndSet.vol}">
<p style="font-size:11px;color:var(--mute);margin:8px 0 0">소리는 이 기기에서 직접 만들어 내요. 다른 사람에게는 들리지 않아요.</p>`;
}
snd.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; sndSet.kind = b.dataset.k; LS.set('rr-sound-v1', sndSet); renderSnd(); playSound(); };
snd.oninput = e => { if (e.target.id !== 'sndV') return; sndSet.vol = +e.target.value; LS.set('rr-sound-v1', sndSet); if (graph) graph.setVol(sndSet.vol); };
sndBtn.onclick = () => {
  const open = !snd.classList.contains('open');
  if (open) { const r = tools.getBoundingClientRect(); snd.style.top = (r.bottom + 8) + 'px'; renderSnd(); }
  snd.classList.toggle('open', open);
};
document.addEventListener('pointerdown', e => { if (snd.classList.contains('open') && !snd.contains(e.target) && e.target !== sndBtn) snd.classList.remove('open'); });
// 브라우저 정책상 소리는 사용자가 한 번 누른 뒤에만 켤 수 있음 → 저장된 배경음은 첫 클릭에 재개
if (sndSet.kind !== 'off') { const once = () => { removeEventListener('pointerdown', once, true); playSound(); }; addEventListener('pointerdown', once, true); }

/* ================= 꾸미기 ================= */
const T = window.THREE;
const PAL = {
  skin: ['#fbe0c8', '#f6d3b5', '#eec29e', '#e2ad86', '#c98e66', '#8d5a3b'],
  hair: ['#1b1b1f', '#2a1d16', '#4a2f2a', '#6b4428', '#8a6038', '#d9b37a', '#b8b8c0', '#7a2f3a', '#3a4a7a'],
  shirt: ['#2f4a6b', '#7b98b8', '#3f6b4c', '#6f7d4a', '#8c3b35', '#b5524a', '#c78b3c', '#e7dcc6', '#5b4a7a', '#2e2e34', '#d98aa0', '#f2f0ea'],
  pants: ['#1f2633', '#2b2f3a', '#4b5563', '#3a3128', '#5b4636', '#7b8aa0', '#c9bfa8'],
  shoe: ['#2e211a', '#151515', '#f0ece4', '#7a2a22', '#2f4a6b'],
};
const PART_N = { skin: '피부', hair: '머리 색', shirt: '상의', pants: '하의', shoe: '신발' };
const STYLES = { base: '짧은 머리', pony: '포니테일', bun: '똥머리', long: '긴 머리' };
const ACCS = { glasses: '안경', phones: '헤드폰', cap: '비니' };
// 스토어: 공부 1분 = 1포인트. 돈이 오가지 않는 보상 아이템.
const SHOP = [
  { id: 'c-mint', kind: 'color', part: 'hair', c: '#7fc8b8', n: '민트 머리', p: 60 },
  { id: 'c-pink', kind: 'color', part: 'hair', c: '#e9a0b8', n: '벚꽃 머리', p: 60 },
  { id: 'c-wine', kind: 'color', part: 'shirt', c: '#6e1f2b', n: '와인 가디건', p: 90 },
  { id: 'c-gold', kind: 'color', part: 'shirt', c: '#d4b06a', n: '금빛 니트', p: 120 },
  { id: 'c-red', kind: 'color', part: 'shoe', c: '#c0392b', n: '빨간 운동화', p: 60 },
  { id: 's-twin', kind: 'style', s: 'twin', n: '양갈래 머리', p: 180 },
  { id: 'a-scarf', kind: 'acc', a: 'scarf', n: '목도리', p: 120 },
  { id: 'a-beret', kind: 'acc', a: 'beret', n: '베레모', p: 150 },
  { id: 'a-ears', kind: 'acc', a: 'ears', n: '고양이 귀', p: 240 },
  { id: 'a-crown', kind: 'acc', a: 'crown', n: '작은 왕관', p: 600 },
];
for (const it of SHOP) { if (it.kind === 'color') PAL[it.part].push(it.c); if (it.kind === 'style') STYLES[it.s] = it.n; if (it.kind === 'acc') ACCS[it.a] = it.n; }
const shopOf = (kind, key) => SHOP.find(it => it.kind === kind && (it.c === key || it.s === key || it.a === key));
let pts = LS.get('rr-points-v1', null);
if (!pts) { let sec = 0; if (window.RRS) for (let k = 0; k < 95; k++) sec += window.RRS.dayTotal(k); pts = { sec, spent: 0, owned: [] }; LS.set('rr-points-v1', pts); }
const points = () => Math.floor(pts.sec / 60) - pts.spent;
const owns = it => !it || pts.owned.includes(it.id);
const savePts = () => LS.set('rr-points-v1', pts);
const cur = c => { const m = me.parts[c][0]; return m ? '#' + m.material.color.getHexString() : PAL[c][0]; };
let look = LS.get('rr-look-v1', null) || { skin: cur('skin'), hair: cur('hair'), shirt: cur('shirt'), pants: cur('pants'), shoe: cur('shoe'), style: me.parts.hair.length > 1 ? 'pony' : 'base', acc: {} };
const myMat = {};
const mat = (c, side) => { const k = c + (side ? 'd' : ''); return myMat[k] || (myMat[k] = new T.MeshLambertMaterial({ color: c, side: side ? T.DoubleSide : T.FrontSide })); };
let extra = new T.Group(); me.neck.add(extra);
const AG = {
  pony: new T.SphereGeometry(.13, 12, 10),
  bun: new T.SphereGeometry(.12, 14, 10),
  long: new T.SphereGeometry(.335, 20, 12, Math.PI, Math.PI, Math.PI * .3, Math.PI * .5),
  ring: new T.TorusGeometry(.068, .013, 6, 18),
  bridge: new T.BoxGeometry(.07, .014, .014),
  band: new T.TorusGeometry(.335, .024, 6, 22, Math.PI),
  cup: new T.CylinderGeometry(.085, .085, .06, 16),
  cap: new T.SphereGeometry(.34, 20, 10, 0, Math.PI * 2, 0, Math.PI * .45),
  capRim: new T.TorusGeometry(.3, .04, 6, 24),
  capPom: new T.SphereGeometry(.07, 10, 8),
  beret: new T.SphereGeometry(.3, 20, 10),
  scarf: new T.TorusGeometry(.17, .055, 8, 22),
  ear: new T.ConeGeometry(.09, .17, 4),
  crown: new T.CylinderGeometry(.14, .13, .08, 10, 1, true),
  spike: new T.ConeGeometry(.03, .08, 4),
};
function applyLook() {
  for (const k of Object.keys(PART_N)) for (const m of me.parts[k]) m.material = mat(look[k]);
  for (const m of me.parts.hair) if (m !== me.hairMesh) m.visible = false;   // 원래 포니테일 숨김
  me.neck.remove(extra); extra = new T.Group(); me.neck.add(extra);
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); extra.add(o); return o; };
  const hm_ = mat(look.hair);
  if (look.style === 'pony') add(AG.pony, hm_, 0, .3, -.33);
  if (look.style === 'bun') add(AG.bun, hm_, 0, .55, -.14);
  if (look.style === 'long') add(AG.long, mat(look.hair, true), 0, .16, 0, 0, 0, 0, 1, 1.45, 1);
  const dark = mat('#20180f');
  if (look.acc.glasses) { add(AG.ring, dark, -.1, .27, .29); add(AG.ring, dark, .1, .27, .29); add(AG.bridge, dark, 0, .28, .3); }
  if (look.acc.cap) { const cm = mat('#8c3b35'); add(AG.cap, cm, 0, .3, 0); add(AG.capRim, cm, 0, .32, 0, Math.PI / 2, 0, 0, 1.08, 1.08, 1); add(AG.capPom, mat('#e7dcc6'), 0, .64, 0); }
  if (look.acc.phones) { const pm = mat('#2e2e34'); add(AG.band, pm, 0, .27, 0); add(AG.cup, pm, -.32, .25, 0, 0, 0, Math.PI / 2); add(AG.cup, pm, .32, .25, 0, 0, 0, Math.PI / 2); }
  if (look.style === 'twin') { add(AG.pony, hm_, -.3, .2, -.1, 0, 0, 0, .7, 1, .7); add(AG.pony, hm_, .3, .2, -.1, 0, 0, 0, .7, 1, .7); }
  if (look.acc.scarf) add(AG.scarf, mat('#b5524a'), 0, -.01, 0, Math.PI / 2);
  if (look.acc.beret) { const bm = mat('#5a1f28'); add(AG.beret, bm, .04, .55, -.02, 0, 0, -.2, 1.05, .32, 1.05); add(AG.spike, bm, .02, .66, 0, 0, 0, 0, .6, .5, .6); }
  if (look.acc.ears) { const em = mat(look.hair); add(AG.ear, em, -.18, .55, 0, 0, 0, .38); add(AG.ear, em, .18, .55, 0, 0, 0, -.38); }
  if (look.acc.crown) { const gm = mat('#d4b06a', true); const y = look.acc.cap || look.acc.beret ? .72 : .6; add(AG.crown, gm, 0, y, 0); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; add(AG.spike, gm, Math.sin(a) * .135, y + .07, Math.cos(a) * .135); } }
  me.hairMesh.visible = !look.acc.cap;
}
applyLook();
function lookHTML() {
  let h = `<h2>꾸미기</h2><p class="sub">고르는 즉시 열람실의 내 캐릭터에 반영돼요. 다른 사람에게 보이는 모습도 같아요(서버가 붙으면).</p>`;
  for (const k of Object.keys(PART_N)) {
    h += `<h3>${PART_N[k]}</h3><div class="sw" data-part="${k}">${PAL[k].map(c => { const it = shopOf('color', c), lk = !owns(it); return `<button type="button" data-c="${c}" style="background:${c}${lk ? ';opacity:.35' : ''}" class="${look[k] === c ? 'on' : ''}" aria-label="${it ? it.n : PART_N[k] + ' ' + c}${lk ? ' (스토어에서 열기)' : ''}" title="${lk ? `${it.n} · ${it.p}포인트` : ''}">${lk ? '🔒' : ''}</button>`; }).join('')}</div>`;
    if (k === 'hair') h += `<h3>머리 모양</h3><div class="opt" data-style>${Object.entries(STYLES).map(([s, n]) => { const lk = !owns(shopOf('style', s)); return `<button type="button" data-s="${s}" class="${look.style === s ? 'on' : ''}">${lk ? '🔒 ' : ''}${n}</button>`; }).join('')}</div>`;
  }
  h += `<h3>소품</h3><div class="opt" data-acc>${Object.entries(ACCS).map(([a, n]) => { const lk = !owns(shopOf('acc', a)); return `<button type="button" data-a="${a}" class="${look.acc[a] ? 'on' : ''}" aria-pressed="${!!look.acc[a]}">${lk ? '🔒 ' : ''}${n}</button>`; }).join('')}</div>
<p class="sub" style="margin-top:14px">🔒 표시는 스토어에서 공부 포인트로 열 수 있어요. 지금 ${points()}포인트.</p>`;
  return h;
}
function lookClick(e) {
  const b = e.target.closest('button'); if (!b) return false;
  const part = b.closest('[data-part]');
  const it = part && b.dataset.c ? shopOf('color', b.dataset.c) : b.closest('[data-style]') ? shopOf('style', b.dataset.s) : b.closest('[data-acc]') ? shopOf('acc', b.dataset.a) : null;
  if (it && !owns(it)) { xtab = 'shop'; xb.scrollTop = 0; RR.toast(`${it.n}은(는) 스토어에서 ${it.p}포인트로 열 수 있어요.`); return true; }
  if (part && b.dataset.c) look[part.dataset.part] = b.dataset.c;
  else if (b.closest('[data-style]') && b.dataset.s) look.style = b.dataset.s;
  else if (b.closest('[data-acc]') && b.dataset.a) { look.acc[b.dataset.a] = !look.acc[b.dataset.a]; if (b.dataset.a === 'cap' && look.acc.cap && look.style === 'bun') look.style = 'base'; }
  else return false;
  LS.set('rr-look-v1', look); applyLook(); return true;
}

/* ================= 스토어 ================= */
function shopHTML() {
  const P = points();
  let h = `<h2>스토어</h2><p class="sub">공부 1분마다 1포인트가 쌓여요. 포인트로 캐릭터 아이템을 열 수 있어요. 돈으로 사는 상품은 없어요.</p>
<div class="xcard" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><div><div style="font-size:13px;color:var(--mute)">내 포인트</div><div style="font-size:26px;font-weight:800;color:var(--brass)">${P.toLocaleString('ko-KR')}</div></div>
<div style="font-size:13px;color:var(--mute);text-align:right">모은 포인트 ${Math.floor(pts.sec / 60).toLocaleString('ko-KR')} · 쓴 포인트 ${pts.spent.toLocaleString('ko-KR')}<br>휴식·졸음·폰 사용·자리 비움 시간에는 쌓이지 않아요.</div></div>
<div class="badges">`;
  for (const it of SHOP) {
    const own = owns(it), sw = it.kind === 'color' ? `<span style="display:inline-block;width:14px;height:14px;border-radius:50%;background:${it.c};vertical-align:-2px;margin-right:6px"></span>` : '';
    h += `<div class="bd ${own ? 'got' : ''}"><b>${sw}${esc(it.n)}</b>${own ? '보유 중 · 꾸미기에서 착용' : `${it.p}포인트 (공부 ${hm(it.p * 60)})`}
<div style="margin-top:8px">${own ? `<button class="btn" type="button" data-wear="${it.id}" style="min-height:36px;width:100%">착용하기</button>` : `<button class="btn" type="button" data-shop="${it.id}" style="min-height:36px;width:100%" ${P >= it.p ? '' : 'disabled'}>${P >= it.p ? '포인트로 열기' : `${it.p - P}포인트 부족`}</button>`}</div></div>`;
  }
  return h + `</div>`;
}
function shopClick(e) {
  const b = e.target.closest('button'); if (!b) return false;
  if (b.dataset.shop) {
    const it = SHOP.find(x => x.id === b.dataset.shop); if (!it || owns(it) || points() < it.p) return true;
    pts.spent += it.p; pts.owned.push(it.id); savePts(); chime(); RR.toast(`${it.n}을(를) 열었어요!`); return true;
  }
  if (b.dataset.wear) {
    const it = SHOP.find(x => x.id === b.dataset.wear); if (!it) return true;
    if (it.kind === 'color') look[it.part] = it.c; if (it.kind === 'style') look.style = it.s; if (it.kind === 'acc') look.acc[it.a] = true;
    LS.set('rr-look-v1', look); applyLook(); xtab = 'look'; xb.scrollTop = 0; return true;
  }
  return false;
}

/* ================= 목표 · 배지 · 교재 진도 ================= */
let goal = LS.get('rr-goal-v1', { daily: 6 });
let books = LS.get('rr-books-v1', []);
const RRS = () => window.RRS;
function dayTotals(n) { const r = RRS(); const a = []; for (let k = 0; k < n; k++) a.push(r ? r.dayTotal(k) : 0); return a; }
function goalHTML() {
  const d = dayTotals(95), today = d[0], g = goal.daily * 3600, p = Math.min(1, today / g);
  const R = 46, C = 2 * Math.PI * R;
  let h = `<h2>목표</h2><p class="sub">여기 숫자는 모두 이 기기에 쌓인 <b>실제 기록</b>만으로 계산해요(통계 탭의 "예시" 데이터는 쓰지 않아요).</p>`;
  h += `<div class="xcard"><div class="ring"><svg width="112" height="112" viewBox="0 0 112 112" role="img" aria-label="오늘 목표 ${Math.round(p * 100)}% 달성">
<circle cx="56" cy="56" r="${R}" fill="none" stroke="rgba(243,233,212,.1)" stroke-width="10"/>
<circle cx="56" cy="56" r="${R}" fill="none" stroke="#d4b06a" stroke-width="10" stroke-linecap="round" opacity="${p > 0 ? 1 : 0}" stroke-dasharray="${(C * p).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 56 56)"/>
<text x="56" y="62" text-anchor="middle" fill="#f3e9d4" font-size="20" font-weight="700">${Math.round(p * 100)}%</text></svg>
<div><div style="font-size:13px;color:var(--mute)">오늘 공부</div><div style="font-size:22px;font-weight:700;color:var(--brass)">${hm(today)} / ${goal.daily}시간</div>
<div style="font-size:13px;color:var(--mute);margin-top:4px">${today >= g ? '오늘 목표를 채웠어요!' : `목표까지 ${hm(g - today)} 남았어요`}</div>
<div class="form"><label for="gSel" style="font-size:13px;color:var(--mute);align-self:center">하루 목표</label><select id="gSel">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(x => `<option value="${x}" ${x === goal.daily ? 'selected' : ''}>${x}시간</option>`).join('')}</select></div></div></div>`;
  const wd = ['일', '월', '화', '수', '목', '금', '토'];
  h += `<div style="font-size:13px;color:var(--mute);margin-top:12px">최근 7일 목표 달성</div><div class="dots">${[6, 5, 4, 3, 2, 1, 0].map(k => { const t = RRS() ? RRS().dayStartOf(k) : Date.now(); return `<span><i class="${d[k] >= g ? 'ok' : ''}" title="${hm(d[k])}"></i>${k === 0 ? '오늘' : wd[new Date(t - 5 * 3600e3).getDay()]}</span>`; }).join('')}</div></div>`;
  // 배지
  let run = 0; for (let k = d[0] >= 3600 ? 0 : 1; k < d.length && d[k] >= 3600; k++) run++;
  let best = 0, c = 0; for (let k = d.length - 1; k >= 0; k--) { c = d[k] >= 3600 ? c + 1 : 0; best = Math.max(best, c); }
  const maxDay = Math.max(...d), week = d.slice(0, 7).reduce((a, b) => a + b, 0), total = d.reduce((a, b) => a + b, 0);
  const B = [
    ['첫 발자국', '처음으로 공부 기록 남기기', total > 60],
    ['한 시간의 벽', '하루 1시간 공부', maxDay >= 3600],
    ['반나절 수험생', '하루 3시간 공부', maxDay >= 3 * 3600],
    ['깊은 몰입', '하루 5시간 공부', maxDay >= 5 * 3600],
    ['철의 의자', '하루 8시간 공부', maxDay >= 8 * 3600],
    ['사흘의 약속', '3일 연속 하루 1시간 이상', best >= 3],
    ['일주일 개근', '7일 연속 하루 1시간 이상', best >= 7],
    ['한 달 개근', '30일 연속 하루 1시간 이상', best >= 30],
    ['주간 20시간', '최근 7일 합계 20시간', week >= 20 * 3600],
    ['누적 100시간', '최근 95일 합계 100시간', total >= 100 * 3600],
  ];
  h += `<h3>배지 <span style="color:var(--mute);font-weight:400;font-size:13px">${B.filter(b => b[2]).length}/${B.length} · 지금 연속 ${run}일 · 최고 ${best}일</span></h3><div class="badges">${B.map(([n, t, ok]) => `<div class="bd ${ok ? 'got' : ''}"><b>${ok ? '★ ' : ''}${n}</b>${t}</div>`).join('')}</div>`;
  // 교재 진도
  h += `<h3>교재 진도</h3><div class="xcard">${books.length ? '' : '<p class="sub" style="margin:0">아직 등록한 교재가 없어요. 아래에서 추가해 보세요.</p>'}${books.map((b, i) => { const pr = b.total ? Math.min(1, b.done / b.total) : 0; return `<div class="bk"><div><b>${esc(b.name)}</b><div style="font-size:12px;color:var(--mute)">${b.done} / ${b.total}${b.unit === 'p' ? '쪽' : '강'} · ${Math.round(pr * 100)}%</div></div>
<div class="ctl"><button type="button" data-bk="${i}" data-d="-1" aria-label="1 줄이기">−</button><button type="button" data-bk="${i}" data-d="1" aria-label="1 늘리기">+1</button><button type="button" data-bk="${i}" data-d="10" aria-label="10 늘리기">+10</button><button type="button" data-bkdel="${i}" aria-label="삭제">×</button></div><div class="bar"><i style="width:${(pr * 100).toFixed(1)}%"></i></div></div>`; }).join('')}
<div class="form"><input id="bkN" type="text" maxlength="30" placeholder="교재 이름 (예: 수학의 정석)" aria-label="교재 이름"><input id="bkT" type="number" min="1" max="9999" placeholder="분량" aria-label="전체 분량"><select id="bkU" aria-label="단위"><option value="p">쪽</option><option value="l">강</option></select><button class="btn" type="button" id="bkAdd">추가</button></div></div>`;
  return h;
}
function goalClick(e) {
  const b = e.target.closest('button'); if (!b) return false;
  if (b.id === 'bkAdd') {
    const n = $('#bkN').value.trim(), t = Math.round(+$('#bkT').value);
    if (!n || !(t > 0)) { RR.toast('교재 이름과 분량을 넣어 주세요.'); return true; }
    books.push({ name: n, total: t, done: 0, unit: $('#bkU').value }); LS.set('rr-books-v1', books); return true;
  }
  if (b.dataset.bk != null) { const x = books[+b.dataset.bk]; x.done = Math.max(0, Math.min(x.total, x.done + +b.dataset.d)); LS.set('rr-books-v1', books); return true; }
  if (b.dataset.bkdel != null) { books.splice(+b.dataset.bkdel, 1); LS.set('rr-books-v1', books); return true; }
  return false;
}

/* ================= 멤버십 탭 · 도움말 탭 ================= */
function memberHTML() {
  let h = `<h2>멤버십</h2>`;
  if (isMember()) h += `<div class="xcard"><b>${mem.plan === 'y' ? '연간' : '월간'} 멤버십 이용 중${mem.demo ? ' (체험용 · 결제 없음)' : ''}</b><p class="sub" style="margin:4px 0 0">${ymd(mem.until)}까지 이용할 수 있어요.</p></div>`;
  else h += `<div class="xcard"><b>무료 이용 남은 시간 ${mmss(FREE_SEC - mem.used)}</b><p class="sub" style="margin:4px 0 0">처음 1시간은 무료예요. 화면을 띄워 둔 시간만 차감되고, 다른 탭에 있을 때는 차감되지 않아요.</p></div>`;
  h += plansHTML('tab') + confirmHTML('tab');
  h += `<p class="sub">연간 ${won(PRICE_Y)}은 월간 12개월(${won(PRICE_Y_FULL)})에서 70% 할인한 금액이에요.</p>`;
  h += `<h3>데모 시험용</h3><p class="sub">서버가 없는 데모라서 아래 버튼으로 상태를 바꿔 볼 수 있어요. 실제 서비스에는 없는 버튼이에요.</p>
<div class="opt"><button type="button" data-memreset="use">무료 시간 20초만 남기기</button><button type="button" data-memreset="free">무료 1시간 되돌리기</button><button type="button" data-memreset="end">체험 멤버십 끄기</button></div>`;
  return h;
}
function helpHTML() {
  return `<h2>이용 규칙</h2>
<h3>시간이 쌓이는 조건</h3><ul>
<li>의자에 앉아 있고, 카메라가 <b>공부 중</b>으로 판정할 때만 시간이 쌓여요.</li>
<li>얼굴이 6초 넘게 보이지 않으면 <b>자리 비움</b>으로 바뀌어요.</li>
<li>눈을 <b>30초 넘게 계속</b> 감고 있으면 <b>졸음</b>으로 바뀌어요.</li>
<li>휴대폰을 <b>손에 들고</b> 화면 위쪽에 보이면 <b>폰 사용</b>으로 바뀌어요. 책상에 놓인 폰은 세지 않아요.</li>
<li>다른 탭이나 앱으로 가 있는 시간은 쌓이지 않아요.</li></ul>
<h3>연속 기록</h3><ul>
<li>시간이 멈춘 뒤 15초 안에 돌아오면 연속 기록이 이어져요. (데모라서 짧게 두었어요)</li>
<li><b>휴식</b>(최대 15분)을 쓰면 시간은 멈추지만 연속 기록은 끊기지 않아요.</li>
<li>집중 사이클을 켜면 정해진 시간만큼 공부한 뒤 자동으로 휴식이 시작되고, 끝나면 종소리가 나요.</li></ul>
<h3>랭킹</h3><ul>
<li>하루는 <b>새벽 5시</b>에 바뀌어요.</li>
<li>하루 20시간 초과, 또는 한 번에 9시간 넘게 이어진 기록이 있는 날은 랭킹에서 빠져요.</li>
<li>"카메라 인증만" 랭킹에는 카메라 판정으로 쌓인 시간만 들어가요.</li></ul>
<h3>개인정보</h3><ul>
<li>카메라 영상은 이 기기 안에서만 분석하고, 저장하거나 전송하지 않아요.</li>
<li>기록·꾸미기·목표는 이 브라우저에만 저장돼요. 브라우저 데이터를 지우면 사라져요.</li></ul>
<p class="sub">이 화면의 다른 학생과 랭킹 인원은 시연용 가상 인물이에요.</p>`;
}

/* ================= 시트 (다른 파일이 RRX.addTab으로 탭을 더할 수 있음) ================= */
const TABS = [
  { id: 'look', n: '꾸미기', html: lookHTML, click: lookClick },
  { id: 'shop', n: '스토어', html: shopHTML, click: shopClick, live: true },
  { id: 'goal', n: '목표', html: goalHTML, click: goalClick, live: true },
  { id: 'member', n: '멤버십', html: memberHTML, live: true },
  { id: 'help', n: '이용 규칙', html: helpHTML },
];
const xs = document.createElement('div'); xs.id = 'xsheet';
xs.innerHTML = `<div class="wrap" role="dialog" aria-label="더보기"><div class="head"><div class="tabs" role="tablist"></div>
<button class="x" type="button" id="xX" aria-label="닫기">×</button></div><div id="xBody"></div></div>`;
document.body.append(xs);
const xb = $('#xBody'), xtabs = xs.querySelector('.tabs');
let xtab = 'look';
function renderTabs() { xtabs.innerHTML = TABS.map(t => `<button type="button" role="tab" data-t="${t.id}">${t.n}</button>`).join(''); }
renderTabs();
function openX(t) { if (locked && t !== 'member') return; xtab = t || xtab; xs.classList.add('open'); renderX(); }
function closeX() { xs.classList.remove('open'); }
function renderX() {
  if (!xs.classList.contains('open')) return;
  xs.classList.toggle('look', xtab === 'look');
  for (const b of xtabs.children) { b.classList.toggle('on', b.dataset.t === xtab); b.setAttribute('aria-selected', b.dataset.t === xtab); }
  const t = TABS.find(x => x.id === xtab) || TABS[0];
  const st = xb.scrollTop;
  try { xb.innerHTML = t.html(); } catch (err) { xb.innerHTML = `<p class="sub">화면을 그리는 중 문제가 생겼어요: ${esc(err.message)}</p>`; console.error(err); }
  xb.scrollTop = st;
  if (t.after) t.after(xb);
  const ab = xtabs.querySelector('.on'); if (ab) ab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
$('#xX').onclick = closeX;
xs.addEventListener('click', e => { if (e.target === xs) closeX(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && xs.classList.contains('open')) closeX(); });
xtabs.onclick = e => { const b = e.target.closest('button'); if (!b) return; xtab = b.dataset.t; xb.scrollTop = 0; renderX(); };
xb.addEventListener('click', e => {
  if (e.target.closest('[data-buy],[data-ok],[data-no],[data-memreset]')) return;
  const t = TABS.find(x => x.id === xtab);
  if (t && t.click && t.click(e)) renderX();
});
xb.addEventListener('change', e => {
  if (e.target.id === 'gSel') { goal.daily = +e.target.value; LS.set('rr-goal-v1', goal); renderX(); return; }
  const t = TABS.find(x => x.id === xtab); if (t && t.change && t.change(e)) renderX();
});
moreBtn.onclick = () => openX('look');
const busyInput = () => document.activeElement && xb.contains(document.activeElement) && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName);
setInterval(() => { const t = TABS.find(x => x.id === xtab); if (xs.classList.contains('open') && t && t.live && !document.hidden && !busyInput()) renderX(); }, 5000);
Object.assign(window.RRX, {
  addTab(t, before) { const i = TABS.findIndex(x => x.id === before); TABS.splice(i < 0 ? TABS.length : i, 0, t); renderTabs(); renderX(); },
  open: openX, render: renderX, close: closeX, chime,
  esc, hm, mmss, LS,
});
Object.defineProperty(window.RRX, 'points', { get: points });
})();
