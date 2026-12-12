// 부가 기능 2: 그룹 · 커뮤니티 · 학습 코치 · 타임랩스 · 집중 잠금
// 서버가 없는 데모: 내가 만든 것은 이 브라우저에만 저장되고, 다른 구성원·예시 글은 시연용 가상 데이터입니다.
(() => {
'use strict';
const RR = window.RR, X = window.RRX, S = window.RRS; if (!RR || !X || !S) return;
const { esc, hm, mmss, LS } = X;
const me = RR.me;
const $ = s => document.querySelector(s);
const pad2 = n => String(Math.floor(n)).padStart(2, '0');
const hms = s => pad2(s / 3600) + ':' + pad2(s / 60 % 60) + ':' + pad2(s % 60);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DAY = 864e5, SHIFT = 5 * 3600e3;
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gauss = r => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const ago = t => { const m = Math.floor((Date.now() - t) / 60e3); return m < 1 ? '방금' : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.floor(m / 60)}시간 전` : `${Math.floor(m / 1440)}일 전`; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const myName = () => { const st = LS.get('rr-settings-v1', {}); return st.nick || '나'; };

const css = document.createElement('style');
css.textContent = `
.lst{display:flex;flex-direction:column;gap:8px}
.it{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;align-items:center;background:#2a2118;border:1px solid rgba(201,164,92,.18);border-radius:14px;padding:12px 14px;text-align:left;width:100%;color:var(--ink);font:inherit}
button.it:hover{border-color:var(--brass)}
.it b{font-size:15px}
.it small{color:var(--mute);font-size:12px;line-height:1.5}
.tagx{display:inline-block;font-size:11px;padding:1px 7px;border-radius:9px;border:1px solid rgba(201,164,92,.4);color:var(--mute);margin-right:6px;vertical-align:1px}
.tagx.ex{border-style:dashed}
.rk{display:grid;grid-template-columns:2.2em minmax(0,1fr) auto;gap:8px;align-items:center;padding:8px 0;border-top:1px solid rgba(201,164,92,.12);font-size:14px}
.rk .n{color:var(--brass);font-weight:800;text-align:center}
.rk.me{color:var(--brass);font-weight:700}
.rk .bar{grid-column:2/-1;height:5px;border-radius:3px;background:rgba(243,233,212,.08);overflow:hidden;margin-top:-4px}
.rk .bar i{display:block;height:100%;background:var(--brass)}
.post-b{white-space:pre-wrap;font-size:14px;line-height:1.7;margin:10px 0}
.cmt{border-top:1px solid rgba(201,164,92,.12);padding:8px 0;font-size:14px}
.cmt small{color:var(--mute)}
#xBody textarea{width:100%;min-height:110px;border-radius:10px;border:1px solid var(--line);background:#1a140e;color:var(--ink);padding:10px;font:inherit;font-size:14px;resize:vertical}
.back{background:none;border:0;color:var(--mute);min-height:40px;padding:0;font-size:14px}
.coach li{margin:4px 0}
.kv{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px}
.kv div{background:#2a2118;border:1px solid rgba(201,164,92,.18);border-radius:12px;padding:10px}
.kv small{display:block;color:var(--mute);font-size:12px}
.kv b{font-size:18px;color:var(--brass);font-variant-numeric:tabular-nums}
#tlV{width:100%;max-width:520px;border-radius:12px;background:#000;display:block;margin-top:10px}
#lockRow{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px;font-size:12px;color:var(--mute)}
#lockRow button{min-height:36px;padding:0 12px;border-radius:18px;background:transparent;border:1px solid var(--line);font-size:13px}
#lockRow button.on{border-color:var(--brass);color:var(--brass);font-weight:700}
`;
document.head.append(css);

/* ============================ 그룹 ============================ */
const ADJ = ['새벽', '조용한', '꾸준한', '단단한', '반짝', '오늘도', '차분한', '성실한', '집중', '합격', '도전', '푸른', '고요한', '묵묵한', '맑은', '끈기'];
const NOUN = ['거북이', '수험생', '올빼미', '다람쥐', '독서가', '연필', '고래', '여우', '참새', '등대', '나무', '토끼', '별빛', '펭귄', '노트', '나침반'];
const SAMPLE_G = [
  { id: 'g1', name: '새벽 5시 기상단', cat: '전체', goalH: 6, n: 18, desc: '아침 7시 전에 공부를 시작하는 사람들. 하루 6시간 목표.' },
  { id: 'g2', name: '9급 공무원 끝장반', cat: '공무원', goalH: 8, n: 24, desc: '국가직·지방직 9급 준비. 매일 8시간.' },
  { id: 'g3', name: '수능 D-300 모임', cat: '수능', goalH: 7, n: 30, desc: '고3·N수생. 하루 7시간, 일요일도 쉬지 않기.' },
  { id: 'g4', name: '직장인 퇴근 후 2시간', cat: '자격증', goalH: 2, n: 15, desc: '퇴근하고 두 시간만. 꾸준함이 목표.' },
  { id: 'g5', name: '토익 900 한 달 완성', cat: '어학', goalH: 3, n: 12, desc: 'LC·RC 매일 3시간.' },
  { id: 'g6', name: '임용 같이 가요', cat: '고시', goalH: 9, n: 10, desc: '교원임용 준비생 모임.' },
  { id: 'g7', name: '대학생 학점 지키기', cat: '대학생', goalH: 4, n: 20, desc: '시험 기간이 아니어도 하루 4시간.' },
];
let gs = LS.get('rr-groups-v1', { joined: ['g1'], mine: [] });
const saveG = () => LS.set('rr-groups-v1', gs);
const allG = () => SAMPLE_G.concat(gs.mine);
const ui = { g: null, post: null, cat: '전체', write: false };
function members(g) {
  const ds = S.dayStartOf(0), r = rng([...g.id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) + Math.floor(ds / DAY));
  const h = (Date.now() - ds) / 3600e3;            // 새벽 5시부터 지난 시간
  const f = clamp((h - 2) / 17, 0, 1);              // 7시~24시 사이에 하루 공부가 쌓인다고 가정
  const out = [];
  for (let i = 0; i < (g.n || 0); i++) {
    const nr = rng(i * 7919 + g.id.length * 104729 + [...g.id].reduce((a, c) => a + c.charCodeAt(0), 0));
    const name = ADJ[Math.floor(nr() * ADJ.length)] + NOUN[Math.floor(nr() * NOUN.length)] + (nr() < .5 ? Math.floor(nr() * 99) : '');
    const base = clamp(g.goalH * (0.85 + .35 * gauss(r)), .3, 14) * 3600;
    out.push({ name, today: Math.max(0, base * Math.pow(f, .9 + r() * .3)), sim: true });
  }
  out.push({ name: myName(), today: S.dayTotal(0), me: true });
  return out.sort((a, b) => b.today - a.today);
}
function groupHTML() {
  if (ui.g) {
    const g = allG().find(x => x.id === ui.g); if (!g) { ui.g = null; return groupHTML(); }
    const m = members(g), goal = g.goalH * 3600, ok = m.filter(x => x.today >= goal).length, mx = Math.max(goal, ...m.map(x => x.today));
    const mine = gs.mine.some(x => x.id === g.id);
    return `<button class="back" type="button" data-gback>← 그룹 목록</button><h2>${esc(g.name)}</h2>
<p class="sub">${esc(g.desc || '')} · 하루 목표 ${g.goalH}시간 · ${m.length}명</p>
<div class="kv"><div><small>오늘 목표 달성</small><b>${ok} / ${m.length}명</b></div><div><small>그룹 평균</small><b>${hm(m.reduce((a, x) => a + x.today, 0) / m.length)}</b></div><div><small>내 순위</small><b>${m.findIndex(x => x.me) + 1}위</b></div></div>
<h3>오늘 순위</h3>${m.map((x, i) => `<div class="rk ${x.me ? 'me' : ''}"><span class="n">${i + 1}</span><span>${esc(x.name)}${x.me ? ' (나)' : ''}${x.today >= goal ? ' ✓' : ''}</span><span>${hm(x.today)}</span><div class="bar"><i style="width:${(x.today / mx * 100).toFixed(1)}%"></i></div></div>`).join('')}
<p class="sub" style="margin-top:12px">${mine ? '내가 만든 그룹이에요. 친구를 초대하려면 서버(초대 링크·계정)가 필요해서, 지금은 나만 들어 있어요.' : '다른 구성원은 시연용 가상 인물이에요. 실제 서비스에서는 서버에 모인 진짜 기록으로 바뀝니다.'}</p>
<div class="opt" style="margin-top:8px">${mine ? `<button type="button" data-gdel="${g.id}">그룹 삭제</button>` : `<button type="button" data-gleave="${g.id}">그룹 나가기</button>`}</div>`;
  }
  const joined = allG().filter(g => gs.joined.includes(g.id)), others = SAMPLE_G.filter(g => !gs.joined.includes(g.id));
  const card = (g, act) => `<div class="it"><div><b>${esc(g.name)}</b> ${g.sim === false || gs.mine.includes(g) ? '<span class="tagx">내가 만듦</span>' : '<span class="tagx ex">예시</span>'}<br><small>${esc(g.cat || '')} · 하루 ${g.goalH}시간 · ${(g.n || 0) + 1}명 · ${esc(g.desc || '')}</small></div>${act}</div>`;
  return `<h2>그룹</h2><p class="sub">같은 목표를 가진 사람들과 하루 공부 시간을 겨뤄요. 최대 5개까지 가입할 수 있어요.</p>
<h3>내 그룹</h3><div class="lst">${joined.length ? joined.map(g => card(g, `<button class="btn" type="button" data-gopen="${g.id}" style="min-height:38px">보기</button>`)).join('') : '<p class="sub">아직 가입한 그룹이 없어요.</p>'}</div>
<h3>그룹 찾기</h3><div class="lst">${others.map(g => card(g, `<button class="btn" type="button" data-gjoin="${g.id}" style="min-height:38px">가입</button>`)).join('') || '<p class="sub">모든 예시 그룹에 가입했어요.</p>'}</div>
<h3>새 그룹 만들기</h3><div class="xcard"><div class="form"><input id="gN" type="text" maxlength="24" placeholder="그룹 이름" aria-label="그룹 이름"><select id="gH" aria-label="하루 목표">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(x => `<option value="${x}" ${x === 4 ? 'selected' : ''}>하루 ${x}시간</option>`).join('')}</select></div>
<div class="form"><input id="gD" type="text" maxlength="60" placeholder="한 줄 소개 (선택)" aria-label="한 줄 소개"><button class="btn" type="button" data-gmake>만들기</button></div></div>`;
}
function groupClick(e) {
  const b = e.target.closest('button'); if (!b) return false;
  const d = b.dataset;
  if ('gback' in d) { ui.g = null; return true; }
  if (d.gopen) { ui.g = d.gopen; $('#xBody').scrollTop = 0; return true; }
  if (d.gjoin) { if (gs.joined.length >= 5) { RR.toast('그룹은 5개까지 가입할 수 있어요.'); return true; } gs.joined.push(d.gjoin); saveG(); RR.toast('그룹에 가입했어요.'); return true; }
  if (d.gleave) { gs.joined = gs.joined.filter(x => x !== d.gleave); saveG(); ui.g = null; return true; }
  if (d.gdel) { gs.mine = gs.mine.filter(x => x.id !== d.gdel); gs.joined = gs.joined.filter(x => x !== d.gdel); saveG(); ui.g = null; return true; }
  if ('gmake' in d) {
    const n = $('#gN').value.trim(); if (!n) { RR.toast('그룹 이름을 넣어 주세요.'); return true; }
    if (gs.joined.length >= 5) { RR.toast('그룹은 5개까지 가입할 수 있어요. 하나를 나간 뒤 만들어 주세요.'); return true; }
    const g = { id: 'm' + uid(), name: n, cat: '내 그룹', goalH: +$('#gH').value, n: 0, desc: $('#gD').value.trim() };
    gs.mine.push(g); gs.joined.push(g.id); saveG(); ui.g = g.id; RR.toast('그룹을 만들었어요.'); return true;
  }
  return false;
}

/* ============================ 커뮤니티 ============================ */
const CATS = ['전체', '자유', '질문', '공부 인증', '합격 후기', '정보'];
const H = 3600e3, now0 = Date.now();
const SAMPLE_P = [
  { id: 'p1', cat: '공부 인증', au: '새벽거북이', t: now0 - 1.2 * H, title: '오늘 6시간 채웠어요', body: '아침에 국어 비문학 3지문, 오후엔 수학 기출 2회분.\n폰을 서랍에 넣어 두니 확실히 덜 끊기네요.', likes: 24, cm: [['조용한참새', '서랍 작전 저도 해볼게요'], ['꾸준한고래', '수고하셨어요!']] },
  { id: 'p2', cat: '질문', au: '단단한연필7', t: now0 - 3 * H, title: '집중 사이클 25분이 짧게 느껴지면?', body: '25분 공부하고 쉬면 흐름이 끊기는 느낌인데, 50분으로 바꾸신 분들 어떠세요?', likes: 9, cm: [['차분한여우', '저는 문제 풀이는 50분, 암기는 25분으로 나눠요.']] },
  { id: 'p3', cat: '합격 후기', au: '합격등대', t: now0 - 26 * H, title: '지방직 9급 최종 합격했습니다', body: '하루 평균 7시간, 1년 2개월 걸렸어요.\n제일 도움 된 건 매일 같은 시간에 자리에 앉는 습관이었습니다. 다들 힘내세요.', likes: 132, cm: [['도전펭귄', '축하드려요!!'], ['푸른노트', '루틴 공유 감사합니다']] },
  { id: 'p4', cat: '자유', au: '고요한올빼미', t: now0 - 5 * H, title: '빗소리 배경음 좋네요', body: '밤에 공부할 때 빗소리 켜 두니 집중이 잘 돼요.', likes: 15, cm: [] },
  { id: 'p5', cat: '정보', au: '맑은나침반', t: now0 - 50 * H, title: '졸릴 때 제가 쓰는 방법', body: '1) 10분 서서 공부하기\n2) 찬물로 세수\n3) 어려운 과목 대신 손으로 쓰는 암기 과목으로 바꾸기\n카메라가 졸음 잡아 주니까 바로 알아차리게 돼서 좋아요.', likes: 41, cm: [['반짝다람쥐', '3번 꿀팁이네요']] },
  { id: 'p6', cat: '공부 인증', au: '묵묵한나무', t: now0 - 9 * H, title: '연속 12일째', body: '하루 3시간 이상 12일 연속! 목표는 30일 배지입니다.', likes: 31, cm: [] },
  { id: 'p7', cat: '질문', au: '성실한토끼', t: now0 - 30 * H, title: '랭킹에서 빠진 날이 있어요', body: '하루 기록이 랭킹에 안 보이는 날이 있는데 왜 그럴까요?', likes: 4, cm: [['운영 안내(예시)', '하루 20시간을 넘거나 한 번에 9시간 넘게 이어진 기록은 이상치로 보고 랭킹에서 빼요. 이용 규칙 탭에서 확인할 수 있어요.']] },
];
let posts = LS.get('rr-posts-v1', []);           // 내가 쓴 글
let social = LS.get('rr-social-v1', { liked: [], cm: {} });   // 좋아요·내 댓글
const saveP = () => { LS.set('rr-posts-v1', posts); LS.set('rr-social-v1', social); };
const allP = () => posts.map(p => Object.assign({ mine: true }, p)).concat(SAMPLE_P).sort((a, b) => b.t - a.t);
const likeN = p => p.likes + (social.liked.includes(p.id) ? 1 : 0);
const cmts = p => (p.cm || []).map(([au, tx]) => ({ au, tx })).concat((social.cm[p.id] || []));
function commHTML() {
  if (ui.write) {
    return `<button class="back" type="button" data-pback>← 목록</button><h2>글쓰기</h2>
<div class="form"><select id="pC" aria-label="말머리">${CATS.slice(1).map(c => `<option ${c === (ui.cat !== '전체' ? ui.cat : '자유') ? 'selected' : ''}>${c}</option>`).join('')}</select><input id="pT" type="text" maxlength="40" placeholder="제목" aria-label="제목"></div>
<div style="margin-top:8px"><textarea id="pB" maxlength="1000" placeholder="내용 (1,000자까지)" aria-label="내용"></textarea></div>
<label style="display:flex;gap:8px;align-items:center;font-size:14px;margin-top:6px"><input id="pA" type="checkbox"> 오늘 공부 시간(${hm(S.dayTotal(0))}) 붙이기</label>
<div class="opt" style="margin-top:10px"><button type="button" data-psend class="on">올리기</button></div>
<p class="sub" style="margin-top:10px">서버가 없는 데모라 내가 쓴 글은 이 기기에서만 보여요. 실제 서비스에는 신고·차단·욕설 걸러내기가 꼭 필요해요.</p>`;
  }
  if (ui.post) {
    const p = allP().find(x => x.id === ui.post); if (!p) { ui.post = null; return commHTML(); }
    const c = cmts(p);
    return `<button class="back" type="button" data-pback>← 목록</button>
<div><span class="tagx">${esc(p.cat)}</span>${p.mine ? '' : '<span class="tagx ex">예시 글</span>'}</div><h2 style="margin-top:6px">${esc(p.title)}</h2>
<p class="sub">${esc(p.mine ? myName() : p.au)} · ${ago(p.t)}${p.att ? ` · 그날 공부 ${hm(p.att)}` : ''}</p>
<div class="post-b">${esc(p.body)}</div>
<div class="opt"><button type="button" data-plike="${p.id}" class="${social.liked.includes(p.id) ? 'on' : ''}" aria-pressed="${social.liked.includes(p.id)}">좋아요 ${likeN(p)}</button>${p.mine ? `<button type="button" data-pdel="${p.id}">삭제</button>` : ''}</div>
<h3>댓글 ${c.length}</h3>${c.map(x => `<div class="cmt"><small>${esc(x.au)}${x.t ? ' · ' + ago(x.t) : ''}</small><br>${esc(x.tx)}</div>`).join('') || '<p class="sub">첫 댓글을 남겨 보세요.</p>'}
<div class="form"><input id="cT" type="text" maxlength="200" placeholder="댓글 쓰기" aria-label="댓글"><button class="btn" type="button" data-pcmt="${p.id}">등록</button></div>`;
  }
  const list = allP().filter(p => ui.cat === '전체' || p.cat === ui.cat);
  return `<h2>커뮤니티</h2><p class="sub">공부 인증, 질문, 합격 후기를 나눠요. "예시 글"은 시연용으로 만든 글이에요.</p>
<div class="opt" data-pcat>${CATS.map(c => `<button type="button" data-c="${c}" class="${ui.cat === c ? 'on' : ''}">${c}</button>`).join('')}</div>
<div class="opt" style="margin:10px 0"><button type="button" data-pwrite class="on">+ 글쓰기</button></div>
<div class="lst">${list.map(p => `<button class="it" type="button" data-popen="${p.id}"><div><span class="tagx">${esc(p.cat)}</span>${p.mine ? '<span class="tagx">내 글</span>' : '<span class="tagx ex">예시</span>'}<br><b>${esc(p.title)}</b><br><small>${esc(p.mine ? myName() : p.au)} · ${ago(p.t)} · 좋아요 ${likeN(p)} · 댓글 ${cmts(p).length}</small></div></button>`).join('') || '<p class="sub">이 말머리에는 아직 글이 없어요.</p>'}</div>`;
}
function commClick(e) {
  const b = e.target.closest('button'); if (!b) return false;
  const d = b.dataset;
  if ('pback' in d) { ui.post = null; ui.write = false; return true; }
  if (b.closest('[data-pcat]') && d.c) { ui.cat = d.c; return true; }
  if ('pwrite' in d) { ui.write = true; return true; }
  if (d.popen) { ui.post = d.popen; $('#xBody').scrollTop = 0; return true; }
  if (d.plike) { const i = social.liked.indexOf(d.plike); if (i < 0) social.liked.push(d.plike); else social.liked.splice(i, 1); saveP(); return true; }
  if (d.pdel) { posts = posts.filter(p => p.id !== d.pdel); delete social.cm[d.pdel]; saveP(); ui.post = null; return true; }
  if (d.pcmt) { const tx = $('#cT').value.trim(); if (!tx) return true; (social.cm[d.pcmt] = social.cm[d.pcmt] || []).push({ au: myName(), tx, t: Date.now() }); saveP(); return true; }
  if ('psend' in d) {
    const title = $('#pT').value.trim(), body = $('#pB').value.trim();
    if (!title || !body) { RR.toast('제목과 내용을 넣어 주세요.'); return true; }
    const p = { id: 'u' + uid(), cat: $('#pC').value, title, body, t: Date.now(), likes: 0, cm: [] };
    if ($('#pA').checked) p.att = S.dayTotal(0);
    posts.push(p); saveP(); ui.write = false; ui.post = p.id; RR.toast('글을 올렸어요. (이 기기에만 저장)'); return true;
  }
  return false;
}

/* ============================ 학습 코치 (규칙 기반) ============================ */
function sessionsOf(list) {
  const out = [];
  for (const x of list) { const l = out[out.length - 1]; if (l && x.s - l.e < 120e3) { l.e = Math.max(l.e, x.e); l.t += (x.e - x.s) / 1000; } else out.push({ s: x.s, e: x.e, t: (x.e - x.s) / 1000 }); }
  return out;
}
const median = a => { if (!a.length) return 0; const b = a.slice().sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
function coachHTML() {
  const N = 14, tot = [], segs = [];
  for (let k = 0; k < N; k++) { tot.push(S.dayTotal(k)); segs.push(S.daySegs(k)); }
  const all = segs.flat(), sum = tot.reduce((a, b) => a + b, 0);
  const goalH = (LS.get('rr-goal-v1', { daily: 6 }).daily) || 6;
  let h = `<h2>학습 코치</h2><p class="sub">생성형 AI가 아니라, 정해진 규칙으로 <b>최근 14일 내 실제 기록</b>을 분석해 제안해요. 대화형 AI 상담은 API 키를 숨길 서버가 있어야 붙일 수 있어요.</p>`;
  if (sum < 30 * 60) return h + `<div class="xcard"><b>아직 기록이 부족해요</b><p class="sub" style="margin:4px 0 0">지금까지 ${hm(sum)} 공부했어요. 최소 30분 이상, 되도록 3일 이상 기록이 쌓이면 시간대·집중 길이·과목 균형을 분석해 드릴게요.</p></div>`;
  const days = tot.filter(x => x > 0).length;
  const a7 = tot.slice(0, 7).reduce((a, b) => a + b, 0) / 7, p7 = tot.slice(7).reduce((a, b) => a + b, 0) / 7;
  const sess = sessionsOf(all.slice().sort((a, b) => a.s - b.s)), med = median(sess.map(x => x.t)), longest = Math.max(...sess.map(x => x.t));
  const hrs = new Array(24).fill(0);
  for (const x of all) for (let t = x.s; t < x.e; t += 60e3) hrs[new Date(t).getHours()] += Math.min(60e3, x.e - t) / 1000;
  let bw = 0, bv = -1; for (let i = 0; i < 24; i++) { const v = hrs[i] + hrs[(i + 1) % 24]; if (v > bv) { bv = v; bw = i; } }
  const bySub = {}; for (const x of all) bySub[x.sub] = (bySub[x.sub] || 0) + (x.e - x.s) / 1000;
  const subs = Object.entries(bySub).sort((a, b) => b[1] - a[1]), top = subs[0];
  const starts = tot.map((_, k) => segs[k].length ? (segs[k][0].s - S.dayStartOf(k)) / 3600e3 + 5 : null).filter(x => x != null);
  const avgStart = starts.length ? starts.reduce((a, b) => a + b, 0) / starts.length : null;
  const clk = x => `${Math.floor(x % 24)}시${Math.round((x % 1) * 60) ? ' ' + Math.round((x % 1) * 60) + '분' : ''}`;
  h += `<div class="kv"><div><small>최근 7일 하루 평균</small><b>${hm(a7)}</b></div><div><small>기록한 날 (14일 중)</small><b>${days}일</b></div><div><small>한 번 앉으면 (중앙값)</small><b>${hm(med)}</b></div><div><small>가장 집중한 시간대</small><b>${bw}~${(bw + 2) % 24}시</b></div></div>`;
  const good = [], fix = [], plan = [];
  if (p7 > 0 && a7 > p7 * 1.1) good.push(`최근 7일 평균이 그 전 7일보다 ${Math.round((a7 / p7 - 1) * 100)}% 늘었어요.`);
  if (days >= 10) good.push(`14일 중 ${days}일을 공부했어요. 꾸준함이 가장 큰 무기예요.`);
  if (longest >= 90 * 60) good.push(`가장 길게 이어 간 집중은 ${hm(longest)}이에요.`);
  if (a7 >= goalH * 3600) good.push(`하루 목표 ${goalH}시간을 평균으로 넘기고 있어요.`);
  if (p7 > 0 && a7 < p7 * .85) fix.push(`최근 7일 평균이 그 전보다 ${Math.round((1 - a7 / p7) * 100)}% 줄었어요. 일정에 변화가 있었는지 돌아보세요.`);
  if (med < 20 * 60) fix.push(`한 번 앉으면 보통 ${hm(med)}만 이어져요. 집중 사이클 25·5를 켜서 "25분은 무조건 앉아 있기"부터 해 보세요.`);
  else if (med > 80 * 60) fix.push(`한 번에 ${hm(med)} 정도 쉬지 않고 공부해요. 50분마다 5~10분 쉬면 오후 집중력이 덜 떨어져요(집중 사이클 50·10).`);
  if (a7 < goalH * 3600 * .7) fix.push(`하루 목표(${goalH}시간)가 지금 평균(${hm(a7)})보다 많이 높아요. 목표를 ${Math.max(1, Math.round(a7 / 3600 * 1.15))}시간으로 낮춰 달성 경험을 먼저 쌓는 게 오래 가요.`);
  if (days < 7) fix.push(`쉰 날이 많아요. 짧더라도 매일 30분은 앉는 걸 목표로 해 보세요.`);
  if (top && S.subjects.length > 1 && top[1] / sum > .7) fix.push(`공부 시간의 ${Math.round(top[1] / sum * 100)}%가 ${esc(top[0])}에 몰려 있어요. 다른 과목도 하루 30분씩 배치해 보세요.`);
  plan.push(`어려운 과목은 가장 집중이 잘 됐던 <b>${bw}~${(bw + 2) % 24}시</b>에 두세요.`);
  if (avgStart != null) plan.push(`평소 첫 공부 시작은 <b>${clk(avgStart)}</b> 무렵이에요. 내일은 ${avgStart > 10 ? '30분 일찍' : '같은 시간에'} 앉아 보세요.`);
  plan.push(`내일 목표: <b>${hm(Math.max(1800, Math.min(goalH * 3600, a7 * 1.1)))}</b> (최근 평균보다 10% 많게, 하루 목표를 넘지 않게).`);
  if (subs.length) plan.push(`과목 비중: ${subs.slice(0, 4).map(([s, v]) => `${esc(s)} ${Math.round(v / sum * 100)}%`).join(', ')}`);
  const ul = (t, a) => a.length ? `<h3>${t}</h3><ul class="coach">${a.map(x => `<li>${x}</li>`).join('')}</ul>` : '';
  return h + ul('잘하고 있는 점', good) + ul('바꿔 보면 좋은 점', fix) + ul('내일 계획 제안', plan);
}

/* ============================ 타임랩스 ============================ */
const TL_MAX = 1200;
let tlOn = LS.get('rr-tl-v1', false), frames = [], tlIv = 2000, tlLast = 0, tlBusy = false, tlUrl = null, tlMime = '';
const cap = document.createElement('canvas'); cap.width = 320; cap.height = 240;
const cctx = cap.getContext('2d');
const stName = { study: '공부 중', drowsy: '졸음', phone: '폰 사용', away: '자리 비움', rest: '휴식', calib: '자세 맞추는 중' };
setInterval(() => {
  const eng = RR.engine, v = eng && eng.video;
  if (!tlOn || tlBusy || !v || v.readyState < 2 || !v.videoWidth || me.mode !== 'sit') return;
  const now = Date.now(); if (now - tlLast < tlIv) return; tlLast = now;
  const vw = v.videoWidth, vh = v.videoHeight, sc = Math.max(320 / vw, 240 / vh), w = vw * sc, hh = vh * sc;
  cctx.save(); cctx.translate(320, 0); cctx.scale(-1, 1); cctx.drawImage(v, (320 - w) / 2, (240 - hh) / 2, w, hh); cctx.restore();
  const meta = { t: now, st: me.studyState, streak: me.streak };
  cap.toBlob(b => {
    if (!b) return; frames.push({ b, ...meta });
    if (frames.length > TL_MAX) { frames = frames.filter((_, i) => i % 2 === 0); tlIv *= 2; }
    const el = $('#tlCnt'); if (el) el.textContent = tlInfo();
  }, 'image/jpeg', .72);
}, 400);
const tlInfo = () => frames.length ? `${frames.length}장 · ${new Date(frames[0].t).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}부터 ${hm((frames[frames.length - 1].t - frames[0].t) / 1000)} 분량 · 영상 약 ${Math.max(1, Math.round(frames.length / 30))}초` : '아직 찍힌 장면이 없어요.';
function pickMime() { if (!window.MediaRecorder) return ''; for (const m of ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']) if (MediaRecorder.isTypeSupported(m)) return m; return ''; }
async function makeVideo() {
  if (tlBusy || frames.length < 2) return;
  const mime = pickMime(); if (!mime) { RR.toast('이 브라우저는 영상 만들기를 지원하지 않아요.'); return; }
  tlBusy = true; X.render();
  const cv = document.createElement('canvas'); cv.width = 640; cv.height = 480; const c = cv.getContext('2d');
  const stream = cv.captureStream(30), rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2.5e6 }), chunks = [];
  rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise(r => rec.onstop = r);
  rec.start(500);
  const list = frames.slice();
  for (let i = 0; i < list.length; i++) {
    const f = list[i], t0 = performance.now();
    const img = await createImageBitmap(f.b);
    c.drawImage(img, 0, 0, 640, 480); img.close && img.close();
    c.fillStyle = 'rgba(20,14,9,.72)'; c.fillRect(0, 420, 640, 60);
    c.fillStyle = '#d4b06a'; c.font = '700 26px "Noto Sans KR", sans-serif'; c.fillText(new Date(f.t).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }), 18, 460);
    c.fillStyle = '#f3e9d4'; c.font = '500 20px "Noto Sans KR", sans-serif'; c.fillText(`${stName[f.st] || ''} · 연속 ${hms(f.streak)}`, 170, 459);
    c.fillStyle = 'rgba(243,233,212,.7)'; c.font = '400 15px "Noto Sans KR", sans-serif'; c.textAlign = 'right'; c.fillText('몽글 도서관 타임랩스', 622, 458); c.textAlign = 'left';
    const el = $('#tlCnt'); if (el && i % 15 === 0) el.textContent = `영상 만드는 중… ${Math.round(i / list.length * 100)}%`;
    await new Promise(r => setTimeout(r, Math.max(0, 1000 / 30 - (performance.now() - t0))));
  }
  await new Promise(r => setTimeout(r, 300));
  rec.stop(); await done;
  if (tlUrl) URL.revokeObjectURL(tlUrl);
  tlMime = mime; tlUrl = URL.createObjectURL(new Blob(chunks, { type: mime.split(';')[0] }));
  tlBusy = false; X.render(); RR.toast('타임랩스 영상을 만들었어요.');
}
function tlHTML() {
  const camOn = !!(RR.engine && RR.engine.video);
  const ext = tlMime.includes('mp4') ? 'mp4' : 'webm';
  const d = new Date(), fn = `timelapse-${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}.${ext}`;
  return `<h2>타임랩스</h2><p class="sub">카메라가 켜져 있는 동안 2초마다 작은 장면을 찍어, 공부한 모습을 짧은 영상으로 만들어요. 장면은 <b>이 기기 메모리에만</b> 있고 어디에도 올라가지 않으며, 페이지를 닫으면 사라져요.</p>
<div class="xcard"><div class="opt"><button type="button" data-tl="toggle" class="${tlOn ? 'on' : ''}" aria-pressed="${tlOn}">${tlOn ? '촬영 켜짐' : '촬영 꺼짐'}</button>
<button type="button" data-tl="make" ${frames.length < 2 || tlBusy ? 'disabled' : ''}>${tlBusy ? '만드는 중…' : '영상 만들기'}</button><button type="button" data-tl="clear" ${frames.length && !tlBusy ? '' : 'disabled'}>장면 지우기</button></div>
<p class="sub" id="tlCnt" style="margin:10px 0 0">${tlInfo()}</p>
<p class="sub" style="margin:4px 0 0">${camOn ? (tlOn ? '지금 카메라 화면을 찍고 있어요.' : '촬영을 켜면 지금부터 찍어요.') : '카메라 자동 판정을 켜고 자리에 앉아 있을 때만 찍혀요.'} 오래 찍으면 장면 수를 줄이려고 간격이 자동으로 늘어나요(지금 ${tlIv / 1000}초).</p>
${tlUrl ? `<video id="tlV" src="${tlUrl}" controls playsinline></video><div class="opt" style="margin-top:8px"><a class="btn" style="display:inline-flex;align-items:center;text-decoration:none;color:inherit" href="${tlUrl}" download="${fn}">영상 저장 (${ext})</a></div>` : ''}</div>`;
}
function tlClick(e) {
  const b = e.target.closest('[data-tl]'); if (!b) return false;
  const a = b.dataset.tl;
  if (a === 'toggle') { tlOn = !tlOn; LS.set('rr-tl-v1', tlOn); }
  if (a === 'make') { makeVideo(); return false; }
  if (a === 'clear') { frames = []; tlIv = 2000; }
  return true;
}

/* ============================ 집중 잠금 ============================ */
// 웹에서는 다른 앱을 막을 수 없음 → 전체 화면 + 화면 이탈 횟수 기록으로 대신
let fl = null;   // { s, exits }
const lockRow = document.createElement('div'); lockRow.id = 'lockRow';
($('#restRow') || $('#chips')).after(lockRow);
const fsOK = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
function renderLock() {
  lockRow.innerHTML = fl
    ? `<button type="button" class="on" data-fl="end">집중 잠금 끝내기</button><span>${hm((Date.now() - fl.s) / 1000)} 동안 · 화면 이탈 ${fl.exits}번</span>`
    : `<button type="button" data-fl="start">집중 잠금</button><span>${fsOK ? '전체 화면으로 바꾸고, 화면을 벗어난 횟수를 기록해요.' : '화면을 벗어난 횟수를 기록해요.'}</span>`;
}
lockRow.onclick = async e => {
  const b = e.target.closest('[data-fl]'); if (!b) return;
  if (b.dataset.fl === 'start') {
    fl = { s: Date.now(), exits: 0 };
    try { const el = document.documentElement; await (el.requestFullscreen ? el.requestFullscreen() : el.webkitRequestFullscreen()); } catch (err) {}
    RR.toast('집중 잠금을 시작했어요. 다른 탭·앱으로 가면 이탈로 기록돼요.');
  } else endLock();
  renderLock();
};
function endLock() {
  if (!fl) return;
  const rec = LS.get('rr-lock-v1', []); rec.push({ s: fl.s, e: Date.now(), exits: fl.exits }); LS.set('rr-lock-v1', rec.slice(-200));
  RR.toast(`집중 잠금 ${hm((Date.now() - fl.s) / 1000)} · 화면 이탈 ${fl.exits}번`);
  fl = null;
  if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
  renderLock();
}
document.addEventListener('visibilitychange', () => { if (!fl) return; if (document.hidden) fl.exits++; else { RR.toast(`집중 잠금 중 화면을 벗어났어요 (${fl.exits}번째). 그동안은 시간이 쌓이지 않았어요.`); renderLock(); } });
document.addEventListener('fullscreenchange', () => { if (fl && !document.fullscreenElement && !document.hidden) { fl.exits++; RR.toast('전체 화면이 풀려 이탈 1번으로 기록했어요. 집중 잠금은 계속돼요.'); renderLock(); } });
setInterval(() => { if (fl && me.mode !== 'sit') endLock(); else if (fl) renderLock(); }, 5000);
renderLock();

/* ============================ 탭 등록 ============================ */
X.addTab({ id: 'group', n: '그룹', html: groupHTML, click: groupClick, live: true }, 'member');
X.addTab({ id: 'comm', n: '커뮤니티', html: commHTML, click: commClick }, 'member');
X.addTab({ id: 'coach', n: '학습 코치', html: coachHTML }, 'member');
X.addTab({ id: 'tl', n: '타임랩스', html: tlHTML, click: tlClick }, 'member');
})();
