// Offline storage for Moe Run (history, body profile, weekly plan progress, theme, GPX export).
// Automatically migrates & deletes legacy `nt_run_*` keys.
import {
  DEFAULT_PROFILE,
  calculateCalories,
  calculateRunTSS,
  calculateVDOT,
  calculateGradeAdjustedPace,
  computeElevationStats,
} from './science.js';
import { DEMO_ROUTE_TRAN_PHU, DEMO_ROUTE_PHAM_VAN_DONG, haversineMeters } from './tracker.js';

export const STORAGE_KEY = 'moe_run_history_v1';
export const PROFILE_KEY = 'moe_run_profile_v1';
export const PLAN_KEY = 'moe_run_plan_v1';
export const THEME_KEY = 'moe_run_theme_v1';
export const ACTIVE_RUN_KEY = 'moe_run_active_v1';
export const VOICE_KEY = 'moe_run_voice_v1';
export const AUTOPAUSE_KEY = 'moe_run_autopause_v1';
export const GOAL_KEY = 'moe_run_goal_v1';
export const INTERVAL_KEY = 'moe_run_interval_v1';
export const SHOES_KEY = 'moe_run_shoes_v1';
export const METRONOME_KEY = 'moe_run_metronome_v1';
export const KEEPALIVE_KEY = 'moe_run_keepalive_v1';
export const CITY_KEY = 'moe_run_city_v1';
export const ONBOARDED_KEY = 'moe_run_onboarded_v1';
export const GYM_KEY = 'moe_run_gym_v1';

export const DEFAULT_SHOE = {
  id: 'shoe_default',
  name: 'Giày chạy chính',
  brand: 'Daily Trainer',
  maxKm: 600,
  initialKm: 0,
  active: true,
};

const LEGACY_KEYS = ['nt_run_history_v1', 'nt_run_theme_v1'];
const MAX_RUNS = 120;

export function migrateLegacyStorage() {
  if (typeof localStorage === 'undefined') return;
  try {
    if (!localStorage.getItem(STORAGE_KEY)) {
      const oldHist = localStorage.getItem('nt_run_history_v1');
      if (oldHist) localStorage.setItem(STORAGE_KEY, oldHist);
    }
    if (!localStorage.getItem(THEME_KEY)) {
      const oldTheme = localStorage.getItem('nt_run_theme_v1');
      if (oldTheme) localStorage.setItem(THEME_KEY, oldTheme);
    }
    for (const k of LEGACY_KEYS) {
      localStorage.removeItem(k);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function sanitizeHistoryList(list) {
  if (!Array.isArray(list)) return [];
  return list.filter((r) => {
    if (!r || typeof r !== 'object') return false;
    // Strip corrupted legacy bug records (> 40 km/h humanly impossible avg speed)
    if (Number.isFinite(r.avgSpeedKmh) && r.avgSpeedKmh > 40) return false;
    return true;
  });
}

export function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const clean = sanitizeHistoryList(parsed);
    if (Array.isArray(parsed) && clean.length !== parsed.length) {
      saveHistoryList(clean);
    }
    return clean;
  } catch {
    return [];
  }
}

function saveHistoryList(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    return true;
  } catch {
    try {
      const trimmed = list.slice(0, Math.max(10, Math.floor(list.length / 2)));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
      return true;
    } catch {
      return false;
    }
  }
}

export function saveRun(record) {
  const list = loadHistory();
  list.unshift(record);
  const capped = list.slice(0, MAX_RUNS);
  const ok = saveHistoryList(capped);
  return { ok, list: capped };
}

export function deleteRun(id) {
  const next = loadHistory().filter((item) => item.id !== id);
  saveHistoryList(next);
  return next;
}

export function clearHistory() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  return [];
}

export function loadProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return { ...DEFAULT_PROFILE };
    return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export function saveProfile(profile) {
  const clean = { ...DEFAULT_PROFILE, ...profile };
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore
  }
  return clean;
}

export function loadPlanProgress() {
  try {
    const raw = localStorage.getItem(PLAN_KEY);
    if (!raw) return { planId: 'plan_5k', completed: {} };
    const p = JSON.parse(raw);
    return { planId: p.planId || 'plan_5k', completed: p.completed || {} };
  } catch {
    return { planId: 'plan_5k', completed: {} };
  }
}

export function savePlanProgress(state) {
  try {
    localStorage.setItem(PLAN_KEY, JSON.stringify(state));
  } catch {
    // Ignore
  }
}

