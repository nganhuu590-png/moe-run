// 100% Offline Street Route Builder, Turn-by-Turn Navigation & Garmin/Coros-Style Readiness Engine (Moe Run v38).
// Zero external dependencies and zero extra network URLs (only allowlisted GPX 1.1 XML namespace).
import { haversineMeters, formatPace } from './tracker.js';
import { computeBearingDeg, projectPointToSegment } from './router.js';
import {
  DEFAULT_PROFILE,
  computeFitnessFatigue,
  computeWeeklyMuscleVolume,
  calculateCalories,
} from './science.js';

function signedTurnDeg(b1, b2) {
  return ((b2 - b1 + 540) % 360) - 180;
}

export function buildTurnByTurnFromPath(pathPts = []) {
  if (!Array.isArray(pathPts) || pathPts.length < 2) {
    return { totalM: 0, turns: [] };
  }
  const cum = [0];
  for (let i = 1; i < pathPts.length; i++) {
    cum.push(cum[i - 1] + haversineMeters(pathPts[i - 1][0], pathPts[i - 1][1], pathPts[i][0], pathPts[i][1]));
  }
  const totalM = cum[cum.length - 1];
  const turns = [];
  let lastTurnDist = -100;

  for (let i = 1; i < pathPts.length - 1; i++) {
    const atDistM = cum[i];
    if (atDistM < 22 || totalM - atDistM < 18 || atDistM - lastTurnDist < 25) continue;

    // Look back/forward slightly to filter tiny OSM vertex kinks
    let prevIdx = i - 1;
    while (prevIdx > 0 && atDistM - cum[prevIdx] < 18) prevIdx--;
    let nextIdx = i + 1;
    while (nextIdx < pathPts.length - 1 && cum[nextIdx] - atDistM < 18) nextIdx++;

    const b1 = computeBearingDeg(pathPts[prevIdx][0], pathPts[prevIdx][1], pathPts[i][0], pathPts[i][1]);
    const b2 = computeBearingDeg(pathPts[i][0], pathPts[i][1], pathPts[nextIdx][0], pathPts[nextIdx][1]);
    const turnDeg = Math.round(signedTurnDeg(b1, b2));
    const absTurn = Math.abs(turnDeg);
    if (absTurn < 32) continue;

    let action;
    let icon;
    if (absTurn >= 145) {
      action = 'Quay đầu';
      icon = '↩️';
    } else if (turnDeg > 0) {
      action = absTurn >= 75 ? 'Rẽ phải' : 'Chếch phải';
      icon = '↱';
    } else {
      action = absTurn >= 75 ? 'Rẽ trái' : 'Chếch trái';
      icon = '↰';
    }
    turns.push({ idx: i, lat: pathPts[i][0], lng: pathPts[i][1], atDistM: Math.round(atDistM), turnDeg, action, icon });
    lastTurnDist = atDistM;
  }

  const end = pathPts[pathPts.length - 1];
  turns.push({
    idx: pathPts.length - 1,
    lat: end[0],
    lng: end[1],
    atDistM: Math.round(totalM),
    turnDeg: 0,
    action: 'Về đích',
    icon: '🏁',
  });

  return { totalM, turns };
}

