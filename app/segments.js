// 100% Offline Strava-Style Segments Engine for Moe Run v40 (TP. Nha Trang & TP. Buôn Ma Thuột).
// Zero external dependencies and zero network URLs (works identically in browser & Node.js).
import { haversineMeters, formatPace } from './tracker.js';

export const OFFLINE_SEGMENTS = [
  // TP. Nha Trang (5 segments)
  {
    id: 'nt_seg_quangtruong',
    city: 'nhatrang',
    name: 'Nước rút Biển Trần Phú (2/4 → Yersin)',
    start: [12.2388, 109.1967],
    end: [12.2484, 109.1963],
    distM: 1070,
    goldSec: 270,
    silverSec: 325,
    bronzeSec: 390,
    tag: 'Bằng phẳng ven biển',
  },
  {
    id: 'nt_seg_tranphu_full',
    city: 'nhatrang',
    name: 'Đường Biển Trần Phú 2.5K (2/4 → Cầu)',
    start: [12.2388, 109.1967],
    end: [12.2610, 109.1972],
    distM: 2470,
    goldSec: 640,
    silverSec: 760,
    bronzeSec: 910,
    tag: 'Cung kinh điển NT',
  },
  {
    id: 'nt_seg_cautranphu',
    city: 'nhatrang',
    name: 'Vượt Cầu Trần Phú → Tháp Bà',
    start: [12.2610, 109.1972],
    end: [12.2688, 109.2010],
    distM: 980,
    goldSec: 265,
    silverSec: 320,
    bronzeSec: 385,
    tag: 'Dốc cầu gió biển',
  },
  {
    id: 'nt_seg_honchong',
    city: 'nhatrang',
    name: 'Phạm Văn Đồng (Cầu → Hòn Chồng)',
    start: [12.2610, 109.1972],
    end: [12.2768, 109.2048],
    distM: 1950,
    goldSec: 520,
    silverSec: 620,
    bronzeSec: 750,
    tag: 'Biển xanh lộng gió',
  },
  {
    id: 'nt_seg_lethanhton',
    city: 'nhatrang',
    name: 'Phố Trung Tâm (Trần Phú → Hùng Vương)',
    start: [12.2388, 109.1967],
    end: [12.2452, 109.1912],
    distM: 990,
    goldSec: 270,
    silverSec: 330,
    bronzeSec: 395,
    tag: 'Cua phố nội đô',
  },
  // TP. Buôn Ma Thuột (5 segments)
  {
    id: 'bmt_seg_ngasau_ntt',
    city: 'bmt',
    name: 'Đua Tốc Nguyễn Tất Thành (Ngã 6 → Cà phê)',
    start: [12.6797, 108.0447],
    end: [12.6904, 108.0546],
    distM: 1620,
    goldSec: 430,
    silverSec: 520,
    bronzeSec: 630,
    tag: 'Đại lộ đẹp nhất BMT',
  },
  {
    id: 'bmt_seg_ntt_full',
    city: 'bmt',
    name: 'Nguyễn Tất Thành 2.3K (Ngã 6 → Cuối tuyến)',
    start: [12.6797, 108.0447],
    end: [12.6952, 108.0592],
    distM: 2350,
    goldSec: 630,
    silverSec: 750,
    bronzeSec: 900,
    tag: 'Sức bền cao nguyên',
  },
  {
    id: 'bmt_seg_leduan_doc',
    city: 'bmt',
    name: 'Leo Dốc Lê Duẩn (Ngã 6 → ĐH Tây Nguyên)',
    start: [12.6797, 108.0447],
    end: [12.6608, 108.0298],
    distM: 2650,
    goldSec: 730,
    silverSec: 870,
    bronzeSec: 1040,
    tag: 'Dốc dài thử sức',
  },
  {
    id: 'bmt_seg_leduan_sprint',
    city: 'bmt',
    name: 'Nước rút Lê Duẩn 1.2K',
    start: [12.6797, 108.0447],
    end: [12.6725, 108.0391],
    distM: 1020,
    goldSec: 265,
    silverSec: 320,
    bronzeSec: 385,
    tag: 'Tăng tốc nhanh',
  },
  {
    id: 'bmt_seg_trungtam',
    city: 'bmt',
    name: 'Khối Phố Trung Tâm Ngã Sáu',
    start: [12.6797, 108.0447],
    end: [12.6852, 108.0410],
    distM: 880,
    goldSec: 245,
    silverSec: 295,
    bronzeSec: 360,
    tag: 'Cua nội đô BMT',
  },
];

export function getSegmentsForCity(cityId = 'nhatrang') {
  const c = cityId === 'bmt' ? 'bmt' : 'nhatrang';
  return OFFLINE_SEGMENTS.filter((s) => s.city === c);
}

export function classifySegmentMedal(seg, elapsedSec) {
  const t = Number(elapsedSec) || 0;
  if (t > 0 && t <= seg.goldSec) return { key: 'gold', icon: '🥇', label: 'Vàng' };
  if (t > 0 && t <= seg.silverSec) return { key: 'silver', icon: '🥈', label: 'Bạc' };
  if (t > 0 && t <= seg.bronzeSec) return { key: 'bronze', icon: '🥉', label: 'Đồng' };
  return { key: 'finish', icon: '✓', label: 'Hoàn thành' };
}

function normalizeTrackPts(points = [], startedAt = 0) {
  const out = [];
  for (const p of Array.isArray(points) ? points : []) {
    if (Array.isArray(p) && p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1])) {
      out.push({ lat: p[0], lng: p[1], tSec: Number(p[2]) || 0 });
    } else if (p && Number.isFinite(p.lat) && Number.isFinite(p.lng)) {
      const tSec = Number.isFinite(p.tSec)
        ? p.tSec
        : (Number.isFinite(p.ts) && startedAt > 0 ? (p.ts - startedAt) / 1000 : 0);
      out.push({ lat: p.lat, lng: p.lng, tSec });
    }
  }
  return out;
}