export function saveActiveRun(snapshot) {
  if (typeof localStorage === 'undefined') return;
  try {
    if (!snapshot) localStorage.removeItem(ACTIVE_RUN_KEY);
    else localStorage.setItem(ACTIVE_RUN_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore quota errors
  }
}

export function loadActiveRun() {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(ACTIVE_RUN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.v === 1 ? parsed : null;
  } catch {
    return null;
  }
}

export function clearActiveRun() {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(ACTIVE_RUN_KEY);
  } catch {
    // Ignore
  }
}

export function loadGoalConfig() {
  if (typeof localStorage === 'undefined') return { goalId: 'free', pacerMode: 'off' };
  try {
    const raw = localStorage.getItem(GOAL_KEY);
    if (!raw) return { goalId: 'free', pacerMode: 'off' };
    const p = JSON.parse(raw);
    return {
      goalId: typeof p?.goalId === 'string' ? p.goalId : 'free',
      pacerMode: ['off', 'easy', 'tempo'].includes(p?.pacerMode) ? p.pacerMode : 'off',
    };
  } catch {
    return { goalId: 'free', pacerMode: 'off' };
  }
}

export function saveGoalConfig(cfg) {
  const clean = {
    goalId: typeof cfg?.goalId === 'string' ? cfg.goalId : 'free',
    pacerMode: ['off', 'easy', 'tempo'].includes(cfg?.pacerMode) ? cfg.pacerMode : 'off',
  };
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(GOAL_KEY, JSON.stringify(clean));
    } catch {
      // Ignore
    }
  }
  return clean;
}

export function loadIntervalId() {
  if (typeof localStorage === 'undefined') return null;
  try {
    const val = localStorage.getItem(INTERVAL_KEY);
    return val ? String(val) : null;
  } catch {
    return null;
  }
}

export function saveIntervalId(id) {
  if (typeof localStorage === 'undefined') return null;
  try {
    if (!id) localStorage.removeItem(INTERVAL_KEY);
    else localStorage.setItem(INTERVAL_KEY, String(id));
  } catch {
    // Ignore
  }
  return id || null;
}

export function loadMetronomeBpm() {
  if (typeof localStorage === 'undefined') return 0;
  try {
    const n = Number(localStorage.getItem(METRONOME_KEY) || 0);
    return n > 0 ? Math.max(140, Math.min(210, Math.round(n))) : 0;
  } catch {
    return 0;
  }
}

export function saveMetronomeBpm(bpm) {
  const clean = Number(bpm) > 0 ? Math.max(140, Math.min(210, Math.round(Number(bpm)))) : 0;
  if (typeof localStorage !== 'undefined') {
    try {
      if (clean === 0) localStorage.removeItem(METRONOME_KEY);
      else localStorage.setItem(METRONOME_KEY, String(clean));
    } catch {
      // Ignore
    }
  }
  return clean;
}

export function loadKeepAlive() {
  if (typeof localStorage === 'undefined') return true;
  try {
    return localStorage.getItem(KEEPALIVE_KEY) !== '0';
  } catch {
    return true;
  }
}

export function saveKeepAlive(enabled) {
  const val = Boolean(enabled);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(KEEPALIVE_KEY, val ? '1' : '0');
    } catch {
      // Ignore
    }
  }
  return val;
}

export function loadCityId() {
  if (typeof localStorage === 'undefined') return 'nhatrang';
  try {
    const val = localStorage.getItem(CITY_KEY);
    return val === 'bmt' ? 'bmt' : 'nhatrang';
  } catch {
    return 'nhatrang';
  }
}

export function saveCityId(id) {
  const clean = id === 'bmt' ? 'bmt' : 'nhatrang';
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(CITY_KEY, clean);
    } catch {
      // Ignore
    }
  }
  return clean;
}

export function isOnboarded() {
  if (typeof localStorage === 'undefined') return true;
  try {
    return localStorage.getItem(ONBOARDED_KEY) === '1';
  } catch {
    return true;
  }
}

export function markOnboarded() {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(ONBOARDED_KEY, '1');
  } catch {
    // Ignore
  }
}

