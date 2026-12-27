// Lightweight Canvas 2D charting helpers for Moe Run (DPR-aware, 0 dependencies).

function getPalette(theme) {
  if (theme === 'light') {
    return {
      bg: '#ffffff',
      grid: '#e2e8f0',
      axis: '#94a3b8',
      text: '#334155',
      muted: '#64748b',
      ctl: '#059669',
      atl: '#ea580c',
      tsb: '#0284c7',
      bar: '#ea580c',
      barB: '#0284c7',
    };
  }
  return {
    bg: '#0d0f14',
    grid: '#1d212b',
    axis: '#4b5563',
    text: '#f3f4f6',
    muted: '#9ca3af',
    ctl: '#c6ff00',
    atl: '#ff2a3c',
    tsb: '#38bdf8',
    bar: '#ff2a3c',
    barB: '#38bdf8',
  };
}

function prepCanvas(canvas) {
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(220, rect.width || canvas.clientWidth || 320);
  const h = Math.max(120, rect.height || canvas.clientHeight || 160);
  const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

export function drawFitnessChart(canvas, series = [], theme = 'dark') {
  if (!canvas) return;
  const p = getPalette(theme);
  const { ctx, w, h } = prepCanvas(canvas);
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, w, h);

  if (!series.length) return;

  const pad = { l: 30, r: 10, t: 22, b: 22 };
  const pw = w - pad.l - pad.r;
  const ph = h - pad.t - pad.b;

  let minV = -5;
  let maxV = 20;
  for (const pt of series) {
    minV = Math.min(minV, pt.tsb, pt.ctl, pt.atl);
    maxV = Math.max(maxV, pt.tsb, pt.ctl, pt.atl);
  }
  const span = Math.max(15, maxV - minV);
  minV -= span * 0.1;
  maxV += span * 0.1;

  const xAt = (i) => pad.l + (i / Math.max(1, series.length - 1)) * pw;
  const yAt = (v) => pad.t + ((maxV - v) / (maxV - minV)) * ph;

  // Grid lines
  ctx.strokeStyle = p.grid;
  ctx.lineWidth = 1;
  ctx.font = '600 9.5px system-ui, sans-serif';
  ctx.fillStyle = p.muted;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= 3; i++) {
    const val = minV + ((maxV - minV) * i) / 3;
    const y = yAt(val);
    ctx.beginPath();
    ctx.moveTo(pad.l, y);
    ctx.lineTo(w - pad.r, y);
    ctx.stroke();
    ctx.fillText(String(Math.round(val)), pad.l - 4, y);
  }

  // Zero line for TSB
  if (minV < 0 && maxV > 0) {
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = p.axis;
    ctx.beginPath();
    ctx.moveTo(pad.l, yAt(0));
    ctx.lineTo(w - pad.r, yAt(0));
    ctx.stroke();
    ctx.restore();
  }

  const drawLine = (key, color, width = 2) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    series.forEach((pt, idx) => {
      const x = xAt(idx);
      const y = yAt(pt[key]);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  };

  drawLine('ctl', p.ctl, 2.2);
  drawLine('atl', p.atl, 2.2);
  drawLine('tsb', p.tsb, 1.8);

  // X labels
  ctx.fillStyle = p.muted;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const step = Math.max(1, Math.floor(series.length / 4));
  for (let i = 0; i < series.length; i += step) {
    ctx.fillText(series[i].label, xAt(i), h - pad.b + 5);
  }

  // Legend
  const legend = [
    ['CTL Thể lực', p.ctl],
    ['ATL Mệt mỏi', p.atl],
    ['TSB Phong độ', p.tsb],
  ];
  let lx = pad.l;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (const [label, col] of legend) {
    ctx.fillStyle = col;
    ctx.fillRect(lx, 7, 10, 4);
    ctx.fillStyle = p.text;
    ctx.fillText(label, lx + 14, 9);
    lx += ctx.measureText(label).width + 26;
  }
}