export function buildPlannedStreetRoute(waypoints = [], router = null, profile = {}) {
  const cleanWp = (Array.isArray(waypoints) ? waypoints : []).filter(
    (p) => Array.isArray(p) && p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1])
  );
  if (cleanWp.length === 0) {
    return { waypoints: [], pathPts: [], distanceM: 0, snappedLegs: 0, totalLegs: 0, turns: [], estMin: 0, estKcal: 0 };
  }
  if (cleanWp.length === 1) {
    return { waypoints: cleanWp.map((p) => [p[0], p[1]]), pathPts: cleanWp.map((p) => [p[0], p[1]]), distanceM: 0, snappedLegs: 0, totalLegs: 0, turns: [], estMin: 0, estKcal: 0 };
  }

  const rawPath = [];
  let snappedLegs = 0;
  for (let i = 0; i < cleanWp.length - 1; i++) {
    const a = cleanWp[i];
    const b = cleanWp[i + 1];
    let legPts = null;
    if (router && router.ready) {
      const prevBearingDeg = i > 0 ? computeBearingDeg(cleanWp[i - 1][0], cleanWp[i - 1][1], a[0], a[1]) : null;
      const m = router.routeBetween(a[0], a[1], b[0], b[1], { maxSnapDistM: 180, prevBearingDeg });
      if (m && m.matched && Array.isArray(m.points) && m.points.length >= 2) {
        legPts = m.points;
        snappedLegs += 1;
      }
    }
    if (!legPts) legPts = [[a[0], a[1]], [b[0], b[1]]];
    for (let k = i === 0 ? 0 : 1; k < legPts.length; k++) {
      rawPath.push([legPts[k][0], legPts[k][1]]);
    }
  }

  // Deduplicate near-identical consecutive points (< 0.5m)
  const pathPts = [rawPath[0]];
  for (let i = 1; i < rawPath.length; i++) {
    const prev = pathPts[pathPts.length - 1];
    if (haversineMeters(prev[0], prev[1], rawPath[i][0], rawPath[i][1]) >= 0.5) {
      pathPts.push(rawPath[i]);
    }
  }

  const { totalM, turns } = buildTurnByTurnFromPath(pathPts);
  const p = { ...DEFAULT_PROFILE, ...(profile || {}) };
  const spdKmh = Math.max(5, Number(p.calcSpeedKmh) || 9.5);
  const distKm = totalM / 1000;
  const estMin = distKm > 0 ? Math.max(1, Math.round((distKm / spdKmh) * 60)) : 0;
  const estKcal = distKm >= 0.05
    ? calculateCalories({ weightKg: p.weightKg, heightCm: p.heightCm, age: p.age, sex: p.sex, distanceKm: distKm, speedKmh: spdKmh }).grossKcal
    : 0;

  return {
    waypoints: cleanWp.map((pt) => [pt[0], pt[1]]),
    pathPts,
    distanceM: Math.round(totalM * 10) / 10,
    snappedLegs,
    totalLegs: cleanWp.length - 1,
    turns,
    estMin,
    estKcal,
  };
}

export function evaluateLiveNavigation(pos, pathPts = [], turns = []) {
  if (
    !pos ||
    !Number.isFinite(pos.lat) ||
    !Number.isFinite(pos.lng) ||
    !Array.isArray(pathPts) ||
    pathPts.length < 2
  ) {
    return { active: false };
  }

  const cum = [0];
  let bestDist = Infinity;
  let bestAlong = 0;

  for (let i = 1; i < pathPts.length; i++) {
    const a = pathPts[i - 1];
    const b = pathPts[i];
    const proj = projectPointToSegment(pos.lat, pos.lng, a[0], a[1], b[0], b[1]);
    if (proj.distM < bestDist) {
      bestDist = proj.distM;
      bestAlong = cum[i - 1] + proj.distFromA;
    }
    cum.push(cum[i - 1] + proj.segLen);
  }

  const totalM = cum[cum.length - 1];
  const remainingM = Math.max(0, totalM - bestAlong);
  const offRouteM = Math.round(bestDist);
  const offRoute = bestDist > 38;

  let nextTurn = turns.find((t) => t.atDistM > bestAlong + 8) || turns[turns.length - 1] || null;
  const distToTurnM = nextTurn ? Math.max(0, Math.round(nextTurn.atDistM - bestAlong)) : Math.round(remainingM);

  const cueText = offRoute
    ? `Lệch cung ${offRouteM}m — quay lại đường xanh`
    : nextTurn
      ? (nextTurn.action === 'Về đích' && distToTurnM <= 20
        ? 'Sắp về đích!'
        : `${nextTurn.action} sau ${distToTurnM}m`)
      : `Còn ${Math.round(remainingM)}m`;

  const voiceText = offRoute
    ? `Cảnh báo, bạn đang lệch cung ${offRouteM} mét`
    : nextTurn
      ? (nextTurn.action === 'Về đích'
        ? `Còn ${distToTurnM} mét nữa là về đích`
        : `Sau ${distToTurnM} mét, ${nextTurn.action.toLowerCase()}`)
      : cueText;

  return {
    active: true,
    alongDistM: Math.round(bestAlong),
    remainingM: Math.round(remainingM),
    offRoute,
    offRouteM,
    nextTurn,
    distToTurnM,
    cueText,
    voiceText,
  };
}