export function loadGymProgress() {
  if (typeof localStorage === 'undefined') return { programId: 'foundation', completed: {} };
  try {
    const raw = localStorage.getItem(GYM_KEY);
    if (!raw) return { programId: 'foundation', completed: {} };
    const p = JSON.parse(raw);
    return {
      programId: ['foundation', 'hybrid', 'power'].includes(p?.programId) ? p.programId : 'foundation',
      completed: p?.completed && typeof p.completed === 'object' ? p.completed : {},
    };
  } catch {
    return { programId: 'foundation', completed: {} };
  }
}

export function saveGymProgress(state) {
  const clean = {
    programId: ['foundation', 'hybrid', 'power'].includes(state?.programId) ? state.programId : 'foundation',
    completed: state?.completed && typeof state.completed === 'object' ? state.completed : {},
  };
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(GYM_KEY, JSON.stringify(clean));
    } catch {
      // Ignore
    }
  }
  return clean;
}

export function loadShoes() {
  if (typeof localStorage === 'undefined') return [{ ...DEFAULT_SHOE }];
  try {
    const raw = localStorage.getItem(SHOES_KEY);
    if (!raw) return [{ ...DEFAULT_SHOE }];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return [{ ...DEFAULT_SHOE }];
    const list = parsed.filter((s) => s && typeof s === 'object' && s.id && s.name);
    if (list.length === 0) return [{ ...DEFAULT_SHOE }];
    if (!list.some((s) => s.active)) list[0].active = true;
    return list;
  } catch {
    return [{ ...DEFAULT_SHOE }];
  }
}

export function saveShoes(list) {
  const clean = Array.isArray(list) && list.length > 0 ? list : [{ ...DEFAULT_SHOE }];
  if (!clean.some((s) => s.active)) clean[0] = { ...clean[0], active: true };
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(SHOES_KEY, JSON.stringify(clean));
    } catch {
      // Ignore
    }
  }
  return clean;
}

