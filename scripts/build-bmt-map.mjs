import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve('D:/appchaybo/duanaaa');
const OUT_DIR = path.join(ROOT, 'app', 'data');
const MAP_GZ_OUT = path.join(OUT_DIR, 'bmt-map.json.gz');

fs.mkdirSync(OUT_DIR, { recursive: true });

// Full TP. Buon Ma Thuot metropolitan coverage (~26 km N-S x 28 km E-W)
// Covers Ngã Sáu, Tân An, Cư Êbur, Ea Tu, Hòa Thắng / Sân bay BMT, Hồ Ea Kao, Hòa Khánh, Hòa Xuân, Thành Nhất
const BBOX = {
  s: 12.56,
  w: 107.92,
  n: 12.80,
  e: 108.18,
};
const SCALE = 1e5; // ~1.1m precision

const OVERPASS_MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://lz4.overpass-api.de/api/interpreter',
];

const OVERPASS_QUERY = `
[out:json][timeout:150][bbox:${BBOX.s},${BBOX.w},${BBOX.n},${BBOX.e}];
(
  way["highway"]["highway"!~"^(proposed|construction|abandoned|razed|bus_stop|crossing|elevator|corridor)$"];
  way["natural"="water"];
  way["waterway"~"^(river|riverbank|canal|stream)$"];
  way["leisure"~"^(park|garden|stadium|pitch)$"];
  node["place"~"^(city|town|suburb|quarter|neighbourhood|village|hamlet)$"];
);
out body;
>;
out skel qt;
`.trim();

async function fetchOverpass() {
  let lastErr = null;
  for (const url of OVERPASS_MIRRORS) {
    try {
      console.log(`Fetching FULL Buon Ma Thuot OSM data from ${url} ...`);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 165_000);
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'User-Agent': 'MoeRunBmtOffline/1.0',
        },
        body: `data=${encodeURIComponent(OVERPASS_QUERY)}`,
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
      const data = await res.json();
      if (!data?.elements?.length) throw new Error('Empty Overpass response');
      console.log(`Received ${data.elements.length} OSM elements from ${url}`);
      return data;
    } catch (err) {
      lastErr = err;
      console.warn(`Mirror failed (${url}): ${err.message}`);
    }
  }
  throw new Error(`All Overpass mirrors failed: ${lastErr?.message}`);
}

function tierOfHighway(hw) {
  switch (hw) {
    case 'motorway':
    case 'motorway_link':
    case 'trunk':
    case 'trunk_link':
      return 0;
    case 'primary':
    case 'primary_link':
      return 1;
    case 'secondary':
    case 'secondary_link':
      return 2;
    case 'tertiary':
    case 'tertiary_link':
      return 3;
    case 'unclassified':
    case 'residential':
    case 'living_street':
    case 'road':
      return 4;
    case 'pedestrian':
    case 'footway':
    case 'cycleway':
    case 'path':
    case 'track':
    case 'steps':
    case 'bridleway':
      return 5;
    case 'service':
      return 6;
    default:
      return 6;
  }
}

