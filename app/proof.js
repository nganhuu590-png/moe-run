// 100% Offline Proof-First Verification Center, Run Deep-Dive & Race Pacing Engine for Moe Run v37.
// Lets any runner self-verify every GPS algorithm, road-graph A* route match, and physiological formula
// directly on their device with zero network calls and zero external dependencies.
import {
  haversineMeters,
  GpsKalmanFilter,
  RunTracker,
  formatPace,
} from './tracker.js';
import {
  projectPointToSegment,
  cleanTrackOutliers,
  evaluateTrackPrecision,
} from './router.js';
import {
  DEFAULT_PROFILE,
  calculateBMI,
  calculateBMR,
  calculateCalories,
  calculateVDOT,
  getDanielsZones,
  calculateHeartRateZones,
  calculateRunTSS,
  estimateOneRepMax,
  calculateHeatAndFueling,
} from './science.js';

export const PROOF_CITY_CASES = {
  nhatrang: [
    {
      id: 'nt_corner',
      title: 'Trần Phú → Lê Thánh Tôn (cua phố thật)',
      from: [12.2388, 109.1967],
      to: [12.2452, 109.1912],
      prevBearingDeg: 0,
    },
    {
      id: 'nt_coast',
      title: 'Quảng trường 2/4 → Cầu Trần Phú',
      from: [12.2392, 109.1968],
      to: [12.2562, 109.1982],
      prevBearingDeg: 0,
    },
  ],
  bmt: [
    {
      id: 'bmt_culdesac',
      title: 'Ngã Sáu → Phố rẽ cắt khối nhà (thoát ngõ cụt Top-4)',
      from: [12.6797, 108.0447],
      to: [12.6852, 108.0410],
      prevBearingDeg: 330,
    },
    {
      id: 'bmt_ntt',
      title: 'Ngã Sáu → Nguyễn Tất Thành (vòng xoay + đường cong)',
      from: [12.6797, 108.0447],
      to: [12.6881, 108.0522],
      prevBearingDeg: 45,
    },
  ],
};

