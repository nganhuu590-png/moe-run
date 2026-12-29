import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import {
  OfflineRoadRouter,
  snapTrackGapsToRoads,
  projectPointToSegment,
  computeBearingDeg,
  angularDiffDeg,
  cleanTrackOutliers,
  evaluateTrackPrecision,
} from '../app/router.js';
import {
  runLiveProofSuite,
  analyzeRunDeepDive,
  buildRacePacingPlan,
} from '../app/proof.js';
import { drawRunProfileChart } from '../app/charts.js';
import {
  buildPlannedStreetRoute,
  evaluateLiveNavigation,
  computeTrainingReadiness,
  buildPlannedRouteGpx,
} from '../app/coach.js';
import {
  OFFLINE_SEGMENTS,
  getSegmentsForCity,
  matchRunSegments,
  computeSegmentLeaderboards,
  evaluateLiveSegment,
} from '../app/segments.js';
import {
  haversineMeters,
  filterGpsSample,
  GpsKalmanFilter,
  CadenceMetronome,
  BackgroundKeepAlive,
  buildSilentWavBuffer,
  formatDistance,
  formatDuration,
  formatSpeed,
  formatPace,
  RunTracker,
  hasNativeAndroidGps,
  DEMO_ROUTE_TRAN_PHU,
  DEMO_ROUTE_PHAM_VAN_DONG,
  DEMO_ROUTE_NGUYEN_TAT_THANH,
  DEMO_ROUTE_LE_DUAN,
} from '../app/tracker.js';
import {
  calculateBMI,
  calculateBMR,
  calculateCalories,
  estimateMET,
  calculateVDOT,
  getDanielsZones,
  predictRaceTimes,
  RUNNING_LEVELS,
  RUNNING_METHODS,
  SCIENTIFIC_REFERENCES,
  GITHUB_OPEN_SOURCE_REFS,
  INTERVAL_WORKOUTS,
  ZODIAC_RANKS,
  PHYSIQUE_TIERS,
  ABBREVIATION_GLOSSARY,
  computeZodiacRank,
  computePhysiqueTier,
  computePhysiqueProfile,
  GYM_PROGRAMS,
  GYM_PPL_SPLITS,
  GYM_WARMUP_COOLDOWN,
  GYM_SCIENCE_PILLARS,
  getExercisePhotos,
  estimateOneRepMax,
  calculateHeartRateZones,
  calculateTdeeAndMacros,
  computeWeeklyMuscleVolume,
  getDetailedSessionGuide,
  calculateNutritionAndStrengthTargets,
  computeSuggestedGymLoad,
  recommendGymProgram,
  evaluateIntervalProgress,
  computeActivityStats,
  calculateGradeAdjustedPace,
  computeElevationStats,
  calculateHeatAndFueling,
  evaluateGhostRace,
  computeBestEfforts,
  recommendSpeedForProfile,
  computeFitnessFatigue,
  compareRunSegments,
  computePersonalRecords,
  RUN_GOALS,
  evaluateRunGoal,
} from '../app/science.js';
import {
  VOICE_KEY,
  buildGpxString,
  buildTcxString,
  buildHistoryCsv,
  sanitizeHistoryList,
  seedDemoHistory,
  buildBackupJson,
  parseGpxToRun,
  importRunsFromText,
  loadHistory,
  saveRun,
  loadGoalConfig,
  saveGoalConfig,
  isOnboarded,
  markOnboarded,
  loadGymProgress,
  saveGymProgress,
  recordBodyCheckIn,
  migrateLegacyStorage,
} from '../app/storage.js';
import {
  MUSCLE_LABELS,
  EXERCISE_ANIMS,
  renderMuscleBodyMapSvg,
  GymExercisePlayer,
} from '../app/gym-visual.js';
import { renderRankBadgeSvg, getRankThemeMeta } from '../app/rank-fx.js';
import { renderRunCardCanvas, drawActivityHeatmap } from '../app/charts.js';
import {
  DEFAULT_FIREBASE_CONFIG,
  AUTH_REDIRECT_KEY,
  ADMIN_EMAILS,
  isAdminEmail,
  loadCachedAccess,
  saveCachedAccess,
  clearCachedAccess,
  verifyOrRequestAccess,
  adminListAccessRequests,
  adminSetUserAccess,
  adminDeleteUserAccess,
  adminListInvites,
  adminAddInvite,
  adminDeleteInvite,
  isInAppBrowser,
  getEffectiveFirebaseConfig,
  formatFirebaseAuthError,
  signInLocalAccount,
  loadAccount,
  loadSyncState,
  markPendingSync,
  syncAccountToCloud,
  saveFirebaseConfig,
  setSessionIdToken,
  signOutAccount,
} from '../app/auth-sync.js';
import { normalizeVi, CITIES, detectCityForLatLng } from '../app/map.js';
import {
  PRESET_ROUTES,
  getPresetRoutesForCity,
  colorForGradePct,
  evaluateSlopeGrade,
  estimateStrideMeters,
  TreadmillPedometer,
  parseTempoSpec,
  GymTempoCoach,
  checkRankUpTransition,
  computeWeeklyQuests,
  computeAchievements,
  loadProgressPhotos,
  saveProgressPhoto,
  deleteProgressPhoto,
  parseHeartRateMeasurement,
  classifyHrZone,
  BleHeartRateMonitor,
  loadSosContact,
  saveSosContact,
  buildSosSmsUri,
} from '../app/features.js';
import { pullAccountFromCloud } from '../app/auth-sync.js';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP_DIR = path.join(ROOT_DIR, 'app');

test('haversineMeters calculates Nha Trang demo routes accurately', () => {
  const tp = DEMO_ROUTE_TRAN_PHU;
  const distTp = haversineMeters(tp[0][0], tp[0][1], tp[tp.length - 1][0], tp[tp.length - 1][1]);
  assert.ok(distTp >= 2100 && distTp <= 2700);
  const pvd = DEMO_ROUTE_PHAM_VAN_DONG;
  const distPvd = haversineMeters(pvd[0][0], pvd[0][1], pvd[pvd.length - 1][0], pvd[pvd.length - 1][1]);
  assert.ok(distPvd >= 2700 && distPvd <= 3400);
});

test('filterGpsSample supports cold-lock offline GPS (45m) while blocking bad accuracy/jitter/spikes', () => {
  // Reject accuracy > 50m
  assert.equal(
    filterGpsSample(null, { lat: 12.2388, lng: 109.1967, accuracy: 65, ts: 1000 }).reason,
    'low_accuracy'
  );
  // Accept cold-lock offline GPS (45m)
  const coldLock = { lat: 12.2388, lng: 109.1967, accuracy: 45, ts: 1000 };
  assert.equal(filterGpsSample(null, coldLock).accepted, true);

  const prev = { lat: 12.2388, lng: 109.1967, accuracy: 6, ts: 1000 };
  assert.equal(
    filterGpsSample(prev, { lat: 12.238809, lng: 109.1967, accuracy: 8, speed: 0.1, ts: 3000 }).reason,
    'jitter'
  );
  assert.equal(
    filterGpsSample(prev, { lat: 12.2400, lng: 109.1967, accuracy: 5, ts: 3000 }).reason,
    'spike'
  );
  const valid = filterGpsSample(prev, { lat: 12.23889, lng: 109.1967, accuracy: 5, speed: 3.3, ts: 4000 });
  assert.equal(valid.accepted, true);
  assert.ok(valid.distM > 8 && valid.distM < 12);
});

test('RunTracker tracks pause/resume, calories, splits, rTSS, and GPX', () => {
  let mono = 0;
  let wall = 1700000000000;
  const splitEvents = [];
  const tracker = new RunTracker({
    nowFn: () => mono,
    wallClockFn: () => wall,
    profile: { weightKg: 70, heightCm: 175, age: 28, sex: 'male', thresholdSpeedKmh: 12.0 },
    onSplit: (sp) => splitEvents.push(sp),
  });
  tracker.start();
  tracker.ingestSample({ lat: 12.2388, lng: 109.1967, accuracy: 5, speed: 0, ts: wall });
  for (let i = 1; i <= 10; i++) {
    mono += 10_000; wall += 10_000;
    tracker.ingestSample({ lat: 12.2388 + i * 0.000315, lng: 109.1967, accuracy: 5, speed: 3.5, ts: wall });
  }
  tracker.pause();
  assert.equal(tracker.getSnapshot().elapsedMs, 100_000);
  mono += 30_000; wall += 30_000;
  assert.equal(tracker.getSnapshot().elapsedMs, 100_000);
  tracker.resume();
  for (let i = 11; i <= 30; i++) {
    mono += 10_000; wall += 10_000;
    tracker.ingestSample({ lat: 12.2388 + i * 0.000315, lng: 109.1967, accuracy: 5, speed: 3.5, ts: wall });
  }
  const snap = tracker.getSnapshot();
  assert.equal(snap.elapsedMs, 300_000);
  assert.ok(snap.distanceM >= 1000 && snap.distanceM <= 1120);
  assert.ok(snap.caloriesGross >= 65 && snap.caloriesGross <= 100);
  assert.ok(snap.caloriesNet < snap.caloriesGross);
  assert.equal(snap.splits.length, 1);
  assert.equal(splitEvents.length, 1);
  assert.equal(splitEvents[0].km, 1);
  assert.equal(normalizeVi('Chợ Đầm'), 'cho dam');
  assert.equal(normalizeVi('Đường Trần Phú'), 'duong tran phu');
  const rec = tracker.stop();
  assert.ok(rec.rTSS > 0);
  assert.equal(rec.points[0].length, 4);
  assert.ok(buildGpxString(rec).includes('Moe Run'));
  tracker.destroy();
});

test('ACSM + Mifflin-St Jeor + Compendium 2024 match textbook values', () => {
  const res = calculateCalories({ weightKg: 70, heightCm: 170, age: 26, sex: 'male', distanceKm: 4.825, speedKmh: 9.65 });
  assert.ok(res.grossKcal >= 360 && res.grossKcal <= 390);
  assert.ok(res.netKcal < res.grossKcal && res.netKcal > 300);
  assert.equal(calculateBMR(70, 170, 26, 'male'), 1638);
  assert.equal(calculateBMI(70, 170).bmi, 24.2);
  assert.ok(estimateMET(16.1) >= 14.5);
});

test('Jack Daniels VDOT (1979) calculates 5K 20:00, ordered zones, and 10K prediction', () => {
  const vdot = calculateVDOT(5000, 20);
  assert.ok(vdot >= 48.5 && vdot <= 51.0);
  const zones = getDanielsZones(vdot);
  assert.equal(zones.length, 5);
  for (let i = 1; i < zones.length; i++) assert.ok(zones[i].kmh > zones[i - 1].kmh);
  const p10k = predictRaceTimes(vdot).find((p) => p.label === '10K');
  assert.ok(p10k.minutes >= 40.5 && p10k.minutes <= 43.0);
});

test('Banister CTL/ATL/TSB, Gabbett ACWR, sanitizeHistoryList & 42-day seed work without conflicts', () => {
  // Strip legacy corrupted 109 km/h bug record
  const cleaned = sanitizeHistoryList([
    { id: 'bad', avgSpeedKmh: 109.0, distanceM: 440 },
    { id: 'good', avgSpeedKmh: 11.2, distanceM: 5000 },
  ]);
  assert.equal(cleaned.length, 1);
  assert.equal(cleaned[0].id, 'good');

  // Mock localStorage in Node to test seedDemoHistory()
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  const seeded = seedDemoHistory({ weightKg: 65, heightCm: 170, age: 26, sex: 'male', thresholdSpeedKmh: 11.0 });
  assert.ok(seeded.length >= 16);
  const ff = computeFitnessFatigue(seeded, 11.0, Date.now());
  assert.ok(ff.acwr >= 0.8 && ff.acwr <= 1.35, `Expected optimal Sweet Spot ACWR 0.8–1.35, got ${ff.acwr}`);
  assert.ok(ff.ctl > 5 && ff.atl > 5);
  delete globalThis.localStorage;

  // Spike overload test
  const dayMs = 86400_000;
  const now = Date.now();
  const spike = computeFitnessFatigue([
    { startedAt: now - 3 * dayMs, durationMs: 5400_000, distanceM: 15000, rTSS: 130 },
    { startedAt: now - 2 * dayMs, durationMs: 5400_000, distanceM: 15000, rTSS: 130 },
    { startedAt: now - 1 * dayMs, durationMs: 5400_000, distanceM: 15000, rTSS: 130 },
    { startedAt: now, durationMs: 5400_000, distanceM: 15000, rTSS: 130 },
  ], 11.5, now);
  assert.ok(spike.acwr > 1.5);
  assert.equal(spike.statusKey, 'danger');
});

test('compareRunSegments computes per-km delta and pacing style', () => {
  const cmp = compareRunSegments(
    { avgSpeedKmh: 11.5, splits: [{ km: 1, splitSec: 325, speedKmh: 11.1 }, { km: 2, splitSec: 295, speedKmh: 12.2 }] },
    { avgSpeedKmh: 10.6, splits: [{ km: 1, splitSec: 335, speedKmh: 10.7 }, { km: 2, splitSec: 345, speedKmh: 10.4 }] }
  );
  assert.equal(cmp.rows[0].deltaSec, -10);
  assert.equal(cmp.rows[1].deltaSec, -50);
  assert.equal(cmp.fastestA.km, 2);
  assert.ok(cmp.pacingStyle.includes('Negative Split'));
});

test('6 levels each have concise built-in plan, 3 golden rules, 8 refs, BMI cap', () => {
  assert.equal(RUNNING_LEVELS.length, 6);
  for (const lv of RUNNING_LEVELS) {
    assert.ok(Array.isArray(lv.plan) && lv.plan.length >= 4, `Level ${lv.id} missing concise plan`);
  }
  assert.equal(RUNNING_METHODS.length, 3);
  assert.equal(SCIENTIFIC_REFERENCES.length, 34);
  assert.ok(recommendSpeedForProfile({ weightKg: 98, heightCm: 170, levelId: 'intermediate_10k', goal: 'fatloss' }).easyKmh <= 7.0);
});

test('Full Nha Trang gzipped map: old .json DELETED, .json.gz < 1 MB, all roads/tiers/islands & SW valid', () => {
  assert.equal(formatDistance(2456), '2.46');
  assert.equal(formatDuration(3665_000), '01:01:05');
  assert.equal(formatSpeed(10.54), '10.5');
  assert.equal(formatPace(330), '5:30');

  assert.ok(fs.existsSync(path.join(APP_DIR, 'assets', 'bg-gym.png')), 'Missing bg-gym.png');
  assert.ok(!fs.existsSync(path.join(APP_DIR, 'assets', 'chibi-bg.svg')), 'Old chibi-bg.svg must be deleted');

  // Verify old uncompressed map is deleted and new .json.gz exists & is ultra-compact
  const oldMap = path.join(APP_DIR, 'data', 'nhatrang-map.json');
  const gzMap = path.join(APP_DIR, 'data', 'nhatrang-map.json.gz');
  assert.ok(!fs.existsSync(oldMap), 'Old uncompressed nhatrang-map.json must be deleted');
  const gzStat = fs.statSync(gzMap);
  assert.ok(gzStat.size > 50_000 && gzStat.size < 1024 * 1024, `Unexpected .json.gz size: ${gzStat.size} B`);

  const data = JSON.parse(zlib.gunzipSync(fs.readFileSync(gzMap)).toString('utf8'));
  assert.deepEqual(data.bbox, [109.06, 12.10, 109.32, 12.40]);
  assert.ok(data.roads.length >= 13000, `Expected full city roads >= 13000, got ${data.roads.length}`);
  assert.ok(data.roads.some((r) => r[0] === 6), 'Expected tier 6 alleys/service roads');
  assert.ok(data.islands.length >= 10, `Expected islands >= 10, got ${data.islands.length}`);
  for (const street of ['trần phú', 'phạm văn đồng', 'lê hồng phong', '2 tháng 4', '23 tháng 10', 'võ nguyên giáp', 'nguyễn tất thành']) {
    assert.ok(data.names.some((n) => n.toLowerCase().includes(street)), `Missing street: ${street}`);
  }
  for (const place of ['vĩnh lương', 'phước đồng', 'đảo hòn tre']) {
    assert.ok(data.landmarks.some((l) => l[0].toLowerCase().includes(place)), `Missing landmark: ${place}`);
  }

  const swText = fs.readFileSync(path.join(APP_DIR, 'sw.js'), 'utf8');
  assert.ok(swText.includes('moe-run-offline-v43'), 'Expected SW cache moe-run-offline-v43');
  const match = swText.match(/PRECACHE_ASSETS\s*=\s*\[([\s\S]*?)\];/);
  const items = Array.from(match[1].matchAll(/'([^']+)'/g)).map((m) => m[1]);
  assert.ok(items.includes('./data/nhatrang-map.json.gz'));
  assert.ok(!items.includes('./data/nhatrang-map.json'));
  assert.ok(items.includes('./assets/bg-gym.png'));
  for (const rel of items) {
    const full = path.resolve(APP_DIR, rel === './' ? './index.html' : rel);
    assert.ok(fs.existsSync(full), `Missing precache asset: ${rel}`);
  }
});

test('Crash recovery (serialize/restore) and Auto-Pause work cleanly', () => {
  let mono = 0;
  let wall = 1700001000000;
  const t1 = new RunTracker({
    nowFn: () => mono,
    wallClockFn: () => wall,
    autoPause: true,
    autoPauseDelayMs: 10_000,
  });
  t1.start();
  t1.ingestSample({ lat: 12.2388, lng: 109.1967, accuracy: 5, speed: 3.0, ts: wall });
  mono += 5_000; wall += 5_000;
  t1.ingestSample({ lat: 12.2390, lng: 109.1967, accuracy: 5, speed: 3.0, ts: wall });
  assert.equal(t1.state, 'running');

  // Stationary for 11 seconds triggers auto-pause
  mono += 11_000; wall += 11_000;
  assert.equal(t1.checkAutoPause(), true);
  assert.equal(t1.state, 'paused');
  assert.equal(t1.autoPaused, true);

  // Moving again triggers auto-resume
  mono += 4_000; wall += 4_000;
  t1.handleRawPosition({ coords: { latitude: 12.2392, longitude: 109.1967, accuracy: 5, speed: 2.8 }, timestamp: wall });
  assert.equal(t1.state, 'running');
  assert.equal(t1.autoPaused, false);

  // Serialize mid-run & restore into a fresh tracker after simulated crash/reload
  const saved = t1.serializeState();
  assert.ok(saved && saved.distanceM > 30 && saved.points.length >= 2);
  t1.destroy();

  const t2 = new RunTracker({ nowFn: () => mono, wallClockFn: () => wall });
  assert.equal(t2.restoreState(saved), true);
  assert.equal(t2.state, 'paused');
  assert.equal(t2.getSnapshot().recovered, true);
  assert.equal(Math.round(t2.distanceM), Math.round(saved.distanceM));
  assert.equal(t2.points.length, saved.points.length);
  t2.resume();
  assert.equal(t2.getSnapshot().recovered, false);
  t2.destroy();

  // Demo run resume after reload must NOT jump lastAccepted.ts to wall clock
  const td1 = new RunTracker({ nowFn: () => mono, wallClockFn: () => wall });
  td1.setDemoMode(true);
  td1.start();
  const demoBaseTs = td1.lastAccepted.ts;
  td1.pause();
  const demoSaved = td1.serializeState();
  td1.destroy();

  wall += 600_000;
  const td2 = new RunTracker({ nowFn: () => mono, wallClockFn: () => wall });
  assert.equal(td2.restoreState(demoSaved), true);
  assert.equal(td2.getSnapshot().recovered, true);
  td2.resume();
  assert.equal(td2.lastAccepted.ts, demoBaseTs);
  td2.destroy();
});

