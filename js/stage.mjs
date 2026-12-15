// Stage renderer for global-routing-lesson02.
// Every frame the engine replaces #stage's content with renderScene(scene, time, ...).
// Animation state is a pure function of the audio clock: each visual step is
// attached to the measured time of the narration phrase that explains it.

const INK = "#172b29";
const MUTED = "#60736d";
const TEAL = "#2d685f";
const AMBER = "#b45309";
const RED = "#9f1239";
const EDGE = "#64748b";
const GRID = "#94a3b8";

// The figure is a single drawing on one sheet; the annotation block sits beside
// it like a margin note, not in a second column separated by a rule.
const WORLD = {
  cut: { w: 12, h: 8, cw: 3, ch: 4, nx: 4, ny: 2, x0: 150, sc: 48, top: 76 },
  map: { w: 12, h: 8, cw: 3, ch: 4, nx: 4, ny: 2, x0: 150, sc: 48, top: 76 },
  edges: { w: 12, h: 8, cw: 3, ch: 4, nx: 4, ny: 2, x0: 150, sc: 48, top: 76 },
  tree: { w: 12, h: 8, cw: 3, ch: 4, nx: 4, ny: 2, x0: 150, sc: 48, top: 76 },
  capacity: { w: 12, h: 8, cw: 3, ch: 4, nx: 4, ny: 2, x0: 150, sc: 48, top: 76 },
  detour: { w: 12, h: 8, cw: 3, ch: 4, nx: 4, ny: 2, x0: 150, sc: 48, top: 76 },
  handoff: { w: 12, h: 6, cw: 3, ch: 3, nx: 4, ny: 2, x0: 150, sc: 48, top: 112 },
};

const UNITS = {
  A: { x: 1, y: 1 }, B: { x: 8, y: 1 }, C: { x: 1, y: 5 },
  D: { x: 8, y: 5 }, E: { x: 5, y: 3 }, F: { x: 6, y: 3 },
};

const LABELS = {
  zh: {
    cols: "横切：12 ÷ 3 = 4 列",
    rows: "纵切：8 ÷ 4 = 2 行",
    tiles: "4 × 2 = 8 个 GCell",
    split: ["全局布线：选一串格子", "详细布线：选轨道"],
    shapes: "版图图形",
    board: ["布线前", "几百万个图形", "连线 0 条"],
    formulaA: ["A 的中心 (1, 1)", "i = ⌊1/3⌋ = 0", "j = ⌊1/4⌋ = 0 → (0, 0)"],
    formulaD: ["D 的中心 (8, 5)", "i = ⌊8/3⌋ = 2", "j = ⌊5/4⌋ = 1 → (2, 1)"],
    formulaB: ["B 的 x = 8", "四舍五入 → 列 3", "列 3 覆盖 x 9–12，不含 8"],
    formulaF: ["F 的 x = 6 = 2 × 3", "压在列 1 / 列 2 分界", "向下取整 → 归右格 (2, 0)"],
    same: "B 与 F 同格：net 长度 0",
    rule: "共边 → 有边",
    noDiag: "斜对角 → 无边",
    hCount: "横 3 × 2 = 6 条",
    vCount: "竖 1 × 4 = 4 条",
    total: "共 10 条边",
    deg: ["四个角：2 条", "另外四格：3 条", "4 × 2 图：没有内部格"],
    graphReady: ["8 个点 · 10 条边", "单元 → 点", "net → 路径"],
    capTitle: "cap = 2",
    capWhy: ["边界宽 3，扣电源 / 地 / 间距", "能过的轨道有限"],
    usageTitle: "usage = 已有 net 数",
    ovTitle: "ov = max(0, usage − cap)",
    full: "用满 · 不溢出",
    metric: ["总溢出 = Σ ov(e) = 1", "不为 0 → rip-up / 改布局"],
    newChip: "新芯片 12 × 6",
    newGrid: "格子 3 × 3 → 4 列 × 2 行",
    ask: "S (5, 4) 落在哪一格？",
    treePair: ["A–C：1 条", "A–D：3 条"],
    treePath: "两个端子 → 一条路径",
    treeSum4: "1 + 3 = 4 条",
    treeGrow: "换连法：A–C，C–D",
    treeSum3: "1 + 2 = 3 条",
    treeSaved: "少走 A→D 的远路",
    treeRule: "树只要求连通",
    treeBranch: "分叉",
    treeSteiner: ["分叉落在端子上", "落到空格点 → Steiner"],
    treeHard: ["最短树 = NP-hard", "工具用近似"],
    detState: "第 0 行：2 / 3 / 2",
    detOv: "中间溢出 1",
    detWho: "让 net3 让路",
    detMoved: "net3 改走第 1 行",
    detAfter: "第 0 行：1 / 2 / 1",
    detZero: "总溢出 0",
    detCost: ["net3：3 条 → 5 条", "多走 2 条边"],
    detLoop: ["拆 → 换路 → 重算", "直到溢出归零"],
    detTry: "点两条路，自己试",
    detTryTrial: "点另一条，比较两个数",
    detLen: "长度",
    detTotalTpl: "总溢出 {n}",
    route0: "直走第 0 行",
    route1: "绕第 1 行",
    netName: "net",
    axisX: "x",
    axisY: "y",
    lab: "实验",
  },
  en: {
    cols: "cut across: 12 ÷ 3 = 4 columns",
    rows: "cut up: 8 ÷ 4 = 2 rows",
    tiles: "4 × 2 = 8 GCells",
    split: ["Global routing: choose tiles", "Detailed routing: choose tracks"],
    shapes: "layout shapes",
    board: ["Before routing", "a few million shapes", "0 connections"],
    formulaA: ["A centre (1, 1)", "i = ⌊1/3⌋ = 0", "j = ⌊1/4⌋ = 0 → (0, 0)"],
    formulaD: ["D centre (8, 5)", "i = ⌊8/3⌋ = 2", "j = ⌊5/4⌋ = 1 → (2, 1)"],
    formulaB: ["B at x = 8", "rounding → column 3", "column 3 spans x 9–12, not 8"],
    formulaF: ["F at x = 6 = 2 × 3", "sits on the 1 | 2 boundary", "floor → right tile (2, 0)"],
    same: "B and F share a tile: zero-length net",
    rule: "shared boundary → edge",
    noDiag: "diagonal → no edge",
    hCount: "3 horizontal × 2 rows = 6",
    vCount: "1 vertical × 4 columns = 4",
    total: "10 edges in total",
    deg: ["corners: 2 edges", "the other four: 3", "a 4 × 2 graph has no inner tile"],
    graphReady: ["8 nodes · 10 edges", "cell → node", "net → path"],
    capTitle: "cap = 2",
    capWhy: ["boundary 3 wide, minus power / ground / spacing", "only a few tracks fit"],
    usageTitle: "usage = nets already assigned",
    ovTitle: "ov = max(0, usage − cap)",
    full: "full · no overflow",
    metric: ["total overflow = Σ ov(e) = 1", "if not zero → rip up / re-place"],
    newChip: "new chip 12 × 6",
    newGrid: "tiles 3 × 3 → 4 columns × 2 rows",
    ask: "which tile holds S (5, 4)?",
    treePair: ["A–C: 1 edge", "A–D: 3 edges"],
    treePath: "two terminals → one path",
    treeSum4: "1 + 3 = 4 edges",
    treeGrow: "regrow: A–C, C–D",
    treeSum3: "1 + 2 = 3 edges",
    treeSaved: "skip the long way A→D",
    treeRule: "a tree only has to connect",
    treeBranch: "branch",
    treeSteiner: ["branch lands on a terminal", "on an empty point → Steiner"],
    treeHard: ["shortest tree: NP-hard", "tools approximate"],
    detState: "row 0: 2 / 3 / 2",
    detOv: "the middle edge overflows",
    detWho: "net3 gives way",
    detMoved: "net3 borrows row 1",
    detAfter: "row 0: 1 / 2 / 1",
    detZero: "total overflow 0",
    detCost: ["net3: 3 edges → 5", "two edges longer"],
    detLoop: ["rip up → reroute → recount", "until overflow is zero"],
    detTry: "tap either route",
    detTryTrial: "tap the other route to compare",
    detLen: "length",
    detTotalTpl: "total overflow {n}",
    route0: "stay on row 0",
    route1: "borrow row 1",
    netName: "net",
    axisX: "x",
    axisY: "y",
    lab: "lab",
  },
};

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (t) => t * t * (3 - 2 * t);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const r2 = (v) => Math.round(v * 100) / 100;

/** opacity ramp measured from the start of the scene, not from a narration cue */
function entry(scene, time, dur = 0.7) {
  return clamp01((time - (scene?.start ?? 0)) / dur);
}

function cueMap(scene) {
  const m = {};
  for (const c of scene.cues || []) m[c.action] = c.at;
  return m;
}

/** End of the sentence that owns a cue. Animations timed to this span the whole
 *  line instead of finishing in the first half second and leaving the frame
 *  still while the voice is still explaining. */
function cueEnd(scene, action) {
  const c = (scene.cues || []).find((x) => x.action === action);
  if (!c) return null;
  const u = (scene.utterances || []).find((x) => x.id === c.utterance);
  return u ? u.end : null;
}

