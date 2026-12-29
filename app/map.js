// Offline Canvas 2D Web Mercator Vector Map Engine for Moe Run (TP. Nha Trang).
// Supports speed-heatmap coloring, dual-route segment comparison, and 60fps bbox culling.

function lonToWorldX(lon) {
  return ((lon + 180) / 360) * 256;
}

function latToWorldY(lat) {
  const clamped = Math.max(-85, Math.min(85, lat));
  const rad = (clamped * Math.PI) / 180;
  return (0.5 - Math.log((1 + Math.sin(rad)) / (1 - Math.sin(rad))) / (4 * Math.PI)) * 256;
}

function worldXToLon(wx) {
  return (wx / 256) * 360 - 180;
}

function worldYToLat(wy) {
  const n = Math.PI - (2 * Math.PI * wy) / 256;
  return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
}

function decodeLine(delta, scale) {
  const len = delta.length;
  const pts = new Float32Array(len);
  let x = 0;
  let y = 0;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < len; i += 2) {
    x += delta[i];
    y += delta[i + 1];
    const wx = lonToWorldX(x / scale);
    const wy = latToWorldY(y / scale);
    pts[i] = wx;
    pts[i + 1] = wy;
    if (wx < minX) minX = wx;
    if (wy < minY) minY = wy;
    if (wx > maxX) maxX = wx;
    if (wy > maxY) maxY = wy;
  }
  return { pts, minX, minY, maxX, maxY };
}

export function normalizeVi(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

export const CITIES = {
  nhatrang: {
    id: 'nhatrang',
    short: 'NT',
    name: 'TP. Nha Trang',
    shortName: 'Nha Trang',
    dataFile: './data/nhatrang-map.json.gz',
    center: [12.248, 109.188],
    bbox: [109.06, 12.10, 109.32, 12.40],
    defaultZoom: 13.6,
    fitZoomMobile: 10.8,
    fitZoomDesktop: 11.3,
  },
  bmt: {
    id: 'bmt',
    short: 'BMT',
    name: 'TP. Buôn Ma Thuột',
    shortName: 'Buôn Ma Thuột',
    dataFile: './data/bmt-map.json.gz',
    center: [12.6797, 108.0447],
    bbox: [107.92, 12.56, 108.18, 12.80],
    defaultZoom: 13.8,
    fitZoomMobile: 11.1,
    fitZoomDesktop: 11.6,
  },
};

export function detectCityForLatLng(lat, lng) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const pad = 0.08;
  for (const c of Object.values(CITIES)) {
    const [w, s, e, n] = c.bbox;
    if (lng >= w - pad && lng <= e + pad && lat >= s - pad && lat <= n + pad) {
      return c.id;
    }
  }
  return null;
}

function colorForSpeedKmh(kmh) {
  if (kmh < 8) return '#38bdf8';     // Slow / walk-run
  if (kmh < 10.5) return '#c6ff00';  // Easy aerobic (volt)
  if (kmh < 13) return '#ff8a00';    // Tempo (orange)
  return '#ff2a3c';                  // Fast / interval (crimson)
}

const THEMES = {
  dark: {
    land: '#090a0d',
    ocean: '#0b121c',
    water: '#101d2c',
    beach: '#221e17',
    park: '#0c1d16',
    coast: '#475569',
    road: ['#ff2a3c', '#e5e7eb', '#9ca3af', '#64748b', '#475569', '#3b4454', '#333c4d'],
    roadCasing: '#050507',
    labelMain: '#f8fafc',
    labelSub: '#cbd5e1',
    labelStreet: '#e2e8f0',
    labelHalo: '#090a0d',
    route: '#ff2a3c',
    routeHalo: 'rgba(255, 42, 60, 0.30)',
    reviewRoute: '#c6ff00',
    startDot: '#c6ff00',
    gpsDot: '#c6ff00',
    gpsAcc: 'rgba(198, 255, 0, 0.16)',
    kmBg: '#ff2a3c',
    kmText: '#ffffff',
  },
  light: {
    land: '#f1f5f9',
    ocean: '#93c5fd',
    water: '#7dd3fc',
    beach: '#fde68a',
    park: '#bbf7d0',
    coast: '#0284c7',
    road: ['#ea580c', '#1e293b', '#334155', '#64748b', '#7c8aa0', '#94a3b8', '#adb8c7'],
    roadCasing: '#94a3b8',
    labelMain: '#0f172a',
    labelSub: '#1e293b',
    labelStreet: '#0f172a',
    labelHalo: '#f8fafc',
    route: '#ea580c',
    routeHalo: 'rgba(234, 88, 12, 0.26)',
    reviewRoute: '#0284c7',
    startDot: '#059669',
    gpsDot: '#0284c7',
    gpsAcc: 'rgba(2, 132, 199, 0.22)',
    kmBg: '#c2410c',
    kmText: '#ffffff',
  },
};

export class OfflineVectorMap {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.theme = options.theme === 'light' ? 'light' : 'dark';
    this.onPan = options.onPan || (() => {});
    this.onTap = options.onTap || (() => {});

    this.cityMeta = CITIES.nhatrang;
    this.centerLon = this.cityMeta.center[1];
    this.centerLat = this.cityMeta.center[0];
    this.zoom = this.cityMeta.defaultZoom;
    this.minZoom = 10.4;
    this.maxZoom = 18.6;

    this.width = 1;
    this.height = 1;
    this.dpr = 1;

    this.data = null;
    this.activeRoute = []; // [{lat, lng, speed, cumDist}]
    this.reviewRoute = null; // [[lat, lng, tSec, speedMps]]
    this.compareRoutes = null; // { aPts, bPts }
    this.lifetimeRoutes = null; // [[[lat, lng, ...], ...]]
    this.ghostPos = null; // { lat, lng }
    this.guideRoute = null; // { label, waypoints: [[lat,lng], ...] }
    this.proofOverlay = null; // { straightPts: [[lat,lng],[lat,lng]], roadPts: [[lat,lng],...] }
    this.plannedRoute = null; // { waypoints, pathPts, turns }
    this._replay = null; // { pts, cum, totalM, startMs, durMs, onTick, onDone }
    this.disableDoubleTapZoom = false;
    this._tapCand = null;
    this._velX = 0;
    this._velY = 0;
    this._lastMoveMs = 0;
    this._lastFrameMs = 0;
    this._interacting = false;
    this._anim = null;
    this._gpsAnim = null;
    this._gpsRender = null;
    this._lastTapMs = 0;
    this._lastTapX = 0;
    this._lastTapY = 0;
    this._lastPinchCenter = null;
    this.colorMode = 'speed'; // 'speed' | 'slope' | 'solid'
    this.heatmapMode = true;
    this.searchIndex = [];
    this.searchPin = null; // { name, lat, lng }
    this.gps = null;
    this.followGps = false;
    this.hasAutoCenteredGps = false;

