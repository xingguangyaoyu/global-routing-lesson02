// Independent lab for global-routing-lesson02.
// Instance: chip 12 × 6, GCell 3 × 3 → 4 columns × 2 rows (autor: authoring/lab-case.json)
// Stage 1: place five cells (coordinate → floor → tile).
// Stage 2: click the edges the new net N3 (P→T) crosses.
// Stage 3: decide the total overflow of the three row-0 edges.
// The answer here is 0, not the 1 shown in the lecture: the two side edges are
// merely full, and the middle edge carries only the new net.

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
// Step 3 adds a fourth net, Q→T. Q and T both sit on row 0, so a direct route
// pushes the last edge to 3 nets; a one-row detour costs two extra edges and
// brings overflow back to zero. This is the film's chapter 6 decision, on a
// different net and a different row count, not a re-run of the overflow sum.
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
    answer: null,
    route: null,        // "direct" | "detour": N4's candidate route
    result: null,
    flash: null,         // {kind:'bad'|'good', text}
    msg: "",             // feedback under the steps
    follow: false,       // transfer follow-up revealed?
    svgText: "",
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
  const cur = done ? null : currentCell();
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
    const usedB = usageBefore(ek);
    if (sel) {
      out += `<line x1="${cx(a.i)}" y1="${cy(a.j)}" x2="${cx(b.i)}" y2="${cy(b.j)}" stroke="#ffffff" stroke-width="11" stroke-linecap="round"/>`;
    }
    out += `<line x1="${cx(a.i)}" y1="${cy(a.j)}" x2="${cx(b.i)}" y2="${cy(b.j)}" stroke="${sel ? AMBER : EDGE}" stroke-width="${sel ? 5 : 3}" stroke-linecap="round" opacity="${sel ? 1 : 0.5}"/>`;
    if (done && !S.result && usedB > 0) {
      const mx = (cx(a.i) + cx(b.i)) / 2, my = (cy(a.j) + cy(b.j)) / 2;
      out += `<circle cx="${mx}" cy="${my - 18}" r="10" fill="#fff" stroke="#1d4ed8" stroke-width="1.6"/>
        <text x="${mx}" y="${my - 14}" font-size="12" font-weight="700" fill="#1d4ed8" text-anchor="middle">${usedB}</text>`;
    }
    if (sel && !S.result) {
      const mx = (cx(a.i) + cx(b.i)) / 2, my = (cy(a.j) + cy(b.j)) / 2;
      out += `<text x="${mx}" y="${my + 20}" font-size="12" font-weight="700" fill="${AMBER}" text-anchor="middle">+1</text>`;
    }
  }

  // graph nodes at tile centres
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
    out += `<circle cx="${cx(i)}" cy="${cy(j)}" r="5" fill="#fff" stroke="${EDGE}" stroke-width="1.8"/>`;
  }

  // Step 3: two candidate routes for N4, faint until one is chosen. Direct sits
  // a little lower so it does not hide under N3 on row 0.
  if (done && !S.result) {
    for (const key of ["direct", "detour"]) {
      const sel = S.route === key;
      const col = sel ? (key === "detour" ? TEAL : AMBER) : "#94a3b8";
      const dy = key === "direct" ? 12 : 0;
      const pts = routePoints(key, dy);
      out += `<polyline points="${pts}" fill="none" stroke="#ffffff" stroke-width="${sel ? 11 : 7}" stroke-linejoin="round" stroke-linecap="round" opacity="0.82"/>`;
      out += `<polyline points="${pts}" fill="none" stroke="${col}" stroke-width="${sel ? 5 : 2.8}" stroke-dasharray="${sel ? "none" : "8 6"}" stroke-linejoin="round" stroke-linecap="round"/>`;
      const mid = ROUTE_PTS[key][Math.floor(ROUTE_PTS[key].length / 2)];
      out += `<text x="${cx(mid[0]) + 12}" y="${cy(mid[1]) + dy - 9}" font-size="12.5" font-weight="700" fill="${col}">${key === "direct" ? "A" : "B"}</text>`;
    }
  }

  // after submit: final usage + overflow per row edge
  if (S.result) {
    for (const [a, b] of rowEdges()) {
      const ek = ekey(gk(a), gk(b));
      const before = usageBefore(ek);
      const added = EXPECTED.includes(ek) ? 1 : 0;
      const u = before + added;
      const ov = Math.max(0, u - CAP);
      const mx = (cx(a.i) + cx(b.i)) / 2, my = cy(a.j);
      out += `<line x1="${cx(a.i)}" y1="${my}" x2="${cx(b.i)}" y2="${my}" stroke="${ov > 0 ? RED : TEAL}" stroke-width="6" stroke-linecap="round" opacity="0.9"/>`;
      out += `<circle cx="${mx}" cy="${my - 26}" r="13" fill="#fff" stroke="${ov > 0 ? RED : TEAL}" stroke-width="2"/>
        <text x="${mx}" y="${my - 21}" font-size="13" font-weight="700" fill="${ov > 0 ? RED : TEAL}" text-anchor="middle">${u}</text>`;
      out += `<text x="${mx}" y="${my + 24}" font-size="12" fill="${ov > 0 ? RED : MUTED}" text-anchor="middle">${ov > 0 ? "ov 1" : "ov 0"}</text>`;
    }
    // N4 as committed: the detour is now a real route, not a candidate.
    if (S.result.route) {
      const pts = routePoints(S.result.route, 0);
      out += `<polyline points="${pts}" fill="none" stroke="#ffffff" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/>`;
      out += `<polyline points="${pts}" fill="none" stroke="${TEAL}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/>`;
      out += `<text x="${cx(2)}" y="${cy(1) - 14}" font-size="12" font-weight="700" fill="${TEAL}" text-anchor="middle">N4</text>`;
    }
  }

  // placed cells
  for (const c of CELLS) {
    const p = S.placed[c.id];
    if (!p) continue;
    out += `<circle cx="${sx(c.x)}" cy="${sy(c.y)}" r="7" fill="${INK}"/>
      <text x="${sx(c.x) + 11}" y="${sy(c.y) + 5}" font-size="15" font-weight="700" fill="${INK}">${c.id}</text>`;
    if (!done) continue;
  }

  // the cell waiting to be placed: pulsing ring at its real coordinate
  if (cur) {
    out += `<circle cx="${sx(cur.x)}" cy="${sy(cur.y)}" r="11" fill="none" stroke="${AMBER}" stroke-width="2.4" stroke-dasharray="4 4"/>`;
    out += `<text x="${sx(cur.x) + 20}" y="${sy(cur.y) + 5}" font-size="14" font-weight="700" fill="${AMBER}">${cur.id} (${cur.x}, ${cur.y})</text>`;
  }

  // hit targets: tiles while placing, edges afterwards
  if (!done) {
    for (let i = 0; i < NX; i++) {
      for (let j = 0; j < NY; j++) {
        const bad = S.flash && S.flash.tile === `${i},${j}`;
        out += `<rect data-tile="${i},${j}" role="button" tabindex="0" aria-label="tile ${i},${j}" x="${sx(i * CW)}" y="${sy((j + 1) * CH)}" width="${CW * SC}" height="${CH * SC}" fill="${bad ? RED : "#000"}" fill-opacity="${bad ? 0.18 : 0.001}" stroke="${bad ? RED : "none"}" stroke-width="2" class="${bad ? "flash" : ""}" style="cursor:pointer"/>`;
      }
    }
  } else if (!S.result) {
    for (const [a, b] of edgeList()) {
      const ek = ekey(gk(a), gk(b));
      const vertical = a.i === b.i;
      out += `<line data-edge="${ek}" data-kind="${vertical ? "v" : "h"}" role="button" tabindex="0" aria-label="edge ${a.i},${a.j}-${b.i},${b.j}" x1="${cx(a.i)}" y1="${cy(a.j)}" x2="${cx(b.i)}" y2="${cy(b.j)}" stroke="#000" stroke-opacity="0.001" stroke-width="${vertical ? 14 : 22}" stroke-linecap="round" style="cursor:pointer"/>`;
    }
  }

  return out;
}