function simplifyCoords(flat, eps) {
  const n = flat.length / 2;
  if (n <= 2 || eps <= 0) return flat;
  const keep = new Uint8Array(n);
  keep[0] = 1;
  keep[n - 1] = 1;
  const eps2 = eps * eps;
  const stack = [[0, n - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    if (b - a <= 1) continue;
    const ax = flat[a * 2];
    const ay = flat[a * 2 + 1];
    const bx = flat[b * 2];
    const by = flat[b * 2 + 1];
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    let maxDist2 = -1;
    let idx = -1;
    for (let i = a + 1; i < b; i++) {
      const px = flat[i * 2];
      const py = flat[i * 2 + 1];
      let d2;
      if (len2 === 0) {
        const ex = px - ax;
        const ey = py - ay;
        d2 = ex * ex + ey * ey;
      } else {
        const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
        const cx = ax + t * dx;
        const cy = ay + t * dy;
        const ex = px - cx;
        const ey = py - cy;
        d2 = ex * ex + ey * ey;
      }
      if (d2 > maxDist2) {
        maxDist2 = d2;
        idx = i;
      }
    }
    if (maxDist2 > eps2 && idx !== -1) {
      keep[idx] = 1;
      stack.push([a, idx], [idx, b]);
    }
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    if (keep[i]) out.push(flat[i * 2], flat[i * 2 + 1]);
  }
  return out;
}

function encodeDelta(flat) {
  if (flat.length < 2) return [];
  const out = new Array(flat.length);
  let px = flat[0];
  let py = flat[1];
  out[0] = px;
  out[1] = py;
  for (let i = 2; i < flat.length; i += 2) {
    const x = flat[i];
    const y = flat[i + 1];
    out[i] = x - px;
    out[i + 1] = y - py;
    px = x;
    py = y;
  }
  return out;
}

function isClosed(flat) {
  if (flat.length < 8) return false;
  return flat[0] === flat[flat.length - 2] && flat[1] === flat[flat.length - 1];
}

const CURATED_LANDMARKS = [
  ['TP. Buôn Ma Thuột', 12.6797, 108.0447, 'city'],
  ['Ngã Sáu Buôn Ma Thuột', 12.6797, 108.0447, 'poi'],
  ['Quảng trường 10/3', 12.6826, 108.0419, 'poi'],
  ['Bảo tàng Thế giới Cà phê', 12.6904, 108.0558, 'poi'],
  ['Bảo tàng Đắk Lắk', 12.6763, 108.0422, 'poi'],
  ['Buôn Cô Thôn (Ako Dhông)', 12.6946, 108.0373, 'poi'],
  ['Hồ Ea Kao', 12.6165, 108.0460, 'poi'],
  ['Sân bay Buôn Ma Thuột', 12.6683, 108.1203, 'poi'],
  ['ĐH Tây Nguyên', 12.6525, 108.0228, 'poi'],
  ['Chợ Buôn Ma Thuột', 12.6789, 108.0365, 'poi'],
  ['Công viên Buôn Ma Thuột', 12.6812, 108.0428, 'poi'],
  ['SVĐ Buôn Ma Thuột', 12.6766, 108.0341, 'poi'],
  ['Tân Lợi', 12.6920, 108.0480, 'suburb'],
  ['Tân An', 12.7120, 108.0750, 'suburb'],
  ['Tân Lập', 12.6880, 108.0680, 'suburb'],
  ['Tân Hòa', 12.6780, 108.0950, 'suburb'],
  ['Ea Tam', 12.6480, 108.0310, 'suburb'],
  ['Thành Công', 12.6790, 108.0320, 'suburb'],
  ['Thống Nhất', 12.6760, 108.0400, 'suburb'],
  ['Tự An', 12.6680, 108.0480, 'suburb'],
  ['Khánh Xuân', 12.6450, 108.0050, 'suburb'],
  ['Ea Kao', 12.6120, 108.0420, 'suburb'],
  ['Hòa Thắng', 12.6620, 108.1180, 'suburb'],
  ['Hòa Khánh', 12.6180, 107.9850, 'suburb'],
  ['Cư Êbur', 12.7050, 107.9920, 'suburb'],
  ['Ea Tu', 12.7250, 108.1050, 'suburb'],
];

function buildMapJson(osm) {
  const nodes = new Map();
  for (const el of osm.elements) {
    if (el.type === 'node') {
      nodes.set(el.id, [Math.round(el.lon * SCALE), Math.round(el.lat * SCALE)]);
    }
  }

  const nameIndexMap = new Map();
  const names = [];
  function getNameIdx(name) {
    if (!name) return -1;
    const clean = name.trim();
    if (!clean) return -1;
    if (nameIndexMap.has(clean)) return nameIndexMap.get(clean);
    const idx = names.length;
    names.push(clean);
    nameIndexMap.set(clean, idx);
    return idx;
  }

  const roads = [];
  const tierCounts = new Array(7).fill(0);
  const water = [];
  const parks = [];
  const landmarkMap = new Map();

  for (const [name, lat, lon, kind] of CURATED_LANDMARKS) {
    landmarkMap.set(name.toLowerCase(), [name, Math.round(lon * SCALE), Math.round(lat * SCALE), kind]);
  }

  for (const el of osm.elements) {
    if (el.type === 'node' && el.tags?.place && el.tags?.name) {
      const n = el.tags.name.trim();
      const key = n.toLowerCase();
      if (!landmarkMap.has(key) && n.length <= 38) {
        landmarkMap.set(key, [n, Math.round(el.lon * SCALE), Math.round(el.lat * SCALE), el.tags.place]);
      }
      continue;
    }

    if (el.type !== 'way' || !el.nodes || el.nodes.length < 2) continue;
    const tags = el.tags || {};

    const flat = [];
    for (const nid of el.nodes) {
      const pt = nodes.get(nid);
      if (!pt) continue;
      const n = flat.length;
      if (n >= 2 && flat[n - 2] === pt[0] && flat[n - 1] === pt[1]) continue;
      flat.push(pt[0], pt[1]);
    }
    if (flat.length < 4) continue;

    if (tags.highway) {
      const tier = tierOfHighway(tags.highway);
      const eps = tier <= 2 ? 2 : tier <= 4 ? 3 : 4;
      const simp = simplifyCoords(flat, eps);
      if (simp.length < 4) continue;
      const nIdx = getNameIdx(tags.name || tags['name:vi'] || tags.ref || '');
      roads.push([tier, nIdx, encodeDelta(simp)]);
      tierCounts[tier] += 1;
      continue;
    }

    if (tags.natural === 'water' || tags.waterway === 'riverbank') {
      if (isClosed(flat)) {
        const simp = simplifyCoords(flat, 5);
        if (simp.length >= 8) water.push([1, encodeDelta(simp)]);
      } else {
        const simp = simplifyCoords(flat, 4);
        if (simp.length >= 4) water.push([0, encodeDelta(simp)]);
      }
      continue;
    }

    if (tags.waterway === 'river' || tags.waterway === 'canal' || tags.waterway === 'stream') {
      const simp = simplifyCoords(flat, 5);
      if (simp.length >= 4) water.push([0, encodeDelta(simp)]);
      continue;
    }

    if (tags.leisure === 'park' || tags.leisure === 'garden' || tags.leisure === 'stadium' || tags.leisure === 'pitch') {
      if (isClosed(flat)) {
        const simp = simplifyCoords(flat, 6);
        if (simp.length >= 8) parks.push(encodeDelta(simp));
      }
    }
  }

  roads.sort((a, b) => b[0] - a[0]);
  const landmarks = Array.from(landmarkMap.values()).slice(0, 120);

  return {
    mapObj: {
      v: 2,
      city: 'TP. Buôn Ma Thuột',
      bbox: [BBOX.w, BBOX.s, BBOX.e, BBOX.n],
      scale: SCALE,
      generated: new Date().toISOString().slice(0, 10),
      names,
      ocean: [],
      islands: [],
      coast: [],
      water,
      beaches: [],
      parks,
      roads,
      landmarks,
    },
    tierCounts,
  };
}

async function main() {
  const osm = await fetchOverpass();
  const { mapObj, tierCounts } = buildMapJson(osm);
  const jsonBuf = Buffer.from(JSON.stringify(mapObj), 'utf8');
  const gzBuf = zlib.gzipSync(jsonBuf, { level: 9 });

  fs.writeFileSync(MAP_GZ_OUT, gzBuf);

  const rawMB = (jsonBuf.length / (1024 * 1024)).toFixed(2);
  const gzKB = (gzBuf.length / 1024).toFixed(1);
  const ratio = ((1 - gzBuf.length / jsonBuf.length) * 100).toFixed(1);

  console.log(`Saved ${MAP_GZ_OUT}`);
  console.log(`  Raw JSON : ${rawMB} MB (${jsonBuf.length} B)`);
  console.log(`  Gzip L9  : ${gzKB} KB (${gzBuf.length} B) — saved ${ratio}%`);
  console.log(`  Total roads: ${mapObj.roads.length} (names=${mapObj.names.length})`);
  console.log(`  By tier [0..6]: ${JSON.stringify(tierCounts)}`);
  console.log(`  Geo: water=${mapObj.water.length}, parks=${mapObj.parks.length}, landmarks=${mapObj.landmarks.length}`);
  const check = ['nguyễn tất thành', 'lê duẩn', 'phan chu trinh', 'lý thường kiệt', 'lê hồng phong'];
  console.log('  Streets check:', check.map((s) => `${s}=${mapObj.names.some((n) => n.toLowerCase().includes(s))}`).join(', '));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
