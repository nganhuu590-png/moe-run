// Modular Feature Engine for Moe Run v28 (0 dependencies, browser & Node.js compatible).
// Covers: #2 Preset Routes, #3 Slope Grade Coloring, #5 Treadmill Pedometer,
// #10 Gym Tempo Coach, #11 Rank-Up Transition, #12 Weekly Quests, #13 Achievements,
// #14 Private Progress Photos, #17 BLE Heart Rate (0x2A37), #20 Offline SOS SMS.

export const LAST_TIER_KEY = 'moe_run_last_tier_v1';
export const PHOTOS_KEY = 'moe_run_progress_photos_v1';
export const SOS_KEY = 'moe_run_sos_contact_v1';

// --- #2 Scenic Offline Preset Routes (TP. Nha Trang & TP. Buôn Ma Thuột) ---
export const PRESET_ROUTES = [
  {
    id: 'nt_3k_tranphu',
    city: 'nhatrang',
    label: '3 km · Biển Trần Phú',
    distanceKm: 3,
    waypoints: [
      [12.2388, 109.1967],
      [12.2455, 109.1972],
      [12.2528, 109.1979],
      [12.2602, 109.1986],
      [12.2650, 109.1991],
    ],
  },
  {
    id: 'nt_5k_cautranphu',
    city: 'nhatrang',
    label: '5 km · Quảng trường → Cầu Trần Phú',
    distanceKm: 5,
    waypoints: [
      [12.2320, 109.1959],
      [12.2392, 109.1968],
      [12.2475, 109.1974],
      [12.2562, 109.1982],
      [12.2665, 109.1993],
      [12.2738, 109.2008],
      [12.2782, 109.2016],
    ],
  },
  {
    id: 'nt_10k_pvd',
    city: 'nhatrang',
    label: '10 km · Trần Phú → Hòn Chồng → Phạm Văn Đồng',
    distanceKm: 10,
    waypoints: [
      [12.2345, 109.1962],
      [12.2475, 109.1974],
      [12.2665, 109.1993],
      [12.2738, 109.2008],
      [12.2815, 109.2028],
      [12.2925, 109.2072],
      [12.3045, 109.2118],
      [12.2925, 109.2072],
      [12.2738, 109.2008],
    ],
  },
  {
    id: 'bmt_3k_ntt',
    city: 'bmt',
    label: '3 km · Ngã Sáu → Nguyễn Tất Thành',
    distanceKm: 3,
    waypoints: [
      [12.6797, 108.0447],
      [12.6836, 108.0512],
      [12.6879, 108.0585],
      [12.6928, 108.0652],
    ],
  },
  {
    id: 'bmt_5k_leduan',
    city: 'bmt',
    label: '5 km · Lê Duẩn → Phan Chu Trinh',
    distanceKm: 5,
    waypoints: [
      [12.6685, 108.0322],
      [12.6742, 108.0385],
      [12.6797, 108.0447],
      [12.6865, 108.0445],
      [12.6938, 108.0458],
      [12.7012, 108.0480],
    ],
  },
  {
    id: 'bmt_10k_eakao',
    city: 'bmt',
    label: '10 km · Trung tâm → Hướng Hồ Ea Kao',
    distanceKm: 10,
    waypoints: [
      [12.6797, 108.0447],
      [12.6685, 108.0322],
      [12.6565, 108.0338],
      [12.6420, 108.0355],
      [12.6285, 108.0365],
      [12.6420, 108.0355],
      [12.6565, 108.0338],
    ],
  },
];

export function getPresetRoutesForCity(cityId = 'nhatrang') {
  const c = cityId === 'bmt' ? 'bmt' : 'nhatrang';
  return PRESET_ROUTES.filter((r) => r.city === c);
}

// --- #3 Slope Grade Evaluation & Coloring ---
export function colorForGradePct(gradePct = 0) {
  const g = Number(gradePct) || 0;
  if (g < -3) return '#38bdf8';  // Downhill (blue)
  if (g < 3) return '#c6ff00';   // Flat (volt)
  if (g < 6) return '#ff8a00';   // Moderate climb (orange)
  return '#ff2a3c';              // Steep climb (crimson)
}