test('Personal Records (PR), JSON Backup/Restore, and GPX Import work offline', () => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  const seeded = seedDemoHistory({ weightKg: 68, heightCm: 172, age: 27, sex: 'male', thresholdSpeedKmh: 11.5 });
  const pr = computePersonalRecords(seeded);
  assert.ok(pr.longestDistM >= 4000);
  assert.ok(pr.fastestAvgKmh >= 9.5);
  assert.ok(pr.bestKmSec !== null && pr.bestKmPace !== '--:--');
  assert.ok(pr.maxCalories > 150);

  // Export full backup JSON, wipe storage, and restore
  const backupJson = buildBackupJson();
  const sampleGpx = buildGpxString(seeded[0]);
  store.clear();
  assert.equal(loadHistory().length, 0);

  const restored = importRunsFromText(backupJson, 'moe-run-backup.json');
  assert.equal(restored.added, seeded.length);
  assert.equal(loadHistory().length, seeded.length);

  // Parse and import a GPX track cleanly
  const parsedGpx = parseGpxToRun(sampleGpx, 'tran-phu.gpx');
  assert.ok(parsedGpx && parsedGpx.distanceM >= 3500 && parsedGpx.splits.length >= 3);
  const gpxRes = importRunsFromText(sampleGpx, 'tran-phu.gpx');
  assert.equal(gpxRes.added, 1);

  // Unified VOICE_KEY & self-closing <trkpt .../> support
  assert.equal(VOICE_KEY, 'moe_run_voice_v1');
  const selfClosingGpx = `<?xml version="1.0"?><gpx><trk><name>Self Close</name><trkseg>
    <trkpt lat="12.23880" lon="109.19670"/>
    <trkpt lon="109.19670" lat="12.23889"/>
    <trkpt lat="12.23898" lon="109.19670"/>
  </trkseg></trk></gpx>`;
  const parsedSelfClosing = parseGpxToRun(selfClosingGpx, 'sc.gpx');
  assert.ok(parsedSelfClosing && parsedSelfClosing.distanceM >= 15 && parsedSelfClosing.distanceM <= 30 && parsedSelfClosing.points.length === 3);

  delete globalThis.localStorage;
});

test('Target Goal, Live Pacer, 50%/100% milestones, goal persistence & Run Card renderer work offline', () => {
  assert.equal(RUN_GOALS.length, 6);
  const scienceSrc = fs.readFileSync(path.join(APP_DIR, 'science.js'), 'utf8');
  assert.ok(!scienceSrc.includes('export const TRAINING_PLANS'), 'Unused TRAINING_PLANS dead code must be deleted');

  // Evaluate distance goal + pacer delta
  const g1 = evaluateRunGoal({
    goalId: '5k',
    pacerMode: 'tempo',
    distanceM: 2500,
    elapsedMs: 840_000,
    currentSpeedKmh: 10.6,
    easyKmh: 8.4,
    tempoKmh: 9.8,
  });
  assert.equal(g1.pct, 50);
  assert.equal(g1.reachedHalf, true);
  assert.equal(g1.reachedDone, false);
  assert.equal(g1.pacerStatus, 'ahead');
  assert.ok(g1.paceDeltaSec < -5 && g1.etaSec > 700);

  // Tracker triggers 50% and 100% goal milestones once & preserves goal across crash recovery
  let mono = 0;
  let wall = 1700002000000;
  const milestones = [];
  const t = new RunTracker({
    nowFn: () => mono,
    wallClockFn: () => wall,
    goalConfig: { goalId: '3k', pacerMode: 'easy' },
    onGoalMilestone: (ev) => milestones.push(ev.milestone),
  });
  t.start();
  t.ingestSample({ lat: 12.2388, lng: 109.1967, accuracy: 5, speed: 3.5, ts: wall });
  // Step 1.6 km (> 50% of 3K)
  for (let i = 1; i <= 16; i++) {
    mono += 30_000; wall += 30_000;
    t.ingestSample({ lat: 12.2388 + i * 0.0009, lng: 109.1967, accuracy: 5, speed: 3.3, ts: wall });
  }
  assert.deepEqual(milestones, ['half']);

  // Crash recovery preserves goalConfig & already-announced 50% flag
  const saved = t.serializeState();
  t.destroy();
  const tRec = new RunTracker({
    nowFn: () => mono,
    wallClockFn: () => wall,
    onGoalMilestone: (ev) => milestones.push(ev.milestone),
  });
  assert.equal(tRec.restoreState(saved), true);
  assert.equal(tRec.goalConfig.goalId, '3k');
  tRec.resume();
  // Step another 1.6 km (> 100% of 3K)
  for (let i = 17; i <= 32; i++) {
    mono += 30_000; wall += 30_000;
    tRec.ingestSample({ lat: 12.2388 + i * 0.0009, lng: 109.1967, accuracy: 5, speed: 3.3, ts: wall });
  }
  assert.deepEqual(milestones, ['half', 'done']);
  tRec.destroy();

  // Goal persistence in localStorage
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  saveGoalConfig({ goalId: '10k', pacerMode: 'tempo' });
  assert.deepEqual(loadGoalConfig(), { goalId: '10k', pacerMode: 'tempo' });
  delete globalThis.localStorage;

  // Verify Run Card canvas renderer executes cleanly with a mock 2D context
  const calls = [];
  const mockCtx = {
    createRadialGradient: () => ({ addColorStop() {} }),
    fillRect() { calls.push('fillRect'); },
    beginPath() {}, moveTo() {}, lineTo() {}, closePath() {},
    stroke() { calls.push('stroke'); }, fill() {}, arc() {},
    roundRect() {}, save() {}, restore() {},
    fillText(txt) { calls.push(`text:${txt}`); },
    measureText: (s) => ({ width: String(s).length * 20 }),
  };
  const mockCanvas = { width: 0, height: 0, getContext: () => mockCtx };
  const out = renderRunCardCanvas({
    routeName: 'Trần Phú',
    startedAt: wall,
    distanceM: 5120,
    durationMs: 1620_000,
    avgSpeedKmh: 11.4,
    avgPaceSec: 316,
    caloriesGross: 375,
    rTSS: 48,
    splits: [{ km: 1, splitSec: 310 }],
    points: [[12.2388, 109.1967, 0, 3.1], [12.2488, 109.1967, 310, 3.3]],
  }, mockCanvas);
  assert.equal(out.width, 1080);
  assert.equal(out.height, 1350);
  assert.ok(calls.includes('text:5.12'));
});

test('GpsKalmanFilter smooths urban zig-zag noise and resets after long gap', () => {
  const kf = new GpsKalmanFilter({ qMps: 3.0, maxGapSec: 15 });
  const baseLat = 12.2400;
  const baseLng = 109.1965;
  let ts = 1000;
  const rawSamples = [];
  const smoothSamples = [];
  for (let i = 0; i < 10; i++) {
    const rawLat = baseLat + i * 0.00009;
    const rawLng = baseLng + (i % 2 === 0 ? 0.00012 : -0.00012);
    rawSamples.push([rawLat, rawLng]);
    const sm = kf.update(rawLat, rawLng, 15, ts);
    smoothSamples.push([sm.lat, sm.lng]);
    ts += 3000;
  }
  const rawLngJitter = rawSamples.reduce((s, p, i) => i ? s + Math.abs(p[1] - rawSamples[i - 1][1]) : 0, 0);
  const smoothLngJitter = smoothSamples.reduce((s, p, i) => i ? s + Math.abs(p[1] - smoothSamples[i - 1][1]) : 0, 0);
  assert.ok(smoothLngJitter < rawLngJitter * 0.7, `Expected Kalman to smooth zig-zag: ${smoothLngJitter} vs ${rawLngJitter}`);

  // Reset after > 15s gap jumps cleanly to the new position
  const jumped = kf.update(12.2500, 109.2050, 8, ts + 20_000);
  assert.equal(jumped.lat, 12.2500);
  assert.equal(jumped.lng, 109.2050);
});

test('Interval Coach (time & distance), phase callbacks & crash recovery work offline', () => {
  assert.equal(GITHUB_OPEN_SOURCE_REFS.length, 20);
  assert.equal(INTERVAL_WORKOUTS.length, 3);

  const wWork = evaluateIntervalProgress('hiit_1m', 30_000, 0);
  assert.equal(wWork.active, true);
  assert.equal(wWork.phase, 'work');
  assert.equal(wWork.round, 1);
  assert.equal(wWork.remaining, 30_000);

  const wRest = evaluateIntervalProgress('hiit_1m', 75_000, 0);
  assert.equal(wRest.phase, 'rest');
  assert.equal(wRest.round, 1);
  assert.equal(wRest.remaining, 45_000);

  const wDone = evaluateIntervalProgress('int_400', 0, 3500);
  assert.equal(wDone.phase, 'done');
  assert.equal(wDone.pct, 100);

  // Tracker triggers onIntervalPhase on work -> rest transition and preserves across crash recovery
  let mono = 0;
  let wall = 1700003000000;
  const phases = [];
  const t = new RunTracker({
    nowFn: () => mono,
    wallClockFn: () => wall,
    intervalId: 'hiit_1m',
    useKalman: false,
    onIntervalPhase: (ev) => phases.push(ev.phaseKey),
  });
  t.start();
  assert.deepEqual(phases, ['r1_work']);
  mono += 65_000; wall += 65_000;
  t.ingestSample({ lat: 12.2388, lng: 109.1967, accuracy: 5, speed: 3.0, ts: wall });
  assert.deepEqual(phases, ['r1_work', 'r1_rest']);

  const saved = t.serializeState();
  t.destroy();
  const t2 = new RunTracker({
    nowFn: () => mono,
    wallClockFn: () => wall,
    onIntervalPhase: (ev) => phases.push(ev.phaseKey),
  });
  assert.equal(t2.restoreState(saved), true);
  assert.equal(t2.intervalId, 'hiit_1m');
  t2.resume();
  mono += 60_000; wall += 60_000;
  t2.ingestSample({ lat: 12.2392, lng: 109.1967, accuracy: 5, speed: 3.0, ts: wall });
  assert.deepEqual(phases, ['r1_work', 'r1_rest', 'r2_work']);
  t2.destroy();
});

test('Activity heatmap (16 weeks), Streaks, Eddington Number & canvas renderer work offline', () => {
  const now = new Date(2026, 11, 26, 12, 0, 0).getTime();
  const dayMs = 86400_000;
  const runs = [
    { startedAt: now - 0 * dayMs, distanceM: 5200 },
    { startedAt: now - 1 * dayMs, distanceM: 6100 },
    { startedAt: now - 2 * dayMs, distanceM: 4300 },
    { startedAt: now - 3 * dayMs, distanceM: 7500 },
    { startedAt: now - 4 * dayMs, distanceM: 5000 },
    { startedAt: now - 10 * dayMs, distanceM: 3200 },
    { startedAt: now - 11 * dayMs, distanceM: 2800 },
  ];
  const st = computeActivityStats(runs, now, 16);
  assert.equal(st.cells.length, 112);
  assert.equal(st.currentStreak, 5);
  assert.equal(st.longestStreak, 5);
  assert.equal(st.eddingtonKm, 4); // 5 days >= 4km, only 4 days >= 5km -> E4
  assert.equal(st.nextTarget, 5);
  assert.equal(st.nextTargetDaysNeeded, 1);

  const calls = [];
  const mockCtx = {
    setTransform() {}, fillRect() { calls.push('rect'); },
    beginPath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {}, closePath() {},
    roundRect() {}, fill() { calls.push('fill'); },
    fillText() {}, measureText: () => ({ width: 24 }),
  };
  const mockCanvas = { width: 0, height: 0, clientWidth: 340, clientHeight: 118, getBoundingClientRect: () => ({ width: 340, height: 118 }), getContext: () => mockCtx };
  drawActivityHeatmap(mockCanvas, st, 'dark');
  assert.ok(calls.length > 100);
});

test('v20 Shoe tracker removed cleanly, legacy key purged & HTML/JS ID integrity', () => {
  const store = new Map([['moe_run_shoes_v1', '[{"id":"old"}]']]);
  globalThis.localStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  migrateLegacyStorage();
  assert.equal(store.has('moe_run_shoes_v1'), false, 'Legacy shoe key must be purged');
  const backup = JSON.parse(buildBackupJson());
  assert.equal(Object.prototype.hasOwnProperty.call(backup, 'shoes'), false, 'Backup must not include shoes');
  delete globalThis.localStorage;

  // Verify no shoe UI remains in index.html
  const html = fs.readFileSync(path.join(APP_DIR, 'index.html'), 'utf8');
  assert.ok(!html.includes('GIÀY CHẠY BỘ'), 'Shoe card must be removed from index.html');
  assert.ok(!html.includes('inp-stop-shoe'), 'Shoe select must be removed from stop dialog');

  // Verify every $('...') DOM reference in app.js exists in index.html
  const appJs = fs.readFileSync(path.join(APP_DIR, 'app.js'), 'utf8');
  const htmlIds = new Set(Array.from(html.matchAll(/\bid="([^"]+)"/g)).map((m) => m[1]));
  const refIds = Array.from(appJs.matchAll(/\$\('([^']+)'\)/g)).map((m) => m[1]);
  const missing = refIds.filter((id) => !htmlIds.has(id));
  assert.deepEqual(missing, [], `Missing DOM IDs in index.html: ${missing.join(', ')}`);
});

test('v11 Minetti GAP, elevation hysteresis, Heat/Fueling, Ghost, Best Efforts, TCX/CSV & Metronome', () => {
  // 1. Minetti (2002) GAP
  const flat = calculateGradeAdjustedPace(10.0, 0);
  const uphill = calculateGradeAdjustedPace(10.0, 0.08);
  const downhill = calculateGradeAdjustedPace(10.0, -0.08);
  assert.equal(flat.gapKmh, 10.0);
  assert.ok(uphill.gapKmh > 12.0, `Expected uphill GAP > 12.0, got ${uphill.gapKmh}`);
  assert.ok(downhill.gapKmh < 9.5, `Expected downhill GAP < 9.5, got ${downhill.gapKmh}`);

  // 2. Elevation hysteresis deadband 3m
  const eleRes = computeElevationStats([
    [12.24, 109.19, 0, 3, 10],
    [12.241, 109.19, 30, 3, 11.5], // noise < 3m ignored
    [12.242, 109.19, 60, 3, 10.2], // noise ignored
    [12.243, 109.19, 90, 3, 18.0], // +8m ascent
    [12.244, 109.19, 120, 3, 13.0], // -5m descent
  ]);
  assert.equal(eleRes.hasElevation, true);
  assert.equal(eleRes.ascentM, 8);
  assert.equal(eleRes.descentM, 5);

  // 3. Heat & Fueling (Sawka et al./ACSM 2007: 400-800 mL/h, 600 mg Na/L; Jeukendrup 2014: 0/30/60/90 g/h)
  const hot = calculateHeatAndFueling({ tempC: 33, humidityPct: 80, baseSpeedKmh: 10, distanceKm: 21.1, weightKg: 68 });
  assert.ok(hot.slowdownPct >= 6, `Expected slowdown >= 6%, got ${hot.slowdownPct}`);
  assert.ok(hot.adjustedSpeedKmh < 9.6 && hot.waterMlPerHr >= 400 && hot.waterMlPerHr <= 800 && hot.gelsCount >= 2);
  assert.equal(hot.carbsGPerHr, 60);
  const ultra = calculateHeatAndFueling({ tempC: 30, humidityPct: 75, baseSpeedKmh: 10, distanceKm: 35, weightKg: 68 });
  assert.equal(ultra.carbsGPerHr, 90);
  assert.equal(ultra.sodiumMgPerHr, Math.round((ultra.waterMlPerHr / 1000) * 600));
  const cool = calculateHeatAndFueling({ tempC: 14, humidityPct: 50, baseSpeedKmh: 10, distanceKm: 5, weightKg: 68 });
  assert.equal(cool.slowdownPct, 0);
  assert.equal(cool.carbsGPerHr, 0);
  assert.equal(cool.gelsCount, 0);

  // 4. Ghost Racer interpolation
  const ghost = {
    routeName: 'Trần Phú Ghost',
    distanceM: 1000,
    durationMs: 300_000,
    points: [
      [12.2400, 109.1965, 0, 3.33],
      [12.2490, 109.1965, 300, 3.33],
    ],
  };
  const gAhead = evaluateGhostRace(ghost, 150_000, 560);
  assert.equal(gAhead.active, true);
  assert.equal(gAhead.status, 'ahead');
  assert.ok(gAhead.deltaM >= 50 && gAhead.lat > 12.244 && gAhead.lat < 12.245);
  const gBehind = evaluateGhostRace(ghost, 150_000, 440);
  assert.equal(gBehind.status, 'behind');
  assert.ok(gBehind.deltaM <= -50);

  // 5. Best Efforts sliding window finds fast 400m & 1K segment inside longer run
  const trackPts = [];
  let tSec = 0;
  for (let i = 0; i <= 20; i++) {
    // Each step ~100m (0.0009 deg lat), fast middle 10 steps (22s/100m -> 16.4 km/h) vs slow edges (36s/100m)
    if (i > 0) tSec += i >= 6 && i <= 15 ? 22 : 36;
    trackPts.push([12.2400 + i * 0.0009, 109.1965, tSec, 3.2]);
  }
  const efforts = computeBestEfforts([{ id: 'r1', distanceM: 2000, avgSpeedKmh: 12, points: trackPts }]);
  const eff400 = efforts.find((e) => e.id === '400m');
  const eff1k = efforts.find((e) => e.id === '1k');
  assert.ok(eff400.bestSec > 80 && eff400.bestSec < 100, `Unexpected 400m bestSec: ${eff400.bestSec}`);
  assert.ok(eff1k.bestSec > 210 && eff1k.bestSec < 235, `Unexpected 1K bestSec: ${eff1k.bestSec}`);

  // 6. GPX <ele> round-trip, TCX XML & CSV UTF-8 BOM + quoting
  const eleGpx = `<?xml version="1.0"?><gpx><trk><name>Hill, NT</name><trkseg>
    <trkpt lat="12.2400" lon="109.1965"><ele>12.5</ele><time>2026-12-26T00:00:00Z</time></trkpt>
    <trkpt lat="12.2420" lon="109.1965"><ele>20.5</ele><time>2026-12-26T00:01:00Z</time></trkpt>
  </trkseg></trk></gpx>`;
  const parsed = parseGpxToRun(eleGpx, 'hill.gpx');
  assert.equal(parsed.points[0].length, 5);
  assert.equal(parsed.elevationGainM, 8);
  assert.ok(parsed.gapKmh > parsed.avgSpeedKmh);
  assert.ok(buildGpxString(parsed).includes('<ele>12.5</ele>'));
  const tcx = buildTcxString(parsed);
  assert.ok(tcx.includes('<TrainingCenterDatabase') && tcx.includes('<AltitudeMeters>12.5</AltitudeMeters>'));
  const csv = buildHistoryCsv([{ ...parsed, rpe: 7 }]);
  assert.ok(csv.startsWith('\uFEFF') && csv.includes('"Hill, NT"') && !csv.includes(',Giay,'));

  // 7. CadenceMetronome safe clamping & no-op start in Node
  const metro = new CadenceMetronome({ bpm: 250 });
  assert.equal(metro.bpm, 210);
  assert.equal(metro.start(), false);
  metro.setBpm(100);
  assert.equal(metro.bpm, 140);
  metro.setBpm(0);
  assert.equal(metro.bpm, 0);
  metro.destroy();
});

test('v13 Alley GPS endurance: stays running during weak signal/timeouts & reconnects smoothly', () => {
  let mono = 0;
  let wall = 1700004000000;
  const statuses = [];
  const t = new RunTracker({
    nowFn: () => mono,
    wallClockFn: () => wall,
    autoPause: true,
    autoPauseDelayMs: 10_000,
    onStatus: (s) => statuses.push(s),
  });
  t.start();
  // Open road: good GPS lock
  t.handleRawPosition({ coords: { latitude: 12.2400, longitude: 109.1965, accuracy: 6, speed: 3.0 }, timestamp: wall });
  assert.equal(t.weakSignal, false);

  // Enter narrow alley for 25s with poor accuracy (75-95m) & GPS timeout error (code 3)
  mono += 12_000; wall += 12_000;
  t.handleRawPosition({ coords: { latitude: 12.2402, longitude: 109.1968, accuracy: 85, speed: 2.5 }, timestamp: wall });
  assert.equal(t.weakSignal, true);
  assert.equal(t.checkAutoPause(), false, 'Must NOT auto-pause while GPS is weak in an alley');
  assert.equal(t.state, 'running');

  mono += 13_000; wall += 13_000;
  t.handleGpsError({ code: 3 });
  assert.equal(t.weakSignal, true);
  assert.equal(t.state, 'running');
  assert.equal(t.checkAutoPause(), false, 'Must NOT auto-pause on GPS timeout error');
  assert.ok(statuses.some((s) => s.message && s.message.toLowerCase().includes('hẻm')));

  // Exit alley back into open sky: accuracy recovers & distance continues smoothly
  mono += 10_000; wall += 10_000;
  t.handleRawPosition({ coords: { latitude: 12.2409, longitude: 109.1965, accuracy: 7, speed: 3.1 }, timestamp: wall });
  assert.equal(t.weakSignal, false);
  assert.equal(t.gpsError, null);
  assert.equal(t.state, 'running');
  assert.ok(t.distanceM >= 50 && t.distanceM <= 150, `Expected smooth alley exit distance, got ${t.distanceM}`);
  t.destroy();
});

test('v13 100% Offline integrity: zero external fetches, full SW precache & alley search index', () => {
  const walk = (d) =>
    fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]
    );
  const allFiles = walk(APP_DIR);

  // Zero external HTTP/HTTPS URLs (except GPX/TCX XML namespaces in storage.js and lazy Firebase Auth/Firestore in auth-sync.js)
  const allowedStaticUrls = new Set([
    'http://www.topografix.com/GPX/1/1',
    'http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2',
    'https://www.gstatic.com/firebasejs/11.0.2',
    'https://firestore.googleapis.com/v1/projects',
  ]);
  for (const f of allFiles) {
    if (!/\.(html|css|js|webmanifest)$/i.test(f)) continue;
    const txt = fs.readFileSync(f, 'utf8');
    const urls = txt.match(/https?:\/\/[a-zA-Z0-9._~:\/?#\[\]@!$&()*+,;=%-]+/g) || [];
    for (const u of urls) {
      assert.ok(allowedStaticUrls.has(u), `Unexpected external URL ${u} in ${path.basename(f)}`);
    }
  }

  // Every app file (except sw.js) is listed in PRECACHE_ASSETS & SW supports lie-fi timeout + ignoreSearch
  const swText = fs.readFileSync(path.join(APP_DIR, 'sw.js'), 'utf8');
  assert.ok(swText.includes('AbortController'), 'SW must use AbortController timeout against lie-fi');
  assert.ok(swText.includes('ignoreSearch: true'), 'SW must use ignoreSearch: true for offline cache match');
  const match = swText.match(/PRECACHE_ASSETS\s*=\s*\[([\s\S]*?)\];/);
  const precacheSet = new Set(Array.from(match[1].matchAll(/'([^']+)'/g)).map((m) => m[1]));
  for (const f of allFiles) {
    const rel = './' + path.relative(APP_DIR, f).replaceAll('\\', '/');
    if (rel === './sw.js') continue;
    assert.ok(precacheSet.has(rel), `File ${rel} is missing from SW PRECACHE_ASSETS`);
  }

  // Alley (hẻm) data & map.js tier 0..6 indexing
  const mapSrc = fs.readFileSync(path.join(APP_DIR, 'map.js'), 'utf8');
  assert.ok(mapSrc.includes('t <= 6'), 'map.js must index alleys up to tier 6 for offline search');
  assert.ok(mapSrc.includes('maxLabelTier = this.zoom >= 16.4 ? 6'), 'map.js must render alley labels when zoomed in');
  const data = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(APP_DIR, 'data', 'nhatrang-map.json.gz'))).toString('utf8'));
  const hemCount = data.names.filter((n) => /hẻm|hem|ngõ|ngo/i.test(n)).length;
  assert.ok(hemCount >= 100, `Expected >= 100 alley names in map, got ${hemCount}`);
});