/** deterministic pseudo-random for the "millions of shapes" texture */
function noise(i) {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function geo(cfg) {
  const bottom = cfg.top + cfg.h * cfg.sc;
  return {
    ...cfg,
    bottom,
    sx: (x) => r2(cfg.x0 + x * cfg.sc),
    sy: (y) => r2(bottom - y * cfg.sc),
    cx: (i) => r2(cfg.x0 + (i + 0.5) * cfg.cw * cfg.sc),
    cy: (j) => r2(bottom - (j + 0.5) * cfg.ch * cfg.sc),
  };
}

function axis(g, L) {
  let out = "";
  for (let x = 0; x <= g.w; x += g.cw) {
    out += `<line x1="${g.sx(x)}" y1="${g.bottom + 6}" x2="${g.sx(x)}" y2="${g.bottom + 12}" stroke="${GRID}" stroke-width="1"/>`;
    out += `<text x="${g.sx(x)}" y="${g.bottom + 28}" font-size="13" fill="${MUTED}" text-anchor="middle">${x}</text>`;
  }
  for (let y = 0; y <= g.h; y += g.ch) {
    out += `<line x1="${g.sx(0) - 12}" y1="${g.sy(y)}" x2="${g.sx(0) - 6}" y2="${g.sy(y)}" stroke="${GRID}" stroke-width="1"/>`;
    out += `<text x="${g.sx(0) - 18}" y="${g.sy(y) + 5}" font-size="13" fill="${MUTED}" text-anchor="end">${y}</text>`;
  }
  // Axis letters sit on the tick row, right-aligned, so they never run into the
  // annotation block beside the figure.
  out += `<text x="${g.sx(g.w)}" y="${g.bottom + 44}" font-size="12" fill="${MUTED}" text-anchor="end" font-style="italic">${esc(L.axisX)}</text>`;
  out += `<text x="${g.sx(0) - 34}" y="${g.sy(g.h) - 12}" font-size="12" fill="${MUTED}" text-anchor="middle" font-style="italic">${esc(L.axisY)}</text>`;
  return out;
}

function chipBase(g) {
  return `<rect x="${g.sx(0)}" y="${g.sy(g.h)}" width="${g.w * g.sc}" height="${g.h * g.sc}" fill="#ffffff" stroke="#475569" stroke-width="1.6"/>`;
}

function tileRects(g, opacity = 1) {
  let out = "";
  for (let i = 0; i < g.nx; i++) {
    for (let j = 0; j < g.ny; j++) {
      const fill = (i + j) % 2 === 0 ? "#f6f8fb" : "#edf1f4";
      out += `<rect x="${g.sx(i * g.cw)}" y="${g.sy((j + 1) * g.ch)}" width="${g.cw * g.sc}" height="${g.ch * g.sc}" fill="${fill}" opacity="${opacity}"/>`;
    }
  }
  return out;
}

function tileCorner(g, i, j, fill = "#a9b6bf") {
  return `<text x="${g.sx(i * g.cw) + 7}" y="${g.sy((j + 1) * g.ch) + 18}" font-size="11.5" fill="${fill}">(${i},${j})</text>`;
}

function tileLabel(g, i, j, text, fill = MUTED, size = 12, dy = 0) {
  return `<text x="${g.cx(i)}" y="${g.cy(j) + dy}" font-size="${size}" fill="${fill}" text-anchor="middle">${esc(text)}</text>`;
}

function tileOutline(g, i, j, color, dash = "5 4", width = 2) {
  return `<rect x="${g.sx(i * g.cw) + 2}" y="${g.sy((j + 1) * g.ch) + 2}" width="${g.cw * g.sc - 4}" height="${g.ch * g.sc - 4}" fill="none" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}"/>`;
}

function edgeLine(g, a, b, color = EDGE, width = 3, dash = "") {
  const d = dash ? ` stroke-dasharray="${dash}"` : "";
  return `<line x1="${g.cx(a[0])}" y1="${g.cy(a[1])}" x2="${g.cx(b[0])}" y2="${g.cy(b[1])}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"${d}/>`;
}

function dot(g, id, opacity = 1, color = INK, radius = 6) {
  const u = UNITS[id];
  return `<g opacity="${r2(opacity)}"><circle cx="${g.sx(u.x)}" cy="${g.sy(u.y)}" r="${radius}" fill="${color}"/>
  <text x="${g.sx(u.x) + 9}" y="${g.sy(u.y) - 8}" font-size="14" font-weight="600" fill="${INK}">${id}</text></g>`;
}

/** Margin note beside the figure: no rule, no box, narrow, starting level with
 *  the drawing's top edge so it reads as a note pinned to one figure rather
 *  than the right half of a two-column page. The chapter line stays for the
 *  whole scene, so the margin is never an empty column while a cue is pending. */
function buildPanel(list, x = 750, top = 92, header = "") {
  let y = top;
  let out = "";
  if (header) {
    out += `<text x="${x}" y="${y}" font-size="12" fill="#8c9a95" letter-spacing="1.4">${esc(header)}</text>`;
    y += 26;
  }
  let first = true;
  for (const item of list) {
    if (!item) {
      y += 9;
      first = false;
      continue;
    }
    const gap = item.gap || 27;
    const size = item.size || 14.5;
    const o = item.opacity == null ? 1 : item.opacity;
    const tick = first && o > 0.4
      ? `<rect x="${x - 12}" y="${r2(y - size + 1)}" width="2.5" height="${size}" fill="${TEAL}"/>`
      : "";
    out += `<g opacity="${r2(o)}">${tick}<text x="${x}" y="${y}" font-size="${size}" fill="${item.fill || INK}" font-weight="${item.weight || 400}">${esc(item.text)}</text></g>`;
    y += gap;
    first = false;
  }
  return out;
}

/** A terminal sitting on a tile centre: white disc with the letter inside. */
function term(g, i, j, label, color = INK, r = 16) {
  return `<circle cx="${g.cx(i)}" cy="${g.cy(j)}" r="${r}" fill="#ffffff" stroke="${color}" stroke-width="2.6"/>
    <text x="${g.cx(i)}" y="${g.cy(j) + 5}" font-size="13.5" font-weight="700" fill="${color}" text-anchor="middle" style="stroke:none">${esc(label)}</text>`;
}

/** Reveal a tile-to-tile polyline one segment at a time, with a nib at the head.
 *  A route that "teleports" reads as a diagram; a route that is drawn reads as
 *  a decision being made, which is what these two chapters are about. */
function growPath(g, pts, progress, color, width = 5, dash = "", dy = 0) {
  const n = pts.length - 1;
  const t = clamp01(progress) * n;
  const da = dash ? ` stroke-dasharray="${dash}"` : "";
  let out = "";
  for (let k = 0; k < n; k++) {
    const local = clamp01(t - k);
    if (local <= 0) break;
    const ax = g.cx(pts[k][0]), ay = g.cy(pts[k][1]) + dy;
    const bx = g.cx(pts[k + 1][0]), by = g.cy(pts[k + 1][1]) + dy;
    const ex = r2(ax + (bx - ax) * local), ey = r2(ay + (by - ay) * local);
    out += `<line x1="${r2(ax)}" y1="${r2(ay)}" x2="${ex}" y2="${ey}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"${da}/>`;
    if (local < 0.999) out += `<circle cx="${ex}" cy="${ey}" r="${r2(width * 0.72)}" fill="${color}"/>`;
  }
  return out;
}

/** Small white badge with a number, used to label route lengths in place. */
function badge(x, y, text, color, r = 12) {
  return `<circle cx="${r2(x)}" cy="${r2(y)}" r="${r}" fill="#ffffff" stroke="${color}" stroke-width="1.8"/>
    <text x="${r2(x)}" y="${r2(y) + 4.5}" font-size="12.5" font-weight="700" fill="${color}" text-anchor="middle" style="stroke:none">${esc(text)}</text>`;
}

/** A finished route that keeps moving: dashes travel along the polyline so the
 *  wire still reads as a connection carrying something, not a frozen stroke. */
function flowLine(g, pts, color, width, time, opts = {}) {
  const { dash = 9, gap = 9, speed = 34, dy = 0, opacity = 1 } = opts;
  const d = pts.map((q, k) => `${k ? "L" : "M"} ${g.cx(q[0])} ${r2(g.cy(q[1]) + dy)}`).join(" ");
  const period = dash + gap;
  const off = r2(-((time * speed) % period));
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"
    stroke-dasharray="${dash} ${gap}" stroke-dashoffset="${off}" opacity="${r2(opacity)}"/>`;
}

/** Slow breathing ring: marks the thing under discussion without a jump cut. */
function pulseRing(x, y, base, amp, time, color, opacity = 1, width = 2) {
  const r = base + amp * (0.5 + 0.5 * Math.sin(time * 3.1));
  return `<circle cx="${r2(x)}" cy="${r2(y)}" r="${r2(r)}" fill="none" stroke="${color}" stroke-width="${width}" opacity="${r2(opacity)}"/>`;
}

function viewCut(g, time, cues, L, data, scene) {
  const at = (a) => (cues[a] == null ? -100 : cues[a]);
  const p = (a, d = 0.5) => clamp01((time - at(a)) / d);
  // A floor, so the poster frame is not an empty sheet before play is pressed.
  const chip = Math.max(entry(scene, time, 0.55), p("chip", 0.6), 0.62);
  const colsP = p("cols", 1.0);
  const rowsP = p("rows", 0.8);
  const tilesP = p("tiles", 0.6);
  const splitP = p("split", 0.8);

  let out = `<g opacity="${r2(chip)}">${chipBase(g)}`;
  // Before any cut: a slow scan pass crossing the die, so the opening line about
  // "millions of shapes" has something moving on screen.
  const sweepOn = clamp01((time - 0.5) / 0.6) * (1 - clamp01((colsP - 0.02) / 0.25));
  if (sweepOn > 0.01) {
    const bx = g.sx(0) + ((time * 0.3) % 1) * (g.sx(g.w) - g.sx(0));
    const bw = 1.2 * g.sc;
    const x0 = Math.max(g.sx(0), bx - bw / 2), x1 = Math.min(g.sx(g.w), bx + bw / 2);
    if (x1 > x0) out += `<rect x="${r2(x0)}" y="${g.sy(g.h)}" width="${r2(x1 - x0)}" height="${g.h * g.sc}" fill="#2d685f" opacity="${r2(0.1 * sweepOn)}"/>`;
  }
  // The floorplan before routing: standard cells sit in rows, with a few macro
  // blocks dropped on top. Reads as a chip, not as uniform noise, and stays
  // under ~300 nodes so the frame can be rebuilt every tick.
  const fade = 1 - clamp01(tilesP * 0.62);
  if (fade > 0.02) {
    const ROWS = 11;
    const RH = g.h / ROWS;
    let cells = "";
    for (let r = 0; r < ROWS; r++) {
      let x = 0;
      let k = 0;
      while (x < g.w - 0.05) {
        const w = Math.min(0.16 + noise(r * 37 + k * 11) * 0.62, g.w - 0.04 - x);
        const shade = noise(r * 13 + k * 29);
        const fill = shade > 0.62 ? "#c3cfdb" : shade > 0.3 ? "#d4dde7" : "#e1e8ef";
        cells += `<rect x="${r2(g.sx(x))}" y="${r2(g.sy((r + 1) * RH) + 1.2)}" width="${r2(Math.max(2, w * g.sc - 1.6))}" height="${r2(RH * g.sc - 2.6)}" fill="${fill}" opacity="${r2(0.96 * fade)}"/>`;
        x += w + 0.035;
        k++;
      }
    }
    for (let k = 0; k < 8; k++) {
      const mx = 0.35 + noise(k * 17 + 3) * 10.2;
      const my = 0.3 + noise(k * 23 + 9) * 6.2;
      const mw = 0.75 + noise(k * 31 + 5) * 1.15;
      const mh = 0.95 + noise(k * 41 + 7) * 1.35;
      cells += `<rect x="${r2(g.sx(mx))}" y="${r2(g.sy(my + mh))}" width="${r2(mw * g.sc)}" height="${r2(mh * g.sc)}" fill="#a9b9c8" opacity="${r2(0.94 * fade)}"/>`;
    }
    out += cells;
  }
  out += `</g>`;
  out += `<g opacity="${r2(clamp01(chip * 1.2))}">${axis(g, L)}</g>`;

  // tiles fill in a diagonal wave rather than all at once, so the cut reads as
  // producing tiles one after another
  for (let i = 0; i < g.nx; i++) {
    for (let j = 0; j < g.ny; j++) {
      const tp = clamp01((tilesP - (i + j) * 0.1) / 0.5);
      if (tp <= 0) continue;
      const fill = (i + j) % 2 === 0 ? "#f6f8fb" : "#edf1f4";
      out += `<rect x="${g.sx(i * g.cw)}" y="${g.sy((j + 1) * g.ch)}" width="${g.cw * g.sc}" height="${g.ch * g.sc}" fill="${fill}" opacity="${r2(tp * 0.78)}"/>`;
    }
  }

  // vertical cuts, staggered
  for (let k = 0; k < g.nx - 1; k++) {
    const local = clamp01((colsP - k * 0.22) / 0.5);
    if (local <= 0) continue;
    const x = (k + 1) * g.cw;
    const yh = r2(g.sy(g.h) + (g.bottom - g.sy(g.h)) * local);
    out += `<line x1="${g.sx(x)}" y1="${g.sy(g.h)}" x2="${g.sx(x)}" y2="${yh}" stroke="${INK}" stroke-width="2.4"/>`;
    if (local < 0.995) out += `<circle cx="${g.sx(x)}" cy="${yh}" r="3.6" fill="${INK}"/>`;
  }
  // horizontal cuts
  for (let k = 0; k < g.ny - 1; k++) {
    const local = clamp01((rowsP - k * 0.22) / 0.5);
    if (local <= 0) continue;
    const y = (k + 1) * g.ch;
    const xh = r2(g.sx(0) + (g.sx(g.w) - g.sx(0)) * local);
    out += `<line x1="${g.sx(0)}" y1="${g.sy(y)}" x2="${xh}" y2="${g.sy(y)}" stroke="${INK}" stroke-width="2.4"/>`;
    if (local < 0.995) out += `<circle cx="${xh}" cy="${g.sy(y)}" r="3.6" fill="${INK}"/>`;
  }
  // chip outline redrawn above cuts
  out += `<rect x="${g.sx(0)}" y="${g.sy(g.h)}" width="${g.w * g.sc}" height="${g.h * g.sc}" fill="none" stroke="${INK}" stroke-width="2.6"/>`;

  for (let i = 0; i < g.nx; i++) {
    for (let j = 0; j < g.ny; j++) {
      const lp = clamp01((tilesP - (i + j) * 0.1) / 0.4);
      if (lp > 0) out += `<g opacity="${r2(lp)}">${tileCorner(g, i, j)}</g>`;
    }
  }
  const labP = p("labels", 0.6);
  if (labP > 0) {
    out += `<g opacity="${r2(labP)}">
      ${tileOutline(g, 1, 1, TEAL, "6 4", 2.6)}
      <line x1="${g.cx(1)}" y1="${g.sy(g.h) - 4}" x2="${g.cx(1)}" y2="${g.sy(g.h) - 26}" stroke="${TEAL}" stroke-width="1.6"/>
      <text x="${g.cx(1)}" y="${g.sy(g.h) - 32}" font-size="14" font-weight="700" fill="${TEAL}" text-anchor="middle">GCell (1, 1)</text>
      ${pulseRing(g.cx(1), g.cy(1), 24, 4, time, TEAL, 0.5, 1.6)}</g>`;
  }

  const lines = [];
  const boardP = clamp01((chip - 0.55) / 0.35) * (1 - clamp01(colsP * 1.5));
  if (boardP > 0.02) {
    lines.push({ text: L.board[0], size: 12, fill: MUTED, opacity: r2(boardP), gap: 20 });
    lines.push({ text: L.board[1], size: 20, weight: 700, fill: INK, opacity: r2(boardP), gap: 30 });
    lines.push({ text: L.board[2], size: 15, fill: TEAL, opacity: r2(boardP), gap: 20 });
  }
  if (colsP > 0.1) lines.push({ text: L.cols, fill: TEAL, weight: 600 });
  if (rowsP > 0.1) lines.push({ text: L.rows, fill: TEAL, weight: 600 });
  if (tilesP > 0.1) lines.push({ text: L.tiles, size: 19, weight: 700, gap: 40 });
  if (splitP > 0.05) {
    lines.push(null);
    lines.push({ text: L.split[0], size: 15, fill: INK, gap: 26 });
    lines.push({ text: "↓", size: 15, fill: AMBER, gap: 24 });
    lines.push({ text: L.split[1], size: 15, fill: INK });
  }
  return out + buildPanel(lines, 750, 92, `${scene.chapter} · ${scene.title}`);
}

function viewMap(g, time, cues, L, data, scene) {
  const at = (a) => (cues[a] == null ? -100 : cues[a]);
  const p = (a, d = 0.5) => clamp01((time - at(a)) / d);
  const ids = ["A", "B", "C", "D", "E", "F"];

  let out = chipBase(g) + tileRects(g, 1);
  for (let i = 0; i < g.nx; i++) {
    for (let j = 0; j < g.ny; j++) out += tileCorner(g, i, j);
  }
  out += axis(g, L);
  out += `<rect x="${g.sx(0)}" y="${g.sy(g.h)}" width="${g.w * g.sc}" height="${g.h * g.sc}" fill="none" stroke="${INK}" stroke-width="2.2"/>`;

  // units appear one by one
  ids.forEach((id, k) => {
    const pv = clamp01((p("units", 0.7) - k * 0.12) / 0.4);
    if (pv > 0) out += dot(g, id, pv);
  });

  // The floor rule acted out while it is spoken: a column band steps along x in
  // widths of 3, a row band steps up y in heights of 4, each carrying its index.
  const rulerP = p("units", 0.5) * (1 - p("a", 0.4));
  if (rulerP > 0.02) {
    const since = time - at("units");
    const ci = Math.floor(since * 0.52) % g.nx;
    const cx0 = g.sx(ci * g.cw), cx1 = g.sx((ci + 1) * g.cw);
    out += `<g opacity="${r2(rulerP * 0.95)}">
      <rect x="${cx0}" y="${g.sy(g.h)}" width="${cx1 - cx0}" height="${g.h * g.sc}" fill="${TEAL}" opacity="0.07"/>
      <line x1="${cx0}" y1="${r2(g.sy(g.h) - 8)}" x2="${cx1}" y2="${r2(g.sy(g.h) - 8)}" stroke="${TEAL}" stroke-width="2.6"/>
      <text x="${(cx0 + cx1) / 2}" y="${r2(g.sy(g.h) - 15)}" font-size="12.5" font-weight="700" fill="${TEAL}" text-anchor="middle">i = ⌊x / 3⌋ = ${ci}</text></g>`;
    const rj = Math.floor(since * 0.4) % g.ny;
    const ry0 = g.sy((rj + 1) * g.ch), ry1 = g.sy(rj * g.ch);
    out += `<g opacity="${r2(rulerP * 0.95)}">
      <rect x="${g.sx(0)}" y="${ry0}" width="${g.w * g.sc}" height="${ry1 - ry0}" fill="${AMBER}" opacity="0.05"/>
      <line x1="${r2(g.sx(0) - 8)}" y1="${ry0}" x2="${r2(g.sx(0) - 8)}" y2="${ry1}" stroke="${AMBER}" stroke-width="2.6"/>
      <text x="${r2(g.sx(0) - 13)}" y="${(ry0 + ry1) / 2 + 4}" font-size="12.5" font-weight="700" fill="${AMBER}" text-anchor="end">j = ⌊y / 4⌋ = ${rj}</text></g>`;
  }

  const marks = [];
  // Two stages per cell: the pointer lands on the cell while it is being named,
  // the arithmetic is written into the panel only when the voice reaches it.
  // Once a step is over its marks drop to 40% so the panel shows the current
  // step instead of twelve stacked lines.
  const decay = (a) => 1 - 0.6 * clamp01((time - at(a) - 6.5) / 3.5);
  const mapStep = (act, resAct, id, formulaLines, tile, note) => {
    const pv = p(act, 0.5);
    if (pv <= 0) return;
    const dv = decay(act);
    const u = UNITS[id];
    const ax = g.sx(u.x), ay = g.sy(u.y);
    // Decompose the point on the two axes: the drop to x and the run to y are
    // the two floors the rule performs, drawn instead of recited.
    const pp = clamp01((time - at(act)) / 1.2);
    out += `<g opacity="${r2(pv * dv)}">
      <line x1="${ax}" y1="${ay}" x2="${ax}" y2="${r2(ay + (g.sy(0) - ay) * pp)}" stroke="${AMBER}" stroke-width="1.3" stroke-dasharray="3 4" opacity="0.85"/>
      <line x1="${ax}" y1="${ay}" x2="${r2(ax + (g.sx(0) - ax) * pp)}" y2="${ay}" stroke="${AMBER}" stroke-width="1.3" stroke-dasharray="3 4" opacity="0.85"/>
      <line x1="${ax}" y1="${ay}" x2="${g.cx(tile[0])}" y2="${g.cy(tile[1])}" stroke="${AMBER}" stroke-width="1.6" stroke-dasharray="4 4"/>
      ${tileOutline(g, tile[0], tile[1], AMBER, "6 4", 2.4)}
      ${pulseRing(g.cx(tile[0]), g.cy(tile[1]), 17, 4, time, AMBER, 0.5, 1.4)}
      <circle cx="${g.cx(tile[0])}" cy="${g.cy(tile[1])}" r="4.5" fill="${AMBER}"/></g>`;
    const pr = resAct ? p(resAct, 0.5) : pv;
    if (pr <= 0) return;
    const dr = decay(resAct || act);
    if (marks.length) marks.push({ text: "", gap: 12 });
    marks.push(...formulaLines.map((t) => ({ text: t, size: 14.5, fill: INK, opacity: r2(pr * dr) })));
  };

  if (p("a") > 0) mapStep("a", "a-res", "A", L.formulaA, [0, 0]);
  if (p("d") > 0) mapStep("d", "d-res", "D", L.formulaD, [2, 1]);

  // B: rounding comparison
  const pb = p("b", 0.5) * decay("b");
  if (pb > 0) {
    out += `<g opacity="${r2(pb)}">
      <rect x="${g.sx(9)}" y="${g.sy(4)}" width="${g.cw * g.sc}" height="${g.ch * g.sc}" fill="none" stroke="${RED}" stroke-width="2" stroke-dasharray="4 4"/>
      <text x="${g.cx(3)}" y="${g.cy(0) + 5}" font-size="22" fill="${RED}" text-anchor="middle" opacity="0.75">✕</text>
      <line x1="${g.sx(8)}" y1="${g.sy(1) - 26}" x2="${g.sx(8)}" y2="${g.sy(1) - 8}" stroke="${RED}" stroke-width="1.6" stroke-dasharray="3 3"/>
      <text x="${g.sx(8) - 11}" y="${g.sy(1) + 4}" font-size="12.5" fill="${RED}" text-anchor="end">x = 8</text></g>`;
    if (pb > 0.4) {
      out += `<g opacity="${r2(clamp01((pb - 0.4) / 0.6))}">${tileOutline(g, 2, 0, AMBER, "6 4", 2.4)}</g>`;
    }
    marks.push({ text: "", gap: 12 });
    marks.push(...L.formulaB.map((t) => ({ text: t, size: 14.5, fill: INK })));
  }

  // F on the boundary
  const pf = p("f", 0.5) * decay("f");
  if (pf > 0) {
    out += `<g opacity="${r2(pf)}">
      <line x1="${g.sx(6)}" y1="${g.sy(0)}" x2="${g.sx(6)}" y2="${g.sy(g.h)}" stroke="${AMBER}" stroke-width="2.6" stroke-dasharray="7 5"/>
      <text x="${g.sx(6) + 9}" y="${g.sy(g.h) - 9}" font-size="13" font-weight="600" fill="${AMBER}">x = 6</text></g>`;
    const pr = p("f-res", 0.5);
    if (pr > 0) {
      marks.push({ text: "", gap: 12 });
      marks.push(...L.formulaF.map((t) => ({ text: t, size: 14.5, fill: INK, opacity: pr })));
    }
  }

  // B and F in the same tile
  const ps = p("same", 0.5);
  if (ps > 0) {
    out += `<g opacity="${r2(ps)}">
      ${tileOutline(g, 2, 0, TEAL, "6 4", 3)}
      <circle cx="${g.sx(8)}" cy="${g.sy(1)}" r="12" fill="none" stroke="${TEAL}" stroke-width="2.2"/>
      <circle cx="${g.sx(6)}" cy="${g.sy(3)}" r="12" fill="none" stroke="${TEAL}" stroke-width="2.2"/>
      </g>`;
    marks.push({ text: L.same, size: 15, fill: TEAL, weight: 600 });
  }

  return out + buildPanel(marks, 750, 92, `${scene.chapter} · ${scene.title}`);
}

function viewEdges(g, time, cues, L, data, scene) {
  const at = (a) => (cues[a] == null ? -100 : cues[a]);
  const p = (a, d = 0.5) => clamp01((time - at(a)) / d);

  let out = chipBase(g) + tileRects(g, 1);
  out += axis(g, L);
  out += `<rect x="${g.sx(0)}" y="${g.sy(g.h)}" width="${g.w * g.sc}" height="${g.h * g.sc}" fill="none" stroke="${INK}" stroke-width="2.2"/>`;
  for (let i = 0; i < g.nx; i++) {
    for (let j = 0; j < g.ny; j++) out += tileCorner(g, i, j);
  }

  const marks = [];

  // adjacency rule: one solid example + one rejected diagonal
  if (p("rule") > 0) {
    const br = 0.5 + 0.5 * Math.sin(time * 3.0);
    out += `<g opacity="${r2(p("rule"))}">
      <line x1="${g.sx(g.cw)}" y1="${g.sy(0)}" x2="${g.sx(g.cw)}" y2="${g.sy(g.ch)}" stroke="${TEAL}" stroke-width="5" opacity="${r2(0.14 + 0.24 * br)}"/>
      ${edgeLine(g, [0, 0], [1, 0], TEAL, 5)}
      <text x="${r2((g.cx(0) + g.cx(1)) / 2)}" y="${g.cy(0) + 26}" font-size="13" fill="${TEAL}" text-anchor="middle">${esc(L.rule)}</text></g>`;
  }
  if (p("noDiag") > 0) {
    out += `<g opacity="${r2(p("noDiag"))}">
      ${pulseRing((g.cx(0) + g.cx(1)) / 2, (g.cy(0) + g.cy(1)) / 2, 16, 5, time, RED, 0.45, 1.6)}
      <line x1="${g.cx(0)}" y1="${g.cy(0)}" x2="${g.cx(1)}" y2="${g.cy(1)}" stroke="${RED}" stroke-width="2" stroke-dasharray="6 5"/>
      <text x="${r2((g.cx(0) + g.cx(1)) / 2)}" y="${r2((g.cy(0) + g.cy(1)) / 2) + 6}" font-size="20" fill="${RED}" text-anchor="middle">✕</text>
      </g>`;
    marks.push({ text: L.noDiag, size: 14, fill: RED });
  }

  // An edge is drawn from one node to the next, with a nib at the head. Appearing
  // as a whole line reads as a still diagram; being drawn reads as a rule applied
  // to one neighbour at a time, which is what the voice is counting.
  const growEdge = (a, b, pv, color, w = 4) => {
    const ax = g.cx(a[0]), ay = g.cy(a[1]), bx = g.cx(b[0]), by = g.cy(b[1]);
    const x2 = r2(ax + (bx - ax) * pv), y2 = r2(ay + (by - ay) * pv);
    return `<line x1="${r2(ax)}" y1="${r2(ay)}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`
      + (pv < 0.995 ? `<circle cx="${x2}" cy="${y2}" r="${r2(w * 0.62)}" fill="${color}"/>` : "");
  };
  const spanOf = (a, fallback = 0.5) => {
    const e = cueEnd(scene, a);
    return e ? Math.max(fallback, Math.min(8, (e - at(a)) * 0.85)) : fallback;
  };

  // horizontal edges, staggered across the sentence
  const hList = [];
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx - 1; i++) hList.push([[i, j], [i + 1, j]]);
  const hDur = spanOf("h", 1.1);
  hList.forEach((e, k) => {
    const pv = clamp01((time - at("h") - k * (hDur * 0.06)) / 0.5);
    if (pv <= 0) return;
    out += growEdge(e[0], e[1], pv, EDGE, 4);
  });

  // vertical edges, staggered
  const vList = [];
  for (let i = 0; i < g.nx; i++) for (let j = 0; j < g.ny - 1; j++) vList.push([[i, j], [i, j + 1]]);
  const vDur = spanOf("v", 1.1);
  vList.forEach((e, k) => {
    const pv = clamp01((time - at("v") - k * (vDur * 0.09)) / 0.5);
    if (pv <= 0) return;
    out += growEdge(e[0], e[1], pv, EDGE, 4);
  });

  if (p("h") > 0.1) marks.push({ text: L.hCount, size: 15, fill: INK });
  if (p("v") > 0.1) marks.push({ text: L.vCount, size: 15, fill: INK });
  if (p("count") > 0.05) {
    marks.push({ text: L.total, size: 19, weight: 700, fill: TEAL, opacity: r2(p("count")) });
  }

  // degrees
  if (p("deg") > 0) {
    const degs = { "0,0": 2, "1,0": 3, "2,0": 3, "3,0": 2, "0,1": 2, "1,1": 3, "2,1": 3, "3,1": 2 };
    const pv = p("deg", 0.7);
    let nodes = "";
    Object.entries(degs).forEach(([k, d], k2) => {
      const [i, j] = k.split(",").map(Number);
      const dv = clamp01((pv * 1.9) - k2 * 0.09);
      if (dv <= 0) return;
      const rr = r2(15 * ease(dv));
      nodes += `<g opacity="${r2(dv)}"><circle cx="${g.cx(i)}" cy="${g.cy(j)}" r="${rr}" fill="#ffffff" stroke="${d === 3 ? AMBER : TEAL}" stroke-width="${d === 3 ? 2.6 : 2}"/>
        <text x="${g.cx(i)}" y="${g.cy(j) + 5}" font-size="14" font-weight="700" fill="${d === 3 ? AMBER : TEAL}" text-anchor="middle">${d}</text></g>`;
    });
    out += nodes;
    marks.push({ text: L.deg[0], size: 15, fill: TEAL });
    marks.push({ text: L.deg[1], size: 15, fill: AMBER, weight: 600 });
    marks.push({ text: L.deg[2], size: 13, fill: MUTED });
  }

  // units + one forced path (A–B share row 0, so the path is unique)
  const pu = p("units", 0.6);
  if (pu > 0) {
    ["A", "B", "C", "D", "E", "F"].forEach((id, k) => {
      const pv = clamp01((pu - k * 0.1) / 0.4);
      if (pv > 0) out += dot(g, id, pv, INK, 8);
    });
    const pf = clamp01((pu - 0.45) / 0.55);
    if (pf > 0) {
      out += `<g opacity="${r2(pf)}">
        ${edgeLine(g, [0, 0], [1, 0], AMBER, 5)}
        ${edgeLine(g, [1, 0], [2, 0], AMBER, 5)}
        ${flowLine(g, [[0, 0], [1, 0], [2, 0]], "#ffffff", 1.8, time, { dash: 4, gap: 22, speed: 40, opacity: 0.9 })}
        <text x="${r2((g.cx(0) + g.cx(2)) / 2)}" y="${g.cy(0) - 20}" font-size="14" font-weight="600" fill="${AMBER}" text-anchor="middle">A → B</text></g>`;
    }
    marks.push({ text: L.graphReady[0], size: 15, fill: INK, weight: 600 });
    marks.push({ text: L.graphReady[1], size: 14, fill: MUTED });
    marks.push({ text: L.graphReady[2], size: 14, fill: MUTED });
  }

  return out + buildPanel(marks, 750, 92, `${scene.chapter} · ${scene.title}`);
}

