// Independent lab for global-routing-lesson02.
// Instance: chip 12 × 6, GCell 3 × 3 → 4 columns × 2 rows (author: authoring/lab-case.json)
// Step 1: place five cells (coordinate → floor → tile).
// Step 2: click the three row-0 edges N3 (P→T) crosses.
// Step 3: pick a route for N4 (Q→T): direct overflows, detour via row 1 is clean.
//
// Interaction contract (round 6):
// - Only the current step is active; later steps stay locked until the earlier
//   one is finished, and a "now" bar above the drawing says what to click.
// - Every click on the drawing gets a response: valid targets act, wrong edges
//   explain why, blank canvas nudges toward what is clickable.
// - Step 3 routes A/B are clickable on the drawing as well as in the side cards.
// - Usage badges on row 0 update as N3 edges are selected and preview the
//   chosen N4 route; overflow (usage > cap) turns crimson immediately.

import { STRINGS } from "./i18n.mjs";

const CW = 3, CH = 3, NX = 4, NY = 2, CHIP_W = 12, CHIP_H = 6;
const SC = 50, X0 = 30, TOP = 20;
const BOTTOM = TOP + CHIP_H * SC;

// S comes first: the last chapter asks which tile holds S, so the lab opens with
// the same question instead of making the student answer it fifth.
const CELLS = [
  { id: "S", x: 5, y: 4 },
  { id: "P", x: 1, y: 1 },
  { id: "Q", x: 4, y: 1 },
  { id: "R", x: 7, y: 1 },
  { id: "T", x: 10, y: 1 },
];
const byId = (id) => CELLS.find((c) => c.id === id);
const GIVEN = [
  { id: "N1", a: "P", b: "Q" },
  { id: "N2", a: "R", b: "T" },
];
const NEW_NET = { id: "N3", a: "P", b: "T" };
const N4 = { id: "N4", a: "Q", b: "T" };
const ROUTE_PTS = {
  direct: [[1, 0], [2, 0], [3, 0]],
  detour: [[1, 0], [1, 1], [2, 1], [3, 1], [3, 0]],
};
const CAP = 2;

const INK = "#172b29", TEAL = "#2d685f", AMBER = "#b45309", RED = "#9f1239", EDGE = "#64748b", MUTED = "#60736d";

const sx = (x) => X0 + x * SC;
const sy = (y) => BOTTOM - y * SC;
const cx = (i) => X0 + (i + 0.5) * CW * SC;
const cy = (j) => BOTTOM - (j + 0.5) * CH * SC;

const gcell = (x, y) => ({
  i: Math.max(0, Math.min(NX - 1, Math.floor(x / CW))),
  j: Math.max(0, Math.min(NY - 1, Math.floor(y / CH))),
});
const ekey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const gk = (t) => `${t.i},${t.j}`;

function rowEdges() {
  const out = [];
  for (let i = 0; i < NX - 1; i++) out.push([{ i, j: 0 }, { i: i + 1, j: 0 }]);
  return out;
}
function edgeSetBetween(a, b) {
  // both endpoints share row 0 by construction; keep it explicit
  const A = gcell(a.x, a.y), B = gcell(b.x, b.y);
  const out = [];
  const lo = Math.min(A.i, B.i), hi = Math.max(A.i, B.i);
  for (let i = lo; i < hi; i++) out.push(`${i},0|${i + 1},0`);
  return out;
}

const EXPECTED = edgeSetBetween(byId("P"), byId("T"));
const GIVEN_EDGES = GIVEN.flatMap((n) =>
  edgeSetBetween(CELLS.find((c) => c.id === n.a), CELLS.find((c) => c.id === n.b))
);

function usageBefore(ek) {
  return GIVEN_EDGES.filter((g) => g === ek).length;
}

function edgeLabel(ek) {
  const [a, b] = ek.split("|");
  return `(${a})–(${b})`;
}

/** N4's two candidate routes as point strings, with a small vertical offset so
 *  a route that shares row 0 with N3 is still readable. */