test('v14 iOS sleep-proof wall-clock, wake-up GPS grace window & BackgroundKeepAlive WAV', () => {
  // 1. Silent PCM WAV header validity (zero external audio files)
  const wav = buildSilentWavBuffer(8000, 1);
  assert.equal(wav.byteLength, 44 + 8000);
  const tag = String.fromCharCode(...new Uint8Array(wav, 0, 4));
  const fmt = String.fromCharCode(...new Uint8Array(wav, 8, 4));
  assert.equal(tag, 'RIFF');
  assert.equal(fmt, 'WAVE');
  assert.equal(new Uint8Array(wav, 44)[0], 128);

  const ka = new BackgroundKeepAlive({ enabled: true });
  assert.equal(ka.start(), false); // Safe no-op in Node.js
  ka.stop();
  ka.destroy();

  // 2. Simulate iPhone screen sleep: monotonic timer freezes while wall clock advances 120s
  let mono = 0;
  let wall = 1700005000000;
  const t = new RunTracker({
    nowFn: () => mono,
    wallClockFn: () => wall,
    autoPause: true,
    autoPauseDelayMs: 10_000,
  });
  t.start();
  t.handleRawPosition({ coords: { latitude: 12.2400, longitude: 109.1965, accuracy: 6, speed: 3.0 }, timestamp: wall });

  // Screen sleeps for 120s (mono stays 0, wall advances +120_000)
  wall += 120_000;
  t.updateElapsed();
  assert.equal(t.elapsedMs, 120_000, 'Must preserve exact elapsed time via wall clock when iOS freezes performance.now()');

  // Wake up from background -> 12s grace window prevents erroneous auto-pause
  assert.equal(t.onWakeFromBackground(), true);
  assert.equal(t.checkAutoPause(), false, 'Must NOT auto-pause during wake-up grace window');

  // GPS delivers new position ~330m away after 120s sleep -> smooth accepted distance (no spike)
  t.handleRawPosition({ coords: { latitude: 12.2430, longitude: 109.1965, accuracy: 8, speed: 2.9 }, timestamp: wall });
  assert.ok(t.distanceM >= 250 && t.distanceM <= 400, `Expected smooth wake-up distance, got ${t.distanceM}`);
  assert.equal(t.state, 'running');
  t.destroy();
});

test('v15 Buon Ma Thuot offline map, city auto-detection & demo routes', () => {
  const bmtGz = path.join(APP_DIR, 'data', 'bmt-map.json.gz');
  const stat = fs.statSync(bmtGz);
  assert.ok(stat.size > 50_000 && stat.size < 1024 * 1024, `Unexpected bmt-map.json.gz size: ${stat.size} B`);

  const data = JSON.parse(zlib.gunzipSync(fs.readFileSync(bmtGz)).toString('utf8'));
  assert.deepEqual(data.bbox, [107.92, 12.56, 108.18, 12.80]);
  assert.ok(data.roads.length >= 5000, `Expected >= 5000 BMT roads, got ${data.roads.length}`);
  assert.ok(data.roads.some((r) => r[0] === 6), 'Expected tier 6 alleys in BMT');
  for (const street of ['nguyễn tất thành', 'lê duẩn', 'phan chu trinh', 'lý thường kiệt', 'lê hồng phong']) {
    assert.ok(data.names.some((n) => n.toLowerCase().includes(street)), `Missing BMT street: ${street}`);
  }
  for (const lm of ['ngã sáu buôn ma thuột', 'hồ ea kao', 'sân bay buôn ma thuột']) {
    assert.ok(data.landmarks.some((l) => l[0].toLowerCase().includes(lm)), `Missing BMT landmark: ${lm}`);
  }

  // City auto-detection
  assert.equal(detectCityForLatLng(12.245, 109.194), 'nhatrang');
  assert.equal(detectCityForLatLng(12.6797, 108.0447), 'bmt');
  assert.equal(detectCityForLatLng(21.0285, 105.8542), null);
  assert.ok(CITIES.nhatrang && CITIES.bmt);

  // BMT demo routes length check
  const ntt = DEMO_ROUTE_NGUYEN_TAT_THANH;
  const ld = DEMO_ROUTE_LE_DUAN;
  const nttDist = haversineMeters(ntt[0][0], ntt[0][1], ntt[ntt.length - 1][0], ntt[ntt.length - 1][1]);
  const ldDist = haversineMeters(ld[0][0], ld[0][1], ld[ld.length - 1][0], ld[ld.length - 1][1]);
  assert.ok(nttDist >= 1500 && nttDist <= 4000, `Unexpected NTT BMT dist: ${nttDist}`);
  assert.ok(ldDist >= 2500 && ldDist <= 5000, `Unexpected Le Duan BMT dist: ${ldDist}`);

  // Both maps precached in sw.js & no stale single-city hardcode in app.js
  const swText = fs.readFileSync(path.join(APP_DIR, 'sw.js'), 'utf8');
  assert.ok(swText.includes('./data/nhatrang-map.json.gz'));
  assert.ok(swText.includes('./data/bmt-map.json.gz'));
  const appJs = fs.readFileSync(path.join(APP_DIR, 'app.js'), 'utf8');
  assert.ok(!appJs.includes('Không tìm thấy trong Nha Trang'), 'Search empty message must be city-aware');
  assert.ok(!appJs.includes('vị trí offline tại Nha Trang'), 'Idle status note must be city-aware');
});

test('v18 Difficulty levels, 12-Zodiac Rank (Dragon max) & offline-first cloud sync queue', async () => {
  // 1. 6 Difficulty levels metadata
  assert.equal(RUNNING_LEVELS.length, 6);
  for (let i = 0; i < RUNNING_LEVELS.length; i++) {
    const lv = RUNNING_LEVELS[i];
    assert.ok(lv.difficulty && lv.shortDiff && lv.requirement);
    assert.equal(lv.stars, i + 1);
  }

  // 2. 12 Zodiac Ranks strictly ascending, Dragon (#12) hardest
  assert.equal(ZODIAC_RANKS.length, 12);
  assert.equal(ZODIAC_RANKS[0].name, 'Tý · Chuột');
  assert.equal(ZODIAC_RANKS[0].minKm, 0);
  assert.equal(ZODIAC_RANKS[11].name, 'Thìn · RỒNG');
  assert.equal(ZODIAC_RANKS[11].emoji, '🐉');
  assert.equal(ZODIAC_RANKS[11].minKm, 5000);
  assert.equal(ZODIAC_RANKS[11].minHours, 400);
  for (let i = 1; i < ZODIAC_RANKS.length; i++) {
    assert.ok(ZODIAC_RANKS[i].minKm > ZODIAC_RANKS[i - 1].minKm);
    assert.ok(ZODIAC_RANKS[i].minHours > ZODIAC_RANKS[i - 1].minHours);
  }

  // Blocked by hours when km alone is huge (5500 km but only 100h -> capped by hours at Snake #8, NOT Dragon!)
  const blocked = computeZodiacRank([{ distanceM: 5_500_000, durationMs: 100 * 3600_000, avgSpeedKmh: 12 }]);
  assert.equal(blocked.rank.tier, 8);
  assert.equal(blocked.rank.name, 'Tỵ · Rắn');

  // Meets both 5200 km AND 420h -> Dragon #12 max
  const dragon = computeZodiacRank([{ distanceM: 5_200_000, durationMs: 420 * 3600_000, avgSpeedKmh: 12.4 }]);
  assert.equal(dragon.rank.tier, 12);
  assert.equal(dragon.rank.name, 'Thìn · RỒNG');
  assert.equal(dragon.nextRank, null);
  assert.equal(dragon.overallPct, 100);

  // Cheating / corrupted speed record (> 40 km/h) ignored
  const antiCheat = computeZodiacRank([{ distanceM: 10_000_000, durationMs: 500 * 3600_000, avgSpeedKmh: 99 }]);
  assert.equal(antiCheat.rank.tier, 1);
  assert.equal(antiCheat.totalKm, 0);

  // 3. Offline-first account & sync queue (mock localStorage + Firestore REST fetch)
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };

  const localAcc = signInLocalAccount({ displayName: 'Moe Runner', email: 'moe@test.com' });
  assert.equal(loadAccount().displayName, 'Moe Runner');
  markPendingSync();
  assert.equal(loadSyncState().pendingCount, 1);

  const localRes = await syncAccountToCloud({ account: localAcc, runs: [], rankInfo: dragon });
  assert.equal(localRes.ok, false);
  assert.equal(localRes.status, 'local_only');
  assert.equal(loadSyncState().pendingCount, 1);

  // Simulate Google login + Firebase config + successful Firestore REST sync
  saveFirebaseConfig({ apiKey: 'test-key', authDomain: 'test.firebaseapp.com', projectId: 'moe-run-test' });
  setSessionIdToken('fake-jwt-token');
  const calls = [];
  const fakeFetch = async (url, opts) => {
    calls.push({ url, method: opts.method });
    return { ok: true, status: 200, json: async () => ({}) };
  };
  const syncRes = await syncAccountToCloud({
    account: { ...localAcc, provider: 'google' },
    profile: { levelId: 'competitive_fm', weightKg: 65, heightCm: 172 },
    plan: {},
    gymState: { programId: 'power', completed: { power: { p1: true } }, sessionsCount: 2 },
    runs: [],
    physiqueInfo: { ...dragon, physiqueScore: 5500, cardioScore: 5200, gymScore: 275, bmi: 22.0, physiqueTag: 'Chuẩn Athletic', gymCompletedExercises: 1, gymSessions: 2 },
    fetchFn: fakeFetch,
  });
  assert.equal(syncRes.ok, true);
  assert.equal(syncRes.status, 'synced');
  assert.equal(calls.length, 2); // users/{uid} + leaderboard/{uid}
  assert.equal(loadSyncState().pendingCount, 0);
  assert.ok(loadSyncState().lastSyncedAt);

  signOutAccount();
  assert.equal(loadAccount(), null);
  delete globalThis.localStorage;
});

test('v19 Gym programs, BMI-aware recommendation, Onboarding & Gym storage', () => {
  assert.equal(GYM_PROGRAMS.length, 3);
  for (const p of GYM_PROGRAMS) {
    assert.ok(Array.isArray(p.exercises) && p.exercises.length >= 5);
    for (const ex of p.exercises) {
      assert.ok(ex.name && ex.muscle && ex.setsReps && ex.restSec >= 30 && ex.cue);
    }
  }
  assert.equal(recommendGymProgram({ weightKg: 82, heightCm: 170, levelId: 'intermediate_10k' }).id, 'foundation'); // BMI 28.4 >= 25
  assert.equal(recommendGymProgram({ weightKg: 65, heightCm: 172, levelId: 'beginner_5k' }).id, 'foundation');
  assert.equal(recommendGymProgram({ weightKg: 65, heightCm: 172, levelId: 'intermediate_10k' }).id, 'hybrid');
  assert.equal(recommendGymProgram({ weightKg: 65, heightCm: 172, levelId: 'competitive_fm' }).id, 'power');

  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  assert.equal(isOnboarded(), false);
  markOnboarded();
  assert.equal(isOnboarded(), true);
  saveGymProgress({ programId: 'hybrid', completed: { hybrid: { h1: true } }, sessionsCount: 3 });
  const gp = loadGymProgress();
  assert.equal(gp.programId, 'hybrid');
  assert.equal(gp.completed.hybrid.h1, true);
  assert.equal(gp.sessionsCount, 3);
  assert.ok(fs.existsSync(path.join(ROOT_DIR, 'firebase.json')));
  delete globalThis.localStorage;
});

test('v20 Physique leaderboard score, 3D Gym animations & dual-view anatomical muscle map', () => {
  // 1. Physique score combines cardio + gym + BMI bonus
  const ph = computePhysiqueProfile({
    runs: [{ distanceM: 10_000, durationMs: 3600_000, avgSpeedKmh: 10 }],
    gymState: { completed: { foundation: { g1: true, g2: true, g3: true, g4: true } }, sessionsCount: 2 },
    profile: { weightKg: 65, heightCm: 172 }, // BMI 22.0 -> bonus 100
  });
  assert.equal(ph.cardioScore, 150); // 10*10 + 1*50
  assert.equal(ph.gymCompletedExercises, 4);
  assert.equal(ph.gymSessions, 2);
  assert.equal(ph.gymScore, 4 * 35 + 2 * 120); // 380
  assert.equal(ph.bmiBonus, 100);
  assert.equal(ph.physiqueScore, 630);
  assert.equal(ph.physiqueTag, 'Thể hình cân đối');

  // 2. Every exercise across all 3 Gym programs maps to a valid 3D animation & anatomy keys
  let exCount = 0;
  for (const p of GYM_PROGRAMS) {
    for (const ex of p.exercises) {
      exCount++;
      assert.ok(EXERCISE_ANIMS[ex.animKey], `Missing animation for ${ex.id}: ${ex.animKey}`);
      assert.ok(Array.isArray(ex.primaryMuscles) && ex.primaryMuscles.length >= 1, `Missing primaryMuscles for ${ex.id}`);
      for (const m of [...ex.primaryMuscles, ...(ex.secondaryMuscles || [])]) {
        assert.ok(MUSCLE_LABELS[m], `Unknown muscle key ${m} in ${ex.id}`);
      }
      assert.ok(ex.tempo, `Missing tempo for ${ex.id}`);
    }
  }
  assert.equal(exCount, 17);

  // 3. Dual-view SVG anatomy map highlights primary crimson & secondary volt
  const svg = renderMuscleBodyMapSvg(['quads', 'glutes'], ['core']);
  assert.ok(svg.includes('TRƯỚC') && svg.includes('SAU'));
  assert.ok(svg.includes('muscle-primary') && svg.includes('muscle-secondary'));

  // 4. GymExercisePlayer renders every animation key & camera angle cleanly on mock canvas
  let drawCount = 0;
  const mockCtx = {
    setTransform() {},
    createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} }),
    save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {},
    arc() {}, ellipse() {}, closePath() {}, setLineDash() {},
    fill() { drawCount++; },
    stroke() { drawCount++; },
    fillRect() { drawCount++; },
    fillText() { drawCount++; },
  };
  const mockCanvas = { width: 0, height: 0, clientWidth: 200, clientHeight: 196, getBoundingClientRect: () => ({ width: 200, height: 196 }), getContext: () => mockCtx };
  const player = new GymExercisePlayer(mockCanvas, { theme: 'dark' });
  for (const key of Object.keys(EXERCISE_ANIMS)) {
    player.setExercise({ animKey: key, primaryMuscles: ['quads'], secondaryMuscles: ['core'] });
    player.renderFrame(0.4);
    player.renderFrame(1.6);
  }
  player.cycleAngle();
  player.renderFrame(0.8);
  player.cycleAngle();
  player.renderFrame(0.8);
  player.destroy();
  assert.ok(drawCount > 500, `Expected substantial 3D draw calls, got ${drawCount}`);
});

test('v21 Physique Super Tiers (10 ranks) & Vietnamese Abbreviation Glossary', () => {
  assert.equal(PHYSIQUE_TIERS.length, 10);
  assert.equal(PHYSIQUE_TIERS[0].name, 'Nhập Môn');
  assert.equal(PHYSIQUE_TIERS[0].minScore, 0);
  assert.equal(PHYSIQUE_TIERS[9].name, 'Siêu Cấp Thần Thoại');
  assert.equal(PHYSIQUE_TIERS[9].emoji, '🐉');
  assert.equal(PHYSIQUE_TIERS[9].minScore, 30000);
  for (let i = 1; i < PHYSIQUE_TIERS.length; i++) {
    assert.ok(PHYSIQUE_TIERS[i].minScore > PHYSIQUE_TIERS[i - 1].minScore);
  }

  assert.equal(computePhysiqueTier(0).tier.name, 'Nhập Môn');
  assert.equal(computePhysiqueTier(630).tier.name, 'Trung Cấp');
  assert.equal(computePhysiqueTier(16500).tier.name, 'Siêu Cấp');
  const maxTier = computePhysiqueTier(35000);
  assert.equal(maxTier.tier.name, 'Siêu Cấp Thần Thoại');
  assert.equal(maxTier.nextTier, null);
  assert.equal(maxTier.tierProgressPct, 100);

  const ph = computePhysiqueProfile({
    runs: [{ distanceM: 10_000, durationMs: 3600_000, avgSpeedKmh: 10 }],
    gymState: { completed: { foundation: { g1: true, g2: true, g3: true, g4: true } }, sessionsCount: 2 },
    profile: { weightKg: 65, heightCm: 172 },
  });
  assert.equal(ph.tier.name, 'Trung Cấp');
  assert.equal(ph.nextTier.name, 'Khá Cứng');
  assert.equal(ph.remainingPoints, 800 - 630);

  assert.ok(ABBREVIATION_GLOSSARY.length >= 15);
  for (const g of ABBREVIATION_GLOSSARY) {
    assert.ok(g.term && g.meaning && g.meaning.length >= 10);
  }
});