export function addShoe({ name, brand = '', maxKm = 600, initialKm = 0 } = {}) {
  const cleanName = String(name || '').trim().slice(0, 48);
  if (!cleanName) return loadShoes();
  const existing = loadShoes().map((s) => ({ ...s, active: false }));
  const newShoe = {
    id: `shoe_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    name: cleanName,
    brand: String(brand || '').trim().slice(0, 32),
    maxKm: Math.max(100, Math.min(3000, Number(maxKm) || 600)),
    initialKm: Math.max(0, Math.min(3000, Number(initialKm) || 0)),
    active: true,
  };
  return saveShoes([newShoe, ...existing]);
}

export function setActiveShoe(id) {
  const list = loadShoes();
  if (!list.some((s) => s.id === id)) return list;
  return saveShoes(list.map((s) => ({ ...s, active: s.id === id })));
}

export function deleteShoe(id) {
  const list = loadShoes();
  if (list.length <= 1) return list;
  const next = list.filter((s) => s.id !== id);
  if (!next.some((s) => s.active)) next[0] = { ...next[0], active: true };
  return saveShoes(next);
}

export function computeShoeUsage(shoes = [], runs = []) {
  const distByShoe = new Map();
  let runCountByShoe = new Map();
  for (const r of Array.isArray(runs) ? runs : []) {
    if (!r?.shoeId) continue;
    const km = Math.max(0, (Number(r.distanceM) || 0) / 1000);
    distByShoe.set(r.shoeId, (distByShoe.get(r.shoeId) || 0) + km);
    runCountByShoe.set(r.shoeId, (runCountByShoe.get(r.shoeId) || 0) + 1);
  }
  return (Array.isArray(shoes) ? shoes : []).map((s) => {
    const maxKm = Math.max(100, Number(s.maxKm) || 600);
    const usedKm = Math.round(((Number(s.initialKm) || 0) + (distByShoe.get(s.id) || 0)) * 100) / 100;
    const pct = Math.min(999, Math.round((usedKm / maxKm) * 100));
    const status = pct >= 100 ? 'replace' : pct >= 80 ? 'warn' : 'ok';
    return {
      ...s,
      maxKm,
      usedKm,
      remainingKm: Math.max(0, Math.round((maxKm - usedKm) * 10) / 10),
      runCount: runCountByShoe.get(s.id) || 0,
      pct,
      status,
    };
  });
}

export function buildBackupJson() {
  return JSON.stringify(
    {
      app: 'moe-run',
      version: 1,
      exportedAt: new Date().toISOString(),
      profile: loadProfile(),
      plan: loadPlanProgress(),
      gym: loadGymProgress(),
      shoes: loadShoes(),
      history: loadHistory(),
    },
    null,
    2
  );
}

export function downloadBackupJson() {
  const json = buildBackupJson();
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  a.href = url;
  a.download = `moe-run-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function parseGpxToRun(xmlText, filename = 'GPX', profile = DEFAULT_PROFILE) {
  const trkpts = [];
  const ptRe = /<trkpt\b([^>]*?)(?:\/>|>([\s\S]*?)<\/trkpt>)/gi;
  let m;
  while ((m = ptRe.exec(xmlText)) !== null) {
    const attrs = m[1] || '';
    const inner = m[2] || '';
    const latM = attrs.match(/\blat=["']([^"']+)["']/i);
    const lonM = attrs.match(/\blon=["']([^"']+)["']/i);
    if (!latM || !lonM) continue;
    const lat = Number(latM[1]);
    const lng = Number(lonM[1]);
    const tm = inner.match(/<time>([^<]+)<\/time>/i);
    const ts = tm ? Date.parse(tm[1].trim()) : NaN;
    const em = inner.match(/<ele>([^<]+)<\/ele>/i);
    const ele = em ? Number(em[1].trim()) : NaN;
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      trkpts.push({ lat, lng, ts, ele: Number.isFinite(ele) ? ele : null });
    }
  }
  if (trkpts.length < 2) return null;

  const nameMatch = xmlText.match(/<name>([^<]+)<\/name>/i);
  const routeName = (nameMatch ? nameMatch[1].trim() : filename.replace(/\.gpx$/i, '')) || 'GPX Import';
  const startMs = Number.isFinite(trkpts[0].ts) ? trkpts[0].ts : Date.now();

  let distM = 0;
  let maxSpeedKmh = 0;
  const splits = [];
  let lastSplitKm = 0;
  let lastSplitSec = 0;
  const compact = [];

  for (let i = 0; i < trkpts.length; i++) {
    const cur = trkpts[i];
    const tSec = Number.isFinite(cur.ts) ? Math.max(0, (cur.ts - startMs) / 1000) : i * 3;
    let speedMps = 0;
    if (i > 0) {
      const prev = trkpts[i - 1];
      const segM = haversineMeters(prev.lat, prev.lng, cur.lat, cur.lng);
      const prevSec = Number.isFinite(prev.ts) ? Math.max(0, (prev.ts - startMs) / 1000) : (i - 1) * 3;
      const dt = Math.max(0.5, tSec - prevSec);
      const spd = segM / dt;
      if (spd <= 12) {
        distM += segM;
        speedMps = spd;
        if (spd * 3.6 > maxSpeedKmh) maxSpeedKmh = spd * 3.6;
      }
    }
    const row = [
      Math.round(cur.lat * 1e5) / 1e5,
      Math.round(cur.lng * 1e5) / 1e5,
      Math.round(tSec),
      Math.round(speedMps * 100) / 100,
    ];
    if (Number.isFinite(cur.ele)) row.push(Math.round(cur.ele * 10) / 10);
    compact.push(row);
    const doneKm = Math.floor(distM / 1000);
    while (doneKm > lastSplitKm) {
      const nextKm = lastSplitKm + 1;
      const splitSec = Math.max(60, Math.round(tSec - lastSplitSec));
      splits.push({
        km: nextKm,
        elapsedMs: Math.round(tSec * 1000),
        splitSec,
        paceSec: splitSec,
        speedKmh: Math.round((3600 / splitSec) * 10) / 10,
      });
      lastSplitKm = nextKm;
      lastSplitSec = tSec;
    }
  }

  const lastSec = compact[compact.length - 1][2] || Math.round(distM / 2.8);
  const durationMs = Math.max(1000, lastSec * 1000);
  const avgSpeedKmh = Math.round(((distM / 1000) / (durationMs / 3600_000)) * 100) / 100;
  const avgPaceSec = distM >= 10 ? Math.round((durationMs / 1000) / (distM / 1000)) : 0;
  const cal = calculateCalories({
    weightKg: profile.weightKg,
    heightCm: profile.heightCm,
    age: profile.age,
    sex: profile.sex,
    distanceKm: distM / 1000,
    speedKmh: Math.max(3, avgSpeedKmh || 8),
  });

  const eleStats = computeElevationStats(compact);
  const runObj = {
    id: `gpx_${startMs}_${Math.round(distM)}`,
    routeName,
    startedAt: startMs,
    endedAt: startMs + durationMs,
    durationMs,
    distanceM: Math.round(distM * 10) / 10,
    avgSpeedKmh,
    maxSpeedKmh: Math.round(maxSpeedKmh * 10) / 10,
    avgPaceSec,
    caloriesGross: cal.grossKcal,
    caloriesNet: cal.netKcal,
    rTSS: calculateRunTSS({ durationMs, distanceM: distM, thresholdSpeedKmh: profile.thresholdSpeedKmh || 11.5 }),
    estVdot: distM >= 1500 && durationMs >= 300_000 ? calculateVDOT(distM, durationMs / 60_000) : null,
    demo: false,
    splits,
    points: compact,
  };
  if (eleStats.hasElevation) {
    runObj.elevationGainM = eleStats.ascentM;
    runObj.elevationLossM = eleStats.descentM;
    runObj.gapKmh = calculateGradeAdjustedPace(avgSpeedKmh, distM > 50 ? eleStats.ascentM / distM : 0).gapKmh;
  }
  return runObj;
}

export function importRunsFromText(text, filename = '', profile = DEFAULT_PROFILE) {
  const raw = String(text || '').trim();
  if (!raw) throw new Error('File trống');

  let importedRuns = [];
  let restoredProfile = null;
  let restoredPlan = null;
  let restoredShoes = null;

  if (raw.startsWith('<') || filename.toLowerCase().endsWith('.gpx')) {
    const run = parseGpxToRun(raw, filename, profile);
    if (!run) throw new Error('GPX không có đủ điểm tọa độ');
    importedRuns = [run];
  } else {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      importedRuns = sanitizeHistoryList(parsed);
    } else if (parsed && typeof parsed === 'object') {
      if (Array.isArray(parsed.history)) importedRuns = sanitizeHistoryList(parsed.history);
      if (parsed.profile && typeof parsed.profile === 'object') {
        restoredProfile = saveProfile(parsed.profile);
      }
      if (parsed.plan && typeof parsed.plan === 'object') {
        restoredPlan = { planId: parsed.plan.planId || 'plan_5k', completed: parsed.plan.completed || {} };
        savePlanProgress(restoredPlan);
      }
      if (Array.isArray(parsed.shoes) && parsed.shoes.length > 0) {
        restoredShoes = saveShoes(parsed.shoes);
      }
      if (parsed.gym && typeof parsed.gym === 'object') {
        saveGymProgress(parsed.gym);
      }
    } else {
      throw new Error('Định dạng JSON không hợp lệ');
    }
  }

  const existing = loadHistory();
  const byId = new Map(existing.map((r) => [r.id, r]));
  let added = 0;
  for (const r of importedRuns) {
    if (!r.id) r.id = `imp_${r.startedAt || Date.now()}_${Math.round(r.distanceM || 0)}`;
    if (!byId.has(r.id)) added++;
    byId.set(r.id, r);
  }
  const merged = Array.from(byId.values())
    .sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0))
    .slice(0, MAX_RUNS);
  saveHistoryList(merged);

  return { added, total: merged.length, restoredProfile, restoredPlan, restoredShoes };
}

