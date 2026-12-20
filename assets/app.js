/* =====================================================================
   AI 에이전트로 비즈니스 모델 만들기 — 1~20강 강의 포털 · app.js
   - data/course.js (window.BM.lectures) 렌더링
   - Part 1 (1~6강 기초) / Part 2 (7~10강 심화) / Part 3 (11~15강 성장·수익화) / Part 4 (16~20강 확장·거버넌스·완결) — 전 강의 화이트 KAIST
   - 해시 라우팅: #home / #lec1..#lec20 / #lec1-s03 / #materials
   - 슬라이드 이미지 뷰어: 01~14 칩 · ←/→ 키보드 · 터치 스와이프 · 전체 장 모달 · 검색 점프
   - 아나운서 MP3 커스텀 플레이어: 재생/일시정지 · 배속 · 탐색 바 · 슬라이드 타이밍 연동
   - 강의별 핵심 요약 · 실습 워크시트(localStorage 자동 저장 · 복사 · 초기화 · BEP 계산)
   ===================================================================== */
(function () {
  "use strict";

  var BM = window.BM || { lectures: [] };
  var LECTURES = BM.lectures.slice().sort(function (a, b) { return a.no - b.no; });
  var byId = {};
  LECTURES.forEach(function (l) { byId[l.id] = l; });
  var TOTAL_SLIDES = LECTURES.reduce(function (s, l) { return s + l.pages; }, 0);
  var TOTAL_SEC = LECTURES.reduce(function (s, l) { return s + l.durationSec; }, 0);
  var TONE = {
    1: "mint", 2: "cyan", 3: "amber", 4: "violet", 5: "rose", 6: "mint", 7: "kaist", 8: "teal", 9: "indigo", 10: "gold",
    11: "kaist", 12: "teal", 13: "indigo", 14: "gold", 15: "amber", 16: "violet", 17: "rose", 18: "teal", 19: "indigo", 20: "gold"
  };
  function partOf(lec) { return lec.part || (lec.no <= 6 ? 1 : lec.no <= 10 ? 2 : lec.no <= 15 ? 3 : 4); }
  var PART_META = {
    1: { label: "PART 1 · 기초", short: "기초",
         desc: "한 강 약 10분 · 슬라이드 {pages}장 · BM 기초부터 검증·유닛 이코노믹스·운영·IR·워크숍까지. 화이트 KAIST 톤 슬라이드이며, 카드를 누르면 강의 뷰어가 열립니다." },
    2: { label: "PART 2 · 심화", short: "심화",
         desc: "한 강 약 20분 · 슬라이드 {pages}장 · JTBD·프롬프트·멀티 에이전트 편제·노코드 자동화 실전. Part 1과 같은 화이트 KAIST 톤 슬라이드입니다." },
    3: { label: "PART 3 · 성장·수익화", short: "성장·수익화",
         desc: "한 강 약 20분 · 슬라이드 {pages}장 · AI 마케팅·세일즈 CRM·CS·리텐션·데이터 대시보드·가격과 B2B 계약. 화이트 KAIST 톤 슬라이드입니다." },
    4: { label: "PART 4 · 확장·거버넌스", short: "확장·거버넌스·완결",
         desc: "한 강 약 20분 · 슬라이드 {pages}장 · 보안·법규 거버넌스·AI 비용·팀 빌딩·투자유치·글로벌·최종 캡스톤. 화이트 KAIST 톤 슬라이드입니다." }
  };
  function partMeta(part) { return PART_META[part] || PART_META[1]; }
  function partStats(part) {
    var list = LECTURES.filter(function (l) { return partOf(l) === part; });
    return {
      count: list.length,
      pages: list.reduce(function (s, l) { return s + l.pages; }, 0),
      sec: list.reduce(function (s, l) { return s + l.durationSec; }, 0),
      from: list.length ? list[0].no : 0,
      to: list.length ? list[list.length - 1].no : 0
    };
  }
  function fmtDurLong(sec) {
    sec = Math.round(Number(sec) || 0);
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return (h ? h + "시간 " : "") + m + "분 " + pad(s) + "초";
  }
  function fmtMinClock(sec) {
    sec = Math.round(Number(sec) || 0);
    return Math.floor(sec / 60) + ":" + pad(sec % 60);
  }

  var LS = {
    theme: "ai-agent-bm.theme.v2",
    rate: "ai-agent-bm.rate",
    sync: "ai-agent-bm.sync",
    progress: "ai-agent-bm.progress.v1",
    ws: "ai-agent-bm.worksheets.v1"
  };

  var ICON_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L19.2 12z" fill="currentColor"/></svg>';
  var ICON_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4.2" height="14" rx="1.2" fill="currentColor"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.2" fill="currentColor"/></svg>';

  /* ───────────────────────── helpers ───────────────────────── */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function pad(n) { return String(n).padStart(2, "0"); }
  function tone(no) { return TONE[no] || "mint"; }
  function reEsc(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function fmtClock(sec) {
    sec = Math.max(0, Math.floor(Number(sec) || 0));
    return pad(Math.floor(sec / 60)) + ":" + pad(sec % 60);
  }
  function readJSON(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key) || "null"); return v == null ? fallback : v; } catch (e) { return fallback; }
  }
  function writeJSON(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }

  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("is-show"); }, 2400);
  }

  /* ───────────────────────── 저장소: 진도 ───────────────────────── */
  function loadProgress() {
    var p = readJSON(LS.progress, null);
    if (!p || typeof p !== "object") p = {};
    if (!p.viewed || typeof p.viewed !== "object") p.viewed = {};
    return p;
  }
  function saveProgress(p) { writeJSON(LS.progress, p); }
  function seenOf(p, lec) {
    var arr = (p.viewed && p.viewed[lec.id]) || [];
    var set = {};
    arr.forEach(function (n) { if (n >= 1 && n <= lec.pages) set[n] = 1; });
    return set;
  }
  function countViewed(p, lec) { return Object.keys(seenOf(p, lec)).length; }
  function totalSeen(p) {
    return LECTURES.reduce(function (s, l) { return s + countViewed(p, l); }, 0);
  }
  function markViewed(lec, n) {
    var p = loadProgress();
    var arr = p.viewed[lec.id] || [];
    if (arr.indexOf(n) < 0) { arr.push(n); arr.sort(function (a, b) { return a - b; }); p.viewed[lec.id] = arr; saveProgress(p); }
    return p;
  }
  function setLast(lec, n) {
    var p = loadProgress();
    p.last = { lecId: lec.id, slide: n, at: new Date().toISOString() };
    saveProgress(p);
  }

  /* ───────────────────────── 저장소: 워크시트 ───────────────────────── */
  function loadWsAll() {
    var all = readJSON(LS.ws, null);
    return (all && typeof all === "object") ? all : {};
  }
  function wsData(lecId) {
    var d = loadWsAll()[lecId];
    return (d && typeof d === "object") ? d : {};
  }
  function wsSaveAll(all) { writeJSON(LS.ws, all); }
  function wsDomHasContent(data) {
    if (!data) return false;
    return Object.keys(data).some(function (k) { return k.charAt(0) !== "_" && String(data[k] || "").trim() !== ""; });
  }
  function wsHasContent(lecId) { return wsDomHasContent(wsData(lecId)); }

  /* ───────────────────────── 사이드바 ───────────────────────── */
  var els = {};
  var state = { view: null, lecId: null, slide: 1, navKey: "home" };
  var viewer = null;
  var searchPending = null;
  var viewedTimer = null;

  function sideLecturesHtml() {
    var p = loadProgress();
    var parts = [1, 2, 3, 4];
    var out = [];
    parts.forEach(function (pn, pi) {
      var list = LECTURES.filter(function (l) { return partOf(l) === pn; });
      if (!list.length) return;
      var st = partStats(pn);
      out.push((pi ? '<div class="side-part-sep" aria-hidden="true"></div>' : '') +
        '<div class="side-part"><span class="side-part-k">' + partMeta(pn).label + '</span><span class="side-part-n">' + st.from + '~' + st.to + '강 · ' + st.pages + '장</span></div>');
      list.forEach(function (lec) {
        var seen = countViewed(p, lec);
        var done = seen >= lec.pages;
        out.push('<a data-nav="' + lec.id + '" href="#' + lec.id + '" class="tone-' + tone(lec.no) + '" title="' + esc(lec.label + " · " + lec.title) + '">' +
          '<span class="sn-num">' + pad(lec.no) + '</span>' +
          '<span class="sn-text"><span class="sn-name">' + esc(lec.nav) + '</span><span class="sn-sub">' + lec.pages + '장 · ' + esc(lec.duration) + '</span></span>' +
          '<span class="sn-pct' + (done ? ' done' : '') + '">' + seen + '/' + lec.pages + '</span>' +
        '</a>');
      });
    });
    return out.join("");
  }
  function sideProgressHtml() {
    var p = loadProgress();
    var seen = totalSeen(p);
    var pct = TOTAL_SLIDES ? Math.round(seen / TOTAL_SLIDES * 100) : 0;
    return '<div class="sp-top"><span class="sp-label">학습 진도</span><span class="sp-pct">' + pct + '<small>%</small></span></div>' +
      '<div class="sp-bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="sp-note">' + seen + ' / ' + TOTAL_SLIDES + '장 확인 · 이 브라우저에 저장</div>' +
      (seen ? '<button type="button" class="sp-reset" id="sp-reset">학습 기록 초기화</button>' : '');
  }
  function renderSidebarAll() {
    if (els.sideLectures) els.sideLectures.innerHTML = sideLecturesHtml();
    if (els.sideProgress) els.sideProgress.innerHTML = sideProgressHtml();
    updateNav(state.navKey);
  }
  function refreshSideProgress() {
    if (els.sideProgress) els.sideProgress.innerHTML = sideProgressHtml();
    if (els.sideLectures) {
      var p = loadProgress();
      $$("#side-lectures a").forEach(function (a) {
        var id = a.getAttribute("data-nav");
        var lec = byId[id];
        if (!lec) return;
        var seen = countViewed(p, lec);
        var el = a.querySelector(".sn-pct");
        if (el) { el.textContent = seen + "/" + lec.pages; el.classList.toggle("done", seen >= lec.pages); }
      });
    }
  }
  function updateNav(key) {
    state.navKey = key;
    $$("[data-nav]").forEach(function (a) {
      var on = a.getAttribute("data-nav") === key;
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }

  /* ───────────────────────── 상단바 · 테마 ───────────────────────── */
  function setCrumb(lec) {
    var el = els.topCrumb;
    if (!el) return;
    if (!lec) { el.textContent = state.view === "materials" ? "자료실" : "과정 개요"; return; }
    el.innerHTML = '<span>' + esc(lec.label) + '</span><span class="tc-sep">/</span><span class="tc-sub">' + esc(lec.nav) + '</span>';
  }
  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", t === "light" ? "#FFFFFF" : "#070b14");
    try { localStorage.setItem(LS.theme, t); } catch (e) {}
  }

  /* ───────────────────────── 검색 ───────────────────────── */
  var INDEX = [];
  function buildIndex() {
    INDEX = [];
    LECTURES.forEach(function (lec) {
      lec.slides.forEach(function (s) {
        var raw = [s.title, s.eyebrow, s.lead, s.text].join(" ").replace(/\s+/g, " ").trim();
        INDEX.push({ lec: lec, slide: s, raw: raw, hay: raw.toLowerCase(), titleHay: (s.eyebrow + " " + s.title).toLowerCase() });
      });
    });
  }
  function termsOf(q) { return String(q || "").trim().toLowerCase().split(/\s+/).filter(Boolean); }
  function markText(s, terms) {
    if (!terms.length) return s;
    var rx = new RegExp("(" + terms.map(reEsc).join("|") + ")", "gi");
    return s.replace(rx, "<mark>$1</mark>");
  }
  function makeSnippet(raw, terms) {
    var low = raw.toLowerCase();
    var idx = -1;
    terms.forEach(function (t) { var i = low.indexOf(t); if (i >= 0 && (idx < 0 || i < idx)) idx = i; });
    if (idx < 0) idx = 0;
    var start = Math.max(0, idx - 28);
    var end = Math.min(raw.length, idx + 86);
    var snip = raw.slice(start, end).replace(/\s+/g, " ").trim();
    return (start > 0 ? "… " : "") + markText(esc(snip), terms) + (end < raw.length ? " …" : "");
  }
  var SEARCH_HINTS = ["손익분기점", "JTBD", "프롬프트 4요소", "n8n", "Van Westendorp", "AI 기본법", "청산우선권", "캡스톤"];
  var searchInput, searchPanel, searchClear;

  function hideSearchPanel() {
    if (!searchPanel) return;
    searchPanel.hidden = true;
    searchInput.setAttribute("aria-expanded", "false");
  }
  function showSearchPanel() {
    searchPanel.hidden = false;
    searchInput.setAttribute("aria-expanded", "true");
  }
  function renderSearchPanel() {
    var q = searchInput.value.trim();
    searchClear.hidden = !q;
    var terms = termsOf(q);
    if (!terms.length) {
      searchPanel.innerHTML = '<div class="sr-hint"><div class="sr-hint-title">키워드로 ' + LECTURES.length + '강 전체(슬라이드 ' + TOTAL_SLIDES + '장)를 검색합니다 — 슬라이드 제목 · 핵심어 · 본문 기준</div>' +
        '<div class="sr-chips">' + SEARCH_HINTS.map(function (c) { return '<button type="button" class="sr-chip" data-q="' + esc(c) + '">' + esc(c) + '</button>'; }).join("") + '</div></div>';
      showSearchPanel();
      return;
    }
    var results = INDEX.filter(function (e) {
      return terms.every(function (t) { return e.hay.indexOf(t) >= 0; });
    });
    results.sort(function (a, b) {
      var at = terms.every(function (t) { return a.titleHay.indexOf(t) >= 0; }) ? 0 : 1;
      var bt = terms.every(function (t) { return b.titleHay.indexOf(t) >= 0; }) ? 0 : 1;
      return at - bt || a.lec.no - b.lec.no || a.slide.n - b.slide.n;
    });
    if (!results.length) {
      searchPanel.innerHTML = '<div class="sr-empty">‘' + esc(q) + '’에 해당하는 내용을 찾지 못했습니다.<br>다른 키워드로 검색해 보세요. 예: 손익분기점, JTBD, Van Westendorp</div>';
      showSearchPanel();
      return;
    }
    var shown = results.slice(0, 36);
    searchPanel.innerHTML = '<div class="sr-head">‘' + esc(q) + '’ 검색 결과 <b>' + results.length + '건</b>' + (results.length > 36 ? ' · 상위 36건 표시' : '') + '</div>' +
      shown.map(function (e) {
        return '<button type="button" class="sr-item tone-' + tone(e.lec.no) + '" data-lec="' + e.lec.id + '" data-n="' + e.slide.n + '">' +
          '<span class="sr-top"><span class="sr-lec">' + esc(e.lec.label) + '</span><span class="sr-no">' + pad(e.slide.n) + '장</span></span>' +
          '<span class="sr-title">' + markText(esc(e.slide.title), terms) + '</span>' +
          '<span class="sr-snip">' + makeSnippet(e.raw, terms) + '</span>' +
        '</button>';
      }).join("");
    showSearchPanel();
  }
  function openSearchResult(lecId, n) {
    var terms = termsOf(searchInput.value);
    searchPending = { lecId: lecId, n: n, terms: terms };
    hideSearchPanel();
    if (searchInput.blur) searchInput.blur();
    var target = "#" + lecId + "-s" + pad(n);
    if (location.hash === target) applyRoute();
    else location.hash = target;
  }

  /* ───────────────────────── 홈 ───────────────────────── */
  var PACKAGE = [
    { no: "01", lecNo: 1, lec: "1강", title: "아이템 · 병목", q: "무엇을 만들고, 어디가 병목인가", out: "아이템 후보 1개 · 병목 업무 3가지 · 담당 나누기" },
    { no: "02", lecNo: 2, lec: "2강", title: "검증 가설 · 불만", q: "고객이 돈을 쓸 문제인가", out: "경쟁사 3곳 불만 5개 · 가설 1줄 · 실험 1개" },
    { no: "03", lecNo: 3, lec: "3강", title: "린 캔버스 · BEP", q: "한 건에 얼마가 남는가", out: "린 캔버스 1장 · 가격안 2개 · 공헌이익 · 손익분기점" },
    { no: "04", lecNo: 4, lec: "4강", title: "워크플로우 · 게이트", q: "매일 같은 순서로 도는가", out: "5단계 워크플로우 · 승인 게이트 2곳 · 프롬프트 1개" },
    { no: "05", lecNo: 5, lec: "5강", title: "1장 IR", q: "3분 안에 설명되는가", out: "문제부터 마일스톤까지 다섯 줄 · 예상 질문 2개" },
    { no: "06", lecNo: 6, lec: "6강", title: "BM 원페이지 · 30일 로드맵", q: "한 장으로 통합하고, 오늘 시작하는가", out: "원페이지 6칸 · 레드팀 · 30일 실행 로드맵" },
    { no: "07", lecNo: 7, lec: "7강", title: "JTBD 문장 · 세그먼트", q: "고객이 구매 직전 어떤 상황에 있는가", out: "JTBD 문장 3개 · 트리거·장벽 표 · WTP 한 줄" },
    { no: "08", lecNo: 8, lec: "8강", title: "시스템 프롬프트 · 맥락 3층", q: "지시문과 근거가 업무가 되는가", out: "시스템 프롬프트 1개 · 검증 기준 3줄 · 평가 루브릭" },
    { no: "09", lecNo: 9, lec: "9강", title: "멀티 에이전트 편제도", q: "역할을 나눠 검수와 게이트를 거는가", out: "편제도 1장 · 역할별 지시문 · 승인 게이트 2곳" },
    { no: "10", lecNo: 10, lec: "10강", title: "4단계 자동화 설계서", q: "실제 도구에서 승인·로그와 함께 도는가", out: "도구 선택 기준표 · 4단계 설계서 · 배포 체크리스트" },
    { no: "11", lecNo: 11, lec: "11강", title: "리드 제너레이션 설계서", q: "고객이 오기 전 입구를 설계했는가", out: "ICP 카드 · 리드 스코어표 · 퍼널·실험 설계 · 단위 경제표" },
    { no: "12", lecNo: 12, lec: "12강", title: "세일즈 파이프라인·CRM", q: "리드가 계약까지 같은 조건으로 흐르는가", out: "파이프라인 정의서 · 승인 게이트 규칙 · 시퀀스·이탈 점수표 · 승률·ACV·예측표" },
    { no: "13", lecNo: 13, lec: "13강", title: "CS·리텐션 운영", q: "출시 이후 운영이 숫자로 굴러가는가", out: "티어·가드레일 정책표 · 이탈 점수표 · 주간 운영 지표표 · 파일럿 계획" },
    { no: "14", lecNo: 14, lec: "14강", title: "지표 대시보드", q: "지표가 의사결정을 바꾸는가", out: "지표 정의서 · 자동 주간 리포트 · 북극성 드라이버 트리 · 단위경제성 표" },
    { no: "15", lecNo: 15, lec: "15강", title: "가격·B2B 계약", q: "가치에 가격을 붙이고 조달을 통과하는가", out: "가격 포인트 시트 · 3-티어 패키지표 · 조달·SLA 체크리스트 · 할인 가드레일표" },
    { no: "16", lecNo: 16, lec: "16강", title: "AI 거버넌스", q: "신뢰를 증적과 통제로 남기는가", out: "규제 지도·의무 표 · 위험 기대손실표 · 권한·로그 설계서 · 사고 대응 플레이북" },
    { no: "17", lecNo: 17, lec: "17강", title: "AI 비용·인프라", q: "같은 호출을 더 싸고 안정적으로 돌리는가", out: "호출당 단가표 · 최적화 레버표 · 단위비용 대시보드 · 폴백·예산 규칙" },
    { no: "18", lecNo: 18, lec: "18강", title: "AI 팀 빌딩·조직", q: "사람과 에이전트가 규칙으로 움직이는가", out: "하이브리드 조직도 · RACI·승인 게이트표 · 온보딩 플레이북 · 품질 KPI·보상·채용 계획" },
    { no: "19", lecNo: 19, lec: "19강", title: "투자유치·글로벌", q: "지표와 증거로 라운드를 만드는가", out: "밸류에이션·지표 시트 · 투자 파이프라인·데이터룸 · 희석·텀시트 시뮬레이션 · 글로벌 진출 90일 플랜" },
    { no: "20", lecNo: 20, lec: "20강", title: "최종 캡스톤", q: "20강을 하나의 설계도와 90일로 묶는가", out: "최종 BM 아키텍처 9블록 · 90일 KPI 9종·게이트 3개 · 90일 로드맵·예산 3.0억 · 지속 개선 루프 플레이북" }
  ];

  function lcCardHtml(lec) {
    var p = loadProgress();
    var seen = countViewed(p, lec);
    var pct = lec.pages ? Math.round(seen / lec.pages * 100) : 0;
    var done = seen >= lec.pages;
    var wsFlag = wsHasContent(lec.id);
    return '<a class="lc-card tone-' + tone(lec.no) + (partOf(lec) >= 2 ? ' lc-card-p2' : '') + '" href="#' + lec.id + '" data-no="' + pad(lec.no) + '">' +
      '<div class="lc-top"><span class="lc-no">LECTURE ' + pad(lec.no) + ' · PART ' + partOf(lec) + '</span><span class="lc-dur">' + esc(lec.duration) + '</span></div>' +
      '<div class="lc-title">' + lec.cardTitle + '</div>' +
      '<div class="lc-tag">' + esc(lec.tag) + '</div>' +
      '<div class="lc-sub">' + esc(lec.subtitle) + '</div>' +
      '<div class="lc-out"><b>산출물</b>' + esc(lec.outcome) + '</div>' +
      '<div class="lc-prog"><div class="lc-bar"><i style="width:' + pct + '%"></i></div><span class="lc-pct' + (done ? ' done' : '') + '">' + (done ? '완료 · ' : '') + seen + ' / ' + lec.pages + '장</span></div>' +
      '<div class="lc-go"><span>' + (seen ? '이어서 보기' : '강의 보기') + ' <span class="arr">→</span></span>' + (wsFlag ? '<span class="ws-flag">✓ 워크시트 작성됨</span>' : '') + '</div>' +
    '</a>';
  }

  function renderHome() {
    var p = loadProgress();
    var seen = totalSeen(p);
    var pct = TOTAL_SLIDES ? Math.round(seen / TOTAL_SLIDES * 100) : 0;
    var last = p.last && byId[p.last.lecId] ? p.last : null;
    var lastLec = last ? byId[last.lecId] : null;
    var lastN = lastLec ? Math.max(1, Math.min(lastLec.pages, Number(last.slide) || 1)) : 1;
    var lastSlide = lastLec ? lastLec.slides[lastN - 1] : null;
    var primaryHref = lastLec ? "#" + lastLec.id + "-s" + pad(lastN) : "#lec1";
    var primaryLabel = lastLec ? "이어서 보기 · " + lastLec.label + " " + pad(lastN) + "장 →" : "1강부터 보기 →";

    var partSections = [1, 2, 3, 4].map(function (pn) {
      var st = partStats(pn);
      var cards = LECTURES.filter(function (l) { return partOf(l) === pn; }).map(lcCardHtml).join("");
      var meta = partMeta(pn);
      return '<div class="sec-head"><div><span class="sec-kicker">CURRICULUM · PART ' + pn + '</span><h2>Part ' + pn + ' — ' + st.from + '~' + st.to + '강 ' + meta.short + ' · 화이트 KAIST</h2></div>' +
        '<p>' + meta.desc.replace('{pages}', st.pages) + '</p></div>' +
      '<div class="lc-grid lc-grid-p' + pn + '">' + cards + '</div>';
    }).join("");
    var totalMin = Math.round(TOTAL_SEC / 60);
    var totalDur = fmtDurLong(TOTAL_SEC);
    var pkg = PACKAGE.map(function (it) {
      return '<a class="dl-item tone-' + tone(it.lecNo) + (it.no === "06" || it.no === "10" || it.no === "15" || it.no === "20" ? " dl-final" : "") + '" href="#lec' + it.lecNo + '">' +
        '<span class="dl-no">' + it.no + '</span>' +
        '<span class="dl-body"><span class="dl-lec">' + esc(it.lec) + '</span>' +
        '<span class="dl-title" style="display:block">' + esc(it.title) + '</span>' +
        '<span class="dl-q" style="display:block">' + esc(it.q) + '</span>' +
        '<span class="dl-out" style="display:block">' + esc(it.out) + '</span></span>' +
      '</a>';
    }).join("");
    var dlLead = PACKAGE.map(function (it) {
      return esc(it.lec) + ' <code>' + esc(it.title) + '</code>';
    }).join(' → ');

    return '' +
    '<section class="hero">' +
      '<div class="hero-copy">' +
        '<span class="eyebrow-pill"><span class="dot"></span>KAIST 창업원 최명재 교수입니다</span>' +
        '<h1>AI 에이전트로<br><span class="grad">비즈니스 모델 만들기</span></h1>' +
        '<p class="hero-sub">「AI 에이전트로 비즈니스 모델 만들기」 총 ' + LECTURES.length + '강. Part 1(1~6강 기초)에서 문제 정의부터 IR 한 장, 30일 실행 로드맵까지, Part 2(7~10강 심화)에서 JTBD·프롬프트·멀티 에이전트 편제·노코드 자동화까지, Part 3(11~15강 성장·수익화)에서 마케팅·세일즈·CS·지표 대시보드·가격과 계약까지, Part 4(16~20강 확장·거버넌스·완결)에서 보안·AI 비용·조직·투자유치·최종 캡스톤까지 — 화이트 KAIST 슬라이드 ' + TOTAL_SLIDES + '장과 아나운서 음성, 강의별 실습 워크시트.</p>' +
        '<div class="hero-chips"><span>총 ' + LECTURES.length + '강 · 약 ' + totalMin + '분 (' + fmtDurLong(TOTAL_SEC).split(' ').slice(0, 2).join(' ') + ')</span><span>슬라이드 ' + TOTAL_SLIDES + '장</span><span>아나운서 음성 ' + totalDur + '</span><span>실습 워크시트 ' + LECTURES.length + '개</span><span>강의자료 PDF ' + LECTURES.length + '종</span></div>' +
        '<div class="hero-cta">' +
          '<a class="btn btn-primary" href="' + primaryHref + '">' + primaryLabel + '</a>' +
          '<a class="btn" href="#materials">자료실 보기</a>' +
        '</div>' +
        '<div class="hero-progress">' +
          '<div class="hp-top"><span class="hp-label">학습 진도</span><span class="hp-val">' + pct + '%<small>' + seen + ' / ' + TOTAL_SLIDES + '장 확인</small></span></div>' +
          '<div class="hp-bar"><i style="width:' + pct + '%"></i></div>' +
          '<div class="hp-note">확인한 슬라이드 기준 · 이 브라우저에 저장' + (seen ? ' · <button type="button" class="sp-reset" data-act="reset-progress">기록 초기화</button>' : '') + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="hero-art" aria-hidden="true">' +
        '<div class="hero-glow"></div>' +
        '<div class="hero-stack">' +
          '<figure class="hs-card hs-1"><img src="assets/thumbs/lecture3/s01.webp?v=20lec1" alt="" loading="lazy"></figure>' +
          '<figure class="hs-card hs-2 hs-white"><img src="assets/thumbs/lecture11/s01.webp?v=20lec1" alt="" loading="lazy"></figure>' +
          '<figure class="hs-card hs-3"><img src="assets/thumbs/lecture1/s01.webp?v=20lec1" alt="" loading="lazy"></figure>' +
          '<span class="hs-badge b1"><b>' + LECTURES.length + '</b> LECTURES</span>' +
          '<span class="hs-badge b2"><b>' + TOTAL_SLIDES + '</b> SLIDES · ' + fmtMinClock(TOTAL_SEC) + '</span>' +
        '</div>' +
      '</div>' +
    '</section>' +

    (lastLec && lastSlide ?
      '<div class="resume-bar">' +
        '<div class="rb-left"><span class="rb-k">LAST POSITION · 지난번 멈춘 곳</span>' +
        '<span class="rb-t">' + esc(lastLec.label + " · " + pad(lastN) + "장 — " + lastSlide.title) + '<small>' + esc(lastLec.nav) + '</small></span></div>' +
        '<a class="btn btn-primary btn-sm" href="' + primaryHref + '">이어서 보기 →</a>' +
      '</div>' : '') +

    partSections +

    '<div class="sec-head"><div><span class="sec-kicker">WHAT YOU BUILD</span><h2>이 과정에서 완성하는 것</h2></div>' +
      '<p>Part 1에서 AI BM 패키지 5종을 거쳐 BM 원페이지와 30일 실행 로드맵을, Part 2에서 자동화 설계 트랙(JTBD → 프롬프트 → 편제도 → 자동화 설계서)을 완성합니다. Part 3에서 고객 획득부터 가격·계약까지 수익화 트랙(마케팅 → 세일즈 CRM → CS·리텐션 → 지표 대시보드 → 가격·B2B 계약)을, Part 4에서 보안·비용·조직·투자유치와 20강 최종 캡스톤 90일 실행 로드맵을 완성합니다.</p></div>' +
    '<p class="dl-lead">' + dlLead + '</p>' +
    '<div class="dl-grid">' + pkg + '</div>' +

    '<div class="sec-head"><div><span class="sec-kicker">SHORTCUTS</span><h2>바로가기</h2></div></div>' +
    '<div class="quick-grid">' +
      '<a class="quick-card tone-mint" href="' + primaryHref + '"><span class="qc-label">START</span><span class="qc-title">' + (lastLec ? '지난번 멈춘 곳부터 이어 보기' : '1강부터 차례로 보기') + '</span><span class="qc-desc">슬라이드 · 아나운서 음성 · 강의별 실습 워크시트</span></a>' +
      '<a class="quick-card tone-cyan" href="#materials"><span class="qc-label">MATERIALS</span><span class="qc-title">자료실 — 강의자료 PDF ' + LECTURES.length + '종 · 음성 MP3 ' + LECTURES.length + '종</span><span class="qc-desc">강의자료 PDF 보기·다운로드, 아나운서 음성 바로 듣기</span></a>' +
      '<a class="quick-card tone-gold" href="#lec20"><span class="qc-label">PART 4 FINAL</span><span class="qc-title">20강 — 최종 캡스톤: 20강 통합 설계 & 90일 실행 로드맵</span><span class="qc-desc">BM 아키텍처 9블록 · 90일 KPI 9종 · 게이트 3개 · 52주 개선 루프</span></a>' +
    '</div>';
  }

  /* ───────────────────────── 강의 뷰 HTML ───────────────────────── */
  function renderField(lec, f, value, owner) {
    var id = "ws-" + lec.id + "-" + f.id;
    var v = value == null ? "" : String(value);
    if (f.type === "textarea") {
      var label = f.label || "";
      return '<div class="ws-field wide">' +
        (label ? '<label for="' + id + '">' + esc(label) + '</label>' : '') +
        '<textarea class="ws-textarea" id="' + id + '" rows="' + (f.rows || 2) + '" data-ws-field="' + esc(f.id) + '" placeholder="' + esc(f.placeholder || "") + '" aria-label="' + esc(label || f.id) + '">' + esc(v) + '</textarea></div>';
    }
    if (f.type === "number") {
      return '<div class="ws-field">' +
        '<label for="' + id + '">' + esc(f.label || f.id) + '</label>' +
        '<div class="unit-wrap"><input class="ws-input" id="' + id + '" type="number" inputmode="decimal" min="0" step="any" data-ws-field="' + esc(f.id) + '" placeholder="' + esc(f.placeholder || "") + '" value="' + esc(v) + '"><span class="unit">' + esc(f.unit || "") + '</span></div></div>';
    }
    if (f.type === "owner") {
      var opts = ["에이전트", "함께", "내가 할 것"];
      var segs = opts.map(function (o) {
        return '<button type="button" data-owner="' + esc(o) + '" class="' + (owner === o ? "is-on" : "") + '" aria-pressed="' + (owner === o ? "true" : "false") + '">' + esc(o) + '</button>';
      }).join("");
      return '<div class="ws-field wide">' +
        '<label for="' + id + '">' + esc(f.label || f.id) + '<span class="lbl-hint">담당: 에이전트 / 함께 / 내가 할 것</span></label>' +
        '<div class="owner-row"><input class="ws-input" id="' + id + '" type="text" autocomplete="off" data-ws-field="' + esc(f.id) + '" placeholder="' + esc(f.placeholder || "") + '" value="' + esc(v) + '">' +
        '<div class="seg" role="group" data-owner-for="' + esc(f.id) + '" aria-label="' + esc((f.label || f.id) + " 담당 선택") + '">' + segs + '</div></div></div>';
    }
    /* text */
    return '<div class="ws-field">' +
      '<label for="' + id + '">' + esc(f.label || f.id) + '</label>' +
      '<input class="ws-input" id="' + id + '" type="text" autocomplete="off" data-ws-field="' + esc(f.id) + '" placeholder="' + esc(f.placeholder || "") + '" value="' + esc(v) + '"></div>';
  }

  function renderWorksheet(lec) {
    var ws = lec.worksheet;
    var saved = wsData(lec.id);
    var stepsHtml = ws.steps.map(function (st) {
      var fields = st.fields.map(function (f) {
        return renderField(lec, f, saved[f.id], saved[f.id + "__owner"]);
      }).join("");
      var calc = (ws.calc === "bep" && st.no === "03") ? '<div class="calc-panel" id="calc-panel" aria-live="polite"></div>' : "";
      return '<div class="ws-step">' +
        '<div class="ws-step-head"><span class="ws-no">STEP ' + esc(st.no) + '</span><h3>' + esc(st.title) + '</h3><p class="ws-hint">' + esc(st.hint) + '</p></div>' +
        '<div class="ws-fields">' + fields + '</div>' + calc +
      '</div>';
    }).join("");

    return '<section class="ws-sec tone-' + tone(lec.no) + (partOf(lec) >= 2 ? ' part2' : '') + '" id="ws-' + lec.id + '" aria-label="' + esc(lec.label) + ' 실습 워크시트">' +
      '<div class="ws-head">' +
        '<span class="eyebrow-pill"><span class="dot"></span>' + esc(ws.kicker) + '</span>' +
        '<h2>' + esc(ws.title) + '</h2>' +
        '<p class="ws-desc">' + esc(ws.desc) + '</p>' +
        '<p class="ws-tip"><b>TIP</b> · ' + esc(ws.tip) + '</p>' +
      '</div>' +
      '<div class="ws-toolbar">' +
        '<div class="ws-status" aria-live="polite">아직 입력된 내용이 없습니다.</div>' +
        '<div class="ws-btns">' +
          '<button type="button" class="btn btn-sm btn-primary" data-ws-act="copy">워크시트 복사</button>' +
          '<button type="button" class="btn btn-sm" data-ws-act="reset">초기화</button>' +
        '</div>' +
      '</div>' +
      '<div class="ws-form">' + stepsHtml + '</div>' +
      '<div class="ws-foot-note">' + esc(ws.prompt) + ' · 입력한 내용은 이 브라우저에만 자동 저장됩니다.</div>' +
    '</section>';
  }

  function renderLecture(lec) {
    var t = tone(lec.no);
    var pdf = lec.materials[0], audio = lec.materials[1];
    var idx = LECTURES.indexOf(lec);
    var prev = LECTURES[idx - 1], next = LECTURES[idx + 1];

    var chips = lec.slides.map(function (s) {
      return '<button type="button" class="chip" data-n="' + s.n + '" title="' + esc(pad(s.n) + '장 · ' + s.title) + '" aria-label="' + esc(pad(s.n) + '장 ' + s.title) + '">' + pad(s.n) + '</button>';
    }).join("");
    var ticks = lec.slides.slice(1).map(function (s) {
      return '<i style="left:' + Math.min(100, (s.start / lec.durationSec) * 100).toFixed(2) + '%"></i>';
    }).join("");
    var speeds = [1, 1.25, 1.5, 2].map(function (r) {
      return '<button type="button" data-rate="' + r + '">' + r + 'x</button>';
    }).join("");

    var takeaways = lec.takeaways.map(function (tk) {
      return '<div class="take-card tone-' + t + '">' +
        '<div class="tk-top"><span class="tk-no">' + esc(tk.no) + '</span><span class="tk-tag">' + esc(tk.tag) + '</span></div>' +
        '<div class="tk-title">' + esc(tk.title) + '</div>' +
        '<div class="tk-text">' + esc(tk.text) + '</div></div>';
    }).join("");
    var objectives = lec.objectives.map(function (o, i) {
      return '<li><span class="mk">' + pad(i + 1) + '</span><span>' + esc(o) + '</span></li>';
    }).join("");
    var keywords = lec.keywords.map(function (k) {
      return '<button type="button" class="kw-chip" data-kw="' + esc(k) + '">' + esc(k) + '</button>';
    }).join("");

    var navHtml = '<nav class="lec-nav" aria-label="강의 이동">' +
      (prev
        ? '<a class="ln-card tone-' + tone(prev.no) + '" href="#' + prev.id + '"><span class="ln-k">← 이전 강의</span><span class="ln-t">' + esc(prev.label + " · " + prev.title) + '</span><span class="ln-d">' + esc(prev.duration) + ' · ' + prev.pages + '장</span></a>'
        : '<a class="ln-card tone-mint home-link" href="#home"><span class="ln-k">⌂ 과정 개요</span><span class="ln-t">' + LECTURES.length + '강 커리큘럼 보기</span><span class="ln-d">진도와 산출물 한눈에</span></a>') +
      (next
        ? '<a class="ln-card next tone-' + tone(next.no) + '" href="#' + next.id + '"><span class="ln-k">다음 강의 →</span><span class="ln-t">' + esc(next.label + " · " + next.title) + '</span><span class="ln-d">' + esc(next.duration) + ' · ' + next.pages + '장</span></a>'
        : '<a class="ln-card next tone-gold" href="#materials"><span class="ln-k">완강 · 다음 걸음 →</span><span class="ln-t">강의자료 PDF · 음성 내려받기</span><span class="ln-d">자료실에서 ' + LECTURES.length + '강 전체 파일 받기</span></a>') +
    '</nav>';

    return '' +
    '<nav class="crumbs" aria-label="현재 위치"><a href="#home">과정 개요</a><span class="sep">/</span><a href="#' + lec.id + '">' + esc(lec.label) + '</a><span class="sep">/</span><span class="cur">강의 보기</span></nav>' +

    '<header class="lec-hero tone-' + t + (partOf(lec) >= 2 ? ' part2' : '') + '" data-no="' + pad(lec.no) + '">' +
      '<div class="lh-kick"><span class="eyebrow-pill"><span class="dot"></span>LECTURE ' + pad(lec.no) + ' · 총 ' + LECTURES.length + '강</span>' +
      '<span class="lh-tag lh-part">PART ' + partOf(lec) + ' · 화이트 KAIST</span>' +
      '<span class="lh-tag">KAIST 창업원 최명재 교수</span><span class="lh-tag">' + esc(lec.tag) + '</span></div>' +
      '<h1>' + esc(lec.title) + '</h1>' +
      '<p class="lec-sub">' + esc(lec.subtitle) + '</p>' +
      '<div class="lec-meta">' +
        '<span><i class="mk">◷</i>강의음성 <b>' + esc(lec.duration) + '</b></span>' +
        '<span><i class="mk">▦</i>슬라이드 <b>' + lec.pages + '장</b></span>' +
        '<span><i class="mk">♪</i>아나운서 목소리 최종본</span>' +
        '<span><i class="mk">✎</i><span class="ml-k">산출물</span> <b>' + esc(lec.outcome) + '</b></span>' +
      '</div>' +
      '<div class="lec-actions">' +
        '<button type="button" class="btn btn-primary" data-act="play-audio">▶ 강의음성 듣기</button>' +
        '<a class="btn" href="' + esc(pdf.href) + '" target="_blank" rel="noopener">PDF 열기</a>' +
        '<a class="btn" href="' + esc(pdf.href) + '" download="' + esc(pdf.download) + '">PDF 다운로드</a>' +
        '<button type="button" class="btn" data-act="jump-ws">실습 워크시트</button>' +
      '</div>' +
    '</header>' +

    '<section class="viewer tone-' + t + (partOf(lec) >= 2 ? ' part2' : '') + '" id="viewer" aria-label="' + esc(lec.label) + ' 슬라이드 뷰어">' +
      '<div class="viewer-top">' +
        '<div class="v-nav">' +
          '<button type="button" class="v-btn" data-v="prev" aria-label="이전 장">←</button>' +
          '<span class="v-count" aria-live="polite"><b id="v-cur">01</b><span>/ <span id="v-total">' + pad(lec.pages) + '</span></span></span>' +
          '<button type="button" class="v-btn" data-v="next" aria-label="다음 장">→</button>' +
        '</div>' +
        '<div class="v-title-wrap"><span class="v-eyebrow" id="v-eyebrow"></span><h2 class="v-title" id="v-title"></h2></div>' +
        '<div class="v-tools">' +
          '<button type="button" class="v-btn vt" data-v="grid">▦ <span class="vt-label">전체 장 보기</span></button>' +
          '<button type="button" class="v-btn vt" data-v="search">⌕ <span class="vt-label">검색</span></button>' +
        '</div>' +
      '</div>' +
      '<div class="stage">' +
        '<div class="stage-inner">' +
          '<div class="stage-frame" id="stage-frame">' +
            '<img id="slide-img" width="1440" height="810" alt="" decoding="async" draggable="false">' +
            '<button type="button" class="stage-arrow left" data-v="prev" aria-label="이전 장">←</button>' +
            '<button type="button" class="stage-arrow right" data-v="next" aria-label="다음 장">→</button>' +
          '</div>' +
          '<div class="match-bar" id="match-bar" hidden></div>' +
          '<div class="stage-caption"><span class="cap-num" id="v-capnum"></span><span class="cap-title" id="v-captitle"></span><span class="cap-lead" id="v-caplead"></span></div>' +
        '</div>' +
        '<div class="chips" id="chips" role="group" aria-label="슬라이드 선택">' + chips + '</div>' +
        '<div class="audio-bar" id="audio-bar">' +
          '<audio id="audio" preload="metadata" src="' + esc(audio.href) + '"></audio>' +
          '<button type="button" class="play-btn" id="play-btn" aria-label="강의음성 재생">' + ICON_PLAY + '</button>' +
          '<div class="audio-main">' +
            '<div class="audio-top"><span class="audio-name">♪ ' + esc(lec.label) + ' 강의음성 — ' + esc(audio.meta) + '</span><span class="audio-time"><b id="t-cur">00:00</b> / <span id="t-dur">' + fmtClock(lec.durationSec) + '</span></span></div>' +
            '<div class="seek-wrap"><div class="seek-ticks" aria-hidden="true">' + ticks + '</div><input class="seek" id="seek" type="range" min="0" max="' + lec.durationSec + '" step="0.05" value="0" aria-label="강의음성 재생 위치"></div>' +
          '</div>' +
          '<div class="speed-group" role="group" aria-label="재생 속도">' + speeds + '</div>' +
          '<label class="sync-toggle" title="재생 시간에 맞춰 슬라이드를 자동으로 넘기고, 장을 바꾸면 그 장의 시작 지점부터 재생합니다"><input type="checkbox" id="sync-toggle" checked><span class="switch" aria-hidden="true"></span><span class="sync-label">슬라이드 연동</span></label>' +
        '</div>' +
      '</div>' +
    '</section>' +

    '<section class="summary-sec" aria-label="강의 핵심 요약">' +
      '<div class="sec-head"><div><span class="sec-kicker">LECTURE SUMMARY</span><h2>' + esc(lec.label) + ' 핵심 요약</h2></div><p>' + esc(lec.tag) + '</p></div>' +
      '<p class="sum-lead">' + esc(lec.summary) + '</p>' +
      '<div class="take-grid">' + takeaways + '</div>' +
      '<div class="obj-key-grid">' +
        '<div class="ok-card"><div class="ok-title">학습 목표</div><ul class="obj-list">' + objectives + '</ul></div>' +
        '<div class="ok-card"><div class="ok-title">키워드</div><div class="kw-chips">' + keywords + '</div>' +
          '<p class="ws-tip" style="margin-top:12px">키워드를 누르면 ' + LECTURES.length + '강 전체에서 관련 장을 찾아 줍니다.</p></div>' +
      '</div>' +
    '</section>' +

    renderWorksheet(lec) +
    navHtml;
  }

  /* ───────────────────────── 자료실 ───────────────────────── */
  function renderMaterials() {
    var blocks = [];
    var prevPart = null;
    LECTURES.forEach(function (lec) {
      var t = tone(lec.no);
      var part = partOf(lec);
      if (part !== prevPart) {
        var st = partStats(part);
        blocks.push('<h2 class="mat-part">Part ' + part + ' — ' + st.from + '~' + st.to + '강 ' + partMeta(part).short + ' · 화이트 KAIST <small>' + st.pages + '장 · ' + fmtDurLong(st.sec) + '</small></h2>');
        prevPart = part;
      }
      var pdf = lec.materials[0], audio = lec.materials[1];
      blocks.push('<article class="mat-lec tone-' + t + '">' +
        '<div class="mat-lec-head"><span class="ml-label">LECTURE ' + pad(lec.no) + '</span><h2>' + esc(lec.label + ' · ' + lec.title) + '</h2><span class="ml-dur">' + lec.pages + '장 · ' + esc(lec.duration) + '</span></div>' +
        '<div class="mat-grid">' +
          '<div class="mat-card"><div class="mat-top"><span class="mat-ico">PDF</span><div><div class="mat-title">' + esc(pdf.title) + '</div><div class="mat-meta">' + esc(pdf.meta) + ' · ' + esc(pdf.note) + '</div></div></div>' +
            '<div class="mat-actions"><a class="btn btn-primary btn-sm" href="' + esc(pdf.href) + '" target="_blank" rel="noopener">PDF 열기</a><a class="btn btn-sm" href="' + esc(pdf.href) + '" download="' + esc(pdf.download) + '">PDF 다운로드</a></div></div>' +
          '<div class="mat-card"><div class="mat-top"><span class="mat-ico">MP3</span><div><div class="mat-title">' + esc(audio.title) + '</div><div class="mat-meta">' + esc(audio.meta) + ' · ' + esc(audio.note) + '</div></div></div>' +
            '<audio controls preload="none" src="' + esc(audio.href) + '"></audio>' +
            '<div class="mat-actions"><a class="btn btn-primary btn-sm" href="#' + lec.id + '">이 강의에서 듣기 →</a><a class="btn btn-sm" href="' + esc(audio.href) + '" download="' + esc(audio.download) + '">MP3 다운로드</a></div></div>' +
        '</div>' +
      '</article>');
    });
    blocks = blocks.join("");

    return '<nav class="crumbs" aria-label="현재 위치"><a href="#home">과정 개요</a><span class="sep">/</span><span class="cur">자료실</span></nav>' +
      '<header class="lec-hero tone-cyan" data-no="">' +
        '<div class="lh-kick"><span class="eyebrow-pill"><span class="dot"></span>MATERIALS · 자료실</span><span class="lh-tag">KAIST 창업원 최명재 교수</span><span class="lh-tag">PDF ' + LECTURES.length + '종 · MP3 ' + LECTURES.length + '종 · 슬라이드 ' + TOTAL_SLIDES + '장</span></div>' +
        '<h1>강의자료 PDF · 강의음성 MP3</h1>' +
        '<p class="lec-sub">1~' + LECTURES.length + '강 강의자료 PDF(슬라이드 ' + TOTAL_SLIDES + '장)와 아나운서 목소리 최종본 강의음성 MP3. 슬라이드 ' + TOTAL_SLIDES + '장은 뷰어에서 빠르게 넘겨 보도록 경량 WebP로도 제공합니다.</p>' +
      '</header>' +
      '<div style="height:18px"></div>' +
      blocks +
      '<p class="mat-note">※ 강의 영상(MP4, ' + LECTURES.length + '종)은 웹 포털 배포 용량을 고려해 포함하지 않았습니다. 슬라이드 ' + TOTAL_SLIDES + '장과 아나운서 음성으로 강의와 같은 내용을 학습할 수 있습니다.</p>';
  }

  /* ───────────────────────── 뷰어 (강의 뷰) ───────────────────────── */
  function findSlideAt(lec, t) {
    var slides = lec.slides;
    for (var i = 0; i < slides.length; i++) {
      if (t >= slides[i].start && t < slides[i].end) return slides[i].n;
    }
    return t < slides[0].start ? 1 : slides[slides.length - 1].n;
  }
  function assetVer(lec, n) { return "20lec1"; }
  function slideSrc(lec, n) { return "assets/slides/lecture" + lec.no + "/s" + pad(n) + ".webp?v=" + assetVer(lec, n); }
  function thumbSrc(lec, n) { return "assets/thumbs/lecture" + lec.no + "/s" + pad(n) + ".webp?v=" + assetVer(lec, n); }

  function teardownViewer() {
    if (viewer) {
      try { if (viewer.audio) viewer.audio.pause(); } catch (e) {}
      try { if (viewer.audio) { viewer.audio.removeAttribute("src"); viewer.audio.load(); } } catch (e) {}
    }
    viewer = null;
    clearTimeout(viewedTimer);
    document.body.classList.remove("modal-open");
    if (els.modalRoot) els.modalRoot.innerHTML = "";
  }

  function mountLecture(lec, requestedSlide, match) {
    var root = els.view;
    var audio = $("#audio", root);
    var rate = Number(readJSON(LS.rate, 1)) || 1;
    if ([1, 1.25, 1.5, 2].indexOf(rate) < 0) rate = 1;
    var syncPref = readJSON(LS.sync, true);

    viewer = {
      lec: lec,
      root: root,
      img: $("#slide-img", root),
      frame: $("#stage-frame", root),
      cur: $("#v-cur", root),
      eyebrow: $("#v-eyebrow", root),
      title: $("#v-title", root),
      capnum: $("#v-capnum", root),
      captitle: $("#v-captitle", root),
      caplead: $("#v-caplead", root),
      matchBar: $("#match-bar", root),
      chipEls: $$(".chip", root),
      prevBtns: $$('[data-v="prev"]', root),
      nextBtns: $$('[data-v="next"]', root),
      audio: audio,
      playBtn: $("#play-btn", root),
      seek: $("#seek", root),
      tCur: $("#t-cur", root),
      tDur: $("#t-dur", root),
      speedBtns: $$(".speed-group button", root),
      syncToggle: $("#sync-toggle", root),
      dur: lec.durationSec,
      seeking: false,
      pendingSeek: null,
      syncOn: syncPref !== false,
      rate: rate
    };

    /* controls refs for fps */
    viewer.playBtn.innerHTML = ICON_PLAY;
    viewer.audio.playbackRate = rate;
    viewer.audio.defaultPlaybackRate = rate;
    viewer.syncToggle.checked = viewer.syncOn;
    viewer.speedBtns.forEach(function (b) { b.classList.toggle("is-on", Number(b.getAttribute("data-rate")) === rate); });

    wireViewer(lec);
    wireWorksheet(lec);
    showSlide(lec, requestedSlide || 1, { fromRoute: true, match: match, initial: true });
  }

  function wireViewer(lec) {
    var v = viewer;
    var root = v.root;

    /* play / pause */
    v.playBtn.addEventListener("click", function () {
      if (v.audio.paused) {
        var p = v.audio.play();
        if (p && p.catch) p.catch(function () { toast("음성을 재생할 수 없습니다. 재생 버튼을 다시 눌러 주세요."); });
      } else {
        v.audio.pause();
      }
    });
    v.audio.addEventListener("play", function () { v.playBtn.innerHTML = ICON_PAUSE; v.playBtn.setAttribute("aria-label", "강의음성 일시정지"); });
    v.audio.addEventListener("pause", function () { v.playBtn.innerHTML = ICON_PLAY; v.playBtn.setAttribute("aria-label", "강의음성 재생"); });
    v.audio.addEventListener("ended", function () { v.playBtn.innerHTML = ICON_PLAY; v.playBtn.setAttribute("aria-label", "강의음성 다시 듣기"); });
    v.audio.addEventListener("waiting", function () { v.playBtn.classList.add("is-loading"); });
    v.audio.addEventListener("playing", function () { v.playBtn.classList.remove("is-loading"); });
    v.audio.addEventListener("canplay", function () { v.playBtn.classList.remove("is-loading"); });
    v.audio.addEventListener("error", function () { v.playBtn.classList.remove("is-loading"); toast("음성 파일을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요."); });
    v.audio.addEventListener("loadedmetadata", function () {
      if (isFinite(v.audio.duration) && v.audio.duration > 0) {
        v.dur = v.audio.duration;
        v.seek.max = v.audio.duration;
        v.tDur.textContent = fmtClock(v.audio.duration);
      }
      if (v.pendingSeek != null) {
        var t = v.pendingSeek; v.pendingSeek = null;
        try { v.audio.currentTime = t; } catch (e) {}
      }
    });
    v.audio.addEventListener("timeupdate", function () {
      var t = v.audio.currentTime || 0;
      paintSeek(v, t);
      if (v.syncOn && !v.audio.paused && !v.seeking) {
        var n = findSlideAt(lec, t);
        if (n !== state.slide) showSlide(lec, n, { fromAudio: true });
      }
    });

    /* seek bar */
    v.seek.addEventListener("pointerdown", function () { v.seeking = true; });
    v.seek.addEventListener("input", function () {
      var t = Number(v.seek.value) || 0;
      paintSeek(v, t);
      if (v.syncOn) {
        var n = findSlideAt(lec, t);
        if (n !== state.slide) showSlide(lec, n, { fromAudio: true });
      }
      if (Math.abs((v.audio.currentTime || 0) - t) > 0.2) { try { v.audio.currentTime = t; } catch (e) {} }
    });
    v.seek.addEventListener("change", function () {
      v.seeking = false;
      var t = Number(v.seek.value) || 0;
      try { v.audio.currentTime = t; } catch (e) {}
    });

    /* speed */
    v.speedBtns.forEach(function (b) {
      b.addEventListener("click", function () {
        var r = Number(b.getAttribute("data-rate")) || 1;
        v.rate = r;
        v.audio.playbackRate = r;
        v.audio.defaultPlaybackRate = r;
        writeJSON(LS.rate, r);
        v.speedBtns.forEach(function (x) { x.classList.toggle("is-on", x === b); });
        toast("재생 속도 " + r + "x");
      });
    });

    /* slide sync toggle */
    v.syncToggle.addEventListener("change", function () {
      v.syncOn = v.syncToggle.checked;
      writeJSON(LS.sync, v.syncOn);
      if (v.syncOn) {
        var s = lec.slides[state.slide - 1];
        if (s) seekAudioTo(v, s.start);
        if (!v.audio.paused) {
          var n = findSlideAt(lec, v.audio.currentTime || 0);
          if (n !== state.slide) showSlide(lec, n, { fromAudio: true });
        }
      }
      toast(v.syncOn ? "슬라이드 연동 켜짐 — 장을 바꾸면 그 장부터 재생합니다" : "슬라이드 연동 꺼짐 — 음성만 이어서 재생합니다");
    });

    /* touch swipe on stage */
    var tx = 0, ty = 0, tracking = false;
    v.frame.addEventListener("touchstart", function (e) {
      if (e.touches.length !== 1) { tracking = false; return; }
      tx = e.touches[0].clientX; ty = e.touches[0].clientY; tracking = true;
    }, { passive: true });
    v.frame.addEventListener("touchend", function (e) {
      if (!tracking) return;
      tracking = false;
      var t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      var dx = t.clientX - tx, dy = t.clientY - ty;
      if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        goSlide(lec, state.slide + (dx < 0 ? 1 : -1));
      }
    }, { passive: true });
  }

  function paintSeek(v, t) {
    var dur = v.dur || v.lec.durationSec;
    var pct = Math.max(0, Math.min(100, (t / dur) * 100));
    if (v.seek) {
      if (!v.seeking) v.seek.value = t;
      v.seek.style.setProperty("--pct", pct.toFixed(2) + "%");
    }
    if (v.tCur) v.tCur.textContent = fmtClock(t);
  }
  function seekAudioTo(v, t) {
    if (!v || !v.audio) return;
    var dur = (v.dur || v.lec.durationSec) || 0;
    t = Math.max(0, Math.min(Math.max(0, dur - 0.05), t));
    if (v.audio.readyState >= 1) { try { v.audio.currentTime = t; } catch (e) {} }
    else { v.pendingSeek = t; }
    paintSeek(v, t);
  }

  function showSlide(lec, n, opts) {
    opts = opts || {};
    if (!viewer || viewer.lec.id !== lec.id) return;
    n = Math.max(1, Math.min(lec.pages, Number(n) || 1));
    state.slide = n;
    var s = lec.slides[n - 1];
    var v = viewer;

    if (!opts.fromRoute) setHashSilently("#" + lec.id + "-s" + pad(n));

    /* image */
    var src = slideSrc(lec, n);
    if (v.img.getAttribute("data-src") !== src) {
      v.img.setAttribute("data-src", src);
      v.img.classList.remove("is-loaded");
      v.frame.classList.add("is-loading");
      var pre = new Image();
      pre.onload = function () {
        if (v.img.getAttribute("data-src") !== src) return;
        v.img.src = src;
        v.img.alt = lec.label + " " + pad(n) + "장 — " + s.title;
        var done = function () { v.img.classList.add("is-loaded"); v.frame.classList.remove("is-loading"); };
        if (v.img.decode) { v.img.decode().then(done).catch(done); } else { done(); }
      };
      pre.onerror = function () {
        if (v.img.getAttribute("data-src") !== src) return;
        v.frame.classList.remove("is-loading");
        toast("슬라이드 이미지를 불러오지 못했습니다. 새로고침해 주세요.");
      };
      pre.src = src;
    }

    /* labels */
    v.cur.textContent = pad(n);
    v.eyebrow.textContent = s.eyebrow || "";
    v.title.textContent = s.title;
    v.title.setAttribute("title", s.title);
    v.capnum.textContent = pad(n) + " / " + pad(lec.pages);
    v.captitle.textContent = s.title;
    v.caplead.textContent = s.lead || "";
    v.caplead.setAttribute("title", s.lead || "");

    /* chips */
    v.chipEls.forEach(function (c) {
      var on = Number(c.getAttribute("data-n")) === n;
      c.classList.toggle("is-active", on);
      if (on) c.setAttribute("aria-current", "true"); else c.removeAttribute("aria-current");
    });

    /* prev / next buttons */
    v.prevBtns.forEach(function (b) { b.disabled = n <= 1; });
    v.nextBtns.forEach(function (b) { b.disabled = n >= lec.pages; });

    /* match bar (search jump) */
    if (opts.match && opts.match.terms && opts.match.terms.length) showMatchBar(lec, s, opts.match.terms);
    else hideMatchBar();

    /* preload neighbours */
    [n - 1, n + 1].forEach(function (k) {
      if (k >= 1 && k <= lec.pages) { var im = new Image(); im.src = slideSrc(lec, k); }
    });

    /* audio sync when navigating by hand (not by audio) */
    if (!opts.fromAudio && v.syncOn) seekAudioTo(v, s.start);

    /* progress */
    setLast(lec, n);
    clearTimeout(viewedTimer);
    viewedTimer = setTimeout(function () {
      if (viewer && viewer.lec.id === lec.id && state.slide === n) {
        markViewed(lec, n);
        var chip = v.chipEls[n - 1];
        if (chip) chip.classList.add("is-seen");
        refreshSideProgress();
      }
    }, 450);
  }

  function goSlide(lec, n) {
    if (!viewer) return;
    n = Math.max(1, Math.min(lec.pages, n));
    if (n === state.slide) return;
    showSlide(lec, n);
  }

  function setHashSilently(hash) {
    if (location.hash === hash) return;
    try { history.replaceState(null, "", hash); } catch (e) { location.hash = hash; }
  }

  /* ── 검색 일치 바 ── */
  function showMatchBar(lec, slide, terms) {
    var v = viewer;
    if (!v || !v.matchBar) return;
    v.matchBar.innerHTML = '<span class="mb-k">검색 일치</span><span class="mb-tx">' + makeSnippet(slide.text || slide.title, terms) + '</span><button type="button" data-match-close aria-label="검색 일치 닫기">×</button>';
    v.matchBar.hidden = false;
  }
  function hideMatchBar() {
    if (viewer && viewer.matchBar) { viewer.matchBar.hidden = true; viewer.matchBar.innerHTML = ""; }
  }

  /* ── 전체 장 보기 모달 ── */
  function openGrid(lec) {
    if (!els.modalRoot) return;
    var p = loadProgress();
    var seen = seenOf(p, lec);
    var items = lec.slides.map(function (s) {
      var on = s.n === state.slide;
      return '<button type="button" class="gitem' + (on ? " is-active" : "") + '" data-gn="' + s.n + '" aria-label="' + esc(pad(s.n) + "장 " + s.title) + '">' +
        '<span class="gthumb"><img src="' + thumbSrc(lec, s.n) + '" alt="" loading="lazy" decoding="async"></span>' +
        '<span class="gmeta"><b>' + pad(s.n) + '</b><span>' + esc(s.title) + '</span></span>' +
        (seen[s.n] ? '<span class="gseen">✓ 확인함</span>' : '') +
      '</button>';
    }).join("");
    els.modalRoot.innerHTML = '<div class="modal-root" id="grid-modal">' +
      '<div class="modal-backdrop" data-modal-close></div>' +
      '<div class="modal-panel tone-' + tone(lec.no) + '" role="dialog" aria-modal="true" aria-labelledby="grid-title">' +
        '<div class="modal-head"><div><span class="eyebrow-pill"><span class="dot"></span>' + esc(lec.label) + ' · ' + lec.pages + ' SLIDES</span><h2 id="grid-title">' + esc(lec.label) + ' 전체 장 보기</h2></div>' +
        '<button type="button" class="modal-close" data-modal-close aria-label="전체 장 보기 닫기">✕</button></div>' +
        '<div class="modal-grid">' + items + '</div>' +
      '</div></div>';
    document.body.classList.add("modal-open");
    var closeBtn = els.modalRoot.querySelector(".modal-close");
    if (closeBtn) closeBtn.focus();
  }
  function closeGrid() {
    if (!els.modalRoot) return;
    els.modalRoot.innerHTML = "";
    document.body.classList.remove("modal-open");
    var gridBtn = viewer ? viewer.root.querySelector('[data-v="grid"]') : null;
    if (gridBtn) gridBtn.focus();
  }
  function gridOpen() { return !!(els.modalRoot && els.modalRoot.querySelector("#grid-modal")); }

  /* ───────────────────────── 워크시트 ───────────────────────── */
  function autoGrow(el) {
    if (!el) return;
    el.style.height = "auto";
    var h = el.scrollHeight;
    if (h > 0) el.style.height = Math.min(420, Math.max(58, h + 2)) + "px";
  }
  function setWsStatus(el, txt, saved) {
    if (!el) return;
    el.textContent = txt;
    el.classList.toggle("is-saved", !!saved);
  }
  function readWsFromDom(root) {
    var data = {};
    $$("[data-ws-field]", root).forEach(function (el) {
      data[el.getAttribute("data-ws-field")] = el.value;
    });
    $$(".seg", root).forEach(function (seg) {
      var k = seg.getAttribute("data-owner-for");
      var on = seg.querySelector(".is-on");
      data[k + "__owner"] = on ? on.getAttribute("data-owner") : "";
    });
    return data;
  }
  function calcValues(data) {
    function num(k) {
      var v = String(data[k] == null ? "" : data[k]).trim();
      if (v === "") return null;
      var n = Number(v);
      return isFinite(n) && n >= 0 ? n : null;
    }
    var pA = num("priceA"), pB = num("priceB"), vc = num("variableCost"), fc = num("fixedCost");
    if (pA == null && pB == null) return null;
    var parts = [];
    [["A", pA], ["B", pB]].forEach(function (pair) {
      var name = pair[0], p = pair[1];
      if (p == null || vc == null) return;
      var c = p - vc;
      if (c <= 0) { parts.push(name + ": 공헌이익 없음(가격 ≤ 변동비)"); return; }
      var ratio = Math.round(c / p * 100);
      var s = name + ": 공헌이익 " + trimNum(c) + "만원(" + ratio + "%)";
      if (fc != null) s += ", 손익분기점 " + Math.ceil(fc / c) + "곳";
      parts.push(s);
    });
    return parts.length ? parts.join(" / ") : null;
  }
  function trimNum(n) {
    var r = Math.round(n * 100) / 100;
    return String(r).replace(/\.0+$/, "");
  }
  function updateCalc(root) {
    var panel = root.querySelector(".calc-panel");
    if (!panel) return;
    var data = readWsFromDom(root);
    function num(k) {
      var v = String(data[k] == null ? "" : data[k]).trim();
      if (v === "") return null;
      var n = Number(v);
      return isFinite(n) && n >= 0 ? n : null;
    }
    var pA = num("priceA"), pB = num("priceB"), vc = num("variableCost"), fc = num("fixedCost");
    function card(name, price) {
      if (price == null && vc == null) {
        return '<div class="calc-card"><div class="cc-head"><span class="cc-name">' + name + '</span><span class="cc-price">—</span></div><div class="cc-row"><span>가격과 변동비를 입력하면 계산됩니다.</span></div></div>';
      }
      var priceTx = price == null ? "—" : trimNum(price) + "만 원";
      if (price == null || vc == null) {
        return '<div class="calc-card"><div class="cc-head"><span class="cc-name">' + name + '</span><span class="cc-price">' + priceTx + '</span></div><div class="cc-row"><span>' + (price == null ? "가격을" : "변동비를") + ' 입력하면 공헌이익과 손익분기점이 계산됩니다.</span></div></div>';
      }
      var c = price - vc;
      if (c <= 0) {
        return '<div class="calc-card"><div class="cc-head"><span class="cc-name">' + name + '</span><span class="cc-price">' + priceTx + '</span></div><div class="cc-big"><b>—</b><span>공헌이익 없음</span></div><div class="cc-row"><span>가격이 변동비(' + trimNum(vc) + '만 원)보다 낮거나 같습니다.</span></div></div>';
      }
      var ratio = Math.round(c / price * 100);
      var bepTx = fc == null ? "월 고정비를 입력하면 계산됩니다" : Math.ceil(fc / c) + "곳";
      return '<div class="calc-card"><div class="cc-head"><span class="cc-name">' + name + ' · 고객 1곳당</span><span class="cc-price">' + priceTx + '</span></div>' +
        '<div class="cc-big"><b>' + trimNum(c) + '만 원</b><span>공헌이익 · 이익률 ' + ratio + '%</span></div>' +
        '<div class="cc-row"><span>손익분기점' + (fc != null ? ' (월 고정비 ' + trimNum(fc) + '만 원)' : '') + '</span><b>' + bepTx + '</b></div></div>';
    }
    panel.innerHTML = card("가격안 A", pA) + card("가격안 B", pB) +
      '<div class="calc-note">공헌이익 = 가격 − 고객 1곳당 변동비 · 손익분기점 = 월 고정비 ÷ 공헌이익 (올림). 숫자보다 가정이 먼저입니다 — 가정이 바뀌면 결론도 바뀝니다.</div>';
  }

  function wireWorksheet(lec) {
    var root = document.getElementById("ws-" + lec.id);
    if (!root) return;
    var statusEl = root.querySelector(".ws-status");
    var saved = wsData(lec.id);
    var hasSaved = wsDomHasContent(saved);

    if (hasSaved) {
      var when = saved._updatedAt ? new Date(saved._updatedAt) : null;
      setWsStatus(statusEl, "저장된 내용을 불러왔습니다" + (when && !isNaN(when.getTime()) ? " · 마지막 저장 " + pad(when.getHours()) + ":" + pad(when.getMinutes()) + " · 이 브라우저에 저장" : ""), true);
    } else {
      setWsStatus(statusEl, "아직 입력된 내용이 없습니다.", false);
    }
    $$(".ws-textarea", root).forEach(function (t) { if (t.value) autoGrow(t); });
    if (lec.worksheet.calc === "bep") updateCalc(root);

    var saveTimer = null;
    function saveNow() {
      var data = readWsFromDom(root);
      var all = loadWsAll();
      if (!wsDomHasContent(data)) {
        delete all[lec.id];
        wsSaveAll(all);
        setWsStatus(statusEl, "아직 입력된 내용이 없습니다.", false);
        return;
      }
      var now = new Date();
      data._updatedAt = now.toISOString();
      all[lec.id] = data;
      wsSaveAll(all);
      setWsStatus(statusEl, "자동 저장됨 · " + pad(now.getHours()) + ":" + pad(now.getMinutes()) + ":" + pad(now.getSeconds()) + " (이 브라우저에 저장)", true);
    }
    function scheduleSave() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 260); }

    root.addEventListener("input", function (e) {
      var t = e.target;
      if (!t || !t.matches || !t.matches("[data-ws-field]")) return;
      if (t.tagName === "TEXTAREA") autoGrow(t);
      if (lec.worksheet.calc === "bep") updateCalc(root);
      scheduleSave();
    });
    root.addEventListener("change", function (e) {
      var t = e.target;
      if (t && t.matches && t.matches("[data-ws-field]")) scheduleSave();
    });
    root.addEventListener("click", function (e) {
      var segBtn = e.target.closest(".seg button");
      if (segBtn) {
        var seg = segBtn.parentNode;
        $$("button", seg).forEach(function (b) { b.classList.remove("is-on"); b.setAttribute("aria-pressed", "false"); });
        segBtn.classList.add("is-on");
        segBtn.setAttribute("aria-pressed", "true");
        scheduleSave();
        return;
      }
      var actEl = e.target.closest("[data-ws-act]");
      if (!actEl) return;
      var act = actEl.getAttribute("data-ws-act");
      if (act === "copy") {
        saveNow();
        var txt = buildWsText(lec, readWsFromDom(root));
        copyText(txt).then(function () {
          toast("워크시트를 클립보드에 복사했습니다.");
        }).catch(function () {
          toast("복사에 실패했습니다. 내용을 직접 선택해 복사해 주세요.");
        });
      } else if (act === "reset") {
        if (!window.confirm("「" + lec.worksheet.title + "」에 입력한 내용을 모두 지울까요? 이 동작은 되돌릴 수 없습니다.")) return;
        var all = loadWsAll();
        delete all[lec.id];
        wsSaveAll(all);
        $$("[data-ws-field]", root).forEach(function (el) {
          el.value = "";
          if (el.tagName === "TEXTAREA") el.style.height = "";
        });
        $$(".seg button", root).forEach(function (b) { b.classList.remove("is-on"); b.setAttribute("aria-pressed", "false"); });
        setWsStatus(statusEl, "내용을 지웠습니다. 새로 시작해 보세요.", false);
        if (lec.worksheet.calc === "bep") updateCalc(root);
        toast("워크시트를 초기화했습니다.");
      }
    });
  }

  function copyText(txt) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(txt);
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement("textarea");
        ta.value = txt; ta.setAttribute("readonly", "");
        ta.style.position = "fixed"; ta.style.top = "-1000px"; ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand("copy");
        document.body.removeChild(ta);
        if (ok) resolve(); else reject(new Error("copy failed"));
      } catch (e) { reject(e); }
    });
  }

  function buildWsText(lec, data) {
    var d = new Date();
    var day = d.getFullYear() + "." + pad(d.getMonth() + 1) + "." + pad(d.getDate());
    var lines = [];
    lines.push("[" + lec.label + "] " + lec.worksheet.title);
    lines.push("AI 에이전트로 비즈니스 모델 만들기 · KAIST 창업원 최명재 교수");
    lines.push("작성일: " + day);
    lines.push("");
    lec.worksheet.steps.forEach(function (st) {
      lines.push("STEP " + st.no + ". " + st.title);
      st.fields.forEach(function (f) {
        var val = String(data[f.id] == null ? "" : data[f.id]).trim();
        if (f.type === "owner") {
          var ow = data[f.id + "__owner"] || "";
          lines.push("- " + (f.label || f.id) + ": " + (val || "(비움)") + (ow ? "  / 담당: " + ow : ""));
        } else if (f.type === "number") {
          lines.push("- " + (f.label || f.id) + ": " + (val ? val + "만원" : "(비움)"));
        } else if (f.type === "text") {
          lines.push("- " + (f.label || f.id) + ": " + (val || "(비움)"));
        } else {
          lines.push("- " + (f.label || st.title) + ": " + (val || "(비움)"));
        }
      });
      lines.push("");
    });
    if (lec.worksheet.calc === "bep") {
      var cv = calcValues(data);
      if (cv) lines.push("자동 계산 · " + cv);
    }
    lines.push(lec.worksheet.prompt || "");
    return lines.join("\n").trim() + "\n";
  }

  /* ───────────────────────── 라우터 ───────────────────────── */
  function parseHash() {
    var h = "";
    try { h = decodeURIComponent(String(location.hash || "").replace(/^#/, "")); } catch (e) { h = ""; }
    if (!h || h === "home") return { view: "home", key: "home" };
    var m = h.match(/^lec(\d{1,2})(?:-s(\d{1,2}))?$/);
    if (m && byId["lec" + m[1]]) {
      return { view: "lecture", key: "lec" + m[1], lec: byId["lec" + m[1]], slide: m[2] ? Number(m[2]) : null };
    }
    if (h === "materials") return { view: "materials", key: "materials" };
    return { view: "home", key: "home" };
  }

  function resetProgress() {
    if (!window.confirm("학습 진도(확인한 슬라이드와 마지막 위치)를 초기화할까요?\n워크시트에 적은 내용은 그대로 남습니다.")) return;
    try { localStorage.removeItem(LS.progress); } catch (e) {}
    renderSidebarAll();
    applyRoute();
    toast("학습 진도를 초기화했습니다.");
  }

  function applyRoute() {
    var r = parseHash();
    hideSearchPanel();
    if (gridOpen()) { els.modalRoot.innerHTML = ""; document.body.classList.remove("modal-open"); }
    updateNav(r.key);
    setCrumb(r.view === "lecture" ? r.lec : null);

    if (r.view === "lecture") {
      var lec = r.lec;
      var match = null;
      if (searchPending && searchPending.lecId === lec.id) { match = searchPending; searchPending = null; }
      var slideN = match ? match.n : (r.slide || 1);
      var same = (state.view === "lecture" && state.lecId === lec.id && viewer && viewer.lec.id === lec.id);

      if (same) {
        if (r.slide || match) {
          showSlide(lec, slideN, { fromRoute: true, match: match });
          if (match) ensureStageVisible();
        } else {
          if (state.slide !== 1) showSlide(lec, 1, { fromRoute: true });
          window.scrollTo({ top: 0, behavior: "instant" });
        }
        return;
      }

      teardownViewer();
      state.view = "lecture"; state.lecId = lec.id; state.slide = Math.max(1, Math.min(lec.pages, slideN));
      els.view.innerHTML = renderLecture(lec);
      els.view.setAttribute("data-view", "lecture");
      document.title = lec.label + " · " + lec.title + " | AI 에이전트로 비즈니스 모델 만들기";
      mountLecture(lec, state.slide, match);
      renderSidebarAll();
      window.scrollTo({ top: 0, behavior: "instant" });
      if (match) ensureStageVisible();
      return;
    }

    teardownViewer();
    searchPending = null;
    if (r.view === "materials") {
      state.view = "materials"; state.lecId = null;
      els.view.innerHTML = renderMaterials();
      els.view.setAttribute("data-view", "materials");
      document.title = "자료실 · 강의자료 PDF · 강의음성 MP3 | KAIST 창업원 최명재 교수";
    } else {
      state.view = "home"; state.lecId = null;
      els.view.innerHTML = renderHome();
      els.view.setAttribute("data-view", "home");
      document.title = "AI 에이전트로 비즈니스 모델 만들기 · " + LECTURES.length + "강 강의 포털 | KAIST 창업원 최명재 교수";
    }
    renderSidebarAll();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function ensureStageVisible() {
    if (!viewer) return;
    var frame = viewer.frame;
    var r = frame.getBoundingClientRect();
    var head = document.getElementById("top-wrap");
    var hh = head ? head.getBoundingClientRect().height : 0;
    if (r.top < hh + 6 || r.bottom > window.innerHeight - 40) {
      frame.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  /* ───────────────────────── 초기화 ───────────────────────── */
  function init() {
    els.view = document.getElementById("view");
    els.sideLectures = document.getElementById("side-lectures");
    els.sideProgress = document.getElementById("side-progress");
    els.topCrumb = document.getElementById("top-crumb");
    els.modalRoot = document.getElementById("modal-root");
    searchInput = document.getElementById("search-input");
    searchPanel = document.getElementById("search-panel");
    searchClear = document.getElementById("search-clear");

    buildIndex();
    renderSidebarAll();

    /* theme */
    var themeBtn = document.getElementById("theme-toggle");
    if (themeBtn) themeBtn.addEventListener("click", function () {
      var cur = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
      applyTheme(cur === "light" ? "dark" : "light");
    });
    applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");

    /* search */
    searchInput.addEventListener("input", renderSearchPanel);
    searchInput.addEventListener("focus", function () { if (!searchInput.value.trim()) renderSearchPanel(); else if (searchPanel.hidden) renderSearchPanel(); });
    searchInput.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { hideSearchPanel(); searchInput.blur(); return; }
      if (e.key === "Enter") {
        var first = searchPanel.querySelector(".sr-item");
        if (first) { e.preventDefault(); first.click(); }
        return;
      }
      if (e.key === "ArrowDown") {
        var f = searchPanel.querySelector(".sr-item");
        if (f) { e.preventDefault(); f.focus(); }
      }
    });
    searchClear.addEventListener("click", function () {
      searchInput.value = "";
      searchClear.hidden = true;
      searchInput.focus();
      renderSearchPanel();
    });
    searchPanel.addEventListener("click", function (e) {
      var item = e.target.closest(".sr-item");
      if (item) { openSearchResult(item.getAttribute("data-lec"), Number(item.getAttribute("data-n"))); return; }
      var chip = e.target.closest(".sr-chip");
      if (chip) {
        searchInput.value = chip.getAttribute("data-q") || chip.textContent;
        searchInput.focus();
        renderSearchPanel();
      }
    });
    searchPanel.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { hideSearchPanel(); searchInput.focus(); return; }
      var active = document.activeElement;
      if (!active || !active.classList.contains("sr-item")) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        var nx = active.nextElementSibling;
        if (nx && nx.classList.contains("sr-item")) nx.focus();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        var pv = active.previousElementSibling;
        if (pv && pv.classList.contains("sr-item")) pv.focus(); else searchInput.focus();
      }
    });
    document.addEventListener("click", function (e) {
      if (e.target.closest && !e.target.closest("#search-root") && !e.target.closest(".kw-chip")) hideSearchPanel();
    });

    /* 본문 클릭: 뷰어 조작 · 키워드 칩 · 강의 히어로 버튼 · 진도 초기화 */
    els.view.addEventListener("click", function (e) {
      var kw = e.target.closest(".kw-chip");
      if (kw) {
        searchInput.value = kw.getAttribute("data-kw") || kw.textContent;
        renderSearchPanel();
        searchInput.focus();
        return;
      }
      var actEl = e.target.closest("[data-act]");
      if (actEl) {
        var a = actEl.getAttribute("data-act");
        if (a === "reset-progress") { resetProgress(); return; }
        if (viewer && a === "play-audio") {
          var viewerEl = document.getElementById("viewer");
          if (viewerEl && viewerEl.scrollIntoView) viewerEl.scrollIntoView({ behavior: "smooth", block: "start" });
          if (viewer.audio.paused) {
            var pr = viewer.audio.play();
            if (pr && pr.catch) pr.catch(function () { toast("음성을 재생할 수 없습니다. 재생 버튼을 다시 눌러 주세요."); });
          }
          return;
        }
        if (viewer && a === "jump-ws") {
          var wsEl = document.getElementById("ws-" + viewer.lec.id);
          if (wsEl) wsEl.scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }
      }
      if (!viewer) return;
      var lec = viewer.lec;
      var vbtn = e.target.closest("[data-v]");
      if (vbtn) {
        var act = vbtn.getAttribute("data-v");
        if (act === "prev") goSlide(lec, state.slide - 1);
        else if (act === "next") goSlide(lec, state.slide + 1);
        else if (act === "grid") openGrid(lec);
        else if (act === "search") { searchInput.focus(); renderSearchPanel(); }
        return;
      }
      var chip = e.target.closest(".chip");
      if (chip) { goSlide(lec, Number(chip.getAttribute("data-n"))); return; }
      var mc = e.target.closest("[data-match-close]");
      if (mc) { hideMatchBar(); return; }
    });

    /* modal (전체 장 보기) */
    els.modalRoot.addEventListener("click", function (e) {
      if (!viewer) return;
      if (e.target.closest("[data-modal-close]")) { closeGrid(); return; }
      var gi = e.target.closest("[data-gn]");
      if (gi) {
        var n = Number(gi.getAttribute("data-gn"));
        closeGrid();
        goSlide(viewer.lec, n);
        ensureStageVisible();
      }
    });

    /* 사이드바: 학습 기록 초기화 */
    document.addEventListener("click", function (e) {
      if (e.target && e.target.id === "sp-reset") resetProgress();
    });

    /* keyboard */
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (gridOpen()) { closeGrid(); return; }
        if (searchPanel && !searchPanel.hidden) { hideSearchPanel(); return; }
      }
      if (state.view !== "lecture" || !viewer) return;
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      var t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      if (searchPanel && !searchPanel.hidden) return;
      if (gridOpen()) return;
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      var lec = viewer.lec;
      var cur = state.slide;
      if ((e.key === "ArrowLeft" && cur <= 1) || (e.key === "ArrowRight" && cur >= lec.pages)) { e.preventDefault(); return; }
      e.preventDefault();
      goSlide(lec, cur + (e.key === "ArrowRight" ? 1 : -1));
      ensureStageVisible();
    });

    window.addEventListener("pointerup", function () { if (viewer) viewer.seeking = false; });

    window.addEventListener("hashchange", applyRoute);
    applyRoute();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
