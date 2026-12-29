// 100% Offline HMM-Style Multi-Candidate A* Road-Graph Matcher for Moe Run (TP. Nha Trang & TP. Buôn Ma Thuột).
// Features exact perpendicular segment projection, Top-K multi-source/target A* with emission & heading penalties
// (Newson & Krumm 2009), single-point GPS outlier rejection (Ranacher et al. 2016), and transparent precision scoring.
// Zero external dependencies and zero network URLs (works identically in browser & Node.js).

const EARTH_RADIUS_M = 6371008.8;
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const GRID_CELL_DEG = 0.002; // ~220 m spatial lookup bucket
const SUBDIVIDE_THRESHOLD_M = 160;
const SUBDIVIDE_TARGET_M = 120;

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

export function computeBearingDeg(lat1, lng1, lat2, lng2) {
  const phi1 = lat1 * DEG_TO_RAD;
  const phi2 = lat2 * DEG_TO_RAD;
  const dLam = (lng2 - lng1) * DEG_TO_RAD;
  const y = Math.sin(dLam) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLam);
  const deg = Math.atan2(y, x) * RAD_TO_DEG;
  return (deg + 360) % 360;
}

export function angularDiffDeg(a, b) {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  let d = Math.abs(a - b) % 360;
  if (d > 180) d = 360 - d;
  return d;
}

