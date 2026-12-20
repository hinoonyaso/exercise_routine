(function () {
  "use strict";
  const D = window.DATA;
  const EX = Object.fromEntries(D.exercises.map(e => [e.id, e]));
  const $ = (s, el = document) => el.querySelector(s);
  const app = $("#app");
  const DOW = ["일", "월", "화", "수", "목", "금", "토"];
  const ORDER = [1, 2, 3, 4, 5, 6, 0];
  const CAT = {
    push: { n: "밀기", c: "var(--push)" }, pull: { n: "당기기", c: "var(--pull)" }, legs: { n: "하체", c: "var(--legs)" },
    core: { n: "코어", c: "var(--core)" }, skill: { n: "스킬", c: "var(--skill)" }, cardio: { n: "심폐", c: "var(--cardio-c)" },
    mobility: { n: "가동성·스트레칭", c: "var(--mob)" }
  };
  const TAG = { strength: "근력", hypertrophy: "근비대", endurance: "근지구력", cardio: "심폐", mobility: "가동성", rest: "휴식" };
  const HOLDS = new Set(["plank", "side_plank", "hollow_hold", "dead_hang", "tuck_l_sit", "l_sit", "frog_stand", "wall_handstand", "planche_lean", "wall_walk"]);
  const UNI = new Set(["split_squat", "bulgarian_split_squat", "shrimp_squat", "pistol_squat", "single_leg_bridge", "sl_rdl", "archer_pushup", "archer_table_row", "archer_pullup"]);
  const CT = D.contractions, CTOF = {};
  Object.entries(CT).forEach(([k, c]) => c.ids.forEach(id => { CTOF[id] = k; }));
  const ctOf = id => CTOF[id] || "ton";
  const evOf = id => D.evidence[id] || D.evidenceDefault[EX[id].cat];
  const evChip = id => { const t = D.tiers[evOf(id)[0]]; return `<span class="chip ev ev-${t.name}" title="근거 등급 ${t.name}: ${t.desc}">근거 ${t.name}</span>`; };
  const ctChip = (id, long) => { const c = CT[ctOf(id)]; return `<span class="chip" title="${c.en}"><span class="dot" style="--c:${c.color}"></span>${c.name}${long ? " · " + c.short : ""}</span>`; };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- storage (안전하게) ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem("cal_" + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("cal_" + k, JSON.stringify(v)); } catch (e) { } }
  };
  const DEFAULT_LV = { push_h: 2, push_v: 0, dip: 0, pull_h: 1, pull_v: 0, squat: 1, hinge: 1, core: 1, handstand: 0 };
  const S = {
    lv: Object.assign({}, DEFAULT_LV, store.get("lv", {})),
    plan: store.get("plan", "six"),
    bar: store.get("bar", false),
    done: store.get("done", {}),
    logs: store.get("logs", [])
  };
  const save = k => store.set(k, S[k]);

  /* ---------- helpers ---------- */
  const lvBar = n => `<span class="lvl" title="난이도 ${n}/5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? "f" : ""}"></i>`).join("")}</span>`;
  const catChip = c => `<span class="chip"><span class="dot" style="--c:${CAT[c].c}"></span>${CAT[c].n}</span>`;
  const PH = window.PHOTOS || {};
  const fig = (id, cls = "") => window.Anim && Anim.has(id) ? `<div class="figbox ${cls}" data-fig="${id}"></div>` : "";
  function mountFigs(root = app) {
    if (!window.Anim) return;
    root.querySelectorAll("[data-fig]").forEach((el, i) => { if (!el.__anim) Anim.mount(el, el.dataset.fig, { offset: i * 137 }); });
  }
  const exLink = id => `<button class="linkish nm" data-ex="${id}">${esc(EX[id] ? EX[id].name : id)}</button>`;
  const todayKey = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };

  function ladderIdx(p, shift = 0) {
    const L = D.ladders[p];
    return Math.max(0, Math.min(L.ids.length - 1, (S.lv[p] || 0) + shift));
  }
  function goalDose(id, goal) {
    const hold = HOLDS.has(id), uni = UNI.has(id) ? " · 한쪽" : "";
    if (goal === "strength") return hold ? "4 × 10–20초" : "4 × 3–6회" + uni;
    if (goal === "hypertrophy") return hold ? "3 × 30–45초" : "3–4 × 8–15회" + uni;
    if (goal === "endurance") return "40초" + (uni ? " (좌우 20초씩)" : "");
    return "";
  }
  /* 루틴 항목 → {id, name, dose, note} */
  function resolve(it) {
    if (it.p) {
      if (it.p === "pull_v" && !S.bar) {
        const id = D.ladders.pull_h.ids[ladderIdx("pull_h", -1)];
        return { id, dose: goalDose(id, it.goal), note: "철봉 없음 → 한 단계 쉬운 로우로 당기기 볼륨 추가", p: "pull_h" };
      }
      const id = D.ladders[it.p].ids[ladderIdx(it.p, it.shift || 0)];
      return { id, dose: goalDose(id, it.goal), note: D.ladders[it.p].name + (it.shift ? " · 한 단계 쉽게" : ""), p: it.p };
    }
    if (it.ladder) {
      const id = D.ladders[it.ladder].ids[ladderIdx(it.ladder)];
      return { id, dose: it.dose, note: D.ladders[it.ladder].name, p: it.ladder };
    }
    if (it.id) return { id: it.id, dose: it.dose || EX[it.id].dose || "" };
    return { text: it.text, dose: it.dose };
  }
  function blockItems(b) {
    if (b.type === "warmup") return D.warmup;
    if (b.type === "cooldown") return D.cooldown;
    if (b.type === "flow") return D.mobilityFlows[b.flow].items;
    return b.items;
  }
  const plan = () => D.plans[S.plan];
  const dayOf = dow => plan().days.find(d => d.dow === dow);

  /* ---------- router ---------- */
  const routes = { today: renderToday, week: renderWeek, library: renderLibrary, ladders: renderLadders, mobility: renderMobility, guide: renderGuide, timer: renderTimer, sync: renderSync };
  let viewDow = new Date().getDay();
  function route() {
    const h = (location.hash || "#today").slice(1).split("/");
    const r = routes[h[0]] ? h[0] : "today";
    if (r !== "timer") stopTimer();
    const dg = document.getElementById("exDialog"); if (dg && dg.open && h[0] !== "ex") dg.close();
    document.querySelectorAll("#tabs a").forEach(a => a.classList.toggle("on", a.dataset.r === r));
    const on = $("#tabs a.on"); if (on && on.scrollIntoView) on.scrollIntoView({ inline: "nearest", block: "nearest" });
    routes[r](h[1]);
    if (h[0] === "ex" && h[1]) openEx(h[1]);
  }
  window.addEventListener("hashchange", () => { route(); window.scrollTo(0, 0); });

  /* ---------- 오늘 ---------- */
  function renderToday() {
    const realDow = new Date().getDay();
    const day = dayOf(viewDow);
    const dk = todayKey() + "|" + S.plan + "|" + viewDow;
    const done = S.done[dk] || {};
    let total = 0, n = 0;
    const blocksHtml = day.blocks.map((b, bi) => {
      const rows = blockItems(b).map((it, ii) => {
        const r = resolve(it), key = bi + "." + ii;
        total++; if (done[key]) n++;
        const name = r.id ? exLink(r.id) : `<span class="nm">${esc(r.text)}</span>`;
        const ck = r.id ? ctOf(r.id) : null;
        if (ck && ck !== "ton" && ck !== "dyn" && ck !== "stat") r.note = (r.note ? r.note + " · " : "") + CT[ck].name;
        return `<div class="item ${done[key] ? "done" : ""}" data-key="${key}">
          <button class="check" aria-label="완료 체크">✓</button>
          ${r.id ? `<button class="thumb" data-ex="${r.id}" aria-label="동작 보기">${fig(r.id, "sm")}</button>` : ""}
          <div>${name}${r.note ? `<div class="sub">${esc(r.note)}</div>` : ""}</div>
          <div class="dose">${esc(r.dose || "")}</div></div>`;
      }).join("");
      return `<section class="block"><h3>${esc(b.name)}</h3>${rows}</section>`;
    }).join("");
    const pct = total ? Math.round(n / total * 100) : 0;
    const g = D.goals[day.tag];
    app.innerHTML = `
      <div class="hero">
        <div class="sp">
          <div class="row"><span class="chip"><span class="dot" style="--c:var(--${day.tag})"></span>${TAG[day.tag]}</span>
          <span class="chip">약 ${day.min}분</span><span class="chip">${esc(plan().name)}</span></div>
          <h1>${viewDow === realDow ? "오늘" : DOW[viewDow] + "요일"} · ${esc(day.title)}</h1>
          ${g ? `<p class="lead">${esc(g.note)}</p>` : `<p class="lead">회복도 훈련입니다. 잠을 충분히 자고, 가볍게 움직이세요.</p>`}
        </div>
      </div>
      <div class="daypick">${ORDER.map(d => { const dd = dayOf(d); return `<button data-dow="${d}" class="${d === viewDow ? "on" : ""} ${d === realDow ? "today" : ""}">${DOW[d]}<span class="dot" style="--c:var(--${dd.tag})"></span></button>`; }).join("")}</div>
      <div class="card" style="margin-bottom:16px">
        <div class="row"><b>진행도</b><span class="sp"></span><span class="muted small">${n} / ${total}</span>
          <button class="btn sm" id="resetDay">초기화</button></div>
        <div class="progress"><i style="width:${pct}%"></i></div>
      </div>
      ${blocksHtml}
      <div class="note">동작 이름을 누르면 방법·포인트·흔한 실수가 나옵니다. 너무 쉽거나 어려우면 <a href="#ladders">진행 단계</a>에서 내 단계를 바꾸세요 — 루틴이 자동으로 바뀝니다.</div>`;
    app.querySelectorAll(".daypick button").forEach(b => b.onclick = () => { viewDow = +b.dataset.dow; renderToday(); });
    app.querySelectorAll(".item .check").forEach(b => b.onclick = () => {
      const key = b.parentElement.dataset.key;
      const cur = S.done[dk] || {}; cur[key] = !cur[key]; S.done[dk] = cur;
      pruneDone(); save("done"); renderToday();
    });
    $("#resetDay").onclick = () => { delete S.done[dk]; save("done"); renderToday(); };
    mountFigs();
  }
  function pruneDone() {
    const keys = Object.keys(S.done).sort();
    while (keys.length > 60) delete S.done[keys.shift()];
  }

  /* ---------- 주간 ---------- */
  function renderWeek() {
    app.innerHTML = `
      <h1>주간 루틴</h1>
      <p class="lead">${esc(plan().desc)}. 표시된 동작은 <a href="#ladders">진행 단계</a>에서 고른 내 단계에 맞춰 자동으로 바뀝니다.</p>
      <div class="row" style="margin-bottom:16px">
        <div class="seg" id="planSeg">${Object.entries(D.plans).map(([k, p]) => `<button data-k="${k}" class="${S.plan === k ? "on" : ""}">${esc(p.name)}</button>`).join("")}</div>
        <label class="row small" style="gap:6px"><input type="checkbox" id="barChk" ${S.bar ? "checked" : ""}> 문틀 철봉 있음</label>
      </div>
      <div class="grid g3">${ORDER.map(d => {
        const day = dayOf(d);
        const main = day.blocks.filter(b => !b.type).flatMap(b => b.items).map(resolve);
        const flows = day.blocks.filter(b => b.type === "flow").map(b => "가동성: " + D.mobilityFlows[b.flow].name);
        return `<div class="card wk" style="--c:var(--${day.tag})">
          <div class="row"><b>${DOW[d]}요일</b><span class="sp"></span><span class="chip">${TAG[day.tag]}</span></div>
          <h3 style="margin-top:6px">${esc(day.title)}</h3>
          <div class="sub">약 ${day.min}분</div>
          <ul>${main.map(r => `<li>${r.id ? exLink(r.id) : esc(r.text)} <span class="muted small">${esc(r.dose || "")}</span></li>`).join("")}
          ${flows.map(f => `<li>${esc(f)}</li>`).join("")}</ul>
          <div style="margin-top:10px"><button class="btn sm" data-go="${d}">이 날 루틴 열기 →</button></div>
        </div>`;
      }).join("")}</div>
      <h2>한 세션의 흐름</h2>
      <div class="grid g3">
        <div class="card"><h3>1. 워밍업 8–10분</h3><p class="small muted">관절 → 체온 → 손목 → 패턴 연습. 칼리스데닉스는 손목·어깨 부담이 커서 생략하면 안 됩니다.</p></div>
        <div class="card"><h3>2. 스킬 → 근력 → 볼륨</h3><p class="small muted">기술(물구나무)은 가장 신선할 때, 무거운 근력 동작 다음, 고반복·보조는 마지막.</p></div>
        <div class="card"><h3>3. 쿨다운 5분</h3><p class="small muted">그날 쓴 부위 위주로 정적 스트레칭 + 느린 호흡.</p></div>
      </div>`;
    app.querySelectorAll("#planSeg button").forEach(b => b.onclick = () => { S.plan = b.dataset.k; save("plan"); renderWeek(); });
    $("#barChk").onchange = e => { S.bar = e.target.checked; save("bar"); renderWeek(); };
    app.querySelectorAll("[data-go]").forEach(b => b.onclick = () => { viewDow = +b.dataset.go; location.hash = "#today"; });
  }

  /* ---------- 운동 사전 ---------- */
  let libCat = "all", libQ = "", libLv = 0, libCt = "all", libEv = "all";
  function renderLibrary() {
    app.innerHTML = `
      <h1>운동 사전</h1>
      <p class="lead">집에서 장비 없이(의자·식탁·수건·문 정도) 할 수 있는 ${D.exercises.length}가지 동작. 눌러서 자세히 보기.</p>
      <div class="row" style="margin-bottom:10px">
        <input type="search" id="q" placeholder="동작 이름 검색 (예: 푸시업, hollow)" value="${esc(libQ)}" style="flex:1;min-width:200px">
        <select id="evSel"><option value="all">모든 근거 등급</option>${["S", "A", "B"].map(t => `<option value="${t}" ${libEv === t ? "selected" : ""}>근거 ${t}${t === "S" ? " (논문 직접 확인)" : ""}</option>`).join("")}</select>
        <select id="lvSel"><option value="0">모든 난이도</option>${[1, 2, 3, 4, 5].map(i => `<option value="${i}" ${libLv === i ? "selected" : ""}>난이도 ${i}</option>`).join("")}</select>
      </div>
      <div class="seg" id="ctSeg" style="margin-bottom:8px">
        <button data-t="all" class="${libCt === "all" ? "on" : ""}">모든 수축 방식</button>
        ${Object.entries(CT).map(([k, c]) => `<button data-t="${k}" class="${libCt === k ? "on" : ""}">${c.name}</button>`).join("")}
      </div>
      <div class="seg" id="catSeg" style="margin-bottom:16px">
        <button data-c="all" class="${libCat === "all" ? "on" : ""}">전체</button>
        ${Object.entries(CAT).map(([k, v]) => `<button data-c="${k}" class="${libCat === k ? "on" : ""}">${v.n}</button>`).join("")}
      </div>
      <div class="grid g3" id="exGrid"></div>`;
    const draw = () => {
      const q = libQ.trim().toLowerCase();
      const list = D.exercises.filter(e => (libCat === "all" || e.cat === libCat) && (!libLv || e.level === libLv) && (libCt === "all" || ctOf(e.id) === libCt) && (libEv === "all" || evOf(e.id)[0] === libEv) &&
        (!q || (e.name + e.en + e.muscles).toLowerCase().includes(q)));
      $("#exGrid").innerHTML = list.length ? list.map(e => `
        <div class="card ex" data-ex="${e.id}" tabindex="0" role="button">
          ${fig(e.id)}
          <div class="row">${evChip(e.id)}${catChip(e.cat)}${ctChip(e.id)}${PH[e.id] ? `<span class="chip" title="실제 사진 있음">📷</span>` : ""}<span class="sp"></span>${lvBar(e.level)}</div>
          <h3 style="margin:4px 0 0">${esc(e.name)}</h3>
          <div class="sub">${esc(e.en)} · ${esc(e.muscles)}</div>
        </div>`).join("") : `<p class="muted">찾는 동작이 없어요.</p>`;
      mountFigs();
    };
    draw();
    $("#q").oninput = e => { libQ = e.target.value; draw(); };
    $("#lvSel").onchange = e => { libLv = +e.target.value; draw(); };
    $("#evSel").onchange = e => { libEv = e.target.value; draw(); };
    app.querySelectorAll("#catSeg button").forEach(b => b.onclick = () => { libCat = b.dataset.c; renderLibrary(); });
    app.querySelectorAll("#ctSeg button").forEach(b => b.onclick = () => { libCt = b.dataset.t; renderLibrary(); });
  }

  /* ---------- 진행 단계 ---------- */
  function renderLadders() {
    app.innerHTML = `
      <h1>진행 단계 · 내 단계 설정</h1>
      <p class="lead">칼리스데닉스는 무게 대신 <b>동작 난이도</b>를 올립니다. 각 패턴에서 지금 할 수 있는 단계를 고르면 주간 루틴이 그 동작으로 바뀝니다.</p>
      <div class="note" style="margin-bottom:8px"><b>올리는 규칙 (더블 프로그레션)</b> — 근력: 모든 세트를 6회로 채우면, 근비대: 모든 세트를 15회로 채우면 다음 단계로. 다음 단계에서 3회도 안 되면 두 단계를 섞어 하세요(예: 어려운 동작 3회 + 쉬운 동작으로 마무리).</div>
      ${Object.entries(D.ladders).map(([k, L]) => {
        const cur = S.lv[k] || 0;
        return `<h2>${esc(L.name)}</h2>
        <p class="small muted" style="margin-top:-6px">레벨 테스트: ${esc(L.test)}</p>
        <div class="ladder">${L.ids.map((id, i) => `
          <div class="step ${i === cur ? "cur" : i < cur ? "past" : ""}">
            <span class="n">${i + 1}단계${i === cur ? " · 현재" : ""}</span>
            <button class="thumb wide" data-ex="${id}" aria-label="동작 보기">${fig(id)}</button>
            ${exLink(id)}
            <span class="sub">${esc(EX[id].muscles)}</span>
            <span class="sp"></span>
            ${i === cur ? `<span class="chip" style="align-self:flex-start">✓ 내 단계</span>` : `<button class="btn sm" data-set="${k}:${i}" style="align-self:flex-start">이걸로 설정</button>`}
          </div>`).join("")}</div>`;
      }).join("")}
      <div class="row" style="margin-top:20px"><button class="btn" id="lvReset">단계 초기값으로</button></div>`;
    app.querySelectorAll("[data-set]").forEach(b => b.onclick = () => {
      const [k, i] = b.dataset.set.split(":"); S.lv[k] = +i; save("lv");
      const y = window.scrollY; renderLadders(); window.scrollTo(0, y);
    });
    $("#lvReset").onclick = () => { S.lv = Object.assign({}, DEFAULT_LV); save("lv"); renderLadders(); };
    mountFigs();
    app.querySelectorAll(".ladder").forEach(l => { const c = l.querySelector(".cur"); if (c) l.scrollLeft = Math.max(0, c.offsetLeft - 24); });
  }

  /* ---------- 가동성 ---------- */
  function flowCard(title, desc, items) {
    return `<div class="card"><h3>${esc(title)}</h3>${desc ? `<p class="small muted" style="margin:0 0 8px">${esc(desc)}</p>` : ""}
      ${items.map(it => `<div class="item" style="padding:7px 12px"><button class="thumb" data-ex="${it.id}" aria-label="동작 보기">${fig(it.id, "sm")}</button>${exLink(it.id)}<span class="dose">${esc(it.dose)}</span></div>`).join("")}</div>`;
  }
  function renderMobility() {
    const g = D.goals.mobility;
    app.innerHTML = `
      <h1>가동성 & 스트레칭</h1>
      <p class="lead">${esc(g.note)} 강도는 “${esc(g.effort)}”.</p>
      <div class="grid g2">${D.mobilityFlows.map(f => flowCard(f.name, f.desc, f.items)).join("")}</div>
      <h2>운동 전 · 후</h2>
      <div class="grid g2">${flowCard("워밍업 (모든 근력·서킷 날)", "동적 위주, 8–10분", D.warmup)}${flowCard("쿨다운", "정적 위주, 5분", D.cooldown)}</div>
      <h2>칼리스데닉스 목표별로 필요한 가동성</h2>
      <div class="grid g3">
        <div class="card"><h3>물구나무</h3><p class="small muted">어깨 굴곡(팔을 귀 옆까지) · 손목 신전</p>${["towel_dislocate", "wall_slide", "lat_stretch", "wrist_prep"].map(exLink).join("<br>")}</div>
        <div class="card"><h3>L-싯 · 압축</h3><p class="small muted">햄스트링 · 고관절 굴곡 힘</p>${["pike_fold", "pancake", "hamstring_floss"].map(exLink).join("<br>")}</div>
        <div class="card"><h3>피스톨 · 깊은 스쿼트</h3><p class="small muted">발목 배측굴곡 · 고관절</p>${["knee_to_wall", "deep_squat_hold", "hip_9090", "couch_stretch"].map(exLink).join("<br>")}</div>
        <div class="card"><h3>딥스 · 플란체</h3><p class="small muted">어깨 신전 · 가슴 · 손목</p>${["doorway_chest", "sphinx", "wrist_prep"].map(exLink).join("<br>")}</div>
      </div>`;
    mountFigs();
  }

  /* ---------- 원칙 · 기록 ---------- */
  const TESTS = [
    { k: "pushup", n: "푸시업 최대 (회)" }, { k: "row", n: "현재 단계 로우 최대 (회)" }, { k: "squat", n: "에어 스쿼트 60초 (회)" },
    { k: "hollow", n: "할로우 홀드 (초)" }, { k: "hs", n: "벽 물구나무 (초)" }, { k: "burpee", n: "버피 3분 (회)" }, { k: "fold", n: "파이크 폴드 손끝 위치 (cm, 발끝=0)" }
  ];
  function renderGuide() {
    app.innerHTML = `
      <h1>원칙 · 기록</h1>
      <p class="lead">다섯 가지 능력을 같이 키우려면 <b>날마다 목표를 나눠서</b> 하는 게 핵심입니다. 같은 동작도 반복수·휴식·속도에 따라 다른 능력이 자랍니다.</p>
      <div class="grid g3">${Object.values(D.goals).map(g => `
        <div class="card goal" style="--c:${g.color}"><h3>${esc(g.name)}</h3>
        <dl><dt>세트</dt><dd>${esc(g.sets)}</dd><dt>반복</dt><dd>${esc(g.reps)}</dd><dt>휴식</dt><dd>${esc(g.rest)}</dd><dt>강도</dt><dd>${esc(g.effort)}</dd></dl>
        <p class="small muted" style="margin:10px 0 0">${esc(g.note)}</p></div>`).join("")}</div>

      <h2>논문으로 정리한 핵심 원칙</h2>
      <p class="small muted" style="margin-top:-6px">각 동작에는 근거 등급이 붙어 있어요. <b class="ev-S-t">S</b> ${esc(D.tiers.S.desc)} · <b class="ev-A-t">A</b> ${esc(D.tiers.A.desc)} · <b class="ev-B-t">B</b> ${esc(D.tiers.B.desc)}. 운동 사전에서 등급별로 걸러볼 수 있습니다.</p>
      <div class="grid g2">
        ${[["근비대는 '무게'보다 '실패 근처'", "schoenfeld2017", "맨몸운동도 근육 키우기에 충분합니다. 단, 최대 근력은 무거울수록 유리하니 근력 날에는 3–6회만 가능한 어려운 단계를 씁니다."],
           ["푸시업 = 벤치프레스", "calatayud2015", "자극을 맞추면 근력 증가가 비슷합니다. 단계(진행 사다리)를 올려 부하를 맞추세요."],
           ["늘어난 구간이 중요", "wolf2023", "가동범위 끝까지, 특히 근육이 늘어난 지점에서 멈추기(디피싯 푸시업, 머리 위 삼두, 깊은 카프 레이즈)."],
           ["부상 예방 2대장", "vandyk2019", "노르딕 햄스트링(부상 ~절반 감소)과 코펜하겐 플랭크(사타구니 문제 41% 감소)를 금요일 보조 블록에 넣었습니다."],
           ["심폐는 4×4가 효율적", "helgerud2007", "주 1회 노르웨이 4×4로 최대산소섭취량을, 나머지는 대화 가능한 Zone2로 기본기를 쌓습니다."],
           ["월싯은 혈압에 최고", "edwards2023", "월싯 같은 등척성 운동이 운동 유형 중 혈압을 가장 많이 낮췄습니다 (보통 2분 × 4세트, 주 3회)."],
           ["스트레칭은 따로 해야 함", "alizadeh2023", "맨몸 근력운동만으로는 가동범위가 유의하게 늘지 않았습니다. 그래서 가동성 시간을 따로 둡니다."],
           ["운동 전 정적 스트레칭은 짧게", "behm2016", "근육당 60초 미만이면 괜찮지만, 길게 하면 근력이 떨어집니다. 운동 전엔 동적, 운동 후 정적."],
           ["허리 운동은 맥길 Big 3", "mcgill2009", "윗몸일으키기·슈퍼맨 대신 컬업·사이드 플랭크·버드독. 허리 압박은 적고 안정성은 높습니다."]
          ].map(([h, rk, body]) => { const r = D.refs[rk]; return `<div class="card"><h3>${esc(h)}</h3><p class="small" style="margin:4px 0 8px">${esc(body)}</p><p class="small muted" style="margin:0">📄 ${esc(r.t)}<br><a href="${r.url}" target="_blank" rel="noopener">${esc(r.c)}</a></p></div>`; }).join("")}
      </div>
      <details class="card" style="margin-top:12px"><summary><b>참고 문헌 전체 (${Object.keys(D.refs).length}편)</b></summary>
        <ol class="small" style="margin:10px 0 0;padding-left:20px">${Object.values(D.refs).map(r => `<li style="margin:6px 0">${esc(r.t)} — <a href="${r.url}" target="_blank" rel="noopener">${esc(r.c)}</a></li>`).join("")}</ol>
        <p class="small muted">빠진 동작: 슈퍼맨 홀드(허리 압박이 커서 버드독으로 대체), 가상 줄넘기, 목 스트레칭(목표와 관련 낮음).</p>
      </details>

      <h2>수축 방식 — 등척성 · 등장성 · 신장성</h2>
      <p class="small muted" style="margin-top:-6px">근육이 힘을 내는 방식. 같은 동작도 방식을 바꾸면 키워지는 능력이 달라집니다. 운동 사전에서 방식별로 걸러볼 수 있어요.</p>
      <div class="card" style="overflow-x:auto"><table>
        <thead><tr><th>방식</th><th>근육 길이</th><th>예시 (푸시업 기준)</th><th>이 사이트의 동작</th></tr></thead>
        <tbody>
          <tr><td><b>등척성</b> <span class="muted">Isometric</span></td><td>변하지 않음</td><td>가슴을 바닥 가까이 둔 채 멈춰 버티기</td><td>플랭크, 할로우, L-싯, 물구나무, 매달리기</td></tr>
          <tr><td><b>등장성</b> <span class="muted">Isotonic</span></td><td>변함</td><td>일반적인 푸시업 반복</td><td>대부분의 반복 동작</td></tr>
          <tr><td>└ 단축성 <span class="muted">Concentric</span></td><td>짧아짐</td><td>밀어 올리는 구간</td><td>모든 반복의 '올리기'</td></tr>
          <tr><td>└ 신장성 <span class="muted">Eccentric</span></td><td>늘어남</td><td>천천히 내려가는 구간</td><td>네거티브 풀업, 노르딕 컬, 물구나무 푸시업 네거티브</td></tr>
          <tr><td><b>등속성</b> <span class="muted">Isokinetic</span></td><td>변함 (속도 일정)</td><td>—</td><td>전용 기계가 필요해 맨몸운동에는 없음</td></tr>
          <tr><td><b>플라이오메트릭</b> <span class="muted">Plyometric</span></td><td>늘었다가 즉시 짧아짐</td><td>박수 푸시업</td><td>점프 스쿼트, 버피, 스케이터 홉</td></tr>
        </tbody></table></div>
      <div class="grid g3" style="margin-top:14px">${Object.values(CT).map(c => `
        <div class="card goal" style="--c:${c.color}"><h3>${esc(c.name)} <span class="muted small">${esc(c.en)}</span></h3>
        <p class="small" style="margin:6px 0">${esc(c.desc)}</p><p class="small muted" style="margin:0"><b>언제:</b> ${esc(c.use)}</p></div>`).join("")}</div>
      <div class="note" style="margin-top:14px"><b>템포로 수축 방식 섞기</b> — 템포 3-1-1은 "내리기(신장성) 3초 · 바닥에서 멈춤(등척성) 1초 · 올리기(단축성) 1초"라는 뜻입니다. 근비대 날에 이 템포를 쓰면 한 번의 반복에 세 가지 방식이 모두 들어갑니다. 새 동작이 1회도 안 되면 <b>신장성(네거티브) → 등척성(가장 힘든 지점에서 버티기) → 완전한 반복</b> 순서로 익히세요.</div>

      <h2>작지만 중요한 보조 운동</h2>
      <p class="small muted" style="margin-top:-6px">큰 동작(푸시업·로우·스쿼트)만 하면 종아리, 엉덩이 옆, 어깨 뒤, 정강이 같은 작은 근육이 뒤처져 부상으로 이어지기 쉽습니다. 근력·근비대 날 끝의 '보조' 블록에서 2–3개씩 돌아가며 합니다.</p>
      <div class="grid g3">${D.accessories.map(a => `<div class="card row" style="flex-wrap:nowrap;align-items:flex-start">
        <button class="thumb" data-ex="${a.id}" aria-label="동작 보기">${fig(a.id, "sm")}</button>
        <div>${exLink(a.id)}<div class="sub">${esc(a.why)}</div><div class="sub">${esc(EX[a.id].dose || "")}</div></div></div>`).join("")}</div>

      <h2>꼭 지킬 6가지</h2>
      <div class="grid g2">
        <div class="card"><h3>1. 자세가 반복수보다 먼저</h3><p class="small muted">가동범위 끝까지, 몸은 일직선. 자세가 무너진 반복은 세지 않습니다.</p></div>
        <div class="card"><h3>2. 점진적 과부하</h3><p class="small muted">매주 1회라도 더, 1초라도 더 길게, 또는 더 어려운 단계로. 기록해야 늘어납니다.</p></div>
        <div class="card"><h3>3. 같은 부위 48시간 회복</h3><p class="small muted">근력·근비대 날 사이에 심폐·가동성 날을 끼운 이유입니다.</p></div>
        <div class="card"><h3>4. 6–8주마다 디로드 1주</h3><p class="small muted">세트 수를 절반으로. 관절·힘줄은 근육보다 늦게 적응합니다.</p></div>
        <div class="card"><h3>5. 심폐는 80:20</h3><p class="small muted">유산소의 대부분은 Zone2(대화 가능), 일부만 HIIT. 심박계가 있으면 대략 (220−나이)×0.6~0.7.</p></div>
        <div class="card"><h3>6. 잠 · 단백질</h3><p class="small muted">7시간 이상 수면, 매 끼니 단백질. 근비대는 운동보다 회복에서 일어납니다.</p></div>
      </div>

      <h2>4주마다 기록 테스트</h2>
      <p class="small muted" style="margin-top:-6px">충분히 쉰 날 워밍업 후 측정. 이 브라우저에 저장됩니다.</p>
      <form class="card" id="logForm">
        <div class="row" style="align-items:flex-end">
          <label class="field">날짜<input type="date" name="date" value="${todayKey()}" style="width:160px"></label>
          ${TESTS.map(t => `<label class="field">${esc(t.n)}<input type="number" name="${t.k}" step="any"></label>`).join("")}
          <button class="btn pri" type="submit">기록 저장</button>
        </div>
      </form>
      <div class="card" style="margin-top:12px;overflow-x:auto">${S.logs.length ? `<table>
        <thead><tr><th>날짜</th>${TESTS.map(t => `<th>${esc(t.n)}</th>`).join("")}<th></th></tr></thead>
        <tbody>${S.logs.map((l, i) => `<tr><td>${esc(l.date)}</td>${TESTS.map(t => `<td>${l[t.k] !== "" && l[t.k] != null ? esc(l[t.k]) : "–"}</td>`).join("")}<td><button class="btn sm" data-del="${i}">삭제</button></td></tr>`).join("")}</tbody>
      </table>` : `<p class="muted small" style="margin:0">아직 기록이 없어요. 첫 테스트를 해보세요.</p>`}</div>`;
    $("#logForm").onsubmit = e => {
      e.preventDefault();
      const fd = new FormData(e.target), row = {};
      for (const [k, v] of fd.entries()) row[k] = v;
      if (!TESTS.some(t => row[t.k] !== "")) return;
      S.logs.push(row); S.logs.sort((a, b) => a.date < b.date ? 1 : -1); save("logs"); renderGuide();
    };
    app.querySelectorAll("[data-del]").forEach(b => b.onclick = () => { S.logs.splice(+b.dataset.del, 1); save("logs"); renderGuide(); });
    mountFigs();
  }

  /* ---------- 타이머 ---------- */
  let T = null, actx = null, wake = null;
  function beep(f = 880, d = 0.15) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = f; o.connect(g); g.connect(actx.destination);
      g.gain.setValueAtTime(0.25, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + d);
      o.start(); o.stop(actx.currentTime + d);
    } catch (e) { }
    try { navigator.vibrate && navigator.vibrate(120); } catch (e) { }
  }
  function stopTimer() {
    if (T) { clearInterval(T.iv); T = null; }
    try { wake && wake.release(); } catch (e) { } wake = null;
  }
  const fmt = s => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  let tMode = "rest", cfg = store.get("timer", { work: 40, rest: 20, rounds: 8 });
  function renderTimer() {
    app.innerHTML = `
      <h1>타이머</h1>
      <div class="seg" id="tSeg" style="margin-bottom:14px">
        <button data-m="rest" class="${tMode === "rest" ? "on" : ""}">세트 휴식</button>
        <button data-m="int" class="${tMode === "int" ? "on" : ""}">인터벌 (서킷·HIIT)</button>
      </div>
      <div class="card timer-card" id="tc">
        <div class="phase" id="ph">${tMode === "rest" ? "휴식 시간 선택" : "준비"}</div>
        <div class="clock" id="clk">${tMode === "rest" ? "0:00" : fmt(cfg.work)}</div>
        <div class="phase muted" id="rd"></div>
      </div>
      <div class="row" style="justify-content:center;margin:16px 0">${tMode === "rest"
        ? [30, 60, 90, 120, 180].map(s => `<button class="btn" data-rs="${s}">${s < 60 ? s + "초" : s / 60 + "분" + (s % 60 ? " 30초" : "")}</button>`).join("")
        : `<label class="field">운동(초)<input type="number" id="cw" value="${cfg.work}" min="5"></label>
           <label class="field">휴식(초)<input type="number" id="cr" value="${cfg.rest}" min="0"></label>
           <label class="field">라운드<input type="number" id="cn" value="${cfg.rounds}" min="1"></label>
           <button class="btn pri" id="go">시작</button>`}
        <button class="btn" id="stop">정지</button>
      </div>
      <div class="grid g3">
        <div class="card"><h3>근력 세트</h3><p class="small muted">2–3분 휴식</p></div>
        <div class="card"><h3>근비대 세트</h3><p class="small muted">60–90초 휴식</p></div>
        <div class="card"><h3>서킷 / HIIT</h3><p class="small muted">40/20 × 6동작 × 4라운드 · 20/40 × 8</p></div>
      </div>`;
    app.querySelectorAll("#tSeg button").forEach(b => b.onclick = () => { stopTimer(); tMode = b.dataset.m; renderTimer(); });
    $("#stop").onclick = () => { stopTimer(); renderTimer(); };
    if (tMode === "rest") app.querySelectorAll("[data-rs]").forEach(b => b.onclick = () => runRest(+b.dataset.rs));
    else $("#go").onclick = () => {
      cfg = { work: Math.max(5, +$("#cw").value || 40), rest: Math.max(0, +$("#cr").value || 0), rounds: Math.max(1, +$("#cn").value || 1) };
      store.set("timer", cfg); runInterval();
    };
  }
  /* 백그라운드일 때만 알림 (화면 보고 있으면 소리·진동으로 충분) */
  async function notify(title, body, url) {
    try {
      if (!document.hidden || !("Notification" in window) || Notification.permission !== "granted") return;
      const opt = { body, icon: "assets/icons/icon-192.png", badge: "assets/icons/icon-192.png", tag: "cal-timer", renotify: true, vibrate: [200, 100, 200], data: { url: url || "./#timer" } };
      const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
      if (reg) reg.showNotification(title, opt); else new Notification(title, opt);
    } catch (e) { }
  }
  async function keepAwake() { try { if ("wakeLock" in navigator) wake = await navigator.wakeLock.request("screen"); } catch (e) { } }
  function tick(phases) {
    stopTimer(); keepAwake();
    phases = phases.filter(p => p.s > 0);
    let i = 0, end = Date.now() + phases[0].s * 1000, lastSec = -1;
    const show = left => {
      const p = phases[i]; const tc = $("#tc"); if (!tc) return;
      tc.className = "card timer-card " + p.cls; $("#ph").textContent = p.label; $("#clk").textContent = fmt(left); $("#rd").textContent = p.round || "";
    };
    show(phases[0].s); beep(660);
    T = { iv: setInterval(() => {
      const now = Date.now();
      let changed = false;
      while (now >= end) {
        i++; changed = true;
        if (i >= phases.length) {
          beep(990, 0.5); stopTimer(); notify("끝! 수고했어요 💪", "타이머가 끝났습니다.");
          if ($("#ph")) { $("#ph").textContent = "끝! 수고했어요"; $("#clk").textContent = "0:00"; $("#tc").className = "card timer-card"; }
          return;
        }
        end += phases[i].s * 1000;
      }
      const left = Math.ceil((end - now) / 1000);
      if (changed) { beep(880, 0.25); const p = phases[i]; notify(p.label === "운동" ? "운동 시작! 🔥" : p.label + " 시작", (p.round ? p.round + " · " : "") + fmt(phases[i].s)); }
      else if (left !== lastSec && left > 0 && left <= 3) beep(520, 0.08);
      lastSec = left; show(left);
    }, 250) };
  }
  function runRest(s) { tick([{ s, label: "휴식", cls: "rest" }]); }
  function runInterval() {
    const ph = [{ s: 5, label: "준비", cls: "" }];
    for (let r = 1; r <= cfg.rounds; r++) {
      ph.push({ s: cfg.work, label: "운동", cls: "work", round: r + " / " + cfg.rounds });
      if (r < cfg.rounds) ph.push({ s: cfg.rest, label: "휴식", cls: "rest", round: r + " / " + cfg.rounds });
    }
    tick(ph);
  }

  /* ---------- 폰 연동 ---------- */
  let installEvt = null;
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; if (location.hash === "#sync") renderSync(); });
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = () => (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  const SYNC_DEF = { time: "19:00", times: {}, alarm: 10, rest: false };
  const syncCfg = () => Object.assign({}, SYNC_DEF, store.get("sync", {}));
  const ICS_DAY = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
  const pad = n => String(n).padStart(2, "0");
  const siteUrl = () => location.href.split("#")[0];

  function dayText(day) {
    const lines = [];
    day.blocks.forEach(b => {
      if (b.type === "warmup") { lines.push("■ 워밍업 8–10분"); return; }
      if (b.type === "cooldown") { lines.push("■ 쿨다운 5분"); return; }
      if (b.type === "flow") { lines.push("■ 가동성: " + D.mobilityFlows[b.flow].name); return; }
      lines.push("■ " + b.name);
      b.items.forEach(it => { const r = resolve(it); lines.push("  · " + (r.id ? EX[r.id].name : r.text) + (r.dose ? " — " + r.dose : "")); });
    });
    return lines.join("\n");
  }
  function nextDate(dow, hhmm) {
    const [h, m] = hhmm.split(":").map(Number), d = new Date();
    d.setHours(h, m, 0, 0);
    let add = (dow - d.getDay() + 7) % 7; if (add === 0 && d < new Date()) add = 7;
    d.setDate(d.getDate() + add); return d;
  }
  const icsLocal = d => d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "T" + pad(d.getHours()) + pad(d.getMinutes()) + "00";
  const icsEsc = t => String(t).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  function fold(line) {                         // RFC 5545: 75바이트마다 줄 접기 (UTF-8 글자 경계 유지)
    const enc = new TextEncoder(), out = []; let cur = "", n = 0;
    for (const ch of line) {
      const b = enc.encode(ch).length;
      if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ""; n = 0; }
      cur += ch; n += b;
    }
    out.push(cur); return out.join("\r\n ");
  }
  function buildICS(c) {
    const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone) || "Asia/Seoul";
    const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
    const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//hinoonyaso//home-calisthenics//KO", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:홈 칼리스데닉스"];
    if (tz === "Asia/Seoul") L.push("BEGIN:VTIMEZONE", "TZID:Asia/Seoul", "BEGIN:STANDARD", "DTSTART:19700101T000000", "TZOFFSETFROM:+0900", "TZOFFSETTO:+0900", "TZNAME:KST", "END:STANDARD", "END:VTIMEZONE");
    plan().days.forEach(day => {
      if (day.tag === "rest" && !c.rest) return;
      const t = c.times[day.dow] || c.time, st = nextDate(day.dow, t);
      L.push("BEGIN:VEVENT", "UID:" + S.plan + "-" + day.dow + "@home-calisthenics", "DTSTAMP:" + stamp,
        "DTSTART;TZID=" + tz + ":" + icsLocal(st), "DURATION:PT" + day.min + "M", "RRULE:FREQ=WEEKLY;BYDAY=" + ICS_DAY[day.dow],
        "SUMMARY:" + icsEsc("💪 " + day.title), "DESCRIPTION:" + icsEsc(dayText(day) + "\n\n오늘 루틴 열기: " + siteUrl() + "#today"),
        "URL:" + siteUrl() + "#today", "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + icsEsc(day.title),
        "TRIGGER:-PT" + c.alarm + "M", "END:VALARM", "END:VEVENT");
    });
    L.push("END:VCALENDAR");
    return L.map(fold).join("\r\n") + "\r\n";
  }
  function gcalLink(day, c) {
    const t = c.times[day.dow] || c.time, st = nextDate(day.dow, t), en = new Date(st.getTime() + day.min * 60000);
    const q = new URLSearchParams({ action: "TEMPLATE", text: "💪 " + day.title, dates: icsLocal(st) + "/" + icsLocal(en),
      details: dayText(day) + "\n\n" + siteUrl() + "#today", recur: "RRULE:FREQ=WEEKLY;BYDAY=" + ICS_DAY[day.dow],
      ctz: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Seoul" });
    return "https://calendar.google.com/calendar/render?" + q.toString();
  }
  function renderSync() {
    const c = syncCfg();
    const perm = "Notification" in window ? Notification.permission : "unsupported";
    const days = ORDER.map(dayOf).filter(d => d.tag !== "rest" || c.rest);
    app.innerHTML = `
      <h1>폰 연동</h1>
      <p class="lead">운동 시간 알림은 <b>폰 캘린더</b>로, 앱처럼 쓰기는 <b>홈 화면 설치</b>로, 세트 사이 알림은 <b>타이머 알림</b>으로 연동합니다. 서버 없이 동작해요.</p>

      <h2>1. 운동 시간 알림 (캘린더)</h2>
      <div class="card">
        <p class="small muted" style="margin-top:0">지금 고른 루틴(<b>${esc(plan().name)}</b>)과 내 단계로 요일별 반복 일정을 만듭니다. 일정에 그날 할 동작 목록이 들어가고, 설정한 시간 전에 폰이 알려줍니다.</p>
        <div class="row" style="align-items:flex-end;gap:14px">
          <label class="field">기본 시작 시간<input type="time" id="sTime" value="${c.time}" style="width:130px"></label>
          <label class="field">알림
            <select id="sAlarm">${[0, 5, 10, 15, 30, 60].map(m => `<option value="${m}" ${+c.alarm === m ? "selected" : ""}>${m ? m + "분 전" : "시작할 때"}</option>`).join("")}</select></label>
          <label class="row small" style="gap:6px"><input type="checkbox" id="sRest" ${c.rest ? "checked" : ""}> 휴식일(가벼운 가동성)도 포함</label>
        </div>
        <details style="margin-top:12px"><summary class="small"><b>요일마다 시간 다르게</b></summary>
          <div class="row" style="margin-top:10px;gap:10px">${ORDER.map(d => `<label class="field">${DOW[d]}<input type="time" data-dt="${d}" value="${c.times[d] || ""}" placeholder="${c.time}" style="width:118px"></label>`).join("")}</div>
          <p class="sub">비워두면 기본 시간을 씁니다.</p>
        </details>
        <div class="row" style="margin-top:16px">
          <button class="btn pri" id="icsBtn">📅 캘린더 파일 받기 (.ics)</button>
          <span class="small muted">아이폰 캘린더 · 삼성 캘린더 · 구글 캘린더(PC 가져오기)</span>
        </div>
        <div class="note small" style="margin-top:12px">
          <b>아이폰:</b> 버튼 → “캘린더에 추가” → 모두 추가.<br>
          <b>갤럭시:</b> 받은 파일을 열고 삼성 캘린더 선택. 구글 캘린더를 쓰면 아래 요일별 버튼으로 하나씩 추가하세요.<br>
          루틴이나 단계를 바꾸면 기존 일정을 지우고 다시 받으면 됩니다.
        </div>
        <div class="sec-t">구글 캘린더에 요일별로 추가</div>
        <div class="row">${days.map(d => `<a class="btn sm" target="_blank" rel="noopener" href="${gcalLink(d, c)}">${DOW[d.dow]} · ${esc(d.title.split(" — ")[0])}</a>`).join("")}</div>
      </div>

      <h2>2. 홈 화면에 앱처럼 설치</h2>
      <div class="card">
        ${standalone() ? `<p style="margin:0">✅ 이미 앱으로 실행 중이에요.</p>` : installEvt ? `<button class="btn pri" id="instBtn">📲 홈 화면에 설치</button>` : `
        <p class="small" style="margin-top:0">설치하면 아이콘으로 바로 열리고, 인터넷이 없어도 루틴·동작·타이머를 볼 수 있어요.</p>
        <ol class="small" style="margin:0;padding-left:20px">
          <li style="margin:4px 0"><b>아이폰 (Safari):</b> 공유 버튼 <b>(네모에서 위쪽 화살표)</b> → <b>홈 화면에 추가</b></li>
          <li style="margin:4px 0"><b>안드로이드 (Chrome·삼성 인터넷):</b> 메뉴 <b>⋮</b> → <b>앱 설치</b> 또는 <b>홈 화면에 추가</b></li>
        </ol>`}
      </div>

      <h2>3. 타이머 알림</h2>
      <div class="card">
        <p class="small" style="margin-top:0">휴식이 끝나거나 인터벌 구간이 바뀔 때, 다른 앱을 보고 있어도 알림으로 알려줍니다.</p>
        <div class="row">
          ${perm === "granted" ? `<span class="chip">✅ 알림 허용됨</span><button class="btn sm" id="testN">테스트 알림 (3초 뒤)</button>`
          : perm === "denied" ? `<span class="chip">🚫 알림이 차단됨 — 브라우저 사이트 설정에서 허용해 주세요</span>`
          : perm === "unsupported" ? `<span class="small muted">이 브라우저는 알림을 지원하지 않아요.${isIOS ? " 아이폰은 먼저 2번처럼 홈 화면에 설치한 뒤, 설치한 앱에서 이 버튼을 누르세요 (iOS 16.4 이상)." : ""}</span>`
          : `<button class="btn pri" id="askN">🔔 알림 허용하기</button>`}
        </div>
        <p class="sub" style="margin-top:10px">폰은 배터리 절약을 위해 오래 백그라운드에 있는 웹앱을 멈추게 할 수 있어요. 특히 아이폰은 화면을 끄면 타이머 알림이 늦거나 안 올 수 있으니, 운동 중에는 화면을 켜두는 걸 권장합니다(타이머 화면은 자동으로 화면 꺼짐을 막아요).</p>
      </div>`;
    const save2 = () => {
      const n = syncCfg(); n.time = $("#sTime").value || "19:00"; n.alarm = +$("#sAlarm").value; n.rest = $("#sRest").checked;
      n.times = {}; app.querySelectorAll("[data-dt]").forEach(i => { if (i.value) n.times[i.dataset.dt] = i.value; });
      store.set("sync", n);
    };
    app.querySelectorAll("#sTime,#sAlarm,#sRest,[data-dt]").forEach(el => el.onchange = () => { save2(); const y = scrollY; renderSync(); scrollTo(0, y); });
    $("#icsBtn").onclick = () => {
      const ics = buildICS(syncCfg());
      if (isIOS) { location.href = "data:text/calendar;charset=utf-8," + encodeURIComponent(ics); return; }  // 아이폰: 캘린더 가져오기 화면으로 바로
      const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "home-calisthenics.ics";
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    };
    const ib = $("#instBtn"); if (ib) ib.onclick = async () => { installEvt.prompt(); await installEvt.userChoice; installEvt = null; renderSync(); };
    const an = $("#askN"); if (an) an.onclick = async () => { try { await Notification.requestPermission(); } catch (e) { } renderSync(); };
    const tn = $("#testN"); if (tn) tn.onclick = () => {
      tn.textContent = "3초 뒤 알림…";
      setTimeout(async () => {
        try {
          const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
          const opt = { body: "알림이 잘 와요. 운동하러 가볼까요?", icon: "assets/icons/icon-192.png", vibrate: [200, 100, 200], data: { url: "./#today" } };
          if (reg) reg.showNotification("홈 칼리스데닉스 💪", opt); else new Notification("홈 칼리스데닉스 💪", opt);
        } catch (e) { }
        tn.textContent = "테스트 알림 (3초 뒤)";
      }, 3000);
    };
  }

  /* ---------- 운동 상세 ---------- */
  const dlg = $("#exDialog");
  function openEx(id) {
    const e = EX[id]; if (!e) return;
    const lad = Object.entries(D.ladders).find(([, L]) => L.ids.includes(id));
    let ladHtml = "";
    if (lad) {
      const [k, L] = lad, i = L.ids.indexOf(id);
      ladHtml = `<div class="sec-t">진행 단계 · ${esc(L.name)} ${i + 1}/${L.ids.length}</div>
        <div class="row">${i > 0 ? `<span class="small muted">쉽게 ←</span> ${exLink(L.ids[i - 1])}` : ""}
        <span class="sp"></span>${i < L.ids.length - 1 ? `${exLink(L.ids[i + 1])} <span class="small muted">→ 어렵게</span>` : ""}</div>
        <div style="margin-top:10px">${S.lv[k] === i ? `<span class="chip">✓ 현재 내 단계</span>` : `<button class="btn sm" data-setlv="${k}:${i}">이 동작을 내 단계로 설정</button>`}</div>`;
    }
    $("#exBody").innerHTML = `
      <button class="btn sm close" id="xClose" aria-label="닫기">닫기 ✕</button>
      <div class="row">${evChip(id)}${catChip(e.cat)}${ctChip(id, true)}${lvBar(e.level)}</div>
      <h2 style="margin:8px 0 0">${esc(e.name)}</h2>
      <div class="muted small">${esc(e.en)} · ${esc(e.muscles)}${e.dose ? " · 권장 " + esc(e.dose) : ""}</div>
      ${fig(id, "lg")}
      ${PH[id] ? `<div class="sec-t">실제 사진 · 시작 → 끝</div>
        <div class="photos"><img loading="lazy" src="assets/img/${PH[id]}-0.jpg" alt="${esc(e.name)} 시작 자세"><img loading="lazy" src="assets/img/${PH[id]}-1.jpg" alt="${esc(e.name)} 끝 자세"></div>
        <div class="sub">사진은 비슷한 동작의 참고용이에요 (헬스장 기구가 보일 수 있음).</div>` : ""}
      <div class="note small" style="margin-top:10px"><b>${CT[ctOf(id)].name} (${CT[ctOf(id)].en})</b> — ${esc(CT[ctOf(id)].desc)} <a href="#guide" onclick="document.getElementById('exDialog').close()">수축 방식 설명 →</a></div>
      ${(() => { const [t, note, rk] = evOf(id), r = D.refs[rk]; return `<div class="note small ev-note ev-${t}" style="margin-top:8px"><b>근거 ${t}</b> — ${esc(note)}${r ? `<br><span class="muted">📄 ${esc(r.t)} · <a href="${r.url}" target="_blank" rel="noopener">${esc(r.c)}</a></span>` : ""}</div>`; })()}
      <div class="sec-t">방법</div><ol>${e.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>
      ${e.cues && e.cues.length ? `<div class="sec-t">포인트</div><ul>${e.cues.map(s => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}
      ${e.mistakes && e.mistakes.length ? `<div class="sec-t">흔한 실수 · 주의</div><ul>${e.mistakes.map(s => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}
      ${ladHtml}
      <div class="sec-t">영상으로 보기</div>
      <a class="btn sm" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(e.en + " form tutorial")}">YouTube에서 “${esc(e.en)}” 영상 찾기 ↗</a>`;
    $("#xClose").onclick = () => dlg.close();
    mountFigs($("#exBody"));
    const sb = $("[data-setlv]", dlg);
    if (sb) sb.onclick = () => { const [k, i] = sb.dataset.setlv.split(":"); S.lv[k] = +i; save("lv"); openEx(id); route(); };
    if (!dlg.open) dlg.showModal();
    $("#exBody").scrollTop = 0;
  }
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
  document.addEventListener("click", e => {
    const t = e.target.closest("[data-ex]");
    if (t) { e.preventDefault(); openEx(t.dataset.ex); }
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Enter" && e.target.matches && e.target.matches(".ex[data-ex]")) openEx(e.target.dataset.ex);
  });

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => { }));
  }
  route();
})();
