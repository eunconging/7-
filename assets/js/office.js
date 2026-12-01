/* 현정 오피스 — 까미가 걸어다니는 평면도 엔진 */
(() => {
  'use strict';

  const STAGE_W = 1200;
  const STAGE_H = 800;

  /* 방마다: 최종 자리(spot) · 중간 지점(mid) · 문(door) · 복도(corr) */
  const ROUTES = {
    office:  { label: '오픈형 사무실', short: '사무실',   spot: [258, 205], mid: [[258, 330]], door: [300, 392], corr: [300, 438] },
    meeting: { label: '다용도 회의실', short: '회의실',   spot: [862, 366], mid: [],            door: [862, 392], corr: [862, 438] },
    cafe:    { label: '셀프카페',     short: '셀프카페', spot: [150, 596], mid: [[215, 560]], door: [215, 484], corr: [215, 438] },
    lounge:  { label: '사랑방',       short: '사랑방',   spot: [664, 660], mid: [[706, 620]], door: [706, 484], corr: [706, 438] },
    play:    { label: '놀이공간',     short: '놀이공간', spot: [930, 575], mid: [[985, 545]], door: [985, 484], corr: [985, 438] }
  };

  const IDLE_LINES = {
    office:  ['자료 정리 중...', '할 일 목록 훑는 중 📋', '블로그 초안 생각 중 ✍️', '메일함 정리 중 📮'],
    meeting: ['회의 준비 끝!', '안건 세 개로 정리했어요', '화이트보드 정리 중', '회의실 공기 청정 🌿'],
    cafe:    ['잠시 커피 타임 ☕', '라떼 만드는 중...', '한 모금 하고 올게요', '오늘은 원두가 좋아요'],
    lounge:  ['냥이 쓰다듬는 중 🐱', '꼬리 살랑살랑', '소파가 너무 포근해요', '여기서 잠깐 숨 고르기'],
    play:    ['한 판만! 🎮', '보드게임 꺼내는 중', '이 게임 어려워요...', '기록 갱신했어요 🏆']
  };

  const REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPEED = 250; // 초당 이동 거리(평면도 단위)

  let el, bodyEl, bubbleEl, bubbleTextEl, shadowEl;
  let curRoom = 'office';
  let pos = { x: ROUTES.office.spot[0], y: ROUTES.office.spot[1] };
  let token = 0;
  let walking = false;
  let bubbleTimer = null;
  let idleTimer = null;
  let idlePaused = false;
  let hooks = { onRoom: null, onIdle: null };

  const pctX = (x) => (x / STAGE_W) * 100;
  const pctY = (y) => (y / STAGE_H) * 100;
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  function applyPos(x, y, dur) {
    el.style.transitionDuration = dur ? dur + 's' : '0s';
    el.style.left = pctX(x) + '%';
    el.style.top = pctY(y) + '%';
  }

  function faceTo(x) {
    if (Math.abs(x - pos.x) < 3) return;
    bodyEl.classList.toggle('face-left', x < pos.x);
  }

  function setWalking(on) {
    walking = on;
    el.classList.toggle('walking', on);
  }

  async function stepTo(point, myToken) {
    if (myToken !== token) return false;
    const d = dist([pos.x, pos.y], point);
    if (d < 1.5) return true;
    const dur = REDUCED ? 0 : Math.max(0.34, Math.min(4.5, d / SPEED));
    faceTo(point[0]);
    setWalking(true);
    applyPos(point[0], point[1], dur);
    pos = { x: point[0], y: point[1] };
    await wait(dur * 1000 + 40);
    return myToken === token;
  }

  function route(from, to) {
    const a = ROUTES[from];
    const b = ROUTES[to];
    if (!a || !b || from === to) return [];
    const pts = [];
    for (let i = a.mid.length - 1; i >= 0; i -= 1) pts.push(a.mid[i]);
    pts.push(a.door, a.corr);
    if (b.corr[0] !== a.corr[0]) pts.push(b.corr);
    else pts[pts.length - 1] = b.corr;
    pts.push(b.door);
    b.mid.forEach((p) => pts.push(p));
    pts.push(b.spot);
    return pts;
  }

  async function go(roomKey, options) {
    const opt = options || {};
    if (!ROUTES[roomKey]) return;
    const myToken = ++token;
    clearTimeout(idleTimer);
    const path = route(curRoom, roomKey);
    for (let i = 0; i < path.length; i += 1) {
      const ok = await stepTo(path[i], myToken);
      if (!ok) return;
    }
    setWalking(false);
    curRoom = roomKey;
    if (opt.say) say(opt.say, opt.hold || 5000);
    if (hooks.onRoom) hooks.onRoom(roomKey, opt.via || 'map');
    if (!opt.noIdle) scheduleIdle();
  }

  function jumpTo(roomKey) {
    const r = ROUTES[roomKey];
    if (!r) return;
    token += 1;
    clearTimeout(idleTimer);
    curRoom = roomKey;
    pos = { x: r.spot[0], y: r.spot[1] };
    applyPos(pos.x, pos.y, 0);
    setWalking(false);
    if (hooks.onRoom) hooks.onRoom(roomKey, 'init');
  }

  function say(text, ms) {
    if (!text) return;
    bubbleTextEl.textContent = text;
    bubbleEl.classList.add('show');
    bubbleEl.classList.remove('b-left', 'b-right');
    if (pos.x > 74) bubbleEl.classList.add('b-right');
    else if (pos.x < 26) bubbleEl.classList.add('b-left');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => bubbleEl.classList.remove('show'), ms || 4600);
  }

  function hideBubble() {
    clearTimeout(bubbleTimer);
    bubbleEl.classList.remove('show');
  }

  /* ---------- 자율 행동 ---------- */
  function scheduleIdle() {
    clearTimeout(idleTimer);
    if (idlePaused) return;
    const delay = 9000 + Math.random() * 7000;
    idleTimer = setTimeout(idleTick, delay);
  }

  function pauseIdle() {
    clearTimeout(idleTimer);
    idlePaused = true;
  }

  function resumeIdle() {
    idlePaused = false;
    scheduleIdle();
  }

  async function idleTick() {
    if (idlePaused) return;
    if (document.hidden) { scheduleIdle(); return; }
    const keys = Object.keys(ROUTES);
    const others = keys.filter((k) => k !== curRoom);
    const goSomewhere = Math.random() < 0.68;
    if (goSomewhere) {
      const target = others[Math.floor(Math.random() * others.length)];
      const lines = IDLE_LINES[target] || [];
      await go(target, {
        say: lines[Math.floor(Math.random() * lines.length)],
        hold: 5200
      });
      if (hooks.onIdle) hooks.onIdle(target);
    } else {
      const lines = IDLE_LINES[curRoom] || [];
      say(lines[Math.floor(Math.random() * lines.length)], 4600);
      scheduleIdle();
    }
  }

  /* ---------- 고양이 ---------- */
  let catLogAt = 0;
  function petCat() {
    const cat = document.getElementById('catFigure');
    if (cat) {
      cat.classList.remove('purr');
      void cat.offsetWidth;
      cat.classList.add('purr');
      setTimeout(() => cat.classList.remove('purr'), 1400);
    }
    burstHearts();
    const lines = ['야옹~ 💛', '냥 (꼬리 살랑)', '골골골... 💤', '배 보여주는 중 🐾'];
    catSay(lines[Math.floor(Math.random() * lines.length)]);
    const now = Date.now();
    if (now - catLogAt > 25000 && hooks.onCat) {
      catLogAt = now;
      hooks.onCat();
    }
  }

  let catBubbleEl = null;
  function catSay(text) {
    const stage = document.getElementById('mapInner');
    if (!stage) return;
    if (!catBubbleEl) {
      catBubbleEl = document.createElement('div');
      catBubbleEl.className = 'cat-bubble';
      catBubbleEl.style.left = pctX(626) + '%';
      catBubbleEl.style.top = pctY(666) + '%';
      stage.appendChild(catBubbleEl);
    }
    catBubbleEl.textContent = text;
    catBubbleEl.classList.add('show');
    clearTimeout(catBubbleEl._t);
    catBubbleEl._t = setTimeout(() => catBubbleEl.classList.remove('show'), 2600);
  }

  function burstHearts() {
    const stage = document.getElementById('mapInner');
    if (!stage || REDUCED) return;
    const wrap = document.createElement('div');
    wrap.className = 'hearts';
    wrap.style.left = pctX(626) + '%';
    wrap.style.top = pctY(702) + '%';
    for (let i = 0; i < 5; i += 1) {
      const h = document.createElement('span');
      h.textContent = i % 2 ? '💛' : '🤍';
      h.style.animationDelay = (i * 0.11) + 's';
      h.style.setProperty('--dx', (Math.random() * 46 - 23).toFixed(1) + 'px');
      wrap.appendChild(h);
    }
    stage.appendChild(wrap);
    setTimeout(() => wrap.remove(), 1600);
  }

  function init(options) {
    hooks = Object.assign({ onRoom: null, onIdle: null, onCat: null }, options || {});
    el = document.getElementById('kami');
    bodyEl = document.getElementById('kamiBody');
    bubbleEl = document.getElementById('kamiBubble');
    bubbleTextEl = document.getElementById('kamiBubbleText');
    shadowEl = el && el.querySelector('.kami-shadow');
    if (!el) return;
    jumpTo('office');
    say('어서 와요, 현정님! 방을 눌러 부르면 총총 걸어갈게요.', 5200);
    resumeIdle();

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !idlePaused) scheduleIdle();
    });
    window.addEventListener('resize', () => {
      if (walking) applyPos(pos.x, pos.y, 0.2);
    });
  }

  window.Office = {
    init,
    go,
    say,
    hideBubble,
    petCat,
    pauseIdle,
    resumeIdle,
    rooms: ROUTES,
    current: () => curRoom,
    label: (key) => (ROUTES[key] ? ROUTES[key].short : '오피스')
  };
})();
