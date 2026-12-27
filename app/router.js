// 100% Offline A* Road-Graph Matcher for Moe Run (TP. Nha Trang & TP. Buôn Ma Thuột).
// Builds an undirected street graph directly from bundled OSM delta-encoded vector maps
// so sparse/wake-up GPS gaps snap onto real connected streets instead of straight lines.
// Zero external dependencies and zero network URLs (works identically in browser & Node.js).

const EARTH_RADIUS_M = 6371008.8;
const DEG_TO_RAD = Math.PI / 180;
const GRID_CELL_DEG = 0.002; // ~220 m spatial lookup bucket
const SUBDIVIDE_THRESHOLD_M = 80;
const SUBDIVIDE_TARGET_M = 60;

function haversineMeters(lat1, lng1, lat2, lng2) {
  const dLat = (lat2 - lat1) * DEG_TO_RAD;
  const dLng = (lng2 - lng1) * DEG_TO_RAD;
  const rLat1 = lat1 * DEG_TO_RAD;
  const rLat2 = lat2 * DEG_TO_RAD;
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const a = sinLat * sinLat + Math.cos(rLat1) * Math.cos(rLat2) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

class MinHeap {
  constructor() {
    this.ids = [];
    this.keys = [];
  }

  get size() {
    return this.ids.length;
  }

  push(id, key) {
    let i = this.ids.length;
    this.ids.push(id);
    this.keys.push(key);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.keys[p] <= this.keys[i]) break;
      this.swap(i, p);
      i = p;
    }
  }

  pop() {
    const n = this.ids.length;
    if (n === 0) return -1;
    const topId = this.ids[0];
    const lastId = this.ids.pop();
    const lastKey = this.keys.pop();
    if (n > 1) {
      this.ids[0] = lastId;
      this.keys[0] = lastKey;
      let i = 0;
      const len = this.ids.length;
      while (true) {
        let best = i;
        const l = i * 2 + 1;
        const r = l + 1;
        if (l < len && this.keys[l] < this.keys[best]) best = l;
        if (r < len && this.keys[r] < this.keys[best]) best = r;
        if (best === i) break;
        this.swap(i, best);
        i = best;
      }
    }
    return topId;
  }

  swap(i, j) {
    const ti = this.ids[i];
    this.ids[i] = this.ids[j];
    this.ids[j] = ti;
    const tk = this.keys[i];
    this.keys[i] = this.keys[j];
    this.keys[j] = tk;
  }
}

export class OfflineRoadRouter {
  constructor() {
    this.ready = false;
    this.nodeLat = [];
    this.nodeLng = [];
    this.adj = [];
    this.grid = new Map();
    this.nodeMap = new Map();
    this.nodeCount = 0;
    this.edgeCount = 0;
  }

  _gridKey(lat, lng) {
    return `${Math.floor(lat / GRID_CELL_DEG)},${Math.floor(lng / GRID_CELL_DEG)}`;
  }

  _getOrCreateNode(lat, lng, quantKey) {
    const existing = this.nodeMap.get(quantKey);
    if (existing !== undefined) return existing;
    const id = this.nodeLat.length;
    this.nodeLat.push(lat);
    this.nodeLng.push(lng);
    this.adj.push([]);
    this.nodeMap.set(quantKey, id);
    const gk = this._gridKey(lat, lng);
    let bucket = this.grid.get(gk);
    if (!bucket) {
      bucket = [];
      this.grid.set(gk, bucket);
    }
    bucket.push(id);
    return id;
  }

  _addEdge(a, b, distM) {
    if (a === b || distM < 0.5) return;
    const listA = this.adj[a];
    for (let i = 0; i < listA.length; i++) {
      if (listA[i][0] === b) {
        if (distM < listA[i][1]) {
          listA[i][1] = distM;
          const listB = this.adj[b];
          for (let j = 0; j < listB.length; j++) {
            if (listB[j][0] === a) {
              listB[j][1] = distM;
              break;
            }
          }
        }
        return;
      }
    }
    listA.push([b, distM]);
    this.adj[b].push([a, distM]);
    this.edgeCount += 1;
  }

