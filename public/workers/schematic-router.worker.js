/* Web Worker for obstacle-avoiding orthogonal A* schematic wire routing */
const GRID = 20;

function snap(v) {
  return Math.round(v / GRID) * GRID;
}

function key(gx, gy) {
  return `${gx},${gy}`;
}

function heuristic(ax, ay, bx, by) {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

function routeEdgeAStar(sx, sy, tx, ty, obstacles, bounds, sSide = 1, tSide = -1) {
  const startY = snap(sy);
  const endY = snap(ty);

  // Quick unobstructed L/Z orthogonal route check
  const stub = 24;
  const x1 = sx + sSide * stub;
  const x2 = tx + tSide * stub;

  const isBlocked = (gx, gy) => {
    const px = gx * GRID;
    const py = gy * GRID;
    for (let i = 0; i < obstacles.length; i++) {
      const o = obstacles[i];
      if (px >= o.x && px <= o.x + o.w && py >= o.y && py <= o.y + o.h) {
        return true;
      }
    }
    return false;
  };

  const sgx = Math.round(x1 / GRID);
  const sgy = Math.round(startY / GRID);
  const tgx = Math.round(x2 / GRID);
  const tgy = Math.round(endY / GRID);

  const minGx = Math.floor(bounds.minX / GRID);
  const maxGx = Math.ceil(bounds.maxX / GRID);
  const minGy = Math.floor(bounds.minY / GRID);
  const maxGy = Math.ceil(bounds.maxY / GRID);

  // Bounded A* search (fast cap so large sheets never freeze)
  const open = [{ gx: sgx, gy: sgy, g: 0, f: heuristic(sgx, sgy, tgx, tgy), dir: -1 }];
  const cameFrom = new Map();
  const gScore = new Map();
  gScore.set(key(sgx, sgy), 0);

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  let found = null;
  let iterations = 0;
  const MAX_ITER = 2200;

  while (open.length > 0 && iterations < MAX_ITER) {
    iterations++;
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const cur = open.splice(bestIdx, 1)[0];

    if (cur.gx === tgx && cur.gy === tgy) {
      found = cur;
      break;
    }

    const curK = key(cur.gx, cur.gy);
    for (let d = 0; d < 4; d++) {
      const nx = cur.gx + dirs[d][0];
      const ny = cur.gy + dirs[d][1];
      if (nx < minGx || nx > maxGx || ny < minGy || ny > maxGy) continue;
      if (!(nx === tgx && ny === tgy) && isBlocked(nx, ny)) continue;

      const turnPenalty = cur.dir !== -1 && cur.dir !== d ? 2.5 : 0;
      const ng = cur.g + 1 + turnPenalty;
      const nk = key(nx, ny);
      const prevG = gScore.get(nk);
      if (prevG === undefined || ng < prevG) {
        gScore.set(nk, ng);
        cameFrom.set(nk, { pk: curK, dir: d, gx: cur.gx, gy: cur.gy });
        open.push({
          gx: nx,
          gy: ny,
          g: ng,
          f: ng + heuristic(nx, ny, tgx, tgy),
          dir: d,
        });
      }
    }
  }

  if (!found) {
    const midX = (sx + tx) / 2;
    if (tx >= sx + 40) {
      return [
        { x: sx, y: sy },
        { x: midX, y: sy },
        { x: midX, y: ty },
        { x: tx, y: ty },
      ];
    }
    const detourY = Math.min(sy, ty) - 60;
    return [
      { x: sx, y: sy },
      { x: sx + 28, y: sy },
      { x: sx + 28, y: detourY },
      { x: tx - 28, y: detourY },
      { x: tx - 28, y: ty },
      { x: tx, y: ty },
    ];
  }

  const rawPts = [];
  let traceK = key(tgx, tgy);
  rawPts.push({ x: tgx * GRID, y: tgy * GRID });
  while (cameFrom.has(traceK)) {
    const prev = cameFrom.get(traceK);
    rawPts.push({ x: prev.gx * GRID, y: prev.gy * GRID });
    traceK = prev.pk;
  }
  rawPts.reverse();

  const full = [{ x: sx, y: sy }, ...rawPts, { x: tx, y: ty }];
  // Simplify collinear points
  const simplified = [];
  for (let i = 0; i < full.length; i++) {
    const p = full[i];
    if (simplified.length >= 2) {
      const a = simplified[simplified.length - 2];
      const b = simplified[simplified.length - 1];
      if (
        (Math.abs(a.x - b.x) < 0.5 && Math.abs(b.x - p.x) < 0.5) ||
        (Math.abs(a.y - b.y) < 0.5 && Math.abs(b.y - p.y) < 0.5)
      ) {
        simplified[simplified.length - 1] = p;
        continue;
      }
    }
    simplified.push(p);
  }
  return simplified;
}

function computeCrossings(routesMap) {
  const crossingsByEdge = {};
  const edgeIds = Object.keys(routesMap);
  const segsByEdge = {};

  for (const id of edgeIds) {
    const pts = routesMap[id];
    const segs = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const horiz = Math.abs(a.y - b.y) < 0.5;
      const vert = Math.abs(a.x - b.x) < 0.5;
      if (horiz || vert) {
        segs.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, horiz });
      }
    }
    segsByEdge[id] = segs;
    crossingsByEdge[id] = [];
  }

  for (let i = 0; i < edgeIds.length; i++) {
    const idA = edgeIds[i];
    for (let j = i + 1; j < edgeIds.length; j++) {
      const idB = edgeIds[j];
      const segsA = segsByEdge[idA];
      const segsB = segsByEdge[idB];
      for (const sa of segsA) {
        for (const sb of segsB) {
          if (sa.horiz === sb.horiz) continue;
          const h = sa.horiz ? sa : sb;
          const v = sa.horiz ? sb : sa;
          const hMinX = Math.min(h.x1, h.x2);
          const hMaxX = Math.max(h.x1, h.x2);
          const vMinY = Math.min(v.y1, v.y2);
          const vMaxY = Math.max(v.y1, v.y2);
          if (v.x1 > hMinX + 12 && v.x1 < hMaxX - 12 && h.y1 > vMinY + 12 && h.y1 < vMaxY - 12) {
            if (sa.horiz) {
              crossingsByEdge[idA].push({ x: v.x1, y: h.y1, orientation: "h" });
            } else {
              crossingsByEdge[idB].push({ x: v.x1, y: h.y1, orientation: "h" });
            }
          }
        }
      }
    }
  }
  return crossingsByEdge;
}

self.onmessage = function (ev) {
  const { requestId, edges, obstacles, bounds } = ev.data;
  const routes = {};
  for (let i = 0; i < edges.length; i++) {
    const e = edges[i];
    routes[e.id] = routeEdgeAStar(e.sx, e.sy, e.tx, e.ty, obstacles, bounds, e.sSide ?? 1, e.tSide ?? -1);
  }
  const crossings = computeCrossings(routes);
  self.postMessage({ requestId, routes, crossings });
};