export function evaluateSlopeGrade(points = []) {
  if (!Array.isArray(points) || points.length < 2) {
    return { gradePct: 0, steepWarning: false, label: 'Bằng phẳng', color: colorForGradePct(0) };
  }
  const latest = points[points.length - 1];
  const latestEle = Number.isFinite(latest?.ele) ? latest.ele : (Array.isArray(latest) && Number.isFinite(latest[4]) ? latest[4] : null);
  const latestDist = Number.isFinite(latest?.cumDist) ? latest.cumDist : 0;
  if (latestEle === null) {
    return { gradePct: 0, steepWarning: false, label: 'Chưa có độ cao', color: colorForGradePct(0) };
  }
  // Find reference point ~20-60m back
  let ref = points[0];
  for (let i = points.length - 2; i >= 0; i--) {
    const p = points[i];
    const d = Number.isFinite(p?.cumDist) ? p.cumDist : 0;
    if (latestDist - d >= 20) {
      ref = p;
      break;
    }
  }
  const refEle = Number.isFinite(ref?.ele) ? ref.ele : (Array.isArray(ref) && Number.isFinite(ref[4]) ? ref[4] : null);
  const refDist = Number.isFinite(ref?.cumDist) ? ref.cumDist : 0;
  const runM = latestDist - refDist;
  if (refEle === null || runM < 8) {
    return { gradePct: 0, steepWarning: false, label: 'Bằng phẳng', color: colorForGradePct(0) };
  }
  const gradePct = Math.max(-25, Math.min(25, ((latestEle - refEle) / runM) * 100));
  const rounded = Math.round(gradePct * 10) / 10;
  const steepWarning = rounded >= 6;
  const label = steepWarning
    ? `Dốc cao +${rounded}% — giảm nhịp bước`
    : rounded >= 3
      ? `Leo dốc nhẹ +${rounded}%`
      : rounded <= -3
        ? `Xuống dốc ${rounded}%`
        : `Bằng phẳng (${rounded}%)`;
  return { gradePct: rounded, steepWarning, label, color: colorForGradePct(rounded) };
}

// --- #5 Treadmill Pedometer (No-GPS Indoor Mode) ---
export function estimateStrideMeters(heightCm = 170, running = true) {
  const h = Math.max(120, Math.min(225, Number(heightCm) || 170));
  return Math.round((h * (running ? 0.45 : 0.415)) / 100 * 100) / 100;
}

export class TreadmillPedometer {
  constructor({ onStep = () => {}, threshold = 11.8, minIntervalMs = 280 } = {}) {
    this.onStep = onStep;
    this.threshold = threshold;
    this.minIntervalMs = minIntervalMs;
    this.lastStepMs = 0;
    this.steps = 0;
    this.running = false;
    this.boundHandler = (ev) => this.handleMotion(ev);
  }

  handleMotion(ev) {
    if (!this.running) return;
    const acc = ev?.accelerationIncludingGravity || ev?.acceleration;
    if (!acc) return;
    const x = Number(acc.x) || 0;
    const y = Number(acc.y) || 0;
    const z = Number(acc.z) || 0;
    const mag = Math.sqrt(x * x + y * y + z * z);
    const now = Date.now();
    if (mag >= this.threshold && now - this.lastStepMs >= this.minIntervalMs) {
      this.lastStepMs = now;
      this.steps += 1;
      this.onStep(now, this.steps);
    }
  }

  async start() {
    if (this.running) return true;
    if (typeof window === 'undefined') return false;
    try {
      if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
        const perm = await DeviceMotionEvent.requestPermission();
        if (perm !== 'granted') return false;
      }
      window.addEventListener('devicemotion', this.boundHandler);
      this.running = true;
      return true;
    } catch {
      return false;
    }
  }

  stop() {
    if (typeof window !== 'undefined') {
      try { window.removeEventListener('devicemotion', this.boundHandler); } catch { /* ignore */ }
    }
    this.running = false;
  }

  reset() {
    this.steps = 0;
    this.lastStepMs = 0;
  }
}

// --- #10 Gym Tempo Beep Coach (e.g., 2-1-1, 3-1-1, 1-1-3) ---
export function parseTempoSpec(tempo = '2-1-1') {
  const m = String(tempo || '').match(/(\d+)\s*[-/]\s*(\d+)\s*[-/]\s*(\d+)/);
  if (!m) return [2, 1, 1];
  return [
    Math.max(0, Math.min(8, Number(m[1]) || 0)),
    Math.max(0, Math.min(8, Number(m[2]) || 0)),
    Math.max(0, Math.min(8, Number(m[3]) || 0)),
  ];
}

export class GymTempoCoach {
  constructor({ onPhase = () => {} } = {}) {
    this.onPhase = onPhase;
    this.timerId = null;
    this.running = false;
    this.phases = [];
    this.idx = 0;
    this.ctx = null;
  }