export function drawWeeklyKmChart(canvas, weeklyKm = [], theme = 'dark') {
  if (!canvas) return;
  const p = getPalette(theme);
  const { ctx, w, h } = prepCanvas(canvas);
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, w, h);

  if (!weeklyKm.length) return;
  const pad = { l: 28, r: 10, t: 18, b: 22 };
  const pw = w - pad.l - pad.r;
  const ph = h - pad.t - pad.b;
  const maxV = Math.max(5, ...weeklyKm.map((d) => d.km)) * 1.18;

  ctx.strokeStyle = p.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad.l, pad.t + ph);
  ctx.lineTo(w - pad.r, pad.t + ph);
  ctx.stroke();

  const bw = pw / weeklyKm.length;
  ctx.font = '700 9.5px system-ui, sans-serif';
  ctx.textAlign = 'center';

  weeklyKm.forEach((d, i) => {
    const barW = Math.min(34, bw * 0.56);
    const x = pad.l + i * bw + (bw - barW) / 2;
    const bh = (d.km / maxV) * ph;
    const y = pad.t + ph - bh;
    ctx.fillStyle = i === weeklyKm.length - 1 ? p.ctl : p.bar;
    ctx.fillRect(x, y, barW, Math.max(2, bh));
    ctx.fillStyle = p.text;
    ctx.textBaseline = 'bottom';
    ctx.fillText(d.km.toFixed(1), x + barW / 2, Math.max(10, y - 2));
    ctx.fillStyle = p.muted;
    ctx.textBaseline = 'top';
    ctx.fillText(d.label, x + barW / 2, pad.t + ph + 5);
  });
}

export function drawSplitCompareChart(canvas, comparison, theme = 'dark') {
  if (!canvas) return;
  const p = getPalette(theme);
  const { ctx, w, h } = prepCanvas(canvas);
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, w, h);

  const rows = comparison?.rows || [];
  if (!rows.length) {
    ctx.fillStyle = p.muted;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Chưa có đoạn 1 km để so sánh', w / 2, h / 2);
    return;
  }

  const pad = { l: 28, r: 10, t: 22, b: 22 };
  const pw = w - pad.l - pad.r;
  const ph = h - pad.t - pad.b;
  const maxV = Math.max(
    10,
    ...rows.map((r) => Math.max(r.a?.speedKmh || 0, r.b?.speedKmh || 0))
  ) * 1.15;

  ctx.strokeStyle = p.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad.l, pad.t + ph);
  ctx.lineTo(w - pad.r, pad.t + ph);
  ctx.stroke();

  const slot = pw / rows.length;
  const subW = Math.min(18, slot * 0.34);
  ctx.font = '700 9.5px system-ui, sans-serif';
  ctx.textAlign = 'center';

  rows.forEach((r, i) => {
    const cx = pad.l + i * slot + slot / 2;
    if (r.a) {
      const bh = (r.a.speedKmh / maxV) * ph;
      ctx.fillStyle = p.bar;
      ctx.fillRect(cx - subW - 1, pad.t + ph - bh, subW, Math.max(2, bh));
    }
    if (r.b) {
      const bh = (r.b.speedKmh / maxV) * ph;
      ctx.fillStyle = p.barB;
      ctx.fillRect(cx + 1, pad.t + ph - bh, subW, Math.max(2, bh));
    }
    ctx.fillStyle = p.muted;
    ctx.textBaseline = 'top';
    ctx.fillText(`K${r.km}`, cx, pad.t + ph + 5);
  });

  // Legend
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = p.bar;
  ctx.fillRect(pad.l, 7, 10, 5);
  ctx.fillStyle = p.text;
  ctx.fillText('Buổi A (km/h)', pad.l + 14, 9.5);
  ctx.fillStyle = p.barB;
  ctx.fillRect(pad.l + 100, 7, 10, 5);
  ctx.fillStyle = p.text;
  ctx.fillText('Buổi B (km/h)', pad.l + 114, 9.5);
}

// --- Shareable Dark Gymmer Run Achievement Card (1080×1350 PNG, 100% Offline Canvas 2D) ---
function cardSpeedColor(kmh) {
  if (kmh < 8) return '#38bdf8';
  if (kmh < 10.5) return '#c6ff00';
  if (kmh < 13) return '#ff8a00';
  return '#ff2a3c';
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
  }
  ctx.closePath();
}

