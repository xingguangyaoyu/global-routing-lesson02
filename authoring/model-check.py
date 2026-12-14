"""独立验算本课讲解实例与实验实例（不引用课程仓库里的任何 golden）。

规则（与 platform/assets/global-routing-core.js 的 cellGcell / allEdges / neighbors 一致，
但这里是另写一份，用来核对数字而不是信任原实现）：
  i = floor(x / CELL_W) 截断到 [0, NX-1]；j = floor(y / CELL_H) 截断到 [0, NY-1]
  边 = 两格中心横坐标相同且 |dj|=1，或纵坐标相同且 |di|=1（即四邻接，不含对角）
输出 JSON 供写讲稿和网页时引用。
"""
import json
import math
from pathlib import Path

OUT = Path(__file__).resolve().parent / "model-check.json"


def gcell(x, y, cw, ch, nx, ny):
    i = max(0, min(nx - 1, math.floor(x / cw)))
    j = max(0, min(ny - 1, math.floor(y / ch)))
    return i, j


def grid(nx, ny, cw, ch):
    tiles = [(i, j) for j in range(ny) for i in range(nx)]
    edges = []
    for j in range(ny):
        for i in range(nx - 1):
            edges.append(((i, j), (i + 1, j)))
    for i in range(nx):
        for j in range(ny - 1):
            edges.append(((i, j), (i, j + 1)))
    deg = {}
    for t in tiles:
        deg[t] = sum(1 for e in edges if t in e)
    return {"tiles": len(tiles), "edges": len(edges), "degree": deg,
            "h_edges": sum(1 for e in edges if e[0][1] == e[1][1]),
            "v_edges": sum(1 for e in edges if e[0][0] == e[1][0])}


def route_colinear(a, b):
    """同点、同 i 或同 j 的 2-pin net：路径唯一，返回经过的边（有效性检查用）。"""
    if a == b:
        return []
    assert a[0] == b[0] or a[1] == b[1], (a, b, "diagonal needs an L choice")
    out = []
    if a[0] == b[0]:
        lo, hi = sorted((a[1], b[1]))
        for j in range(lo, hi):
            out.append(((a[0], j), (a[0], j + 1)))
    else:
        lo, hi = sorted((a[0], b[0]))
        for i in range(lo, hi):
            out.append(((i, a[1]), (i + 1, a[1])))
    return out


def key(e):
    a, b = e
    return "%d,%d|%d,%d" % (a[0], a[1], b[0], b[1]) if a <= b else "%d,%d|%d,%d" % (b[0], b[1], a[0], a[1])


# ---------------- 讲解实例：12×8 芯片，GCell 3×4，4×2 格 ----------------
LEC = dict(cw=3, ch=4, nx=4, ny=2, chip_w=12, chip_h=8)
lec_cells = {"A": (1, 1), "B": (8, 1), "C": (1, 5), "D": (8, 5), "E": (5, 3), "F": (6, 3)}
lec_map = {k: gcell(x, y, LEC["cw"], LEC["ch"], LEC["nx"], LEC["ny"]) for k, (x, y) in lec_cells.items()}
lec_grid = grid(LEC["nx"], LEC["ny"], LEC["cw"], LEC["ch"])

# 讲解里的三条共线 net（第 0 行），用来演示容量与溢出
lec_nets = {"n1": ("P0", "P2"), "n2": ("P1", "P3"), "n3": ("P0", "P3")}
lec_rows = {"n1": ((0, 0), (2, 0)), "n2": ((1, 0), (3, 0)), "n3": ((0, 0), (3, 0))}
lec_usage = {}
for n, (a, b) in lec_rows.items():
    for e in route_colinear(a, b):
        lec_usage[key(e)] = lec_usage.get(key(e), 0) + 1
lec_cap = 2
lec_ov = {k: max(0, u - lec_cap) for k, u in lec_usage.items()}