export function matchRunSegments(run, segments = OFFLINE_SEGMENTS) {
  const pts = normalizeTrackPts(run?.points, Number(run?.startedAt) || 0);
  if (pts.length < 2) return [];

  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + haversineMeters(pts[i - 1].lat, pts[i - 1].lng, pts[i].lat, pts[i].lng));
  }

  const GATE_RADIUS_M = 65;
  const matches = [];

  for (const seg of segments) {
    let bestAttempt = null;
    for (let i = 0; i < pts.length - 1; i++) {
      const dStart = haversineMeters(pts[i].lat, pts[i].lng, seg.start[0], seg.start[1]);
      if (dStart > GATE_RADIUS_M) continue;

      let endIdx = -1;
      let bestEndDist = GATE_RADIUS_M;
      for (let j = i + 1; j < pts.length; j++) {
        const covered = cum[j] - cum[i];
        if (covered < seg.distM * 0.65) continue;
        const dEnd = haversineMeters(pts[j].lat, pts[j].lng, seg.end[0], seg.end[1]);
        if (dEnd <= bestEndDist) {
          bestEndDist = dEnd;
          endIdx = j;
        }
      }
      if (endIdx < 0) continue;

      const coveredM = cum[endIdx] - cum[i];
      const elapsedSec = pts[endIdx].tSec - pts[i].tSec;
      if (coveredM < seg.distM * 0.72 || elapsedSec < 30) continue;
      if (coveredM / elapsedSec > 12) continue;

      if (!bestAttempt || elapsedSec < bestAttempt.elapsedSec) {
        bestAttempt = { startIdx: i, endIdx, coveredM, elapsedSec };
      }
    }

    if (bestAttempt) {
      const { coveredM, elapsedSec } = bestAttempt;
      const paceSec = Math.round(elapsedSec / Math.max(0.1, coveredM / 1000));
      const speedKmh = Math.round(((coveredM / 1000) / (elapsedSec / 3600)) * 10) / 10;
      matches.push({
        segmentId: seg.id,
        name: seg.name,
        city: seg.city,
        tag: seg.tag,
        distM: seg.distM,
        coveredM: Math.round(coveredM),
        elapsedSec: Math.round(elapsedSec),
        paceSec,
        paceStr: formatPace(paceSec),
        speedKmh,
        medal: classifySegmentMedal(seg, elapsedSec),
      });
    }
  }

  return matches;
}

export function computeSegmentLeaderboards(runs = [], cityId = 'nhatrang') {
  const segs = getSegmentsForCity(cityId);
  const byId = new Map();
  for (const s of segs) {
    byId.set(s.id, {
      ...s,
      attempts: 0,
      bestSec: null,
      bestPaceStr: '--:--',
      bestMedal: null,
      bestRunId: null,
      bestDate: null,
    });
  }

  for (const run of Array.isArray(runs) ? runs : []) {
    const hits = matchRunSegments(run, segs);
    for (const h of hits) {
      const row = byId.get(h.segmentId);
      if (!row) continue;
      row.attempts += 1;
      if (row.bestSec === null || h.elapsedSec < row.bestSec) {
        row.bestSec = h.elapsedSec;
        row.bestPaceStr = h.paceStr;
        row.bestMedal = h.medal;
        row.bestRunId = run.id || null;
        row.bestDate = run.startedAt || null;
      }
    }
  }

  return Array.from(byId.values());
}

export function evaluateLiveSegment(pos, cityId = 'nhatrang', activeState = null, nowMs = Date.now()) {
  if (!pos || !Number.isFinite(pos.lat) || !Number.isFinite(pos.lng)) {
    return { status: 'idle' };
  }
  const segs = getSegmentsForCity(cityId);
  const LIVE_GATE_M = 45;

  if (activeState && activeState.segment) {
    const seg = activeState.segment;
    const elapsedSec = Math.max(0, (nowMs - (activeState.startedAtMs || nowMs)) / 1000);
    const distToEndM = Math.round(haversineMeters(pos.lat, pos.lng, seg.end[0], seg.end[1]));
    if (distToEndM <= LIVE_GATE_M && elapsedSec >= 20) {
      const paceSec = Math.round(elapsedSec / Math.max(0.1, seg.distM / 1000));
      return {
        status: 'finished',
        segment: seg,
        elapsedSec: Math.round(elapsedSec),
        paceStr: formatPace(paceSec),
        medal: classifySegmentMedal(seg, elapsedSec),
      };
    }
    const coveredEst = Math.max(10, seg.distM - distToEndM);
    const paceStr = elapsedSec >= 5 ? formatPace(elapsedSec / (coveredEst / 1000)) : '--:--';
    return {
      status: 'active',
      segment: seg,
      startedAtMs: activeState.startedAtMs,
      elapsedSec: Math.round(elapsedSec),
      distToEndM,
      paceStr,
    };
  }

  for (const seg of segs) {
    const dStart = haversineMeters(pos.lat, pos.lng, seg.start[0], seg.start[1]);
    if (dStart <= LIVE_GATE_M) {
      const distToEndM = Math.round(haversineMeters(pos.lat, pos.lng, seg.end[0], seg.end[1]));
      return {
        status: 'started',
        segment: seg,
        startedAtMs: nowMs,
        elapsedSec: 0,
        distToEndM,
        paceStr: '--:--',
      };
    }
  }
  return { status: 'idle' };
}