// Local tangent-plane perpendicular projection onto segment AB (accurate to < 0.1m at city scale)
export function projectPointToSegment(lat, lng, latA, lngA, latB, lngB) {
  const refLatRad = ((latA + latB) * 0.5) * DEG_TO_RAD;
  const mPerDegLat = 111132.92;
  const mPerDegLng = 111412.84 * Math.cos(refLatRad);

  const ax = (lngA - lng) * mPerDegLng;
  const ay = (latA - lat) * mPerDegLat;
  const bx = (lngB - lng) * mPerDegLng;
  const by = (latB - lat) * mPerDegLat;

  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  const segLen = Math.sqrt(lenSq);

  let t = 0;
  if (lenSq > 1e-6) {
    t = -(ax * dx + ay * dy) / lenSq;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
  }

  const projLat = latA + (latB - latA) * t;
  const projLng = lngA + (lngB - lngA) * t;
  const px = ax + dx * t;
  const py = ay + dy * t;
  const distM = Math.sqrt(px * px + py * py);
  const distFromA = t * segLen;
  const distFromB = (1 - t) * segLen;

  return { lat: projLat, lng: projLng, t, distM, distFromA, distFromB, segLen };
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
    this.edges = [];
    this.edgeGrid = new Map();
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

  _registerEdgeInGrid(edgeIdx, u, v) {
    const rMin = Math.floor(Math.min(this.nodeLat[u], this.nodeLat[v]) / GRID_CELL_DEG);
    const rMax = Math.floor(Math.max(this.nodeLat[u], this.nodeLat[v]) / GRID_CELL_DEG);
    const cMin = Math.floor(Math.min(this.nodeLng[u], this.nodeLng[v]) / GRID_CELL_DEG);
    const cMax = Math.floor(Math.max(this.nodeLng[u], this.nodeLng[v]) / GRID_CELL_DEG);
    // Bound unusually long edges so memory stays tiny
    const rEnd = Math.min(rMax, rMin + 12);
    const cEnd = Math.min(cMax, cMin + 12);
    for (let r = rMin; r <= rEnd; r++) {
      for (let c = cMin; c <= cEnd; c++) {
        const key = `${r},${c}`;
        let bucket = this.edgeGrid.get(key);
        if (!bucket) {
          bucket = [];
          this.edgeGrid.set(key, bucket);
        }
        bucket.push(edgeIdx);
      }
    }
  }

  _addEdge(a, b, distM, tier = 4) {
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
    const edgeIdx = this.edges.length;
    this.edges.push({ u: a, v: b, distM, tier });
    this._registerEdgeInGrid(edgeIdx, a, b);
    this.edgeCount += 1;
  }

  loadFromMapData(rawJson) {
    this.nodeLat = [];
    this.nodeLng = [];
    this.adj = [];
    this.edges = [];
    this.edgeGrid = new Map();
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
      const tier = Number.isFinite(road && road[0]) ? road[0] : 4;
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
          const steps = Math.min(30, Math.ceil(segDist / SUBDIVIDE_TARGET_M));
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
            this._addEdge(prevId, mId, subDist, tier);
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
        this._addEdge(prevId, currId, actualDist, tier);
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

  findNearestNode(lat, lng, maxDistM = 140) {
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

  findNearestSegments(lat, lng, maxDistM = 140, maxCandidates = 4) {
    if (!this.ready || !Number.isFinite(lat) || !Number.isFinite(lng)) return [];
    const baseR = Math.floor(lat / GRID_CELL_DEG);
    const baseC = Math.floor(lng / GRID_CELL_DEG);
    const seen = new Set();
    const raw = [];

    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const bucket = this.edgeGrid.get(`${baseR + dr},${baseC + dc}`);
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const edgeIdx = bucket[i];
          if (seen.has(edgeIdx)) continue;
          seen.add(edgeIdx);
          const e = this.edges[edgeIdx];
          const proj = projectPointToSegment(
            lat,
            lng,
            this.nodeLat[e.u],
            this.nodeLng[e.u],
            this.nodeLat[e.v],
            this.nodeLng[e.v]
          );
          if (proj.distM <= maxDistM) {
            raw.push({ edgeIdx, edge: e, proj });
          }
        }
      }
    }

    raw.sort((a, b) => a.proj.distM - b.proj.distM);

    // Keep spatially distinct candidate road segments so a single alley doesn't crowd out nearby main streets
    const picked = [];
    for (let i = 0; i < raw.length && picked.length < maxCandidates; i++) {
      const cand = raw[i];
      let tooClose = false;
      for (let j = 0; j < picked.length; j++) {
        const p = picked[j];
        if (
          cand.edge.u === p.edge.u ||
          cand.edge.u === p.edge.v ||
          cand.edge.v === p.edge.u ||
          cand.edge.v === p.edge.v
        ) {
          if (haversineMeters(cand.proj.lat, cand.proj.lng, p.proj.lat, p.proj.lng) < 4) {
            tooClose = true;
            break;
          }
        }
      }
      if (!tooClose) picked.push(cand);
    }

    // Guarantee at least 1 candidate when anything exists within maxDistM
    if (picked.length === 0 && raw.length > 0) picked.push(raw[0]);
    return picked;
  }

  // O(1)-spatial continuous road snapping for live 1Hz GPS points (continuity + heading weighted)
  snapPoint(lat, lng, { maxSnapDistM = 30, prevBearingDeg = null, prevEdgeIdx = null } = {}) {
    if (!this.ready || !Number.isFinite(lat) || !Number.isFinite(lng)) return { snapped: false };
    const cands = this.findNearestSegments(lat, lng, maxSnapDistM, 6);
    if (!cands.length) return { snapped: false };
    const prevEdge = Number.isInteger(prevEdgeIdx) && prevEdgeIdx >= 0 ? this.edges[prevEdgeIdx] : null;
    let best = null;
    let bestScore = Infinity;
    for (let i = 0; i < cands.length; i++) {
      const c = cands[i];
      let score = c.proj.distM;
      if (prevEdge) {
        if (c.edgeIdx === prevEdgeIdx) {
          score -= 7;
        } else if (
          c.edge.u === prevEdge.u ||
          c.edge.u === prevEdge.v ||
          c.edge.v === prevEdge.u ||
          c.edge.v === prevEdge.v
        ) {
          score -= 4;
        }
      }
      if (Number.isFinite(prevBearingDeg)) {
        const b = computeBearingDeg(
          this.nodeLat[c.edge.u],
          this.nodeLng[c.edge.u],
          this.nodeLat[c.edge.v],
          this.nodeLng[c.edge.v]
        );
        const diffBi = Math.min(angularDiffDeg(b, prevBearingDeg), angularDiffDeg((b + 180) % 360, prevBearingDeg));
        if (diffBi <= 35) score -= 3;
        else if (diffBi >= 65) score += 4;
      }
      if (score < bestScore) {
        bestScore = score;
        best = c;
      }
    }
    if (!best) return { snapped: false };
    return {
      snapped: true,
      lat: best.proj.lat,
      lng: best.proj.lng,
      distM: best.proj.distM,
      edgeIdx: best.edgeIdx,
      u: best.edge.u,
      v: best.edge.v,
    };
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

    const maxSnapDistM = Number.isFinite(opts.maxSnapDistM) ? opts.maxSnapDistM : 140;
    const maxExpansions = Number.isFinite(opts.maxExpansions) ? opts.maxExpansions : 20000;
    const maxDetourRatio = Number.isFinite(opts.maxDetourRatio) ? opts.maxDetourRatio : 3.2;
    const minChordM = Number.isFinite(opts.minChordM) ? opts.minChordM : 18;
    const maxChordM = Number.isFinite(opts.maxChordM) ? opts.maxChordM : 15000;
    const maxCandidates = Number.isFinite(opts.maxCandidates) ? Math.max(1, Math.min(8, opts.maxCandidates)) : 4;
    const prevBearingDeg = Number.isFinite(opts.prevBearingDeg) ? opts.prevBearingDeg : null;

    const chordM = haversineMeters(lat1, lng1, lat2, lng2);
    if (chordM < minChordM || chordM > maxChordM) {
      return { matched: false, reason: 'chord_out_of_range', chordM };
    }

    const startCands = this.findNearestSegments(lat1, lng1, maxSnapDistM, maxCandidates);
    const endCands = this.findNearestSegments(lat2, lng2, maxSnapDistM, maxCandidates);
    if (!startCands.length || !endCands.length) {
      return { matched: false, reason: 'no_road_near', chordM };
    }

    // Fast exact case: both GPS points project onto the very same road segment (zero vertex backtrack!)
    for (let si = 0; si < startCands.length; si++) {
      const sc = startCands[si];
      for (let ei = 0; ei < endCands.length; ei++) {
        const ec = endCands[ei];
        if (sc.edgeIdx === ec.edgeIdx) {
          const segDistM = Math.abs(sc.proj.t - ec.proj.t) * sc.proj.segLen;
          if (segDistM >= 2) {
            return {
              matched: true,
              sameSegment: true,
              points: [
                [sc.proj.lat, sc.proj.lng],
                [ec.proj.lat, ec.proj.lng],
              ],
              distanceM: segDistM,
              chordM,
              snappedStartDistM: sc.proj.distM,
              snappedEndDistM: ec.proj.distM,
              candidatesChecked: startCands.length * endCands.length,
              expansions: 0,
            };
          }
        }
      }
    }

    // Build target map from both endpoints of Top-K end candidates (HMM emission weighting)
    let maxEndSnapDistM = 0;
    const targetMap = new Map();
    for (let ei = 0; ei < endCands.length; ei++) {
      const ec = endCands[ei];
      if (ec.proj.distM > maxEndSnapDistM) maxEndSnapDistM = ec.proj.distM;
      const emitPen = ec.proj.distM * 1.4;
      const ends = [
        [ec.edge.u, ec.proj.distFromA],
        [ec.edge.v, ec.proj.distFromB],
      ];
      for (let k = 0; k < 2; k++) {
        const nid = ends[k][0];
        const tailCost = ends[k][1] + emitPen;
        const prev = targetMap.get(nid);
        if (!prev || tailCost < prev.tailCost) {
          targetMap.set(nid, { cand: ec, tailCost, distAlongEdge: ends[k][1] });
        }
      }
    }

    // Multi-source A* seeded from both endpoints of Top-K start candidates
    const gScore = new Map();
    const cameFrom = new Map();
    const startOrigin = new Map(); // nid -> { cand, distAlongEdge, emitCost }
    const closed = new Set();
    const open = new MinHeap();

    for (let si = 0; si < startCands.length; si++) {
      const sc = startCands[si];
      const emitPen = sc.proj.distM * 1.4;
      const u = sc.edge.u;
      const v = sc.edge.v;
      const segBearingUV = computeBearingDeg(this.nodeLat[u], this.nodeLng[u], this.nodeLat[v], this.nodeLng[v]);
      const segBearingVU = (segBearingUV + 180) % 360;
      const starts = [
        [u, sc.proj.distFromA, segBearingVU],
        [v, sc.proj.distFromB, segBearingUV],
      ];
      for (let k = 0; k < 2; k++) {
        const nid = starts[k][0];
        const distAlong = starts[k][1];
        const moveBearing = starts[k][2];
        const headingBias =
          prevBearingDeg !== null && angularDiffDeg(moveBearing, prevBearingDeg) > 125 ? 18 : 0;
        const initCost = emitPen + headingBias + distAlong;
        const prevG = gScore.get(nid);
        if (prevG === undefined || initCost < prevG) {
          gScore.set(nid, initCost);
          cameFrom.delete(nid);
          startOrigin.set(nid, { cand: sc, emitCost: emitPen + headingBias });
          const h = Math.max(0, haversineMeters(this.nodeLat[nid], this.nodeLng[nid], lat2, lng2) - maxEndSnapDistM);
          open.push(nid, initCost + h);
        }
      }
    }

    let bestGoal = -1;
    let bestTotal = Infinity;
    let expansions = 0;

    while (open.size > 0 && expansions < maxExpansions) {
      const curr = open.pop();
      if (closed.has(curr)) continue;
      const currG = gScore.get(curr);
      if (currG >= bestTotal) break;

      const tInfo = targetMap.get(curr);
      if (tInfo) {
        const total = currG + tInfo.tailCost;
        if (total < bestTotal) {
          bestTotal = total;
          bestGoal = curr;
        }
      }

      closed.add(curr);
      expansions += 1;

      const neighbors = this.adj[curr];
      for (let i = 0; i < neighbors.length; i++) {
        const next = neighbors[i][0];
        if (closed.has(next)) continue;
        const tentativeG = currG + neighbors[i][1];
        if (tentativeG >= bestTotal) continue;
        const prevG = gScore.get(next);
        if (prevG === undefined || tentativeG < prevG) {
          gScore.set(next, tentativeG);
          cameFrom.set(next, curr);
          const h = Math.max(0, haversineMeters(this.nodeLat[next], this.nodeLng[next], lat2, lng2) - maxEndSnapDistM);
          open.push(next, tentativeG + h);
        }
      }
    }

    if (bestGoal < 0) {
      return { matched: false, reason: 'no_path', chordM, expansions };
    }

    const revIds = [bestGoal];
    let cur = bestGoal;
    while (cameFrom.has(cur)) {
      const p = cameFrom.get(cur);
      revIds.push(p);
      cur = p;
    }

    const originInfo = startOrigin.get(cur);
    const goalInfo = targetMap.get(bestGoal);
    const sc = originInfo ? originInfo.cand : startCands[0];
    const ec = goalInfo ? goalInfo.cand : endCands[0];

    // Reconstruct exact road geometry from projected start -> intersections -> projected end (no overshoot!)
    const rawPts = [[sc.proj.lat, sc.proj.lng]];
    for (let i = revIds.length - 1; i >= 0; i--) {
      const nid = revIds[i];
      rawPts.push([this.nodeLat[nid], this.nodeLng[nid]]);
    }
    rawPts.push([ec.proj.lat, ec.proj.lng]);

    // Deduplicate near-identical consecutive points (< 0.5m)
    const points = [rawPts[0]];
    for (let i = 1; i < rawPts.length; i++) {
      const prev = points[points.length - 1];
      if (haversineMeters(prev[0], prev[1], rawPts[i][0], rawPts[i][1]) >= 0.5) {
        points.push(rawPts[i]);
      }
    }

    let distanceM = 0;
    for (let i = 1; i < points.length; i++) {
      distanceM += haversineMeters(points[i - 1][0], points[i - 1][1], points[i][0], points[i][1]);
    }

    const maxAllowedM = Math.max(chordM * maxDetourRatio, chordM + 350);
    if (points.length < 2 || distanceM > maxAllowedM) {
      return { matched: false, reason: 'detour_too_long', chordM, distanceM, expansions };
    }

    return {
      matched: true,
      points,
      distanceM,
      chordM,
      snappedStartDistM: sc.proj.distM,
      snappedEndDistM: ec.proj.distM,
      candidatesChecked: startCands.length * endCands.length,
      expansions,
    };
  }
}