function fmtTimeClock(totalSec) {
  const s = Math.max(0, Math.round(Number(totalSec) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
    : `${m}:${String(r).padStart(2, '0')}`;
}

export function buildPersonalFormulaTrace(profile = {}, run = null) {
  const p = { ...DEFAULT_PROFILE, ...(profile || {}) };
  const w = Number(p.weightKg) || 65;
  const h = Number(p.heightCm) || 170;
  const age = Number(p.age) || 26;
  const sex = p.sex === 'female' ? 'female' : 'male';
  const sexConst = sex === 'female' ? '-161' : '+5';

  const bmiRes = calculateBMI(w, h);
  const bmr = Math.round(calculateBMR(w, h, age, sex));
  const hr = calculateHeartRateZones(age);
  const oneRm = estimateOneRepMax(80, 10);

  const items = [
    {
      id: 'bmi',
      title: 'Chỉ số cơ thể (BMI)',
      badge: bmiRes.category,
      formula: 'BMI = cân nặng (kg) / [chiều cao (m)]²',
      plugged: `${w} / (${(h / 100).toFixed(2)})²`,
      result: `${bmiRes.bmi} kg/m²`,
      source: 'WHO · Chuẩn đánh giá châu Á - Thái Bình Dương',
    },
    {
      id: 'bmr',
      title: 'Chuyển hóa nghỉ (BMR)',
      badge: sex === 'female' ? 'Nữ' : 'Nam',
      formula: 'BMR = 10×kg + 6.25×cm − 5×tuổi + c',
      plugged: `10×${w} + 6.25×${h} − 5×${age} ${sexConst}`,
      result: `${bmr} kcal/ngày`,
      source: 'Mifflin-St Jeor (1990) · DOI: 10.1093/ajcn/51.2.241',
    },
    {
      id: 'hrmax',
      title: 'Nhịp tim tối đa (HRmax)',
      badge: `Vùng 2: ${hr.zones[1].minBpm}–${hr.zones[1].maxBpm}`,
      formula: 'HRmax = 208 − 0.7 × tuổi',
      plugged: `208 − 0.7 × ${age}`,
      result: `${hr.hrMax} bpm`,
      source: 'Tanaka et al. (2001) · DOI: 10.1016/S0735-1097(00)01054-8',
    },
    {
      id: '1rm',
      title: 'Sức nâng tối đa 1 lần (1RM tham chiếu)',
      badge: '80kg × 10 lần',
      formula: '1RM = tạ × 36 / (37 − số lần)',
      plugged: '80 × 36 / (37 − 10)',
      result: `${oneRm} kg`,
      source: 'Brzycki (1993) · DOI: 10.1080/07303084.1993.10606684',
    },
  ];

  const distKm = run ? Math.max(0, (Number(run.distanceM) || 0) / 1000) : (Number(p.calcDistanceKm) || 5);
  const spdKmh = run && run.avgSpeedKmh > 0.5 ? Number(run.avgSpeedKmh) : (Number(p.calcSpeedKmh) || 9.5);
  const cal = calculateCalories({ weightKg: w, heightCm: h, age, sex, distanceKm: Math.max(0.1, distKm), speedKmh: Math.max(3, spdKmh) });
  items.push({
    id: 'acsm_kcal',
    title: run ? 'Calo tiêu hao của buổi chạy này' : `Calo chạy thử ${distKm.toFixed(1)} km`,
    badge: `Thực: ${cal.netKcal} kcal`,
    formula: 'VO₂ = 3.5 + 0.2×v(m/phút) · kcal = 0.0175×MET×kg×phút',
    plugged: `${distKm.toFixed(2)} km @ ${spdKmh.toFixed(1)} km/h · ${w} kg · ${cal.met} MET`,
    result: `${cal.grossKcal} kcal (tổng)`,
    source: 'ACSM (2021) & Compendium 2024 · DOI: 10.1016/j.jshs.2023.10.002',
  });

  if (run && (Number(run.durationMs) || 0) >= 30_000) {
    const durMin = run.durationMs / 60_000;
    const thr = Number(p.thresholdSpeedKmh) || 11.5;
    const intensity = Math.max(0.35, Math.min(1.35, spdKmh / thr));
    const tss = calculateRunTSS({ durationMs: run.durationMs, distanceM: run.distanceM, thresholdSpeedKmh: thr });
    items.push({
      id: 'rtss',
      title: 'Tải tập luyện buổi chạy (rTSS)',
      badge: `IF ${intensity.toFixed(2)}`,
      formula: 'rTSS = (giờ chạy) × (tốc độ TB / ngưỡng)² × 100',
      plugged: `${(durMin / 60).toFixed(2)}h × (${spdKmh.toFixed(1)} / ${thr.toFixed(1)})² × 100`,
      result: `${tss} rTSS`,
      source: 'Banister (1975) & Coggan · Training Impulse',
    });

    if (run.distanceM >= 1500 && durMin >= 5) {
      const vdot = calculateVDOT(run.distanceM, durMin);
      if (vdot) {
        items.push({
          id: 'vdot',
          title: 'Chỉ số thể lực (VDOT)',
          badge: `≈ VO₂max`,
          formula: 'VO₂(v) / %VO₂max(t) (Daniels & Gilbert 1979)',
          plugged: `${Math.round(run.distanceM)} m trong ${durMin.toFixed(1)} phút`,
          result: `${vdot}`,
          source: 'Jack Daniels (1979) · Running Formula',
        });
      }
    }
  }

  return items;
}

export function runLiveProofSuite({ router = null, cityId = 'nhatrang', profile = {} } = {}) {
  const safeCity = cityId === 'bmt' ? 'bmt' : 'nhatrang';
  const cases = PROOF_CITY_CASES[safeCity] || PROOF_CITY_CASES.nhatrang;
  const nowPerf = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const tAll0 = nowPerf();
  const checks = [];
  let mapProof = null;

  // Check 1: WGS84 Haversine geodesic & perpendicular segment projection
  const t1 = nowPerf();
  const oneDegLatM = haversineMeters(12.0, 109.0, 13.0, 109.0);
  const expectedOneDegM = 111195;
  const geoErrPct = Math.abs(oneDegLatM - expectedOneDegM) / expectedOneDegM * 100;
  const proj = projectPointToSegment(12.2400, 109.1970, 12.2390, 109.1965, 12.2410, 109.1965);
  const projErrM = Math.abs(proj.distM - haversineMeters(12.2400, 109.1970, proj.lat, proj.lng));
  const ok1 = geoErrPct < 0.05 && proj.t > 0.48 && proj.t < 0.52 && projErrM < 0.5;
  checks.push({
    id: 'wgs84',
    title: 'Chuẩn trắc địa cầu WGS84 & Chiếu vuông góc đoạn đường',
    passed: ok1,
    ms: Math.round((nowPerf() - t1) * 10) / 10,
    measured: `1° vĩ = ${(oneDegLatM / 1000).toFixed(3)} km (sai số ${geoErrPct.toFixed(4)}%) · lệch chiếu ${projErrM.toFixed(2)} m`,
    source: 'Haversine (WGS84 R = 6.371.008,8 m)',
  });

  // Check 2: Real offline HMM Top-4 A* street-graph routing on loaded city map
  const t2 = nowPerf();
  const c0 = cases[0];
  let ok2 = false;
  let measured2 = 'Đang nạp bản đồ đường phố offline...';
  if (router && router.ready) {
    const m = router.routeBetween(c0.from[0], c0.from[1], c0.to[0], c0.to[1], {
      prevBearingDeg: c0.prevBearingDeg,
    });
    const ms2 = Math.round((nowPerf() - t2) * 10) / 10;
    if (m && m.matched && Array.isArray(m.points) && m.points.length >= 2 && m.distanceM >= m.chordM * 0.99) {
      ok2 = true;
      const deltaM = Math.round(m.distanceM - m.chordM);
      const deltaPct = m.chordM > 0 ? Math.round(((m.distanceM - m.chordM) / m.chordM) * 1000) / 10 : 0;
      measured2 = `Đường chim bay ${Math.round(m.chordM)}m → Phố thực A* ${Math.round(m.distanceM)}m (+${deltaM}m / +${deltaPct}%, ${m.points.length} đỉnh, ${ms2} ms)`;
      mapProof = {
        id: c0.id,
        title: c0.title,
        cityId: safeCity,
        straightPts: [c0.from, c0.to],
        roadPts: m.points,
        chordM: Math.round(m.chordM),
        roadM: Math.round(m.distanceM),
        deltaM,
        deltaPct,
        vertices: m.points.length,
        ms: ms2,
        nodeCount: router.nodeCount,
        edgeCount: router.edgeCount,
      };
    } else {
      measured2 = `Không khớp được đường thực (${m?.reason || 'unknown'})`;
    }
  }
  checks.push({
    id: 'astar_city',
    title: `Khớp đường thực HMM Top-4 A* (${safeCity === 'bmt' ? 'Buôn Ma Thuột' : 'Nha Trang'})`,
    passed: ok2,
    ms: Math.round((nowPerf() - t2) * 10) / 10,
    measured: measured2,
    source: 'Newson & Krumm (2009) · ACM SIGSPATIAL',
  });

  // Check 3: Single-point GPS spike removal & stationary traffic-light drift rejection
  const t3 = nowPerf();
  const noisy = [
    [12.2388, 109.1967, 0, 3.0],
    [12.2395, 109.1975, 1, 3.0], // ~115m spike jump and back
    [12.23885, 109.1967, 2, 3.0],
    [12.23890, 109.1967, 4, 3.0],
  ];
  const cleaned = cleanTrackOutliers(noisy);
  let mono = 0;
  let wall = 1700060000000;
  const trkDrift = new RunTracker({ nowFn: () => mono, wallClockFn: () => wall, useKalman: false });
  trkDrift.start();
  trkDrift.ingestSample({ lat: 12.2388, lng: 109.1967, accuracy: 5, speed: 0.1, ts: wall });
  mono += 2000; wall += 2000;
  trkDrift.ingestSample({ lat: 12.238808, lng: 109.1967, accuracy: 5, speed: 0.1, ts: wall });
  const driftM = trkDrift.distanceM;
  trkDrift.destroy();
  const ok3 = cleaned.removedCount === 1 && cleaned.points.length === 3 && driftM === 0;
  checks.push({
    id: 'spike_drift',
    title: 'Lọc gai GPS 1 điểm & Chặn trôi đứng yên đèn đỏ',
    passed: ok3,
    ms: Math.round((nowPerf() - t3) * 10) / 10,
    measured: `Loại ${cleaned.removedCount}/1 gai nhảy ~115m · Trôi đứng yên cộng ${driftM.toFixed(1)} m`,
    source: 'Ranacher et al. (2016) · IJGIS',
  });

  // Check 4: Adaptive corner-preserving Kalman filter (90° turn)
  const t4 = nowPerf();
  const kfCorner = new GpsKalmanFilter({ qMps: 3.0, maxGapSec: 15 });
  const kfSlow = new GpsKalmanFilter({ qMps: 3.0, maxGapSec: 15 });
  kfCorner.update(12.2400, 109.1965, 8, 1000, { speedMps: 3.0, headingChangeDeg: 0 });
  kfSlow.update(12.2400, 109.1965, 8, 1000, { speedMps: 0.2, headingChangeDeg: 0 });
  const cRes = kfCorner.update(12.2400, 109.1972, 8, 3000, { speedMps: 3.0, headingChangeDeg: 90 });
  const sRes = kfSlow.update(12.2400, 109.1972, 8, 3000, { speedMps: 0.2, headingChangeDeg: 0 });
  const deltaCornerM = haversineMeters(12.2400, sRes.lng, 12.2400, cRes.lng);
  const ok4 = cRes.lng > sRes.lng && deltaCornerM > 1;
  checks.push({
    id: 'corner_kalman',
    title: 'Bộ lọc Kalman thích ứng giữ góc cua 90°',
    passed: ok4,
    ms: Math.round((nowPerf() - t4) * 10) / 10,
    measured: `Bám góc cua 90° sát hơn chế độ chậm +${deltaCornerM.toFixed(1)} m (không cắt góc)`,
    source: 'Adaptive 2D Kalman · OpenTracks / Runalyze',
  });

  // Check 5: 3D slope distance (Pythagorean elevation)
  const t5 = nowPerf();
  let mono5 = 0;
  let wall5 = 1700070000000;
  const horizM = haversineMeters(12.2388, 109.1967, 12.2397, 109.1967);
  const trkSlope = new RunTracker({ nowFn: () => mono5, wallClockFn: () => wall5, useKalman: false });
  trkSlope.start();
  trkSlope.ingestSample({ lat: 12.2388, lng: 109.1967, accuracy: 6, speed: 3.0, ele: 10, ts: wall5 });
  mono5 += 35_000; wall5 += 35_000;
  trkSlope.ingestSample({ lat: 12.2397, lng: 109.1967, accuracy: 6, speed: 3.0, ele: 22, ts: wall5 });
  const slope3dM = trkSlope.distanceM;
  const bonus3dM = slope3dM - horizM;
  trkSlope.destroy();
  const ok5 = bonus3dM > 0.5 && Math.abs(slope3dM - Math.hypot(horizM, 12)) < 0.2;
  checks.push({
    id: 'slope_3d',
    title: 'Cộng quãng đường 3D khi leo dốc (+12m / 100m)',
    passed: ok5,
    ms: Math.round((nowPerf() - t5) * 10) / 10,
    measured: `Phẳng ${horizM.toFixed(1)}m → Thực 3D ${slope3dM.toFixed(1)}m (+${bonus3dM.toFixed(2)}m)`,
    source: 'Định lý Pythagoras 3D · Minetti (2002)',
  });

  // Check 6: Sports physiology equations cross-check
  const t6 = nowPerf();
  const testBmr = Math.round(calculateBMR(65, 170, 26, 'male'));
  const testHr = calculateHeartRateZones(26).hrMax;
  const test1rm = estimateOneRepMax(80, 10);
  const testCal = calculateCalories({ weightKg: 65, heightCm: 170, age: 26, sex: 'male', distanceKm: 5, speedKmh: 10 });
  const ok6 = testBmr === 1588 && testHr === 190 && test1rm === 107 && testCal.grossKcal > 250 && testCal.grossKcal < 480;
  checks.push({
    id: 'physiology',
    title: 'Đối chiếu công thức sinh lý (ACSM · Mifflin · Tanaka · Brzycki)',
    passed: ok6,
    ms: Math.round((nowPerf() - t6) * 10) / 10,
    measured: `BMR ${testBmr} kcal · HRmax ${testHr} bpm · 1RM ${test1rm} kg · 5km ${testCal.grossKcal} kcal`,
    source: 'ACSM 2021 · Mifflin 1990 · Tanaka 2001 · Brzycki 1993',
  });

  const passedCount = checks.filter((c) => c.passed).length;
  return {
    passedCount,
    totalCount: checks.length,
    allPassed: passedCount === checks.length,
    totalMs: Math.round((nowPerf() - tAll0) * 10) / 10,
    cityId: safeCity,
    mapProof,
    checks,
    formulas: buildPersonalFormulaTrace(profile, null),
  };
}

function buildSplitsFromPoints(points = []) {
  const splits = [];
  if (!Array.isArray(points) || points.length < 2) return splits;
  let cumM = 0;
  let nextKm = 1;
  let lastSplitT = Number(points[0][2]) || 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    cumM += haversineMeters(a[0], a[1], b[0], b[1]);
    while (cumM >= nextKm * 1000) {
      const tNow = Number(b[2]) || lastSplitT + 1;
      const splitSec = Math.max(1, Math.round(tNow - lastSplitT));
      splits.push({
        km: nextKm,
        elapsedMs: Math.round(tNow * 1000),
        splitSec,
        paceSec: splitSec,
        speedKmh: Math.round((3600 / splitSec) * 10) / 10,
      });
      lastSplitT = tNow;
      nextKm += 1;
    }
  }
  return splits;
}

export function analyzeRunDeepDive(record, profile = {}) {
  const rec = record || {};
  const pts = Array.isArray(rec.points) ? rec.points : [];
  const splits = Array.isArray(rec.splits) && rec.splits.length > 0
    ? rec.splits.map((s, idx) => ({
        km: s.km || idx + 1,
        splitSec: Math.max(1, Math.round(s.splitSec || s.paceSec || 360)),
        paceSec: Math.max(1, Math.round(s.paceSec || s.splitSec || 360)),
        speedKmh: Number(s.speedKmh) || Math.round((3600 / Math.max(1, s.splitSec || s.paceSec || 360)) * 10) / 10,
      }))
    : buildSplitsFromPoints(pts);

  let fastestKm = null;
  let slowestKm = null;
  if (splits.length > 0) {
    fastestKm = splits[0];
    slowestKm = splits[0];
    for (const s of splits) {
      if (s.splitSec < fastestKm.splitSec) fastestKm = s;
      if (s.splitSec > slowestKm.splitSec) slowestKm = s;
    }
  }

  let pacingLabel = 'Cần ≥2 km để đánh giá chia sức';
  let pacingKind = 'muted';
  if (splits.length >= 2) {
    const mid = Math.floor(splits.length / 2);
    const firstAvg = splits.slice(0, mid).reduce((s, x) => s + x.splitSec, 0) / mid;
    const secondAvg = splits.slice(mid).reduce((s, x) => s + x.splitSec, 0) / (splits.length - mid);
    const diffSec = secondAvg - firstAvg;
    if (diffSec <= -4) {
      pacingKind = 'ok';
      pacingLabel = `Negative Split (+${Math.round(Math.abs(diffSec))}s/km nhanh hơn nửa sau)`;
    } else if (diffSec >= 6) {
      pacingKind = 'warn';
      pacingLabel = `Positive Split (giảm ${Math.round(diffSec)}s/km nửa sau)`;
    } else {
      pacingKind = 'info';
      pacingLabel = 'Even Pacing (giữ nhịp rất đều)';
    }
  }

  // 5-zone VDOT speed distribution from track points
  const estVdot = Number(rec.estVdot) || calculateVDOT(Math.max(1500, rec.distanceM || 1500), Math.max(5, (rec.durationMs || 600_000) / 60_000)) || 36;
  const dz = getDanielsZones(estVdot);
  const zoneDefs = [
    { key: 'E', name: 'Nhẹ', color: '#38bdf8', maxKmh: (dz[0]?.maxKmh || 9.0) },
    { key: 'M', name: 'Đường dài', color: '#22c55e', maxKmh: (dz[1]?.maxKmh || 10.5) },
    { key: 'T', name: 'Ngưỡng bền', color: '#c6ff00', maxKmh: (dz[2]?.maxKmh || 11.8) },
    { key: 'I', name: 'Biến tốc', color: '#ff8a00', maxKmh: (dz[3]?.maxKmh || 13.0) },
    { key: 'R', name: 'Nước rút', color: '#ff2a3c', maxKmh: Infinity },
  ];
  const zoneSec = [0, 0, 0, 0, 0];
  let totalSegSec = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const dt = Math.max(0.5, (Number(b[2]) || 0) - (Number(a[2]) || 0));
    const dM = haversineMeters(a[0], a[1], b[0], b[1]);
    const spdKmh = Number(b[3]) > 0.2 ? Number(b[3]) * 3.6 : (dM / dt) * 3.6;
    if (!Number.isFinite(spdKmh) || spdKmh < 0.5) continue;
    let zi = 4;
    for (let z = 0; z < zoneDefs.length; z++) {
      if (spdKmh <= zoneDefs[z].maxKmh) {
        zi = z;
        break;
      }
    }
    zoneSec[zi] += dt;
    totalSegSec += dt;
  }

  let pctRemain = 100;
  const zones = zoneDefs.map((zd, i) => {
    const rawPct = totalSegSec > 0 ? Math.round((zoneSec[i] / totalSegSec) * 100) : (i === 0 ? 100 : 0);
    const pct = i === zoneDefs.length - 1 ? Math.max(0, pctRemain) : Math.min(pctRemain, rawPct);
    pctRemain -= pct;
    return { key: zd.key, name: zd.name, color: zd.color, sec: Math.round(zoneSec[i]), pct };
  });

  // Downsampled profile series (speed km/h + optional elevation m)
  const profileSeries = [];
  if (pts.length >= 2) {
    const step = Math.max(1, Math.floor(pts.length / 80));
    let cumM = 0;
    for (let i = 0; i < pts.length; i++) {
      if (i > 0) cumM += haversineMeters(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
      if (i === 0 || i === pts.length - 1 || i % step === 0) {
        const spdMps = Number(pts[i][3]) || 0;
        const speedKmh = spdMps > 0 ? Math.min(35, Math.round(spdMps * 36) / 10) : Math.round((rec.avgSpeedKmh || 0) * 10) / 10;
        const ele = Number.isFinite(pts[i][4]) ? pts[i][4] : null;
        profileSeries.push({ distKm: Math.round((cumM / 1000) * 1000) / 1000, speedKmh, ele });
      }
    }
  }

  const precision = evaluateTrackPrecision(pts, {
    avgAccuracyM: rec.avgAccuracyM,
    snappedGaps: rec.snappedGaps || rec.audit?.snappedGaps || 0,
  });

  return {
    splits,
    fastestKm,
    slowestKm,
    pacingLabel,
    pacingKind,
    zones,
    profileSeries,
    precision,
    audit: rec.audit || null,
    formulas: buildPersonalFormulaTrace(profile, rec),
  };
}

export function buildRacePacingPlan({ targetKm = 5, finishSec = 1500, tempC = 31, humidityPct = 78, weightKg = 65 } = {}) {
  const km = Math.max(1, Number(targetKm) || 5);
  const totalSec = Math.max(120, Math.round(Number(finishSec) || 1500));
  const avgPaceSec = totalSec / km;
  const fullSplits = Math.floor(km);
  const remKm = km - fullSplits;

  const rawWeights = [];
  for (let i = 1; i <= fullSplits; i++) {
    const frac = i / km;
    const mult = frac <= 0.2 ? 1.02 : (frac <= 0.8 ? 1.0 : 0.975);
    rawWeights.push({ label: `Km ${i}`, distKm: 1, w: mult });
  }
  if (remKm > 0.05) {
    rawWeights.push({ label: `Đoạn cuối`, distKm: Math.round(remKm * 100) / 100, w: 0.96 * remKm });
  }
  const weightSum = rawWeights.reduce((s, x) => s + x.w, 0);
  const scale = totalSec / Math.max(1e-6, weightSum);

  let cumSec = 0;
  let remainingSec = totalSec;
  const splits = rawWeights.map((item, idx) => {
    const isLast = idx === rawWeights.length - 1;
    const segSec = isLast ? Math.max(1, remainingSec) : Math.max(1, Math.round(item.w * scale));
    remainingSec -= segSec;
    cumSec += segSec;
    const paceSec = segSec / item.distKm;
    const frac = cumSec / totalSec;
    let cue = 'Giữ nhịp đều';
    if (idx === 0) cue = 'Mở đầu êm — tránh quá sức';
    else if (isLast) cue = 'Bứt tốc về đích!';
    else if (frac >= 0.8) cue = 'Tăng dần tốc độ (Negative Split)';
    else if (item.distKm >= 1 && (idx + 1) % 3 === 0 && km >= 6) cue = 'Nhấp 100–150ml nước';
    if (km >= 15 && item.distKm >= 1 && (idx + 1) % 7 === 0) cue = 'Nạp 1 gel năng lượng + nước';
    return {
      label: item.label,
      distKm: item.distKm,
      segSec,
      paceSec: Math.round(paceSec),
      paceStr: formatPace(paceSec),
      cumTimeSec: cumSec,
      cumTimeStr: fmtTimeClock(cumSec),
      cue,
    };
  });

  const hf = calculateHeatAndFueling({
    tempC,
    humidityPct,
    baseSpeedKmh: km / (totalSec / 3600),
    distanceKm: km,
    weightKg,
  });

  return {
    targetKm: km,
    finishSec: totalSec,
    finishStr: fmtTimeClock(totalSec),
    avgPaceSec: Math.round(avgPaceSec),
    avgPaceStr: formatPace(avgPaceSec),
    splits,
    fuelSummary: `${hf.totalWaterMl}ml nước · ${hf.gelsCount} gel (${hf.totalCarbsG}g tinh bột) · ${hf.riskLevel}`,
  };
}