function routePoints(key, dy = 0) {
  return (ROUTE_PTS[key] || [])
    .map(([i, j]) => `${cx(i)},${cy(j) + dy}`)
    .join(" ");
}

function routeEdges(key) {
  const pts = ROUTE_PTS[key] || [];
  const out = [];
  for (let k = 0; k + 1 < pts.length; k++) {
    const a = pts[k], b = pts[k + 1];
    out.push(ekey(`${a[0]},${a[1]}`, `${b[0]},${b[1]}`));
  }
  return out;
}

/** Row-0 usage triple once N3 and (optionally) N4 route `key` are in. */
function rowUsagesWith(key) {
  const adds = key ? routeEdges(key) : [];
  return rowEdges().map(([a, b]) => {
    const ek = ekey(gk(a), gk(b));
    return usageBefore(ek) + (EXPECTED.includes(ek) ? 1 : 0) + (adds.includes(ek) ? 1 : 0);
  });
}

let host = null;
let lang = "zh";
let S = null;
let str = STRINGS.zh.lab;

function freshState() {
  return {
    placed: {},          // id → {i,j}
    order: CELLS.map((c) => c.id),
    cursor: 0,
    selected: new Set(),
    route: null,         // "direct" | "detour"
    result: null,
    flash: null,         // {kind:'bad'|'good', tile?}
    msg: "",             // feedback under the steps
    nudge: false,        // clicked blank canvas: glow the clickable lines
    follow: false,       // transfer follow-up revealed?
  };
}

function currentCell() {
  return CELLS.find((c) => c.id === S.order[S.cursor]);
}

function tileSvg() {
  let out = "";
  for (let i = 0; i < NX; i++) {
    for (let j = 0; j < NY; j++) {
      const fill = (i + j) % 2 === 0 ? "#f6f8fb" : "#edf1f4";
      out += `<rect x="${sx(i * CW)}" y="${sy((j + 1) * CH)}" width="${CW * SC}" height="${CH * SC}" fill="${fill}" stroke="#dbe4e9" stroke-width="1.2"/>`;
      out += `<text x="${sx(i * CW) + 7}" y="${sy((j + 1) * CH) + 17}" font-size="13.5" fill="#8fa3ad">(${i},${j})</text>`;
    }
  }
  return out;
}

function edgeList() {
  const list = [];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX - 1; i++) list.push([{ i, j }, { i: i + 1, j }]);
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY - 1; j++) list.push([{ i, j }, { i, j: j + 1 }]);
  return list;
}