// Reject impossible 1-point GPS spikes (A->B > 30m, B->C > 30m, A->C < 18m within <= 4s)
export function cleanTrackOutliers(points) {
  if (!Array.isArray(points) || points.length < 3) {
    return { points: Array.isArray(points) ? points.slice() : [], removedCount: 0 };
  }
  const out = [points[0].slice()];
  let removedCount = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const a = out[out.length - 1];
    const b = points[i];
    const c = points[i + 1];
    const dAB = haversineMeters(a[0], a[1], b[0], b[1]);
    const dBC = haversineMeters(b[0], b[1], c[0], c[1]);
    const dAC = haversineMeters(a[0], a[1], c[0], c[1]);
    const dtAC = (Number(c[2]) || 0) - (Number(a[2]) || 0);
    if (dAB > 30 && dBC > 30 && dAC < 18 && dtAC >= 0 && dtAC <= 4) {
      removedCount += 1;
      continue;
    }
    out.push(b.slice());
  }
  out.push(points[points.length - 1].slice());
  return { points: out, removedCount };
}

// Transparent precision evaluation for any compact run track
export function evaluateTrackPrecision(points, meta = {}) {
  const arr = Array.isArray(points) ? points : [];
  const snappedGaps = Number(meta.snappedGaps) || 0;
  const avgAccuracyM = Number.isFinite(meta.avgAccuracyM) && meta.avgAccuracyM > 0
    ? Math.round(meta.avgAccuracyM * 10) / 10
    : null;

  let unmatchedGapCount = 0;
  let maxGapM = 0;
  for (let i = 1; i < arr.length; i++) {
    const a = arr[i - 1];
    const b = arr[i];
    const d = haversineMeters(a[0], a[1], b[0], b[1]);
    if (d > maxGapM) maxGapM = d;
    if (d >= 45) unmatchedGapCount += 1;
  }

  let score = 98;
  if (avgAccuracyM !== null && avgAccuracyM > 6) {
    score -= Math.min(20, (avgAccuracyM - 6) * 0.65);
  }
  if (snappedGaps > 0) {
    score -= Math.min(12, snappedGaps * 2.5);
  }
  if (unmatchedGapCount > 0 && snappedGaps === 0) {
    score -= Math.min(35, unmatchedGapCount * 9);
  }
  if (arr.length < 4) {
    score -= 12;
  }
  const scorePct = Math.max(50, Math.min(99, Math.round(score)));

  let grade = 'high';
  let label = `🎯 Chính xác cao (~${scorePct}%)`;
  if (scorePct < 78 || (unmatchedGapCount > 0 && snappedGaps === 0)) {
    grade = 'low';
    label = `⚠️ Có ${unmatchedGapCount} đoạn đứt sóng (~${scorePct}%) — nên bấm Khớp đường`;
  } else if (snappedGaps > 0) {
    grade = 'medium';
    label = `🛣️ Đã khớp đường thực A* (~${scorePct}%)`;
  } else if (scorePct < 88) {
    grade = 'medium';
    label = `📡 Khá chính xác (~${scorePct}%)`;
  }

  return {
    scorePct,
    grade,
    label,
    unmatchedGapCount,
    maxGapM: Math.round(maxGapM),
    avgAccuracyM,
    snappedGaps,
  };
}