# ---------------- 实验实例：12×6 芯片，GCell 3×3，4×2 格 ----------------
LAB = dict(cw=3, ch=3, nx=4, ny=2, chip_w=12, chip_h=6)
lab_cells = {"P": (1, 1), "Q": (4, 1), "R": (7, 1), "T": (10, 1), "S": (5, 4)}
lab_map = {k: gcell(x, y, LAB["cw"], LAB["ch"], LAB["nx"], LAB["ny"]) for k, (x, y) in lab_cells.items()}
lab_grid = grid(LAB["nx"], LAB["ny"], LAB["cw"], LAB["ch"])
lab_given = {"N1": ("P", "Q"), "N2": ("R", "T")}
lab_new = ("P", "T")


def usage_from(pairs, mapping):
    u = {}
    for a, b in pairs:
        for e in route_colinear(mapping[a], mapping[b]):
            u[key(e)] = u.get(key(e), 0) + 1
    return u


u_given = usage_from([lab_given["N1"], lab_given["N2"]], lab_map)
u_all = usage_from([lab_given["N1"], lab_given["N2"], lab_new], lab_map)
lab_cap = 2
ov_all = {k: max(0, v - lab_cap) for k, v in u_all.items()}

# ---------------- 第 4 章：三端子连成树 ----------------
# A(0,0)、C(0,1)、D(2,1)。树 = A–C 一条竖边 + C–D 两条横边；按点对连是
# A–C 1 条 + A–D 3 条 = 4 条。差的那一条就是"不用再从 A 绕到 D"。
TREE = {"A": (0, 0), "C": (0, 1), "D": (2, 1)}
tree_edges = [((0, 0), (0, 1)), ((0, 1), (1, 1)), ((1, 1), (2, 1))]
# A→D is diagonal, so the pairwise route takes the L: across row 0, then up.
pair_edges = [((0, 0), (0, 1)), ((0, 0), (1, 0)), ((1, 0), (2, 0)), ((2, 0), (2, 1))]
assert len(tree_edges) == 3 and len(pair_edges) == 4, (tree_edges, pair_edges)
assert len({key(e) for e in tree_edges}) == 3, "tree must not repeat an edge"


def _exists(e, nx, ny):
    a, b = e
    return (abs(a[0] - b[0]) + abs(a[1] - b[1])) == 1 and all(
        0 <= t[0] < nx and 0 <= t[1] < ny for t in (a, b)
    )


assert all(_exists(e, LEC["nx"], LEC["ny"]) for e in tree_edges), "tree edge off the graph"

# ---------------- 第 6 章：net3 从第 0 行改走第 1 行 ----------------
# n1、n2 不动，n3 绕到第 1 行：第 0 行只剩 n1/n2 → usage 1 / 2 / 1，总溢出 0；
# n3 自己从 3 条边变成 5 条。
DET_N3 = [((0, 0), (0, 1)), ((0, 1), (1, 1)), ((1, 1), (2, 1)), ((2, 1), (3, 1)), ((3, 1), (3, 0))]
det_usage = {}
for a, b in [((0, 0), (2, 0)), ((1, 0), (3, 0))]:
    for e in route_colinear(a, b):
        det_usage[key(e)] = det_usage.get(key(e), 0) + 1
det_row0 = [det_usage.get(key(((i, 0), (i + 1, 0))), 0) for i in range(3)]
assert det_row0 == [1, 2, 1], det_row0
assert len(DET_N3) == 5 and all(_exists(e, LEC["nx"], LEC["ny"]) for e in DET_N3)
assert sum(max(0, u - lec_cap) for u in det_row0) == 0

# ---------------- 实验第 3 步：给 N4 (Q→T) 选路 ----------------
# 直走第 0 行：2 条边，末边变 3 条 → 溢出 1；绕第 1 行：4 条边，溢出 0。
N4_DIRECT = route_colinear(lab_map["Q"], lab_map["T"])
N4_DETOUR = [((1, 0), (1, 1)), ((1, 1), (2, 1)), ((2, 1), (3, 1)), ((3, 1), (3, 0))]
assert len(N4_DIRECT) == 2 and len(N4_DETOUR) == 4, (N4_DIRECT, N4_DETOUR)