const TREE_C = { a: "#1d4ed8", d: "#6d28d9", t: TEAL };

/** Chapter 4: three terminals, two ways to join them. */
function viewTree(g, time, cues, L, data, scene) {
  const at = (a) => (cues[a] == null ? -100 : cues[a]);
  const p = (a, d = 0.5) => clamp01((time - at(a)) / d);

  let out = chipBase(g) + tileRects(g, 1) + axis(g, L);
  out += `<rect x="${g.sx(0)}" y="${g.sy(g.h)}" width="${g.w * g.sc}" height="${g.h * g.sc}" fill="none" stroke="${INK}" stroke-width="2.2"/>`;
  for (let i = 0; i < g.nx; i++) for (let j = 0; j < g.ny; j++) out += tileCorner(g, i, j);

  const threeP = p("three", 0.9);
  const pairP = p("pair", 1.2);
  const growP = p("grow", 1.2);
  const saveP = p("save", 0.7);
  const steinP = p("steiner", 0.7);
  const hardP = p("hard", 0.7);

  const AC = [[0, 0], [0, 1]];
  const AD = [[0, 0], [1, 0], [2, 0], [2, 1]];
  const CD = [[0, 1], [1, 1], [2, 1]];

  const acP = clamp01(pairP / 0.34);
  const adP = clamp01((pairP - 0.22) / 0.62);
  // The pairwise routes stay as a ghost under the tree, so "one edge saved" has
  // something to be saved from.
  const oldFade = 1 - 0.86 * clamp01(growP * 1.6);

  // Chapter opens on the two-terminal case: one terminal pair, one path. The
  // third terminal arrives with its own cue, so the opening line is not an
  // empty grid.
  const earlyP = clamp01((time - (scene.start + 0.5)) / 1.4) * (1 - clamp01(threeP / 0.35));
  if (earlyP > 0.01) {
    const eGrow = ease(clamp01((time - (scene.start + 0.5)) / 1.1));
    out += `<g opacity="${r2(earlyP)}">${growPath(g, AC, eGrow, TEAL, 5)}
      ${term(g, 0, 0, "A", INK)}${term(g, 0, 1, "C", INK)}
      <text x="${g.cx(0) + 26}" y="${r2((g.cy(0) + g.cy(1)) / 2) + 4}" font-size="13" fill="${TEAL}">${esc(L.treePath)}</text>
      ${flowLine(g, AC, "#ffffff", 1.6, time, { dash: 4, gap: 16, speed: 30, opacity: 0.85 })}</g>`;
  }

  if (pairP > 0) {
    out += `<g opacity="${r2(oldFade)}">`;
    // A–C keeps the tree's colour: it is the one edge both plans share.
    if (acP > 0) out += growPath(g, AC, acP, TEAL, 5);
    if (adP > 0) out += growPath(g, AD, adP, TREE_C.d, 5);
    out += `</g>`;
  }

  if (growP > 0) {
    const trunk = clamp01(growP / 0.34);
    const branch = clamp01((growP - 0.26) / 0.7);
    out += growPath(g, AC, trunk, TEAL, 6.5);
    out += growPath(g, CD, branch, TEAL, 6.5);
    // once joined, a pulse keeps running through the tree: one connected piece
    if (branch > 0.98) {
      out += flowLine(g, [[0, 0], [0, 1], [1, 1], [2, 1]], "#ffffff", 1.8, time, { dash: 4, gap: 20, speed: 34, opacity: 0.85 });
    }
  }

  if (threeP > 0) {
    [["A", 0, 0], ["C", 0, 1], ["D", 2, 1]].forEach(([id, i, j], k) => {
      const pv = clamp01((threeP - k * 0.14) / 0.5);
      if (pv > 0) out += `<g opacity="${r2(pv)}">${term(g, i, j, id, INK)}</g>`;
    });
  }

  if (acP > 0.9) out += badge(g.cx(0) + 20, (g.cy(0) + g.cy(1)) / 2, "1", TEAL);
  if (adP > 0.9) out += badge((g.cx(0) + g.cx(2)) / 2, g.cy(0) - 22, "3", TREE_C.d);
  if (growP > 0.9) out += badge((g.cx(1) + g.cx(2)) / 2, g.cy(1) - 22, "2", TEAL);

  if (steinP > 0) {
    const r = 22 + 3.4 * Math.sin(time * 3.2);
    out += `<g opacity="${r2(steinP * 0.85)}">
      <circle cx="${g.cx(0)}" cy="${g.cy(1)}" r="${r2(r)}" fill="none" stroke="${AMBER}" stroke-width="2" stroke-dasharray="4 4"/></g>`;
    out += `<text x="${g.cx(0) + 26}" y="${g.cy(1) - 16}" font-size="12.5" fill="${AMBER}" opacity="${r2(steinP)}">${esc(L.treeBranch)}</text>`;
  }

  if (saveP > 0) out += `<g opacity="${r2(saveP * 0.5)}">${growPath(g, AD, 1, RED, 3, "6 5")}</g>`;

  const marks = [];
  if (pairP > 0.08) {
    marks.push({ text: L.treePair[0], size: 14, fill: TEAL });
    marks.push({ text: L.treePair[1], size: 14, fill: TREE_C.d });
  }
  if (pairP > 0.86) {
    // once the tree replaces it, the pairwise total steps back instead of
    // standing beside the new answer as a second, contradictory conclusion
    const old = growP > 0.1 ? 0.42 : 1;
    marks.push({ text: L.treeSum4, size: 18, weight: 700, fill: INK, gap: 34, opacity: old });
  }
  if (growP > 0.06) {
    marks.push(null);
    marks.push({ text: L.treeGrow, size: 14, fill: TEAL });
  }
  if (growP > 0.82) marks.push({ text: L.treeSum3, size: 19, weight: 700, fill: TEAL, gap: 34 });
  if (saveP > 0) {
    marks.push(null);
    marks.push({ text: L.treeSaved, size: 14, fill: MUTED });
    marks.push({ text: L.treeRule, size: 14.5, fill: INK, weight: 600 });
  }
  if (steinP > 0) {
    marks.push(null);
    marks.push({ text: L.treeSteiner[0], size: 13.5, fill: MUTED });
    marks.push({ text: L.treeSteiner[1], size: 13.5, fill: AMBER, weight: 600 });
  }
  if (hardP > 0) {
    marks.push(null);
    marks.push({ text: L.treeHard[0], size: 14, fill: RED, weight: 600 });
    marks.push({ text: L.treeHard[1], size: 14, fill: MUTED });
  }
  return out + buildPanel(marks, 750, 92, `${scene.chapter} · ${scene.title}`);
}