export function renderRunCardCanvas(record, canvas = null, options = {}) {
  const transparent = Boolean(options?.transparent);
  const rankBadgeText = options?.rankBadgeText || '';
  const gymSummary = options?.gymSummary || '';
  const W = 1080;
  const H = 1350;
  const c = canvas || (typeof document !== 'undefined' ? document.createElement('canvas') : null);
  if (!c) return null;
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  if (transparent) {
    if (typeof ctx.clearRect === 'function') ctx.clearRect(0, 0, W, H);
  } else {
    // Obsidian background + subtle crimson/volt glows
    ctx.fillStyle = '#050507';
    ctx.fillRect(0, 0, W, H);

    const glowRed = ctx.createRadialGradient(W * 0.85, H * 0.12, 20, W * 0.85, H * 0.12, 520);
    glowRed.addColorStop(0, 'rgba(255, 42, 60, 0.24)');
    glowRed.addColorStop(1, 'rgba(255, 42, 60, 0)');
    ctx.fillStyle = glowRed;
    ctx.fillRect(0, 0, W, H);

    const glowVolt = ctx.createRadialGradient(W * 0.15, H * 0.88, 20, W * 0.15, H * 0.88, 480);
    glowVolt.addColorStop(0, 'rgba(198, 255, 0, 0.14)');
    glowVolt.addColorStop(1, 'rgba(198, 255, 0, 0)');
    ctx.fillStyle = glowVolt;
    ctx.fillRect(0, 0, W, H);

    // Subtle tactical grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
    ctx.lineWidth = 1;
    for (let x = 60; x < W; x += 60) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 60; y < H; y += 60) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
  }

  // Brand header
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.font = '900 54px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillStyle = '#f9fafb';
  ctx.fillText('MOE ', 68, 56);
  const moeW = ctx.measureText('MOE ').width;
  ctx.fillStyle = '#ff2a3c';
  ctx.fillText('RUN', 68 + moeW, 56);

  const dateStr = new Date(record.startedAt || Date.now()).toLocaleString('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillStyle = '#9ca3af';
  ctx.fillText(`${record.routeName || 'TP. Nha Trang'} · ${dateStr}`, 68, 124);

  // Right badge
  roundRectPath(ctx, W - 280, 62, 212, 46, 12);
  ctx.fillStyle = 'rgba(198, 255, 0, 0.14)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(198, 255, 0, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  const isBmt = /buôn ma thuột|nguyễn tất thành|lê duẩn|bmt/i.test(String(record.routeName || ''));
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillStyle = '#c6ff00';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isBmt ? 'BUÔN MA THUỘT · GPS' : 'NHA TRANG · GPS', W - 174, 85);

  // Route box
  const rx = 68, ry = 186, rw = W - 136, rh = 560;
  roundRectPath(ctx, rx, ry, rw, rh, 28);
  ctx.fillStyle = transparent ? 'rgba(13, 15, 20, 0.58)' : '#0d0f14';
  ctx.fill();
  ctx.strokeStyle = transparent ? 'rgba(198, 255, 0, 0.35)' : 'rgba(255, 255, 255, 0.11)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const pts = Array.isArray(record.points) ? record.points : [];
  if (pts.length >= 2) {
    let minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
    for (const p of pts) {
      const lat = Array.isArray(p) ? p[0] : p.lat;
      const lng = Array.isArray(p) ? p[1] : p.lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
    }
    const cosLat = Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180);
    const spanX = Math.max(1e-5, (maxLng - minLng) * cosLat);
    const spanY = Math.max(1e-5, maxLat - minLat);
    const pad = 64;
    const scale = Math.min((rw - pad * 2) / spanX, (rh - pad * 2) / spanY);
    const drawW = spanX * scale;
    const drawH = spanY * scale;
    const offX = rx + (rw - drawW) / 2;
    const offY = ry + (rh - drawH) / 2;
    const pxAt = (p) => offX + ((Array.isArray(p) ? p[1] : p.lng) - minLng) * cosLat * scale;
    const pyAt = (p) => offY + (maxLat - (Array.isArray(p) ? p[0] : p.lat)) * scale;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Glow pass
    ctx.beginPath();
    ctx.moveTo(pxAt(pts[0]), pyAt(pts[0]));
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pxAt(pts[i]), pyAt(pts[i]));
    ctx.strokeStyle = 'rgba(255, 42, 60, 0.28)';
    ctx.lineWidth = 20;
    ctx.stroke();

    // Speed-colored route segments
    ctx.lineWidth = 10;
    for (let i = 1; i < pts.length; i++) {
      const spdMps = Array.isArray(pts[i]) ? (pts[i][3] || 0) : (pts[i].speed || 0);
      const kmh = spdMps > 0.4 ? spdMps * 3.6 : (record.avgSpeedKmh || 10);
      ctx.strokeStyle = cardSpeedColor(kmh);
      ctx.beginPath();
      ctx.moveTo(pxAt(pts[i - 1]), pyAt(pts[i - 1]));
      ctx.lineTo(pxAt(pts[i]), pyAt(pts[i]));
      ctx.stroke();
    }

    // Start & End markers
    const sx = pxAt(pts[0]), sy = pyAt(pts[0]);
    const ex = pxAt(pts[pts.length - 1]), ey = pyAt(pts[pts.length - 1]);
    ctx.beginPath(); ctx.arc(sx, sy, 13, 0, Math.PI * 2); ctx.fillStyle = '#c6ff00'; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#050507'; ctx.stroke();
    ctx.beginPath(); ctx.arc(ex, ey, 13, 0, Math.PI * 2); ctx.fillStyle = '#ff2a3c'; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    ctx.restore();
  } else {
    ctx.fillStyle = '#6b7280';
    ctx.font = '700 28px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MOE RUN · OFF-GRID SESSION', rx + rw / 2, ry + rh / 2);
  }

  // Hero Distance
  const kmStr = ((record.distanceM || 0) / 1000).toFixed(2);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '900 132px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillStyle = '#ff2a3c';
  ctx.fillText(kmStr, 68, 912);
  const kmW = ctx.measureText(kmStr).width;
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillStyle = '#9ca3af';
  ctx.fillText(' KM', 68 + kmW + 8, 912);

  // Best split / TSS badge on the right of distance
  const tss = record.rTSS || 0;
  let bestSplit = null;
  for (const s of record.splits || []) {
    const sec = s.splitSec || s.paceSec || 0;
    if (sec >= 120 && (!bestSplit || sec < bestSplit)) bestSplit = Math.round(sec);
  }
  const bestStr = bestSplit ? `${Math.floor(bestSplit / 60)}:${String(bestSplit % 60).padStart(2, '0')}/km` : '--:--';
  ctx.textAlign = 'right';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillStyle = '#c6ff00';
  ctx.fillText(`1KM MAX ${bestStr}`, W - 68, 864);
  ctx.fillStyle = '#9ca3af';
  ctx.fillText(`rTSS ${tss} · ${record.demo ? 'DEMO' : 'GPS THỰC'}`, W - 68, 904);

  // 4 Metric tiles
  const durSec = Math.max(0, Math.floor((record.durationMs || 0) / 1000));
  const hh = Math.floor(durSec / 3600);
  const mm = Math.floor((durSec % 3600) / 60);
  const ss = durSec % 60;
  const durStr = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  const paceSec = Math.round(record.avgPaceSec || 0);
  const paceStr = paceSec > 0 && paceSec < 3600 ? `${Math.floor(paceSec / 60)}:${String(paceSec % 60).padStart(2, '0')}` : '--:--';
  const spdStr = Number.isFinite(record.avgSpeedKmh) ? record.avgSpeedKmh.toFixed(1) : '0.0';
  const kcalStr = String(Math.round(record.caloriesGross || 0));

  const tiles = [
    ['THỜI GIAN', durStr, '#f9fafb'],
    ['PACE TB', `${paceStr} /km`, '#f9fafb'],
    ['TỐC ĐỘ TB', `${spdStr} km/h`, '#f9fafb'],
    ['CALO ĐỐT', `${kcalStr} kcal`, '#c6ff00'],
  ];

  const tileW = (W - 136 - 24) / 2;
  const tileH = 138;
  tiles.forEach(([label, val, col], idx) => {
    const colIdx = idx % 2;
    const rowIdx = Math.floor(idx / 2);
    const tx = 68 + colIdx * (tileW + 24);
    const ty = 956 + rowIdx * (tileH + 22);
    roundRectPath(ctx, tx, ty, tileW, tileH, 20);
    ctx.fillStyle = '#11141c';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillStyle = '#9ca3af';
    ctx.fillText(label, tx + 26, ty + 22);
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.fillStyle = col;
    ctx.fillText(val, tx + 26, ty + 62);
  });

  // Footer
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillStyle = transparent ? '#c6ff00' : '#6b7280';
  const footerParts = ['MOE RUN'];
  if (rankBadgeText) footerParts.push(rankBadgeText);
  if (gymSummary) footerParts.push(gymSummary);
  if (!rankBadgeText && !gymSummary) footerParts.push('DARK GYMMER · 100% OFFLINE');
  ctx.fillText(footerParts.join(' · '), W / 2, H - 36);

  return c;
}