function renderSvg() {
  const L = str;
  const done = S.cursor >= S.order.length;
  const step2Done = S.selected.size === 3;
  const cur = done ? null : currentCell();
  const preview = done && step2Done && S.route && !S.result ? rowUsagesWith(S.route) : null;

  let out = `<rect x="${sx(0)}" y="${sy(CHIP_H)}" width="${CHIP_W * SC}" height="${CHIP_H * SC}" fill="#fff" stroke="${INK}" stroke-width="2"/>`;
  out += tileSvg();

  // axes
  for (let x = 0; x <= CHIP_W; x += CW) {
    out += `<line x1="${sx(x)}" y1="${BOTTOM + 5}" x2="${sx(x)}" y2="${BOTTOM + 11}" stroke="#94a3b8"/>`;
    out += `<text x="${sx(x)}" y="${BOTTOM + 26}" font-size="14" fill="${MUTED}" text-anchor="middle">${x}</text>`;
  }
  for (let y = 0; y <= CHIP_H; y += CH) {
    out += `<line x1="${sx(0) - 10}" y1="${sy(y)}" x2="${sx(0) - 4}" y2="${sy(y)}" stroke="#94a3b8"/>`;
    out += `<text x="${sx(0) - 16}" y="${sy(y) + 4}" font-size="14" fill="${MUTED}" text-anchor="end">${y}</text>`;
  }
  out += `<text x="${sx(CHIP_W) + 16}" y="${BOTTOM + 12}" font-size="13" fill="${MUTED}">${L.axisX}</text>`;
  out += `<text x="${sx(0) - 18}" y="${sy(CHIP_H) - 10}" font-size="13" fill="${MUTED}" text-anchor="middle">${L.axisY}</text>`;

  // existing nets (given): each one is a strand lying above the row-0 edge it
  // occupies, labelled so the "before" count in the result table has a picture.
  if (done) {
    GIVEN.forEach((n, k) => {
      const A = gcell(CELLS.find((c) => c.id === n.a).x, CELLS.find((c) => c.id === n.a).y);
      const B = gcell(CELLS.find((c) => c.id === n.b).x, CELLS.find((c) => c.id === n.b).y);
      const y = cy(0) - 10;
      const col = k ? "#0f6b5c" : "#1d4ed8";
      out += `<line x1="${cx(A.i)}" y1="${y}" x2="${cx(B.i)}" y2="${y}" stroke="#ffffff" stroke-width="7" stroke-linecap="round"/>`;
      out += `<line x1="${cx(A.i)}" y1="${y}" x2="${cx(B.i)}" y2="${y}" stroke="${col}" stroke-width="3.2" stroke-linecap="round" opacity="0.95"/>`;
      out += `<text x="${cx(A.i) + 7}" y="${y - 4}" font-size="10.5" font-weight="700" fill="${col}" text-anchor="start">${n.id}</text>`;
    });
  }

  // base graph edges
  for (const [a, b] of edgeList()) {
    const ek = ekey(gk(a), gk(b));
    const sel = S.selected.has(ek);
    if (sel) {
      out += `<line x1="${cx(a.i)}" y1="${cy(a.j)}" x2="${cx(b.i)}" y2="${cy(b.j)}" stroke="#ffffff" stroke-width="11" stroke-linecap="round"/>`;
    }
    out += `<line x1="${cx(a.i)}" y1="${cy(a.j)}" x2="${cx(b.i)}" y2="${cy(b.j)}" stroke="${sel ? AMBER : EDGE}" stroke-width="${sel ? 5 : 3}" stroke-linecap="round" opacity="${sel ? 1 : 0.5}"/>`;
  }

  // nudge: clicked empty canvas in step 2 — halo every graph edge so it reads
  // as "these lines are the clickable objects"
  if (S.nudge && done && !step2Done && !S.result) {
    for (const [a, b] of edgeList()) {
      out += `<line x1="${cx(a.i)}" y1="${cy(a.j)}" x2="${cx(b.i)}" y2="${cy(b.j)}" stroke="${AMBER}" stroke-width="10" stroke-linecap="round" opacity="0.16" pointer-events="none"/>`;
    }
  }

  // usage badges: count N1/N2 plus whichever N3 edges are selected; once an N4
  // route is picked, row 0 previews the resulting usage triple.
  if (done && !S.result) {
    for (const [a, b] of edgeList()) {
      const ek = ekey(gk(a), gk(b));
      const sel = S.selected.has(ek);
      const usedB = usageBefore(ek);
      const rowIdx = a.j === 0 && b.j === 0 ? Math.min(a.i, b.i) : -1;
      let u = usedB + (sel ? 1 : 0);
      if (preview && rowIdx >= 0) u = preview[rowIdx];
      if (u <= 0) continue;
      const over = !!preview && u > CAP;
      const mx = (cx(a.i) + cx(b.i)) / 2, my = (cy(a.j) + cy(b.j)) / 2;
      const col = over ? RED : sel ? AMBER : "#1d4ed8";
      out += `<g pointer-events="none"><circle cx="${mx}" cy="${my - 18}" r="10" fill="#fff" stroke="${col}" stroke-width="1.6"/>
        <text x="${mx}" y="${my - 14}" font-size="12" font-weight="700" fill="${col}" text-anchor="middle">${u}</text></g>`;
      if (over) {
        out += `<text x="${mx}" y="${my + 30}" font-size="12" font-weight="700" fill="${RED}" text-anchor="middle" pointer-events="none">ov ${u - CAP}</text>`;
      }
    }
  }

  // graph nodes at tile centres
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
    out += `<circle cx="${cx(i)}" cy="${cy(j)}" r="5" fill="#fff" stroke="${EDGE}" stroke-width="1.8" pointer-events="none"/>`;
  }

  // Step 3: two candidate routes for N4, shown only after the three N3 edges
  // are in. Both the line and its pill are clickable.
  if (done && step2Done && !S.result) {
    const routes = ["direct", "detour"];
    for (const key of routes) {
      const sel = S.route === key;
      const col = sel ? (key === "detour" ? TEAL : AMBER) : "#64748b";
      const dy = key === "direct" ? 12 : 0;
      const pts = routePoints(key, dy);
      if (S.nudge) {
        out += `<polyline points="${pts}" fill="none" stroke="${AMBER}" stroke-width="22" stroke-linejoin="round" stroke-linecap="round" opacity="0.14" pointer-events="none"/>`;
      }
      out += `<polyline points="${pts}" fill="none" stroke="#ffffff" stroke-width="${sel ? 11 : 8}" stroke-linejoin="round" stroke-linecap="round" opacity="0.85" pointer-events="none"/>`;
      out += `<polyline points="${pts}" fill="none" stroke="${col}" stroke-width="${sel ? 5 : 3}" stroke-dasharray="${sel ? "none" : "8 6"}" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"/>`;
    }
    for (const key of routes) {
      const sel = S.route === key;
      const col = sel ? (key === "detour" ? TEAL : AMBER) : "#475569";
      const dy = key === "direct" ? 12 : 0;
      const pts = routePoints(key, dy);
      // wider invisible hit line along the whole route
      out += `<polyline class="route-hit" data-route="${key}" points="${pts}" fill="none" stroke="#000" stroke-opacity="0.001" stroke-width="26" stroke-linejoin="round" stroke-linecap="round" style="cursor:pointer" aria-label="${key === "direct" ? L.routeCardDirect : L.routeCardDetour}"/>`;
      // pill label at the middle of the route
      // A sits below the route, left of cell R's label so it never covers it.
      const px = key === "direct" ? (cx(1) + cx(2)) / 2 : cx(2);
      const py = key === "direct" ? cy(0) + 52 : cy(1) - 20;
      const w = 80, h = 22;
      out += `<g class="route-pill" data-route="${key}" role="button" tabindex="0" style="cursor:pointer" aria-label="${key === "direct" ? L.routeCardDirect : L.routeCardDetour}">
        <rect class="pill-bg" x="${px - w / 2}" y="${py - h / 2}" width="${w}" height="${h}" rx="${h / 2}" fill="${sel ? col : "#ffffff"}" stroke="${sel ? col : "#64748b"}" stroke-width="1.4"/>
        <text x="${px}" y="${py + 4}" font-size="12" font-weight="700" fill="${sel ? "#ffffff" : "#334155"}" text-anchor="middle" style="stroke:none">${key === "direct" ? L.pillDirect : L.pillDetour}</text></g>`;
    }
  }

  // after submit: final usage + overflow per row edge and committed N4 route
  if (S.result) {
    for (const [a, b] of rowEdges()) {
      const ek = ekey(gk(a), gk(b));
      const before = usageBefore(ek);
      const add3 = EXPECTED.includes(ek) ? 1 : 0;
      const add4 = S.result.add4 && S.result.add4.includes(ek) ? 1 : 0;
      const u = before + add3 + add4;
      const ov = Math.max(0, u - CAP);
      const mx = (cx(a.i) + cx(b.i)) / 2, my = cy(a.j);
      out += `<line x1="${cx(a.i)}" y1="${my}" x2="${cx(b.i)}" y2="${my}" stroke="${ov > 0 ? RED : TEAL}" stroke-width="6" stroke-linecap="round" opacity="0.9"/>`;
      out += `<circle cx="${mx}" cy="${my - 26}" r="13" fill="#fff" stroke="${ov > 0 ? RED : TEAL}" stroke-width="2"/>
        <text x="${mx}" y="${my - 21}" font-size="13" font-weight="700" fill="${ov > 0 ? RED : TEAL}" text-anchor="middle">${u}</text>`;
      out += `<text x="${mx}" y="${my + 26}" font-size="12" fill="${ov > 0 ? RED : MUTED}" text-anchor="middle">${ov > 0 ? `ov ${ov}` : "ov 0"}</text>`;
    }
    if (S.result.route) {
      const pts = routePoints(S.result.route, 0);
      out += `<polyline points="${pts}" fill="none" stroke="#ffffff" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/>`;
      out += `<polyline points="${pts}" fill="none" stroke="${TEAL}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/>`;
      out += `<text x="${cx(2)}" y="${cy(1) - 16}" font-size="12" font-weight="700" fill="${TEAL}" text-anchor="middle">N4</text>`;
    }
  }

  // placed cells
  for (const c of CELLS) {
    const p = S.placed[c.id];
    if (!p) continue;
    out += `<circle cx="${sx(c.x)}" cy="${sy(c.y)}" r="7" fill="${INK}"/>
      <text x="${sx(c.x) + 11}" y="${sy(c.y) + 5}" font-size="15" font-weight="700" fill="${INK}">${c.id}</text>`;
  }

  // the cell waiting to be placed: pulsing ring at its real coordinate
  if (cur) {
    out += `<circle cx="${sx(cur.x)}" cy="${sy(cur.y)}" r="11" fill="none" stroke="${AMBER}" stroke-width="2.4" stroke-dasharray="4 4"/>
      <text x="${sx(cur.x) + 20}" y="${sy(cur.y) + 5}" font-size="14" font-weight="700" fill="${AMBER}">${cur.id} (${cur.x}, ${cur.y})</text>`;
  }

  // hit targets: tiles while placing, edges after the cells are in, routes once
  // the N3 edges are selected. Hit layers are drawn last so they sit on top.
  if (!done) {
    for (let i = 0; i < NX; i++) {
      for (let j = 0; j < NY; j++) {
        const bad = S.flash && S.flash.tile === `${i},${j}`;
        out += `<rect data-tile="${i},${j}" role="button" tabindex="0" aria-label="tile ${i},${j}" x="${sx(i * CW)}" y="${sy((j + 1) * CH)}" width="${CW * SC}" height="${CH * SC}" fill="${bad ? RED : "#000"}" fill-opacity="${bad ? 0.18 : 0.001}" stroke="${bad ? RED : "none"}" stroke-width="2" class="${bad ? "flash" : ""}" style="cursor:pointer"/>`;
      }
    }
  } else if (!S.result && !step2Done) {
    for (const [a, b] of edgeList()) {
      const ek = ekey(gk(a), gk(b));
      const vertical = a.i === b.i;
      out += `<line data-edge="${ek}" data-kind="${vertical ? "v" : "h"}" role="button" tabindex="0" aria-label="edge ${a.i},${a.j}-${b.i},${b.j}" x1="${cx(a.i)}" y1="${cy(a.j)}" x2="${cx(b.i)}" y2="${cy(b.j)}" stroke="#000" stroke-opacity="0.001" stroke-width="${vertical ? 20 : 36}" stroke-linecap="round" style="cursor:pointer"/>`;
    }
  }

  return out;
}