const CAP = 2;
const ROW_NETS = [
  { key: "n1", from: 0, to: 2, color: "#1d4ed8" },
  { key: "n2", from: 1, to: 3, color: "#0f6b5c" },
  { key: "n3", from: 0, to: 3, color: "#6d28d9" },
];

function usageOnRow(ei) {
  // edge ei joins column ei and ei+1 on row 0
  let u = 0;
  for (const n of ROW_NETS) if (n.from <= ei && n.to >= ei + 1) u++;
  return u;
}

function viewCapacity(g, time, cues, L, data, scene, state) {
  const at = (a) => (cues[a] == null ? -100 : cues[a]);
  const p = (a, d = 0.5) => clamp01((time - at(a)) / d);

  let out = `<g opacity="0.45">${chipBase(g)}${tileRects(g, 1)}
    <rect x="${g.sx(0)}" y="${g.sy(g.h)}" width="${g.w * g.sc}" height="${g.h * g.sc}" fill="none" stroke="${INK}" stroke-width="2.2"/></g>`;
  out += axis(g, L);
  // highlight row 0 band
  out += `<rect x="${g.sx(0)}" y="${g.sy(g.ch)}" width="${g.w * g.sc}" height="${g.ch * g.sc}" fill="#fff7ed" opacity="0.75"/>`;
  for (let i = 0; i < g.nx; i++) {
    out += tileCorner(g, i, 0, "#b08968");
    out += tileCorner(g, i, 1);
  }

  // the graph itself, dimmed: corridors sit on real edges
  // Background graph: dotted, so it reads as context and does not look like a
  // second set of containers drawn around the corridors.
  // Background: only the row-0 edges, dotted. Drawing the whole graph here made
  // the upper row read as a second box around the corridors.
  let dimEdges = "";
  for (let i = 0; i < g.nx - 1; i++)
    dimEdges += `<line x1="${g.cx(i)}" y1="${g.cy(0)}" x2="${g.cx(i + 1)}" y2="${g.cy(0)}" stroke="${EDGE}" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round"/>`;
  out += `<g opacity="0.5">${dimEdges}</g>`;

  const marks = [];

  // While the checkpoint waits for an answer, keep the usage counts but withhold
  // everything that encodes the answer: per-edge overflow, the worked 2 − 2, and
  // the red wash under the third strand.
  const holdQ = !!scene?.question && !state?.trial && !state?.qAnswered &&
    state?.time >= scene.end - 0.08;
  const hideOv = holdQ || state?.qPhase === "thinking";

  // corridor: every row-0 edge is a channel with cap slots; nets run as strands
  const capP = p("cap", 0.6);
  if (capP > 0) {
    for (let ei = 0; ei < 3; ei++) {
      const x1 = g.cx(ei) + 6, x2 = g.cx(ei + 1) - 6, y = g.cy(0);
      const cp = clamp01((capP - ei * 0.22) / 0.5);
      if (cp <= 0) continue;
      out += `<g opacity="${r2(cp)}">
        <rect x="${x1}" y="${y - 16}" width="${x2 - x1}" height="32" rx="3" fill="#e7edf3" stroke="#b9c4cf"/></g>`;
    }
    marks.push({ text: L.capTitle, size: 19, weight: 700, fill: TEAL });
  }

  // why finite: the corridor holds exactly cap lanes
  const whyP = p("why", 0.8);
  if (whyP > 0) {
    for (let ei = 0; ei < 3; ei++) {
      const x1 = g.cx(ei) + 8, x2 = g.cx(ei + 1) - 8, y = g.cy(0);
      const w = (x2 - x1) * whyP;
      out += `<g opacity="${r2(whyP * 0.9)}">
        <line x1="${x1}" y1="${y - 8}" x2="${r2(x1 + w)}" y2="${y - 8}" stroke="#9aaab4" stroke-width="4" stroke-linecap="round" opacity="0.42"/>
        <line x1="${x1}" y1="${y + 8}" x2="${r2(x1 + w)}" y2="${y + 8}" stroke="#9aaab4" stroke-width="4" stroke-linecap="round" opacity="0.42"/>
        <line x1="${x1}" y1="${y - 8}" x2="${r2(x1 + w)}" y2="${y - 8}" stroke="#ffffff" stroke-width="2.2" stroke-dasharray="3 13" stroke-dashoffset="${r2(-((time * 22) % 16))}" opacity="0.9"/>
        <line x1="${x1}" y1="${y + 8}" x2="${r2(x1 + w)}" y2="${y + 8}" stroke="#ffffff" stroke-width="2.2" stroke-dasharray="3 13" stroke-dashoffset="${r2(-((time * 22) % 16))}" opacity="0.9"/></g>`;
    }
    marks.push({ text: L.capWhy[0], size: 14, fill: MUTED, gap: 24 });
    marks.push({ text: L.capWhy[1], size: 14, fill: MUTED, gap: 26 });
  }

  // three nets as strands, drawn one by one. Each corridor offers exactly cap
  // slots; a net takes the next free slot on every edge it crosses, and a third
  // net on the same edge has no slot left, so its strand is pushed outside and
  // drawn in red. The picture shows the overflow before the number does.
  const netP = p("nets", 1.4);
  // Usage is not printed as a finished number: it counts up as each strand lands
  // on an edge, so the third strand is seen turning the badge red.
  const liveUsage = (ei) => {
    let u = 0;
    ROW_NETS.forEach((n, k) => {
      if (!(n.from <= ei && n.to > ei)) return;
      const pv = clamp01((netP - k * 0.22) / 0.4);
      const lp = clamp01((pv - (ei - n.from) * 0.2) / 0.45);
      if (lp > 0.55) u++;
    });
    return u;
  };
  const slotY = (y, slot) => (slot === 0 ? y - 8 : slot === 1 ? y + 8 : y + 25);
  // One lane per net for its whole run. Giving every edge its own slot made a
  // single net hop between lanes mid-route, which reads as three broken lines
  // rather than one wire; a lane is a property of the net, not of the edge.
  const laneOf = (n, order) => {
    let lane = 0;
    for (let ei = n.from; ei < n.to; ei++) {
      let occ = 0;
      for (const m of ROW_NETS) {
        if (m === n || ROW_NETS.indexOf(m) > order) continue;
        if (m.from <= ei && m.to >= ei + 1) occ++;
      }
      lane = Math.max(lane, occ);
    }
    return lane;
  };

  ROW_NETS.forEach((n, k) => {
    const pv = clamp01((netP - k * 0.22) / 0.4);
    if (pv <= 0) return;
    const slot = laneOf(n, k);
    const over = slot >= CAP;
    for (let ei = n.from; ei < n.to; ei++) {
      const x1 = g.cx(ei) + 8, x2 = g.cx(ei + 1) - 8, y0 = g.cy(0);
      const y = slotY(y0, slot);
      // One segment at a time: the strand is drawn along the edge it occupies,
      // so a reader can see which edge it is adding to before the count updates.
      const lp = clamp01((pv - (ei - n.from) * 0.2) / 0.45);
      if (lp <= 0) continue;
      const len = (x2 - x1) * lp;
      if (over) {
        if (!hideOv) out += `<path d="M ${r2(x1 + len / 2)} ${y0 + 16} l 0 6" stroke="${RED}" stroke-width="1.6"/>`;
        if (!hideOv) out += `<line x1="${x1}" y1="${y}" x2="${r2(x1 + len)}" y2="${y}" stroke="${RED}" stroke-width="11" stroke-linecap="round" opacity="0.28"/>`;
      }
      out += `<line x1="${x1}" y1="${y}" x2="${r2(x1 + len)}" y2="${y}" stroke="${n.color}" stroke-width="4" stroke-linecap="round"/>`;
      if (lp < 0.98) out += `<circle cx="${r2(x1 + len)}" cy="${y}" r="3.4" fill="${n.color}"/>`;
    }
  });
  if (netP > 0.2) {
    marks.push({ text: L.usageTitle, size: 15, fill: INK });
    marks.push({ text: `${L.netName} 1: (0,0) → (2,0)`, size: 13, fill: "#1d4ed8", gap: 24 });
    marks.push({ text: `${L.netName} 2: (1,0) → (3,0)`, size: 13, fill: "#0f6b5c", gap: 24 });
    marks.push({ text: `${L.netName} 3: (0,0) → (3,0)`, size: 13, fill: "#6d28d9", gap: 24 });
  }

  // usage badges above the channel; overflow only where usage passes cap
  const useP = p("nums", 0.6);
  const ovP = p("ov", 0.6);
  const eqP = p("eq", 0.6);
  if (netP > 0.02) {
    for (let ei = 0; ei < 3; ei++) {
      const u = liveUsage(ei);
      if (u === 0) continue;
      const mx = (g.cx(ei) + g.cx(ei + 1)) / 2;
      const y = g.cy(0);
      const over = u > CAP;
      const showOv = hideOv ? 0 : over ? ovP : eqP;
      const color = over ? RED : TEAL;
      out += `<g opacity="${r2(clamp01(netP * 5))}">
        <circle cx="${mx}" cy="${y - 34}" r="13" fill="#ffffff" stroke="${color}" stroke-width="2"/>
        <text x="${mx}" y="${y - 29}" font-size="14" font-weight="700" fill="${color}" text-anchor="middle">${u}</text></g>`;
      if (showOv > 0) {
        out += `<g opacity="${r2(showOv)}">
          ${over ? `<rect x="${g.cx(ei) + 6}" y="${y - 16}" width="${g.cx(ei + 1) - g.cx(ei) - 12}" height="32" rx="3" fill="${RED}" fill-opacity="0.16" stroke="${RED}" stroke-width="1.6" stroke-dasharray="5 4"/>` : ""}
          ${over ? pulseRing(mx, y - 34, 17, 4, time, RED, 0.5, 1.6) : ""}
          <text x="${mx}" y="${y + 44}" font-size="13" font-weight="600" fill="${color}" text-anchor="middle">${over ? "ov 1" : "ov 0"}</text></g>`;
      }
    }
  }

  if (ovP > 0) marks.push({ text: L.ovTitle, size: 14.5, weight: 700, fill: INK, gap: 30 });
  if (eqP > 0 && !hideOv) marks.push({ text: `2 − 2 = 0 · ${L.full}`, size: 14, fill: TEAL, gap: 26 });
  if (p("metric", 0.6) > 0 && !hideOv) {
    marks.push(null);
    marks.push({ text: L.metric[0], size: 16, weight: 700, fill: RED, gap: 30 });
    marks.push({ text: L.metric[1], size: 14, fill: MUTED });
  }

  return out + buildPanel(marks, 750, 92, `${scene.chapter} · ${scene.title}`);
}

