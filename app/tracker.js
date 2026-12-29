// Pure ES module for GPS distance, noise filtering, timing, calories, and demo simulation.
// Works identically in browsers and Node.js (`node:test`).
import {
  DEFAULT_PROFILE,
  calculateCalories,
  calculateRunTSS,
  calculateVDOT,
  calculateGradeAdjustedPace,
  computeElevationStats,
  evaluateRunGoal,
  evaluateIntervalProgress,
} from './science.js';
import { estimateStrideMeters, evaluateSlopeGrade } from './features.js';
import { computeBearingDeg, angularDiffDeg, evaluateTrackPrecision, snapTrackGapsToRoads } from './router.js';

const EARTH_RADIUS_M = 6371008.8;
const DEG_TO_RAD = Math.PI / 180;

export const DEFAULT_GPS_OPTS = {
  maxAccuracyM: 50, // Allows cold-lock satellite GPS without 4G A-GPS
  maxSpeedMps: 12,  // 43.2 km/h - reject unrealistic GPS spikes
  minMoveM: 4,
  jitterAccuracyFactor: 0.45,
  minDtSec: 0.4,
};

export function haversineMeters(lat1, lng1, lat2, lng2) {
  const dLat = (lat2 - lat1) * DEG_TO_RAD;
  const dLng = (lng2 - lng1) * DEG_TO_RAD;
  const rLat1 = lat1 * DEG_TO_RAD;
  const rLat2 = lat2 * DEG_TO_RAD;
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const a = sinLat * sinLat + Math.cos(rLat1) * Math.cos(rLat2) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function filterGpsSample(prev, sample, opts = {}) {
  const cfg = { ...DEFAULT_GPS_OPTS, ...opts };
  if (
    !sample ||
    !Number.isFinite(sample.lat) ||
    !Number.isFinite(sample.lng) ||
    !Number.isFinite(sample.ts)
  ) {
    return { accepted: false, reason: 'invalid' };
  }

  const acc = Number.isFinite(sample.accuracy) ? sample.accuracy : 0;
  if (acc > cfg.maxAccuracyM) {
    return { accepted: false, reason: 'low_accuracy' };
  }

  if (!prev) {
    return {
      accepted: true,
      distM: 0,
      speedMps: Number.isFinite(sample.speed) && sample.speed >= 0 ? sample.speed : 0,
    };
  }

  const dtSec = (sample.ts - prev.ts) / 1000;
  if (dtSec < cfg.minDtSec) {
    return { accepted: false, reason: 'too_frequent' };
  }

  const distM = haversineMeters(prev.lat, prev.lng, sample.lat, sample.lng);
  const speedMps = distM / dtSec;

  if (speedMps > cfg.maxSpeedMps) {
    return { accepted: false, reason: 'spike' };
  }

  const jitterFloor = Math.max(cfg.minMoveM, acc * cfg.jitterAccuracyFactor);
  const reportedSpeed = Number.isFinite(sample.speed) ? sample.speed : null;
  if (distM < jitterFloor && (reportedSpeed === null || reportedSpeed < 0.8)) {
    return { accepted: false, reason: 'jitter' };
  }

  return { accepted: true, distM, speedMps };
}

// Lightweight 2D scalar-covariance Kalman filter for GPS smoothing (inspired by OpenTracks / Runalyze).
export class GpsKalmanFilter {
  constructor({ qMps = 3.0, maxGapSec = 15 } = {}) {
    this.qMps = qMps;
    this.maxGapSec = maxGapSec;
    this.reset();
  }

  reset() {
    this.lat = null;
    this.lng = null;
    this.variance = -1;
    this.ts = 0;
  }

  update(lat, lng, accuracy = 10, ts = Date.now(), motionOpts = null) {
    const acc = Math.max(3, Number.isFinite(accuracy) ? accuracy : 10);
    if (this.variance < 0 || ts <= this.ts || (ts - this.ts) / 1000 > this.maxGapSec) {
      this.lat = lat;
      this.lng = lng;
      this.variance = acc * acc;
      this.ts = ts;
      return { lat, lng, accuracy: acc };
    }
    const dtSec = (ts - this.ts) / 1000;
    let qEff = this.qMps;
    if (motionOpts && typeof motionOpts === 'object') {
      const hdgChange = Number(motionOpts.headingChangeDeg);
      const spd = Number(motionOpts.speedMps);
      // Preserve sharp 90° street corners when signal is strong; tighten smoothing when stationary
      if (Number.isFinite(hdgChange) && hdgChange >= 35 && acc <= 15) {
        qEff = Math.max(this.qMps, 5.5);
      } else if (Number.isFinite(spd) && spd >= 0 && spd < 0.7) {
        qEff = Math.min(this.qMps, 1.4);
      }
    }
    this.variance += dtSec * qEff * qEff;
    const r = acc * acc;
    const k = this.variance / (this.variance + r);
    this.lat += k * (lat - this.lat);
    this.lng += k * (lng - this.lng);
    this.variance *= (1 - k);
    this.ts = ts;
    return { lat: this.lat, lng: this.lng, accuracy: Math.sqrt(this.variance) };
  }
}

// Precision Web Audio API lookahead cadence metronome (inspired by RunningBeat).
export class CadenceMetronome {
  constructor({ bpm = 0 } = {}) {
    this.bpm = this.clampBpm(bpm);
    this.running = false;
    this.timerId = null;
    this.ctx = null;
    this.nextNoteTime = 0;
    this.step = 0;
  }

  clampBpm(val) {
    const n = Number(val) || 0;
    if (n <= 0) return 0;
    return Math.max(140, Math.min(210, Math.round(n)));
  }

  setBpm(bpm) {
    this.bpm = this.clampBpm(bpm);
    if (this.bpm === 0 && this.running) this.stop();
    return this.bpm;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try { this.ctx = new AudioCtx(); } catch { return null; }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume?.().catch(() => {});
    }
    return this.ctx;
  }

  start() {
    if (this.bpm <= 0 || this.running) return false;
    const ctx = this.ensureContext();
    if (!ctx) return false;
    this.running = true;
    this.step = 0;
    this.nextNoteTime = ctx.currentTime + 0.05;
    this.timerId = setInterval(() => this.schedule(), 25);
    if (typeof this.timerId?.unref === 'function') this.timerId.unref();
    return true;
  }

  schedule() {
    if (!this.running || !this.ctx || this.bpm <= 0) return;
    const lookahead = 0.1;
    const secPerBeat = 60 / this.bpm;
    while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.frequency.value = this.step % 4 === 0 ? 1080 : 780;
      gain.gain.setValueAtTime(this.step % 4 === 0 ? 0.1 : 0.06, this.nextNoteTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.nextNoteTime + 0.035);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(this.nextNoteTime);
      osc.stop(this.nextNoteTime + 0.04);
      this.nextNoteTime += secPerBeat;
      this.step = (this.step + 1) % 4;
    }
  }

  stop() {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    this.running = false;
    if (this.ctx && typeof this.ctx.suspend === 'function' && this.ctx.state === 'running') {
      try { this.ctx.suspend().catch(() => {}); } catch { /* ignore */ }
    }
  }

  destroy() {
    this.stop();
    if (this.ctx) {
      this.ctx.close?.().catch(() => {});
      this.ctx = null;
    }
  }
}

// Silent in-memory WAV + MediaSession keep-alive to reduce iOS Safari background throttling.
export function buildSilentWavBuffer(sampleRate = 8000, seconds = 1) {
  const numSamples = Math.max(800, Math.round(sampleRate * seconds));
  const buf = new ArrayBuffer(44 + numSamples);
  const view = new DataView(buf);
  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true);  // AudioFormat = PCM
  view.setUint16(22, 1, true);  // NumChannels = Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate, true); // ByteRate = sampleRate * 1 * 1
  view.setUint16(32, 1, true);  // BlockAlign
  view.setUint16(34, 8, true);  // BitsPerSample = 8-bit
  writeStr(36, 'data');
  view.setUint32(40, numSamples, true);
  new Uint8Array(buf, 44).fill(128); // 8-bit PCM silence midpoint
  return buf;
}

export class BackgroundKeepAlive {
  constructor({ enabled = true, musicSafe = true } = {}) {
    this.enabled = Boolean(enabled);
    this.musicSafe = musicSafe !== false;
    this.running = false;
    this.audio = null;
    this.blobUrl = null;
    this.lastMetaMs = 0;
  }

  setMusicSafe(flag) {
    this.musicSafe = Boolean(flag);
    if (this.musicSafe && this.running) this.stop();
  }

