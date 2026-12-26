import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve('D:/appchaybo/duanaaa');
const OUT_DIR = path.join(ROOT, 'app', 'data');
const OLD_JSON = path.join(OUT_DIR, 'nhatrang-map.json');
const MAP_GZ_OUT = path.join(OUT_DIR, 'nhatrang-map.json.gz');

fs.mkdirSync(OUT_DIR, { recursive: true });

// Full TP. Nha Trang metropolitan & bay coverage (~33 km N-S × 28 km E-W)
// North: Đèo Lương Sơn / Vĩnh Lương | South: Đèo Cù Hin / Phước Đồng / Hòn Rớ
// West: Vĩnh Phương / Vĩnh Trung (bordering Diên Khánh) | East: Hòn Tre, Hòn Miễu, Hòn Tằm, Hòn Mun
const BBOX = {
  s: 12.10,
  w: 109.06,
  n: 12.40,
  e: 109.32,
};
const SCALE = 1e5; // ~1.1m precision
const BS = Math.round(BBOX.s * SCALE);
const BW = Math.round(BBOX.w * SCALE);
const BN = Math.round(BBOX.n * SCALE);
const BE = Math.round(BBOX.e * SCALE);

const OVERPASS_MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://lz4.overpass-api.de/api/interpreter',
];

// Capture ALL real roads, alleys, service roads, footways, paths, tracks & steps
const OVERPASS_QUERY = `
[out:json][timeout:150][bbox:${BBOX.s},${BBOX.w},${BBOX.n},${BBOX.e}];
(
  way["highway"]["highway"!~"^(proposed|construction|abandoned|razed|bus_stop|crossing|elevator|corridor)$"];
  way["natural"~"^(coastline|water|beach)$"];
  way["waterway"~"^(river|riverbank|canal|stream)$"];
  way["leisure"~"^(park|garden|stadium|pitch)$"];
  node["place"~"^(city|town|suburb|quarter|neighbourhood|village|hamlet|island)$"];
);
out body;
>;
out skel qt;
`.trim();