const DET_DY = { n1: -9, n2: 9, n3: 26 };
const DET_ROW1 = [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [3, 0]];

/** Usage of row-0 edge ei after net3 has (or has not) moved to row 1. */
function detUsage(route, ei) {
  let u = 0;
  for (const n of ROW_NETS) {
    if (n.key === "n3" && route === "row1") continue;
    if (n.from <= ei && n.to >= ei + 1) u++;
  }
  return u;
}

function detTotal(route) {
  let s = 0;
  for (let ei = 0; ei < 3; ei++) s += Math.max(0, detUsage(route, ei) - CAP);
  return s;
}

/** Chapter 6: overflow is not the end, it is the input to the next round. */
function viewDetour(g, time, cues, L, data, scene, state) {
  const at = (a) => (cues[a] == null ? -100 : cues[a]);
  const p = (a, d = 0.5) => clamp01((time - at(a)) / d);

  const trial = state?.trial;
  const route = trial ? (trial.route || "row0") : "row0";
  const interactive = !!trial || p("try", 0.6) > 0.2;

  let out = `<g opacity="0.42">${chipBase(g)}${tileRects(g, 1)}
    <rect x="${g.sx(0)}" y="${g.sy(g.h)}" width="${g.w * g.sc}" height="${g.h * g.sc}" fill="none" stroke="${INK}" stroke-width="2"/></g>`;
  out += axis(g, L);
  for (let i = 0; i < g.nx; i++) {
    out += tileCorner(g, i, 0, "#b08968");
    out += tileCorner(g, i, 1);
  }

  // Band tint: row 0 is where the congestion is, row 1 is where it goes.
  const bandP = trial ? 1 : clamp01(p("state", 0.8));
  out += `<g opacity="${r2(bandP)}">
    <rect x="${g.sx(0)}" y="${g.sy(g.ch)}" width="${g.w * g.sc}" height="${g.ch * g.sc}" fill="#fff1e6" opacity="0.72"/>
    <rect x="${g.sx(0)}" y="${g.sy(2 * g.ch)}" width="${g.w * g.sc}" height="${g.ch * g.sc}" fill="#eef6f3" opacity="0.92"/></g>`;

  // The moving net: on row 0 it is pushed into the third (overflowing) slot;
  // on row 1 it gets a lane of its own. In the film it slides across; in a trial
  // it is simply already on the chosen route.
  const mv = trial ? (route === "row1" ? 1 : 0) : ease(clamp01(p("move", 2.4)));
  const showRow0 = trial ? route === "row0" : true;
  const showRow1 = trial ? route === "row1" : mv > 0;

  // row 1 lanes for n3 (only ever one net there)
  if (showRow1) {
    const prog = trial ? 1 : mv;
    out += `<g opacity="${r2(trial ? 1 : clamp01(mv * 1.4))}">
      ${growPath(g, DET_ROW1, prog, "#6d28d9", 5)}
      ${mv > 0.92 || trial ? flowLine(g, DET_ROW1, "#ffffff", 1.8, time, { dash: 4, gap: 20, speed: 36, opacity: 0.8 }) : ""}</g>`;
  }

  // n1 and n2 never move
  ROW_NETS.forEach((n) => {
    if (n.key === "n3") return;
    const pts = [];
    for (let i = n.from; i <= n.to; i++) pts.push([i, 0]);
    out += growPath(g, pts, trial ? 1 : clamp01(p("state", 0.8) * 1.4), n.color, 5, "", DET_DY[n.key]);
  });

  // n3 on row 0 fades/lifts as it moves away
  if (showRow0) {
    const fade = trial ? 1 : 1 - clamp01(mv * 1.15);
    if (fade > 0.02) {
      const dy = DET_DY.n3 + (trial ? 0 : 10 * mv);
      out += `<g opacity="${r2(fade)}">${growPath(g, [[0, 0], [1, 0], [2, 0], [3, 0]], 1, "#6d28d9", 5, "", dy)}</g>`;
      if (!trial) out += `<g opacity="${r2(fade * (0.34 + 0.16 * Math.sin(time * 2.7)))}">${growPath(g, [[0, 0], [1, 0], [2, 0], [3, 0]], 1, RED, 13, "", dy)}</g>`;
    }
  }

  // usage badges above row 0
  const clearP = trial ? 1 : clamp01((time - at("clear")) / 0.8);
  const mxT = clamp01((mv - 0.3) / 0.45);
  // The badge counts down with the strand rather than snapping at a threshold:
  // 3 becomes 2 exactly while net3 is leaving the row.
  const shownU = (ei) => trial ? detUsage(route, ei)
    : Math.round(detUsage("row0", ei) + (detUsage("row1", ei) - detUsage("row0", ei)) * mxT);
  const useP = trial ? 1 : clamp01(p("state", 0.7));
  if (useP > 0) {
    out += `<g opacity="${r2(useP)}">`;
    for (let ei = 0; ei < 3; ei++) {
      const u = shownU(ei);
      const over = u > CAP;
      const mx = (g.cx(ei) + g.cx(ei + 1)) / 2;
      const col = over ? RED : TEAL;
      out += `<circle cx="${mx}" cy="${g.cy(0) - 40}" r="13" fill="#ffffff" stroke="${col}" stroke-width="2"/>
        <text x="${mx}" y="${g.cy(0) - 35}" font-size="14" font-weight="700" fill="${col}" text-anchor="middle">${u}</text>`;
      if (!trial && clearP > 0.05) {
        out += `<text x="${mx}" y="${g.cy(0) + 46}" font-size="12.5" font-weight="600" fill="${col}" text-anchor="middle">ov ${Math.max(0, u - CAP)}</text>`;
      }
      if (!trial && over) out += pulseRing(mx, g.cy(0) - 40, 17, 4, time, RED, 0.45, 1.6);
    }
    out += `</g>`;
  }

  // Row-1 usage, shown only once net3 has actually moved there.
  const r1P = trial ? (route === "row1" ? 1 : 0) : clamp01((mv - 0.55) / 0.35);
  if (r1P > 0) {
    out += `<g opacity="${r2(r1P)}">`;
    for (let ei = 0; ei < 3; ei++) {
      const mx = (g.cx(ei) + g.cx(ei + 1)) / 2;
      out += `<circle cx="${mx}" cy="${g.cy(1) + 40}" r="11" fill="#ffffff" stroke="${TEAL}" stroke-width="1.6"/>
        <text x="${mx}" y="${g.cy(1) + 44.5}" font-size="12.5" font-weight="700" fill="${TEAL}" text-anchor="middle">1</text>`;
    }
    out += `</g>`;
  }

  // length readout for net3, sitting clear of the route it describes
  const costP = trial ? 1 : clamp01((time - at("cost")) / 0.7);
  if (costP > 0) {
    const onRow1 = trial ? route === "row1" : mv > 0.5;
    const label = onRow1 ? "5" : "3";
    const bx = g.cx(2) + 34;
    const by = onRow1 ? g.cy(1) - 26 : g.cy(0) + 64;
    out += badge(bx, by, label, "#6d28d9", 13);
    out += `<text x="${bx + 18}" y="${by + 4}" font-size="12" fill="#6d28d9">${esc(L.detLen)}</text>`;
  }

  // hit targets: one band per route, only when the chapter invites a try.
  // No full-row outline: a pill on the row's top-left corner marks the choice,
  // and the chosen row gets a faint wash. Two heavy boxes read as a split
  // screen, which this page deliberately avoids.
  if (interactive) {
    const rowBand = (idx, key) => {
      const yTop = g.sy((idx + 1) * g.ch);
      const sel = route === key;
      const label = idx === 0 ? L.route0 : L.route1;
      const w = 14 + label.length * 12.5;
      return `<g data-hit="opt" data-route="${key}" role="button" tabindex="0" aria-label="${esc(label)}">
        <rect x="${g.sx(0)}" y="${yTop}" width="${g.w * g.sc}" height="${g.ch * g.sc}" fill="${sel ? "#6d28d9" : "#000000"}" fill-opacity="${sel ? 0.05 : 0.001}" rx="4"/>
        <rect x="${g.sx(0) + 8}" y="${yTop + 8}" width="${r2(w)}" height="22" rx="11" fill="${sel ? "#6d28d9" : "#ffffff"}" stroke="${sel ? "none" : "#b8c4cf"}" stroke-width="1.2"/>
        <text x="${g.sx(0) + 8 + w / 2}" y="${yTop + 23}" font-size="12" font-weight="600" fill="${sel ? "#ffffff" : MUTED}" text-anchor="middle" style="stroke:none">${esc(label)}</text>
      </g>`;
    };
    out += rowBand(0, "row0") + rowBand(1, "row1");
  }

  const marks = [];
  if (!trial) {
    if (p("state") > 0.05) {
      // Once the row has been re-counted, the old "2 / 3 / 2" steps back: it is
      // the before-picture, not a second live answer.
      const dim = clearP > 0.15 ? 0.4 : 1;
      marks.push({ text: L.detState, size: 15, fill: INK, opacity: dim });
      marks.push({ text: L.detOv, size: 14, fill: RED, weight: 600, gap: 30, opacity: dim });
    }
    if (p("who") > 0.05) {
      marks.push(null);
      marks.push({ text: L.detWho, size: 15, fill: "#6d28d9", weight: 600 });
    }
    if (p("move") > 0.05) marks.push({ text: L.detMoved, size: 14, fill: MUTED });
    if (p("clear") > 0.05) {
      marks.push(null);
      marks.push({ text: L.detAfter, size: 15, fill: INK });
      marks.push({ text: L.detZero, size: 18, weight: 700, fill: TEAL, gap: 32 });
    }
    if (costP > 0) {
      marks.push({ text: L.detCost[0], size: 14, fill: "#6d28d9" });
      marks.push({ text: L.detCost[1], size: 14, fill: MUTED });
    }
    if (p("loop") > 0.05) {
      marks.push(null);
      marks.push({ text: L.detLoop[0], size: 14.5, fill: INK, weight: 600 });
      marks.push({ text: L.detLoop[1], size: 13.5, fill: MUTED });
    }
    if (p("try") > 0.2) {
      marks.push(null);
      marks.push({ text: L.detTry, size: 14, fill: AMBER, weight: 600 });
    }
  } else {
    // Trial: the panel states the trade instead of narrating it.
    const ov = detTotal(route);
    const len = route === "row1" ? 5 : 3;
    marks.push({ text: route === "row0" ? L.route0 : L.route1, size: 17, weight: 700, fill: "#6d28d9" });
    marks.push(null);
    marks.push({ text: L.detTotalTpl.replace("{n}", String(ov)), size: 15, fill: ov ? RED : TEAL, weight: 600 });
    marks.push({ text: L.detLen + " " + len, size: 14, fill: INK });
    marks.push(null);
    marks.push({ text: L.detTryTrial, size: 13.5, fill: MUTED });
  }
  return out + buildPanel(marks, 750, 92, `${scene.chapter} · ${scene.title}`);
}