function stepBlock(title, body, state, badge) {
  return `<div class="lab-step is-${state}">
    <div class="lab-step-head"><h3>${title}</h3><span class="step-badge">${badge}</span></div>
    ${body}</div>`;
}

function render() {
  if (!host) return;
  const L = str;
  const done = S.cursor >= S.order.length;
  const step2Done = S.selected.size === 3;
  const step3Done = !!S.route;
  const cur = done ? null : currentCell();

  const step1State = done ? "done" : "current";
  const step2State = !done ? "locked" : step2Done ? "done" : "current";
  const step3State = !done || !step2Done ? "locked" : S.result ? "done" : "current";
  const badge = (state) => (state === "done" ? `✓ ${L.statusDone}` : state === "current" ? L.statusNow : L.statusLocked);

  const nowText = S.result
    ? L.nowDone
    : cur
      ? L.nowStep1.replace("{id}", cur.id).replace("{x}", String(cur.x)).replace("{y}", String(cur.y))
      : !step2Done
        ? L.nowStep2.replace("{n}", String(S.selected.size))
        : !step3Done
          ? L.nowStep3
          : L.nowReady;

  const unitChips = CELLS.map((c) => {
    const placedOk = !!S.placed[c.id];
    const isCur = cur && cur.id === c.id;
    return `<span class="chip ${placedOk ? "ok" : ""} ${isCur ? "cur" : ""}">${c.id}
      <small>(${c.x}, ${c.y})</small></span>`;
  }).join("");

  const step1Body = `${`<p class="chips">${unitChips}</p>`}${done
    ? `<p class="muted">${L.step1Idle}</p>`
    : `<p class="muted"><strong>${cur.id} (${cur.x}, ${cur.y})</strong> — ${L.tileClickHint.replace("{id}", cur.id)}</p>`}<p class="count">${L.placedCount.replace("{n}", Object.keys(S.placed).length)}</p>`;

  let step2Body;
  if (!done) step2Body = `<p class="muted">${L.step2Locked}</p>`;
  else step2Body = `<p class="muted">${L.step2Hint}</p><p class="mono">${L.step2Line}</p><p class="count">${L.edgesSelected.replace("{n}", String(S.selected.size))}</p>`;

  const routeCards = ["direct", "detour"]
    .map((key) => {
      const sel = S.route === key;
      const title = key === "direct" ? L.routeCardDirect : L.routeCardDetour;
      const sub = key === "direct" ? L.routeCardDirectSub : L.routeCardDetourSub;
      return `<button type="button" class="route-card" data-route="${key}" aria-pressed="${sel}"><strong>${title}</strong><small>${sub}</small></button>`;
    })
    .join("");
  const routeNote = S.route
    ? S.route === "direct"
      ? L.routePickDirect.replace("{row}", rowUsagesWith("direct").join(" / "))
      : L.routePickDetour.replace("{row}", rowUsagesWith("detour").join(" / "))
    : L.routeHint;

  let step3Body;
  if (!done || !step2Done) step3Body = `<p class="muted">${L.step3Locked}</p>`;
  else if (S.result) step3Body = `<p class="muted">${L.step3DoneNote}</p>`;
  else step3Body = `<p class="muted">${L.step3Hint}</p><div class="route-cards">${routeCards}</div><p class="route-note">${routeNote}</p>`;

  const result = S.result
    ? `<div class="lab-result ${S.result.ok ? "ok" : "bad"}">
        <h3>${L.resultTitle}</h3>
        <p>${L.resultBody}</p>
        <table><thead><tr>${L.resultTableHead.map((h) => `<th>${h}</th>`).join("")}</tr></thead>
        <tbody>${rowEdges()
          .map(([a, b]) => {
            const ek = ekey(gk(a), gk(b));
            const before = usageBefore(ek);
            const add3 = EXPECTED.includes(ek) ? 1 : 0;
            const add4 = S.result.add4 && S.result.add4.includes(ek) ? 1 : 0;
            const u = before + add3 + add4;
            const ov = Math.max(0, u - CAP);
            return `<tr><td>(${a.i},0)–(${b.i},0)</td><td>${before}</td><td>+${add3}</td><td>+${add4}</td><td>${u}</td><td>${ov}</td></tr>`;
          })
          .join("")}</tbody></table>
        <p class="mono">${L.resultSum.replace("{sum}", S.result.sum)}</p>
        <p>${S.result.sum === 0 ? L.resultWhy0 : L.resultWhy1}</p>
        <p class="mono">${L.resultRow1}</p>
        <p class="muted">${L.resultNote}</p>
        <div class="lab-follow">
          <p class="q"><strong>${L.followTag}</strong> ${L.followQ}</p>
          ${S.follow ? `<p class="a">${L.followA}</p>` : `<button id="lab-follow">${L.followBtn}</button>`}
        </div>
        <button id="lab-restart">${L.restart}</button>
      </div>`
    : "";

  host.innerHTML = `
    <h2>${L.title}</h2>
    <p class="lab-intro">${L.intro}</p>
    <div class="lab-wrap">
      <div class="lab-stage">
        <p id="lab-now" class="lab-now ${S.result ? "done" : ""}" role="status">${nowText}</p>
        <svg id="lab-svg" viewBox="0 0 700 360" role="group" aria-label="lab chip">${renderSvg()}</svg>
        <p class="legend"><span class="k tile"></span>${L.legendTile}
          <span class="k unit"></span>${L.legendUnit}
          <span class="k net"></span>${L.legendNet}
          <span class="k sel"></span>${L.legendEdge}</p>
      </div>
      <div class="lab-side">
        ${stepBlock(L.step1, step1Body, step1State, badge(step1State))}
        ${stepBlock(L.step2, step2Body, step2State, badge(step2State))}
        ${stepBlock(L.step3, step3Body, step3State, badge(step3State))}
        ${S.result ? "" : `<div class="lab-actions">
          <button id="lab-submit">${L.submit}</button>
          <button id="lab-reset" class="ghost">${L.reset}</button>
        </div>`}
        <p id="lab-msg" class="lab-msg ${S.flash ? S.flash.kind : ""}" role="status">${S.msg || ""}</p>
        ${result}
      </div>
    </div>`;

  bind();
}

