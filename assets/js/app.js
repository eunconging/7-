/* 현정 오피스 — local-first 오피스 앱 */
(() => {
  'use strict';

  const KEY = 'hyeonjeong-office:v1';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const HOUR = 3600000;

  const KAMI = {
    waiting: { label: '대기 중', badge: '까미 대기 중', title: '까미, 서재에서 대기 중이에요', note: '서재에서 책 읽으며 대기 중이에요. 지시만 기다릴게요!' },
    working: { label: '작업 중', badge: '까미 작업 중', title: '까미, 지금 집중해서 작업 중이에요', note: '집중해서 일하는 중이에요. 급한 일은 회의실에 남겨 주세요.' },
    resting: { label: '휴식 중', badge: '까미 휴식 중', title: '까미, 잠깐 쉬고 있어요', note: '따뜻한 차 한 잔 마시며 쉬는 중이에요. 곧 돌아올게요.' }
  };

  const ROOMS = {
    desk: { icon: '📖', name: '서재 데스크', sub: '창가 스탠드 아래, 책과 노트가 놓인 현정님 자리예요. 까미가 옆 의자에서 기다리고 있어요.', status: '조명 켜짐', goto: 'status', cta: '비서현황 보기' },
    meeting: { icon: '☕', name: '회의실', sub: '둥근 원목 테이블과 세이지 그린 체어. 지시와 대화를 남기는 방이에요.', status: '테이블 6석', goto: 'meeting', cta: '회의실 들어가기' },
    workroom: { icon: '🗂', name: '작업실', sub: '노트북과 서류가 놓인 작업 데스크. 오늘 할 일이 이곳에 모여 있어요.', status: '', goto: 'workroom', cta: '작업실 들어가기' },
    lounge: { icon: '🌿', name: '라운지', sub: '세이지 그린 소파와 노란 쿠션, 초록 화분이 가득한 라운지. 잠깐 쉬어가는 자리예요.', status: '따뜻한 조명', goto: 'status', cta: '메모 남기기' }
  };

  const COLS = [
    { id: 'todo', name: '대기', next: 'doing', action: '시작' },
    { id: 'doing', name: '진행 중', next: 'done', action: '완료' },
    { id: 'done', name: '완료', next: 'todo', action: '되돌리기' }
  ];

  const now = Date.now();

  function defaults() {
    return {
      version: 1,
      room: 'desk',
      kami: { status: 'waiting' },
      tasks: [
        { id: uid(), title: '블로그 글 3편 초안 다듬기', tag: '블로그', status: 'todo', createdAt: now - 5 * HOUR },
        { id: uid(), title: '건강검진 예약 날짜 확인', tag: '건강', status: 'todo', createdAt: now - 4 * HOUR },
        { id: uid(), title: '신혼여행 항공권 비교해보기', tag: '여행', status: 'todo', createdAt: now - 3 * HOUR },
        { id: uid(), title: '월세 이체 내역 확인', tag: '생활', status: 'todo', createdAt: now - 2 * HOUR },
        { id: uid(), title: '릴스 11월 콘텐츠 기획', tag: '콘텐츠', status: 'doing', createdAt: now - 26 * HOUR },
        { id: uid(), title: '웨딩 체크리스트 정리', tag: '웨딩', status: 'doing', createdAt: now - 30 * HOUR },
        { id: uid(), title: '구독 정리 목록 만들기', tag: '생활', status: 'done', createdAt: now - 50 * HOUR }
      ],
      memos: [
        { id: uid(), text: '까미에게 블로그 초안 요청하기', done: false, createdAt: now - 2 * HOUR },
        { id: uid(), text: '드레스 2부 피팅 날짜 정하기', done: false, createdAt: now - 6 * HOUR },
        { id: uid(), text: '주말에 서재 조명 바꿔보기', done: true, createdAt: now - 28 * HOUR }
      ],
      chats: [
        { id: uid(), from: 'kami', text: '어서 와요, 현정님. 오늘 서재 조명 다 켜 뒀어요. 창가 자리도 따뜻해요.', at: now - 40 * 60000 },
        { id: uid(), from: 'kami', text: '할 일은 작업실에, 지시는 이 회의실에 남겨 주세요. 제가 하나씩 챙길게요.', at: now - 39 * 60000 }
      ]
    };
  }

  function normalize(raw) {
    const base = defaults();
    if (!raw || typeof raw !== 'object') return base;
    const arr = (v) => (Array.isArray(v) ? v : []);
    return {
      version: 1,
      room: ROOMS[raw.room] ? raw.room : 'desk',
      kami: { status: KAMI[(raw.kami || {}).status] ? raw.kami.status : 'waiting' },
      tasks: arr(raw.tasks).filter((t) => t && t.title).map((t) => ({
        id: t.id || uid(),
        title: String(t.title).slice(0, 120),
        tag: String(t.tag || '기타').slice(0, 12),
        status: ['todo', 'doing', 'done'].includes(t.status) ? t.status : 'todo',
        createdAt: Number(t.createdAt) || Date.now()
      })),
      memos: arr(raw.memos).filter((m) => m && m.text).map((m) => ({
        id: m.id || uid(),
        text: String(m.text).slice(0, 200),
        done: !!m.done,
        createdAt: Number(m.createdAt) || Date.now()
      })),
      chats: arr(raw.chats).filter((c) => c && c.text).map((c) => ({
        id: c.id || uid(),
        from: c.from === 'user' ? 'user' : 'kami',
        text: String(c.text).slice(0, 1500),
        at: Number(c.at) || Date.now()
      }))
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return normalize(JSON.parse(raw));
    } catch (e) { /* 저장소를 못 쓰면 기본값으로 시작 */ }
    return defaults();
  }

  let state = load();

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { toast('이 브라우저에는 저장할 수 없어요'); }
  }

  /* ---------- helpers ---------- */
  const timeFmt = new Intl.DateTimeFormat('ko-KR', { hour: 'numeric', minute: '2-digit' });
  const fmtTime = (ts) => timeFmt.format(new Date(ts));
  const dayFmt = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' });
  const counts = () => ({
    todo: state.tasks.filter((t) => t.status === 'todo').length,
    doing: state.tasks.filter((t) => t.status === 'doing').length,
    done: state.tasks.filter((t) => t.status === 'done').length
  });

  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  /* ---------- tabs ---------- */
  const TAB_NAMES = ['map', 'content', 'reels', 'meeting', 'workroom', 'status'];
  function switchTab(name, focus) {
    if (!TAB_NAMES.includes(name)) name = 'map';
    $$('.tab').forEach((btn) => {
      const on = btn.dataset.tab === name;
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
      btn.tabIndex = on ? 0 : -1;
      if (on && focus) btn.focus();
    });
    $$('.panel').forEach((p) => {
      const on = p.id === 'panel-' + name;
      p.classList.toggle('active', on);
      p.hidden = !on;
    });
    if (location.hash !== '#' + name) history.replaceState(null, '', '#' + name);
    if (name === 'meeting') scrollChat();
    if (name === 'reels') renderReels();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------- map ---------- */
  function renderMap() {
    const c = counts();
    $('#statTodo').textContent = c.todo;
    $('#statDoing').textContent = c.doing;
    $('#statDone').textContent = c.done;
    $('#statMemo').textContent = state.memos.filter((m) => !m.done).length;
    $('#chipTaskCount').textContent = c.todo + c.doing;
    $('#todayLabel').textContent = dayFmt.format(new Date());

    const k = KAMI[state.kami.status];
    $('#heroTitle').textContent = k.title;
    $('#chipStatus').textContent = k.label;
    $('#badgeText').textContent = k.badge;
    $('#statusBadge').dataset.state = state.kami.status;

    $$('.hotspot, .room-chip').forEach((b) => b.classList.toggle('on', b.dataset.room === state.room));
    renderRoomDetail(c);
  }

  function renderRoomDetail(c) {
    const room = ROOMS[state.room] || ROOMS.desk;
    let status = room.status;
    if (state.room === 'workroom') status = `대기 ${c.todo} · 진행 ${c.doing}`;
    if (state.room === 'desk') status = KAMI[state.kami.status].label;
    $('#roomDetail').innerHTML = `
      <div class="rd-head">
        <div>
          <span class="kicker">지금 이 방</span>
          <h3 class="rd-title">${room.icon} ${room.name}</h3>
          <p class="rd-sub">${room.sub}</p>
        </div>
        <span class="rd-status"><i class="dot"></i>${esc(status)}</span>
      </div>
      <div class="rd-foot">
        <span class="muted">방을 눌러 다른 곳도 둘러보세요</span>
        <button class="btn" type="button" data-goto="${room.goto}">${room.cta} →</button>
      </div>`;
  }

  /* ---------- chat ---------- */
  function scrollChat() {
    const log = $('#chatLog');
    if (log) log.scrollTop = log.scrollHeight;
  }

  function kamiReply(text) {
    const t = text;
    let hint = '이 방은 기록용이라, 실제 처리는 앱에서 저에게 말해 주세요.';
    if (/블로그|글|포스팅|원고/.test(t)) hint = '블로그 일이네요. 초안이 필요하면 앱에서 저에게 말해 주세요.';
    else if (/병원|건강검진|예약|검진/.test(t)) hint = '예약 관련이면 앱에서 바로 확인해 드릴게요.';
    else if (/결혼|웨딩|드레스|신혼|하객/.test(t)) hint = '웨딩 준비는 체크리스트로 같이 챙겨 볼게요.';
    else if (/돈|세금|월세|구독|카드|연말정산/.test(t)) hint = '돈 관련은 놓치지 않게 챙겨 볼게요.';
    else if (/운동|다이어트|승모근|자세/.test(t)) hint = '운동 기록도 같이 남겨 둘까요?';
    return `적어 두었어요, 현정님. ${hint}`;
  }

  function renderChat() {
    const log = $('#chatLog');
    log.innerHTML = state.chats.map((m) => {
      const meta = `<span class="meta">${fmtTime(m.at)}`;
      if (m.from === 'user') {
        return `<div class="msg user">
          <div class="bubble">${esc(m.text)}<span class="meta">${fmtTime(m.at)}
            <button type="button" class="mini" data-task-from="${m.id}">＋ 작업실</button>
          </span></div>
        </div>`;
      }
      return `<div class="msg kami">
        <div class="av"><img src="assets/img/kami.svg" alt=""></div>
        <div class="bubble">${esc(m.text)}<span class="meta">까미 · ${fmtTime(m.at)}</span></div>
      </div>`;
    }).join('');
    scrollChat();
  }

  function addChat(from, text) {
    state.chats.push({ id: uid(), from, text, at: Date.now() });
    if (state.chats.length > 300) state.chats = state.chats.slice(-300);
    save();
    renderChat();
    renderMap();
  }

  /* ---------- board ---------- */
  function renderBoard() {
    const board = $('#board');
    board.innerHTML = COLS.map((col) => {
      const items = state.tasks.filter((t) => t.status === col.id);
      const list = items.length ? items.map((t) => `
        <div class="task" data-status="${t.status}">
          <div class="t">
            <h4>${esc(t.title)}</h4>
            <span class="tag">${esc(t.tag)}</span>
          </div>
          <div class="task-acts">
            <button type="button" class="ibtn" data-action="next" data-id="${t.id}">${col.action}</button>
            <button type="button" class="ibtn x" data-action="del" data-id="${t.id}" aria-label="할 일 삭제">×</button>
          </div>
        </div>`).join('') : `<p class="empty">${col.id === 'done' ? '아직 완료한 일이 없어요' : '비어 있어요'}</p>`;
      return `<section class="col" data-col="${col.id}">
        <div class="col-head"><i class="cdot"></i><h3>${col.name}</h3><span class="n">${items.length}</span></div>
        ${list}
      </section>`;
    }).join('');
    renderMap();
  }

  /* ---------- memos ---------- */
  function renderMemos() {
    const list = $('#memoList');
    if (!state.memos.length) {
      list.innerHTML = '<li class="empty">아직 메모가 없어요. 한 줄 적어 두면 제가 기억할게요.</li>';
    } else {
      list.innerHTML = state.memos.map((m) => `
        <li class="memo-item ${m.done ? 'done' : ''}" data-id="${m.id}">
          <button type="button" class="memo-check" data-action="toggle" aria-label="메모 완료 표시">✓</button>
          <div class="memo-text">${esc(m.text)}<span class="memo-time">${fmtTime(m.createdAt)}</span></div>
          <button type="button" class="memo-del" data-action="del" aria-label="메모 삭제">×</button>
        </li>`).join('');
    }
    const left = state.memos.filter((m) => !m.done).length;
    $('#memoCount').textContent = left ? `${left}개 남음` : '모두 정리됨';
    renderMap();
  }

  function renderKami() {
    $$('.segmented button').forEach((b) => b.classList.toggle('on', b.dataset.status === state.kami.status));
    $('#kamiNote').textContent = KAMI[state.kami.status].note;
    renderMap();
  }

  /* ---------- 콘텐츠 노트 메모 ---------- */
  const CN_KEY = 'hyeonjeong-office:content-note:v1';
  let cnNotes = loadCn();

  function loadCn() {
    try {
      const raw = localStorage.getItem(CN_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(arr)) return [];
      return arr.filter((n) => n && n.text).map((n) => ({
        id: n.id || uid(),
        text: String(n.text).slice(0, 120),
        done: !!n.done,
        at: Number(n.at) || Date.now()
      }));
    } catch (e) { return []; }
  }

  function saveCn() {
    try { localStorage.setItem(CN_KEY, JSON.stringify(cnNotes)); }
    catch (e) { toast('이 브라우저에는 저장할 수 없어요'); }
  }

  const cnDayFmt = new Intl.DateTimeFormat('ko-KR', { month: 'numeric', day: 'numeric' });

  function renderContent() {
    const list = $('#cnList');
    if (!list) return;
    if (!cnNotes.length) {
      list.innerHTML = '<li class="empty">아직 메모가 없어요. 노트를 열기 전에 떠오른 소재를 한 줄 적어 두세요.</li>';
    } else {
      list.innerHTML = cnNotes.map((n) => `
        <li class="memo-item ${n.done ? 'done' : ''}" data-cn="${n.id}">
          <button type="button" class="memo-check" data-cn-action="toggle" aria-label="메모 완료 표시">✓</button>
          <div class="memo-text">${esc(n.text)}<span class="memo-time"><span class="cn-date">${cnDayFmt.format(new Date(n.at))}</span>${fmtTime(n.at)}</span></div>
          <button type="button" class="memo-del" data-cn-action="del" aria-label="메모 삭제">×</button>
        </li>`).join('');
    }
    const left = cnNotes.filter((n) => !n.done).length;
    $('#cnCount').textContent = !cnNotes.length ? '' : (left ? `${left}개 남음` : '모두 정리됨');
  }

  /* ---------- 파일럿 릴스 ---------- */
  const RL_KEY = 'hyeonjeong-office:reels:v1';
  const RL_PREP = [
    { id: 'pro', text: '인스타를 프로페셔널 계정(크리에이터/비즈니스)으로 전환' },
    { id: 'public', text: '공개 계정 · 팔로워 200명 이상인지 확인' },
    { id: 'recommend', text: '설정 > 계정 상태에서 추천 가능 상태인지 확인' },
    { id: 'switch', text: '릴스 올릴 때 파일럿(테스트) 스위치가 보이는지 확인' },
    { id: 'skill', text: '내 컴퓨터 클로드 코드에 인스타그램 에이전트 스킬 설치', copy: 'https://github.com/ywn6002-pixel/instagram-agent-skill-ko\n\n이 스킬 설치하고, /ig-reel이 작동하는지 확인해 줘.' },
    { id: 'voice', text: '~/.claude/instagram/voice.md에 내 말투·분야·타깃 채우기', copy: '내 릴스 대본 2~3개를 줄게. 이걸로 내 ~/.claude/instagram/voice.md 써줘.' }
  ];
  const RL_STEPS = [
    { id: 'research', name: '리서치', desc: '내 분야에서 잘 되는 릴스 찾기', copy: '/ig-viral 내 분야 계정 중 요즘 잘 되는 릴스 분석해줘' },
    { id: 'script', name: '대본', desc: '훅 3개 + 대본 + 비트 시트', copy: '/ig-reel 이 주제로 릴스 대본 써줘. 첫 문장만 다른 버전 3개로. 주제: ' },
    { id: 'make', name: '제작', desc: '직접 촬영하거나, 녹음만 하고 클로드 코드로 모션그래픽' },
    { id: 'post', name: '게시', desc: '인스타 앱에서 공유 직전 파일럿(테스트) 켜기 → 아래에 기록' },
    { id: 'audit', name: '분석', desc: '24시간 뒤 인사이트 캡처해서 분석 맡기기', copy: '/ig-audit 뭐가 잘 됐고, 몇 초에서 넘겼는지 분석해줘' },
    { id: 'improve', name: '개선', desc: '훅·첫 3초 고치고 다시 리서치로', copy: '분석 결과 반영해서 다음 대본 고쳐줘' }
  ];
  const RL_STATUS = { testing: '테스트 중', shared: '팔로워 공개', hold: '보류' };
  const todayKey = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const numOrNull = (v) => (v === '' || v === null || v === undefined || !isFinite(Number(v)) ? null : Math.max(0, Number(v)));

  function normalizeReels(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const prep = {};
    RL_PREP.forEach((p) => { prep[p.id] = !!(r.prep && r.prep[p.id]); });
    const routine = { date: (r.routine && r.routine.date) || todayKey(), done: {} };
    RL_STEPS.forEach((s) => { routine.done[s.id] = !!(r.routine && r.routine.done && r.routine.done[s.id]); });
    const items = (Array.isArray(r.items) ? r.items : []).filter((i) => i && i.topic).map((i) => ({
      id: i.id || uid(),
      topic: String(i.topic).slice(0, 60),
      hook: String(i.hook || '').slice(0, 100),
      at: Number(i.at) || Date.now(),
      views: numOrNull(i.views),
      retention: numOrNull(i.retention),
      drop: numOrNull(i.drop),
      status: RL_STATUS[i.status] ? i.status : 'testing'
    }));
    return { prep, routine, items };
  }

  function loadReels() {
    try { return normalizeReels(JSON.parse(localStorage.getItem(RL_KEY) || 'null')); }
    catch (e) { return normalizeReels(null); }
  }
  let reels = loadReels();

  function saveReels() {
    try { localStorage.setItem(RL_KEY, JSON.stringify(reels)); }
    catch (e) { toast('이 브라우저에는 저장할 수 없어요'); }
  }

  function copyText(text, msg) {
    const done = () => toast(msg || '복사했어요. 클로드 코드에 붙여넣으세요');
    const fallback = () => {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('복사하지 못했어요'); }
      ta.remove();
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  }

  function auditPrompt(i) {
    const lines = [`/ig-audit 파일럿(테스트) 릴스 성과 분석해줘.`, `- 주제: ${i.topic}`, `- 훅(첫 문장): ${i.hook}`];
    if (i.views !== null) lines.push(`- 조회수: ${i.views.toLocaleString('ko-KR')}`);
    if (i.retention !== null) lines.push(`- 평균 시청 유지율: ${i.retention}%`);
    if (i.drop !== null) lines.push(`- 많이 넘긴 지점: ${i.drop}초`);
    const others = reels.items.filter((o) => o.id !== i.id && o.topic === i.topic && o.views !== null);
    if (others.length) {
      lines.push('- 같은 주제 다른 훅 비교:');
      others.forEach((o) => lines.push(`  · "${o.hook}" → 조회수 ${o.views.toLocaleString('ko-KR')}${o.retention !== null ? `, 유지율 ${o.retention}%` : ''}`));
    }
    lines.push('뭐가 잘 됐고, 몇 초에서 넘겼는지, 다음엔 훅·첫 3초를 어떻게 고칠지 알려줘.');
    return lines.join('\n');
  }

  function nextHookPrompt(i) {
    return `/ig-reel "${i.topic}" 주제로 릴스 대본 다시 써줘. 지난 훅은 "${i.hook}"였고`
      + (i.views !== null ? ` 조회수 ${i.views.toLocaleString('ko-KR')}` : '')
      + (i.retention !== null ? `, 유지율 ${i.retention}%` : '')
      + (i.drop !== null ? `, ${i.drop}초에서 많이 넘겼어` : '')
      + '. 내용은 그대로 두고 첫 문장만 다른 버전 3개로.';
  }

  function renderReels() {
    if (!$('#rlList')) return;
    if (reels.routine.date !== todayKey()) {
      reels.routine = { date: todayKey(), done: {} };
      RL_STEPS.forEach((s) => { reels.routine.done[s.id] = false; });
      saveReels();
    }

    const prepDone = RL_PREP.filter((p) => reels.prep[p.id]).length;
    $('#rlPrepCount').textContent = prepDone === RL_PREP.length ? '준비 완료' : `${prepDone}/${RL_PREP.length}`;
    $('#rlPrep').innerHTML = RL_PREP.map((p) => `
      <li class="rl-check ${reels.prep[p.id] ? 'done' : ''}">
        <button type="button" class="memo-check" data-rl-prep="${p.id}" aria-pressed="${reels.prep[p.id]}" aria-label="준비 완료 표시">✓</button>
        <span class="rl-check-text">${esc(p.text)}</span>
        ${p.copy ? `<button type="button" class="ibtn" data-rl-copy-prep="${p.id}">명령 복사</button>` : ''}
      </li>`).join('');

    const stepDone = RL_STEPS.filter((s) => reels.routine.done[s.id]).length;
    $('#rlRoutineCount').textContent = `오늘 ${stepDone}/${RL_STEPS.length}`;
    $('#rlRoutine').innerHTML = RL_STEPS.map((s, n) => `
      <li class="rl-step ${reels.routine.done[s.id] ? 'done' : ''}">
        <button type="button" class="rl-num" data-rl-step="${s.id}" aria-pressed="${reels.routine.done[s.id]}" aria-label="${s.name} 완료 표시">${reels.routine.done[s.id] ? '✓' : n + 1}</button>
        <div class="rl-step-body"><b>${s.name}</b><span>${esc(s.desc)}</span></div>
        ${s.copy ? `<button type="button" class="ibtn" data-rl-copy-step="${s.id}">명령 복사</button>` : ''}
      </li>`).join('');

    const nowTs = Date.now();
    const weekAgo = nowTs - 7 * 24 * HOUR;
    $('#rlWeek').textContent = reels.items.filter((i) => i.at >= weekAgo).length;
    $('#rlPending').textContent = reels.items.filter((i) => i.status === 'testing' && i.views === null && nowTs - i.at >= 24 * HOUR).length;
    $('#rlShared').textContent = reels.items.filter((i) => i.status === 'shared').length;
    const best = reels.items.reduce((m, i) => (i.views !== null && i.views > m ? i.views : m), -1);
    $('#rlBest').textContent = best < 0 ? '–' : (best >= 10000 ? `${(best / 10000).toFixed(best >= 100000 ? 0 : 1)}만` : best.toLocaleString('ko-KR'));

    $('#rlCount').textContent = reels.items.length ? `${reels.items.length}개` : '';
    if (!reels.items.length) {
      $('#rlList').innerHTML = '<li class="empty">파일럿으로 올린 릴스를 기록해 두면, 24시간 뒤 숫자를 넣고 훅끼리 비교할 수 있어요.</li>';
      return;
    }
    $('#rlList').innerHTML = reels.items.map((i) => {
      const age = nowTs - i.at;
      const wait = age < 24 * HOUR ? `<span class="rl-wait">분석까지 ${Math.ceil((24 * HOUR - age) / HOUR)}시간</span>`
        : (i.views === null && i.status === 'testing' ? '<span class="rl-wait due">숫자 넣을 시간</span>' : '');
      const hot = i.views !== null && i.views >= 100000 ? '<span class="rl-hot">10만+ · 광고 후보</span>' : '';
      return `<li class="rl-item" data-rl="${i.id}" data-status="${i.status}">
        <div class="rl-item-top">
          <div class="rl-item-title"><b>${esc(i.topic)}</b><span class="rl-hook">“${esc(i.hook)}”</span></div>
          <button type="button" class="memo-del" data-rl-act="del" aria-label="기록 삭제">×</button>
        </div>
        <div class="rl-meta"><span class="cn-date">${cnDayFmt.format(new Date(i.at))}</span>${fmtTime(i.at)} ${wait}${hot}</div>
        <div class="rl-nums">
          <label>조회수<input type="number" inputmode="numeric" min="0" data-rl-field="views" value="${i.views ?? ''}" placeholder="–"></label>
          <label>유지율 %<input type="number" inputmode="decimal" min="0" max="100" step="0.1" data-rl-field="retention" value="${i.retention ?? ''}" placeholder="–"></label>
          <label>이탈 초<input type="number" inputmode="decimal" min="0" step="0.5" data-rl-field="drop" value="${i.drop ?? ''}" placeholder="–"></label>
        </div>
        <div class="rl-acts">
          <div class="rl-seg" role="group" aria-label="상태">
            ${Object.keys(RL_STATUS).map((k) => `<button type="button" data-rl-status="${k}" class="${i.status === k ? 'on' : ''}">${RL_STATUS[k]}</button>`).join('')}
          </div>
          <button type="button" class="ibtn" data-rl-act="audit">분석 요청 복사</button>
          <button type="button" class="ibtn" data-rl-act="next">다음 훅 복사</button>
        </div>
      </li>`;
    }).join('');
  }

  /* ---------- export / import ---------- */
  function exportData() {
    const payload = Object.assign({ app: '현정 오피스', exportedAt: new Date().toISOString() }, state, { reels });
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const d = new Date();
    const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `hyeonjeong-office-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('기록을 파일로 내보냈어요');
  }

  function importData(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (!data || typeof data !== 'object') throw new Error('empty');
        state = normalize(data);
        save();
        if (data.reels) { reels = normalizeReels(data.reels); saveReels(); }
        renderAll();
        toast('기록을 불러왔어요');
      } catch (e) {
        toast('파일을 읽지 못했어요. 내보낸 JSON인지 확인해 주세요');
      }
    };
    reader.onerror = () => toast('파일을 읽지 못했어요');
    reader.readAsText(file);
  }

  /* ---------- render all ---------- */
  function renderAll() {
    renderMap();
    renderChat();
    renderBoard();
    renderMemos();
    renderKami();
    renderContent();
    renderReels();
  }

  /* ---------- events ---------- */
  $$('.tab').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    btn.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const i = TAB_NAMES.indexOf(btn.dataset.tab);
      const next = (i + (e.key === 'ArrowRight' ? 1 : -1) + TAB_NAMES.length) % TAB_NAMES.length;
      switchTab(TAB_NAMES[next], true);
    });
  });

  document.addEventListener('click', (e) => {
    const goto = e.target.closest('[data-goto]');
    if (goto) { switchTab(goto.dataset.goto); return; }

    const roomBtn = e.target.closest('[data-room]');
    if (roomBtn) {
      state.room = roomBtn.dataset.room;
      save();
      renderMap();
      return;
    }

    const taskBtn = e.target.closest('[data-task-from]');
    if (taskBtn) {
      const msg = state.chats.find((m) => m.id === taskBtn.dataset.taskFrom);
      if (!msg) return;
      const title = msg.text.replace(/\s+/g, ' ').trim().slice(0, 80);
      const tag = /블로그|글|포스팅/.test(title) ? '블로그'
        : /결혼|웨딩|드레스|신혼|하객/.test(title) ? '웨딩'
        : /병원|건강|검진/.test(title) ? '건강'
        : /여행|항공|숙소/.test(title) ? '여행'
        : /돈|세금|월세|구독|카드/.test(title) ? '생활' : '기타';
      state.tasks.unshift({ id: uid(), title, tag, status: 'todo', createdAt: Date.now() });
      save();
      renderBoard();
      toast('작업실 할 일로 옮겼어요');
      return;
    }
  });

  $('#chipTasks').addEventListener('click', () => switchTab('workroom'));

  // 회의실
  const chatForm = $('#chatForm');
  const chatInput = $('#chatInput');
  chatInput.addEventListener('input', () => {
    chatInput.style.height = 'auto';
    chatInput.style.height = Math.min(chatInput.scrollHeight, 110) + 'px';
  });
  chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      chatForm.requestSubmit();
    }
  });
  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (!text) return;
    addChat('user', text);
    chatInput.value = '';
    chatInput.style.height = 'auto';

    const log = $('#chatLog');
    const typing = document.createElement('div');
    typing.className = 'msg kami';
    typing.id = 'typing';
    typing.innerHTML = '<div class="av"><img src="assets/img/kami.svg" alt=""></div><div class="bubble">까미가 적는 중…</div>';
    log.appendChild(typing);
    scrollChat();

    setTimeout(() => {
      const t = $('#typing');
      if (t) t.remove();
      addChat('kami', kamiReply(text));
    }, 620);
  });

  // 작업실
  $('#taskForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#taskInput');
    const title = input.value.trim();
    if (!title) return;
    state.tasks.unshift({ id: uid(), title, tag: $('#taskTag').value, status: 'todo', createdAt: Date.now() });
    save();
    renderBoard();
    input.value = '';
    input.focus();
    toast('할 일을 추가했어요');
  });

  $('#board').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const task = state.tasks.find((t) => t.id === btn.dataset.id);
    if (!task) return;
    if (btn.dataset.action === 'next') {
      const col = COLS.find((c) => c.id === task.status);
      task.status = col ? col.next : 'todo';
      save();
      renderBoard();
      toast(`'${task.title.slice(0, 18)}' ${COLS.find((c) => c.id === task.status).name}으로 옮겼어요`);
    } else if (btn.dataset.action === 'del') {
      state.tasks = state.tasks.filter((t) => t.id !== task.id);
      save();
      renderBoard();
      toast('할 일을 지웠어요');
    }
  });

  // 메모
  $('#memoForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#memoInput');
    const text = input.value.trim();
    if (!text) return;
    state.memos.unshift({ id: uid(), text, done: false, createdAt: Date.now() });
    save();
    renderMemos();
    input.value = '';
    toast('메모를 남겼어요');
  });

  $('#memoList').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const li = btn.closest('[data-id]');
    const memo = state.memos.find((m) => m.id === li.dataset.id);
    if (!memo) return;
    if (btn.dataset.action === 'toggle') {
      memo.done = !memo.done;
      save();
      renderMemos();
    } else if (btn.dataset.action === 'del') {
      state.memos = state.memos.filter((m) => m.id !== memo.id);
      save();
      renderMemos();
    }
  });

  // 비서 상태
  $$('.segmented button').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.kami.status = btn.dataset.status;
      save();
      renderKami();
      toast(`까미 상태를 '${KAMI[btn.dataset.status].label}'(으)로 바꿨어요`);
    });
  });

  // 콘텐츠 노트 메모
  $('#cnForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#cnInput');
    const text = input.value.trim();
    if (!text) return;
    cnNotes.unshift({ id: uid(), text, done: false, at: Date.now() });
    saveCn();
    renderContent();
    input.value = '';
    input.focus();
    toast('콘텐츠 메모를 남겼어요');
  });

  $('#cnList').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cn-action]');
    if (!btn) return;
    const li = btn.closest('[data-cn]');
    const note = cnNotes.find((n) => n.id === li.dataset.cn);
    if (!note) return;
    if (btn.dataset.cnAction === 'toggle') {
      note.done = !note.done;
      saveCn();
      renderContent();
    } else if (btn.dataset.cnAction === 'del') {
      cnNotes = cnNotes.filter((n) => n.id !== note.id);
      saveCn();
      renderContent();
      toast('메모를 지웠어요');
    }
  });

  // 파일럿 릴스
  $('#rlForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const topic = $('#rlTopic').value.trim();
    const hook = $('#rlHook').value.trim();
    if (!topic || !hook) return;
    reels.items.unshift({ id: uid(), topic, hook, at: Date.now(), views: null, retention: null, drop: null, status: 'testing' });
    if (reels.items.length > 200) reels.items = reels.items.slice(0, 200);
    reels.routine.done.post = true;
    saveReels();
    renderReels();
    $('#rlHook').value = '';
    $('#rlHook').focus();
    toast('파일럿 기록을 남겼어요. 24시간 뒤에 숫자를 넣어 주세요');
  });

  $('#panel-reels').addEventListener('click', (e) => {
    const t = e.target;
    const prep = t.closest('[data-rl-prep]');
    if (prep) { reels.prep[prep.dataset.rlPrep] = !reels.prep[prep.dataset.rlPrep]; saveReels(); renderReels(); return; }
    const step = t.closest('[data-rl-step]');
    if (step) { reels.routine.done[step.dataset.rlStep] = !reels.routine.done[step.dataset.rlStep]; saveReels(); renderReels(); return; }
    const cp = t.closest('[data-rl-copy-prep]');
    if (cp) { copyText(RL_PREP.find((p) => p.id === cp.dataset.rlCopyPrep).copy); return; }
    const cs = t.closest('[data-rl-copy-step]');
    if (cs) { copyText(RL_STEPS.find((s) => s.id === cs.dataset.rlCopyStep).copy); return; }

    const li = t.closest('[data-rl]');
    if (!li) return;
    const item = reels.items.find((i) => i.id === li.dataset.rl);
    if (!item) return;
    const st = t.closest('[data-rl-status]');
    if (st) {
      item.status = st.dataset.rlStatus;
      saveReels();
      renderReels();
      if (item.status === 'shared') toast('팔로워 공개로 표시했어요');
      return;
    }
    const act = t.closest('[data-rl-act]');
    if (!act) return;
    if (act.dataset.rlAct === 'del') {
      if (!confirm(`'${item.topic}' 기록을 지울까요?`)) return;
      reels.items = reels.items.filter((i) => i.id !== item.id);
      saveReels();
      renderReels();
      toast('기록을 지웠어요');
    } else if (act.dataset.rlAct === 'audit') {
      copyText(auditPrompt(item), '분석 요청을 복사했어요. 인사이트 캡처와 함께 붙여넣으세요');
    } else if (act.dataset.rlAct === 'next') {
      copyText(nextHookPrompt(item), '다음 훅 요청을 복사했어요');
    }
  });

  $('#panel-reels').addEventListener('change', (e) => {
    const field = e.target.dataset && e.target.dataset.rlField;
    if (!field) return;
    const li = e.target.closest('[data-rl]');
    const item = li && reels.items.find((i) => i.id === li.dataset.rl);
    if (!item) return;
    let v = numOrNull(e.target.value);
    if (field === 'retention' && v !== null) v = Math.min(100, v);
    item[field] = v;
    saveReels();
    renderReels();
  });

  // 데이터
  $('#exportBtn').addEventListener('click', exportData);
  $('#importBtn').addEventListener('click', () => $('#importFile').click());
  $('#importFile').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) importData(file);
    e.target.value = '';
  });
  $('#resetBtn').addEventListener('click', () => {
    if (!confirm('모든 기록을 지우고 처음 상태로 돌아갈까요?')) return;
    state = defaults();
    save();
    reels = normalizeReels(null);
    saveReels();
    renderAll();
    toast('처음 상태로 돌아갔어요');
  });

  window.addEventListener('hashchange', () => {
    const name = location.hash.replace('#', '');
    if (TAB_NAMES.includes(name)) switchTab(name);
  });

  /* ---------- boot ---------- */
  renderAll();
  switchTab(location.hash.replace('#', '') || 'map');
})();