  _beep(freq, dur = 0.08) {
    try {
      const AudioCtx = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
      if (!AudioCtx) return;
      if (!this.ctx) this.ctx = new AudioCtx();
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.value = 0.07;
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + dur);
    } catch { /* ignore */ }
  }

  start(tempoStr = '2-1-1') {
    this.stop();
    const [downSec, holdSec, upSec] = parseTempoSpec(tempoStr);
    this.phases = [
      downSec > 0 ? { label: `HẠ (${downSec}s)`, sec: downSec, freq: 440 } : null,
      holdSec > 0 ? { label: `GIỮ (${holdSec}s)`, sec: holdSec, freq: 620 } : null,
      upSec > 0 ? { label: `ĐẨY (${upSec}s)`, sec: upSec, freq: 880 } : null,
    ].filter(Boolean);
    if (!this.phases.length) return false;
    this.running = true;
    this.idx = 0;
    const step = () => {
      if (!this.running) return;
      const p = this.phases[this.idx % this.phases.length];
      this.onPhase(p.label);
      this._beep(p.freq, 0.075);
      this.idx += 1;
      this.timerId = setTimeout(step, Math.max(500, p.sec * 1000));
    };
    step();
    return true;
  }

  stop() {
    this.running = false;
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (this.ctx) {
      try { this.ctx.close?.().catch?.(() => {}); } catch { /* ignore */ }
      this.ctx = null;
    }
    this.onPhase('');
  }
}

// --- #11 Rank-Up Fullscreen Celebration Check ---
export function checkRankUpTransition(currentTierNum = 1, { commit = true } = {}) {
  const cur = Math.max(1, Math.min(10, Math.floor(Number(currentTierNum) || 1)));
  if (typeof localStorage === 'undefined') return { rankedUp: false, prevTier: cur, newTier: cur };
  let prev = 0;
  try {
    prev = Number(localStorage.getItem(LAST_TIER_KEY) || 0);
  } catch { /* ignore */ }
  if (commit) {
    try { localStorage.setItem(LAST_TIER_KEY, String(cur)); } catch { /* ignore */ }
  }
  if (prev > 0 && cur > prev) {
    return { rankedUp: true, prevTier: prev, newTier: cur };
  }
  return { rankedUp: false, prevTier: prev || cur, newTier: cur };
}

// --- #12 Weekly Quests (reset Monday 00:00 local) ---
function getWeekStartMs(nowMs = Date.now()) {
  const d = new Date(nowMs);
  const day = (d.getDay() + 6) % 7; // Monday = 0
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - day);
  return d.getTime();
}

export function computeWeeklyQuests(runs = [], gymState = {}, nowMs = Date.now()) {
  const startMs = getWeekStartMs(nowMs);
  const weekRuns = (Array.isArray(runs) ? runs : []).filter(
    (r) => r && (Number(r.startedAt) || 0) >= startMs && (!Number.isFinite(r.avgSpeedKmh) || r.avgSpeedKmh <= 40)
  );
  const weekKm = Math.round(weekRuns.reduce((s, r) => s + (Number(r.distanceM) || 0) / 1000, 0) * 100) / 100;
  const earlyRuns = weekRuns.filter((r) => {
    const dt = new Date(r.startedAt);
    const mins = dt.getHours() * 60 + dt.getMinutes();
    return mins < 7 * 60 + 30;
  }).length;
  const gymSessions = Math.max(0, Math.floor(Number(gymState?.sessionsCount) || 0));

  const quests = [
    {
      id: 'q_km_12',
      emoji: '🏃',
      title: 'Chạy đủ 12 km tuần này',
      current: weekKm,
      target: 12,
      unit: 'km',
      pct: Math.min(100, Math.round((weekKm / 12) * 100)),
      done: weekKm >= 12,
      rewardPts: 150,
    },
    {
      id: 'q_gym_3',
      emoji: '🏋️',
      title: 'Tích lũy ≥3 buổi Gym PPL',
      current: gymSessions,
      target: 3,
      unit: 'buổi',
      pct: Math.min(100, Math.round((gymSessions / 3) * 100)),
      done: gymSessions >= 3,
      rewardPts: 150,
    },
    {
      id: 'q_early',
      emoji: '🌅',
      title: '1 buổi chạy sáng trước 07:30',
      current: earlyRuns,
      target: 1,
      unit: 'buổi',
      pct: Math.min(100, earlyRuns >= 1 ? 100 : 0),
      done: earlyRuns >= 1,
      rewardPts: 100,
    },
  ];
  const bonusScore = quests.reduce((s, q) => s + (q.done ? q.rewardPts : 0), 0);
  return { quests, doneCount: quests.filter((q) => q.done).length, bonusScore, weekKm };
}