test('v22 5-tab layout, dedicated Gym 3D tab, 360° camera rotation & open super rank table', () => {
  const html = fs.readFileSync(path.join(APP_DIR, 'index.html'), 'utf8');
  for (const id of ['tab-run', 'tab-gym', 'tab-plan', 'tab-analytics', 'tab-history', 'view-gym', 'inline-leaderboard-list', 'version-badge']) {
    assert.ok(html.includes(`id="${id}"`), `Missing #${id} in index.html`);
  }
  assert.ok(html.includes('v43'), 'Expected v43 badge in index.html');
  assert.ok(html.includes('id="physique-tier-table"'), 'Expected physique-tier-table in index.html');
  assert.ok(html.includes('id="glossary-list"'), 'Expected glossary-list in index.html');

  const mockCtx = {
    setTransform() {}, createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }),
    save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, ellipse() {}, closePath() {}, setLineDash() {},
    fill() {}, stroke() {}, fillRect() {}, fillText() {},
  };
  const mockCanvas = { width: 0, height: 0, clientWidth: 320, clientHeight: 280, getBoundingClientRect: () => ({ width: 320, height: 280 }), getContext: () => mockCtx };
  const player = new GymExercisePlayer(mockCanvas, { theme: 'dark' });
  player.rotateBy(0.8, 0.12);
  assert.equal(player.getState().angle, 'custom');
  assert.equal(player.getState().angleLabel, '360°');
  player.renderFrame(0.5);
  player.setAngle('side');
  assert.equal(player.getState().angleLabel, 'Ngang');
  player.destroy();
});

test('v23 Firebase Google config, 1-3 month body check-in, goal explanations & Gym science loads', () => {
  assert.equal(DEFAULT_FIREBASE_CONFIG.projectId, 'nganmoerun');
  assert.equal(DEFAULT_FIREBASE_CONFIG.authDomain, 'nganmoerun.firebaseapp.com');
  assert.ok(DEFAULT_FIREBASE_CONFIG.apiKey && DEFAULT_FIREBASE_CONFIG.appId);

  for (const g of RUN_GOALS) {
    assert.ok(g.desc && g.desc.length >= 20, `Missing clear desc for goal ${g.id}`);
  }
  for (const w of INTERVAL_WORKOUTS) {
    assert.ok(w.desc && w.desc.length >= 30, `Missing clear desc for interval ${w.id}`);
  }

  assert.equal(GYM_SCIENCE_PILLARS.length, 4);
  for (const p of GYM_SCIENCE_PILLARS) {
    assert.ok(p.title && p.value && p.source);
  }

  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  const t0 = Date.UTC(2026, 8, 1);
  const p1 = recordBodyCheckIn({}, { heightCm: 170, weightKg: 65, recheckMonths: 1, nowMs: t0 });
  assert.equal(p1.bodyLog.length, 1);
  assert.equal(calculateNutritionAndStrengthTargets(p1, t0 + 10 * 86400_000).recheckDue, false);
  assert.equal(calculateNutritionAndStrengthTargets(p1, t0 + 35 * 86400_000).recheckDue, true);

  const p2 = recordBodyCheckIn(p1, { heightCm: 172, weightKg: 74, recheckMonths: 3, nowMs: t0 + 40 * 86400_000 });
  assert.equal(p2.bodyLog.length, 2);
  assert.equal(calculateNutritionAndStrengthTargets(p2, t0 + 90 * 86400_000).recheckDue, false);
  assert.equal(calculateNutritionAndStrengthTargets(p2, t0 + 135 * 86400_000).recheckDue, true);

  // Gym suggested loads & protein targets scale automatically with new weight
  const loadLight = computeSuggestedGymLoad({ animKey: 'back_squat', setsReps: '4×8' }, { weightKg: 60, levelId: 'beginner_5k' });
  const loadHeavy = computeSuggestedGymLoad({ animKey: 'back_squat', setsReps: '4×8' }, { weightKg: 82, levelId: 'beginner_5k' });
  assert.ok(loadHeavy.weightKg > loadLight.weightKg);
  assert.equal(loadLight.sets, 4);
  assert.equal(loadLight.reps, 8);
  assert.ok(calculateNutritionAndStrengthTargets(p2).proteinOptG > calculateNutritionAndStrengthTargets(p1).proteinOptG);

  delete globalThis.localStorage;
});

test('v24 Real-human exercise photos (30 JPEGs from free-exercise-db) bundled offline & precached', () => {
  const swText = fs.readFileSync(path.join(APP_DIR, 'sw.js'), 'utf8');
  assert.ok(swText.includes('jpg|jpeg'), 'SW STATIC_CACHE_FIRST_RE must cache jpg/jpeg');
  const seen = new Set();
  for (const prog of GYM_PROGRAMS) {
    for (const ex of prog.exercises) {
      const photos = getExercisePhotos(ex.animKey);
      assert.equal(photos.length, 2);
      for (const rel of photos) {
        seen.add(rel);
        const full = path.resolve(APP_DIR, rel);
        assert.ok(fs.existsSync(full), `Missing photo: ${rel}`);
        const buf = fs.readFileSync(full);
        assert.ok(buf.length > 5000, `Photo too small: ${rel} (${buf.length} B)`);
        assert.equal(buf[0], 0xff, `Invalid JPEG byte 0 in ${rel}`);
        assert.equal(buf[1], 0xd8, `Invalid JPEG byte 1 in ${rel}`);
        assert.ok(swText.includes(`'${rel}'`), `Photo missing from SW precache: ${rel}`);
      }
    }
  }
  assert.equal(seen.size, 30);
});

test('v25 PPL splits (50 real photos), 1RM Brzycki, Tanaka HR zones, TDEE/Macro, Volume & SVG Rank Badges', () => {
  const swText = fs.readFileSync(path.join(APP_DIR, 'sw.js'), 'utf8');
  assert.equal(GYM_PPL_SPLITS.length, 4);
  const allPplPhotos = new Set();
  for (const sp of GYM_PPL_SPLITS) {
    assert.ok(sp.splitWhy && sp.splitWhy.length >= 30, `Missing splitWhy on ${sp.id}`);
    assert.ok(Array.isArray(sp.exercises) && sp.exercises.length >= 5);
    for (const ex of sp.exercises) {
      const photos = getExercisePhotos(ex.animKey);
      assert.equal(photos.length, 2);
      for (const rel of photos) {
        allPplPhotos.add(rel);
        const full = path.resolve(APP_DIR, rel);
        assert.ok(fs.existsSync(full), `Missing PPL photo: ${rel}`);
        assert.ok(swText.includes(`'${rel}'`), `PPL photo missing from SW precache: ${rel}`);
      }
    }
  }
  assert.ok(allPplPhotos.size >= 40, `Expected >=40 PPL photos, got ${allPplPhotos.size}`);
  const gymDirFiles = fs.readdirSync(path.join(APP_DIR, 'assets', 'gym')).filter((f) => f.endsWith('.jpg'));
  assert.equal(gymDirFiles.length, 50);

  // Warmup/Cooldown
  assert.ok(GYM_WARMUP_COOLDOWN.warmup.length >= 3 && GYM_WARMUP_COOLDOWN.cooldown.length >= 3);

  // Brzycki 1993 1RM
  assert.equal(estimateOneRepMax(100, 1), 100);
  assert.equal(estimateOneRepMax(80, 10), 107); // 80 * 36 / 27 = 106.67 -> 107
  assert.ok(estimateOneRepMax(60, 15) === 90); // Epley fallback: 60 * 1.5

  // Tanaka 2001 HR zones: age 26 -> HRmax = round(208 - 0.7 * 26) = 190
  const hr = calculateHeartRateZones(26);
  assert.equal(hr.hrMax, 190);
  assert.equal(hr.zones.length, 5);
  assert.equal(hr.zones[4].maxBpm, 190);

  // TDEE & Macro
  const macros = calculateTdeeAndMacros({ weightKg: 70, heightCm: 175, age: 26, sex: 'male', levelId: 'beginner_5k', goal: 'fatloss' });
  assert.ok(macros.targetKcal < macros.tdee && macros.proteinG >= 120 && macros.carbG >= 80 && macros.fatG >= 40);

  // Weekly muscle volume (Schoenfeld 2017)
  const vols = computeWeeklyMuscleVolume({
    setLogs: {
      ps1: [{ kg: 60, reps: 8, done: true }, { kg: 60, reps: 8, done: true }, { kg: 60, reps: 8, done: false }],
      ps2: [{ kg: 20, reps: 10, done: true }],
    },
  });
  const chestVol = vols.find((v) => v.key === 'chest');
  assert.equal(chestVol.sets, 3);
  assert.equal(chestVol.target, 10);

  // Detailed session guide
  const guide = getDetailedSessionGuide({ type: 'BỀN NHANH' }, 26);
  assert.equal(guide.zoneKey, 'Z4');
  assert.ok(guide.hrRange.includes('bpm') && guide.warmup && guide.cooldown);

  // SVG Metallic Rank Badges (tiers 1..10)
  for (let i = 1; i <= 10; i++) {
    const svg = renderRankBadgeSvg(i);
    assert.ok(svg.includes('<svg') && svg.includes(`rb-g-${i}`) && svg.includes(`Huy hiệu bậc ${i}`));
    const meta = getRankThemeMeta(i);
    assert.ok(meta.aura && meta.glow && meta.bg);
  }
});

test('v26 Google Auth fixes (SW bypass, COOP, In-App WebView detection, same-origin authDomain) & strong UI slim-down', () => {
  // 1. Auth helpers
  assert.equal(AUTH_REDIRECT_KEY, 'moe_run_auth_redirect_v1');
  assert.equal(isInAppBrowser('Mozilla/5.0 Zalo/24.0'), true);
  assert.equal(isInAppBrowser('Mozilla/5.0 FBAN/FBIOS'), true);
  assert.equal(isInAppBrowser('Mozilla/5.0 TikTok'), true);
  assert.equal(isInAppBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/604.1'), false);

  const webAppCfg = getEffectiveFirebaseConfig(DEFAULT_FIREBASE_CONFIG, 'nganmoerun.web.app');
  assert.equal(webAppCfg.authDomain, 'nganmoerun.web.app');
  const localCfg = getEffectiveFirebaseConfig(DEFAULT_FIREBASE_CONFIG, 'localhost');
  assert.equal(localCfg.authDomain, 'nganmoerun.firebaseapp.com');

  assert.ok(formatFirebaseAuthError({ code: 'auth/popup-blocked' }).includes('chặn cửa sổ'));
  assert.ok(formatFirebaseAuthError({ code: 'auth/unauthorized-domain' }).includes('nganmoerun.web.app'));
  assert.ok(formatFirebaseAuthError({ code: 'auth/operation-not-allowed' }).includes('Firebase Authentication'));
  assert.ok(formatFirebaseAuthError({ code: 'disallowed_useragent' }).includes('Safari / Chrome'));

  // 2. SW bypasses /__/ Firebase Auth endpoints & firebase.json has COOP header
  const swText = fs.readFileSync(path.join(APP_DIR, 'sw.js'), 'utf8');
  assert.ok(swText.includes("startsWith('/__/')"), 'SW must bypass /__/ Firebase Auth handler');
  const fbJson = fs.readFileSync(path.join(ROOT_DIR, 'firebase.json'), 'utf8');
  assert.ok(fbJson.includes('same-origin-allow-popups'), 'firebase.json must set COOP same-origin-allow-popups');

  // 3. Slimmed-down HTML removes clutter (heatmap restored cleanly in v37 Analytics Pro) & has zero broken JS DOM refs
  const html = fs.readFileSync(path.join(APP_DIR, 'index.html'), 'utf8');
  for (const removedId of ['btn-all-routes', 'gym-canvas', 'chart-splits', 'inp-fb-apikey']) {
    assert.ok(!html.includes(`id="${removedId}"`), `Expected removed cluttered element #${removedId} to be gone`);
  }
  const appJs = fs.readFileSync(path.join(APP_DIR, 'app.js'), 'utf8');
  const htmlIds = new Set(Array.from(html.matchAll(/\bid="([^"]+)"/g)).map((m) => m[1]));
  const missing = Array.from(appJs.matchAll(/\$\('([^']+)'\)/g)).map((m) => m[1]).filter((id) => !htmlIds.has(id));
  assert.deepEqual(missing, [], `Missing DOM IDs after v26 slim-down: ${missing.join(', ')}`);
});

test('v27 Native Android APK project, GitHub Actions build workflow & MoeNativeGps offline satellite bridge', () => {
  // 1. Mock native Android bridge (window.MoeNativeGps)
  const calls = [];
  const buffered = [
    { lat: 12.2388, lng: 109.1967, acc: 5, spd: 3.1, ele: 4.0, ts: 1700010000000 },
    { lat: 12.2397, lng: 109.1967, acc: 5, spd: 3.2, ele: 4.2, ts: 1700010030000 },
    { lat: 12.2406, lng: 109.1967, acc: 5, spd: 3.3, ele: 4.4, ts: 1700010060000 },
  ];
  const prevWin = globalThis.window;
  globalThis.window = {
    MoeNativeGps: {
      isAvailable: () => true,
      startTracking: () => calls.push('startTracking'),
      stopTracking: () => calls.push('stopTracking'),
      drainBuffer: () => {
        calls.push('drainBuffer');
        return JSON.stringify(buffered);
      },
    },
  };
  try {
    assert.equal(hasNativeAndroidGps(), true);
    let wall = 1700010000000;
    let mono = 0;
    const t = new RunTracker({ nowFn: () => mono, wallClockFn: () => wall, useKalman: false });
    t.start();
    assert.ok(calls.includes('startTracking'));
    // Live fix push + buffered drain simulate screen-off offline satellite GPS
    t.ingestNativeFixJson(JSON.stringify({ lat: 12.2388, lng: 109.1967, acc: 5, spd: 3.0, ele: 4.0, ts: wall }));
    mono += 60_000; wall += 60_000;
    const drained = t.drainNativeGpsBuffer();
    assert.equal(drained, 3);
    assert.ok(t.distanceM >= 180 && t.distanceM <= 220, `Expected ~200m native distance, got ${t.distanceM}`);
    t.stop();
    assert.ok(calls.includes('stopTracking'));
    t.destroy();
  } finally {
    globalThis.window = prevWin;
  }

  // 2. Native Android Kotlin/Gradle/Manifest files exist & contain critical offline GPS markers
  const root = ROOT_DIR;
  for (const rel of [
    'android/settings.gradle.kts',
    'android/build.gradle.kts',
    'android/gradle.properties',
    'android/app/build.gradle.kts',
    'android/app/src/main/AndroidManifest.xml',
    'android/app/src/main/java/com/nganmoe/moerun/MainActivity.kt',
    'android/app/src/main/java/com/nganmoe/moerun/GpsForegroundService.kt',
    '.github/workflows/build-android-apk.yml',
  ]) {
    assert.ok(fs.existsSync(path.join(root, rel)), `Missing required Android/CI file: ${rel}`);
  }
  const gradleApp = fs.readFileSync(path.join(root, 'android/app/build.gradle.kts'), 'utf8');
  assert.ok(gradleApp.includes('syncWebAssets') && gradleApp.includes('versionCode = 43'));
  const manifest = fs.readFileSync(path.join(root, 'android/app/src/main/AndroidManifest.xml'), 'utf8');
  assert.ok(manifest.includes('ACCESS_FINE_LOCATION') && manifest.includes('FOREGROUND_SERVICE_LOCATION'));
  const fgs = fs.readFileSync(path.join(root, 'android/app/src/main/java/com/nganmoe/moerun/GpsForegroundService.kt'), 'utf8');
  assert.ok(fgs.includes('LocationManager.GPS_PROVIDER') && fgs.includes('Locale.US') && fgs.includes('PARTIAL_WAKE_LOCK'));
  const mainKt = fs.readFileSync(path.join(root, 'android/app/src/main/java/com/nganmoe/moerun/MainActivity.kt'), 'utf8');
  assert.ok(mainKt.includes('WebViewAssetLoader') && mainKt.includes('"MoeNativeGps"'));
  const wf = fs.readFileSync(path.join(root, '.github/workflows/build-android-apk.yml'), 'utf8');
  assert.ok(wf.includes('node --test') && wf.includes('assembleRelease') && wf.includes('upload-artifact') && wf.includes('action-gh-release'));
});

test('v28 All 14 features: preset routes, slope, treadmill, tempo, rank-up, quests, achievements, photos, sticker, APK updater, BLE HR, widget, 2-way sync, SOS', async () => {
  // #2 Preset routes
  assert.equal(PRESET_ROUTES.length, 6);
  assert.equal(getPresetRoutesForCity('nhatrang').length, 3);
  assert.equal(getPresetRoutesForCity('bmt').length, 3);

  // #3 Slope grade coloring & warning
  assert.equal(colorForGradePct(-5), '#38bdf8');
  assert.equal(colorForGradePct(0), '#c6ff00');
  assert.equal(colorForGradePct(4.5), '#ff8a00');
  assert.equal(colorForGradePct(7.2), '#ff2a3c');
  const slopeRes = evaluateSlopeGrade([
    { cumDist: 0, ele: 10 },
    { cumDist: 30, ele: 12.4 },
  ]);
  assert.equal(slopeRes.gradePct, 8);
  assert.equal(slopeRes.steepWarning, true);

  // #5 Treadmill pedometer mode in RunTracker
  assert.ok(estimateStrideMeters(170, true) >= 0.7 && estimateStrideMeters(170, true) <= 0.85);
  const ped = new TreadmillPedometer();
  assert.equal(ped.running, false);
  const tmTracker = new RunTracker({ useKalman: false });
  assert.equal(tmTracker.setTreadmillMode(true), true);
  tmTracker.start();
  for (let i = 0; i < 10; i++) tmTracker.ingestTreadmillStep(Date.now() + i * 500, 175);
  assert.equal(tmTracker.getSnapshot().stepCount, 10);
  assert.ok(tmTracker.getSnapshot().distanceM > 7 && tmTracker.getSnapshot().distanceM < 9);
  tmTracker.stop();
  tmTracker.destroy();

  // #10 Gym Tempo Coach parser
  assert.deepEqual(parseTempoSpec('3-1-2'), [3, 1, 2]);
  assert.deepEqual(parseTempoSpec('invalid'), [2, 1, 1]);
  const tc = new GymTempoCoach();
  tc.stop();

  // #11-#14 Mock localStorage for Rank-Up, Quests, Achievements & Progress Photos
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  try {
    assert.equal(checkRankUpTransition(2).rankedUp, false); // initial commit sets baseline 2
    const up = checkRankUpTransition(3);
    assert.equal(up.rankedUp, true);
    assert.equal(up.prevTier, 2);
    assert.equal(up.newTier, 3);

    const now = new Date();
    const early = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 6, 15).getTime();
    const q = computeWeeklyQuests(
      [{ startedAt: early, distanceM: 12_500, avgSpeedKmh: 10.5 }],
      { sessionsCount: 3 },
      now.getTime()
    );
    assert.equal(q.doneCount, 3);
    assert.equal(q.bonusScore, 400);

    const ach = computeAchievements(
      [{ startedAt: early, distanceM: 10_500, avgSpeedKmh: 10.5 }],
      { sessionsCount: 5, setLogs: { ps1: [{ kg: 50, reps: 8, done: true }] } },
      { weightKg: 65, heightCm: 170 },
      { bmi: 22.1, tier: { tier: 7 } }
    );
    assert.equal(ach.total, 8);
    assert.ok(ach.unlockedCount >= 6);

    saveProgressPhoto({ dataUrl: 'data:image/jpeg;base64,abc', weightKg: 65, heightCm: 170, bmi: 22.5 });
    assert.equal(loadProgressPhotos().length, 1);
    const id = loadProgressPhotos()[0].id;
    deleteProgressPhoto(id);
    assert.equal(loadProgressPhotos().length, 0);

    // #20 SOS SMS URI builder
    saveSosContact({ name: 'Me', phone: '0901-234-567' });
    assert.equal(loadSosContact().phone, '0901234567');
    const sos = buildSosSmsUri('0901234567', { lat: 12.2388, lng: 109.1967 }, 'TP. Nha Trang');
    assert.ok(sos.uri.startsWith('sms:0901234567?body=') && sos.body.includes('12.238800'));

    // #19 pullAccountFromCloud mock
    const pulled = await pullAccountFromCloud({
      account: { uid: 'u1', provider: 'google' },
      cfg: { projectId: 'nganmoerun' },
      idToken: 'tok',
      fetchFn: async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          fields: {
            updatedAt: { stringValue: '2026-12-27T00:00:00Z' },
            historyJson: { stringValue: JSON.stringify([{ id: 'c1', distanceM: 5000 }]) },
            gymJson: { stringValue: JSON.stringify({ sessionsCount: 4 }) },
          },
        }),
      }),
    });
    assert.equal(pulled.ok, true);
    assert.equal(pulled.data.runs.length, 1);
    assert.equal(pulled.data.gymState.sessionsCount, 4);
  } finally {
    delete globalThis.localStorage;
  }

  // #15 Transparent Story Sticker PNG export
  let cleared = false;
  const mockCtx = {
    clearRect() { cleared = true; },
    createRadialGradient: () => ({ addColorStop() {} }),
    fillRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {},
    stroke() {}, fill() {}, arc() {}, roundRect() {}, save() {}, restore() {},
    fillText() {}, measureText: (s) => ({ width: String(s).length * 14 }),
  };
  renderRunCardCanvas(
    { routeName: 'Trần Phú', distanceM: 5000, durationMs: 1500_000, avgSpeedKmh: 12, avgPaceSec: 300, caloriesGross: 340, points: [[12.2388, 109.1967, 0, 3.2], [12.2488, 109.1967, 300, 3.4]] },
    { width: 0, height: 0, getContext: () => mockCtx },
    { transparent: true, rankBadgeText: '💪 Sơ Cấp', gymSummary: '3 buổi Gym' }
  );
  assert.equal(cleared, true, 'Transparent Story Sticker mode must clearRect');

  // #17 Bluetooth LE Heart Rate parser (8-bit & 16-bit) & Tanaka zones
  const dv8 = new DataView(new Uint8Array([0x00, 148]).buffer);
  assert.equal(parseHeartRateMeasurement(dv8), 148);
  const dv16 = new DataView(new Uint8Array([0x01, 0x05, 0x01]).buffer); // 261 little-endian
  assert.equal(parseHeartRateMeasurement(dv16), 261);
  assert.equal(classifyHrZone(150, 26).key, 'Z3');
  const ble = new BleHeartRateMonitor();
  assert.equal(typeof ble.isSupported(), 'boolean');

  // #16, #18, #19, #20 Android native & Firestore rules integrity
  assert.ok(fs.existsSync(path.join(ROOT_DIR, 'firestore.rules')));
  assert.ok(fs.existsSync(path.join(ROOT_DIR, 'firestore.indexes.json')));
  assert.ok(fs.existsSync(path.join(ROOT_DIR, 'android/app/src/main/java/com/nganmoe/moerun/MoeRunWidgetProvider.kt')));
  assert.ok(fs.existsSync(path.join(ROOT_DIR, 'android/app/src/main/res/layout/widget_moe_run.xml')));
  assert.ok(fs.existsSync(path.join(ROOT_DIR, 'android/app/src/main/res/xml/moe_run_widget_info.xml')));
  const mainKt = fs.readFileSync(path.join(ROOT_DIR, 'android/app/src/main/java/com/nganmoe/moerun/MainActivity.kt'), 'utf8');
  for (const fn of ['updateLiveStats', 'updateWidget', 'sendSosSms', 'checkUpdate', 'openApkDownload']) {
    assert.ok(mainKt.includes(fn), `Missing native bridge method ${fn}`);
  }
  const fgsKt = fs.readFileSync(path.join(ROOT_DIR, 'android/app/src/main/java/com/nganmoe/moerun/GpsForegroundService.kt'), 'utf8');
  assert.ok(fgsKt.includes('ACTION_UPDATE_STATS') && fgsKt.includes('updateNotificationStats'));
  const html = fs.readFileSync(path.join(APP_DIR, 'index.html'), 'utf8');
  for (const id of ['sel-preset-route', 'btn-treadmill', 'btn-ble-hr', 'btn-sos', 'btn-gym-tempo', 'inp-gym-autonext', 'inp-progress-photo', 'weekly-quests-box', 'achievements-grid', 'btn-check-apk-update', 'dlg-sos', 'rankup-overlay']) {
    assert.ok(html.includes(`id="${id}"`), `Missing v28 element #${id} in index.html`);
  }
  const appJs = fs.readFileSync(path.join(APP_DIR, 'app.js'), 'utf8');
  const htmlIds = new Set(Array.from(html.matchAll(/\bid="([^"]+)"/g)).map((m) => m[1]));
  const missing = Array.from(appJs.matchAll(/\$\('([^']+)'\)/g)).map((m) => m[1]).filter((id) => !htmlIds.has(id));
  assert.deepEqual(missing, [], `Missing DOM IDs after v28: ${missing.join(', ')}`);
});