  loadFromMapData(rawJson) {
    this.nodeLat = [];
    this.nodeLng = [];
    this.adj = [];
    this.grid = new Map();
    this.nodeMap = new Map();
    this.nodeCount = 0;
    this.edgeCount = 0;
    this.ready = false;

    const roads = rawJson && Array.isArray(rawJson.roads) ? rawJson.roads : [];
    const scale = Number(rawJson && rawJson.scale) || 1e5;
    if (!roads.length) return this;

    // Quantize to ~2.2m grid so shared OSM intersections weld together cleanly without merging parallel lanes
    const qDiv = Math.max(1, scale / 50000);
    const quantKeyFor = (x, y) => `${Math.round(x / qDiv)},${Math.round(y / qDiv)}`;
    const quantKeyForLatLng = (lat, lng) => quantKeyFor(lng * scale, lat * scale);

    for (let rIdx = 0; rIdx < roads.length; rIdx++) {
      const road = roads[rIdx];
      const delta = road && road[2];
      if (!Array.isArray(delta) || delta.length < 4) continue;

      let x = delta[0];
      let y = delta[1];
      let prevLat = y / scale;
      let prevLng = x / scale;
      let prevId = this._getOrCreateNode(prevLat, prevLng, quantKeyFor(x, y));

      for (let i = 2; i < delta.length; i += 2) {
        x += delta[i];
        y += delta[i + 1];
        const lat = y / scale;
        const lng = x / scale;
        const segDist = haversineMeters(prevLat, prevLng, lat, lng);
        if (segDist < 0.5) continue;

        if (segDist > SUBDIVIDE_THRESHOLD_M) {
          const steps = Math.min(40, Math.ceil(segDist / SUBDIVIDE_TARGET_M));
          for (let s = 1; s < steps; s++) {
            const frac = s / steps;
            const mLat = prevLat + (lat - prevLat) * frac;
            const mLng = prevLng + (lng - prevLng) * frac;
            const mId = this._getOrCreateNode(mLat, mLng, quantKeyForLatLng(mLat, mLng));
            const subDist = haversineMeters(
              this.nodeLat[prevId],
              this.nodeLng[prevId],
              this.nodeLat[mId],
              this.nodeLng[mId]
            );
            this._addEdge(prevId, mId, subDist);
            prevId = mId;
          }
        }

        const currId = this._getOrCreateNode(lat, lng, quantKeyFor(x, y));
        const actualDist = haversineMeters(
          this.nodeLat[prevId],
          this.nodeLng[prevId],
          this.nodeLat[currId],
          this.nodeLng[currId]
        );
        this._addEdge(prevId, currId, actualDist);
        prevId = currId;
        prevLat = lat;
        prevLng = lng;
      }
    }

    // Free construction-only lookup map to save mobile RAM
    this.nodeMap = new Map();
    this.nodeCount = this.nodeLat.length;
    this.ready = this.nodeCount > 0 && this.edgeCount > 0;
    return this;
  }

  findNearestNode(lat, lng, maxDistM = 130) {
    if (!this.ready || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    const baseR = Math.floor(lat / GRID_CELL_DEG);
    const baseC = Math.floor(lng / GRID_CELL_DEG);
    let bestId = -1;
    let bestDist = maxDistM;

    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const bucket = this.grid.get(`${baseR + dr},${baseC + dc}`);
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const id = bucket[i];
          const d = haversineMeters(lat, lng, this.nodeLat[id], this.nodeLng[id]);
          if (d <= bestDist) {
            bestDist = d;
            bestId = id;
          }
        }
      }
    }
    return bestId >= 0 ? { id: bestId, distM: bestDist } : null;
  }

  routeBetween(lat1, lng1, lat2, lng2, opts = {}) {
    if (!this.ready) return { matched: false, reason: 'not_ready' };
    if (
      !Number.isFinite(lat1) ||
      !Number.isFinite(lng1) ||
      !Number.isFinite(lat2) ||
      !Number.isFinite(lng2)
    ) {
      return { matched: false, reason: 'invalid_coords' };
    }

    const maxSnapDistM = Number.isFinite(opts.maxSnapDistM) ? opts.maxSnapDistM : 130;
    const maxExpansions = Number.isFinite(opts.maxExpansions) ? opts.maxExpansions : 12000;
    const maxDetourRatio = Number.isFinite(opts.maxDetourRatio) ? opts.maxDetourRatio : 3.2;
    const minChordM = Number.isFinite(opts.minChordM) ? opts.minChordM : 20;
    const maxChordM = Number.isFinite(opts.maxChordM) ? opts.maxChordM : 15000;

    const chordM = haversineMeters(lat1, lng1, lat2, lng2);
    if (chordM < minChordM || chordM > maxChordM) {
      return { matched: false, reason: 'chord_out_of_range', chordM };
    }

    const startSnap = this.findNearestNode(lat1, lng1, maxSnapDistM);
    const endSnap = this.findNearestNode(lat2, lng2, maxSnapDistM);
    if (!startSnap || !endSnap || startSnap.id === endSnap.id) {
      return { matched: false, reason: 'no_road_near', chordM };
    }

    const startId = startSnap.id;
    const endId = endSnap.id;
    const endLat = this.nodeLat[endId];
    const endLng = this.nodeLng[endId];

    const gScore = new Map();
    const cameFrom = new Map();
    const closed = new Set();
    const open = new MinHeap();

    gScore.set(startId, 0);
    open.push(startId, haversineMeters(this.nodeLat[startId], this.nodeLng[startId], endLat, endLng));

    let found = false;
    let expansions = 0;

    while (open.size > 0 && expansions < maxExpansions) {
      const curr = open.pop();
      if (closed.has(curr)) continue;
      if (curr === endId) {
        found = true;
        break;
      }
      closed.add(curr);
      expansions += 1;

      const currG = gScore.get(curr);
      const neighbors = this.adj[curr];
      for (let i = 0; i < neighbors.length; i++) {
        const next = neighbors[i][0];
        if (closed.has(next)) continue;
        const tentativeG = currG + neighbors[i][1];
        const prevG = gScore.get(next);
        if (prevG === undefined || tentativeG < prevG) {
          gScore.set(next, tentativeG);
          cameFrom.set(next, curr);
          const h = haversineMeters(this.nodeLat[next], this.nodeLng[next], endLat, endLng);
          open.push(next, tentativeG + h);
        }
      }
    }

    if (!found) {
      return { matched: false, reason: 'no_path', chordM, expansions };
    }

    const revIds = [endId];
    let cur = endId;
    while (cur !== startId) {
      const p = cameFrom.get(cur);
      if (p === undefined) {
        return { matched: false, reason: 'broken_path', chordM, expansions };
      }
      revIds.push(p);
      cur = p;
    }

    const points = [];
    if (startSnap.distM > 4) {
      points.push([lat1, lng1]);
    }
    for (let i = revIds.length - 1; i >= 0; i--) {
      const nid = revIds[i];
      points.push([this.nodeLat[nid], this.nodeLng[nid]]);
    }
    if (endSnap.distM > 4) {
      points.push([lat2, lng2]);
    }

    let distanceM = 0;
    for (let i = 1; i < points.length; i++) {
      distanceM += haversineMeters(points[i - 1][0], points[i - 1][1], points[i][0], points[i][1]);
    }

    const maxAllowedM = Math.max(chordM * maxDetourRatio, chordM + 350);
    if (points.length < 3 || distanceM > maxAllowedM) {
      return { matched: false, reason: 'detour_too_long', chordM, distanceM, expansions };
    }

    return {
      matched: true,
      points,
      distanceM,
      chordM,
      snappedStartDistM: startSnap.distM,
      snappedEndDistM: endSnap.distM,
      expansions,
    };
  }
}