  updateStats(distKm, durationStr, paceStr) {
    if (!this.running || this.musicSafe || hasNativeAndroidGps()) return false;
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') {
      return false;
    }
    const now = Date.now();
    if (this.lastMetaMs && now - this.lastMetaMs < 2000) return false;
    this.lastMetaMs = now;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: `Moe Run · ${distKm} km (${durationStr})`,
        artist: `Pace ${paceStr}/km · Chỉ dừng khi bấm KẾT THÚC`,
      });
      navigator.mediaSession.playbackState = 'playing';
      return true;
    } catch {
      return false;
    }
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled && this.running) this.stop();
  }

  start() {
    // Music-Safe mode (default) & Android APK native foreground service never steal Audio Focus / AVAudioSession
    if (!this.enabled || this.running || this.musicSafe || hasNativeAndroidGps()) return false;
    if (typeof window === 'undefined' || typeof Audio === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
      return false;
    }
    try {
      if (!this.blobUrl) {
        const blob = new Blob([buildSilentWavBuffer(8000, 1)], { type: 'audio/wav' });
        this.blobUrl = URL.createObjectURL(blob);
      }
      if (!this.audio) {
        const a = new Audio(this.blobUrl);
        a.loop = true;
        a.volume = 0.01;
        a.playsInline = true;
        a.setAttribute('playsinline', '');
        this.audio = a;
      }
      this.audio.play()?.catch(() => {});
      if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
        try {
          if (typeof MediaMetadata !== 'undefined') {
            navigator.mediaSession.metadata = new MediaMetadata({
              title: 'Moe Run · Đang ghi GPS',
              artist: 'Nha Trang & Buôn Ma Thuột · Offline',
            });
          }
          navigator.mediaSession.playbackState = 'playing';
        } catch { /* ignore */ }
      }
      this.running = true;
      return true;
    } catch {
      return false;
    }
  }

  stop() {
    if (this.audio) {
      try { this.audio.pause(); } catch { /* ignore */ }
    }
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      try { navigator.mediaSession.playbackState = 'paused'; } catch { /* ignore */ }
    }
    this.running = false;
  }

  destroy() {
    this.stop();
    if (this.blobUrl && typeof URL !== 'undefined') {
      try { URL.revokeObjectURL(this.blobUrl); } catch { /* ignore */ }
      this.blobUrl = null;
    }
    this.audio = null;
  }
}

export function formatDistance(meters) {
  const km = Math.max(0, meters || 0) / 1000;
  return km < 100 ? km.toFixed(2) : km.toFixed(1);
}