// --- #13 Achievements (8 Unlockable Badges) ---
export function computeAchievements(runs = [], gymState = {}, profile = {}, physiqueInfo = {}) {
  const safeRuns = (Array.isArray(runs) ? runs : []).filter((r) => r && (!Number.isFinite(r.avgSpeedKmh) || r.avgSpeedKmh <= 40));
  const totalKm = safeRuns.reduce((s, r) => s + (Number(r.distanceM) || 0) / 1000, 0);
  const longestKm = safeRuns.reduce((m, r) => Math.max(m, (Number(r.distanceM) || 0) / 1000), 0);
  const hasEarly = safeRuns.some((r) => {
    const dt = new Date(r.startedAt || 0);
    return dt.getHours() * 60 + dt.getMinutes() < 7 * 60;
  });
  const gymSessions = Math.max(0, Math.floor(Number(gymState?.sessionsCount) || 0));
  const benchLogs = Array.isArray(gymState?.setLogs?.ps1) ? gymState.setLogs.ps1 : [];
  const benchDone = benchLogs.some((s) => s && s.done && Number(s.kg) >= 40);
  const bmi = Number(physiqueInfo?.bmi) || 0;
  const tierNum = Number(physiqueInfo?.tier?.tier) || 1;

  const list = [
    { id: 'early_bird', emoji: '🌅', title: 'Chiến binh bình minh', desc: 'Chạy 1 buổi trước 7h sáng', unlocked: hasEarly },
    { id: 'first_5k', emoji: '🥉', title: 'Kỷ lục 5 km', desc: 'Hoàn thành 1 buổi ≥5 km', unlocked: longestKm >= 5 },
    { id: 'first_10k', emoji: '🥈', title: 'Kỷ lục 10 km', desc: 'Hoàn thành 1 buổi ≥10 km', unlocked: longestKm >= 10 },
    { id: 'gym_rat', emoji: '💪', title: 'Tín đồ Gym', desc: 'Ghi nhận ≥5 buổi Gym', unlocked: gymSessions >= 5 },
    { id: 'bench_king', emoji: '🦍', title: 'Vua Đẩy Ngực', desc: 'Hoàn thành hiệp Bench Press ≥40 kg', unlocked: benchDone },
    { id: 'prime_bmi', emoji: '⚖️', title: 'Chuẩn Thể Hình', desc: 'BMI trong ngưỡng chuẩn 18.5–22.9', unlocked: bmi >= 18.5 && bmi < 23 },
    { id: 'km_50', emoji: '🔥', title: 'Bền bỉ 50 km', desc: 'Tích lũy tổng ≥50 km chạy bộ', unlocked: totalKm >= 50 },
    { id: 'legend', emoji: '🐉', title: 'Huyền thoại', desc: 'Chạm từ Bậc 7 Thể Hình trở lên', unlocked: tierNum >= 7 },
  ];
  return { list, unlockedCount: list.filter((a) => a.unlocked).length, total: list.length };
}

// --- #14 Private On-Device Progress Photos (100% offline localStorage, max 12) ---
export function loadProgressPhotos() {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(PHOTOS_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.filter((x) => x && x.id && x.dataUrl) : [];
  } catch {
    return [];
  }
}

export function saveProgressPhoto({ dataUrl, weightKg = 0, heightCm = 0, bmi = 0, note = '' } = {}) {
  if (!dataUrl || typeof localStorage === 'undefined') return loadProgressPhotos();
  const list = loadProgressPhotos();
  const d = new Date();
  const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  list.unshift({
    id: `ph_${Date.now()}`,
    date: dateStr,
    weightKg: Number(weightKg) || 0,
    heightCm: Number(heightCm) || 0,
    bmi: Number(bmi) || 0,
    note: String(note || '').slice(0, 60),
    dataUrl: String(dataUrl),
  });
  const capped = list.slice(0, 12);
  try {
    localStorage.setItem(PHOTOS_KEY, JSON.stringify(capped));
  } catch {
    try { localStorage.setItem(PHOTOS_KEY, JSON.stringify(capped.slice(0, 4))); } catch { /* ignore */ }
  }
  return capped;
}