test('v29 High-Security Google Approval Gate, Web Admin (/admin.html), Invites, Kick & Firestore Rules', async () => {
  // 1. Admin email check
  assert.ok(ADMIN_EMAILS.includes('nganmoe2k3@gmail.com'));
  assert.equal(isAdminEmail('nganmoe2k3@gmail.com'), true);
  assert.equal(isAdminEmail('NGANMOE2K3@GMAIL.COM'), true);
  assert.equal(isAdminEmail('stranger@gmail.com'), false);

  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  const prevNav = globalThis.navigator;
  try {
    // 2. Admin auto-approves on 404
    let patchedBody = null;
    const admRes = await verifyOrRequestAccess({
      account: { uid: 'adm1', email: 'nganmoe2k3@gmail.com', displayName: 'Admin', provider: 'google' },
      cfg: { projectId: 'nganmoerun' },
      idToken: 'tok-adm',
      fetchFn: async (url, opts) => {
        if (opts.method === 'GET') return { ok: false, status: 404 };
        if (opts.method === 'PATCH') {
          patchedBody = JSON.parse(opts.body);
          return { ok: true, status: 200 };
        }
        return { ok: false, status: 500 };
      },
    });
    assert.equal(admRes.ok, true);
    assert.equal(admRes.role, 'admin');
    assert.equal(patchedBody.fields.status.stringValue, 'approved');
    assert.equal(Object.keys(patchedBody.fields).length, 10);
    assert.equal(loadCachedAccess().status, 'approved');

    // 3. New stranger defaults to pending & clears cache
    clearCachedAccess();
    const pendRes = await verifyOrRequestAccess({
      account: { uid: 'u_stranger', email: 'stranger@gmail.com', displayName: 'Stranger', provider: 'google' },
      cfg: { projectId: 'nganmoerun' },
      idToken: 'tok-s',
      fetchFn: async (url, opts) => {
        if (url.includes('/access/') && opts.method === 'GET') return { ok: false, status: 404 };
        if (url.includes('/invites/') && opts.method === 'GET') return { ok: false, status: 404 };
        if (url.includes('/access/') && opts.method === 'PATCH') return { ok: true, status: 200 };
        return { ok: false, status: 404 };
      },
    });
    assert.equal(pendRes.ok, false);
    assert.equal(pendRes.status, 'pending');
    assert.equal(loadCachedAccess(), null);

    // 4. Pre-invited friend auto-approves via /invites/{email}
    const invRes = await verifyOrRequestAccess({
      account: { uid: 'u_friend', email: 'Friend@Gmail.com', displayName: 'Friend', provider: 'google' },
      cfg: { projectId: 'nganmoerun' },
      idToken: 'tok-f',
      fetchFn: async (url, opts) => {
        if (url.includes('/access/') && opts.method === 'GET') return { ok: false, status: 404 };
        if (url.includes('/invites/friend%40gmail.com') && opts.method === 'GET') return { ok: true, status: 200, json: async () => ({}) };
        if (url.includes('/access/') && opts.method === 'PATCH') return { ok: true, status: 200 };
        return { ok: false, status: 404 };
      },
    });
    assert.equal(invRes.ok, true);
    assert.equal(invRes.status, 'approved');
    assert.equal(invRes.record.updatedBy, 'invite');

    // 5. Kicked user is rejected and local approval cache is cleared immediately
    saveCachedAccess({ uid: 'u_friend', email: 'friend@gmail.com', status: 'approved', role: 'member' });
    const kickRes = await verifyOrRequestAccess({
      account: { uid: 'u_friend', email: 'friend@gmail.com', displayName: 'Friend', provider: 'google' },
      cfg: { projectId: 'nganmoerun' },
      idToken: 'tok-f',
      fetchFn: async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          fields: {
            uid: { stringValue: 'u_friend' },
            email: { stringValue: 'friend@gmail.com' },
            status: { stringValue: 'kicked' },
            role: { stringValue: 'member' },
            note: { stringValue: 'Bi kich' },
          },
        }),
      }),
    });
    assert.equal(kickRes.ok, false);
    assert.equal(kickRes.status, 'kicked');
    assert.equal(loadCachedAccess(), null);

    // 6. Offline policy: approved cached user allowed; unverified blocked
    Object.defineProperty(globalThis, 'navigator', { value: { onLine: false }, configurable: true });
    saveCachedAccess({ uid: 'u_ok', email: 'ok@gmail.com', status: 'approved', role: 'member' });
    const offOk = await verifyOrRequestAccess({ account: { uid: 'u_ok', email: 'ok@gmail.com', provider: 'google' } });
    assert.equal(offOk.ok, true);
    assert.equal(offOk.offline, true);
    clearCachedAccess();
    const offBlk = await verifyOrRequestAccess({ account: { uid: 'u_new', email: 'new@gmail.com', provider: 'google' } });
    assert.equal(offBlk.ok, false);
    assert.equal(offBlk.status, 'offline_unverified');
    Object.defineProperty(globalThis, 'navigator', { value: prevNav, configurable: true });

    // 7. Admin REST helpers (list, kick deletes leaderboard+invite, invite add/del, delete user)
    const ops = [];
    const mockAdminFetch = async (url, opts) => {
      ops.push(`${opts.method} ${url}`);
      if (url.endsWith(':runQuery')) {
        return {
          ok: true,
          status: 200,
          json: async () => [{ document: { fields: { uid: { stringValue: 'u1' }, email: { stringValue: 'u1@gmail.com' }, status: { stringValue: 'pending' } } } }],
        };
      }
      return { ok: true, status: 200, json: async () => ({}) };
    };
    const listed = await adminListAccessRequests({ cfg: { projectId: 'nganmoerun' }, idToken: 't', fetchFn: mockAdminFetch });
    assert.equal(listed.length, 1);
    await adminSetUserAccess({ uid: 'u1', existingRecord: listed[0], status: 'kicked', cfg: { projectId: 'nganmoerun' }, idToken: 't', fetchFn: mockAdminFetch });
    assert.ok(ops.some((o) => o.includes('DELETE') && o.includes('/leaderboard/u1')));
    assert.ok(ops.some((o) => o.includes('DELETE') && o.includes('/invites/u1%40gmail.com')));
    await adminAddInvite({ email: 'Buddy@Gmail.com', note: 'Ban than', cfg: { projectId: 'nganmoerun' }, idToken: 't', fetchFn: mockAdminFetch });
    assert.ok(ops.some((o) => o.includes('PATCH') && o.includes('/invites/buddy%40gmail.com')));
    await adminDeleteInvite({ email: 'buddy@gmail.com', cfg: { projectId: 'nganmoerun' }, idToken: 't', fetchFn: mockAdminFetch });
    const invListed = await adminListInvites({ cfg: { projectId: 'nganmoerun' }, idToken: 't', fetchFn: mockAdminFetch });
    assert.equal(invListed.length, 1);
    await adminDeleteUserAccess({ uid: 'u1', email: 'u1@gmail.com', cfg: { projectId: 'nganmoerun' }, idToken: 't', fetchFn: mockAdminFetch });
    assert.ok(ops.some((o) => o.includes('DELETE') && o.includes('/users/u1')));
  } finally {
    Object.defineProperty(globalThis, 'navigator', { value: prevNav, configurable: true });
    delete globalThis.localStorage;
  }

  // 8. Firestore rules security assertions
  const rules = fs.readFileSync(path.join(ROOT_DIR, 'firestore.rules'), 'utf8');
  for (const token of ['nganmoe2k3@gmail.com', 'function isAdmin()', 'function isApprovedMember()', 'match /access/{uid}', 'match /invites/{emailKey}', 'allow read, write: if false;']) {
    assert.ok(rules.includes(token), `Missing security rule token: ${token}`);
  }

  // 9. Admin console & Main app gate DOM integrity + no local bypass UI
  const indexHtml = fs.readFileSync(path.join(APP_DIR, 'index.html'), 'utf8');
  assert.ok(indexHtml.includes('id="auth-gate-overlay"'));
  assert.ok(indexHtml.includes('class="app-shell" inert'));
  assert.ok(indexHtml.includes('id="acc-local-form" class="acc-local-form" hidden'));
  assert.ok(!indexHtml.includes('Dùng tạm Offline'));
  const appJs = fs.readFileSync(path.join(APP_DIR, 'app.js'), 'utf8');
  const idxIds = new Set(Array.from(indexHtml.matchAll(/\bid="([^"]+)"/g)).map((m) => m[1]));
  const idxMissing = Array.from(appJs.matchAll(/\$\('([^']+)'\)/g)).map((m) => m[1]).filter((id) => !idxIds.has(id));
  assert.deepEqual(idxMissing, [], `Missing DOM IDs in index.html: ${idxMissing.join(', ')}`);

  const adminHtml = fs.readFileSync(path.join(APP_DIR, 'admin.html'), 'utf8');
  const adminJs = fs.readFileSync(path.join(APP_DIR, 'admin.js'), 'utf8');
  const admIds = new Set(Array.from(adminHtml.matchAll(/\bid="([^"]+)"/g)).map((m) => m[1]));
  const admMissing = Array.from(adminJs.matchAll(/\$\('([^']+)'\)/g)).map((m) => m[1]).filter((id) => !admIds.has(id));
  assert.deepEqual(admMissing, [], `Missing DOM IDs in admin.html: ${admMissing.join(', ')}`);

  // 10. Firebase COOP header for /admin.html & SW precache
  const fbJson = fs.readFileSync(path.join(ROOT_DIR, 'firebase.json'), 'utf8');
  assert.ok(fbJson.includes('"/admin.html"') && fbJson.includes('"/admin"'));
  const swText = fs.readFileSync(path.join(APP_DIR, 'sw.js'), 'utf8');
  assert.ok(swText.includes("'./admin.html'") && swText.includes("'./admin.js'"));
});

test('v30 Approval bugfix: pending→approved invite self-upgrade, kicked blocked, photoURL sanitization & not_ready UI', async () => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  try {
    // 1. Existing `pending` user auto-upgrades to `approved` when `/invites/{email}` exists
    const calls = [];
    let patchedFields = null;
    const upRes = await verifyOrRequestAccess({
      account: { uid: 'u_pend', email: 'lateinvite@gmail.com', displayName: 'Late Invite', photoURL: 'javascript:alert(1)', provider: 'google' },
      cfg: { projectId: 'nganmoerun' },
      idToken: 'tok-p',
      fetchFn: async (url, opts) => {
        calls.push(`${opts.method} ${url}`);
        if (url.includes('/access/u_pend') && opts.method === 'GET') {
          assert.equal(opts.cache, 'no-store');
          return {
            ok: true,
            status: 200,
            json: async () => ({
              fields: {
                uid: { stringValue: 'u_pend' },
                email: { stringValue: 'lateinvite@gmail.com' },
                displayName: { stringValue: 'Late Invite' },
                photoURL: { stringValue: 'data:text/html,bad' },
                status: { stringValue: 'pending' },
                role: { stringValue: 'member' },
                requestedAt: { stringValue: '2026-12-27T04:00:00Z' },
                updatedAt: { stringValue: '2026-12-27T04:00:00Z' },
                updatedBy: { stringValue: 'self' },
                note: { stringValue: '' },
              },
            }),
          };
        }
        if (url.includes('/invites/lateinvite%40gmail.com') && opts.method === 'GET') {
          assert.equal(opts.cache, 'no-store');
          return { ok: true, status: 200, json: async () => ({}) };
        }
        if (url.includes('/access/u_pend') && opts.method === 'PATCH') {
          patchedFields = JSON.parse(opts.body).fields;
          return { ok: true, status: 200 };
        }
        return { ok: false, status: 404 };
      },
    });
    assert.equal(upRes.ok, true);
    assert.equal(upRes.status, 'approved');
    assert.equal(upRes.record.updatedBy, 'invite');
    assert.equal(patchedFields.status.stringValue, 'approved');
    assert.equal(patchedFields.updatedBy.stringValue, 'invite');
    assert.equal(patchedFields.photoURL.stringValue, '', 'Non-HTTP photoURL must be sanitized to empty string');
    assert.equal(loadCachedAccess().status, 'approved');

    // 2. `kicked` user MUST NEVER self-upgrade even if `/invites/{email}` exists
    clearCachedAccess();
    let checkedInvite = false;
    const kickRes = await verifyOrRequestAccess({
      account: { uid: 'u_kick', email: 'kicked@gmail.com', displayName: 'Kicked', provider: 'google' },
      cfg: { projectId: 'nganmoerun' },
      idToken: 'tok-k',
      fetchFn: async (url, opts) => {
        if (url.includes('/invites/')) checkedInvite = true;
        if (url.includes('/access/u_kick') && opts.method === 'GET') {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              fields: {
                uid: { stringValue: 'u_kick' },
                email: { stringValue: 'kicked@gmail.com' },
                status: { stringValue: 'kicked' },
                role: { stringValue: 'member' },
                requestedAt: { stringValue: '2026-12-27T04:00:00Z' },
                updatedAt: { stringValue: '2026-12-27T04:05:00Z' },
                updatedBy: { stringValue: 'nganmoe2k3@gmail.com' },
                note: { stringValue: 'Blocked' },
              },
            }),
          };
        }
        return { ok: true, status: 200, json: async () => ({}) };
      },
    });
    assert.equal(kickRes.ok, false);
    assert.equal(kickRes.status, 'kicked');
    assert.equal(checkedInvite, false, 'Kicked user must never check invites or self-upgrade');
    assert.equal(loadCachedAccess(), null);
  } finally {
    delete globalThis.localStorage;
  }

  // 3. Static checks across firestore.rules, admin.js, app.js & auth-sync.js
  const rules = fs.readFileSync(path.join(ROOT_DIR, 'firestore.rules'), 'utf8');
  assert.ok(rules.includes("resource.data.status == 'pending'"));
  assert.ok(rules.includes("request.resource.data.updatedBy == 'invite'"));
  assert.ok(rules.includes("areImmutableFieldsUnchanged(['uid', 'email', 'role', 'requestedAt'])"));
  assert.ok(rules.includes("areImmutableFieldsUnchanged(['email'])"));

  const authSrc = fs.readFileSync(path.join(APP_DIR, 'auth-sync.js'), 'utf8');
  assert.ok(authSrc.includes('export async function ensureFreshIdToken'));
  assert.ok(authSrc.includes("cache: 'no-store'"));

  const adminSrc = fs.readFileSync(path.join(APP_DIR, 'admin.js'), 'utf8');
  assert.ok(adminSrc.includes('Duyệt qua Whitelist Gmail') && adminSrc.includes('upgradedCount'));

  const appSrc = fs.readFileSync(path.join(APP_DIR, 'app.js'), 'utf8');
  assert.ok(appSrc.includes("accessState.status === 'not_ready'"));
  assert.ok(appSrc.includes('ensureFreshIdToken(undefined, { forceRefresh: true })'));
  assert.ok(appSrc.includes('requestAnimationFrame(() => map.resize())'));
});