export function formatDuration(ms) {
  const totalSec = Math.max(0, Math.floor((ms || 0) / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatSpeed(kmh) {
  if (!Number.isFinite(kmh) || kmh < 0.2) return '0.0';
  return kmh.toFixed(1);
}

export function formatPace(secPerKm) {
  if (!Number.isFinite(secPerKm) || secPerKm <= 0 || secPerKm > 3599) return '--:--';
  const rounded = Math.round(secPerKm);
  const m = Math.floor(rounded / 60);
  const s = rounded % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

// Coastal demo routes in TP. Nha Trang
export const DEMO_ROUTE_TRAN_PHU = [
  [12.2388, 109.1967],
  [12.2409, 109.1965],
  [12.2432, 109.1964],
  [12.2458, 109.1963],
  [12.2484, 109.1963],
  [12.2509, 109.1964],
  [12.2535, 109.1965],
  [12.2562, 109.1966],
  [12.2588, 109.1968],
  [12.2610, 109.1972],
];

export const DEMO_ROUTE_PHAM_VAN_DONG = [
  [12.2610, 109.1972],
  [12.2636, 109.1981],
  [12.2662, 109.1994],
  [12.2688, 109.2010],
  [12.2715, 109.2028],
  [12.2740, 109.2044],
  [12.2768, 109.2048],
  [12.2804, 109.2040],
  [12.2840, 109.2030],
  [12.2876, 109.2022],
];

// Highland demo routes in TP. Buon Ma Thuot
export const DEMO_ROUTE_NGUYEN_TAT_THANH = [
  [12.6797, 108.0447],
  [12.6815, 108.0462],
  [12.6836, 108.0480],
  [12.6858, 108.0500],
  [12.6881, 108.0522],
  [12.6904, 108.0546],
  [12.6928, 108.0569],
  [12.6952, 108.0592],
];

export const DEMO_ROUTE_LE_DUAN = [
  [12.6797, 108.0447],
  [12.6762, 108.0420],
  [12.6725, 108.0391],
  [12.6687, 108.0361],
  [12.6648, 108.0330],
  [12.6608, 108.0298],
  [12.6568, 108.0265],
  [12.6525, 108.0228],
];

export const DEMO_ROUTES = {
  tran_phu: {
    id: 'tran_phu',
    city: 'nhatrang',
    label: 'Trần Phú (2/4 → Cầu)',
    waypoints: DEMO_ROUTE_TRAN_PHU,
  },
  pham_van_dong: {
    id: 'pham_van_dong',
    city: 'nhatrang',
    label: 'Phạm Văn Đồng (Cầu → Hòn Chồng)',
    waypoints: DEMO_ROUTE_PHAM_VAN_DONG,
  },
  nguyen_tat_thanh: {
    id: 'nguyen_tat_thanh',
    city: 'bmt',
    label: 'Nguyễn Tất Thành (Ngã 6 → Cà phê)',
    waypoints: DEMO_ROUTE_NGUYEN_TAT_THANH,
  },
  le_duan: {
    id: 'le_duan',
    city: 'bmt',
    label: 'Lê Duẩn (Ngã 6 → ĐH Tây Nguyên)',
    waypoints: DEMO_ROUTE_LE_DUAN,
  },
};

function buildInterpolatedRoute(waypoints) {
  const segs = [];
  let total = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const [lat1, lng1] = waypoints[i];
    const [lat2, lng2] = waypoints[i + 1];
    const len = haversineMeters(lat1, lng1, lat2, lng2);
    segs.push({ lat1, lng1, lat2, lng2, start: total, len });
    total += len;
  }
  return { segs, total };
}

function pointAlongRoute(route, distM) {
  const loop = route.total > 0 ? distM % (route.total * 2) : 0;
  const forward = loop <= route.total;
  const d = forward ? loop : route.total * 2 - loop;
  for (const s of route.segs) {
    if (d <= s.start + s.len || s === route.segs[route.segs.length - 1]) {
      const t = s.len > 0 ? Math.max(0, Math.min(1, (d - s.start) / s.len)) : 0;
      return {
        lat: s.lat1 + (s.lat2 - s.lat1) * t,
        lng: s.lng1 + (s.lng2 - s.lng1) * t,
      };
    }
  }
  return { lat: route.segs[0].lat1, lng: route.segs[0].lng1 };
}

export function hasNativeAndroidGps() {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.MoeNativeGps && typeof window.MoeNativeGps.startTracking === 'function')
  );
}

export class RunTracker {
  constructor(options = {}) {
    this.onUpdate = options.onUpdate || (() => {});
    this.onStatus = options.onStatus || (() => {});
    this.onSplit = options.onSplit || (() => {});
    this.onGoalMilestone = options.onGoalMilestone || (() => {});
    this.onIntervalPhase = options.onIntervalPhase || (() => {});
    this.nowFn = options.nowFn || (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));
    this.wallClockFn = options.wallClockFn || (() => Date.now());
    this.gpsOpts = { ...DEFAULT_GPS_OPTS, ...(options.gpsOpts || {}) };
    this.profile = { ...DEFAULT_PROFILE, ...(options.profile || {}) };
    this.goalConfig = {
      goalId: options.goalConfig?.goalId || 'free',
      pacerMode: ['off', 'easy', 'tempo'].includes(options.goalConfig?.pacerMode) ? options.goalConfig.pacerMode : 'off',
    };
    this.intervalId = options.intervalId || null;
    this.useKalman = options.useKalman !== false;
    this.kalman = new GpsKalmanFilter();
    this.lastIntervalPhaseKey = null;
    this.autoPause = Boolean(options.autoPause);
    this.autoPauseDelayMs = Number(options.autoPauseDelayMs) || 10_000;

    this.state = 'idle'; // 'idle' | 'running' | 'paused'
    this.autoPaused = false;
    this.recovered = false;
    this.demoMode = false;
    this.demoRouteKey = 'tran_phu';
    this.cityName = options.cityName || 'TP. Nha Trang';

    this.watchId = null;
    this.timerId = null;
    this.demoTimerId = null;
    this.wakeLock = null;
    this.visibilityHandler = null;

    this.demoRoute = buildInterpolatedRoute(DEMO_ROUTE_TRAN_PHU);
    this.nativeTrackingActive = false;
    this.treadmillMode = false;
    this.stepCount = 0;
    this.lastSlopeGradePct = 0;
    this.lastSlopeWarnMs = 0;
    this.lastLiveNotifyMs = 0;
    this.roadMatcher = typeof options.roadMatcher === 'function' ? options.roadMatcher : null;
    this.roadSnapper = typeof options.roadSnapper === 'function' ? options.roadSnapper : null;
    this.bindNativeGpsHooks();
    this.resetData();
  }

  setRoadMatcher(fn) {
    this.roadMatcher = typeof fn === 'function' ? fn : null;
  }

  setRoadSnapper(fn) {
    this.roadSnapper = typeof fn === 'function' ? fn : null;
  }

  setTreadmillMode(enabled) {
    if (this.state !== 'idle') return false;
    this.treadmillMode = Boolean(enabled);
    if (this.treadmillMode) {
      this.demoMode = false;
      this.stopGpsWatch();
      this.onStatus({ type: 'treadmill_ready', message: 'Chế độ Máy chạy (không cần GPS) sẵn sàng' });
    } else if (!this.demoMode) {
      this.startPassiveWatch();
    }
    this.emit();
    return true;
  }

  ingestTreadmillStep(ts = this.wallClockFn(), heightCm = this.profile.heightCm) {
    if (this.state !== 'running' || !this.treadmillMode) return false;
    this.updateElapsed();
    const strideM = estimateStrideMeters(heightCm, true);
    this.stepCount += 1;
    this.distanceM += strideM;
    this.lastMoveMono = this.nowFn();
    const elapsedSec = Math.max(1, this.elapsedMs / 1000);
    const avgMps = this.distanceM / elapsedSec;
    this.currentSpeedKmh = Math.min(24, Math.max(0, avgMps * 3.6));
    if (this.currentSpeedKmh > this.maxSpeedKmh) this.maxSpeedKmh = this.currentSpeedKmh;
    const doneKm = Math.floor(this.distanceM / 1000);
    if (doneKm > this.lastSplitKm) {
      const splitMs = Math.max(1000, this.elapsedMs - this.lastSplitElapsedMs);
      const splitSec = Math.round(splitMs / 1000);
      const split = {
        km: doneKm,
        elapsedMs: Math.round(this.elapsedMs),
        splitSec,
        paceSec: splitSec,
        speedKmh: Math.round((3600 / Math.max(1, splitSec)) * 10) / 10,
      };
      this.splits.push(split);
      this.lastSplitKm = doneKm;
      this.lastSplitElapsedMs = this.elapsedMs;
      this.onSplit(split);
    }
    this.checkGoalMilestones();
    this.checkIntervalPhase();
    this.emit();
    return true;
  }

  syncNativeLiveStats() {
    if (!hasNativeAndroidGps() || typeof window.MoeNativeGps.updateLiveStats !== 'function') return;
    if (this.state !== 'running') return;
    const now = this.nowFn();
    if (this.lastLiveNotifyMs && now - this.lastLiveNotifyMs < 2000) return;
    this.lastLiveNotifyMs = now;
    try {
      const distStr = formatDistance(this.distanceM);
      const durStr = formatDuration(this.elapsedMs);
      const paceStr = formatPace(this.currentSpeedKmh >= 0.5 ? 3600 / this.currentSpeedKmh : 0);
      window.MoeNativeGps.updateLiveStats(distStr, durStr, paceStr);
    } catch { /* ignore */ }
  }

  bindNativeGpsHooks() {
    if (!hasNativeAndroidGps()) return;
    window.__MOE_NATIVE_GPS_PUSH = (rawJson) => {
      this.ingestNativeFixJson(rawJson);
    };
    window.__MOE_NATIVE_GPS_WAKE = () => {
      this.drainNativeGpsBuffer();
      if (this.state === 'running') {
        this.onWakeFromBackground();
      }
    };
  }

  ingestNativeFixJson(raw) {
    if (!raw) return false;
    let parsed;
    try {
      parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    } catch {
      return false;
    }
    const items = Array.isArray(parsed) ? parsed : [parsed];
    let count = 0;
    for (const f of items) {
      if (!f || !Number.isFinite(f.lat) || !Number.isFinite(f.lng)) continue;
      if (Number.isFinite(f.sat) && f.sat >= 0) {
        this.nativeSatCount = Math.round(f.sat);
      }
      this.handleRawPosition({
        coords: {
          latitude: f.lat,
          longitude: f.lng,
          accuracy: Number.isFinite(f.acc) ? f.acc : 10,
          speed: Number.isFinite(f.spd) ? f.spd : null,
          altitude: Number.isFinite(f.ele) ? f.ele : null,
        },
        timestamp: Number.isFinite(f.ts) ? f.ts : this.wallClockFn(),
      });
      count++;
    }
    return count > 0;
  }

  drainNativeGpsBuffer() {
    if (!hasNativeAndroidGps() || typeof window.MoeNativeGps.drainBuffer !== 'function') return 0;
    try {
      const raw = window.MoeNativeGps.drainBuffer();
      if (!raw || raw === '[]') return 0;
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr) || arr.length === 0) return 0;
      this.ingestNativeFixJson(arr);
      return arr.length;
    } catch {
      return 0;
    }
  }

  setProfile(profile) {
    this.profile = { ...DEFAULT_PROFILE, ...(profile || {}) };
    this.emit();
  }

  setCityName(name) {
    this.cityName = name || 'TP. Nha Trang';
  }

  setGoalConfig(goalConfig) {
    this.goalConfig = {
      goalId: goalConfig?.goalId || 'free',
      pacerMode: ['off', 'easy', 'tempo'].includes(goalConfig?.pacerMode) ? goalConfig.pacerMode : 'off',
    };
    if (this.state === 'idle') {
      this.goalHalfAnnounced = false;
      this.goalDoneAnnounced = false;
    }
    this.emit();
  }

  setIntervalWorkout(id) {
    this.intervalId = id || null;
    if (this.state === 'idle') {
      this.lastIntervalPhaseKey = null;
    }
    this.emit();
  }

  setAutoPause(enabled) {
    this.autoPause = Boolean(enabled);
    if (!this.autoPause && this.autoPaused && this.state === 'paused') {
      this.resume(true);
    }
    this.emit();
  }

  setDemoRoute(key) {
    if (!DEMO_ROUTES[key]) return;
    this.demoRouteKey = key;
    this.demoRoute = buildInterpolatedRoute(DEMO_ROUTES[key].waypoints);
    if (this.demoMode && this.state === 'idle') {
      const startPt = DEMO_ROUTES[key].waypoints[0];
      this.lastPosition = { lat: startPt[0], lng: startPt[1], accuracy: 4, ts: this.wallClockFn() };
      this.emit();
    }
  }

  resetData() {
    this.points = []; // { lat, lng, ts, acc, speed, cumDist }
    this.splits = []; // { km, elapsedMs, splitSec, paceSec, speedKmh }
    this.lastAccepted = null;
    this.lastPosition = null;
    this.distanceM = 0;
    this.maxSpeedKmh = 0;
    this.startedAtWall = null;
    this.runStartWall = 0;
    this.pauseStartWall = 0;
    this.pausedTotalWallMs = 0;
    this.resumeGraceUntilMono = 0;
    this.runStartMono = 0;
    this.pauseStartMono = 0;
    this.pausedTotalMs = 0;
    this.elapsedMs = 0;
    this.currentSpeedKmh = 0;
    this.recentSamples = [];
    this.lastSplitKm = 0;
    this.lastSplitElapsedMs = 0;
    this.demoDistM = 0;
    this.demoElapsedMs = 0;
    this.gpsAccuracy = null;
    this.gpsError = null;
    this.autoPaused = false;
    this.recovered = false;
    this.weakSignal = false;
    this.lastRawGpsMono = 0;
    this.lastWatchRestartMono = 0;
    this.lastMoveMono = 0;
    this.goalHalfAnnounced = false;
    this.goalDoneAnnounced = false;
    this.lastIntervalPhaseKey = null;
    this.roadSnappedGaps = 0;
    this.accSum = 0;
    this.accCount = 0;
    this.lastBearingDeg = null;
    this.lastRoadEdgeIdx = null;
    this.pendingJump = null;
    this.nativeSatCount = null;
    this.gpsAudit = {
      rawFixes: 0,
      acceptedFixes: 0,
      rejected: { low_accuracy: 0, jitter: 0, spike: 0, too_frequent: 0, invalid: 0 },
      stationarySuppressed: 0,
      slope3dBonusM: 0,
      roadSnappedGaps: 0,
      roadSnappedBonusM: 0,
      recentFixes: [],
    };
    this.kalman?.reset();
  }

  _pushAuditFix(entry) {
    if (!this.gpsAudit) return;
    this.gpsAudit.recentFixes.unshift(entry);
    if (this.gpsAudit.recentFixes.length > 8) {
      this.gpsAudit.recentFixes.length = 8;
    }
  }

  setDemoMode(enabled) {
    if (this.state !== 'idle') return false;
    this.demoMode = Boolean(enabled);
    this.stopGpsWatch();
    if (this.demoMode) {
      const r = DEMO_ROUTES[this.demoRouteKey] || DEMO_ROUTES.tran_phu;
      const startPt = r.waypoints[0];
      this.lastPosition = { lat: startPt[0], lng: startPt[1], accuracy: 4, ts: this.wallClockFn() };
      this.gpsAccuracy = 4;
      this.gpsError = null;
      this.onStatus({ type: 'demo_ready', message: `Sẵn sàng chạy thử ${r.label}` });
    } else {
      this.lastPosition = null;
      this.gpsAccuracy = null;
      this.startPassiveWatch();
    }
    this.emit();
    return true;
  }

  startPassiveWatch() {
    if (this.demoMode) return;
    if (hasNativeAndroidGps()) {
      this.bindNativeGpsHooks();
      try {
        window.MoeNativeGps.startTracking();
        this.nativeTrackingActive = true;
        return;
      } catch {
        this.nativeTrackingActive = false;
      }
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    if (typeof window !== 'undefined' && window.isSecureContext === false) {
      this.gpsError = 'Cần mở qua HTTPS (hoặc localhost) để bật GPS thực — hãy bật DEMO để thử';
      this.onStatus({ type: 'gps_error', message: this.gpsError });
      this.emit();
      return;
    }
    if (this.watchId !== null) return;
    this.watchId = navigator.geolocation.watchPosition(
      (pos) => this.handleRawPosition(pos),
      (err) => this.handleGpsError(err),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 }
    );
  }

  restartGpsWatch(force = false) {
    if (this.demoMode) return false;
    const now = this.nowFn();
    if (!force && this.lastWatchRestartMono && now - this.lastWatchRestartMono < 8000) return false;
    this.stopGpsWatch();
    this.lastWatchRestartMono = now;
    this.startPassiveWatch();
    return true;
  }

  onWakeFromBackground() {
    if (this.state !== 'running') return false;
    this.updateElapsed();
    this.resumeGraceUntilMono = this.nowFn() + 12_000;
    if (!this.demoMode) {
      if (hasNativeAndroidGps()) {
        this.drainNativeGpsBuffer();
        this.emit();
        return true;
      }
      this.acquireWakeLock();
      this.restartGpsWatch(true);
      if (typeof navigator !== 'undefined' && navigator.geolocation?.getCurrentPosition) {
        try {
          navigator.geolocation.getCurrentPosition(
            (pos) => this.handleRawPosition(pos),
            () => {},
            { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 }
          );
        } catch { /* ignore */ }
      }
    }
    this.emit();
    return true;
  }

  stopGpsWatch() {
    if (this.nativeTrackingActive && hasNativeAndroidGps()) {
      this.nativeTrackingActive = false;
      try { window.MoeNativeGps.stopTracking?.(); } catch { /* ignore */ }
    }
    if (this.watchId !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
  }

  handleGpsError(err) {
    const codeMap = {
      1: 'Chưa cấp quyền vị trí GPS',
      2: 'Tín hiệu yếu trong hẻm/nhà — đang tự dò lại vệ tinh...',
      3: 'Tín hiệu yếu trong hẻm/nhà — đang tự dò lại vệ tinh...',
    };
    this.weakSignal = true;
    this.gpsError = codeMap[err?.code] || 'Không đọc được GPS';
    if (err?.code === 2 || err?.code === 3) {
      this.restartGpsWatch();
    }
    this.onStatus({ type: 'gps_error', code: err?.code, message: this.gpsError });
    this.emit();
  }

  handleRawPosition(pos) {
    const coords = pos?.coords;
    if (!coords) return;
    if (!Number.isFinite(coords.latitude) || !Number.isFinite(coords.longitude)) return;
    if (Math.abs(coords.latitude) < 1e-5 && Math.abs(coords.longitude) < 1e-5) return;
    const sample = {
      lat: coords.latitude,
      lng: coords.longitude,
      accuracy: coords.accuracy,
      speed: coords.speed,
      ele: Number.isFinite(coords.altitude) ? coords.altitude : null,
      ts: Number.isFinite(pos.timestamp) ? pos.timestamp : this.wallClockFn(),
    };
    // Reject out-of-order / stale cached fixes while actively recording
    if (this.state === 'running' && !this.demoMode && this.lastAccepted && sample.ts <= this.lastAccepted.ts) {
      return;
    }
    this.lastRawGpsMono = this.nowFn();
    this.gpsAccuracy = Number.isFinite(sample.accuracy) ? sample.accuracy : null;
    this.weakSignal = Number.isFinite(sample.accuracy) && sample.accuracy > this.gpsOpts.maxAccuracyM;
    this.gpsError = null;

    if (this.state === 'running') {
      // Seed dot only when we have no valid position yet and fix is reasonably bounded
      if (!this.lastPosition && (sample.accuracy ?? 999) <= 65) {
        this.lastPosition = sample;
      }
      const res = this.ingestSample(sample);
      if (!res.accepted && res.reason === 'low_accuracy') {
        this.onStatus({
          type: 'gps_locking',
          message: `GPS yếu trong hẻm (±${Math.round(sample.accuracy || 0)}m) — giữ nguyên vị trí tốt gần nhất, chờ ra thoáng...`,
        });
      }
    } else if (this.state === 'paused' && this.autoPaused && this.autoPause && !this.demoMode) {
      const reportedSpd = Number.isFinite(sample.speed) ? sample.speed : 0;
      const movedM = this.lastAccepted ? haversineMeters(this.lastAccepted.lat, this.lastAccepted.lng, sample.lat, sample.lng) : 0;
      if ((reportedSpd >= 0.62 || movedM >= 10) && (sample.accuracy ?? 0) <= this.gpsOpts.maxAccuracyM) {
        this.resume(true);
        if (this.lastAccepted) {
          const estDtMs = Math.max(1000, Math.round((movedM / Math.max(1.0, reportedSpd)) * 1000));
          this.lastAccepted = { ...this.lastAccepted, ts: sample.ts - estDtMs };
        }
        this.ingestSample(sample);
      } else {
        this.emit();
      }
    } else {
      // While idle/paused, do not let a coarse >100m tower glitch teleport away from a recent accurate lock
      const hasRecentAccurate =
        !this.demoMode &&
        this.lastPosition &&
        (this.lastPosition.accuracy ?? 999) <= 35 &&
        (sample.ts - (this.lastPosition.ts || 0)) <= 30_000;
      if (!(hasRecentAccurate && (sample.accuracy ?? 0) > 100)) {
        this.lastPosition = sample;
      }
      this.emit();
    }
  }

  ingestSample(sample) {
    if (this.state !== 'running') return { accepted: false, reason: 'not_running' };
    this.updateElapsed();
    const isWakeGap = !this.demoMode && this.lastAccepted && (sample.ts - this.lastAccepted.ts) >= 10_000;
    const optsForFix = isWakeGap
      ? { ...this.gpsOpts, maxAccuracyM: Math.max(this.gpsOpts.maxAccuracyM, 55) }
      : this.gpsOpts;
    const res = filterGpsSample(this.lastAccepted, sample, optsForFix);
    this.gpsAudit.rawFixes += 1;
    const rejectFix = (reason) => {
      const rKey = reason || 'invalid';
      this.gpsAudit.rejected[rKey] = (this.gpsAudit.rejected[rKey] || 0) + 1;
      this._pushAuditFix({
        ts: sample.ts,
        lat: sample.lat,
        lng: sample.lng,
        acc: Math.round(sample.accuracy ?? 0),
        speedKmh: 0,
        ele: Number.isFinite(sample.ele) ? Math.round(sample.ele * 10) / 10 : null,
        status: `reject:${rKey}`,
      });
      this.emit();
      return { accepted: false, reason: rKey };
    };
    if (!res.accepted) return rejectFix(res.reason);

    // Extra anti-teleport guards for real outdoor GPS (never affect demo mode)
    if (!this.demoMode && this.lastAccepted) {
      const accVal = Number.isFinite(sample.accuracy) ? sample.accuracy : 0;
      const dtSecCheck = Math.max(0.4, (sample.ts - this.lastAccepted.ts) / 1000);
      if (isWakeGap && accVal > 45 && (res.distM || 0) > 120) {
        return rejectFix('low_accuracy');
      }
      if (!isWakeGap) {
        if (accVal > 38 && (res.distM || 0) > 20) {
          return rejectFix('low_accuracy');
        }
        if ((res.distM || 0) > 40 && (res.speedMps || 0) > 9.5) {
          return rejectFix('spike');
        }
        // 2-fix teleport confirmation: single >55m jump in <10s must be confirmed by a second nearby fix
        if ((res.distM || 0) > 55 && dtSecCheck < 10) {
          const pj = this.pendingJump;
          const confirmed =
            pj &&
            (sample.ts - pj.ts) >= 400 &&
            (sample.ts - pj.ts) <= 6000 &&
            haversineMeters(pj.lat, pj.lng, sample.lat, sample.lng) <= 35;
          if (!confirmed) {
            this.pendingJump = { lat: sample.lat, lng: sample.lng, ts: sample.ts };
            return rejectFix('spike');
          }
        }
      }
    }
    this.pendingJump = null;

    let lat = sample.lat;
    let lng = sample.lng;
    let distM = res.distM || 0;
    let spdMps = res.speedMps ?? 0;

    if (Number.isFinite(sample.accuracy) && sample.accuracy > 0) {
      this.accSum += sample.accuracy;
      this.accCount += 1;
    }

    const rawBearing =
      this.lastAccepted && distM >= 4
        ? computeBearingDeg(this.lastAccepted.lat, this.lastAccepted.lng, sample.lat, sample.lng)
        : null;
    const headingChangeDeg =
      rawBearing !== null && this.lastBearingDeg !== null
        ? angularDiffDeg(rawBearing, this.lastBearingDeg)
        : 0;

    if (this.useKalman && !this.demoMode) {
      const sm = this.kalman.update(
        sample.lat,
        sample.lng,
        sample.accuracy ?? 10,
        sample.ts,
        { speedMps: res.speedMps, headingChangeDeg }
      );
      lat = sm.lat;
      lng = sm.lng;
      if (this.lastAccepted) {
        distM = haversineMeters(this.lastAccepted.lat, this.lastAccepted.lng, lat, lng);
        const dtSec = Math.max(0.4, (sample.ts - this.lastAccepted.ts) / 1000);
        spdMps = distM / dtSec;
      }
    }

    // Suppress micro-drift when standing still (e.g. waiting at traffic lights — Ranacher 2016)
    if (
      !this.demoMode &&
      !isWakeGap &&
      this.lastAccepted &&
      distM < 1.2 &&
      (!Number.isFinite(sample.speed) || sample.speed < 0.6)
    ) {
      distM = 0;
      spdMps = 0;
      this.gpsAudit.stationarySuppressed += 1;
    }

    // Include 3D slope distance on genuine hills (prevents undercounting steep Nha Trang / BMT climbs)
    if (
      !this.demoMode &&
      this.lastAccepted &&
      distM >= 4 &&
      Number.isFinite(this.lastAccepted.ele) &&
      Number.isFinite(sample.ele)
    ) {
      const dEle = sample.ele - this.lastAccepted.ele;
      if (Math.abs(dEle) >= 1.5 && Math.abs(dEle) / distM <= 0.35) {
        const prev2d = distM;
        distM = Math.hypot(distM, dEle);
        this.gpsAudit.slope3dBonusM += Math.max(0, distM - prev2d);
      }
    }

    let snappedNow = false;
    // Offline HMM-style Multi-Candidate A* road-graph matching across screen-off / alley gaps
    if (!this.demoMode && !this.treadmillMode && this.roadMatcher && this.lastAccepted) {
      const prevPt = this.lastAccepted;
      const dtSecGap = Math.max(0.4, (sample.ts - prevPt.ts) / 1000);
      if (isWakeGap || distM >= 18 || dtSecGap >= 5) {
        let matched = null;
        try {
          matched = this.roadMatcher(prevPt, { lat, lng }, {
            prevBearingDeg: this.lastBearingDeg,
            maxSnapDistM: isWakeGap ? 160 : 120,
            maxExpansions: 20000,
          });
        } catch {
          matched = null;
        }
        if (
          matched &&
          matched.matched &&
          Array.isArray(matched.points) &&
          matched.points.length >= 2 &&
          Number.isFinite(matched.distanceM) &&
          matched.distanceM >= distM * 0.92
        ) {
          const roadSpdMps = matched.distanceM / dtSecGap;
          if (roadSpdMps <= this.gpsOpts.maxSpeedMps) {
            const baseDistM = this.distanceM;
            if (matched.points.length >= 3) {
              let segCum = 0;
              for (let i = 1; i < matched.points.length - 1; i++) {
                const prevMp = matched.points[i - 1];
                const mp = matched.points[i];
                segCum += haversineMeters(prevMp[0], prevMp[1], mp[0], mp[1]);
                const frac = Math.min(1, segCum / Math.max(1, matched.distanceM));
                const eleVal =
                  Number.isFinite(prevPt.ele) && Number.isFinite(sample.ele)
                    ? prevPt.ele + (sample.ele - prevPt.ele) * frac
                    : null;
                this.points.push({
                  lat: mp[0],
                  lng: mp[1],
                  ts: Math.round(prevPt.ts + (sample.ts - prevPt.ts) * frac),
                  acc: sample.accuracy ?? 0,
                  speed: roadSpdMps,
                  ele: eleVal,
                  cumDist: baseDistM + segCum,
                  snapped: true,
                });
              }
            }
            // Snap endpoint directly onto matched road geometry (eliminates raw off-road endpoint)
            const endPt = matched.points[matched.points.length - 1];
            if (Array.isArray(endPt) && Number.isFinite(endPt[0]) && Number.isFinite(endPt[1])) {
              lat = endPt[0];
              lng = endPt[1];
            }
            const rawChordForAudit = distM;
            distM = matched.distanceM;
            spdMps = roadSpdMps;
            this.roadSnappedGaps += 1;
            this.gpsAudit.roadSnappedGaps += 1;
            this.gpsAudit.roadSnappedBonusM += Math.max(0, matched.distanceM - rawChordForAudit);
            snappedNow = true;
            this.onStatus({
              type: 'road_matched',
              message: `🛣️ Đã khớp đường thực (${Math.round(matched.distanceM)}m theo khúc cua)`,
            });
          }
        }
      }
    }

    // Continuous O(1) live point-to-road snapping (glues normal 1Hz fixes onto street centerline)
    if (!snappedNow && !this.demoMode && !this.treadmillMode && this.roadSnapper) {
      let sn = null;
      try {
        sn = this.roadSnapper(lat, lng, {
          maxSnapDistM: 30,
          prevBearingDeg: this.lastBearingDeg,
          prevEdgeIdx: this.lastRoadEdgeIdx,
        });
      } catch {
        sn = null;
      }
      if (sn && sn.snapped && Number.isFinite(sn.lat) && Number.isFinite(sn.lng)) {
        lat = sn.lat;
        lng = sn.lng;
        if (Number.isInteger(sn.edgeIdx)) this.lastRoadEdgeIdx = sn.edgeIdx;
        if (this.lastAccepted && distM > 0) {
          const snappedDist = haversineMeters(this.lastAccepted.lat, this.lastAccepted.lng, lat, lng);
          const dtSecSnap = Math.max(0.4, (sample.ts - this.lastAccepted.ts) / 1000);
          if (snappedDist <= this.gpsOpts.maxSpeedMps * dtSecSnap * 1.15) {
            distM = snappedDist;
            spdMps = distM / dtSecSnap;
          }
        }
      }
    }

    if (rawBearing !== null && distM >= 4) {
      this.lastBearingDeg = rawBearing;
    }

    if (this.lastAccepted && distM > 0) {
      this.distanceM += distM;
    }

    if (spdMps >= 0.42 || distM >= 4) {
      this.lastMoveMono = this.nowFn();
    }
    const spdKmh = spdMps * 3.6;
    if (spdKmh > this.maxSpeedKmh && spdKmh <= 42) {
      this.maxSpeedKmh = spdKmh;
    }

    const pt = {
      lat,
      lng,
      ts: sample.ts,
      acc: sample.accuracy ?? 0,
      speed: spdMps,
      ele: Number.isFinite(sample.ele) ? sample.ele : null,
      cumDist: this.distanceM,
    };

    this.points.push(pt);
    this.gpsAudit.acceptedFixes += 1;
    this._pushAuditFix({
      ts: sample.ts,
      lat,
      lng,
      acc: Math.round(sample.accuracy ?? 0),
      speedKmh: Math.round(spdMps * 36) / 10,
      ele: Number.isFinite(sample.ele) ? Math.round(sample.ele * 10) / 10 : null,
      status: snappedNow ? 'snapped' : 'ok',
    });
    if (Number.isFinite(pt.ele) && this.points.length >= 2) {
      const slope = evaluateSlopeGrade(this.points);
      this.lastSlopeGradePct = slope.gradePct;
      if (slope.steepWarning && this.nowFn() - this.lastSlopeWarnMs >= 25_000) {
        this.lastSlopeWarnMs = this.nowFn();
        this.onStatus({ type: 'steep_slope', message: `⛰️ ${slope.label}` });
      }
    }
    this.syncNativeLiveStats();
    this.lastAccepted = pt;
    this.lastPosition = { ...sample, lat, lng };

    const cutoff = sample.ts - 4500;
    this.recentSamples.push({ ts: sample.ts, speedMps: spdMps });
    while (this.recentSamples.length > 1 && this.recentSamples[0].ts < cutoff) {
      this.recentSamples.shift();
    }
    const avgMps =
      this.recentSamples.reduce((sum, s) => sum + s.speedMps, 0) / this.recentSamples.length;
    this.currentSpeedKmh = avgMps * 3.6;

    // Detect 1 km splits with full pace & speed
    const completedKm = Math.floor(this.distanceM / 1000);
    while (completedKm > this.lastSplitKm) {
      const nextKm = this.lastSplitKm + 1;
      const splitElapsedMs = Math.max(1000, this.elapsedMs - this.lastSplitElapsedMs);
      const splitSec = splitElapsedMs / 1000;
      const splitObj = {
        km: nextKm,
        elapsedMs: Math.round(this.elapsedMs),
        splitSec: Math.round(splitSec),
        paceSec: Math.round(splitSec),
        speedKmh: Math.round((3600 / splitSec) * 10) / 10,
      };
      this.splits.push(splitObj);
      this.onSplit(splitObj);
      this.lastSplitKm = nextKm;
      this.lastSplitElapsedMs = this.elapsedMs;
    }

    this.checkGoalMilestones();
    this.checkIntervalPhase();
    this.checkAutoPause();
    this.emit();
    return { ...res, distM, speedMps: spdMps };
  }

  checkIntervalPhase() {
    if (this.state !== 'running' || !this.intervalId) return;
    const ev = evaluateIntervalProgress(this.intervalId, this.elapsedMs, this.distanceM);
    if (ev.active && ev.phaseKey !== this.lastIntervalPhaseKey) {
      this.lastIntervalPhaseKey = ev.phaseKey;
      this.onIntervalPhase(ev);
    }
  }

  checkGoalMilestones() {
    if (this.state !== 'running') return;
    const ev = evaluateRunGoal({
      goalId: this.goalConfig.goalId,
      pacerMode: this.goalConfig.pacerMode,
      distanceM: this.distanceM,
      elapsedMs: this.elapsedMs,
    });
    if (!ev.hasGoal) return;
    if (ev.reachedDone && !this.goalDoneAnnounced) {
      this.goalDoneAnnounced = true;
      this.goalHalfAnnounced = true;
      this.onGoalMilestone({ milestone: 'done', goal: ev.goal, distanceM: this.distanceM, elapsedMs: this.elapsedMs });
    } else if (ev.reachedHalf && !this.goalHalfAnnounced) {
      this.goalHalfAnnounced = true;
      this.onGoalMilestone({ milestone: 'half', goal: ev.goal, distanceM: this.distanceM, elapsedMs: this.elapsedMs });
    }
  }

  checkAutoPause() {
    if (!this.autoPause || this.demoMode || this.state !== 'running') return false;
    if (this.weakSignal || this.gpsError) return false;
    if (this.nowFn() < this.resumeGraceUntilMono) return false;
    const now = this.nowFn();
    if (!this.lastMoveMono) {
      this.lastMoveMono = now;
      return false;
    }
    if (now - this.lastMoveMono >= this.autoPauseDelayMs) {
      this.pause(true);
      return true;
    }
    return false;
  }

  updateElapsed() {
    if (this.demoMode && this.state !== 'idle') {
      this.elapsedMs = Math.max(0, this.demoElapsedMs);
      return;
    }
    if (this.state === 'running') {
      const monoElapsed = Math.max(0, this.nowFn() - this.runStartMono - this.pausedTotalMs);
      const wallElapsed = this.runStartWall > 0
        ? Math.max(0, this.wallClockFn() - this.runStartWall - this.pausedTotalWallMs)
        : 0;
      this.elapsedMs = Math.max(this.elapsedMs, monoElapsed, wallElapsed);
    } else if (this.state === 'paused') {
      const monoElapsed = Math.max(0, this.pauseStartMono - this.runStartMono - this.pausedTotalMs);
      const wallElapsed = this.runStartWall > 0 && this.pauseStartWall > 0
        ? Math.max(0, this.pauseStartWall - this.runStartWall - this.pausedTotalWallMs)
        : 0;
      this.elapsedMs = Math.max(this.elapsedMs, monoElapsed, wallElapsed);
    }
  }

  start() {
    if (this.state !== 'idle') return;
    const prevPos = this.lastPosition;
    const prevAcc = this.gpsAccuracy;
    const prevRawMono = this.lastRawGpsMono;
    this.resetData();
    this.state = 'running';
    this.startedAtWall = this.wallClockFn();
    this.runStartWall = this.startedAtWall;
    this.pauseStartWall = 0;
    this.pausedTotalWallMs = 0;
    this.resumeGraceUntilMono = 0;
    this.runStartMono = this.nowFn();
    this.lastMoveMono = this.runStartMono;
    this.pausedTotalMs = 0;
    this.autoPaused = false;
    this.recovered = false;

    if (this.demoMode) {
      const r = DEMO_ROUTES[this.demoRouteKey] || DEMO_ROUTES.tran_phu;
      const first = r.waypoints[0];
      const ts = this.wallClockFn();
      this.gpsAccuracy = 4;
      this.ingestSample({ lat: first[0], lng: first[1], accuracy: 4, speed: 0, ts });
      this.startDemoLoop();
    } else if (!this.treadmillMode) {
      // Seed meter 0 from a fresh warm GPS lock so the first 10-30m are never dropped
      const isFreshWarmLock =
        prevPos &&
        Number.isFinite(prevPos.lat) &&
        Number.isFinite(prevPos.lng) &&
        (this.startedAtWall - (prevPos.ts || 0)) <= 15_000 &&
        (prevPos.accuracy ?? 999) <= this.gpsOpts.maxAccuracyM;
      if (isFreshWarmLock) {
        this.lastPosition = prevPos;
        this.gpsAccuracy = prevAcc;
        this.lastRawGpsMono = prevRawMono;
        this.ingestSample({ ...prevPos, ts: this.startedAtWall });
      }
      this.startPassiveWatch();
    }

    this.startClockLoop();
    this.checkIntervalPhase();
    this.acquireWakeLock();
    this.emit();
  }

  pause(isAuto = false) {
    if (this.state !== 'running') return;
    this.updateElapsed();
    this.pauseStartMono = this.nowFn();
    this.pauseStartWall = this.wallClockFn();
    this.state = 'paused';
    this.autoPaused = Boolean(isAuto);
    this.currentSpeedKmh = 0;
    this.recentSamples = [];
    this.stopDemoLoop();
    if (this.autoPaused) {
      this.onStatus({ type: 'auto_paused', message: 'Tự tạm dừng (đang đứng yên)' });
    }
    this.emit();
  }

  resume(isAuto = false) {
    if (this.state !== 'paused') return;
    const now = this.nowFn();
    this.pausedTotalMs += Math.max(0, now - this.pauseStartMono);
    if (this.pauseStartWall > 0) {
      this.pausedTotalWallMs += Math.max(0, this.wallClockFn() - this.pauseStartWall);
      this.pauseStartWall = 0;
    }
    this.resumeGraceUntilMono = now + 8000;
    this.state = 'running';
    this.autoPaused = false;
    this.recovered = false;
    this.lastMoveMono = now;
    if (!this.demoMode) {
      this.kalman.reset();
      if (this.lastAccepted) {
        this.lastAccepted = { ...this.lastAccepted, ts: this.wallClockFn() };
      }
    }
    if (this.demoMode) {
      this.startDemoLoop();
    }
    this.acquireWakeLock();
    if (isAuto) {
      this.onStatus({ type: 'auto_resumed', message: 'Đã tự tiếp tục chạy' });
    }
    this.emit();
  }

  serializeState() {
    if (this.state === 'idle') return null;
    this.updateElapsed();
    return {
      v: 1,
      wasRunning: this.state === 'running',
      savedAtWall: this.wallClockFn(),
      demoMode: this.demoMode,
      treadmillMode: this.treadmillMode,
      stepCount: this.stepCount,
      lastSlopeGradePct: this.lastSlopeGradePct,
      demoRouteKey: this.demoRouteKey,
      startedAtWall: this.startedAtWall,
      elapsedMs: Math.round(this.elapsedMs),
      distanceM: this.distanceM,
      maxSpeedKmh: this.maxSpeedKmh,
      lastSplitKm: this.lastSplitKm,
      lastSplitElapsedMs: Math.round(this.lastSplitElapsedMs),
      demoDistM: this.demoDistM,
      demoElapsedMs: Math.round(this.demoElapsedMs),
      goalConfig: { ...this.goalConfig },
      goalHalfAnnounced: this.goalHalfAnnounced,
      goalDoneAnnounced: this.goalDoneAnnounced,
      intervalId: this.intervalId,
      lastIntervalPhaseKey: this.lastIntervalPhaseKey,
      splits: this.splits.slice(),
      points: this.points.map((p) => ({
        lat: Math.round(p.lat * 1e5) / 1e5,
        lng: Math.round(p.lng * 1e5) / 1e5,
        ts: p.ts,
        acc: p.acc || 0,
        speed: Math.round((p.speed || 0) * 100) / 100,
        ele: Number.isFinite(p.ele) ? Math.round(p.ele * 10) / 10 : null,
        cumDist: Math.round((p.cumDist || 0) * 10) / 10,
      })),
    };
  }

  restoreState(saved, { autoContinue = false } = {}) {
    if (!saved || saved.v !== 1 || !Number.isFinite(saved.elapsedMs)) return false;
    this.resetData();
    this.demoMode = Boolean(saved.demoMode);
    this.treadmillMode = Boolean(saved.treadmillMode);
    this.stepCount = Math.max(0, Number(saved.stepCount) || 0);
    this.lastSlopeGradePct = Number(saved.lastSlopeGradePct) || 0;
    if (saved.demoRouteKey && DEMO_ROUTES[saved.demoRouteKey]) {
      this.demoRouteKey = saved.demoRouteKey;
      this.demoRoute = buildInterpolatedRoute(DEMO_ROUTES[saved.demoRouteKey].waypoints);
    }
    this.startedAtWall = saved.startedAtWall || this.wallClockFn();
    const now = this.nowFn();
    const nowWall = this.wallClockFn();
    const shouldContinue = Boolean(autoContinue && saved.wasRunning === true);
    const offMs = shouldContinue && saved.savedAtWall > 0
      ? Math.max(0, nowWall - saved.savedAtWall)
      : 0;
    this.elapsedMs = Math.max(0, saved.elapsedMs) + offMs;
    this.runStartMono = now - this.elapsedMs;
    this.pauseStartMono = shouldContinue ? 0 : now;
    this.pausedTotalMs = 0;
    this.runStartWall = nowWall - this.elapsedMs;
    this.pauseStartWall = shouldContinue ? 0 : nowWall;
    this.pausedTotalWallMs = 0;
    this.resumeGraceUntilMono = shouldContinue ? now + 15_000 : 0;
    this.lastMoveMono = now;
    this.distanceM = Math.max(0, Number(saved.distanceM) || 0);
    this.maxSpeedKmh = Math.max(0, Number(saved.maxSpeedKmh) || 0);
    this.lastSplitKm = Number(saved.lastSplitKm) || 0;
    this.lastSplitElapsedMs = Number(saved.lastSplitElapsedMs) || 0;
    this.demoDistM = Number(saved.demoDistM) || 0;
    this.demoElapsedMs = Number(saved.demoElapsedMs) || this.elapsedMs;
    if (saved.goalConfig && typeof saved.goalConfig === 'object') {
      this.goalConfig = {
        goalId: saved.goalConfig.goalId || 'free',
        pacerMode: ['off', 'easy', 'tempo'].includes(saved.goalConfig.pacerMode) ? saved.goalConfig.pacerMode : 'off',
      };
    }
    this.goalHalfAnnounced = Boolean(saved.goalHalfAnnounced);
    this.goalDoneAnnounced = Boolean(saved.goalDoneAnnounced);
    this.intervalId = saved.intervalId || null;
    this.lastIntervalPhaseKey = saved.lastIntervalPhaseKey || null;
    this.splits = Array.isArray(saved.splits) ? saved.splits.slice() : [];
    this.points = Array.isArray(saved.points) ? saved.points.slice() : [];
    // Keep lastAccepted.ts untouched so the next GPS fix bridges the exact distance covered while phone was off
    this.lastAccepted = this.points.length ? this.points[this.points.length - 1] : null;
    this.lastPosition = this.lastAccepted;
    this.state = shouldContinue ? 'running' : 'paused';
    this.autoPaused = false;
    this.recovered = true;
    this.startClockLoop();
    if (shouldContinue) {
      if (this.demoMode) {
        this.startDemoLoop();
      } else if (!this.treadmillMode) {
        this.startPassiveWatch();
        if (typeof navigator !== 'undefined' && navigator.geolocation?.getCurrentPosition) {
          try {
            navigator.geolocation.getCurrentPosition(
              (pos) => this.handleRawPosition(pos),
              () => {},
              { enableHighAccuracy: true, maximumAge: 5000, timeout: 12000 }
            );
          } catch { /* ignore */ }
        }
      }
      this.acquireWakeLock();
    }
    this.emit();
    return true;
  }

  // Retroactively snap straight-line screen-off / alley gaps in active track to real road curves
  repairUnmatchedGaps(router) {
    if (this.demoMode || this.treadmillMode || !router || !router.ready || this.points.length < 2) {
      return { changed: false, gapsMatched: 0, newDistanceM: this.distanceM };
    }
    const baseWall = this.startedAtWall || this.points[0].ts || this.wallClockFn();
    const compact = this.points.map((p) => {
      const row = [p.lat, p.lng, Math.max(0, Math.round(((p.ts || baseWall) - baseWall) / 1000)), p.speed || 0];
      if (Number.isFinite(p.ele)) row.push(p.ele);
      return row;
    });
    const res = snapTrackGapsToRoads(compact, router, {
      minGapM: 22,
      minGapSec: 4,
      maxSnapDistM: 160,
      maxExpansions: 20000,
    });
    if (!res.changed || !Array.isArray(res.points) || res.points.length < 2) {
      return { changed: false, gapsMatched: 0, newDistanceM: this.distanceM };
    }
    const rebuilt = [];
    let cum = 0;
    for (let i = 0; i < res.points.length; i++) {
      const rp = res.points[i];
      if (i > 0) {
        cum += haversineMeters(res.points[i - 1][0], res.points[i - 1][1], rp[0], rp[1]);
      }
      rebuilt.push({
        lat: rp[0],
        lng: rp[1],
        ts: baseWall + (Number(rp[2]) || 0) * 1000,
        acc: 10,
        speed: Number(rp[3]) || 0,
        ele: Number.isFinite(rp[4]) ? rp[4] : null,
        cumDist: cum,
      });
    }
    this.points = rebuilt;
    this.distanceM = Math.max(this.distanceM, cum);
    this.roadSnappedGaps += res.gapsMatched;
    if (this.gpsAudit) {
      this.gpsAudit.roadSnappedGaps += res.gapsMatched;
      this.gpsAudit.roadSnappedBonusM += Math.max(0, res.newDistanceM - res.oldDistanceM);
    }
    this.lastAccepted = rebuilt[rebuilt.length - 1];
    this.lastPosition = this.lastAccepted;
    this.emit();
    return { changed: true, gapsMatched: res.gapsMatched, newDistanceM: this.distanceM };
  }

  stop() {
    if (this.state === 'idle') return null;
    this.updateElapsed();
    const record = this.buildSessionRecord();
    this.state = 'idle';
    this.recovered = false;
    this.stopClockLoop();
    this.stopDemoLoop();
    if (!this.demoMode && this.nativeTrackingActive && hasNativeAndroidGps()) {
      this.nativeTrackingActive = false;
      try { window.MoeNativeGps.stopTracking?.(); } catch { /* ignore */ }
    }
    this.releaseWakeLock();
    this.currentSpeedKmh = 0;
    this.emit();
    return record;
  }

  computeCaloriesForState(avgSpeedKmh) {
    if (this.distanceM < 5 || this.elapsedMs < 1000) {
      return { grossKcal: 0, netKcal: 0 };
    }
    const res = calculateCalories({
      weightKg: this.profile.weightKg,
      heightCm: this.profile.heightCm,
      age: this.profile.age,
      sex: this.profile.sex,
      distanceKm: this.distanceM / 1000,
      speedKmh: Math.max(3.0, avgSpeedKmh || 8.0),
    });
    return { grossKcal: res.grossKcal, netKcal: res.netKcal };
  }

  buildSessionRecord() {
    const elapsedSec = this.elapsedMs / 1000;
    const avgSpeedKmh = elapsedSec > 0 ? (this.distanceM / 1000) / (elapsedSec / 3600) : 0;
    const avgPaceSec = this.distanceM >= 10 ? elapsedSec / (this.distanceM / 1000) : 0;
    const cal = this.computeCaloriesForState(avgSpeedKmh);
    const rTSS = calculateRunTSS({
      durationMs: this.elapsedMs,
      distanceM: this.distanceM,
      thresholdSpeedKmh: this.profile.thresholdSpeedKmh || 11.5,
    });
    const estVdot = this.distanceM >= 1500 && elapsedSec >= 300
      ? calculateVDOT(this.distanceM, elapsedSec / 60)
      : null;

    const eleStats = computeElevationStats(this.points);
    const rec = {
      id: `run_${this.wallClockFn()}`,
      routeName: this.demoMode ? (DEMO_ROUTES[this.demoRouteKey]?.label || 'Trần Phú') : (this.cityName || 'TP. Nha Trang'),
      startedAt: this.startedAtWall || this.wallClockFn(),
      endedAt: this.wallClockFn(),
      durationMs: Math.round(this.elapsedMs),
      distanceM: Math.round(this.distanceM * 10) / 10,
      avgSpeedKmh: Math.round(avgSpeedKmh * 100) / 100,
      maxSpeedKmh: Math.round(this.maxSpeedKmh * 10) / 10,
      avgPaceSec: Math.round(avgPaceSec),
      caloriesGross: cal.grossKcal,
      caloriesNet: cal.netKcal,
      rTSS,
      estVdot,
      demo: this.demoMode,
      splits: this.splits.slice(),
      // Compact [lat, lng, tSec, speedMps] (adds 5th element eleM only when elevation exists)
      points: this.points.map((p) => {
        const base = [
          Math.round(p.lat * 1e5) / 1e5,
          Math.round(p.lng * 1e5) / 1e5,
          Math.round((p.ts - (this.startedAtWall || p.ts)) / 1000),
          Math.round((p.speed || 0) * 100) / 100,
        ];
        if (Number.isFinite(p.ele)) base.push(Math.round(p.ele * 10) / 10);
        return base;
      }),
    };
    const avgAccuracyM = this.accCount > 0 ? Math.round((this.accSum / this.accCount) * 10) / 10 : null;
    const prec = evaluateTrackPrecision(rec.points, {
      avgAccuracyM,
      snappedGaps: this.roadSnappedGaps || 0,
    });
    if (avgAccuracyM !== null) rec.avgAccuracyM = avgAccuracyM;
    rec.snappedGaps = this.roadSnappedGaps || 0;
    rec.precisionPct = prec.scorePct;
    rec.precisionLabel = prec.label;
    const rej = this.gpsAudit?.rejected || {};
    rec.audit = {
      rawFixes: this.gpsAudit?.rawFixes || this.points.length,
      acceptedFixes: this.gpsAudit?.acceptedFixes || this.points.length,
      rejectedTotal: Object.values(rej).reduce((s, v) => s + (Number(v) || 0), 0),
      rejectedSpikes: rej.spike || 0,
      rejectedJitter: rej.jitter || 0,
      stationarySuppressed: this.gpsAudit?.stationarySuppressed || 0,
      snappedGaps: this.roadSnappedGaps || 0,
      snappedBonusM: Math.round((this.gpsAudit?.roadSnappedBonusM || 0) * 10) / 10,
      slope3dBonusM: Math.round((this.gpsAudit?.slope3dBonusM || 0) * 10) / 10,
    };
    if (eleStats.hasElevation) {
      rec.elevationGainM = eleStats.ascentM;
      rec.elevationLossM = eleStats.descentM;
      rec.gapKmh = calculateGradeAdjustedPace(avgSpeedKmh, this.distanceM > 50 ? eleStats.ascentM / this.distanceM : 0).gapKmh;
    }
    return rec;
  }

  startClockLoop() {
    this.stopClockLoop();
    this.timerId = setInterval(() => {
      if (this.state === 'running') {
        this.updateElapsed();
        if (!this.demoMode && this.lastRawGpsMono > 0 && this.nowFn() - this.lastRawGpsMono >= 25_000) {
          this.restartGpsWatch();
        }
        this.checkGoalMilestones();
        this.checkIntervalPhase();
        this.checkAutoPause();
        this.emit();
      }
    }, 1000);
    if (typeof this.timerId?.unref === 'function') this.timerId.unref();
  }

  stopClockLoop() {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  startDemoLoop() {
    this.stopDemoLoop();
    let tick = 0;
    this.demoTimerId = setInterval(() => {
      if (this.state !== 'running' || !this.demoMode) return;
      tick += 1;
      // Vary speed smoothly between ~9.8 and ~14.5 km/h so speed heatmap shows clear color bands
      const speedMps = 3.35 + 0.68 * Math.sin(tick * 0.55);
      const stepM = speedMps * 1.0 * 8;
      const stepMs = Math.round((stepM / speedMps) * 1000);
      this.demoDistM += stepM;
      this.demoElapsedMs += stepMs;
      const pos = pointAlongRoute(this.demoRoute, this.demoDistM);
      const baseTs = this.lastAccepted ? this.lastAccepted.ts : this.wallClockFn();
      this.ingestSample({
        lat: pos.lat,
        lng: pos.lng,
        accuracy: 4,
        speed: speedMps,
        ts: baseTs + stepMs,
      });
    }, 900);
  }

  stopDemoLoop() {
    if (this.demoTimerId !== null) {
      clearInterval(this.demoTimerId);
      this.demoTimerId = null;
    }
  }

  async acquireWakeLock() {
    if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
    try {
      if (!this.wakeLock) {
        this.wakeLock = await navigator.wakeLock.request('screen');
        this.wakeLock.addEventListener('release', () => {
          this.wakeLock = null;
        });
      }
      if (!this.visibilityHandler && typeof document !== 'undefined') {
        this.visibilityHandler = () => {
          if (document.visibilityState === 'visible' && this.state === 'running') {
            this.onWakeFromBackground();
          }
        };
        document.addEventListener('visibilitychange', this.visibilityHandler);
      }
    } catch {
      // Wake Lock unsupported or denied
    }
  }

  releaseWakeLock() {
    if (this.visibilityHandler && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
      this.visibilityHandler = null;
    }
    if (this.wakeLock) {
      this.wakeLock.release().catch(() => {});
      this.wakeLock = null;
    }
  }

  getSnapshot() {
    this.updateElapsed();
    const elapsedSec = this.elapsedMs / 1000;
    const avgSpeedKmh = elapsedSec > 0 ? (this.distanceM / 1000) / (elapsedSec / 3600) : 0;
    const currentPaceSec = this.currentSpeedKmh >= 0.5 ? 3600 / this.currentSpeedKmh : 0;
    const avgPaceSec = this.distanceM >= 10 && elapsedSec > 0 ? elapsedSec / (this.distanceM / 1000) : 0;
    const cal = this.computeCaloriesForState(avgSpeedKmh);

    return {
      state: this.state,
      autoPaused: this.autoPaused,
      recovered: this.recovered,
      autoPause: this.autoPause,
      goalConfig: { ...this.goalConfig },
      intervalId: this.intervalId,
      demoMode: this.demoMode,
      treadmillMode: this.treadmillMode,
      stepCount: this.stepCount,
      lastSlopeGradePct: this.lastSlopeGradePct,
      demoRouteKey: this.demoRouteKey,
      distanceM: this.distanceM,
      elapsedMs: this.elapsedMs,
      currentSpeedKmh: this.state === 'running' ? this.currentSpeedKmh : 0,
      avgSpeedKmh,
      maxSpeedKmh: this.maxSpeedKmh,
      currentPaceSec: this.state === 'running' ? currentPaceSec : 0,
      avgPaceSec,
      caloriesGross: cal.grossKcal,
      caloriesNet: cal.netKcal,
      points: this.points,
      splits: this.splits,
      lastPosition: this.lastPosition,
      gpsAccuracy: this.gpsAccuracy,
      satCount: this.nativeSatCount,
      gpsError: this.gpsError,
      gpsAudit: this.gpsAudit
        ? {
            ...this.gpsAudit,
            rejected: { ...this.gpsAudit.rejected },
            recentFixes: this.gpsAudit.recentFixes.slice(),
          }
        : null,
    };
  }

  emit() {
    this.onUpdate(this.getSnapshot());
  }

  destroy() {
    this.stopClockLoop();
    this.stopDemoLoop();
    this.stopGpsWatch();
    this.releaseWakeLock();
  }
}