export function deleteProgressPhoto(id) {
  const next = loadProgressPhotos().filter((p) => p.id !== id);
  if (typeof localStorage !== 'undefined') {
    try { localStorage.setItem(PHOTOS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  }
  return next;
}

// --- #17 Bluetooth LE Heart Rate Monitor (GATT 0x180D / 0x2A37) ---
export function parseHeartRateMeasurement(dataView) {
  if (!dataView || typeof dataView.getUint8 !== 'function' || dataView.byteLength < 2) return null;
  const flags = dataView.getUint8(0);
  const is16Bit = (flags & 0x01) !== 0;
  if (is16Bit) {
    if (dataView.byteLength < 3) return null;
    return dataView.getUint16(1, true);
  }
  return dataView.getUint8(1);
}

export function classifyHrZone(bpm, age = 26) {
  const b = Number(bpm) || 0;
  const hrMax = Math.round(208 - 0.7 * Math.max(12, Math.min(95, Number(age) || 26)));
  if (b <= 0) return { key: '--', label: 'Chờ nhịp tim', pct: 0, hrMax };
  const pct = Math.round((b / hrMax) * 100);
  if (pct < 60) return { key: 'Z1', label: 'Hồi phục nhẹ', pct, hrMax };
  if (pct < 70) return { key: 'Z2', label: 'Đốt mỡ · Nền bền', pct, hrMax };
  if (pct < 80) return { key: 'Z3', label: 'Sức bền hiếu khí', pct, hrMax };
  if (pct < 90) return { key: 'Z4', label: 'Ngưỡng bền', pct, hrMax };
  return { key: 'Z5', label: 'Tối đa (HIIT)', pct, hrMax };
}

export class BleHeartRateMonitor {
  constructor({ onBpm = () => {}, onState = () => {} } = {}) {
    this.onBpm = onBpm;
    this.onState = onState;
    this.device = null;
    this.bpm = 0;
    this.connected = false;
  }

  isSupported() {
    return typeof navigator !== 'undefined' && Boolean(navigator.bluetooth?.requestDevice);
  }

  async connect() {
    if (!this.isSupported()) {
      throw new Error('Trình duyệt hiện tại chưa hỗ trợ Bluetooth LE nhịp tim (dùng Chrome Android hoặc app).');
    }
    const dev = await navigator.bluetooth.requestDevice({
      filters: [{ services: [0x180d] }],
    });
    this.device = dev;
    dev.addEventListener('gattserverdisconnected', () => {
      this.connected = false;
      this.bpm = 0;
      this.onState({ connected: false, name: '' });
      this.onBpm(0);
    });
    const server = await dev.gatt.connect();
    const svc = await server.getPrimaryService(0x180d);
    const ch = await svc.getCharacteristic(0x2a37);
    await ch.startNotifications();
    ch.addEventListener('characteristicvaluechanged', (ev) => {
      const val = parseHeartRateMeasurement(ev.target.value);
      if (val && val >= 30 && val <= 235) {
        this.bpm = val;
        this.onBpm(val);
      }
    });
    this.connected = true;
    this.onState({ connected: true, name: dev.name || 'Cảm biến HR' });
    return { connected: true, name: dev.name || 'Cảm biến HR' };
  }

  disconnect() {
    try {
      if (this.device?.gatt?.connected) this.device.gatt.disconnect();
    } catch { /* ignore */ }
    this.connected = false;
    this.bpm = 0;
    this.onState({ connected: false, name: '' });
    this.onBpm(0);
  }
}

// --- #20 Offline Emergency SOS SMS ---
export function loadSosContact() {
  if (typeof localStorage === 'undefined') return { name: '', phone: '' };
  try {
    const p = JSON.parse(localStorage.getItem(SOS_KEY) || '{}');
    return {
      name: String(p?.name || '').trim().slice(0, 48),
      phone: String(p?.phone || '').replace(/[^\d+]/g, '').slice(0, 20),
    };
  } catch {
    return { name: '', phone: '' };
  }
}

export function saveSosContact({ name = '', phone = '' } = {}) {
  const clean = {
    name: String(name || '').trim().slice(0, 48),
    phone: String(phone || '').replace(/[^\d+]/g, '').slice(0, 20),
  };
  if (typeof localStorage !== 'undefined') {
    try { localStorage.setItem(SOS_KEY, JSON.stringify(clean)); } catch { /* ignore */ }
  }
  return clean;
}

export function buildSosSmsUri(phone = '', coords = null, cityName = 'TP. Nha Trang') {
  const cleanPhone = String(phone || '').replace(/[^\d+]/g, '');
  const locText = coords && Number.isFinite(coords.lat) && Number.isFinite(coords.lng)
    ? `Toa do GPS: ${coords.lat.toFixed(6)}, ${coords.lng.toFixed(6)}`
    : `Khu vuc: ${cityName} (chua khoa GPS)`;
  const body = `SOS Moe Run! Toi can ho tro khi chay bo. ${locText}`;
  return {
    phone: cleanPhone,
    body,
    uri: `sms:${cleanPhone}?body=${encodeURIComponent(body)}`,
  };
}