function bind() {
  const svg = host.querySelector("#lab-svg");
  if (svg) {
    svg.addEventListener("click", (ev) => {
      const tile = ev.target.closest?.("[data-tile]");
      if (tile) {
        place(tile.getAttribute("data-tile"));
        return;
      }
      const edge = ev.target.closest?.("[data-edge]");
      if (edge) {
        toggleEdge(edge.getAttribute("data-edge"), edge.getAttribute("data-kind"));
        return;
      }
      const route = ev.target.closest?.("[data-route]");
      if (route) {
        pickRoute(route.getAttribute("data-route"));
        return;
      }
      // blank canvas: never silent
      nudge();
    });
    svg.addEventListener("keydown", (ev) => {
      if (ev.key !== "Enter" && ev.key !== " ") return;
      const el = ev.target.closest?.("[data-tile], [data-edge], [data-route]");
      if (!el) return;
      ev.preventDefault();
      if (el.hasAttribute("data-tile")) place(el.getAttribute("data-tile"));
      else if (el.hasAttribute("data-edge")) toggleEdge(el.getAttribute("data-edge"), el.getAttribute("data-kind"));
      else pickRoute(el.getAttribute("data-route"));
    });
  }
  const submit = host.querySelector("#lab-submit");
  if (submit) submit.onclick = () => submitLab();
  const reset = host.querySelector("#lab-reset");
  if (reset) reset.onclick = () => {
    S = freshState();
    render();
  };
  const follow = host.querySelector("#lab-follow");
  if (follow) follow.onclick = () => {
    S.follow = true;
    render();
  };
  const restart = host.querySelector("#lab-restart");
  if (restart) restart.onclick = () => {
    S = freshState();
    render();
  };
  for (const b of host.querySelectorAll(".route-card")) {
    b.onclick = () => pickRoute(b.getAttribute("data-route"));
  }
}