    this.rafPending = false;
    this.pointers = new Map();
    this.lastPinchDist = null;

    this.boundResize = () => this.resize();
    this.initEvents();
    this.resize();
  }

  loadData(rawJson, cityMeta = null) {
    const scale = rawJson.scale || 1e5;
    if (cityMeta) {
      this.cityMeta = cityMeta;
      this.centerLat = cityMeta.center[0];
      this.centerLon = cityMeta.center[1];
      this.zoom = cityMeta.defaultZoom;
      this.hasAutoCenteredGps = false;
      this.followGps = false;
      this.searchPin = null;
    }
    this.bbox = rawJson.bbox || this.cityMeta.bbox || [109.10, 12.14, 109.26, 12.37];
    this.names = rawJson.names || [];

    this.ocean = (rawJson.ocean || []).map((d) => decodeLine(d, scale));
    this.islands = (rawJson.islands || []).map((d) => decodeLine(d, scale));
    this.coast = (rawJson.coast || []).map((d) => decodeLine(d, scale));
    this.beaches = (rawJson.beaches || []).map(([closed, d]) => ({
      closed: Boolean(closed),
      ...decodeLine(d, scale),
    }));
    this.parks = (rawJson.parks || []).map((d) => decodeLine(d, scale));
    this.water = (rawJson.water || []).map(([closed, d]) => ({
      closed: Boolean(closed),
      ...decodeLine(d, scale),
    }));
    this.roads = (rawJson.roads || []).map(([tier, nameIdx, d]) => ({
      tier,
      nameIdx,
      ...decodeLine(d, scale),
    }));
    // Bucket roads by tier [0..6] for fast 60fps rendering with 20k-50k+ ways
    this.roadsByTier = [[], [], [], [], [], [], []];
    for (const r of this.roads) {
      const idx = Math.max(0, Math.min(6, r.tier | 0));
      this.roadsByTier[idx].push(r);
    }
    this.landmarks = (rawJson.landmarks || []).map(([name, lonI, latI, kind]) => ({
      name,
      kind,
      lat: latI / scale,
      lng: lonI / scale,
      wx: lonToWorldX(lonI / scale),
      wy: latToWorldY(latI / scale),
    }));

    // Build 100% offline search index from landmarks + unique street names
    const idx = [];
    for (const lm of this.landmarks) {
      idx.push({
        name: lm.name,
        norm: normalizeVi(lm.name),
        type: lm.kind === 'island' ? 'Đảo' : lm.kind === 'suburb' ? 'Phường/Xã' : 'Địa danh',
        priority: 0,
        lat: lm.lat,
        lng: lm.lng,
      });
    }
    const seenStreet = new Set();
    for (let t = 0; t <= 6; t++) {
      for (const r of this.roadsByTier[t] || []) {
        if (r.nameIdx < 0) continue;
        const name = this.names[r.nameIdx];
        if (!name || seenStreet.has(name)) continue;
        seenStreet.add(name);
        const mid = Math.floor(r.pts.length / 4) * 2;
        idx.push({
          name,
          norm: normalizeVi(name),
          type: t >= 5 ? 'Hẻm' : 'Đường',
          priority: t >= 5 ? 2 : 1,
          lat: worldYToLat(r.pts[mid + 1]),
          lng: worldXToLon(r.pts[mid]),
        });
      }
    }
    this.searchIndex = idx;

    this.data = true;
    this.requestRender();
  }

  searchPlaces(query, limit = 6) {
    const q = normalizeVi(query);
    if (!q || !this.searchIndex.length) return [];
    const matches = [];
    for (const item of this.searchIndex) {
      const pos = item.norm.indexOf(q);
      if (pos === -1) continue;
      matches.push({ item, score: item.priority * 10 + (pos === 0 ? 0 : 2) });
    }
    matches.sort((a, b) => a.score - b.score || a.item.name.localeCompare(b.item.name, 'vi'));
    return matches.slice(0, limit).map((m) => m.item);
  }

  setSearchPin(pin) {
    this.searchPin = pin && Number.isFinite(pin.lat) && Number.isFinite(pin.lng) ? pin : null;
    if (this.searchPin) {
      this.followGps = false;
      this.focusCenter(this.searchPin.lat, this.searchPin.lng, 15.6);
    } else {
      this.requestRender();
    }
  }

  setTheme(theme) {
    this.theme = theme === 'light' ? 'light' : 'dark';
    this.requestRender();
  }

  setHeatmapMode(enabled) {
    this.heatmapMode = Boolean(enabled);
    this.colorMode = this.heatmapMode ? 'speed' : 'solid';
    this.requestRender();
  }

  setColorMode(mode) {
    this.colorMode = ['speed', 'slope', 'solid'].includes(mode) ? mode : 'speed';
    this.heatmapMode = this.colorMode !== 'solid';
    this.requestRender();
  }

  setGuideRoute(route) {
    if (!route || !Array.isArray(route.waypoints) || route.waypoints.length < 2) {
      this.guideRoute = null;
      this.requestRender();
      return;
    }
    this.guideRoute = route;
    this.followGps = false;
    const wp = route.waypoints[0];
    this.focusCenter(wp[0], wp[1], 14.2);
  }

  setGps(pos) {
    this.gps = pos;
    if (pos && Number.isFinite(pos.lat) && Number.isFinite(pos.lng)) {
      const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (!this._gpsRender) {
        this._gpsRender = { lat: pos.lat, lng: pos.lng, accuracy: pos.accuracy || 0 };
        this._gpsAnim = null;
      } else {
        const dDeg = Math.hypot(pos.lat - this._gpsRender.lat, pos.lng - this._gpsRender.lng);
        if (dDeg > 0.0025 || dDeg < 1e-6) {
          this._gpsRender = { lat: pos.lat, lng: pos.lng, accuracy: pos.accuracy || 0 };
          this._gpsAnim = null;
        } else {
          this._gpsAnim = {
            startMs: nowMs,
            durMs: 320,
            sLat: this._gpsRender.lat,
            sLng: this._gpsRender.lng,
            sAcc: this._gpsRender.accuracy || 0,
            tLat: pos.lat,
            tLng: pos.lng,
            tAcc: pos.accuracy || 0,
          };
        }
      }
      const inCity = this.bbox &&
        pos.lng >= this.bbox[0] - 0.14 && pos.lng <= this.bbox[2] + 0.14 &&
        pos.lat >= this.bbox[1] - 0.14 && pos.lat <= this.bbox[3] + 0.14;
      if ((this.followGps && inCity) || (!this.hasAutoCenteredGps && inCity)) {
        const targetZoom = (!this.hasAutoCenteredGps && this.zoom < 14.5) ? 14.8 : this.zoom;
        this.flyTo(pos.lat, pos.lng, targetZoom, this.hasAutoCenteredGps ? 260 : 320);
        this.hasAutoCenteredGps = true;
        return;
      }
    } else {
      this._gpsRender = null;
      this._gpsAnim = null;
    }
    this.requestRender();
  }

  setFollowGps(follow) {
    this.followGps = Boolean(follow);
    if (this.followGps && this.gps) {
      const inCity = !this.bbox || (
        this.gps.lng >= this.bbox[0] - 0.14 && this.gps.lng <= this.bbox[2] + 0.14 &&
        this.gps.lat >= this.bbox[1] - 0.14 && this.gps.lat <= this.bbox[3] + 0.14
      );
      if (inCity) {
        this.flyTo(this.gps.lat, this.gps.lng, this.zoom < 14.6 ? 15.0 : this.zoom, 280);
        return;
      }
      // Keep followGps armed so the dot snaps back cleanly once a valid in-city fix arrives
    }
    this.requestRender();
  }

  flyTo(lat, lng, zoom = this.zoom, durMs = 280) {
    const tZoom = Math.max(this.minZoom, Math.min(this.maxZoom, zoom));
    this._velX = 0;
    this._velY = 0;
    this._interacting = false;
    if (this.width <= 2 || this.height <= 2 || durMs <= 0) {
      this._anim = null;
      this.centerLat = lat;
      this.centerLon = lng;
      this.zoom = tZoom;
      this.clampCenter();
      this.requestRender();
      return;
    }
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this._anim = {
      startMs: nowMs,
      durMs,
      sLat: this.centerLat,
      sLon: this.centerLon,
      sZoom: this.zoom,
      tLat: lat,
      tLon: lng,
      tZoom,
    };
    this.requestRender();
  }

  zoomAtScreen(px, py, deltaZoom) {
    const oldZoom = this.zoom;
    const newZoom = Math.max(this.minZoom, Math.min(this.maxZoom, oldZoom + deltaZoom));
    if (Math.abs(newZoom - oldZoom) < 1e-4) return;
    const anchor = this.screenToLatLng(px, py);
    const awx = lonToWorldX(anchor.lng);
    const awy = latToWorldY(anchor.lat);
    const scale = Math.pow(2, newZoom);
    this._anim = null;
    this.zoom = newZoom;
    this.centerLon = worldXToLon(awx - (px - this.width / 2) / scale);
    this.centerLat = worldYToLat(awy - (py - this.height / 2) / scale);
    this.clampCenter();
    this.requestRender();
  }

  setActiveRoute(points) {
    this.activeRoute = points || [];
    this.requestRender();
  }

  setReviewRoute(points) {
    this.compareRoutes = null;
    this.reviewRoute = points && points.length ? points : null;
    if (this.reviewRoute) {
      this.fitLatLngs(this.reviewRoute.map((p) => [p[0], p[1]]));
    }
    this.requestRender();
  }

  setCompareRoutes(runA, runB) {
    this.reviewRoute = null;
    const aPts = (runA?.points || []).map((p) => ({ lat: p[0], lng: p[1], speed: p[3] || 0 }));
    const bPts = (runB?.points || []).map((p) => ({ lat: p[0], lng: p[1], speed: p[3] || 0 }));
    if (aPts.length < 2 && bPts.length < 2) {
      this.compareRoutes = null;
      this.requestRender();
      return;
    }
    this.compareRoutes = { aPts, bPts };
    const all = [...aPts, ...bPts].map((p) => [p.lat, p.lng]);
    this.fitLatLngs(all);
    this.requestRender();
  }

  clearOverlays({ keepPlanned = false } = {}) {
    this.reviewRoute = null;
    this.compareRoutes = null;
    this.lifetimeRoutes = null;
    this.proofOverlay = null;
    if (!keepPlanned) this.plannedRoute = null;
    this._replay = null;
    this.requestRender();
  }

  startReplay(points, { durMs = 8000, onTick = () => {}, onDone = () => {} } = {}) {
    if (!Array.isArray(points) || points.length < 2) return false;
    const pts = points.map((p) => (
      Array.isArray(p)
        ? { lat: p[0], lng: p[1], tSec: Number(p[2]) || 0, speed: Number(p[3]) || 0 }
        : { lat: p.lat, lng: p.lng, tSec: Number(p.tSec) || 0, speed: Number(p.speed) || 0 }
    ));
    const cum = [0];
    const rad = Math.PI / 180;
    for (let i = 1; i < pts.length; i++) {
      const dLat = (pts[i].lat - pts[i - 1].lat) * rad;
      const dLng = (pts[i].lng - pts[i - 1].lng) * rad;
      const r1 = pts[i - 1].lat * rad;
      const r2 = pts[i].lat * rad;
      const a = Math.sin(dLat / 2) ** 2 + Math.cos(r1) * Math.cos(r2) * Math.sin(dLng / 2) ** 2;
      cum.push(cum[i - 1] + 2 * 6371008.8 * Math.asin(Math.min(1, Math.sqrt(a))));
    }
    const totalM = cum[cum.length - 1];
    if (totalM < 5) return false;
    this.setReviewRoute(points);
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this._replay = { pts, cum, totalM, startMs: nowMs, durMs: Math.max(2000, durMs), onTick, onDone };
    this.requestRender();
    return true;
  }

  stopReplay() {
    if (!this._replay) return;
    this._replay = null;
    this.requestRender();
  }

  setPlannedRoute(planned) {
    if (!planned || (!planned.pathPts?.length && !planned.waypoints?.length)) {
      this.plannedRoute = null;
      this.requestRender();
      return;
    }
    this.plannedRoute = planned;
    this.requestRender();
  }

  screenToLatLng(px, py) {
    const scale = Math.pow(2, this.zoom);
    const cwx = lonToWorldX(this.centerLon);
    const cwy = latToWorldY(this.centerLat);
    const wx = cwx + (px - this.width / 2) / scale;
    const wy = cwy + (py - this.height / 2) / scale;
    return { lat: worldYToLat(wy), lng: worldXToLon(wx) };
  }

  setProofOverlay(proof) {
    if (!proof || !Array.isArray(proof.roadPts) || proof.roadPts.length < 2) {
      this.proofOverlay = null;
      this.requestRender();
      return;
    }
    this.reviewRoute = null;
    this.compareRoutes = null;
    this.proofOverlay = proof;
    const all = [
      ...(Array.isArray(proof.straightPts) ? proof.straightPts : []),
      ...proof.roadPts,
    ];
    this.fitLatLngs(all);
    this.requestRender();
  }

  setLifetimeRoutes(routes) {
    const valid = (Array.isArray(routes) ? routes : []).filter((r) => Array.isArray(r) && r.length >= 2);
    if (!valid.length) {
      this.lifetimeRoutes = null;
      this.requestRender();
      return;
    }
    this.lifetimeRoutes = valid;
    const all = [];
    for (const r of valid) {
      const step = Math.max(1, Math.floor(r.length / 40));
      for (let i = 0; i < r.length; i += step) {
        const p = r[i];
        all.push([Array.isArray(p) ? p[0] : p.lat, Array.isArray(p) ? p[1] : p.lng]);
      }
      if (all.length > 800) break;
    }
    if (all.length >= 2) this.fitLatLngs(all);
    this.requestRender();
  }

  setGhostPos(pos) {
    this.ghostPos = pos && Number.isFinite(pos.lat) && Number.isFinite(pos.lng) ? pos : null;
    this.requestRender();
  }

  fitCity() {
    this.followGps = false;
    const z = Math.max(this.minZoom, this.width < 480 ? this.cityMeta.fitZoomMobile : this.cityMeta.fitZoomDesktop);
    this.flyTo(this.cityMeta.center[0], this.cityMeta.center[1], z, 300);
  }

  focusCenter(lat, lng, zoom = 15.0) {
    this.flyTo(lat, lng, zoom, 280);
  }

  zoomBy(delta) {
    const baseZ = this._anim ? this._anim.tZoom : this.zoom;
    const baseLat = this._anim ? this._anim.tLat : this.centerLat;
    const baseLon = this._anim ? this._anim.tLon : this.centerLon;
    this.flyTo(baseLat, baseLon, baseZ + delta, 200);
  }

  fitLatLngs(list) {
    if (!list || !list.length) return;
    let minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
    for (const [lat, lng] of list) {
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
    }
    this.followGps = false;
    const midLat = (minLat + maxLat) / 2;
    const midLon = (minLng + maxLng) / 2;
    const dx = Math.max(1e-5, lonToWorldX(maxLng) - lonToWorldX(minLng));
    const dy = Math.max(1e-5, latToWorldY(minLat) - latToWorldY(maxLat));
    const zx = Math.log2((Math.max(100, this.width) * 0.62) / dx);
    const zy = Math.log2((Math.max(100, this.height) * 0.56) / dy);
    const z = Math.max(this.minZoom, Math.min(16.6, Math.min(zx, zy)));
    const scale = Math.pow(2, z);
    const targetLat = worldYToLat(latToWorldY(midLat) - 24 / scale);
    this.flyTo(targetLat, midLon, z, 320);
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.width = rect.width;
    this.height = rect.height;
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.requestRender();
  }

  initEvents() {
    window.addEventListener('resize', this.boundResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(() => this.resize());
      this.ro.observe(this.canvas);
    }

    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => {
      c.setPointerCapture(e.pointerId);
      const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      this._anim = null;
      this._velX = 0;
      this._velY = 0;
      this._interacting = true;
      this._lastMoveMs = nowMs;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 1) {
        this._tapCand = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
      } else if (this.pointers.size === 2) {
        this._tapCand = null;
        this.lastPinchDist = this.getPinchDist();
        this._lastPinchCenter = this.getPinchCenter();
      }
    });

    c.addEventListener('pointermove', (e) => {
      const prev = this.pointers.get(e.pointerId);
      if (!prev) return;
      const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const dt = Math.max(4, nowMs - (this._lastMoveMs || nowMs));
      this._lastMoveMs = nowMs;
      const cur = { x: e.clientX, y: e.clientY };

      if (this._tapCand && this._tapCand.id === e.pointerId) {
        if (Math.hypot(cur.x - this._tapCand.x, cur.y - this._tapCand.y) > 7) {
          this._tapCand.moved = true;
        }
      }

      if (this.pointers.size === 1) {
        const dx = cur.x - prev.x;
        const dy = cur.y - prev.y;
        if (Math.abs(dx) + Math.abs(dy) > 1.5) {
          this.followGps = false;
          this.onPan();
        }
        const scale = Math.pow(2, this.zoom);
        this.centerLon = worldXToLon(lonToWorldX(this.centerLon) - dx / scale);
        this.centerLat = worldYToLat(latToWorldY(this.centerLat) - dy / scale);
        this.clampCenter();
        const vx = (dx / dt) * 16.67;
        const vy = (dy / dt) * 16.67;
        this._velX = this._velX * 0.45 + vx * 0.55;
        this._velY = this._velY * 0.45 + vy * 0.55;
        this.requestRender();
      } else if (this.pointers.size === 2) {
        this.pointers.set(e.pointerId, cur);
        const d = this.getPinchDist();
        const center = this.getPinchCenter();
        if (this.lastPinchDist && d > 10 && center) {
          const rect = c.getBoundingClientRect();
          const cx = center.x - rect.left;
          const cy = center.y - rect.top;
          if (this._lastPinchCenter) {
            const scale = Math.pow(2, this.zoom);
            this.centerLon = worldXToLon(lonToWorldX(this.centerLon) - (center.x - this._lastPinchCenter.x) / scale);
            this.centerLat = worldYToLat(latToWorldY(this.centerLat) - (center.y - this._lastPinchCenter.y) / scale);
          }
          this.zoomAtScreen(cx, cy, Math.log2(d / this.lastPinchDist));
          this._lastPinchCenter = center;
        }
        this.lastPinchDist = d;
        return;
      }
      this.pointers.set(e.pointerId, cur);
    });

    const endPtr = (e) => {
      const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (this._tapCand && this._tapCand.id === e.pointerId && !this._tapCand.moved) {
        const rect = c.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        const isDouble =
          !this.disableDoubleTapZoom &&
          nowMs - this._lastTapMs < 290 &&
          Math.hypot(px - this._lastTapX, py - this._lastTapY) < 34;
        if (isDouble) {
          this._lastTapMs = 0;
          this.zoomAtScreen(px, py, 1.15);
        } else {
          this._lastTapMs = nowMs;
          this._lastTapX = px;
          this._lastTapY = py;
          this.onTap(this.screenToLatLng(px, py));
        }
      }
      if (this._tapCand && this._tapCand.id === e.pointerId) {
        this._tapCand = null;
      }
      this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) {
        this.lastPinchDist = null;
        this._lastPinchCenter = null;
      }
      if (this.pointers.size === 0) {
        // Keep inertia active if user flung the map with momentum
        if (Math.hypot(this._velX, this._velY) > 0.6) {
          this._lastFrameMs = nowMs;
          this.requestRender();
        } else {
          this._velX = 0;
          this._velY = 0;
          this._interacting = false;
          this.requestRender();
        }
      }
    };
    c.addEventListener('pointerup', endPtr);
    c.addEventListener('pointercancel', endPtr);

    c.addEventListener('wheel', (e) => {
      e.preventDefault();
      const rect = c.getBoundingClientRect();
      this.zoomAtScreen(e.clientX - rect.left, e.clientY - rect.top, e.deltaY < 0 ? 0.38 : -0.38);
    }, { passive: false });
  }

  getPinchDist() {
    const arr = Array.from(this.pointers.values());
    return arr.length < 2 ? null : Math.hypot(arr[0].x - arr[1].x, arr[0].y - arr[1].y);
  }

  getPinchCenter() {
    const arr = Array.from(this.pointers.values());
    return arr.length < 2 ? null : { x: (arr[0].x + arr[1].x) * 0.5, y: (arr[0].y + arr[1].y) * 0.5 };
  }

  clampCenter() {
    if (!this.bbox) return;
    const pad = 0.04;
    this.centerLon = Math.max(this.bbox[0] - pad, Math.min(this.bbox[2] + pad, this.centerLon));
    this.centerLat = Math.max(this.bbox[1] - pad, Math.min(this.bbox[3] + pad, this.centerLat));
  }

  requestRender() {
    if (this.rafPending) return;
    this.rafPending = true;
    requestAnimationFrame(() => {
      this.rafPending = false;
      this.render();
    });
  }

  render() {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    let needsNextFrame = false;

    // 1. Step smooth camera flyTo animation (cubic ease-out)
    if (this._anim) {
      const a = this._anim;
      const t = Math.min(1, Math.max(0, (nowMs - a.startMs) / Math.max(1, a.durMs)));
      const e = 1 - Math.pow(1 - t, 3);
      this.centerLat = a.sLat + (a.tLat - a.sLat) * e;
      this.centerLon = a.sLon + (a.tLon - a.sLon) * e;
      this.zoom = a.sZoom + (a.tZoom - a.sZoom) * e;
      if (t >= 1) this._anim = null;
      else needsNextFrame = true;
    }

    // 2. Step Strava-style inertial pan glide
    if (this.pointers.size === 0 && (this._velX !== 0 || this._velY !== 0)) {
      const dt = Math.min(50, Math.max(4, nowMs - (this._lastFrameMs || nowMs)));
      const scale = Math.pow(2, this.zoom);
      const stepFactor = dt / 16.67;
      this.centerLon = worldXToLon(lonToWorldX(this.centerLon) - (this._velX * stepFactor) / scale);
      this.centerLat = worldYToLat(latToWorldY(this.centerLat) - (this._velY * stepFactor) / scale);
      this.clampCenter();
      const decay = Math.pow(0.915, stepFactor);
      this._velX *= decay;
      this._velY *= decay;
      if (Math.hypot(this._velX, this._velY) < 0.12) {
        this._velX = 0;
        this._velY = 0;
        this._interacting = false;
      } else {
        this._interacting = true;
        needsNextFrame = true;
      }
    }
    this._lastFrameMs = nowMs;

    // 3. Step smooth GPS marker glide
    if (this._gpsAnim) {
      const ga = this._gpsAnim;
      const t = Math.min(1, Math.max(0, (nowMs - ga.startMs) / Math.max(1, ga.durMs)));
      const e = 1 - Math.pow(1 - t, 3);
      this._gpsRender = {
        lat: ga.sLat + (ga.tLat - ga.sLat) * e,
        lng: ga.sLng + (ga.tLng - ga.sLng) * e,
        accuracy: ga.sAcc + (ga.tAcc - ga.sAcc) * e,
      };
      if (t >= 1) this._gpsAnim = null;
      else needsNextFrame = true;
    }

    const isFastMoving =
      (this._interacting && this.pointers.size > 0) ||
      Math.hypot(this._velX, this._velY) > 1.8 ||
      Boolean(this._anim);

    const ctx = this.ctx;
    const th = THEMES[this.theme];
    const w = this.width;
    const h = this.height;
    const scale = Math.pow(2, this.zoom);
    const cwx = lonToWorldX(this.centerLon);
    const cwy = latToWorldY(this.centerLat);
    const halfW = w / 2;
    const halfH = h / 2;

    const minWX = cwx - halfW / scale;
    const maxWX = cwx + halfW / scale;
    const minWY = cwy - halfH / scale;
    const maxWY = cwy + halfH / scale;

    const sx = (wx) => (wx - cwx) * scale + halfW;
    const sy = (wy) => (wy - cwy) * scale + halfH;
    const visible = (g) => !(g.maxX < minWX || g.minX > maxWX || g.maxY < minWY || g.minY > maxWY);

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    ctx.fillStyle = th.land;
    ctx.fillRect(0, 0, w, h);

    if (!this.data) {
      ctx.fillStyle = th.labelSub;
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Đang nạp bản đồ offline ${this.cityMeta.name}...`, w / 2, h / 2);
      ctx.restore();
      return;
    }

    const appendPoly = (pts, close = false) => {
      ctx.moveTo(sx(pts[0]), sy(pts[1]));
      for (let i = 2; i < pts.length; i += 2) {
        ctx.lineTo(sx(pts[i]), sy(pts[i + 1]));
      }
      if (close) ctx.closePath();
    };

    // GPU-batched polygon layers: 1 beginPath() + 1 fill() per layer
    let drawn = 0;
    ctx.beginPath();
    for (const poly of this.ocean) {
      if (!visible(poly)) continue;
      appendPoly(poly.pts, true);
      drawn++;
    }
    if (drawn > 0) {
      ctx.fillStyle = th.ocean;
      ctx.fill();
    }

    drawn = 0;
    ctx.beginPath();
    for (const poly of this.islands) {
      if (!visible(poly)) continue;
      appendPoly(poly.pts, true);
      drawn++;
    }
    if (drawn > 0) {
      ctx.fillStyle = th.land;
      ctx.fill();
    }

    drawn = 0;
    ctx.beginPath();
    for (const p of this.parks) {
      if (!visible(p)) continue;
      appendPoly(p.pts, true);
      drawn++;
    }
    if (drawn > 0) {
      ctx.fillStyle = th.park;
      ctx.fill();
    }

    drawn = 0;
    ctx.beginPath();
    for (const b of this.beaches) {
      if (!b.closed || !visible(b)) continue;
      appendPoly(b.pts, true);
      drawn++;
    }
    if (drawn > 0) {
      ctx.fillStyle = th.beach;
      ctx.fill();
    }
    drawn = 0;
    ctx.beginPath();
    for (const b of this.beaches) {
      if (b.closed || !visible(b)) continue;
      appendPoly(b.pts, false);
      drawn++;
    }
    if (drawn > 0) {
      ctx.strokeStyle = th.beach;
      ctx.lineWidth = Math.max(2, (this.zoom - 11) * 1.4);
      ctx.stroke();
    }

    drawn = 0;
    ctx.beginPath();
    for (const wt of this.water) {
      if (!wt.closed || !visible(wt)) continue;
      appendPoly(wt.pts, true);
      drawn++;
    }
    if (drawn > 0) {
      ctx.fillStyle = th.water;
      ctx.fill();
    }
    drawn = 0;
    ctx.beginPath();
    for (const wt of this.water) {
      if (wt.closed || !visible(wt)) continue;
      appendPoly(wt.pts, false);
      drawn++;
    }
    if (drawn > 0) {
      ctx.strokeStyle = th.water;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(1.5, (this.zoom - 10.5) * 1.6);
      ctx.stroke();
    }

    const maxVisibleTier = isFastMoving
      ? (this.zoom >= 13.6 ? 4 : 3)
      : (this.zoom >= 13.6 ? 6 : this.zoom >= 12.2 ? 4 : 3);
    const roadWidths = (tier) => {
      const zf = Math.max(0.6, (this.zoom - 10.4) / 3.2);
      switch (tier) {
        case 0: return 4.2 * zf;
        case 1: return 3.3 * zf;
        case 2: return 2.5 * zf;
        case 3: return 1.8 * zf;
        case 4: return 1.15 * zf;
        case 5: return 0.9 * zf;
        default: return (this.zoom >= 15.0 ? 0.88 : 0.72) * zf; // tier 6: alleys / service roads
      }
    };

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (this.theme === 'light' && this.zoom >= 12.2 && this.roadsByTier) {
      ctx.strokeStyle = th.roadCasing;
      for (let t = 3; t >= 0; t--) {
        drawn = 0;
        ctx.beginPath();
        for (const r of this.roadsByTier[t]) {
          if (!visible(r)) continue;
          appendPoly(r.pts, false);
          drawn++;
        }
        if (drawn > 0) {
          ctx.lineWidth = roadWidths(t) + 1.4;
          ctx.stroke();
        }
      }
    }

    // GPU-batched roads: max 7 stroke() calls instead of 14,000+ (10-25x faster!)
    if (this.roadsByTier) {
      for (let t = maxVisibleTier; t >= 0; t--) {
        const list = this.roadsByTier[t];
        if (!list.length) continue;
        drawn = 0;
        ctx.beginPath();
        for (const r of list) {
          if (!visible(r)) continue;
          appendPoly(r.pts, false);
          drawn++;
        }
        if (drawn > 0) {
          ctx.strokeStyle = th.road[t] || th.road[th.road.length - 1];
          ctx.lineWidth = roadWidths(t);
          ctx.stroke();
        }
      }
    }

    drawn = 0;
    ctx.beginPath();
    for (const c of this.coast) {
      if (!visible(c)) continue;
      appendPoly(c.pts, false);
      drawn++;
    }
    if (drawn > 0) {
      ctx.strokeStyle = th.coast;
      ctx.lineWidth = this.zoom >= 13.5 ? 1.8 : 1.3;
      ctx.stroke();
    }

    if (!isFastMoving) {
      this.drawLabels(ctx, th, sx, sy, w, h);
    }

    // Lifetime routes heatmap overlay
    if (this.lifetimeRoutes && this.lifetimeRoutes.length > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3.2;
      if (this.theme === 'dark') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(255, 42, 60, 0.34)';
      } else {
        ctx.strokeStyle = 'rgba(234, 88, 12, 0.32)';
      }
      for (const route of this.lifetimeRoutes) {
        ctx.beginPath();
        const p0 = route[0];
        ctx.moveTo(sx(lonToWorldX(Array.isArray(p0) ? p0[1] : p0.lng)), sy(latToWorldY(Array.isArray(p0) ? p0[0] : p0.lat)));
        for (let i = 1; i < route.length; i++) {
          const p = route[i];
          ctx.lineTo(sx(lonToWorldX(Array.isArray(p) ? p[1] : p.lng)), sy(latToWorldY(Array.isArray(p) ? p[0] : p.lat)));
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // Scenic preset guide route (#2)
    if (this.guideRoute && Array.isArray(this.guideRoute.waypoints) && this.guideRoute.waypoints.length >= 2) {
      const gPts = this.guideRoute.waypoints.map(([lat, lng]) => ({ lat, lng, speed: 0 }));
      this.drawRouteLatLng(ctx, gPts, '#38bdf8', 'rgba(56,189,248,0.20)', th, sx, sy, false, true, false);
    }

    // Custom A* Street Route Builder & Live Navigation Route (v38)
    if (this.plannedRoute) {
      const pPts = this.plannedRoute.pathPts || [];
      if (pPts.length >= 2) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(sx(lonToWorldX(pPts[0][1])), sy(latToWorldY(pPts[0][0])));
        for (let i = 1; i < pPts.length; i++) {
          ctx.lineTo(sx(lonToWorldX(pPts[i][1])), sy(latToWorldY(pPts[i][0])));
        }
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.lineWidth = 11;
        ctx.stroke();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4.6;
        ctx.stroke();
        ctx.restore();
      }
      const wps = this.plannedRoute.waypoints || [];
      for (let i = 0; i < wps.length; i++) {
        const px = sx(lonToWorldX(wps[i][1]));
        const py = sy(latToWorldY(wps[i][0]));
        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, 9.5, 0, Math.PI * 2);
        ctx.fillStyle = i === 0 ? '#c6ff00' : (i === wps.length - 1 ? '#ff2a3c' : '#0ea5e9');
        ctx.fill();
        ctx.strokeStyle = '#050507';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = i === 0 ? '#050507' : '#ffffff';
        ctx.font = '800 9.5px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const lbl = i < 26 ? String.fromCharCode(65 + i) : String(i + 1);
        ctx.fillText(lbl, px, py + 0.5);
        ctx.restore();
      }
    }

    // Compare dual routes mode (A solid orange, B dashed cyan)
    if (this.compareRoutes) {
      if (this.compareRoutes.bPts.length >= 2) {
        this.drawRouteLatLng(ctx, this.compareRoutes.bPts, '#0284c7', 'rgba(2,132,199,0.22)', th, sx, sy, false, true, false);
      }
      if (this.compareRoutes.aPts.length >= 2) {
        this.drawRouteLatLng(ctx, this.compareRoutes.aPts, '#ff6b1a', 'rgba(255,107,26,0.26)', th, sx, sy, false, false, false);
      }
    } else if (this.reviewRoute && this.reviewRoute.length >= 2) {
      const pts = this.reviewRoute.map((p) => ({ lat: p[0], lng: p[1], speed: p[3] || 0 }));
      this.drawRouteLatLng(ctx, pts, th.reviewRoute, 'rgba(56,189,248,0.25)', th, sx, sy, false, false, this.heatmapMode);
    }

    if (this.activeRoute && this.activeRoute.length >= 1) {
      this.drawRouteLatLng(ctx, this.activeRoute, th.route, th.routeHalo, th, sx, sy, true, false, this.heatmapMode);
    }

    // 60fps Strava-style Flyby Replay overlay (v40)
    if (this._replay) {
      const rp = this._replay;
      const frac = Math.min(1, Math.max(0, (nowMs - rp.startMs) / rp.durMs));
      const targetD = frac * rp.totalM;
      let segIdx = 0;
      while (segIdx < rp.cum.length - 2 && rp.cum[segIdx + 1] < targetD) segIdx++;
      const segLen = Math.max(0.01, rp.cum[segIdx + 1] - rp.cum[segIdx]);
      const localT = Math.min(1, Math.max(0, (targetD - rp.cum[segIdx]) / segLen));
      const a = rp.pts[segIdx];
      const b = rp.pts[segIdx + 1];
      const rLat = a.lat + (b.lat - a.lat) * localT;
      const rLng = a.lng + (b.lng - a.lng) * localT;
      const rTime = a.tSec + (b.tSec - a.tSec) * localT;
      const rSpdKmh = (a.speed + (b.speed - a.speed) * localT) * 3.6;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(sx(lonToWorldX(rp.pts[0].lng)), sy(latToWorldY(rp.pts[0].lat)));
      for (let i = 1; i <= segIdx; i++) {
        ctx.lineTo(sx(lonToWorldX(rp.pts[i].lng)), sy(latToWorldY(rp.pts[i].lat)));
      }
      ctx.lineTo(sx(lonToWorldX(rLng)), sy(latToWorldY(rLat)));
      ctx.strokeStyle = 'rgba(198, 255, 0, 0.34)';
      ctx.lineWidth = 11;
      ctx.stroke();
      ctx.strokeStyle = '#c6ff00';
      ctx.lineWidth = 5;
      ctx.stroke();

      const rx = sx(lonToWorldX(rLng));
      const ry = sy(latToWorldY(rLat));
      ctx.beginPath();
      ctx.arc(rx, ry, 14, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(198, 255, 0, 0.30)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(rx, ry, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#ff2a3c';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();

      try {
        rp.onTick({ frac, distM: targetD, tSec: rTime, speedKmh: rSpdKmh });
      } catch { /* ignore */ }
      if (frac >= 1) {
        const doneCb = rp.onDone;
        this._replay = null;
        try { doneCb(); } catch { /* ignore */ }
      } else {
        needsNextFrame = true;
      }
    }

    // Proof-First Visual A* Overlay: dashed red chord vs solid Neon Volt street curve + turn dots
    if (this.proofOverlay && Array.isArray(this.proofOverlay.roadPts) && this.proofOverlay.roadPts.length >= 2) {
      const straight = Array.isArray(this.proofOverlay.straightPts) ? this.proofOverlay.straightPts : [];
      if (straight.length >= 2) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(sx(lonToWorldX(straight[0][1])), sy(latToWorldY(straight[0][0])));
        for (let i = 1; i < straight.length; i++) {
          ctx.lineTo(sx(lonToWorldX(straight[i][1])), sy(latToWorldY(straight[i][0])));
        }
        ctx.strokeStyle = 'rgba(255, 42, 60, 0.92)';
        ctx.lineWidth = 4;
        ctx.setLineDash([9, 7]);
        ctx.stroke();
        ctx.restore();
      }
      const roadPts = this.proofOverlay.roadPts;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(sx(lonToWorldX(roadPts[0][1])), sy(latToWorldY(roadPts[0][0])));
      for (let i = 1; i < roadPts.length; i++) {
        ctx.lineTo(sx(lonToWorldX(roadPts[i][1])), sy(latToWorldY(roadPts[i][0])));
      }
      ctx.strokeStyle = 'rgba(198, 255, 0, 0.30)';
      ctx.lineWidth = 12;
      ctx.stroke();
      ctx.strokeStyle = '#c6ff00';
      ctx.lineWidth = 5;
      ctx.stroke();
      for (let i = 1; i < roadPts.length - 1; i++) {
        const vx = sx(lonToWorldX(roadPts[i][1]));
        const vy = sy(latToWorldY(roadPts[i][0]));
        ctx.beginPath();
        ctx.arc(vx, vy, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = '#c6ff00';
        ctx.fill();
        ctx.strokeStyle = '#050507';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.restore();
    }

    const gpsDraw = this._gpsRender || this.gps;
    if (gpsDraw && Number.isFinite(gpsDraw.lat) && Number.isFinite(gpsDraw.lng)) {
      const gx = sx(lonToWorldX(gpsDraw.lng));
      const gy = sy(latToWorldY(gpsDraw.lat));
      const accM = Math.min(80, Math.max(0, gpsDraw.accuracy || 0));
      const mPerPx = (156543.03392 * Math.cos((gpsDraw.lat * Math.PI) / 180)) / Math.pow(2, this.zoom);
      const rAcc = Math.min(90, accM / Math.max(0.1, mPerPx));
      if (rAcc > 8) {
        ctx.beginPath();
        ctx.arc(gx, gy, rAcc, 0, Math.PI * 2);
        ctx.fillStyle = th.gpsAcc;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(gx, gy, 9.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(gx, gy, 6, 0, Math.PI * 2);
      ctx.fillStyle = th.gpsDot;
      ctx.fill();
    }

    if (this.ghostPos && Number.isFinite(this.ghostPos.lat) && Number.isFinite(this.ghostPos.lng)) {
      const hx = sx(lonToWorldX(this.ghostPos.lng));
      const hy = sy(latToWorldY(this.ghostPos.lat));
      ctx.save();
      ctx.beginPath();
      ctx.arc(hx, hy, 12, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 245, 212, 0.28)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(hx, hy, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = '#00f5d4';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = '800 9.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.lineWidth = 3;
      ctx.strokeStyle = th.labelHalo;
      ctx.strokeText('GHOST', hx, hy - 9);
      ctx.fillStyle = '#00f5d4';
      ctx.fillText('GHOST', hx, hy - 9);
      ctx.restore();
    }

    if (this.searchPin) {
      const px = sx(lonToWorldX(this.searchPin.lng));
      const py = sy(latToWorldY(this.searchPin.lat));
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, 14, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 42, 60, 0.25)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#ff2a3c';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.font = '800 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = th.labelHalo;
      ctx.strokeText(this.searchPin.name, px, py - 11);
      ctx.fillStyle = th.labelMain;
      ctx.fillText(this.searchPin.name, px, py - 11);
      ctx.restore();
    }

    this.drawScaleBar(ctx, th, w, h);
    ctx.restore();
    if (needsNextFrame) {
      this.requestRender();
    }
  }

  drawRouteLatLng(ctx, pts, color, halo, th, sx, sy, showKm, dashed = false, useHeatmap = false) {
    if (pts.length === 1) {
      const x = sx(lonToWorldX(pts[0].lng));
      const y = sy(latToWorldY(pts[0].lat));
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fillStyle = th.startDot;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      return;
    }

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const hasSpeeds = useHeatmap && this.colorMode === 'speed' && pts.some((p) => (p.speed || 0) > 0.4);
    const hasSlope = useHeatmap && this.colorMode === 'slope' && pts.some((p) => Number.isFinite(p.ele));
    if ((hasSpeeds || hasSlope) && !dashed) {
      // Halo pass
      ctx.beginPath();
      ctx.moveTo(sx(lonToWorldX(pts[0].lng)), sy(latToWorldY(pts[0].lat)));
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(sx(lonToWorldX(pts[i].lng)), sy(latToWorldY(pts[i].lat)));
      }
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.lineWidth = 9;
      ctx.stroke();

      // Colored segments by speed km/h OR elevation slope grade %
      ctx.lineWidth = 5;
      for (let i = 1; i < pts.length; i++) {
        if (hasSlope && Number.isFinite(pts[i].ele) && Number.isFinite(pts[i - 1].ele)) {
          const d = Math.max(1, (pts[i].cumDist || 0) - (pts[i - 1].cumDist || 0));
          const g = ((pts[i].ele - pts[i - 1].ele) / d) * 100;
          ctx.strokeStyle = g < -3 ? '#38bdf8' : g < 3 ? '#c6ff00' : g < 6 ? '#ff8a00' : '#ff2a3c';
        } else {
          const kmh = (pts[i].speed || 0) * 3.6;
          ctx.strokeStyle = colorForSpeedKmh(kmh);
        }
        ctx.beginPath();
        ctx.moveTo(sx(lonToWorldX(pts[i - 1].lng)), sy(latToWorldY(pts[i - 1].lat)));
        ctx.lineTo(sx(lonToWorldX(pts[i].lng)), sy(latToWorldY(pts[i].lat)));
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(sx(lonToWorldX(pts[0].lng)), sy(latToWorldY(pts[0].lat)));
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(sx(lonToWorldX(pts[i].lng)), sy(latToWorldY(pts[i].lat)));
      }
      ctx.strokeStyle = halo;
      ctx.lineWidth = 11;
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = dashed ? 4 : 4.8;
      if (dashed) ctx.setLineDash([8, 6]);
      ctx.stroke();
    }
    ctx.restore();

    // Start marker
    const x0 = sx(lonToWorldX(pts[0].lng));
    const y0 = sy(latToWorldY(pts[0].lat));
    ctx.beginPath();
    ctx.arc(x0, y0, 6.2, 0, Math.PI * 2);
    ctx.fillStyle = th.startDot;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // End marker
    const last = pts[pts.length - 1];
    const xl = sx(lonToWorldX(last.lng));
    const yl = sy(latToWorldY(last.lat));
    ctx.beginPath();
    ctx.arc(xl, yl, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (showKm) {
      let nextKm = 1;
      for (let i = 1; i < pts.length; i++) {
        const d = pts[i].cumDist;
        if (typeof d === 'number' && d >= nextKm * 1000) {
          const kx = sx(lonToWorldX(pts[i].lng));
          const ky = sy(latToWorldY(pts[i].lat));
          ctx.beginPath();
          ctx.arc(kx, ky, 9, 0, Math.PI * 2);
          ctx.fillStyle = th.kmBg;
          ctx.fill();
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.fillStyle = th.kmText;
          ctx.font = '700 9.5px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(nextKm), kx, ky + 0.5);
          nextKm += 1;
        }
      }
    }
  }

  drawLabels(ctx, th, sx, sy, w, h) {
    const placed = [];
    const collides = (x, y, bw, bh) => {
      for (const b of placed) {
        if (x < b.x + b.w && x + bw > b.x && y < b.y + b.h && y + bh > b.y) return true;
      }
      return false;
    };

    const drawTextHalo = (text, x, y, fill, font, pad = 4) => {
      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const tw = ctx.measureText(text).width + pad * 2;
      const thh = 16;
      const bx = x - tw / 2;
      const by = y - thh / 2;
      if (bx < 4 || by < 4 || bx + tw > w - 4 || by + thh > h - 4) return false;
      if (collides(bx, by, tw, thh)) return false;
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = th.labelHalo;
      ctx.lineJoin = 'round';
      ctx.strokeText(text, x, y);
      ctx.fillStyle = fill;
      ctx.fillText(text, x, y);
      placed.push({ x: bx, y: by, w: tw, h: thh });
      return true;
    };

    if (this.zoom >= 13.4 && this.roadsByTier) {
      const seenNames = new Set();
      const maxLabelTier = this.zoom >= 16.4 ? 6 : this.zoom >= 16.0 ? 3 : this.zoom >= 14.8 ? 2 : 1;
      outer: for (let t = 0; t <= maxLabelTier; t++) {
        for (const r of this.roadsByTier[t]) {
          if (r.nameIdx < 0) continue;
          const name = this.names[r.nameIdx];
          if (!name || seenNames.has(name)) continue;
          const mid = Math.floor(r.pts.length / 4) * 2;
          const x = sx(r.pts[mid]);
          const y = sy(r.pts[mid + 1]);
          if (x < 30 || x > w - 30 || y < 30 || y > h - 30) continue;
          if (drawTextHalo(name, x, y, th.labelStreet, '600 10.5px system-ui, sans-serif', 5)) {
            seenNames.add(name);
            if (seenNames.size >= 16) break outer;
          }
        }
      }
    }

    const priorityOrder = { city: 0, poi: 1, island: 2, suburb: 3, town: 3, quarter: 4, neighbourhood: 5, village: 5 };
    const sorted = this.landmarks.slice().sort(
      (a, b) => (priorityOrder[a.kind] ?? 6) - (priorityOrder[b.kind] ?? 6)
    );

    for (const lm of sorted) {
      if (lm.kind === 'neighbourhood' && this.zoom < 14.3) continue;
      if (lm.kind === 'quarter' && this.zoom < 13.8) continue;
      const x = sx(lm.wx);
      const y = sy(lm.wy);
      if (x < 20 || x > w - 20 || y < 20 || y > h - 20) continue;
      const isCity = lm.kind === 'city';
      const isPoi = lm.kind === 'poi' || lm.kind === 'island';
      const font = isCity ? '700 13px system-ui, sans-serif' : isPoi ? '600 11px system-ui, sans-serif' : '500 10.5px system-ui, sans-serif';
      drawTextHalo(lm.name, x, y, isCity ? th.labelMain : th.labelSub, font, 4);
    }
  }

  drawScaleBar(ctx, th, w, h) {
    const mPerPx = (156543.03392 * Math.cos((this.centerLat * Math.PI) / 180)) / Math.pow(2, this.zoom);
    const targetM = mPerPx * 72;
    const steps = [50, 100, 200, 500, 1000, 2000, 5000];
    let dist = steps[0];
    for (const s of steps) {
      if (s <= targetM * 1.35) dist = s;
    }
    const px = Math.round(dist / mPerPx);
    const label = dist >= 1000 ? `${dist / 1000} km` : `${dist} m`;

    const x = 12;
    const y = h - 12;
    ctx.save();
    ctx.fillStyle = this.theme === 'dark' ? 'rgba(15,23,42,0.72)' : 'rgba(255,255,255,0.84)';
    ctx.fillRect(x - 4, y - 18, px + 10, 22);
    ctx.strokeStyle = th.labelMain;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - 5);
    ctx.lineTo(x, y);
    ctx.lineTo(x + px, y);
    ctx.lineTo(x + px, y - 5);
    ctx.stroke();
    ctx.fillStyle = th.labelMain;
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(label, x + 2, y - 4);
    ctx.restore();
  }

  destroy() {
    window.removeEventListener('resize', this.boundResize);
    if (this.ro) this.ro.disconnect();
  }
}