// Reconstruct straight-line GPS gaps in a saved compact run track: [[lat, lng, tSec, speedMps, ele?], ...]
export function snapTrackGapsToRoads(points, router, opts = {}) {
  if (!Array.isArray(points) || points.length < 2 || !router || !router.ready) {
    return {
      changed: false,
      gapsMatched: 0,
      addedPoints: 0,
      oldDistanceM: 0,
      newDistanceM: 0,
      points: Array.isArray(points) ? points.slice() : [],
    };
  }

  const minGapM = Number.isFinite(opts.minGapM) ? opts.minGapM : 35;
  const minGapSec = Number.isFinite(opts.minGapSec) ? opts.minGapSec : 6;
  const maxSpeedMps = Number.isFinite(opts.maxSpeedMps) ? opts.maxSpeedMps : 12;

  let oldDistanceM = 0;
  let newDistanceM = 0;
  let gapsMatched = 0;
  let addedPoints = 0;
  const out = [points[0].slice()];

  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const chordM = haversineMeters(a[0], a[1], b[0], b[1]);
    oldDistanceM += chordM;
    const tA = Number(a[2]) || 0;
    const tB = Number(b[2]) || 0;
    const dtSec = tB - tA;

    let snapped = false;
    if (chordM >= minGapM && (dtSec <= 0 || dtSec >= minGapSec)) {
      const matched = router.routeBetween(a[0], a[1], b[0], b[1], opts);
      if (
        matched &&
        matched.matched &&
        Array.isArray(matched.points) &&
        matched.points.length >= 3 &&
        (dtSec <= 0 || matched.distanceM / dtSec <= maxSpeedMps)
      ) {
        const hasEle = Number.isFinite(a[4]) && Number.isFinite(b[4]);
        const segSpeed = dtSec > 0
          ? Math.round((matched.distanceM / dtSec) * 100) / 100
          : (Number(b[3]) || 0);
        let segCum = 0;
        for (let k = 1; k < matched.points.length - 1; k++) {
          const prevMp = matched.points[k - 1];
          const mp = matched.points[k];
          segCum += haversineMeters(prevMp[0], prevMp[1], mp[0], mp[1]);
          const frac = Math.min(1, segCum / Math.max(1, matched.distanceM));
          const pt = [
            Math.round(mp[0] * 1e5) / 1e5,
            Math.round(mp[1] * 1e5) / 1e5,
            Math.round(tA + dtSec * frac),
            segSpeed,
          ];
          if (hasEle) {
            pt.push(Math.round((a[4] + (b[4] - a[4]) * frac) * 10) / 10);
          }
          out.push(pt);
          addedPoints += 1;
        }
        newDistanceM += matched.distanceM;
        gapsMatched += 1;
        snapped = true;
      }
    }

    if (!snapped) {
      newDistanceM += chordM;
    }
    out.push(b.slice());
  }

  return {
    changed: gapsMatched > 0,
    gapsMatched,
    addedPoints,
    oldDistanceM: Math.round(oldDistanceM * 10) / 10,
    newDistanceM: Math.round(newDistanceM * 10) / 10,
    points: out,
  };
}