test('v31 Pure offline GPS-only running, warm-lock meter-0 seed, full crash recovery, lie-fi resilience & stale workflow cleanup', async () => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  const prevNav = globalThis.navigator;
  try {
    // 1. Simulate pure offline mode (no Wi-Fi/4G, GPS only) with approved cached access
    Object.defineProperty(globalThis, 'navigator', { value: { onLine: false }, configurable: true });
    saveCachedAccess({ uid: 'u_off', email: 'runner@gmail.com', status: 'approved', role: 'member' });
    const accessOff = await verifyOrRequestAccess({ account: { uid: 'u_off', email: 'runner@gmail.com', provider: 'google' } });
    assert.equal(accessOff.ok, true);
    assert.equal(accessOff.offline, true);

    // 2. Warm passive GPS lock right before tapping START seeds meter 0 immediately
    let mono = 0;
    let wall = 1700020000000;
    const tr = new RunTracker({
      nowFn: () => mono,
      wallClockFn: () => wall,
      useKalman: false,
      profile: { weightKg: 65, heightCm: 170, age: 26, sex: 'male', thresholdSpeedKmh: 11.5 },
    });
    tr.handleRawPosition({ coords: { latitude: 12.2388, longitude: 109.1967, accuracy: 6, speed: 0, altitude: 5.2 }, timestamp: wall });
    mono += 2000; wall += 2000;
    tr.start();
    assert.equal(tr.points.length, 1, 'Warm GPS lock must be seeded at meter 0 immediately on start()');
    assert.equal(tr.points[0].ele, 5.2);

    // Run 1.2 km (~12 steps x 100m, 35s each = 420s -> ~10.3 km/h) completely offline
    for (let i = 1; i <= 12; i++) {
      mono += 35_000; wall += 35_000;
      tr.handleRawPosition({
        coords: { latitude: 12.2388 + i * 0.0009, longitude: 109.1967, accuracy: 7, speed: 2.86, altitude: 5.2 + i * 0.4 },
        timestamp: wall,
      });
    }
    const snap = tr.getSnapshot();
    assert.ok(snap.distanceM >= 1150 && snap.distanceM <= 1250, `Expected ~1.2km offline GPS distance, got ${snap.distanceM}`);
    assert.equal(snap.elapsedMs, 420_000);
    assert.equal(snap.splits.length, 1);
    assert.ok(snap.caloriesGross >= 70 && snap.caloriesGross <= 110);
    assert.ok(snap.currentPaceSec >= 300 && snap.currentPaceSec <= 380);

    // Save run offline to localStorage
    const rec = tr.stop();
    const savedRun = saveRun(rec);
    assert.equal(savedRun.ok, true);
    assert.equal(loadHistory().length, 1);
    tr.destroy();

    // 3. serializeState / restoreState preserves ele, treadmillMode, stepCount & lastSlopeGradePct
    const tm1 = new RunTracker({ nowFn: () => mono, wallClockFn: () => wall, useKalman: false });
    tm1.setTreadmillMode(true);
    tm1.start();
    tm1.points.push({ lat: 12.24, lng: 109.19, ts: wall, acc: 5, speed: 3, ele: 14.7, cumDist: 0 });
    tm1.lastSlopeGradePct = 6.5;
    tm1.ingestTreadmillStep(wall + 500, 172);
    tm1.ingestTreadmillStep(wall + 1000, 172);
    const snapState = tm1.serializeState();
    assert.equal(snapState.points[0].ele, 14.7);
    tm1.destroy();

    const tm2 = new RunTracker({ nowFn: () => mono, wallClockFn: () => wall, useKalman: false });
    assert.equal(tm2.restoreState(snapState), true);
    assert.equal(tm2.treadmillMode, true);
    assert.equal(tm2.stepCount, 2);
    assert.equal(tm2.lastSlopeGradePct, 6.5);
    assert.equal(tm2.points[0].ele, 14.7);
    tm2.destroy();

    // 4. Lie-fi transient HTTP errors (401/403 proxy/408/429/503) MUST preserve cached approved pass
    Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });
    for (const code of [401, 403, 408, 429, 503]) {
      const lieRes = await verifyOrRequestAccess({
        account: { uid: 'u_off', email: 'runner@gmail.com', provider: 'google' },
        cfg: { projectId: 'nganmoerun' },
        idToken: 'tok-ok',
        fetchFn: async () => ({ ok: false, status: code }),
      });
      assert.equal(lieRes.ok, true, `Transient HTTP ${code} must not lock out cached approved runner`);
      assert.equal(lieRes.offline, true);
    }
  } finally {
    Object.defineProperty(globalThis, 'navigator', { value: prevNav, configurable: true });
    delete globalThis.localStorage;
  }

  // 5. Stale deploy-pages.yml deleted & dlgSos included in closedBy fallback
  assert.equal(fs.existsSync(path.join(ROOT_DIR, '.github/workflows/deploy-pages.yml')), false);
  const appJs = fs.readFileSync(path.join(APP_DIR, 'app.js'), 'utf8');
  assert.ok(appJs.includes('el.dlgOnboarding, el.dlgSos'));
  assert.ok(appJs.includes("if (tracker.state === 'running') return;"));
});

test('v32 Explicit GPS enable button, clickable GPS badge & Vietnamese setup helper dialog', () => {
  const html = fs.readFileSync(path.join(APP_DIR, 'index.html'), 'utf8');
  for (const id of ['btn-enable-gps', 'dlg-gps-help', 'gps-help-status', 'btn-gps-request-now']) {
    assert.ok(html.includes(`id="${id}"`), `Missing #${id} in index.html`);
  }
  assert.ok(html.includes('Dịch vụ định vị') && html.includes('Vị trí chính xác') && html.includes('Các trang web Safari'));
  const appJs = fs.readFileSync(path.join(APP_DIR, 'app.js'), 'utf8');
  assert.ok(appJs.includes('function requestGpsPermissionAndLock'));
  assert.ok(appJs.includes('el.dlgOnboarding, el.dlgSos, el.dlgGpsHelp'));
  assert.ok(appJs.includes("el.btnEnableGps.textContent = '📍 GPS ✓'"));
  const htmlIds = new Set(Array.from(html.matchAll(/\bid="([^"]+)"/g)).map((m) => m[1]));
  const missing = Array.from(appJs.matchAll(/\$\('([^']+)'\)/g)).map((m) => m[1]).filter((id) => !htmlIds.has(id));
  assert.deepEqual(missing, [], `Missing DOM IDs after v32: ${missing.join(', ')}`);
});

test('v33 iPhone Safari GPS 2-stage fallback, warm indoor badge, live debug coords & per-site guide', () => {
  const html = fs.readFileSync(path.join(APP_DIR, 'index.html'), 'utf8');
  assert.ok(html.includes('id="gps-debug-coords"'));
  assert.ok(html.includes('Cài đặt trang web') && html.includes('aA'));
  const css = fs.readFileSync(path.join(APP_DIR, 'styles.css'), 'utf8');
  assert.ok(css.includes('.chip-btn.gps-warm'));
  const trk = fs.readFileSync(path.join(APP_DIR, 'tracker.js'), 'utf8');
  assert.ok(trk.includes('maximumAge: 0, timeout: 20000'));
  const appJs = fs.readFileSync(path.join(APP_DIR, 'app.js'), 'utf8');
  assert.ok(appJs.includes('enableHighAccuracy: false, maximumAge: 60000, timeout: 10000'));
  assert.ok(appJs.includes('chip-btn gps-warm'));
  assert.ok(appJs.includes('ngoài bản đồ NT/BMT nhưng vẫn đo km'));
});

test('v34 Continuous screen-off/phone-off auto-resume, wake-up distance bridge, MediaSession & Chrome guide', () => {
  // 1. Auto-resume after 180s phone-off/tab-kill adds exact +180s & bridges ~500m on wake-up (even acc 65m)
  let mono = 0;
  let wall = 1700030000000;
  const t1 = new RunTracker({ nowFn: () => mono, wallClockFn: () => wall, useKalman: false });
  t1.start();
  t1.handleRawPosition({ coords: { latitude: 12.2388, longitude: 109.1967, accuracy: 6, speed: 3.0 }, timestamp: wall });
  mono += 30_000; wall += 30_000;
  t1.handleRawPosition({ coords: { latitude: 12.2397, longitude: 109.1967, accuracy: 6, speed: 3.0 }, timestamp: wall });
  const savedRunning = t1.serializeState();
  assert.equal(savedRunning.wasRunning, true);
  assert.equal(savedRunning.savedAtWall, wall);
  const lastTsBeforeOff = savedRunning.points[savedRunning.points.length - 1].ts;
  const distBeforeOff = savedRunning.distanceM;
  t1.destroy();

  // Simulate phone screen off / browser killed for 180 seconds
  wall += 180_000;
  mono = 0;
  const t2 = new RunTracker({ nowFn: () => mono, wallClockFn: () => wall, useKalman: false });
  assert.equal(t2.restoreState(savedRunning, { autoContinue: true }), true);
  assert.equal(t2.state, 'running');
  assert.equal(t2.elapsedMs, 210_000);
  assert.equal(t2.lastAccepted.ts, lastTsBeforeOff);

  // Coarse wake-up cell-tower fix (65m, 500m jump) is rejected by v43 anti-teleport guard
  const badBridge = t2.ingestSample({ lat: 12.2442, lng: 109.1967, accuracy: 65, speed: 2.8, ts: wall });
  assert.equal(badBridge.accepted, false, 'Coarse 65m wake-up teleport must be rejected in v43');
  // Valid wake-up satellite fix ~500m further north with 42m accuracy bridges distance cleanly!
  const bridge = t2.ingestSample({ lat: 12.2442, lng: 109.1967, accuracy: 42, speed: 2.8, ts: wall });
  assert.equal(bridge.accepted, true, 'Wake-up fix after >=10s gap with acc <=45m must bridge distance');
  assert.ok(t2.distanceM - distBeforeOff >= 450 && t2.distanceM - distBeforeOff <= 560, `Expected ~500m bridged distance, got ${t2.distanceM - distBeforeOff}`);
  t2.destroy();

  // 2. Manual pause (wasRunning: false) stays paused & does NOT add off-time
  const tp = new RunTracker({ nowFn: () => mono, wallClockFn: () => wall, useKalman: false });
  tp.start();
  mono += 20_000; wall += 20_000;
  tp.pause();
  const savedPaused = tp.serializeState();
  assert.equal(savedPaused.wasRunning, false);
  tp.destroy();

  wall += 120_000;
  const tp2 = new RunTracker({ nowFn: () => mono, wallClockFn: () => wall, useKalman: false });
  assert.equal(tp2.restoreState(savedPaused, { autoContinue: true }), true);
  assert.equal(tp2.state, 'paused');
  assert.equal(tp2.elapsedMs, 20_000);
  tp2.destroy();

  // 3. BackgroundKeepAlive.updateStats safe no-op in Node.js
  const ka = new BackgroundKeepAlive({ enabled: true });
  assert.equal(ka.updateStats('1.25', '00:07:30', '6:00'), false);
  ka.destroy();

  // 4. Native Android service & HTML/JS checks
  const fgs = fs.readFileSync(path.join(ROOT_DIR, 'android/app/src/main/java/com/nganmoe/moerun/GpsForegroundService.kt'), 'utf8');
  assert.ok(fgs.includes('START_REDELIVER_INTENT') && fgs.includes('nativeDistanceM'));
  const html = fs.readFileSync(path.join(APP_DIR, 'index.html'), 'utf8');
  assert.ok(html.includes('Google Chrome (iPhone &amp; Android)') && html.includes('Không hạn chế'));
  const appJs = fs.readFileSync(path.join(APP_DIR, 'app.js'), 'utf8');
  assert.ok(appJs.includes('restoreState(recoveredRun, { autoContinue: true })'));
  assert.ok(appJs.includes("window.addEventListener('beforeunload', flushActiveRun)"));
  const htmlIds = new Set(Array.from(html.matchAll(/\bid="([^"]+)"/g)).map((m) => m[1]));
  const missing = Array.from(appJs.matchAll(/\$\('([^']+)'\)/g)).map((m) => m[1]).filter((id) => !htmlIds.has(id));
  assert.deepEqual(missing, [], `Missing DOM IDs after v34: ${missing.join(', ')}`);
});

test('v35 Offline A* road-graph matching (Nha Trang & BMT real .json.gz), curved distance & zero-loss Android buffer', () => {
  // 1. Load real bundled offline maps (NT & BMT) and verify graph construction + L-shaped street routing
  const ntRaw = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(APP_DIR, 'data/nhatrang-map.json.gz'))).toString('utf8'));
  const ntRouter = new OfflineRoadRouter().loadFromMapData(ntRaw);
  assert.ok(ntRouter.ready && ntRouter.nodeCount > 5000 && ntRouter.edgeCount > 5000, `Unexpected NT graph size: ${ntRouter.nodeCount}n/${ntRouter.edgeCount}e`);

  const tNt0 = performance.now();
  // Diagonal jump from Trần Phú beachfront into Lê Thánh Tôn / Hùng Vương inland grid (forces street turn!)
  const ntMatch = ntRouter.routeBetween(12.2388, 109.1967, 12.2452, 109.1912);
  const ntMs = performance.now() - tNt0;
  assert.equal(ntMatch.matched, true, `NT A* failed: ${ntMatch.reason}`);
  assert.ok(ntMatch.points.length >= 4, `Expected multi-vertex curved path in NT, got ${ntMatch.points.length}`);
  assert.ok(ntMatch.distanceM > ntMatch.chordM * 1.02, `Expected road distance (${ntMatch.distanceM}) > chord (${ntMatch.chordM})`);
  assert.ok(ntMs < 150, `Expected fast NT A* (<150ms), took ${ntMs.toFixed(1)}ms`);

  const bmtRaw = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(APP_DIR, 'data/bmt-map.json.gz'))).toString('utf8'));
  const bmtRouter = new OfflineRoadRouter().loadFromMapData(bmtRaw);
  assert.ok(bmtRouter.ready && bmtRouter.nodeCount > 5000 && bmtRouter.edgeCount > 5000, `Unexpected BMT graph size: ${bmtRouter.nodeCount}n/${bmtRouter.edgeCount}e`);

  const tBmt0 = performance.now();
  // Diagonal jump from Ngã Sáu BMT along Nguyễn Tất Thành (curved roundabout + road turn)
  const bmtMatch = bmtRouter.routeBetween(12.6797, 108.0447, 12.6836, 108.0480);
  const bmtMs = performance.now() - tBmt0;
  assert.equal(bmtMatch.matched, true, `BMT A* failed: ${bmtMatch.reason}`);
  assert.ok(bmtMatch.points.length >= 4, `Expected multi-vertex curved path in BMT, got ${bmtMatch.points.length}`);
  assert.ok(bmtMatch.distanceM > bmtMatch.chordM * 1.02, `Expected road distance (${bmtMatch.distanceM}) > chord (${bmtMatch.chordM})`);
  assert.ok(bmtMs < 150, `Expected fast BMT A* (<150ms), took ${bmtMs.toFixed(1)}ms`);

  // 2. RunTracker with roadMatcher inserts real intermediate curve vertices & accumulates true road distance
  let mono = 0;
  let wall = 1700040000000;
  const straightChordM = haversineMeters(12.2388, 109.1967, 12.2452, 109.1912);
  const trk = new RunTracker({
    nowFn: () => mono,
    wallClockFn: () => wall,
    useKalman: false,
    roadMatcher: (p1, p2) => ntRouter.routeBetween(p1.lat, p1.lng, p2.lat, p2.lng),
  });
  trk.start();
  trk.ingestSample({ lat: 12.2388, lng: 109.1967, accuracy: 6, speed: 3.0, ts: wall });
  // Simulate 280s screen-off gap ending around a street corner
  mono += 280_000;
  wall += 280_000;
  const gapRes = trk.ingestSample({ lat: 12.2452, lng: 109.1912, accuracy: 45, speed: 2.8, ts: wall });
  assert.equal(gapRes.accepted, true);
  assert.ok(trk.points.length >= 4, `Expected snapped road curve points in RunTracker, got ${trk.points.length}`);
  assert.ok(trk.points.some((p) => p.snapped === true), 'Expected intermediate snapped vertices');
  assert.ok(trk.distanceM > straightChordM * 1.02, `Expected true road distance (${trk.distanceM}) > straight chord (${straightChordM})`);
  assert.equal(trk.roadSnappedGaps, 1);
  trk.destroy();

  // 3. snapTrackGapsToRoads repairs saved sparse straight-line history runs
  const oldSparse = [
    [12.2388, 109.1967, 0, 3.0],
    [12.2452, 109.1912, 280, 3.0],
  ];
  const repaired = snapTrackGapsToRoads(oldSparse, ntRouter);
  assert.equal(repaired.changed, true);
  assert.equal(repaired.gapsMatched, 1);
  assert.ok(repaired.addedPoints >= 2);
  assert.ok(repaired.newDistanceM > repaired.oldDistanceM * 1.02);
  assert.ok(repaired.points.length > oldSparse.length);

  // 4. SW precache, Android disk buffer + battery bridge & v35 DOM integrity
  const swText = fs.readFileSync(path.join(APP_DIR, 'sw.js'), 'utf8');
  assert.ok(swText.includes("'./router.js'"), 'sw.js must precache ./router.js');
  const fgs = fs.readFileSync(path.join(ROOT_DIR, 'android/app/src/main/java/com/nganmoe/moerun/GpsForegroundService.kt'), 'utf8');
  assert.ok(fgs.includes('gps_fix_buffer.jsonl') && fgs.includes('appendFixToDisk') && fgs.includes('14400'));
  const mainKt = fs.readFileSync(path.join(ROOT_DIR, 'android/app/src/main/java/com/nganmoe/moerun/MainActivity.kt'), 'utf8');
  assert.ok(mainKt.includes('requestBatteryUnrestricted') && mainKt.includes('getAppVersion(): String = "43.0"'));
  const manifest = fs.readFileSync(path.join(ROOT_DIR, 'android/app/src/main/AndroidManifest.xml'), 'utf8');
  assert.ok(manifest.includes('REQUEST_IGNORE_BATTERY_OPTIMIZATIONS'));
  const html = fs.readFileSync(path.join(APP_DIR, 'index.html'), 'utf8');
  assert.ok(html.includes('🔒 Bỏ túi') && html.includes('id="btn-android-battery"'));
  const appJs = fs.readFileSync(path.join(APP_DIR, 'app.js'), 'utf8');
  const htmlIds = new Set(Array.from(html.matchAll(/\bid="([^"]+)"/g)).map((m) => m[1]));
  const missingV35 = Array.from(appJs.matchAll(/\$\('([^']+)'\)/g)).map((m) => m[1]).filter((id) => !htmlIds.has(id));
  assert.deepEqual(missingV35, [], `Missing DOM IDs after v35: ${missingV35.join(', ')}`);
});