def _with(extra):
    u = dict(u_all)
    for e in extra:
        u[key(e)] = u.get(key(e), 0) + 1
    return sum(max(0, v - lab_cap) for v in u.values())


assert _with(N4_DIRECT) == 1, _with(N4_DIRECT)
assert _with(N4_DETOUR) == 0, _with(N4_DETOUR)

report = {
    "lecture": {
        "grid": {k: v for k, v in lec_grid.items() if k != "degree"},
        "degrees": {f"({i},{j})": d for (i, j), d in sorted(lec_grid["degree"].items())},
        "cell_gcells": {k: list(v) for k, v in lec_map.items()},
        "cell_coords": {k: list(v) for k, v in lec_cells.items()},
        "shared_tile": {"B": list(lec_map["B"]), "F": list(lec_map["F"]),
                        "same": lec_map["B"] == lec_map["F"]},
        "nets_usage": lec_usage,
        "overflow": lec_ov,
        "total_overflow": sum(lec_ov.values()),
        "tree": {
            "terminals": {k: list(v) for k, v in TREE.items()},
            "tree_edges": [key(e) for e in tree_edges],
            "tree_len": len(tree_edges),
            "pairwise_len": len(pair_edges),
        },
        "detour": {
            "net3_row1": [key(e) for e in DET_N3],
            "net3_len_before": 3,
            "net3_len_after": len(DET_N3),
            "row0_usage_after": det_row0,
            "total_overflow_after": 0,
        },
    },
    "lab": {
        "grid": {k: v for k, v in lab_grid.items() if k != "degree"},
        "degrees": {f"({i},{j})": d for (i, j), d in sorted(lab_grid["degree"].items())},
        "cell_gcells": {k: list(v) for k, v in lab_map.items()},
        "cell_coords": {k: list(v) for k, v in lab_cells.items()},
        "usage_given": u_given,
        "usage_all": u_all,
        "overflow_all": ov_all,
        "total_overflow": sum(ov_all.values()),
        "new_net_edges": [key(e) for e in route_colinear(lab_map["P"], lab_map["T"])],
        "n4": {
            "direct": [key(e) for e in N4_DIRECT],
            "direct_len": len(N4_DIRECT),
            "direct_overflow": _with(N4_DIRECT),
            "detour": [key(e) for e in N4_DETOUR],
            "detour_len": len(N4_DETOUR),
            "detour_overflow": _with(N4_DETOUR),
        },
    },
}

if __name__ == "__main__":
    OUT.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    # 讲解与实验各自一份算例文件（内容不同，避免用同一算例充当独立实验）
    (OUT.parent / "lecture-case.json").write_text(
        json.dumps({"instance": "12x8 chip / GCell 3x4 / 4x2 tiles",
                    "cells": report["lecture"]["cell_coords"],
                    "gcell": report["lecture"]["cell_gcells"],
                    "grid": report["lecture"]["grid"],
                    "degrees": report["lecture"]["degrees"],
                    "capacity_schematic": {"cap": 2, "rows": lec_rows, "usage": lec_usage,
                                           "overflow": lec_ov, "total": sum(lec_ov.values())}},
                   ensure_ascii=False, indent=2), encoding="utf-8")
    (OUT.parent / "lab-case.json").write_text(
        json.dumps({"instance": "12x6 chip / GCell 3x3 / 4x2 tiles",
                    "cells": report["lab"]["cell_coords"],
                    "gcell": report["lab"]["cell_gcells"],
                    "grid": report["lab"]["grid"],
                    "given_nets": {k: list(v) for k, v in lab_given.items()},
                    "new_net": list(lab_new),
                    "usage_given": u_given, "usage_all": u_all,
                    "overflow_all": ov_all, "total": sum(ov_all.values()),
                    "accept_edge_set": report["lab"]["new_net_edges"]},
                   ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=1))