// Interpolate waypoints with per-point speeds so heatmap & comparison look realistic
function sampleWaypoints(waypoints, targetKm, baseKmh, varianceKmh = 1.4) {
  const segs = [];
  let total = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const [aLat, aLng] = waypoints[i];
    const [bLat, bLng] = waypoints[i + 1];
    const len = haversineMeters(aLat, aLng, bLat, bLng);
    segs.push({ aLat, aLng, bLat, bLng, start: total, len });
    total += len;
  }
  const targetM = targetKm * 1000;
  const steps = Math.max(12, Math.round(targetKm * 8));
  const points = [];
  let tSec = 0;

  for (let i = 0; i <= steps; i++) {
    const distM = (i / steps) * targetM;
    const loop = total > 0 ? distM % (total * 2) : 0;
    const d = loop <= total ? loop : total * 2 - loop;
    let lat = waypoints[0][0];
    let lng = waypoints[0][1];
    for (const s of segs) {
      if (d <= s.start + s.len || s === segs[segs.length - 1]) {
        const f = s.len > 0 ? Math.max(0, Math.min(1, (d - s.start) / s.len)) : 0;
        lat = s.aLat + (s.bLat - s.aLat) * f;
        lng = s.aLng + (s.bLng - s.aLng) * f;
        break;
      }
    }
    const kmh = Math.max(6.5, baseKmh + varianceKmh * Math.sin((i / steps) * Math.PI * 2.1));
    const speedMps = kmh / 3.6;
    if (i > 0) {
      const segM = targetM / steps;
      tSec += segM / speedMps;
    }
    points.push([
      Math.round(lat * 1e5) / 1e5,
      Math.round(lng * 1e5) / 1e5,
      Math.round(tSec),
      Math.round(speedMps * 100) / 100,
    ]);
  }
  return { points, durationMs: Math.round(tSec * 1000), distanceM: targetM };
}