function fmt(template, vars) {
  return String(template).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

function nudge() {
  if (S.result) return;
  const done = S.cursor >= S.order.length;
  S.flash = null;
  if (!done) {
    S.msg = str.emptyClickTiles;
    S.nudge = false;
  } else if (S.selected.size < 3) {
    S.msg = str.emptyClickEdges;
    S.nudge = true;
  } else if (!S.route) {
    S.msg = str.emptyClickRoute;
    S.nudge = true;
  } else {
    S.msg = str.nowReady;
    S.nudge = false;
  }
  render();
}

function place(tileKey) {
  if (S.result) return;
  const cur = currentCell();
  if (!cur) return;
  const [ci, cj] = tileKey.split(",").map(Number);
  const want = gcell(cur.x, cur.y);
  const vars = { id: cur.id, x: cur.x, y: cur.y, i: want.i, j: want.j, ci, cj };
  S.nudge = false;
  if (ci === want.i && cj === want.j) {
    S.placed[cur.id] = { i: want.i, j: want.j };
    S.cursor++;
    S.flash = null;
    S.msg = S.cursor >= S.order.length ? str.allPlaced : fmt(str.placedOk, vars);
  } else {
    S.flash = { kind: "bad", tile: tileKey };
    S.msg =
      cj !== want.j && ci === want.i
        ? fmt(str.placedBadRow, vars)
        : ci !== want.i && cj === want.j
          ? fmt(str.placedBadCol, vars)
          : fmt(str.placedBad, vars);
  }
  render();
}

function toggleEdge(ek, kind) {
  if (S.result) return;
  S.nudge = false;
  if (!EXPECTED.includes(ek)) {
    if (kind === "v") {
      S.msg = str.edgeVertical;
    } else {
      const [a] = ek.split("|");
      const row = Number(a.split(",")[1]);
      S.msg = str.edgeOtherRow.replace("{j}", String(row));
    }
    S.flash = { kind: "bad" };
    render();
    return;
  }
  if (S.selected.has(ek)) S.selected.delete(ek);
  else S.selected.add(ek);
  if (S.selected.size < 3) S.route = null;
  S.flash = null;
  S.msg = S.selected.size === 3 ? str.step2DoneMsg : str.edgeToggled.replace("{n}", String(S.selected.size));
  render();
}

function pickRoute(key) {
  if (S.result || S.selected.size < 3) return;
  S.route = key;
  S.nudge = false;
  S.flash = null;
  S.msg = str.routePickedMsg;
  render();
}

function submitLab() {
  if (S.result) return;
  const L = str;
  if (S.cursor < S.order.length) {
    S.msg = L.needMore.replace("{what}", L.needTiles);
    S.flash = { kind: "bad" };
    render();
    return;
  }
  if (S.selected.size < 3) {
    S.msg = L.needEdges.replace("{n}", String(S.selected.size));
    S.flash = { kind: "bad" };
    render();
    return;
  }
  if (!S.route) {
    S.msg = L.needRoute;
    S.flash = { kind: "bad" };
    render();
    return;
  }

  const sel = [...S.selected];
  const missing = EXPECTED.filter((e) => !sel.includes(e));
  const extra = sel.filter((e) => !EXPECTED.includes(e));
  if (missing.length || extra.length) {
    let msg = "";
    if (missing.length) msg += L.edgeSetMissing.replace("{list}", missing.map(edgeLabel).join("、"));
    if (extra.length) msg += (msg ? " " : "") + L.edgeSetExtra.replace("{list}", extra.map(edgeLabel).join("、"));
    S.msg = msg;
    S.flash = { kind: "bad" };
    render();
    return;
  }

  if (S.route === "direct") {
    S.msg = L.routeDirectBad;
    S.flash = { kind: "bad" };
    render();
    return;
  }

  const usages = rowUsagesWith("detour");
  const sum = usages.reduce((acc, u) => acc + Math.max(0, u - CAP), 0);
  S.result = { ok: true, sum, route: "detour", add4: routeEdges("detour") };
  S.msg = L.resultOkMsg.replace("{sum}", String(sum));
  S.flash = { kind: "good" };
  render();
}

export function initLab(el, language) {
  host = el;
  lang = language;
  str = (STRINGS[lang] || STRINGS.zh).lab;
  S = freshState();
  render();
}

export function setLabLang(language) {
  lang = language;
  str = (STRINGS[lang] || STRINGS.zh).lab;
  if (!host) return;
  // keep progress; only the copy changes
  render();
}