export async function shareOrDownloadRunCard(record, options = {}) {
  const canvas = renderRunCardCanvas(record, null, options);
  if (!canvas) return { ok: false, mode: 'unsupported' };
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return { ok: false, mode: 'blob_error' };

  const d = new Date(record.startedAt || Date.now());
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const filename = options?.transparent ? `moe-run-sticker-${stamp}.png` : `moe-run-card-${stamp}.png`;

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof File !== 'undefined') {
    try {
      const file = new File([blob], filename, { type: 'image/png' });
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Moe Run — Thành tích chạy bộ',
          text: `${((record.distanceM || 0) / 1000).toFixed(2)} km tại ${record.routeName || 'TP. Nha Trang'}`,
        });
        return { ok: true, mode: 'share' };
      }
    } catch (err) {
      if (err?.name === 'AbortError') return { ok: true, mode: 'cancelled' };
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { ok: true, mode: 'download' };
}

// --- 16-Week Contribution Activity Heatmap (inspired by running_page / statistics-for-strava) ---
export function drawActivityHeatmap(canvas, stats, theme = 'dark') {
  if (!canvas) return;
  const p = getPalette(theme);
  const { ctx, w, h } = prepCanvas(canvas);
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, w, h);

  const cells = stats?.cells || [];
  const weeks = Math.max(1, stats?.weeks || 16);
  const levels = theme === 'light'
    ? ['#e2e8f0', '#bbf7d0', '#4ade80', '#16a34a', '#dc2626']
    : ['#161922', '#2f4b10', '#5f990d', '#c6ff00', '#ff2a3c'];
  const futureFill = theme === 'light' ? 'rgba(15, 23, 42, 0.04)' : 'rgba(255, 255, 255, 0.03)';

  const pad = { l: 24, r: 8, t: 8, b: 18 };
  const gap = 3;
  const availW = w - pad.l - pad.r;
  const availH = h - pad.t - pad.b;
  const cellSize = Math.max(4, Math.floor(Math.min((availW - gap * (weeks - 1)) / weeks, (availH - gap * 6) / 7)));
  const gridW = weeks * cellSize + (weeks - 1) * gap;
  const gridH = 7 * cellSize + 6 * gap;
  const startX = pad.l + Math.max(0, (availW - gridW) / 2);
  const startY = pad.t + Math.max(0, (availH - gridH) / 2);

  // Day labels (Monday -> Sunday)
  ctx.font = '700 8.5px system-ui, sans-serif';
  ctx.fillStyle = p.muted;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (const [row, label] of [[0, 'T2'], [2, 'T4'], [4, 'T6'], [6, 'CN']]) {
    ctx.fillText(label, startX - 5, startY + row * (cellSize + gap) + cellSize / 2);
  }

  for (let i = 0; i < cells.length; i++) {
    const col = Math.floor(i / 7);
    const row = i % 7;
    const cell = cells[i];
    const x = startX + col * (cellSize + gap);
    const y = startY + row * (cellSize + gap);
    ctx.fillStyle = cell.isFuture ? futureFill : (levels[cell.level] || levels[0]);
    roundRectPath(ctx, x, y, cellSize, cellSize, 3);
    ctx.fill();
  }

  // Bottom legend
  const ly = h - 10;
  let lx = w - pad.r;
  ctx.font = '700 8.5px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  ctx.fillStyle = p.muted;
  ctx.fillText('Nhiều', lx, ly);
  lx -= ctx.measureText('Nhiều').width + 6;

  for (let lv = levels.length - 1; lv >= 0; lv--) {
    lx -= 8;
    ctx.fillStyle = levels[lv];
    roundRectPath(ctx, lx, ly - 4, 8, 8, 2);
    ctx.fill();
    lx -= 3;
  }

  ctx.fillStyle = p.muted;
  ctx.fillText('Ít', lx - 2, ly);
}