function viewHandoff(g, time, cues, L, data, scene) {
  const at = (a) => (cues[a] == null ? -100 : cues[a]);
  const p = (a, d = 0.5) => clamp01((time - at(a)) / d);

  let out = `<g opacity="${r2(Math.max(entry(scene, time, 0.6), p("newChip", 0.6)))}">${chipBase(g)}${axis(g, L)}</g>`;
  const gp = p("newGrid", 1.0);
  if (gp > 0) {
    // the new tiling is cut, not pasted: columns drop, the row line sweeps across
    out += `<g opacity="${r2(gp)}">${tileRects(g, gp * 0.9)}`;
    for (let k = 1; k < g.nx; k++) {
      const lv = clamp01((gp - (k - 1) * 0.2) / 0.45);
      if (lv <= 0) continue;
      const yh = r2(g.sy(g.h) + (g.sy(0) - g.sy(g.h)) * lv);
      out += `<line x1="${g.sx(k * g.cw)}" y1="${g.sy(g.h)}" x2="${g.sx(k * g.cw)}" y2="${yh}" stroke="${INK}" stroke-width="2"/>`;
      if (lv < 0.995) out += `<circle cx="${g.sx(k * g.cw)}" cy="${yh}" r="3.2" fill="${INK}"/>`;
    }
    const hl = clamp01((gp - 0.15) / 0.5);
    out += `<line x1="${g.sx(0)}" y1="${g.sy(g.ch)}" x2="${r2(g.sx(0) + (g.sx(g.w) - g.sx(0)) * hl)}" y2="${g.sy(g.ch)}" stroke="${INK}" stroke-width="2"/>`;
    for (let i = 0; i < g.nx; i++) {
      for (let j = 0; j < g.ny; j++) {
        const lp = clamp01((gp - (i + j) * 0.12) / 0.4);
        if (lp > 0) out += `<g opacity="${r2(lp)}">${tileCorner(g, i, j)}</g>`;
      }
    }
    out += `</g>`;
  }
  out += `<rect x="${g.sx(0)}" y="${g.sy(g.h)}" width="${g.w * g.sc}" height="${g.h * g.sc}" fill="none" stroke="${INK}" stroke-width="2.4"/>`;

  const dp = p("dot", 0.6);
  if (dp > 0) {
    // Only the two coordinates are located, on the axes. Which tile holds them
    // stays the viewer's call — that is the question, not the answer.
    out += `<g opacity="${r2(dp)}">
      <line x1="${g.sx(5)}" y1="${g.sy(0) + 3}" x2="${g.sx(5)}" y2="${g.sy(0) + 15}" stroke="${AMBER}" stroke-width="3"/>
      <text x="${g.sx(5)}" y="${g.sy(0) + 31}" font-size="13" font-weight="700" fill="${AMBER}" text-anchor="middle">x = 5</text>
      <line x1="${g.sx(0) - 15}" y1="${g.sy(4)}" x2="${g.sx(0) - 3}" y2="${g.sy(4)}" stroke="${AMBER}" stroke-width="3"/>
      <text x="${g.sx(0) - 19}" y="${g.sy(4) + 4}" font-size="13" font-weight="700" fill="${AMBER}" text-anchor="end">y = 4</text>
      ${pulseRing(g.sx(5), g.sy(4), 13, 5, time, AMBER, 0.55, 1.6)}
      <circle cx="${g.sx(5)}" cy="${g.sy(4)}" r="6.5" fill="${INK}"/>
      <text x="${g.sx(5) + 10}" y="${g.sy(4) - 9}" font-size="14" font-weight="700" fill="${INK}">S</text></g>`;
  }
  const ap = p("ask", 0.6);

  const lines = [];
  const e0 = entry(scene, time, 0.6);
  if (e0 > 0) lines.push({ text: L.newChip, size: 17, weight: 700, fill: TEAL, opacity: r2(e0) });
  if (gp > 0) lines.push({ text: L.newGrid, size: 15, fill: INK });
  if (dp > 0) {
    lines.push(null);
    lines.push({ text: "12 ÷ 3 = 4,  6 ÷ 3 = 2", size: 15, fill: INK, gap: 40 });
  }
  if (ap > 0) {
    lines.push({ text: L.ask, size: 19, weight: 700, fill: AMBER, gap: 34 });
  }
  return out + buildPanel(lines, 750, 92, `${scene.chapter} · ${scene.title}`);
}