export function seedDemoHistory(profile = DEFAULT_PROFILE) {
  const dayMs = 86400_000;
  const now = Date.now();
  // Consistent steady base across 84 days (~12 weeks) so EWMA CTL converges cleanly -> ACWR ~0.95–1.15 (Sweet Spot)
  const templates = [];
  for (let w = 11; w >= 0; w--) {
    const km = 4.2 + (w % 2 === 0 ? 0.3 : 0);
    const spd = 10.0 + (11 - w) * 0.06;
    templates.push(
      { daysAgo: w * 7 + 5, route: DEMO_ROUTE_TRAN_PHU, name: 'Trần Phú (Mẫu)', km: Number(km.toFixed(1)), baseKmh: spd, varKmh: 1.0 },
      { daysAgo: w * 7 + 2, route: DEMO_ROUTE_PHAM_VAN_DONG, name: 'Phạm Văn Đồng (Mẫu)', km: Number((km + 0.4).toFixed(1)), baseKmh: spd + 0.3, varKmh: 1.2 }
    );
  }
  const picked = templates;

  const created = picked.map((tpl, idx) => {
    const startedAt = now - tpl.daysAgo * dayMs - 3600_000 * 2;
    const { points, durationMs, distanceM } = sampleWaypoints(tpl.route, tpl.km, tpl.baseKmh, tpl.varKmh);
    const avgSpeedKmh = Math.round(((distanceM / 1000) / (durationMs / 3600_000)) * 100) / 100;
    const avgPaceSec = Math.round((durationMs / 1000) / (distanceM / 1000));
    const cal = calculateCalories({
      weightKg: profile.weightKg,
      heightCm: profile.heightCm,
      age: profile.age,
      sex: profile.sex,
      distanceKm: distanceM / 1000,
      speedKmh: avgSpeedKmh,
    });
    const fullKm = Math.floor(tpl.km);
    const splits = Array.from({ length: fullKm }, (_, k) => {
      const splitKmh = Math.max(7.2, tpl.baseKmh + 0.9 * Math.sin((k / Math.max(1, fullKm - 1)) * Math.PI - 0.6));
      const splitSec = Math.round(3600 / splitKmh);
      return {
        km: k + 1,
        elapsedMs: splitSec * (k + 1) * 1000,
        splitSec,
        paceSec: splitSec,
        speedKmh: Math.round(splitKmh * 10) / 10,
      };
    });

    return {
      id: `seed_${tpl.daysAgo}_${idx}`,
      routeName: tpl.name,
      startedAt,
      endedAt: startedAt + durationMs,
      durationMs,
      distanceM,
      avgSpeedKmh,
      maxSpeedKmh: Math.round((tpl.baseKmh + tpl.varKmh) * 10) / 10,
      avgPaceSec,
      caloriesGross: cal.grossKcal,
      caloriesNet: cal.netKcal,
      rTSS: calculateRunTSS({ durationMs, distanceM, thresholdSpeedKmh: profile.thresholdSpeedKmh || 11.5 }),
      estVdot: calculateVDOT(distanceM, durationMs / 60_000),
      demo: true,
      splits,
      points,
    };
  });

  // Sort newest first, merge avoiding duplicate seed ids
  const existing = loadHistory().filter((r) => !String(r.id).startsWith('seed_'));
  const merged = [...created, ...existing]
    .sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0))
    .slice(0, MAX_RUNS);
  saveHistoryList(merged);
  return merged;
}