// --- Speed (km/h) + Optional Elevation (m) Profile Chart for Run Deep-Dive (v37) ---
export function drawRunProfileChart(canvas, series = [], theme = 'dark') {
  if (!canvas) return;
  const p = getPalette(theme);
  const { ctx, w, h } = prepCanvas(canvas);
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, w, h);

  if (!Array.isArray(series) || series.length < 2) {
    ctx.fillStyle = p.muted;
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Cần ≥2 điểm GPS để vẽ biểu đồ tốc độ & cao độ', w / 2, h / 2);
    return;
  }

  const pad = { l: 32, r: 30, t: 22, b: 22 };
  const pw = w - pad.l - pad.r;
  const ph = h - pad.t - pad.b;

  const maxDist = Math.max(0.1, series[series.length - 1].distKm || 0.1);
  let maxSpd = 8;
  let minEle = Infinity;
  let maxEle = -Infinity;
  let hasEle = false;
  for (const s of series) {
    if (s.speedKmh > maxSpd) maxSpd = s.speedKmh;
    if (Number.isFinite(s.ele)) {
      hasEle = true;
      if (s.ele < minEle) minEle = s.ele;
      if (s.ele > maxEle) maxEle = s.ele;
    }
  }
  maxSpd = Math.ceil(maxSpd * 1.15);
  const eleSpan = hasEle ? Math.max(5, maxEle - minEle) : 1;

  const xAt = (d) => pad.l + (Math.min(maxDist, Math.max(0, d)) / maxDist) * pw;
  const ySpd = (v) => pad.t + (1 - Math.max(0, Math.min(maxSpd, v)) / maxSpd) * ph;
  const yEle = (e) => pad.t + (1 - (e - minEle) / eleSpan) * ph;

  // Grid
  ctx.strokeStyle = p.grid;
  ctx.lineWidth = 1;
  ctx.font = '600 9px system-ui, sans-serif';
  ctx.fillStyle = p.muted;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= 2; i++) {
    const val = (maxSpd * i) / 2;
    const y = ySpd(val);
    ctx.beginPath();
    ctx.moveTo(pad.l, y);
    ctx.lineTo(w - pad.r, y);
    ctx.stroke();
    ctx.fillText(`${val.toFixed(0)}`, pad.l - 4, y);
  }

  // Elevation background fill
  if (hasEle) {
    ctx.beginPath();
    let started = false;
    let firstX = pad.l;
    let lastX = pad.l;
    for (const s of series) {
      if (!Number.isFinite(s.ele)) continue;
      const x = xAt(s.distKm);
      const y = yEle(s.ele);
      if (!started) {
        ctx.moveTo(x, pad.t + ph);
        ctx.lineTo(x, y);
        firstX = x;
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
      lastX = x;
    }
    if (started && lastX > firstX) {
      ctx.lineTo(lastX, pad.t + ph);
      ctx.closePath();
      ctx.fillStyle = theme === 'light' ? 'rgba(2, 132, 199, 0.16)' : 'rgba(56, 189, 248, 0.18)';
      ctx.fill();
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = p.tsb;
    ctx.fillText(`${Math.round(maxEle)}m`, w - pad.r + 3, pad.t + 4);
    ctx.fillText(`${Math.round(minEle)}m`, w - pad.r + 3, pad.t + ph - 4);
  }

  // Speed fill + line
  ctx.beginPath();
  ctx.moveTo(xAt(series[0].distKm), pad.t + ph);
  for (const s of series) ctx.lineTo(xAt(s.distKm), ySpd(s.speedKmh));
  ctx.lineTo(xAt(series[series.length - 1].distKm), pad.t + ph);
  ctx.closePath();
  ctx.fillStyle = theme === 'light' ? 'rgba(234, 88, 12, 0.14)' : 'rgba(198, 255, 0, 0.14)';
  ctx.fill();

  ctx.beginPath();
  ctx.strokeStyle = p.ctl;
  ctx.lineWidth = 2.1;
  ctx.lineJoin = 'round';
  series.forEach((s, i) => {
    const x = xAt(s.distKm);
    const y = ySpd(s.speedKmh);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  // X axis km ticks
  ctx.fillStyle = p.muted;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('0 km', pad.l, pad.t + ph + 5);
  ctx.fillText(`${(maxDist / 2).toFixed(1)} km`, pad.l + pw / 2, pad.t + ph + 5);
  ctx.fillText(`${maxDist.toFixed(1)} km`, w - pad.r, pad.t + ph + 5);

  // Legend
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = p.ctl;
  ctx.fillRect(pad.l, 7, 10, 4);
  ctx.fillStyle = p.text;
  ctx.fillText('Tốc độ (km/h)', pad.l + 14, 9);
  if (hasEle) {
    ctx.fillStyle = p.tsb;
    ctx.fillRect(pad.l + 106, 7, 10, 4);
    ctx.fillStyle = p.text;
    ctx.fillText('Cao độ (m)', pad.l + 120, 9);
  }
}