async function fetchOverpass() {
  let lastErr = null;
  for (const url of OVERPASS_MIRRORS) {
    try {
      console.log(`Fetching FULL Nha Trang OSM data from ${url} ...`);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 165_000);
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'User-Agent': 'MoeRunNhaTrangOffline/2.0',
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
      return 6; // Alleys, internal estate/park lanes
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

function dist2Pts(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

function polygonAreaSigned(flat) {
  let area = 0;
  const n = flat.length / 2;
  for (let i = 0; i < n - 1; i++) {
    area += flat[i * 2] * flat[i * 2 + 3] - flat[i * 2 + 2] * flat[i * 2 + 1];
  }
  return area / 2;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function stitchCoastlines(segments) {
  const used = new Uint8Array(segments.length);
  const byStart = new Map();
  for (let i = 0; i < segments.length; i++) {
    const s = segments[i];
    if (s.length < 4) { used[i] = 1; continue; }
    const k = `${s[0]},${s[1]}`;
    if (!byStart.has(k)) byStart.set(k, []);
    byStart.get(k).push(i);
  }

  const chains = [];
  for (let i = 0; i < segments.length; i++) {
    if (used[i]) continue;
    used[i] = 1;
    const chain = segments[i].slice();
    while (true) {
      const ex = chain[chain.length - 2];
      const ey = chain[chain.length - 1];
      if (ex === chain[0] && ey === chain[1] && chain.length >= 8) break;
      const cands = byStart.get(`${ex},${ey}`);
      let nextIdx = -1;
      if (cands) {
        for (const c of cands) {
          if (!used[c]) { nextIdx = c; break; }
        }
      }
      if (nextIdx === -1) break;
      used[nextIdx] = 1;
      const seg = segments[nextIdx];
      for (let j = 2; j < seg.length; j++) chain.push(seg[j]);
    }
    chains.push(chain);
  }

  const open = [];
  const closed = [];
  for (const ch of chains) {
    if (isClosed(ch)) closed.push(ch);
    else open.push(ch);
  }

  // Try bridging tiny coastal gaps (~180m)
  let merged = true;
  while (merged) {
    merged = false;
    for (let i = 0; i < open.length; i++) {
      if (!open[i]) continue;
      const a = open[i];
      const aex = a[a.length - 2];
      const aey = a[a.length - 1];
      let bestJ = -1;
      let bestD2 = 160 * 160;
      for (let j = 0; j < open.length; j++) {
        if (i === j || !open[j]) continue;
        const b = open[j];
        const d2 = dist2Pts(aex, aey, b[0], b[1]);
        if (d2 < bestD2) {
          bestD2 = d2;
          bestJ = j;
        }
      }
      if (bestJ !== -1) {
        const b = open[bestJ];
        for (let k = 0; k < b.length; k += 2) {
          if (k === 0 && b[0] === aex && b[1] === aey) continue;
          a.push(b[k], b[k + 1]);
        }
        open[bestJ] = null;
        merged = true;
        if (dist2Pts(a[0], a[1], a[a.length - 2], a[a.length - 1]) < 120 * 120) {
          a.push(a[0], a[1]);
          closed.push(a);
          open[i] = null;
        }
      }
    }
  }

  return { closed, open: open.filter(Boolean) };
}

function buildOceanPolygons(openChains) {
  // Orient major N-S mainland coastal chains from South -> North and close along east edge BE
  const candidates = openChains
    .filter((ch) => ch.length >= 20)
    .map((ch) => {
      let minY = Infinity, maxY = -Infinity, minX = Infinity;
      for (let i = 0; i < ch.length; i += 2) {
        if (ch[i] < minX) minX = ch[i];
        if (ch[i + 1] < minY) minY = ch[i + 1];
        if (ch[i + 1] > maxY) maxY = ch[i + 1];
      }
      return { ch, minY, maxY, spanY: maxY - minY, minX };
    })
    .filter((item) => item.spanY > 1800 && item.minX < BE - 1500)
    .sort((a, b) => a.minY - b.minY);

  if (!candidates.length) return [];

  const poly = [BE, BS];
  const oriented = candidates.map(({ ch }) => {
    if (ch[ch.length - 1] < ch[1]) {
      const rev = new Array(ch.length);
      for (let i = 0; i < ch.length; i += 2) {
        rev[i] = ch[ch.length - 2 - i];
        rev[i + 1] = ch[ch.length - 1 - i];
      }
      return rev;
    }
    return ch;
  });

  poly.push(clamp(oriented[0][0], BW, BE), BS);
  for (const ch of oriented) {
    for (let i = 0; i < ch.length; i += 2) {
      poly.push(ch[i], ch[i + 1]);
    }
  }
  const lastX = poly[poly.length - 2];
  poly.push(clamp(lastX, BW, BE), BN);
  poly.push(BE, BN);
  poly.push(BE, BS);

  return [poly];
}

const CURATED_LANDMARKS = [
  ['TP. Nha Trang', 12.2451, 109.1943, 'city'],
  ['Quảng trường 2/4', 12.2388, 109.1967, 'poi'],
  ['Tháp Trầm Hương', 12.2392, 109.1973, 'poi'],
  ['Cầu Trần Phú', 12.2610, 109.1972, 'poi'],
  ['Tháp Bà Ponagar', 12.2654, 109.1955, 'poi'],
  ['Chợ Đầm', 12.2564, 109.1912, 'poi'],
  ['Ga Nha Trang', 12.2484, 109.1806, 'poi'],
  ['Hòn Chồng', 12.2738, 109.2054, 'poi'],
  ['Viện Hải Dương Học', 12.2078, 109.2145, 'poi'],
  ['Cảng Cầu Đá', 12.2094, 109.2165, 'poi'],
  ['Công viên Yến Phi', 12.2528, 109.1962, 'poi'],
  ['Cầu Bình Tân', 12.2145, 109.1912, 'poi'],
  ['Ana Marina', 12.3060, 109.2130, 'poi'],
  ['Bãi Tiên', 12.3135, 109.2220, 'poi'],
  ['Đèo Lương Sơn', 12.3450, 109.2080, 'poi'],
  ['Vĩnh Lương', 12.3620, 109.1920, 'suburb'],
  ['Vĩnh Hòa', 12.2925, 109.1995, 'suburb'],
  ['Vĩnh Hải', 12.2768, 109.1905, 'suburb'],
  ['Vĩnh Phước', 12.2680, 109.1930, 'suburb'],
  ['Vĩnh Phương', 12.2920, 109.1460, 'suburb'],
  ['Vĩnh Ngọc', 12.2640, 109.1660, 'suburb'],
  ['Vĩnh Thạnh', 12.2550, 109.1420, 'suburb'],
  ['Vĩnh Hiệp', 12.2460, 109.1440, 'suburb'],
  ['Vĩnh Trung', 12.2410, 109.1240, 'suburb'],
  ['Vĩnh Điềm Trung', 12.2495, 109.1605, 'suburb'],
  ['Vĩnh Thái', 12.2300, 109.1640, 'suburb'],
  ['Bình Tân', 12.2130, 109.1880, 'suburb'],
  ['Vĩnh Trường', 12.2010, 109.1970, 'suburb'],
  ['Hòn Rớ', 12.1925, 109.1985, 'suburb'],
  ['Phước Đồng', 12.1890, 109.1660, 'suburb'],
  ['Đèo Cù Hin', 12.1320, 109.2040, 'poi'],
  ['Đảo Hòn Tre', 12.2160, 109.2420, 'island'],
  ['Hòn Miễu', 12.1925, 109.2255, 'island'],
  ['Hòn Tằm', 12.1765, 109.2450, 'island'],
  ['Hòn Mun', 12.1670, 109.3020, 'island'],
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
  const coastRaw = [];
  const water = [];
  const beaches = [];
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

    if (tags.natural === 'coastline') {
      coastRaw.push(flat);
      continue;
    }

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

    if (tags.natural === 'beach') {
      const simp = simplifyCoords(flat, 5);
      if (simp.length >= 6) beaches.push([isClosed(flat) ? 1 : 0, encodeDelta(simp)]);
      continue;
    }

    if (tags.leisure === 'park' || tags.leisure === 'garden' || tags.leisure === 'stadium' || tags.leisure === 'pitch') {
      if (isClosed(flat)) {
        const simp = simplifyCoords(flat, 6);
        if (simp.length >= 8) parks.push(encodeDelta(simp));
      }
    }
  }

  // Sort tier 6 (alleys) -> tier 0 (trunk)
  roads.sort((a, b) => b[0] - a[0]);

  const { closed: islandLoops, open: openCoast } = stitchCoastlines(coastRaw);
  const oceanRaw = buildOceanPolygons(openCoast);

  const ocean = oceanRaw.map((p) => encodeDelta(simplifyCoords(p, 3)));
  const islands = islandLoops
    .filter((p) => Math.abs(polygonAreaSigned(p)) > 800)
    .map((p) => encodeDelta(simplifyCoords(p, 4)));
  const coast = [...openCoast, ...islandLoops]
    .map((c) => simplifyCoords(c, 3))
    .filter((c) => c.length >= 4)
    .map(encodeDelta);

  const landmarks = Array.from(landmarkMap.values()).slice(0, 120);

  return {
    mapObj: {
      v: 2,
      city: 'TP. Nha Trang',
      bbox: [BBOX.w, BBOX.s, BBOX.e, BBOX.n],
      scale: SCALE,
      generated: new Date().toISOString().slice(0, 10),
      names,
      ocean,
      islands,
      coast,
      water,
      beaches,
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
  // Delete old uncompressed JSON to save space & avoid confusion
  if (fs.existsSync(OLD_JSON)) {
    fs.unlinkSync(OLD_JSON);
    console.log(`Deleted legacy uncompressed map: ${OLD_JSON}`);
  }

  const rawMB = (jsonBuf.length / (1024 * 1024)).toFixed(2);
  const gzKB = (gzBuf.length / 1024).toFixed(1);
  const gzMB = (gzBuf.length / (1024 * 1024)).toFixed(3);
  const ratio = ((1 - gzBuf.length / jsonBuf.length) * 100).toFixed(1);

  console.log(`Saved ${MAP_GZ_OUT}`);
  console.log(`  Raw JSON : ${rawMB} MB (${jsonBuf.length} B)`);
  console.log(`  Gzip L9  : ${gzKB} KB / ${gzMB} MB (${gzBuf.length} B) — saved ${ratio}%`);
  console.log(`  Total roads: ${mapObj.roads.length} (names=${mapObj.names.length})`);
  console.log(`  By tier [0..6]: ${JSON.stringify(tierCounts)}`);
  console.log(`  Geo: ocean=${mapObj.ocean.length}, islands=${mapObj.islands.length}, coast=${mapObj.coast.length}, water=${mapObj.water.length}, beaches=${mapObj.beaches.length}, parks=${mapObj.parks.length}, landmarks=${mapObj.landmarks.length}`);
  const check = ['trần phú', 'phạm văn đồng', 'lê hồng phong', '2 tháng 4', '23 tháng 10', 'võ nguyên giáp', 'nguyễn tất thành'];
  console.log('  Streets check:', check.map((s) => `${s}=${mapObj.names.some((n) => n.toLowerCase().includes(s))}`).join(', '));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