test('v36 Ultra-precision GPS: perpendicular projection, Top-4 multi-candidate A* (BMT cul-de-sac escape), adaptive corner Kalman, stationary drift rejection, 3D slope & GNSS 1Hz', () => {
  // 1. Exact perpendicular segment projection (< 0.1m) & bearing math
  const proj = projectPointToSegment(12.2400, 109.1970, 12.2390, 109.1965, 12.2410, 109.1965);
  assert.ok(proj.t > 0.48 && proj.t < 0.52, `Expected midpoint projection, got t=${proj.t}`);
  assert.ok(Math.abs(proj.distM - haversineMeters(12.2400, 109.1970, proj.lat, proj.lng)) < 0.5);
  assert.ok(Math.abs(computeBearingDeg(12.24, 109.19, 12.25, 109.19)) < 1);
  assert.equal(Math.round(angularDiffDeg(350, 10)), 20);

  // 2. Multi-Candidate Top-4 A* escapes the hard BMT cul-de-sac that v35 rejected!
  const ntRaw = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(APP_DIR, 'data/nhatrang-map.json.gz'))).toString('utf8'));
  const ntRouter = new OfflineRoadRouter().loadFromMapData(ntRaw);
  const tNt0 = performance.now();
  const ntMatch = ntRouter.routeBetween(12.2388, 109.1967, 12.2452, 109.1912, { prevBearingDeg: 0 });
  const ntMs = performance.now() - tNt0;
  assert.equal(ntMatch.matched, true, `NT Top-4 A* failed: ${ntMatch.reason}`);
  assert.ok(ntMatch.distanceM >= ntMatch.chordM * 1.0 && ntMatch.distanceM <= ntMatch.chordM * 1.8);
  assert.ok(ntMs < 150, `NT A* too slow: ${ntMs.toFixed(1)}ms`);

  const bmtRaw = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(APP_DIR, 'data/bmt-map.json.gz'))).toString('utf8'));
  const bmtRouter = new OfflineRoadRouter().loadFromMapData(bmtRaw);
  const tBmt0 = performance.now();
  // Previously failed with detour_too_long (4.15km) when snapping only to nearest single node!
  const bmtHard = bmtRouter.routeBetween(12.6797, 108.0447, 12.6852, 108.0410);
  const bmtMs = performance.now() - tBmt0;
  assert.equal(bmtHard.matched, true, `BMT cul-de-sac Top-4 A* failed: ${bmtHard.reason}`);
  assert.ok(bmtHard.distanceM >= bmtHard.chordM * 1.0 && bmtHard.distanceM <= bmtHard.chordM * 2.2, `Unexpected BMT hard dist: ${bmtHard.distanceM} vs chord ${bmtHard.chordM}`);
  assert.ok(bmtMs < 150, `BMT hard A* too slow: ${bmtMs.toFixed(1)}ms`);

  // 3. Adaptive corner-preserving Kalman tracks 90° corner tighter than stationary mode
  const kfCorner = new GpsKalmanFilter({ qMps: 3.0, maxGapSec: 15 });
  const kfSlow = new GpsKalmanFilter({ qMps: 3.0, maxGapSec: 15 });
  kfCorner.update(12.2400, 109.1965, 8, 1000, { speedMps: 3.0, headingChangeDeg: 0 });
  kfSlow.update(12.2400, 109.1965, 8, 1000, { speedMps: 0.2, headingChangeDeg: 0 });
  const cRes = kfCorner.update(12.2400, 109.1972, 8, 3000, { speedMps: 3.0, headingChangeDeg: 90 });
  const sRes = kfSlow.update(12.2400, 109.1972, 8, 3000, { speedMps: 0.2, headingChangeDeg: 0 });
  assert.ok(cRes.lng > sRes.lng, 'Corner-adaptive Kalman must follow sharp 90° turn closer than stationary mode');

  // 4. RunTracker rejects stationary micro-drift, adds 3D slope distance & saves precision metadata
  let mono = 0;
  let wall = 1700050000000;
  const trk = new RunTracker({ nowFn: () => mono, wallClockFn: () => wall, useKalman: false });
  trk.start();
  trk.ingestSample({ lat: 12.2388, lng: 109.1967, accuracy: 6, speed: 0.1, ele: 10, ts: wall });
  // Standing still with small 0.9m drift -> must NOT accumulate distance
  mono += 2000; wall += 2000;
  const driftRes = trk.ingestSample({ lat: 12.238808, lng: 109.1967, accuracy: 5, speed: 0.1, ele: 10, ts: wall });
  assert.equal(driftRes.accepted, false, 'Jitter below floor should be rejected');
  // Genuine uphill climb ~100m horizontal + 12m climb -> 3D hypot > horizontal
  const horizM = haversineMeters(12.2388, 109.1967, 12.2397, 109.1967);
  mono += 35_000; wall += 35_000;
  trk.ingestSample({ lat: 12.2397, lng: 109.1967, accuracy: 6, speed: 3.0, ele: 22, ts: wall });
  assert.ok(trk.distanceM > horizM + 0.5, `Expected 3D slope distance (${trk.distanceM}) > horizontal (${horizM})`);
  const rec = trk.buildSessionRecord();
  assert.ok(Number.isFinite(rec.precisionPct) && rec.precisionPct >= 50 && rec.precisionPct <= 99);
  assert.ok(rec.precisionLabel && rec.precisionLabel.length > 5);
  assert.equal(rec.avgAccuracyM, 6);
  trk.destroy();

  // 5. Outlier rejection & precision evaluation
  const noisy = [
    [12.2388, 109.1967, 0, 3.0],
    [12.2395, 109.1975, 1, 3.0], // single-point spike (~115m jump and back!)
    [12.23885, 109.1967, 2, 3.0],
    [12.23890, 109.1967, 4, 3.0],
  ];
  const cleaned = cleanTrackOutliers(noisy);
  assert.equal(cleaned.removedCount, 1);
  assert.equal(cleaned.points.length, 3);
  const gapPrec = evaluateTrackPrecision([[12.2388, 109.1967, 0, 3.0], [12.2410, 109.1967, 90, 3.0]]);
  assert.equal(gapPrec.grade, 'low');
  assert.ok(gapPrec.unmatchedGapCount >= 1);

  // 6. Android GNSS 1Hz + GnssStatus satellite count + stale-fix rejection & DOM integrity
  const fgs = fs.readFileSync(path.join(ROOT_DIR, 'android/app/src/main/java/com/nganmoe/moerun/GpsForegroundService.kt'), 'utf8');
  assert.ok(fgs.includes('0f') && fgs.includes('GnssStatus.Callback') && fgs.includes('usedSatellites') && fgs.includes('elapsedRealtimeNanos'));
  const mainKt = fs.readFileSync(path.join(ROOT_DIR, 'android/app/src/main/java/com/nganmoe/moerun/MainActivity.kt'), 'utf8');
  assert.ok(mainKt.includes('getSatelliteCount()'));
  const html = fs.readFileSync(path.join(APP_DIR, 'index.html'), 'utf8');
  const appJs = fs.readFileSync(path.join(APP_DIR, 'app.js'), 'utf8');
  const htmlIds = new Set(Array.from(html.matchAll(/\bid="([^"]+)"/g)).map((m) => m[1]));
  const missingV36 = Array.from(appJs.matchAll(/\$\('([^']+)'\)/g)).map((m) => m[1]).filter((id) => !htmlIds.has(id));
  assert.deepEqual(missingV36, [], `Missing DOM IDs after v36: ${missingV36.join(', ')}`);
});

test('v37 Proof-First Super Suite: 6 live offline verification checks (NT & BMT), GPS audit log, Run Deep-Dive splits/zones/formulas, Race Pacing & Analytics Pro', () => {
  // 1. Live proof suite passes 6/6 on BOTH real bundled city maps (NT & BMT)
  const ntRaw = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(APP_DIR, 'data/nhatrang-map.json.gz'))).toString('utf8'));
  const ntRouter = new OfflineRoadRouter().loadFromMapData(ntRaw);
  const ntProof = runLiveProofSuite({ router: ntRouter, cityId: 'nhatrang', profile: { weightKg: 68, heightCm: 173, age: 25, sex: 'male' } });
  assert.equal(ntProof.allPassed, true, `NT proof suite failed: ${JSON.stringify(ntProof.checks.filter((c) => !c.passed))}`);
  assert.equal(ntProof.passedCount, 6);
  assert.ok(ntProof.mapProof && ntProof.mapProof.roadM > ntProof.mapProof.chordM && ntProof.mapProof.vertices >= 4);

  const bmtRaw = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(APP_DIR, 'data/bmt-map.json.gz'))).toString('utf8'));
  const bmtRouter = new OfflineRoadRouter().loadFromMapData(bmtRaw);
  const bmtProof = runLiveProofSuite({ router: bmtRouter, cityId: 'bmt', profile: { weightKg: 65, heightCm: 170, age: 26, sex: 'male' } });
  assert.equal(bmtProof.allPassed, true, `BMT proof suite failed: ${JSON.stringify(bmtProof.checks.filter((c) => !c.passed))}`);
  assert.equal(bmtProof.passedCount, 6);
  assert.ok(bmtProof.mapProof && bmtProof.mapProof.roadM > bmtProof.mapProof.chordM);

  // 2. RunTracker gpsAudit records accepted/rejected/slope3d/roadSnapped & recentFixes
  let mono = 0;
  let wall = 1700080000000;
  const trk = new RunTracker({
    nowFn: () => mono,
    wallClockFn: () => wall,
    useKalman: false,
    roadMatcher: (p1, p2, opts) => ntRouter.routeBetween(p1.lat, p1.lng, p2.lat, p2.lng, opts),
  });
  trk.start();
  trk.ingestSample({ lat: 12.2388, lng: 109.1967, accuracy: 6, speed: 3.0, ele: 10, ts: wall });
  // Rejected low-accuracy fix
  mono += 2000; wall += 2000;
  trk.ingestSample({ lat: 12.2390, lng: 109.1967, accuracy: 120, speed: 3.0, ts: wall });
  // Rejected spike fix
  mono += 2000; wall += 2000;
  trk.ingestSample({ lat: 12.2480, lng: 109.2050, accuracy: 6, speed: 3.0, ts: wall });
  // Accepted curved corner jump snapped via A* with +10m elevation
  mono += 260_000; wall += 260_000;
  trk.ingestSample({ lat: 12.2452, lng: 109.1912, accuracy: 10, speed: 3.2, ele: 20, ts: wall });
  const snap = trk.getSnapshot();
  assert.ok(snap.gpsAudit.rawFixes === 4 && snap.gpsAudit.acceptedFixes === 2);
  assert.equal(snap.gpsAudit.rejected.low_accuracy, 1);
  assert.equal(snap.gpsAudit.rejected.spike, 1);
  assert.equal(snap.gpsAudit.roadSnappedGaps, 1);
  assert.ok(snap.gpsAudit.roadSnappedBonusM > 10);
  assert.ok(snap.gpsAudit.slope3dBonusM > 0);
  assert.ok(snap.gpsAudit.recentFixes.length === 4);
  const rec = trk.buildSessionRecord();
  assert.equal(rec.audit.rejectedTotal, 2);
  assert.equal(rec.audit.snappedGaps, 1);
  trk.destroy();

  // 3. analyzeRunDeepDive splits, negative split pacing, 5 zones summing to 100%, profile & formulas
  const sampleRun = {
    distanceM: 3100,
    durationMs: 1050_000,
    avgSpeedKmh: 10.63,
    avgPaceSec: 339,
    caloriesGross: 230,
    rTSS: 30,
    points: [
      [12.2388, 109.1967, 0, 2.7, 5],
      [12.2478, 109.1967, 360, 2.8, 7],
      [12.2568, 109.1967, 710, 3.0, 9],
      [12.2658, 109.1967, 1030, 3.3, 6],
    ],
  };
  const deep = analyzeRunDeepDive(sampleRun, { weightKg: 65, heightCm: 170, age: 26, sex: 'male' });
  assert.equal(deep.splits.length, 3);
  assert.ok(deep.pacingLabel.includes('Negative Split'));
  assert.equal(deep.zones.length, 5);
  assert.equal(deep.zones.reduce((s, z) => s + z.pct, 0), 100);
  assert.ok(deep.profileSeries.length >= 2);
  assert.ok(deep.formulas.length >= 5);

  // 4. Negative-Split Race Pacing Plan sums exactly to target finish time
  const plan = buildRacePacingPlan({ targetKm: 5, finishSec: 1500, tempC: 31, humidityPct: 78, weightKg: 65 });
  assert.equal(plan.splits.length, 5);
  assert.equal(plan.splits.reduce((s, x) => s + x.segSec, 0), 1500);
  assert.ok(plan.splits[4].paceSec < plan.splits[0].paceSec, 'Last km should be faster than first km (Negative Split)');

  // 5. drawRunProfileChart runs cleanly on mock Canvas 2D
  const noop = () => {};
  const mockCtx = {
    setTransform: noop, fillRect: noop, beginPath: noop, moveTo: noop, lineTo: noop,
    closePath: noop, stroke: noop, fill: noop, fillText: noop,
  };
  const mockCanvas = {
    width: 0, height: 0, clientWidth: 320, clientHeight: 160,
    getBoundingClientRect: () => ({ width: 320, height: 160 }),
    getContext: () => mockCtx,
  };
  drawRunProfileChart(mockCanvas, deep.profileSeries, 'dark');

  // 6. SW precache, clean version strings (no stale v34) & 100% DOM ID integrity
  const swText = fs.readFileSync(path.join(APP_DIR, 'sw.js'), 'utf8');
  assert.ok(swText.includes("'./proof.js'"), 'sw.js must precache ./proof.js');
  const html = fs.readFileSync(path.join(APP_DIR, 'index.html'), 'utf8');
  assert.ok(!html.includes('MoeRun-v34-android.apk'), 'Stale v34 APK reference must be updated');
  assert.ok(html.includes('MoeRun-v43-android.apk'));
  assert.ok(html.includes('id="dlg-proof-lab"') && html.includes('id="dlg-run-detail"'));
  assert.ok(html.includes('34 công trình Google Scholar DOI'));
  const appJs = fs.readFileSync(path.join(APP_DIR, 'app.js'), 'utf8');
  const htmlIds = new Set(Array.from(html.matchAll(/\bid="([^"]+)"/g)).map((m) => m[1]));
  const missingV37 = Array.from(appJs.matchAll(/\$\('([^']+)'\)/g)).map((m) => m[1]).filter((id) => !htmlIds.has(id));
  assert.deepEqual(missingV37, [], `Missing DOM IDs after v37: ${missingV37.join(', ')}`);
});

test('v38 Offline Street Route Builder (NT & BMT), Turn-by-Turn Navigation + Off-Route Alert, Readiness Score & Recovery Hours', () => {
  const ntRaw = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(APP_DIR, 'data/nhatrang-map.json.gz'))).toString('utf8'));
  const ntRouter = new OfflineRoadRouter().loadFromMapData(ntRaw);
  // 3-point closed loop in Nha Trang
  const ntLoop = buildPlannedStreetRoute(
    [[12.2388, 109.1967], [12.2452, 109.1912], [12.2465, 109.1965], [12.2388, 109.1967]],
    ntRouter,
    { weightKg: 65, calcSpeedKmh: 10 }
  );
  assert.equal(ntLoop.snappedLegs, 3);
  assert.equal(ntLoop.totalLegs, 3);
  assert.ok(ntLoop.pathPts.length >= 8, `Expected curved street path, got ${ntLoop.pathPts.length}`);
  assert.ok(ntLoop.distanceM > 1000 && ntLoop.estMin >= 5 && ntLoop.estKcal > 50);
  assert.ok(ntLoop.turns.length >= 2 && ntLoop.turns[ntLoop.turns.length - 1].action === 'Về đích');

  const bmtRaw = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(APP_DIR, 'data/bmt-map.json.gz'))).toString('utf8'));
  const bmtRouter = new OfflineRoadRouter().loadFromMapData(bmtRaw);
  const bmtRoute = buildPlannedStreetRoute([[12.6797, 108.0447], [12.6881, 108.0522]], bmtRouter);
  assert.equal(bmtRoute.snappedLegs, 1);
  assert.ok(bmtRoute.pathPts.length >= 4 && bmtRoute.distanceM > 1000);

  // Live navigation: on-route vs off-route (> 38m)
  const onPos = { lat: ntLoop.pathPts[1][0], lng: ntLoop.pathPts[1][1] };
  const navOn = evaluateLiveNavigation(onPos, ntLoop.pathPts, ntLoop.turns);
  assert.equal(navOn.active, true);
  assert.equal(navOn.offRoute, false);
  assert.ok(navOn.remainingM > 500 && navOn.cueText.length > 3);

  const offPos = { lat: ntLoop.pathPts[1][0] + 0.001, lng: ntLoop.pathPts[1][1] + 0.001 }; // ~150m away
  const navOff = evaluateLiveNavigation(offPos, ntLoop.pathPts, ntLoop.turns);
  assert.equal(navOff.offRoute, true);
  assert.ok(navOff.offRouteM > 80 && navOff.cueText.includes('Lệch cung'));

  // Planned route GPX export
  const gpx = buildPlannedRouteGpx(ntLoop, 'TP. Nha Trang');
  assert.ok(gpx.includes('xmlns="http://www.topografix.com/GPX/1/1"') && gpx.includes('<trkpt '));

  // Readiness Score & Recovery Hours
  const nowMs = Date.UTC(2026, 11, 27, 14, 0, 0);
  const rdFresh = computeTrainingReadiness({ runs: [], gymState: {}, profile: {}, nowMs });
  assert.ok(rdFresh.score >= 70 && rdFresh.recoveryHoursRemaining === 0);

  const rdTired = computeTrainingReadiness({
    runs: [{
      startedAt: nowMs - 2 * 3600_000,
      endedAt: nowMs - 3600_000, // 1h ago
      distanceM: 12000,
      durationMs: 3600_000,
      rTSS: 115,
      rpe: 9,
      splits: [{ km: 1, splitSec: 300 }, { km: 2, splitSec: 305 }, { km: 3, splitSec: 298 }],
    }],
    gymState: {},
    profile: {},
    nowMs,
  });
  assert.ok(rdTired.score < rdFresh.score && rdTired.recoveryHoursRemaining >= 20);
  assert.ok(rdTired.consistencyPct >= 90 && rdTired.consistencyPct <= 100);

  // SW precache, map helpers & 100% DOM ID integrity
  const swText = fs.readFileSync(path.join(APP_DIR, 'sw.js'), 'utf8');
  assert.ok(swText.includes("'./coach.js'"), 'sw.js must precache ./coach.js');
  const mapJs = fs.readFileSync(path.join(APP_DIR, 'map.js'), 'utf8');
  assert.ok(mapJs.includes('setPlannedRoute') && mapJs.includes('screenToLatLng'));
  const html = fs.readFileSync(path.join(APP_DIR, 'index.html'), 'utf8');
  const appJs = fs.readFileSync(path.join(APP_DIR, 'app.js'), 'utf8');
  const htmlIds = new Set(Array.from(html.matchAll(/\bid="([^"]+)"/g)).map((m) => m[1]));
  const missingV38 = Array.from(appJs.matchAll(/\$\('([^']+)'\)/g)).map((m) => m[1]).filter((id) => !htmlIds.has(id));
  assert.deepEqual(missingV38, [], `Missing DOM IDs after v38: ${missingV38.join(', ')}`);
});