function stepBlock(title, body, done) {
  return `<div class="lab-step ${done ? "is-done" : ""}"><h3>${title}</h3>${body}</div>`;
}

function render() {
  if (!host) return;
  const L = str;
  const done = S.cursor >= S.order.length;
  const cur = done ? null : currentCell();

  const unitChips = CELLS.map((c) => {
    const placedOk = !!S.placed[c.id];
    const isCur = cur && cur.id === c.id;
    return `<span class="chip ${placedOk ? "ok" : ""} ${isCur ? "cur" : ""}">${c.id}
      <small>(${c.x}, ${c.y})</small></span>`;
  }).join("");

  const step1 = done
    ? `<p class="muted">${L.step1Idle}</p>`
    : `<p class="muted">${L.step1Hint} <strong>${cur.id} (${cur.x}, ${cur.y})</strong> — ${L.tileClickHint.replace("{id}", cur.id)}</p>`;

  const step2 = !done
    ? `<p class="muted">${L.step2Locked}</p>`
    : `<p class="muted">${L.step2Hint}</p><p class="mono">N3: P${S.placed.P ? "" : "?"} (0,0) → T (3,0)</p>`;

  const routeRadios = ["direct", "detour"]
    .map(
      (key) => `<label class="radio"><input type="radio" name="route" value="${key}" ${S.route === key ? "checked" : ""} ${done ? "" : "disabled"}> ${key === "direct" ? L.routeDirect : L.routeDetour}</label>`
    )
    .join("");
  const routeNote = S.route
    ? S.route === "detour" ? L.routePickDetour : L.routePickDirect
    : L.routeHint;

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
        <svg id="lab-svg" viewBox="0 0 700 360" role="group" aria-label="lab chip">${renderSvg()}</svg>
        <p class="legend"><span class="k tile"></span>${L.legendTile}
          <span class="k unit"></span>${L.legendUnit}
          <span class="k net"></span>${L.legendNet}
          <span class="k sel"></span>${L.legendEdge}</p>
      </div>
      <div class="lab-side">
        ${stepBlock(L.step1, `<p class="chips">${unitChips}</p>${step1}<p class="count">${L.placedCount.replace("{n}", Object.keys(S.placed).length)}</p>`, done)}
        ${stepBlock(L.step2, `${step2}<p class="count">${L.edgesSelected.replace("{n}", S.selected.size)}</p>`, done)}
        ${stepBlock(L.step3, `<p class="muted">${L.step3Hint}</p><div class="radios">${routeRadios}</div><p class="count">${routeNote}</p>`, !!S.result)}
        <div class="lab-actions">
          <button id="lab-submit" ${done ? "" : "disabled"}>${L.submit}</button>
          <button id="lab-reset" class="ghost">${L.reset}</button>
        </div>
        <p id="lab-msg" class="lab-msg ${S.flash ? S.flash.kind : ""}" role="status">${S.msg || ""}</p>
        ${result}
      </div>
    </div>`;

  bind();
}

function pct(n) {
  return n;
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
      if (edge) toggleEdge(edge.getAttribute("data-edge"), edge.getAttribute("data-kind"));
    });
    svg.addEventListener("keydown", (ev) => {
      if (ev.key !== "Enter" && ev.key !== " ") return;
      const el = ev.target.closest?.("[data-tile], [data-edge]");
      if (!el) return;
      ev.preventDefault();
      if (el.hasAttribute("data-tile")) place(el.getAttribute("data-tile"));
      else toggleEdge(el.getAttribute("data-edge"), el.getAttribute("data-kind"));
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
  for (const r of host.querySelectorAll('input[name="route"]')) {
    r.onchange = () => {
      S.route = r.value;
      render();
    };
  }
}

function fmt(template, vars) {
  return String(template).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

function place(tileKey) {
  if (S.result) return;
  const cur = currentCell();
  if (!cur) return;
  const [ci, cj] = tileKey.split(",").map(Number);
  const want = gcell(cur.x, cur.y);
  const vars = { id: cur.id, x: cur.x, y: cur.y, i: want.i, j: want.j, ci, cj };
  if (ci === want.i && cj === want.j) {
    S.placed[cur.id] = { i: want.i, j: want.j };
    S.cursor++;
    S.flash = null;
    S.msg = fmt(str.placedOk, vars);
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
  if (kind === "v") {
    const [a] = ek.split("|");
    const j = Number(a.split(",")[1]);
    S.msg = str.edgeNonRow.replace("{j}", Math.max(j, 1 - j));
    S.flash = { kind: "bad" };
    render();
    return;
  }
  if (S.selected.has(ek)) S.selected.delete(ek);
  else S.selected.add(ek);
  S.flash = null;
  S.msg = str.edgeToggled.replace("{n}", String(S.selected.size));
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
  if (!S.selected.size) {
    S.msg = L.needMore.replace("{what}", L.needEdges);
    S.flash = { kind: "bad" };
    render();
    return;
  }
  if (!S.route) {
    S.msg = L.needMore.replace("{what}", L.needRoute);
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

  const sum = rowEdges().reduce((acc, [a, b]) => {
    const ek = ekey(gk(a), gk(b));
    const u = usageBefore(ek) + (EXPECTED.includes(ek) ? 1 : 0);
    return acc + Math.max(0, u - CAP);
  }, 0);
  S.result = { ok: true, sum, route: "detour", add4: [] };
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