const VIEWS = {
  cut: viewCut, map: viewMap, edges: viewEdges, tree: viewTree,
  capacity: viewCapacity, detour: viewDetour, handoff: viewHandoff,
};

let API = null;

export const adapter = {
  renderScene(scene, time, state, data) {
    const L = LABELS[data.lang] || LABELS.zh;
    const g = geo(WORLD[scene.view] || WORLD.cut);
    const cues = cueMap(scene);
    const fn = VIEWS[scene.view] || viewCut;
    const body = fn(g, time, cues, L, data, scene, state);
    return `<style>#stage text{paint-order:stroke;stroke:#fcfcf8;stroke-width:3.4;stroke-linejoin:round}</style>` + body;
  },
  trialBaseline(scene) {
    return scene.view === "detour" ? { route: "row0" } : null;
  },
  defaultSel() {
    return "row0";
  },
  reportTrial(state, scene, data) {
    if (!state.trial) return "";
    const L = LABELS[data?.lang] || LABELS.zh;
    const route = state.trial.route || "row0";
    const ov = detTotal(route);
    const len = route === "row1" ? 5 : 3;
    return `${L.detTotalTpl.replace("{n}", String(ov))} · ${L.detLen} ${len}`;
  },
  trialBad(state) {
    return !!(state.trial && detTotal(state.trial.route || "row0") > 0);
  },
  wire(api) {
    API = api;
  },
  applyI18n() {
    /* stage labels come from data.lang on every render */
  },
  wireDynamic(stage, api) {
    if (stage.__routeWired) return;
    stage.__routeWired = true;
    const pick = (e) => {
      const hit = e.target.closest?.("[data-route]");
      if (!hit) return false;
      const scene = api.sceneAt(api.state.time);
      if (scene.view !== "detour") return false;
      if (!api.state.trial) api.beginTrial(scene, hit.dataset.route);
      else api.editTrial((t) => { t.route = hit.dataset.route; });
      return true;
    };
    stage.addEventListener("pointerdown", (e) => {
      if (pick(e)) e.preventDefault();
    });
    stage.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      if (pick(e)) e.preventDefault();
    });
  },
};

export function seekTo(t) {
  if (!API) return;
  API.pause();
  API.locate(t);
  API.play();
}

export function locateTo(t) {
  if (!API) return;
  API.pause();
  try {
    API.locate(t);
  } catch (err) {
    // Audio metadata may not be decoded yet; state.time is already set, so a
    // plain render still shows the frame at t.
  }
  API.render();
}

export function currentData() {
  return API ? API.data : null;
}

export function currentState() {
  return API ? API.state : null;
}