function escapeXml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function buildGpxString(record) {
  const name = `Moe Run ${new Date(record.startedAt).toLocaleString('vi-VN')}`;
  const startMs = Number(record.startedAt) || Date.now();
  const trkpts = (record.points || [])
    .map((p) => {
      const [lat, lng, tSec, , ele] = p;
      const iso = new Date(startMs + (tSec || 0) * 1000).toISOString();
      const eleTag = Number.isFinite(ele) ? `<ele>${ele}</ele>` : '';
      return `      <trkpt lat="${lat}" lon="${lng}">${eleTag}<time>${iso}</time></trkpt>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Moe Run Offline" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata>
    <name>${escapeXml(name)}</name>
    <time>${new Date(startMs).toISOString()}</time>
  </metadata>
  <trk>
    <name>${escapeXml(name)}</name>
    <trkseg>
${trkpts}
    </trkseg>
  </trk>
</gpx>
`;
}

export function downloadGpx(record) {
  const xml = buildGpxString(record);
  const blob = new Blob([xml], { type: 'application/gpx+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const d = new Date(record.startedAt);
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
  a.href = url;
  a.download = `moe-run-${stamp}.gpx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// --- Garmin TCX v2 Export ---
export function buildTcxString(record) {
  const startMs = Number(record?.startedAt) || Date.now();
  const startIso = new Date(startMs).toISOString();
  const totalSec = ((Number(record?.durationMs) || 0) / 1000).toFixed(1);
  const distM = (Number(record?.distanceM) || 0).toFixed(1);
  const kcal = Math.round(Number(record?.caloriesGross) || 0);
  const pts = Array.isArray(record?.points) ? record.points : [];

  let cumDist = 0;
  const trackpoints = pts
    .map((p, idx) => {
      const [lat, lng, tSec, , ele] = p;
      if (idx > 0) {
        const prev = pts[idx - 1];
        cumDist += haversineMeters(prev[0], prev[1], lat, lng);
      }
      const iso = new Date(startMs + (tSec || 0) * 1000).toISOString();
      const altXml = Number.isFinite(ele) ? `<AltitudeMeters>${ele}</AltitudeMeters>` : '';
      return `          <Trackpoint>
            <Time>${iso}</Time>
            <Position><LatitudeDegrees>${lat}</LatitudeDegrees><LongitudeDegrees>${lng}</LongitudeDegrees></Position>
            ${altXml}<DistanceMeters>${cumDist.toFixed(1)}</DistanceMeters>
          </Trackpoint>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2">
  <Activities>
    <Activity Sport="Running">
      <Id>${startIso}</Id>
      <Lap StartTime="${startIso}">
        <TotalTimeSeconds>${totalSec}</TotalTimeSeconds>
        <DistanceMeters>${distM}</DistanceMeters>
        <Calories>${kcal}</Calories>
        <Intensity>Active</Intensity>
        <TriggerMethod>Manual</TriggerMethod>
        <Track>
${trackpoints}
        </Track>
      </Lap>
      <Notes>${escapeXml(record?.routeName || 'Moe Run Offline')}</Notes>
    </Activity>
  </Activities>
</TrainingCenterDatabase>
`;
}

export function downloadTcx(record) {
  const xml = buildTcxString(record);
  const blob = new Blob([xml], { type: 'application/vnd.garmin.tcx+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const d = new Date(record.startedAt || Date.now());
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
  a.href = url;
  a.download = `moe-run-${stamp}.tcx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// --- RFC 4180 CSV Export (UTF-8 BOM for Excel) ---
function csvCell(val) {
  const s = String(val ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

export function buildHistoryCsv(runs = []) {
  const header = 'Ngay,CungDuong,QuangDuong_km,ThoiGian_s,TocDoTB_kmh,PaceTB_s,Calo_kcal,rTSS,LeoDoc_m,Giay,RPE';
  const rows = (Array.isArray(runs) ? runs : []).map((r) => [
    new Date(r.startedAt || Date.now()).toISOString(),
    r.routeName || 'TP. Nha Trang',
    ((Number(r.distanceM) || 0) / 1000).toFixed(2),
    Math.round((Number(r.durationMs) || 0) / 1000),
    (Number(r.avgSpeedKmh) || 0).toFixed(2),
    Math.round(Number(r.avgPaceSec) || 0),
    Math.round(Number(r.caloriesGross) || 0),
    Math.round(Number(r.rTSS) || 0),
    Math.round(Number(r.elevationGainM) || 0),
    r.shoeName || '',
    r.rpe || '',
  ].map(csvCell).join(','));
  return '\uFEFF' + [header, ...rows].join('\r\n');
}

export function downloadHistoryCsv(runs = []) {
  const csv = buildHistoryCsv(runs);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  a.href = url;
  a.download = `moe-run-history-${stamp}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