export function computeTrainingReadiness({ runs = [], gymState = {}, profile = {}, nowMs = Date.now() } = {}) {
  const list = Array.isArray(runs) ? runs : [];
  const p = { ...DEFAULT_PROFILE, ...(profile || {}) };
  const ff = computeFitnessFatigue(list, p.thresholdSpeedKmh || 11.5, nowMs);

  let recoveryHoursRemaining = 0;
  let lastRunHoursAgo = null;
  let consistencyPct = null;

  if (list.length > 0) {
    const sorted = list.slice().sort((a, b) => (b.endedAt || b.startedAt || 0) - (a.endedAt || a.startedAt || 0));
    const latest = sorted[0];
    const lastEndMs = Number(latest.endedAt) || Number(latest.startedAt) || nowMs;
    lastRunHoursAgo = Math.max(0, (nowMs - lastEndMs) / 3600_000);
    const rTSS = Number(latest.rTSS) || 25;
    const rpe = Number(latest.rpe) || 5;
    const baseRecoveryH = Math.max(6, Math.min(48, rTSS * 0.36 + (rpe - 4) * 2.5));
    recoveryHoursRemaining = Math.max(0, Math.round(baseRecoveryH - lastRunHoursAgo));

    const withSplits = sorted.find((r) => Array.isArray(r.splits) && r.splits.length >= 2);
    if (withSplits) {
      const secs = withSplits.splits.map((s) => Number(s.splitSec || s.paceSec) || 0).filter((v) => v > 60);
      if (secs.length >= 2) {
        const mean = secs.reduce((a, b) => a + b, 0) / secs.length;
        const variance = secs.reduce((a, b) => a + (b - mean) * (b - mean), 0) / secs.length;
        const cvPct = (Math.sqrt(variance) / Math.max(1, mean)) * 100;
        consistencyPct = Math.max(50, Math.min(100, Math.round(100 - cvPct * 2.2)));
      }
    }
  }

  const vols = computeWeeklyMuscleVolume(gymState);
  const totalGymSets = vols.reduce((s, v) => s + (v.sets || 0), 0);

  let score = 78;
  if (list.length > 0) {
    if (ff.tsb >= 2) score += 12;
    else if (ff.tsb >= -6) score += 4;
    else if (ff.tsb < -15) score -= 18;
    else if (ff.tsb < -8) score -= 9;

    if (ff.acwr > 1.5) score -= 16;
    else if (ff.acwr > 1.3) score -= 8;
    else if (ff.acwr >= 0.8) score += 5;

    score -= recoveryHoursRemaining * 0.8;
  }
  if (totalGymSets > 55) score -= 4;
  score = Math.max(15, Math.min(100, Math.round(score)));

  let grade = 'ok';
  let statusLabel = '✅ Tốt — Tập đều';
  let advice = 'Cơ thể cân bằng. Hợp chạy nhẹ, bền nhanh (Tempo) hoặc tập Gym bình thường.';
  if (score >= 80) {
    grade = 'volt';
    statusLabel = '🔥 Sẵn sàng bứt tốc';
    advice = 'Thể lực đang sung mãn — rất hợp để test 5K, biến tốc (HIIT) hoặc chạy dài.';
  } else if (score < 45) {
    grade = 'danger';
    statusLabel = '🛑 Nên nghỉ ngơi';
    advice = 'Mệt mỏi tích tụ cao. Ưu tiên ngủ đủ, giãn cơ và uống đủ nước hôm nay.';
  } else if (score < 62) {
    grade = 'warn';
    statusLabel = '🟡 Chạy nhẹ hồi phục';
    advice = 'Cơ bắp chưa hồi phục hẳn — chỉ nên chạy thật chậm Vùng 1–2 hoặc đi bộ.';
  }

  const readyAtLabel = recoveryHoursRemaining <= 0
    ? 'Đã hồi phục'
    : `Nghỉ thêm ~${recoveryHoursRemaining} giờ`;

  return {
    score,
    grade,
    statusLabel,
    advice,
    recoveryHoursRemaining,
    readyAtLabel,
    lastRunHoursAgo: lastRunHoursAgo !== null ? Math.round(lastRunHoursAgo * 10) / 10 : null,
    consistencyPct,
    avgEstPace: formatPace(3600 / Math.max(5, Number(p.calcSpeedKmh) || 9.5)),
    acwr: ff.acwr,
    tsb: ff.tsb,
  };
}

export function buildPlannedRouteGpx(planned, cityName = 'TP. Nha Trang') {
  const pts = Array.isArray(planned?.pathPts) ? planned.pathPts : [];
  const iso = new Date().toISOString();
  const safeName = String(`Moe Run Cung ${cityName}`).replace(/[<>&"']/g, '');
  const trkpts = pts
    .map(([lat, lng]) => `      <trkpt lat="${lat.toFixed(6)}" lon="${lng.toFixed(6)}"></trkpt>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Moe Run Offline" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata>
    <name>${safeName}</name>
    <time>${iso}</time>
  </metadata>
  <trk>
    <name>${safeName}</name>
    <trkseg>
${trkpts}
    </trkseg>
  </trk>
</gpx>
`;
}