// Reconstruct straight-line GPS gaps in a saved compact run track: [[lat, lng, tSec, speedMps, ele?], ...]
export function snapTrackGapsToRoads(points, router, opts = {}) {
  if (!Array.isArray(points) || points.length < 2 || !router || !router.ready) {
    return {
      changed: false,
      gapsMatched: 0,
      addedPoints: 0,
      outliersRemoved: 0,
      oldDistanceM: 0,
      newDistanceM: 0,
      precisionBefore: evaluateTrackPrecision(points),
      precisionAfter: evaluateTrackPrecision(points),
      points: Array.isArray(points) ? points.slice() : [],
    };
  }

  const precisionBefore = evaluateTrackPrecision(points);
  const cleaned = cleanTrackOutliers(points);
  const src = cleaned.points;

  const minGapM = Number.isFinite(opts.minGapM) ? opts.minGapM : 25;
  const minGapSec = Number.isFinite(opts.minGapSec) ? opts.minGapSec : 5;
  const maxSpeedMps = Number.isFinite(opts.maxSpeedMps) ? opts.maxSpeedMps : 12;

  let oldDistanceM = 0;
  let newDistanceM = 0;
  let gapsMatched = 0;
  let addedPoints = 0;
  const out = [src[0].slice()];

  for (let i = 1; i < src.length; i++) {
    const a = src[i - 1];
    const b = src[i];
    const chordM = haversineMeters(a[0], a[1], b[0], b[1]);
    oldDistanceM += chordM;
    const tA = Number(a[2]) || 0;
    const tB = Number(b[2]) || 0;
    const dtSec = tB - tA;

    let snapped = false;
    if (chordM >= minGapM && (dtSec <= 0 || dtSec >= minGapSec)) {
      let prevBearingDeg = null;
      if (out.length >= 2) {
        const p0 = out[out.length - 2];
        if (haversineMeters(p0[0], p0[1], a[0], a[1]) >= 4) {
          prevBearingDeg = computeBearingDeg(p0[0], p0[1], a[0], a[1]);
        }
      }
      const matched = router.routeBetween(a[0], a[1], b[0], b[1], { ...opts, prevBearingDeg });
      if (
        matched &&
        matched.matched &&
        Array.isArray(matched.points) &&
        matched.points.length >= 2 &&
        (dtSec <= 0 || matched.distanceM / dtSec <= maxSpeedMps)
      ) {
        const hasEle = Number.isFinite(a[4]) && Number.isFinite(b[4]);
        const segSpeed = dtSec > 0
          ? Math.round((matched.distanceM / dtSec) * 100) / 100
          : (Number(b[3]) || 0);
        // Only insert interior points when A* returned a curved multi-vertex path
        if (matched.points.length >= 3) {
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

  const changed = gapsMatched > 0 || cleaned.removedCount > 0;
  const precisionAfter = evaluateTrackPrecision(out, { snappedGaps: gapsMatched });

  return {
    changed,
    gapsMatched,
    addedPoints,
    outliersRemoved: cleaned.removedCount,
    oldDistanceM: Math.round(oldDistanceM * 10) / 10,
    newDistanceM: Math.round(newDistanceM * 10) / 10,
    precisionBefore,
    precisionAfter,
    points: out,
  };
}