test('v39 Strava-grade smoothness: GPU batched road strokes, camera flyTo/inertia/focal-zoom, idle router build, content-visibility & tabular-nums', () => {
  const mapJs = fs.readFileSync(path.join(APP_DIR, 'map.js'), 'utf8');
  assert.ok(mapJs.includes('flyTo(') && mapJs.includes('zoomAtScreen('));
  assert.ok(mapJs.includes('this._velX') && mapJs.includes('this._gpsAnim') && mapJs.includes('appendPoly('));
  assert.ok(!mapJs.includes('tracePoly(r.pts, false);\n          ctx.stroke();'), 'Roads must be batched per tier instead of individual stroke() calls');

  const appJs = fs.readFileSync(path.join(APP_DIR, 'app.js'), 'utf8');
  assert.ok(appJs.includes('function scheduleIdle(') && appJs.includes('function setTextFast(') && appJs.includes('function hapticTap('));
  assert.ok(appJs.includes('disableDoubleTapZoom = routePlanMode'));

  const css = fs.readFileSync(path.join(APP_DIR, 'styles.css'), 'utf8');
  assert.ok(css.includes('content-visibility: auto') && css.includes('overscroll-behavior-y: contain'));
  assert.ok(css.includes('font-variant-numeric: tabular-nums') && css.includes('@keyframes viewFadeIn'));
  const glassMatch = css.match(/\.glass-card\s*\{[^}]*\}/);
  assert.ok(glassMatch && !glassMatch[0].includes('backdrop-filter'), '.glass-card must avoid backdrop-filter for 120fps scrolling');

  const html = fs.readFileSync(path.join(APP_DIR, 'index.html'), 'utf8');
  const htmlIds = new Set(Array.from(html.matchAll(/\bid="([^"]+)"/g)).map((m) => m[1]));
  const missingV39 = Array.from(appJs.matchAll(/\$\('([^']+)'\)/g)).map((m) => m[1]).filter((id) => !htmlIds.has(id));
  assert.deepEqual(missingV39, [], `Missing DOM IDs after v39: ${missingV39.join(', ')}`);
});

test('v40 Strava Offline Segments (10 NT & BMT segments), Live Sprint Detection & 60fps Flyby Replay', () => {
  assert.equal(OFFLINE_SEGMENTS.length, 10);
  assert.equal(getSegmentsForCity('nhatrang').length, 5);
  assert.equal(getSegmentsForCity('bmt').length, 5);

  // Build synthetic full Trần Phú run from DEMO_ROUTE_TRAN_PHU (~720s total, ~2470m)
  const pts = DEMO_ROUTE_TRAN_PHU.map(([lat, lng], i) => [lat, lng, i * 70, 3.8]);
  const run = { id: 'seg_test_1', startedAt: 1700090000000, points: pts };
  const hits = matchRunSegments(run, getSegmentsForCity('nhatrang'));
  assert.ok(hits.some((h) => h.segmentId === 'nt_seg_quangtruong'), 'Expected Trần Phú sprint segment match');
  assert.ok(hits.some((h) => h.segmentId === 'nt_seg_tranphu_full'), 'Expected Trần Phú 2.5K full segment match');
  const fullHit = hits.find((h) => h.segmentId === 'nt_seg_tranphu_full');
  assert.ok(['gold', 'silver', 'bronze'].includes(fullHit.medal.key));

  // Shortcut with <72% coverage must NOT match
  const badShortcut = { id: 'bad', points: [[12.2388, 109.1967, 0], [12.2610, 109.1972, 600]] };
  const badHits = matchRunSegments(badShortcut, [{
    id: 'fake_long', city: 'nhatrang', name: 'Long', start: [12.2388, 109.1967], end: [12.2610, 109.1972], distM: 5000, goldSec: 900, silverSec: 1100, bronzeSec: 1300,
  }]);
  assert.equal(badHits.length, 0);

  // Leaderboard aggregates PR & attempts
  const lb = computeSegmentLeaderboards([run], 'nhatrang');
  const tpRow = lb.find((r) => r.id === 'nt_seg_tranphu_full');
  assert.equal(tpRow.attempts, 1);
  assert.ok(tpRow.bestSec > 0 && tpRow.bestMedal);

  // Live sprint detection: start -> active -> finish
  const evStart = evaluateLiveSegment({ lat: 12.2388, lng: 109.1967 }, 'nhatrang', null, 1000);
  assert.equal(evStart.status, 'started');
  const evMid = evaluateLiveSegment({ lat: 12.2440, lng: 109.1964 }, 'nhatrang', { segment: evStart.segment, startedAtMs: 1000 }, 151_000);
  assert.equal(evMid.status, 'active');
  const evEnd = evaluateLiveSegment({ lat: 12.2484, lng: 109.1963 }, 'nhatrang', { segment: evStart.segment, startedAtMs: 1000 }, 261_000);
  assert.equal(evEnd.status, 'finished');
  assert.equal(evEnd.medal.key, 'gold');

  // SW precache, map replay & 100% DOM ID integrity
  const swText = fs.readFileSync(path.join(APP_DIR, 'sw.js'), 'utf8');
  assert.ok(swText.includes("'./segments.js'"), 'sw.js must precache ./segments.js');
  const mapJs = fs.readFileSync(path.join(APP_DIR, 'map.js'), 'utf8');
  assert.ok(mapJs.includes('startReplay(') && mapJs.includes('stopReplay('));
  const html = fs.readFileSync(path.join(APP_DIR, 'index.html'), 'utf8');
  const appJs = fs.readFileSync(path.join(APP_DIR, 'app.js'), 'utf8');
  const htmlIds = new Set(Array.from(html.matchAll(/\bid="([^"]+)"/g)).map((m) => m[1]));
  const missingV40 = Array.from(appJs.matchAll(/\$\('([^']+)'\)/g)).map((m) => m[1]).filter((id) => !htmlIds.has(id));
  assert.deepEqual(missingV40, [], `Missing DOM IDs after v40: ${missingV40.join(', ')}`);
});

test('v41 Conflict-free audit, lightweight optimized Gym assets (< 2 MB), speakVi fix & clean run toolbar', () => {
  const appJs = fs.readFileSync(path.join(APP_DIR, 'app.js'), 'utf8');
  const mapJs = fs.readFileSync(path.join(APP_DIR, 'map.js'), 'utf8');
  const stylesCss = fs.readFileSync(path.join(APP_DIR, 'styles.css'), 'utf8');
  const html = fs.readFileSync(path.join(APP_DIR, 'index.html'), 'utf8');
  const adminHtml = fs.readFileSync(path.join(APP_DIR, 'admin.html'), 'utf8');

  // 1) speakVi defined & no ReferenceError, duplicate blocks collapsed
  assert.ok(appJs.includes('function speakVi('), 'Expected speakVi helper in app.js');
  assert.equal((appJs.match(/new SpeechSynthesisUtterance\(/g) || []).length, 1, 'Expected single speechSynthesis wrapper');

  // 2) Google-only account gate consistency (accLocalForm stays hidden)
  assert.ok(!appJs.includes('accLocalForm.hidden = false'), 'accLocalForm must stay hidden for Google-only gate');

  // 3) Nav overlay preserved on run start & cleared on city switch / treadmill
  assert.ok(mapJs.includes('clearOverlays({ keepPlanned = false } = {})'), 'map.clearOverlays must support keepPlanned');
  assert.ok(appJs.includes('clearOverlays({ keepPlanned: Boolean(activeNavRoute) })'), 'startRunImmediate must keep activeNavRoute');
  assert.ok(appJs.includes('btnMoreTools') && appJs.includes('runExtraTools'), 'Expected collapsed extra tools toggle');
  assert.ok(html.includes('id="btn-more-tools"') && html.includes('id="run-extra-tools" class="run-tools-bar run-extra-tools" hidden'));
  assert.ok(adminHtml.includes('?v=43') && adminHtml.includes('v43'));

  // 4) Dead CSS rules removed
  assert.ok(!stylesCss.includes('.gym-canvas'), 'Dead .gym-canvas CSS must be removed');
  assert.ok(!stylesCss.includes('.acc-local-form'), 'Dead .acc-local-form CSS must be removed');

  // 5) 50 Gym JPEGs compressed & valid (JPEG header 0xFF 0xD8, > 5 KB each, total < 2.1 MB)
  const gymDir = path.join(APP_DIR, 'assets', 'gym');
  const jpgs = fs.readdirSync(gymDir).filter((f) => f.endsWith('.jpg'));
  assert.equal(jpgs.length, 50);
  let gymBytes = 0;
  for (const name of jpgs) {
    const buf = fs.readFileSync(path.join(gymDir, name));
    assert.equal(buf[0], 0xFF, `${name} invalid JPEG header byte 0`);
    assert.equal(buf[1], 0xD8, `${name} invalid JPEG header byte 1`);
    assert.ok(buf.length > 5000, `${name} too small (${buf.length} B)`);
    gymBytes += buf.length;
  }
  assert.ok(gymBytes < 2_100_000, `Expected Gym assets < 2.1 MB, got ${gymBytes} B`);

  // 6) 100% DOM ID integrity
  const htmlIds = new Set(Array.from(html.matchAll(/\bid="([^"]+)"/g)).map((m) => m[1]));
  const missingV41 = Array.from(appJs.matchAll(/\$\('([^']+)'\)/g)).map((m) => m[1]).filter((id) => !htmlIds.has(id));
  assert.deepEqual(missingV41, [], `Missing DOM IDs after v41: ${missingV41.join(', ')}`);
});

test('v42 Multi-Machine Gym Catalog (48 exercises, 6 equipment types), 3-Track Hybrid Plans & Ultra-Lightweight Lazy Load', async () => {
  const catalog = await import('../app/gym-catalog.js');
  const {
    EQUIPMENT_FILTERS,
    GYM_MACHINE_LIBRARY,
    filterGymExercises,
    getExerciseEquipmentMeta,
    RUNNING_MESOCYCLE_WEEKS,
    buildConcurrentWeeklyPlan,
    GYM_MACHINE_PLANS,
  } = catalog;

  // 1) 48 exercises across 6 equipment types, >=20 machine/cable/smith exercises
  assert.equal(GYM_MACHINE_LIBRARY.length, 48);
  assert.equal(EQUIPMENT_FILTERS.length, 7); // all + 6 types
  const eqTypes = new Set(GYM_MACHINE_LIBRARY.map((x) => x.equipment));
  for (const reqEq of ['machine', 'cable', 'smith', 'barbell', 'dumbbell', 'bodyweight']) {
    assert.ok(eqTypes.has(reqEq), `Missing equipment type: ${reqEq}`);
  }
  const machineCableSmith = GYM_MACHINE_LIBRARY.filter((x) => ['machine', 'cable', 'smith'].includes(x.equipment));
  assert.ok(machineCableSmith.length >= 25, `Expected >=25 machine/cable/smith exercises, got ${machineCableSmith.length}`);

  // Every exercise maps to existing 50 real-human photos & has setup + alt machine + positive load when weighted
  const uniqueIds = new Set();
  for (const ex of GYM_MACHINE_LIBRARY) {
    assert.ok(!uniqueIds.has(ex.id), `Duplicate gym exercise id: ${ex.id}`);
    uniqueIds.add(ex.id);
    const photos = getExercisePhotos(ex.animKey);
    assert.equal(photos.length, 2);
    for (const rel of photos) assert.ok(fs.existsSync(path.resolve(APP_DIR, rel)), `Missing photo ${rel}`);
    const meta = getExerciseEquipmentMeta(ex);
    assert.ok(meta.machineSetup.length >= 10, `Missing machineSetup on ${ex.id}`);
    assert.ok(meta.altMachine.length >= 5, `Missing altMachine on ${ex.id}`);
    if (ex.bwRatio > 0) {
      const sug = computeSuggestedGymLoad(ex, { weightKg: 70, levelId: 'intermediate_10k', sex: 'male' });
      assert.ok(sug.weightKg >= 2, `Expected weighted load for ${ex.id}`);
    }
  }

  // 2) Diacritic-insensitive Vietnamese search & equipment filter
  assert.ok(filterGymExercises(GYM_MACHINE_LIBRARY, { query: 'leg press' }).some((x) => x.id === 'mc_leg_press'));
  assert.ok(filterGymExercises(GYM_MACHINE_LIBRARY, { query: 'cap', equipment: 'cable' }).length >= 8);
  assert.ok(filterGymExercises(GYM_MACHINE_LIBRARY, { query: 'smith' }).length >= 2);
  assert.ok(filterGymExercises(GYM_MACHINE_LIBRARY, { query: 'dui sau' }).some((x) => x.id === 'mc_seat_curl'));

  // 3) 3-Track Hybrid Plans & volume aggregation including machine library exercises
  assert.equal(RUNNING_MESOCYCLE_WEEKS.length, 4);
  assert.equal(GYM_MACHINE_PLANS.length, 3);
  for (const lv of RUNNING_LEVELS) {
    const c = buildConcurrentWeeklyPlan(lv, 'health');
    assert.ok(c.days.length >= 5 && c.days.some((d) => Boolean(d.gymSplitId)));
  }
  const vols = computeWeeklyMuscleVolume(
    { setLogs: { mc_leg_press: [{ kg: 80, reps: 10, done: true }, { kg: 80, reps: 10, done: true }] } },
    GYM_PPL_SPLITS,
    GYM_MACHINE_LIBRARY
  );
  assert.ok(vols.find((v) => v.key === 'legs').sets >= 2);

  // 4) Lazy-loaded, precached, zero extra image bloat & total app/ < 2.65 MB
  const swText = fs.readFileSync(path.join(APP_DIR, 'sw.js'), 'utf8');
  const appJs = fs.readFileSync(path.join(APP_DIR, 'app.js'), 'utf8');
  const html = fs.readFileSync(path.join(APP_DIR, 'index.html'), 'utf8');
  assert.ok(swText.includes("'./gym-catalog.js'"), 'sw.js must precache ./gym-catalog.js');
  assert.ok(appJs.includes("import('./gym-catalog.js')"), 'app.js must lazy-load gym-catalog.js');
  assert.ok(!/from\s+['"]\.\/gym-catalog\.js['"]/.test(appJs), 'app.js must NOT statically import gym-catalog.js');
  assert.equal(fs.readdirSync(path.join(APP_DIR, 'assets', 'gym')).filter((f) => f.endsWith('.jpg')).length, 50);
  assert.ok(html.includes('id="gym-equip-filter"') && html.includes('id="inp-gym-search"'));
  assert.ok(html.includes('id="plan-track-bar"') && html.includes('id="plan-sub-bar"'));
  assert.ok(html.includes('loading="lazy" decoding="async"'));
  assert.ok(html.includes('34 công trình Google Scholar DOI'));

  const calcDirSize = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((sum, ent) => {
    const p = path.join(d, ent.name);
    return sum + (ent.isDirectory() ? calcDirSize(p) : fs.statSync(p).size);
  }, 0);
  const appBytes = calcDirSize(APP_DIR);
  assert.ok(appBytes < 2_650_000, `Expected app/ < 2.65 MB, got ${appBytes} B`);

  const htmlIds = new Set(Array.from(html.matchAll(/\bid="([^"]+)"/g)).map((m) => m[1]));
  const missingV42 = Array.from(appJs.matchAll(/\$\('([^']+)'\)/g)).map((m) => m[1]).filter((id) => !htmlIds.has(id));
  assert.deepEqual(missingV42, [], `Missing DOM IDs after v42: ${missingV42.join(', ')}`);
});

test('v43 Anti-Teleport GPS, Live Continuous Road-Snapping, Screen-Off Auto-Repair & Music-Safe Audio (Android/iPhone)', async () => {
  const { loadMusicSafe } = await import('../app/storage.js');
  const { GymTempoCoach } = await import('../app/features.js');
  const ntData = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(APP_DIR, 'data', 'nhatrang-map.json.gz'))).toString('utf8'));
  const ntRouter = new OfflineRoadRouter().loadFromMapData(ntData);

  // 1) Garbage ±180m jump / 50m/s teleport must NOT overwrite tracker.lastPosition while running
  let mono = 0;
  let wall = 1700200000000;
  const tr = new RunTracker({
    nowFn: () => mono,
    wallClockFn: () => wall,
    useKalman: false,
    roadMatcher: (p1, p2, opts) => ntRouter.routeBetween(p1.lat, p1.lng, p2.lat, p2.lng, opts),
    roadSnapper: (lat, lng, opts) => ntRouter.snapPoint(lat, lng, opts),
  });
  tr.start();
  tr.handleRawPosition({ coords: { latitude: 12.2388, longitude: 109.1967, accuracy: 6, speed: 3.0 }, timestamp: wall });
  const goodLat = tr.lastPosition.lat;
  const goodLng = tr.lastPosition.lng;

  mono += 2000; wall += 2000;
  tr.handleRawPosition({ coords: { latitude: 12.2480, longitude: 109.2080, accuracy: 180, speed: 3.0 }, timestamp: wall });
  assert.ok(Math.abs(tr.lastPosition.lat - goodLat) < 1e-4 && Math.abs(tr.lastPosition.lng - goodLng) < 1e-4, 'Coarse jump must not overwrite lastPosition');

  // 2) Single-point 90m multipath glitch in 2s rejected by 2-fix teleport confirmation
  mono += 2000; wall += 2000;
  tr.handleRawPosition({ coords: { latitude: 12.2396, longitude: 109.1967, accuracy: 12, speed: 3.0 }, timestamp: wall });
  assert.equal(tr.points.length, 1, 'Single >55m jump must wait for confirmation fix');

  // Genuine continuous run along Trần Phú snaps sideways noise onto road centerline
  const baseLat = 12.2388;
  const baseLng = 109.1967;
  const rawOff = ntRouter.snapPoint(baseLat + 0.001, baseLng + 0.00011, { maxSnapDistM: 30 });
  assert.equal(rawOff.snapped, true, 'snapPoint must snap off-road noise to Trần Phú');
  assert.ok(rawOff.distM > 1 && rawOff.distM < 30);
  const cont = ntRouter.snapPoint(baseLat + 0.0015, baseLng + 0.00010, { maxSnapDistM: 30, prevEdgeIdx: rawOff.edgeIdx, prevBearingDeg: 0 });
  assert.equal(cont.snapped, true);

  mono += 3000; wall += 3000;
  tr.handleRawPosition({ coords: { latitude: 12.2390, longitude: 109.1968, accuracy: 7, speed: 3.2 }, timestamp: wall });
  assert.ok(tr.points.length >= 2);
  tr.destroy();

  // 3) repairUnmatchedGaps retroactively restores curved street points across screen-off gap
  const trGap = new RunTracker({ nowFn: () => mono, wallClockFn: () => wall, useKalman: false });
  trGap.start();
  trGap.points = [
    { lat: 12.2388, lng: 109.1967, ts: wall, acc: 8, speed: 3.0, cumDist: 0 },
    { lat: 12.2484, lng: 109.1963, ts: wall + 300_000, acc: 10, speed: 3.5, cumDist: haversineMeters(12.2388, 109.1967, 12.2484, 109.1963) },
  ];
  trGap.startedAtWall = wall;
  trGap.lastAccepted = trGap.points[1];
  const rep = trGap.repairUnmatchedGaps(ntRouter);
  assert.equal(rep.changed, true, 'repairUnmatchedGaps must snap straight-line screen-off gap');
  assert.ok(rep.gapsMatched >= 1 && trGap.points.length >= 2);
  trGap.destroy();

  // 4) Music-Safe default (zero WAV/MediaSession hijack) & auto-closing AudioContext
  assert.equal(loadMusicSafe(), true, 'Music-safe mode must default to true');
  const ka = new BackgroundKeepAlive({ enabled: true });
  assert.equal(ka.musicSafe, true);
  assert.equal(ka.start(), false);
  const gtc = new GymTempoCoach();
  gtc.stop();

  const appJs = fs.readFileSync(path.join(APP_DIR, 'app.js'), 'utf8');
  const featJs = fs.readFileSync(path.join(APP_DIR, 'features.js'), 'utf8');
  const mapJs = fs.readFileSync(path.join(APP_DIR, 'map.js'), 'utf8');
  const fgsKt = fs.readFileSync(path.join(ROOT_DIR, 'android/app/src/main/java/com/nganmoe/moerun/GpsForegroundService.kt'), 'utf8');
  const html = fs.readFileSync(path.join(APP_DIR, 'index.html'), 'utf8');

  assert.equal((appJs.match(/new AudioCtx\(/g) || []).length, 1, 'app.js must only create AudioContext inside playSafeCueTone');
  assert.ok(appJs.includes('function playSafeCueTone(') && appJs.includes('ctx.close'), 'playSafeCueTone must close AudioContext');
  assert.ok(featJs.includes('this.ctx.close'), 'GymTempoCoach.stop must close AudioContext');
  assert.ok(appJs.includes('repairUnmatchedGaps(') && appJs.includes('setRoadSnapper('));
  assert.ok(mapJs.includes('0.14'), 'map.js must widen inCity bbox margin to 0.14');
  assert.ok(fgsKt.includes('if (acc > maxAccAllowed) return'), 'GpsForegroundService must filter bad fixes before buffering');
  assert.ok(html.includes('id="btn-music-safe"') && html.includes('id="inp-music-safe"'));

  const htmlIds = new Set(Array.from(html.matchAll(/\bid="([^"]+)"/g)).map((m) => m[1]));
  const missingV43 = Array.from(appJs.matchAll(/\$\('([^']+)'\)/g)).map((m) => m[1]).filter((id) => !htmlIds.has(id));
  assert.deepEqual(missingV43, [], `Missing DOM IDs after v43: ${missingV43.join(', ')}`);
});
