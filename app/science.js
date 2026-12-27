// Sports Science Engine for Moe Run (0 dependencies, browser & Node.js compatible).
// Equations grounded in peer-reviewed exercise physiology literature:
// - ACSM Metabolic Equations (Walking/Running VO2)
// - 2024 Adult Compendium of Physical Activities (Herrmann et al., 2024)
// - Mifflin-St Jeor Resting Metabolic Rate (1990)
// - Jack Daniels & Jimmy Gilbert VDOT (1979)
// - Banister Fitness-Fatigue Impulse-Response Model (1975)
// - Tim Gabbett Acute:Chronic Workload Ratio (2016)
// - Stephen Seiler Polarized 80/20 Training (2010)
// - Bryan Heiderscheit et al. Running Cadence Biomechanics (2011)

export const DEFAULT_PROFILE = {
  heightCm: 170,
  weightKg: 65,
  age: 26,
  sex: 'male', // 'male' | 'female'
  levelId: 'beginner_5k',
  goal: 'health', // 'fatloss' | 'health' | 'speed' | 'endurance'
  calcDistanceKm: 5,
  calcSpeedKmh: 9.5,
  thresholdSpeedKmh: 11.5,
  recheckMonths: 1, // 1 | 3
  bodyMeasuredAt: null,
  bodyLog: [], // [{ date, heightCm, weightKg, bmi }]
};

// --- 1. BMI & BMR (WHO & Mifflin-St Jeor 1990) ---
export function calculateBMI(weightKg, heightCm) {
  const w = Math.max(25, Math.min(250, Number(weightKg) || 65));
  const hM = Math.max(1.2, Math.min(2.3, (Number(heightCm) || 170) / 100));
  const bmi = w / (hM * hM);

  let category = 'Bình thường';
  let jointAdvice = 'Cân nặng phù hợp, có thể tăng tải dần theo quy tắc ≤10%/tuần.';
  if (bmi < 18.5) {
    category = 'Thiếu cân';
    jointAdvice = 'Ưu tiên ăn đủ năng lượng/đạm và tập sức mạnh cơ bổ trợ.';
  } else if (bmi >= 23 && bmi < 25) {
    category = 'Hơi thừa cân (châu Á)';
    jointAdvice = 'Khởi đầu tốc độ nhẹ (Zone 2) để khớp gối thích nghi êm.';
  } else if (bmi >= 25 && bmi < 27.5) {
    category = 'Thừa cân độ 1';
    jointAdvice = 'Nên kết hợp đi bộ nhanh – chạy chậm, tăng bước chân ngắn (cadence +5%).';
  } else if (bmi >= 27.5) {
    category = 'Thừa cân cao';
    jointAdvice = 'Ưu tiên đi bộ nhanh hoặc Run-Walk trên bề mặt phẳng, hạn chế sprint để bảo vệ gối.';
  }
  return { bmi: Math.round(bmi * 10) / 10, category, jointAdvice };
}

export function calculateBMR(weightKg, heightCm, age, sex = 'male') {
  const w = Math.max(25, Math.min(250, Number(weightKg) || 65));
  const h = Math.max(120, Math.min(230, Number(heightCm) || 170));
  const a = Math.max(12, Math.min(95, Number(age) || 26));
  const s = sex === 'female' ? -161 : 5;
  return Math.round(10 * w + 6.25 * h - 5 * a + s);
}

// --- 2. 2024 Adult Compendium MET lookup (linear interpolation by km/h) ---
const COMPENDIUM_2024_METS = [
  [3.2, 2.8],
  [4.8, 3.8],
  [6.4, 6.5],
  [8.0, 8.5],
  [9.7, 9.3],
  [11.3, 11.0],
  [12.9, 12.0],
  [14.5, 13.3],
  [16.1, 14.8],
  [19.3, 19.0],
];

export function estimateMET(speedKmh) {
  const s = Math.max(2.0, Math.min(24, Number(speedKmh) || 0));
  const tbl = COMPENDIUM_2024_METS;
  if (s <= tbl[0][0]) return tbl[0][1];
  if (s >= tbl[tbl.length - 1][0]) {
    const last = tbl[tbl.length - 1];
    const prev = tbl[tbl.length - 2];
    const slope = (last[1] - prev[1]) / (last[0] - prev[0]);
    return Math.round((last[1] + (s - last[0]) * slope) * 10) / 10;
  }
  for (let i = 0; i < tbl.length - 1; i++) {
    const [s1, m1] = tbl[i];
    const [s2, m2] = tbl[i + 1];
    if (s >= s1 && s <= s2) {
      const t = (s - s1) / (s2 - s1);
      return Math.round((m1 + t * (m2 - m1)) * 10) / 10;
    }
  }
  return 9.3;
}

// --- 3. ACSM Metabolic Equation + Mifflin-St Jeor Net Calories ---
export function calculateCalories({
  weightKg = 65,
  heightCm = 170,
  age = 26,
  sex = 'male',
  distanceKm = 5,
  speedKmh = 9.5,
  grade = 0,
}) {
  const w = Math.max(25, Math.min(250, Number(weightKg) || 65));
  const dist = Math.max(0, Number(distanceKm) || 0);
  const spd = Math.max(2.0, Math.min(28, Number(speedKmh) || 9.5));
  const g = Math.max(-0.05, Math.min(0.25, Number(grade) || 0));

  const bmr = calculateBMR(w, heightCm, age, sex);
  const bmiInfo = calculateBMI(w, heightCm);

  const vMPerMin = (spd * 1000) / 60;
  // Walking equation below 6.5 km/h; Running equation at or above 6.5 km/h
  const vo2 =
    spd < 6.5
      ? 0.1 * vMPerMin + 1.8 * vMPerMin * g + 3.5
      : 0.2 * vMPerMin + 0.9 * vMPerMin * g + 3.5;

  const grossKcalPerMin = ((vo2 * w) / 1000) * 5;
  const durationMin = dist > 0 ? (dist / spd) * 60 : 0;
  const grossKcal = grossKcalPerMin * durationMin;
  const restingKcalPerMin = bmr / 1440;
  const netKcal = Math.max(0, grossKcal - restingKcalPerMin * durationMin);
  const met = estimateMET(spd);

  return {
    grossKcal: Math.round(grossKcal),
    netKcal: Math.round(netKcal),
    kcalPerKm: dist > 0 ? Math.round((grossKcal / dist) * 10) / 10 : Math.round((grossKcalPerMin * (60 / spd)) * 10) / 10,
    kcalPerMin: Math.round(grossKcalPerMin * 100) / 100,
    durationMin: Math.round(durationMin * 10) / 10,
    vo2: Math.round(vo2 * 10) / 10,
    met,
    bmr,
    bmi: bmiInfo,
    mode: spd < 6.5 ? 'Đi bộ nhanh (ACSM Walk)' : 'Chạy bộ (ACSM Run)',
  };
}

// --- 4. Jack Daniels & Jimmy Gilbert (1979) VDOT & Training Zones ---
export function calculateVDOT(distanceM, durationMin) {
  const d = Number(distanceM);
  const t = Number(durationMin);
  if (!Number.isFinite(d) || !Number.isFinite(t) || d < 800 || t < 2.5) return null;
  const v = d / t; // meters per minute
  const vo2 = -4.6 + 0.182258 * v + 0.000104 * v * v;
  const pct =
    0.8 +
    0.1894393 * Math.exp(-0.012778 * t) +
    0.2989558 * Math.exp(-0.1932605 * t);
  if (pct <= 0) return null;
  const vdot = vo2 / pct;
  return vdot >= 15 && vdot <= 90 ? Math.round(vdot * 10) / 10 : null;
}

export function velocityAtVo2(vo2Target) {
  // Solve 0.000104*v^2 + 0.182258*v - (4.60 + vo2Target) = 0
  const a = 0.000104;
  const b = 0.182258;
  const c = -(4.6 + vo2Target);
  const disc = b * b - 4 * a * c;
  if (disc <= 0) return 0;
  return (-b + Math.sqrt(disc)) / (2 * a); // m/min
}

export function paceFromKmh(kmh) {
  if (!Number.isFinite(kmh) || kmh <= 0.5) return '--:--';
  const sec = Math.round(3600 / kmh);
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatRaceTime(minutes) {
  if (!Number.isFinite(minutes) || minutes <= 0) return '--:--';
  const totalSec = Math.round(minutes * 60);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function getDanielsZones(vdot) {
  const v = Math.max(20, Math.min(85, Number(vdot) || 38));
  const defs = [
    { key: 'E', name: 'Easy (Nền hiếu khí)', pct: 0.70, range: '65–74% VO2max', purpose: 'Phục hồi, mao mạch & ty thể (80% tổng km).' },
    { key: 'M', name: 'Marathon', pct: 0.80, range: '78–82% VO2max', purpose: 'Sức bền đường dài ổn định.' },
    { key: 'T', name: 'Threshold (Ngưỡng)', pct: 0.88, range: '86–88% VO2max', purpose: 'Tăng ngưỡng lactate (Tempo / Cruise).' },
    { key: 'I', name: 'Interval (VO2max)', pct: 0.97, range: '95–100% VO2max', purpose: 'Kéo trần VO2max (biến tốc 3–5 phút).' },
    { key: 'R', name: 'Repetition (Tốc độ)', pct: 1.05, range: '105%+ VO2max', purpose: 'Kinh tế chạy & thần kinh cơ.' },
  ];
  return defs.map((z) => {
    const mPerMin = velocityAtVo2(v * z.pct);
    const kmh = Math.round(((mPerMin * 60) / 1000) * 10) / 10;
    return {
      key: z.key,
      name: z.name,
      range: z.range,
      purpose: z.purpose,
      kmh,
      pace: paceFromKmh(kmh),
    };
  });
}

export function predictRaceTimes(vdot) {
  const target = Math.max(20, Math.min(85, Number(vdot) || 38));
  const distances = [
    { label: '5K', m: 5000 },
    { label: '10K', m: 10000 },
    { label: '21.1K (Bán Marathon)', m: 21097.5 },
    { label: '42.2K (Marathon)', m: 42195 },
  ];
  return distances.map(({ label, m }) => {
    let lo = 10;
    let hi = 450;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      const val = calculateVDOT(m, mid);
      if (val !== null && val > target) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    const minutes = (lo + hi) / 2;
    const avgKmh = (m / 1000) / (minutes / 60);
    return {
      label,
      minutes: Math.round(minutes * 10) / 10,
      timeStr: formatRaceTime(minutes),
      pace: paceFromKmh(avgKmh),
      kmh: Math.round(avgKmh * 10) / 10,
    };
  });
}

// --- 5. Six Running Levels & Level-Synced Short Weekly Plans ---
export const RUNNING_LEVELS = [
  {
    id: 'starter',
    rank: 1,
    difficulty: 'Dễ',
    shortDiff: '1·Dễ',
    stars: 1,
    requirement: 'Chưa chạy liên tục 20p · Tập nền khớp & thói quen',
    name: 'Cấp 1 · Mới bắt đầu',
    speedRange: '6.5 – 8.0 km/h',
    paceRange: '7:30 – 9:14 /km',
    weeklyKm: '8–15 km/tuần',
    vdotRange: '24–30',
    minKmh: 6.5,
    maxKmh: 8.0,
    defaultEasyKmh: 7.2,
    defaultTempoKmh: 8.2,
    sessionsPerWeek: 3,
    focus: 'Xen kẽ chạy - đi bộ, làm quen gân khớp.',
    plan: [
      { id: 'd1', day: 'T2', type: 'CHẠY-ĐI BỘ', line: '25p · 3p chạy / 2p đi · 7.2 km/h' },
      { id: 'd2', day: 'T4', type: 'CHẠY NHẸ', line: '25p · chạy nhẹ · 7.0 km/h' },
      { id: 'd3', day: 'T6', type: 'TẬP CƠ', line: '20p · Squat / Lunge / Plank' },
      { id: 'd4', day: 'CN', type: 'CHẠY DÀI', line: '35p · chạy-đi chậm · 6.8 km/h' },
    ],
  },
  {
    id: 'beginner_5k',
    rank: 2,
    difficulty: 'Cơ bản',
    shortDiff: '2·Cơ bản',
    stars: 2,
    requirement: 'Chạy liên tục ≥30p · 5K < 35p',
    name: 'Cấp 2 · Cơ bản 5K',
    speedRange: '8.0 – 9.8 km/h',
    paceRange: '6:07 – 7:30 /km',
    weeklyKm: '15–28 km/tuần',
    vdotRange: '30–36',
    minKmh: 8.0,
    maxKmh: 9.8,
    defaultEasyKmh: 8.4,
    defaultTempoKmh: 9.8,
    sessionsPerWeek: 4,
    focus: 'Chạy liên tục 30–45p, xây nền sức bền.',
    plan: [
      { id: 'd1', day: 'T2', type: 'CHẠY NHẸ', line: '30p · vùng nhẹ · 8.4 km/h' },
      { id: 'd2', day: 'T4', type: 'BỀN NHANH', line: '20p · 2×6p bền · 9.8 km/h' },
      { id: 'd3', day: 'T6', type: 'CHẠY NHẸ', line: '25p + 4×15s rướn tốc' },
      { id: 'd4', day: 'CN', type: 'CHẠY DÀI', line: '45p · chậm đều · 8.2 km/h' },
    ],
  },
  {
    id: 'intermediate_10k',
    rank: 3,
    difficulty: 'Trung bình',
    shortDiff: '3·Trung bình',
    stars: 3,
    requirement: '5K < 28p hoặc 10K < 60p',
    name: 'Cấp 3 · Trung cấp 10K',
    speedRange: '9.8 – 12.0 km/h',
    paceRange: '5:00 – 6:07 /km',
    weeklyKm: '28–48 km/tuần',
    vdotRange: '36–45',
    minKmh: 9.8,
    maxKmh: 12.0,
    defaultEasyKmh: 9.8,
    defaultTempoKmh: 11.6,
    sessionsPerWeek: 4,
    focus: '80% chạy nhẹ / 20% chạy nhanh.',
    plan: [
      { id: 'd1', day: 'T2', type: 'BIẾN TỐC', line: '5×3p nhanh (nghỉ 2p) · 12.2 km/h' },
      { id: 'd2', day: 'T4', type: 'CHẠY NHẸ', line: '40p · hồi phục · 9.8 km/h' },
      { id: 'd3', day: 'T6', type: 'BỀN NHANH', line: '3×8p ngưỡng bền · 11.6 km/h' },
      { id: 'd4', day: 'CN', type: 'CHẠY DÀI', line: '65p · đều sức · 9.6 km/h' },
    ],
  },
  {
    id: 'advanced_hm',
    rank: 4,
    difficulty: 'Khá',
    shortDiff: '4·Khá',
    stars: 4,
    requirement: '10K < 50p hoặc 21K < 1h50',
    name: 'Cấp 4 · Nâng cao 21K',
    speedRange: '12.0 – 15.0 km/h',
    paceRange: '4:00 – 5:00 /km',
    weeklyKm: '48–75 km/tuần',
    vdotRange: '45–56',
    minKmh: 12.0,
    maxKmh: 15.0,
    defaultEasyKmh: 11.2,
    defaultTempoKmh: 13.5,
    sessionsPerWeek: 5,
    focus: 'Tăng ngưỡng bền & chạy dài tăng tốc cuối.',
    plan: [
      { id: 'd1', day: 'T2', type: 'CHẠY NHẸ', line: '45p · vùng nhẹ · 11.2 km/h' },
      { id: 'd2', day: 'T3', type: 'BỀN NHANH', line: '2×15p ngưỡng · 13.5 km/h' },
      { id: 'd3', day: 'T5', type: 'BIẾN TỐC', line: '8×400m nhanh (nghỉ 90s)' },
      { id: 'd4', day: 'T6', type: 'CHẠY NHẸ', line: '40p + 4×20s rướn tốc' },
      { id: 'd5', day: 'CN', type: 'CHẠY DÀI', line: '90p · tăng tốc 25p cuối' },
    ],
  },
  {
    id: 'competitive_fm',
    rank: 5,
    difficulty: 'Khó',
    shortDiff: '5·Khó',
    stars: 5,
    requirement: '21K < 1h28 hoặc 42K < 3h10',
    name: 'Cấp 5 · Chuyên sâu 42K',
    speedRange: '15.0 – 17.6 km/h',
    paceRange: '3:25 – 4:00 /km',
    weeklyKm: '75–115 km/tuần',
    vdotRange: '56–68',
    minKmh: 15.0,
    maxKmh: 17.6,
    defaultEasyKmh: 12.6,
    defaultTempoKmh: 15.4,
    sessionsPerWeek: 6,
    focus: 'Ngưỡng kép kiểu Na Uy (cường độ bền cao).',
    plan: [
      { id: 'd1', day: 'T2', type: 'CHẠY NHẸ', line: '50p · hồi phục · 12.6 km/h' },
      { id: 'd2', day: 'T3', type: 'BỀN NHANH', line: '5×6p ngưỡng (nghỉ 60s) · 15.4 km/h' },
      { id: 'd3', day: 'T5', type: 'BỀN NHANH', line: '10×1km ngưỡng · 15.6 km/h' },
      { id: 'd4', day: 'T6', type: 'LEO DỐC', line: '8×45s dốc · lực đạp' },
      { id: 'd5', day: 'CN', type: 'CHẠY DÀI', line: '105p · tốc độ Marathon' },
    ],
  },
  {
    id: 'elite',
    rank: 6,
    difficulty: 'Đỉnh cao',
    shortDiff: '6·Đỉnh cao',
    stars: 6,
    requirement: '10K < 34p hoặc 42K < 2h30',
    name: 'Cấp 6 · Đỉnh cao Elite',
    speedRange: '17.6 – 21.5+ km/h',
    paceRange: '< 3:25 /km',
    weeklyKm: '120–180+ km/tuần',
    vdotRange: '68–85',
    minKmh: 17.6,
    maxKmh: 21.5,
    defaultEasyKmh: 14.5,
    defaultTempoKmh: 18.0,
    sessionsPerWeek: 10,
    focus: 'Chu kỳ hóa đỉnh cao vận động viên.',
    plan: [
      { id: 'd1', day: 'T2', type: 'CHẠY NHẸ', line: '60p + 6×100m · 14.5 km/h' },
      { id: 'd2', day: 'T3', type: '2 BUỔI NGƯỠNG', line: 'Sáng 5×2km · Chiều 10×1km' },
      { id: 'd3', day: 'T5', type: 'BIẾN TỐC', line: '6×1km tối đa (nghỉ 90s)' },
      { id: 'd4', day: 'T6', type: 'CHẠY NHẸ', line: '55p · thả lỏng · 14.0 km/h' },
      { id: 'd5', day: 'CN', type: 'CHẠY DÀI', line: '120p · tăng dần tốc độ' },
    ],
  },
];

export function classifyRunnerLevel(avgSpeedKmh) {
  const s = Number(avgSpeedKmh) || 0;
  for (let i = RUNNING_LEVELS.length - 1; i >= 0; i--) {
    if (s >= RUNNING_LEVELS[i].minKmh) return RUNNING_LEVELS[i];
  }
  return RUNNING_LEVELS[0];
}

export function recommendSpeedForProfile({ weightKg, heightCm, levelId, goal = 'health' }) {
  const level = RUNNING_LEVELS.find((l) => l.id === levelId) || RUNNING_LEVELS[1];
  const { bmi, category, jointAdvice } = calculateBMI(weightKg, heightCm);
  let easyKmh = level.defaultEasyKmh;
  let tempoKmh = level.defaultTempoKmh;
  let note = 'Áp dụng quy tắc 80/20: 80% thời gian ở tốc độ nhẹ (có thể nói chuyện cả câu).';

  if (bmi >= 27.5) {
    easyKmh = Math.min(easyKmh, 7.0);
    tempoKmh = Math.min(tempoKmh, 8.2);
    note = `BMI ${bmi} (${category}): ${jointAdvice}`;
  } else if (bmi >= 25) {
    easyKmh = Math.max(6.2, easyKmh - 0.6);
    tempoKmh = Math.max(7.5, tempoKmh - 0.6);
    note = `BMI ${bmi}: ${jointAdvice}`;
  } else if (goal === 'fatloss') {
    note = 'Mục tiêu giảm mỡ: ưu tiên duy trì thời lượng 40–60 phút ở tốc độ Easy để tối đa tổng calo tiêu hao & hồi phục nhanh.';
  } else if (goal === 'speed') {
    tempoKmh = Math.round((tempoKmh + 0.5) * 10) / 10;
    note = 'Mục tiêu tăng tốc: giữ Easy thật nhẹ, thêm 1 buổi biến tốc/ngưỡng có kiểm soát mỗi tuần.';
  } else if (goal === 'endurance') {
    note = 'Mục tiêu sức bền: tăng buổi chạy dài cuối tuần ≤10% mỗi tuần (Gabbett 2016).';
  }

  // Approximate VDOT from easy/tempo profile
  const vdot = Math.round((calculateVDOT(5000, (5 / tempoKmh) * 60) || 34) * 10) / 10;

  return {
    level,
    easyKmh: Math.round(easyKmh * 10) / 10,
    easyPace: paceFromKmh(easyKmh),
    tempoKmh: Math.round(tempoKmh * 10) / 10,
    tempoPace: paceFromKmh(tempoKmh),
    sessionsPerWeek: level.sessionsPerWeek,
    bmi,
    category,
    note,
    vdot,
    zones: getDanielsZones(vdot),
  };
}

// --- 6. Run Goals & Live Pacer ---
export const RUN_GOALS = [
  { id: 'free', label: 'Tự do', type: 'none', target: 0, desc: 'Chạy tự do không giới hạn quãng đường hay thời gian — bấm kết thúc khi bạn muốn.' },
  { id: '3k', label: '3 km', type: 'distance', target: 3000, desc: 'Mục tiêu 3 km (~18–25 phút): hợp người mới xây thói quen hoặc khởi động nhẹ.' },
  { id: '5k', label: '5 km', type: 'distance', target: 5000, desc: 'Mục tiêu 5 km (~25–40 phút): cự ly chuẩn rèn tim mạch & đốt mỡ hiệu quả.' },
  { id: '10k', label: '10 km', type: 'distance', target: 10000, desc: 'Mục tiêu 10 km (~50–75 phút): nâng cao sức bền nền & đốt năng lượng sâu.' },
  { id: '21k', label: '21 km', type: 'distance', target: 21097, desc: 'Bán Marathon 21.1 km: cự ly đường dài, nên mang theo nước & gel năng lượng.' },
  { id: '30m', label: '30 phút', type: 'time', target: 1800_000, desc: 'Chạy theo thời gian 30 phút (không ép km): giữ nhịp thở êm, nói chuyện được.' },
];

export function evaluateRunGoal({
  goalId = 'free',
  pacerMode = 'off',
  distanceM = 0,
  elapsedMs = 0,
  currentSpeedKmh = 0,
  avgSpeedKmh = 0,
  easyKmh = 8.4,
  tempoKmh = 9.8,
} = {}) {
  const goal = RUN_GOALS.find((g) => g.id === goalId) || RUN_GOALS[0];
  let pct = 0;
  let remainingText = '';
  let etaSec = null;

  if (goal.type === 'distance' && goal.target > 0) {
    pct = Math.min(100, Math.round((Math.max(0, distanceM) / goal.target) * 100));
    const remM = Math.max(0, goal.target - distanceM);
    remainingText = remM <= 0 ? 'ĐẠT MỤC TIÊU ✓' : `Còn ${(remM / 1000).toFixed(2)} km`;
    const refKmh = currentSpeedKmh >= 3 ? currentSpeedKmh : avgSpeedKmh;
    if (remM > 0 && refKmh >= 3) {
      etaSec = Math.round((remM / 1000) / (refKmh / 3600));
    }
  } else if (goal.type === 'time' && goal.target > 0) {
    pct = Math.min(100, Math.round((Math.max(0, elapsedMs) / goal.target) * 100));
    const remMs = Math.max(0, goal.target - elapsedMs);
    const remMin = Math.ceil(remMs / 60_000);
    remainingText = remMs <= 0 ? 'ĐẠT MỤC TIÊU ✓' : `Còn ${remMin}p`;
    etaSec = Math.round(remMs / 1000);
  }

  const targetKmh = pacerMode === 'easy' ? Number(easyKmh) || 8.4 : pacerMode === 'tempo' ? Number(tempoKmh) || 9.8 : 0;
  let paceDeltaSec = null;
  let pacerStatus = 'off';
  let pacerLabel = '';

  if (targetKmh > 0) {
    const targetPaceSec = Math.round(3600 / targetKmh);
    const liveKmh = currentSpeedKmh >= 2.5 ? currentSpeedKmh : avgSpeedKmh;
    if (liveKmh < 2.5) {
      pacerStatus = 'wait';
      pacerLabel = `Mục tiêu ${paceFromKmh(targetKmh)}/km`;
    } else {
      const livePaceSec = Math.round(3600 / liveKmh);
      paceDeltaSec = livePaceSec - targetPaceSec; // negative => faster than target
      if (paceDeltaSec <= -5) {
        pacerStatus = 'ahead';
        pacerLabel = `Nhanh ${paceDeltaSec}s/km`;
      } else if (paceDeltaSec >= 8) {
        pacerStatus = 'behind';
        pacerLabel = `Chậm +${paceDeltaSec}s/km`;
      } else {
        pacerStatus = 'on';
        pacerLabel = `Đúng nhịp (${paceDeltaSec >= 0 ? '+' : ''}${paceDeltaSec}s)`;
      }
    }
  }

  return {
    goal,
    active: goal.type !== 'none' || targetKmh > 0,
    hasGoal: goal.type !== 'none',
    pct,
    reachedHalf: goal.type !== 'none' && pct >= 50,
    reachedDone: goal.type !== 'none' && pct >= 100,
    remainingText,
    etaSec,
    targetKmh,
    paceDeltaSec,
    pacerStatus,
    pacerLabel,
  };
}

// --- 7. Three Golden Rules (concise) & Scientific References ---
export const RUNNING_METHODS = [
  { title: 'Quy tắc 80/20', source: 'Seiler 2010', summary: '80% chạy nhẹ nói chuyện được · 20% chạy nhanh hoặc bền nhanh.' },
  { title: 'Nhịp bước (Cadence) +5–10%', source: 'Heiderscheit 2011', summary: 'Bước ngắn & nhanh hơn giúp giảm ~30% lực dội lên khớp gối.' },
  { title: 'Kiểm soát quá tải (ACWR 0.8–1.3)', source: 'Gabbett 2016', summary: 'So sánh tải 7 ngày với 42 ngày; không tăng tổng km quá 10–15%/tuần.' },
];

export const ABBREVIATION_GLOSSARY = [
  { term: 'PACE', meaning: 'Số phút cần để chạy hết 1 km (ví dụ 6:00/km là 6 phút/km).' },
  { term: 'BMI', meaning: 'Chỉ số cân nặng theo chiều cao để xem gầy, chuẩn hay thừa cân.' },
  { term: 'MET', meaning: 'Mức đốt calo gấp bao nhiêu lần lúc ngồi nghỉ yên.' },
  { term: 'VDOT', meaning: 'Điểm sức bền chạy bộ dùng để gợi ý tốc độ tập phù hợp.' },
  { term: 'HIIT', meaning: 'Tập biến tốc cường độ cao: xen kẽ đoạn nhanh và đoạn nghỉ.' },
  { term: 'SPM', meaning: 'Số bước chân mỗi phút khi chạy (cadence).' },
  { term: 'CTL', meaning: 'Nền thể lực tích lũy trung bình trong 42 ngày gần nhất.' },
  { term: 'ATL', meaning: 'Độ mệt mỏi ngắn hạn tích lũy trong 7 ngày gần nhất.' },
  { term: 'TSB', meaning: 'Độ sẵn sàng/phong độ (bằng CTL trừ ATL; dương là khỏe).' },
  { term: 'ACWR', meaning: 'Tỷ lệ tải 7 ngày chia 42 ngày; 0.8–1.3 là an toàn nhất.' },
  { term: 'Eddington (E)', meaning: 'Độ đều: E5 nghĩa là có ít nhất 5 ngày chạy từ 5 km trở lên.' },
  { term: 'PR', meaning: 'Kỷ lục cá nhân tốt nhất bạn từng đạt được.' },
  { term: 'TSS', meaning: 'Điểm tải tập luyện đo độ nặng của từng buổi chạy.' },
  { term: 'RPE', meaning: 'Thang tự đánh giá độ mệt buổi tập từ 1 (rất nhẹ) đến 10 (kiệt sức).' },
  { term: 'GAP', meaning: 'Tốc độ quy đổi sang đường bằng khi bạn chạy leo hoặc xuống dốc.' },
  { term: 'Tempo / Nhịp', meaning: 'Chạy bền nhanh vừa sức; ở Gym là nhịp hạ-giữ-đẩy tính bằng giây.' },
  { term: '1RM', meaning: 'Mức tạ tối đa chỉ nâng được đúng 1 lần.' },
  { term: 'GPX / TCX / CSV', meaning: 'Định dạng xuất file: GPX/TCX cho đồng hồ GPS, CSV mở bằng Excel.' },
];

export const SCIENTIFIC_REFERENCES = [
  { authors: 'ACSM', year: '2021', title: "ACSM's Guidelines for Exercise Testing and Prescription (11th ed.) — Running & Walking VO2 Equations.", venue: 'Wolters Kluwer' },
  { authors: 'Herrmann, S. D. et al.', year: '2024', title: '2024 Adult Compendium of Physical Activities: A third update of the energy costs of human activities.', venue: 'J Sport Health Sci' },
  { authors: 'Mifflin, M. D. et al.', year: '1990', title: 'A new predictive equation for resting energy expenditure in healthy individuals.', venue: 'Am J Clin Nutr' },
  { authors: 'Daniels, J. & Gilbert, J.', year: '1979', title: 'Oxygen Power: Performance Tables for Distance Runners (VDOT Model).', venue: 'Arizona State Univ.' },
  { authors: 'Banister, E. W. et al.', year: '1975', title: 'A systems model of training for athletic performance (Fitness-Fatigue CTL/ATL/TSB).', venue: 'Aust J Sports Med' },
  { authors: 'Seiler, S.', year: '2010', title: 'What is best practice for training intensity and duration distribution in endurance athletes?', venue: 'Int J Sports Physiol Perform' },
  { authors: 'Heiderscheit, B. C. et al.', year: '2011', title: 'Effects of step rate manipulation on joint mechanics during running.', venue: 'Med Sci Sports Exerc' },
  { authors: 'Gabbett, T. J.', year: '2016', title: 'The training-injury prevention paradox: should athletes be training smarter and harder?', venue: 'Br J Sports Med' },
  { authors: 'Minetti, A. E. et al.', year: '2002', title: 'Energy cost of walking and running at extreme uphill and downhill slopes.', venue: 'J Appl Physiol 93(3):1039–1046' },
  { authors: 'Alduchov, O. A. & Eskridge, R. E.', year: '1996', title: 'Improved Magnus Form Approximation of Saturation Vapor Pressure (17.625 / 243.04).', venue: 'J Appl Meteorol 35(4):601–609' },
  { authors: 'Ely, M. R. et al.', year: '2007', title: 'Impact of Weather on Marathon-Running Performance.', venue: 'Med Sci Sports Exerc 39(3):487–493' },
  { authors: 'Sawka, M. N. et al. (ACSM)', year: '2007', title: 'Exercise and Fluid Replacement (ACSM Position Stand: 400–800 mL/h, 500–700 mg Na/L).', venue: 'Med Sci Sports Exerc 39(2):377–390' },
  { authors: 'Jeukendrup, A.', year: '2014', title: 'A Step Towards Personalized Sports Nutrition: Carbohydrate Intake During Exercise (30/60/90 g/h).', venue: 'Sports Med 44(S1):25–33' },
  { authors: 'Kalman, R. E.', year: '1960', title: 'A New Approach to Linear Filtering and Prediction Problems (GPS smoothing foundation).', venue: 'J Basic Eng 82(1):35–45' },
  { authors: 'Borg, G.', year: '1998', title: "Borg's Perceived Exertion and Pain Scales (RPE 1–10).", venue: 'Human Kinetics' },
  { authors: 'Balsalobre-Fernández, C. et al.', year: '2016', title: 'Effects of Strength Training on Running Economy in Highly Trained Runners: A Systematic Review With Meta-Analysis.', venue: 'J Strength Cond Res 30(8):2361–2368' },
  { authors: 'Blagrove, R. C., Howatson, G. & Hayes, P. R.', year: '2018', title: 'Effects of Strength Training on the Physiological Determinants of Middle- and Long-Distance Running Performance.', venue: 'Sports Med 48(5):1117–1149' },
  { authors: 'Lauersen, J. B. et al.', year: '2014', title: 'The effectiveness of exercise interventions to prevent sports injuries: a systematic review and meta-analysis.', venue: 'Br J Sports Med 48(11):871–877' },
  { authors: 'Schoenfeld, B. J., Ogborn, D. & Krieger, J. W.', year: '2017', title: 'Dose-response relationship between weekly resistance training volume and increases in muscle mass (10+ sets/week).', venue: 'J Sports Sci 35(11):1073–1082 · DOI: 10.1080/02640414.2016.1210197' },
  { authors: 'ACSM Position Stand', year: '2009', title: 'Progression Models in Resistance Training for Healthy Adults (6–12 reps, progressive overload).', venue: 'Med Sci Sports Exerc 41(3):687–708 · DOI: 10.1249/MSS.0b013e3181915670' },
  { authors: 'Morton, R. W., Phillips, S. M. et al.', year: '2018', title: 'Protein supplementation on resistance training-induced gains in muscle mass and strength (breakpoint ~1.62 g/kg/day).', venue: 'Br J Sports Med 52(6):376–384 · DOI: 10.1136/bjsports-2017-097608' },
  { authors: 'Grgic, J., Schoenfeld, B. J. et al.', year: '2018', title: 'Effects of Rest Interval Duration in Resistance Training on Measures of Muscular Strength: A Systematic Review.', venue: 'Sports Med 48(1):137–151 · DOI: 10.1007/s40279-017-0788-x' },
  { authors: 'Schoenfeld, B. J., Ogborn, D. & Krieger, J. W.', year: '2016', title: 'Effects of Resistance Training Frequency on Measures of Muscle Hypertrophy: A Systematic Review and Meta-Analysis.', venue: 'Sports Med 46(11):1689–1697 · DOI: 10.1007/s40279-016-0543-8' },
  { authors: 'Tanaka, H., Monahan, K. D. & Seals, D. R.', year: '2001', title: 'Age-predicted maximal heart rate revisited (HRmax = 208 − 0.7 × age).', venue: 'J Am Coll Cardiol 37(1):153–156 · DOI: 10.1016/S0735-1097(00)01054-8' },
  { authors: 'Behm, D. G. et al.', year: '2016', title: 'Acute effects of muscle stretching on physical performance, range of motion, and injury incidence.', venue: 'Appl Physiol Nutr Metab 41(1):1–11 · DOI: 10.1139/apnm-2015-0235' },
  { authors: 'Jäger, R., Kerksick, C. M. et al. (ISSN)', year: '2017', title: 'International Society of Sports Nutrition Position Stand: protein and exercise.', venue: 'J Int Soc Sports Nutr 14:20 · DOI: 10.1186/s12970-017-0177-8' },
  { authors: 'Brzycki, M.', year: '1993', title: 'Strength Testing—Predicting a One-Rep Max from Reps-to-Fatigue.', venue: 'J Phys Educ Recreat Dance 64(1):88–90 · DOI: 10.1080/07303084.1993.10606684' },
  { authors: 'Paziewski, J., Sieradzki, R. & Baryla, R.', year: '2019', title: 'Signal characterization and assessment of code GNSS positioning with low-power consumption smartphones.', venue: 'GPS Solutions 23:98 · DOI: 10.1007/s10291-019-0892-5' },
  { authors: 'Newson, P. & Krumm, J.', year: '2009', title: 'Hidden Markov Map Matching Through Noise and Sparseness.', venue: 'Proc. ACM SIGSPATIAL 2009 · DOI: 10.1145/1653771.1653818' },
  { authors: 'Ranacher, P., Brunauer, R., Trutschnig, W., Van der Spek, S. & Reich, S.', year: '2016', title: 'Why GPS makes distances bigger than they are.', venue: 'Int J Geogr Inf Sci 30(2):316–333 · DOI: 10.1080/13658816.2015.1086924' },
  { authors: 'Haugen, M. E. et al.', year: '2023', title: 'Effect of free-weight vs. machine-based strength training on maximal strength, hypertrophy and jump performance — a systematic review and meta-analysis.', venue: 'BMC Sports Sci Med Rehabil 15:103 · DOI: 10.1186/s13102-023-00713-4' },
  { authors: 'Maeo, S. et al.', year: '2021', title: 'Greater Hamstrings Muscle Hypertrophy but Similar Damage Protection after Training at Long versus Short Muscle Lengths (Seated vs Lying Leg Curl).', venue: 'Med Sci Sports Exerc 53(4):825–837 · DOI: 10.1249/MSS.0000000000002523' },
  { authors: 'Maeo, S. et al.', year: '2023', title: 'Triceps brachii hypertrophy is substantially greater after elbow extension training performed in the overhead versus neutral arm position.', venue: 'Eur J Sport Sci 23(7):1240–1250 · DOI: 10.1080/17461391.2022.2100279' },
  { authors: 'Llanos-Lagos, C. et al.', year: '2024', title: 'Effect of Strength Training Programs in Middle- and Long-Distance Runners Economy at Different Running Speeds: A Systematic Review with Meta-Analysis.', venue: 'Sports Med 54(4):895–932 · DOI: 10.1007/s40279-023-01978-y' },
];

// --- 8. Banister (1975) CTL/ATL/TSB & Gabbett (2016) ACWR ---
export function calculateRunTSS({ durationMs, distanceM, thresholdSpeedKmh = 11.5 }) {
  const durSec = Math.max(0, (Number(durationMs) || 0) / 1000);
  if (durSec < 30) return 0;
  const avgKmh = (Number(distanceM) || 0) / 1000 / (durSec / 3600);
  const thr = Math.max(6.0, Number(thresholdSpeedKmh) || 11.5);
  const intensityFactor = Math.max(0.35, Math.min(1.35, avgKmh / thr));
  return Math.round((durSec / 3600) * intensityFactor * intensityFactor * 100);
}

export function computeFitnessFatigue(runs = [], thresholdSpeedKmh = 11.5, nowMs = Date.now()) {
  const dayMs = 86400_000;
  const toDayKey = (ms) => {
    const d = new Date(ms);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  // Aggregate daily rTSS load
  const dailyLoad = new Map();
  let bestVdot = null;
  for (const r of runs) {
    const tss =
      typeof r.rTSS === 'number' && r.rTSS > 0
        ? r.rTSS
        : calculateRunTSS({ durationMs: r.durationMs, distanceM: r.distanceM, thresholdSpeedKmh });
    const k = toDayKey(r.startedAt || nowMs);
    dailyLoad.set(k, (dailyLoad.get(k) || 0) + tss);

    if (r.distanceM >= 1500 && r.durationMs >= 300_000) {
      const v = calculateVDOT(r.distanceM, r.durationMs / 60_000);
      if (v && (!bestVdot || v > bestVdot)) bestVdot = v;
    }
  }

  // EWMA over last 120 days using Banister decay constants (tau_ctl=42, tau_atl=7)
  const kCtl = 1 - Math.exp(-1 / 42);
  const kAtl = 1 - Math.exp(-1 / 7);
  let ctl = 0;
  let atl = 0;
  const series = [];

  const todayStart = new Date(nowMs);
  todayStart.setHours(12, 0, 0, 0);

  for (let offset = 119; offset >= 0; offset--) {
    const dMs = todayStart.getTime() - offset * dayMs;
    const key = toDayKey(dMs);
    const load = dailyLoad.get(key) || 0;
    ctl = ctl + kCtl * (load - ctl);
    atl = atl + kAtl * (load - atl);
    const tsb = ctl - atl;
    if (offset < 28) {
      const d = new Date(dMs);
      series.push({
        label: `${d.getDate()}/${d.getMonth() + 1}`,
        load: Math.round(load),
        ctl: Math.round(ctl * 10) / 10,
        atl: Math.round(atl * 10) / 10,
        tsb: Math.round(tsb * 10) / 10,
      });
    }
  }

  const finalCtl = Math.round(ctl * 10) / 10;
  const finalAtl = Math.round(atl * 10) / 10;
  const finalTsb = Math.round((ctl - atl) * 10) / 10;
  const acwr = finalCtl < 1 && finalAtl < 1 ? 0 : Math.round((finalAtl / Math.max(finalCtl, 5)) * 100) / 100;

  let status = 'Chưa đủ dữ liệu';
  let statusKey = 'muted';
  let advice = 'Ghi nhận ít nhất 1 buổi chạy (hoặc bấm Nạp mẫu 42 ngày) để phân tích thể lực & mệt mỏi.';
  if (runs.length > 0) {
    if (acwr < 0.8) {
      status = 'Tải thấp · Sẵn sàng tăng nhẹ';
      statusKey = 'info';
      advice = 'Cơ thể đang hồi phục tốt. Có thể tăng dần quãng đường hoặc thêm 1 buổi Tempo nhẹ.';
    } else if (acwr <= 1.3) {
      status = 'Tối ưu (Sweet Spot)';
      statusKey = 'ok';
      advice = 'ACWR nằm trong vùng an toàn 0.8–1.3 (Gabbett 2016). Duy trì nhịp tập hiện tại để tăng thể lực bền vững.';
    } else if (acwr <= 1.5) {
      status = 'Cảnh báo mỏi tăng cao';
      statusKey = 'warn';
      advice = 'Tải tuần này đang cao hơn nền thể lực. Giảm tốc độ các buổi Easy và ngủ đủ 7–8 tiếng.';
    } else {
      status = 'Nguy cơ quá tải / chấn thương';
      statusKey = 'danger';
      advice = 'ACWR > 1.5: Nên nghỉ 1–2 ngày hoặc chỉ chạy hồi phục thật chậm để gân khớp phục hồi.';
    }
  }

  // Weekly km (last 6 weeks)
  const weeklyKm = [];
  for (let w = 5; w >= 0; w--) {
    const startMs = todayStart.getTime() - (w * 7 + 6) * dayMs - 43200_000;
    const endMs = todayStart.getTime() - w * 7 * dayMs + 43200_000;
    const km = runs
      .filter((r) => r.startedAt >= startMs && r.startedAt <= endMs)
      .reduce((s, r) => s + (r.distanceM || 0) / 1000, 0);
    weeklyKm.push({
      label: w === 0 ? 'Tuần này' : `-${w}T`,
      km: Math.round(km * 100) / 100,
    });
  }

  return {
    ctl: finalCtl,
    atl: finalAtl,
    tsb: finalTsb,
    acwr,
    status,
    statusKey,
    advice,
    bestVdot: bestVdot || 35,
    predictions: predictRaceTimes(bestVdot || 35),
    series28d: series,
    weeklyKm,
  };
}

// --- 9. Segment-by-Segment Comparison (1 km splits) ---
function extractSplits(run) {
  if (!run) return [];
  if (Array.isArray(run.splits) && run.splits.length > 0) {
    return run.splits.map((s) => {
      const splitSec = s.splitSec || s.paceSec || (s.elapsedMs ? s.elapsedMs / 1000 : 0);
      const speedKmh = s.speedKmh || (splitSec > 0 ? 3600 / splitSec : 0);
      return {
        km: s.km,
        splitSec: Math.round(splitSec),
        pace: paceFromKmh(speedKmh),
        speedKmh: Math.round(speedKmh * 10) / 10,
      };
    });
  }
  // Fallback: synthesize 1 km split from average speed if older run lacked splits
  const fullKm = Math.floor((run.distanceM || 0) / 1000);
  const avgKmh = run.avgSpeedKmh || 0;
  if (fullKm <= 0 || avgKmh <= 0) return [];
  const secPerKm = Math.round(3600 / avgKmh);
  return Array.from({ length: fullKm }, (_, i) => ({
    km: i + 1,
    splitSec: secPerKm,
    pace: paceFromKmh(avgKmh),
    speedKmh: Math.round(avgKmh * 10) / 10,
  }));
}

export function compareRunSegments(runA, runB) {
  const splitsA = extractSplits(runA);
  const splitsB = extractSplits(runB);
  const maxKm = Math.max(splitsA.length, splitsB.length);
  const rows = [];
  let fastestA = null;
  let slowestA = null;

  for (let km = 1; km <= maxKm; km++) {
    const a = splitsA.find((s) => s.km === km) || null;
    const b = splitsB.find((s) => s.km === km) || null;
    if (a) {
      if (!fastestA || a.splitSec < fastestA.splitSec) fastestA = a;
      if (!slowestA || a.splitSec > slowestA.splitSec) slowestA = a;
    }
    const deltaSec = a && b ? a.splitSec - b.splitSec : null; // negative => A is faster than B
    rows.push({ km, a, b, deltaSec });
  }

  let pacingStyle = 'Chưa đủ đoạn 1 km';
  if (splitsA.length >= 2) {
    const mid = Math.floor(splitsA.length / 2);
    const firstAvg = splitsA.slice(0, mid).reduce((s, x) => s + x.splitSec, 0) / mid;
    const secondAvg = splitsA.slice(mid).reduce((s, x) => s + x.splitSec, 0) / (splitsA.length - mid);
    const diff = secondAvg - firstAvg;
    if (diff < -5) pacingStyle = 'Tăng tốc cuối buổi (Negative Split — rất tốt)';
    else if (diff <= 5) pacingStyle = 'Giữ đều tốc độ (Even Split)';
    else pacingStyle = 'Xuống sức nửa sau (Positive Split)';
  }

  return {
    rows,
    fastestA,
    slowestA,
    pacingStyle,
    deltaTotalSpeedKmh:
      runA && runB ? Math.round(((runA.avgSpeedKmh || 0) - (runB.avgSpeedKmh || 0)) * 10) / 10 : null,
  };
}

// --- 10. Personal Records (PRs) ---
export function computePersonalRecords(runs = []) {
  if (!Array.isArray(runs) || runs.length === 0) {
    return {
      longestDistM: 0,
      fastestAvgKmh: 0,
      bestKmSec: null,
      bestKmPace: '--:--',
      maxCalories: 0,
      totalRuns: 0,
    };
  }
  let longestDistM = 0;
  let fastestAvgKmh = 0;
  let bestKmSec = null;
  let maxCalories = 0;

  for (const r of runs) {
    if ((r.distanceM || 0) > longestDistM) longestDistM = r.distanceM;
    if ((r.distanceM || 0) >= 500 && (r.avgSpeedKmh || 0) > fastestAvgKmh && (r.avgSpeedKmh || 0) <= 40) {
      fastestAvgKmh = r.avgSpeedKmh;
    }
    if ((r.caloriesGross || 0) > maxCalories) maxCalories = r.caloriesGross;
    if (Array.isArray(r.splits)) {
      for (const s of r.splits) {
        const sec = s.splitSec || s.paceSec || 0;
        if (sec >= 120 && sec <= 1200 && (bestKmSec === null || sec < bestKmSec)) {
          bestKmSec = Math.round(sec);
        }
      }
    }
  }

  return {
    longestDistM: Math.round(longestDistM),
    fastestAvgKmh: Math.round(fastestAvgKmh * 10) / 10,
    bestKmSec,
    bestKmPace: bestKmSec ? paceFromKmh(3600 / bestKmSec) : '--:--',
    maxCalories: Math.round(maxCalories),
    totalRuns: runs.length,
  };
}

// --- 11. Curated Open-Source GitHub Inspiration (Reimplemented cleanly in vanilla ESM) ---
export const GITHUB_OPEN_SOURCE_REFS = [
  { repo: 'yihong0618/running_page', feature: 'Lưới nhiệt hoạt động 16 tuần & bản đồ nhiệt toàn bộ tuyến chạy' },
  { repo: 'robiningelbrecht/statistics-for-strava', feature: 'Chỉ số Eddington (E), chuỗi ngày (Streak) & Best Efforts' },
  { repo: 'jonasoreland/runnerup', feature: 'Huấn luyện biến tốc (Interval Coach) kèm giọng đọc & rung' },
  { repo: 'OpenTracksApp/OpenTracks', feature: 'Riêng tư 100% offline, không theo dõi, lọc GPS Kalman 2D' },
  { repo: 'Spettacolo83/RunningBeat', feature: 'Máy đếm nhịp bước chân (Cadence Metronome) Web Audio' },
  { repo: 'farazzaidi97/ghost-runner', feature: 'Đua Ghost ảo trực tiếp trên bản đồ & chênh lệch mét/giây' },
  { repo: 'LetsLearntocodeforfun/Apollo-Running', feature: 'Tính nóng ẩm, bù nước, carb & số gói gel theo buổi chạy' },
  { repo: 'GoldenCheetah/GoldenCheetah', feature: 'Độ cao (deadband 3m) & Grade-Adjusted Pace (Minetti 2002)' },
  { repo: 'SedlarDavid/gpxr', feature: 'Xử lý độ cao GPX <ele> & xuất định dạng Garmin TCX / CSV' },
  { repo: 'wger-project/wger', feature: 'Cấu trúc giáo án Gym, theo dõi hiệp/lần & chế độ tập (Gym Mode)' },
  { repo: 'yuhonas/free-exercise-db', feature: 'Danh mục bài tập sức mạnh, nhóm cơ chính/phụ & hướng dẫn form' },
  { repo: 'd4nieldev/MuscleMap', feature: 'Bản đồ cơ giải phẫu tương tác mặt trước/sau & theo dõi nhóm cơ tập' },
  { repo: 'founden-bot/muscle-map', feature: 'Sơ đồ giải phẫu cơ thể vector chia nhóm cơ chính/phụ' },
  { repo: 'HichamELBSI/react-native-body-highlighter', feature: 'Hệ màu tô sáng cơ chính (#ff2a3c) và cơ phụ (#c6ff00)' },
  { repo: 'DuarteSantos8/openGym', feature: 'Giao diện tập Gym kèm mô phỏng động tác & bộ đếm nghỉ hiệp' },
  { repo: 'alexpcosta/opengym', feature: 'Nhật ký tập Gym PWA, quản lý hiệp/tạ & bản đồ nhiệt cơ' },
  { repo: 'skulptapp/skulpt', feature: 'Theo dõi hiệp tập offline-first, bộ đếm nghỉ tự động & 1RM' },
  { repo: 'InlitX/GymMane', feature: 'Bảng ghi hiệp tạ chuẩn Hevy/Strong kèm sơ đồ nhóm cơ' },
  { repo: 'jannis3005/FitoTrack', feature: 'App chạy bộ Android mã nguồn mở 100% offline có bản đồ tích hợp' },
  { repo: 'capacitor-community/background-geolocation', feature: 'Mô hình dịch vụ nền GPS Android giữ kết nối vệ tinh khi khóa màn hình' },
];

// --- 12. Structured Interval Coach (inspired by RunnerUp) ---
export const INTERVAL_WORKOUTS = [
  {
    id: 'hiit_1m',
    label: 'Biến tốc 5×1p',
    rounds: 5,
    mode: 'time',
    workTarget: 60_000,
    restTarget: 60_000,
    desc: 'HIIT (biến tốc cường độ cao): lặp 5 vòng gồm 1 phút chạy nhanh + 1 phút đi bộ/chạy rất nhẹ để tăng sức bền tim phổi (tổng 9 phút).',
  },
  {
    id: 'int_400',
    label: '400m×6 vòng',
    rounds: 6,
    mode: 'distance',
    workTarget: 400,
    restTarget: 200,
    desc: 'Chạy 400 mét nhanh rồi đi bộ 200 mét thả lỏng, lặp lại 6 vòng để rèn tốc độ và guồng chân đều (tổng 3.4 km).',
  },
  {
    id: 'rw_3_1',
    label: 'Chạy 3p/Đi 1p',
    rounds: 5,
    mode: 'time',
    workTarget: 180_000,
    restTarget: 60_000,
    desc: 'Dành cho người mới: chạy nhẹ 3 phút xen kẽ đi bộ 1 phút, lặp 5 vòng giúp tim & khớp gối thích nghi êm (tổng 19 phút).',
  },
];

export function evaluateIntervalProgress(workoutId, elapsedMs = 0, distanceM = 0) {
  const workout = INTERVAL_WORKOUTS.find((w) => w.id === workoutId) || null;
  if (!workout) {
    return {
      active: false,
      workout: null,
      phase: 'off',
      round: 0,
      totalRounds: 0,
      remaining: 0,
      pct: 0,
      phaseKey: null,
    };
  }
  const progressVal = workout.mode === 'distance' ? Math.max(0, Number(distanceM) || 0) : Math.max(0, Number(elapsedMs) || 0);
  const cycle = workout.workTarget + workout.restTarget;
  const totalTarget = workout.rounds * workout.workTarget + (workout.rounds - 1) * workout.restTarget;

  if (progressVal >= totalTarget) {
    return {
      active: true,
      workout,
      phase: 'done',
      round: workout.rounds,
      totalRounds: workout.rounds,
      remaining: 0,
      pct: 100,
      phaseKey: 'done',
    };
  }

  const roundIdx = Math.min(workout.rounds - 1, Math.floor(progressVal / cycle));
  const inCycle = progressVal - roundIdx * cycle;
  let phase = 'work';
  let remaining = workout.workTarget - inCycle;
  if (inCycle >= workout.workTarget) {
    phase = 'rest';
    remaining = cycle - inCycle;
  }

  return {
    active: true,
    workout,
    phase,
    round: roundIdx + 1,
    totalRounds: workout.rounds,
    remaining: Math.max(0, Math.round(remaining)),
    pct: Math.min(100, Math.round((progressVal / totalTarget) * 100)),
    phaseKey: `r${roundIdx + 1}_${phase}`,
  };
}

// --- 13. Activity Heatmap (16 weeks), Streaks & Eddington Number ---
export function computeActivityStats(runs = [], nowMs = Date.now(), weeks = 16) {
  const dayMs = 86400_000;
  const toLocalNoon = (ms) => {
    const d = new Date(ms);
    d.setHours(12, 0, 0, 0);
    return d;
  };
  const toKey = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const toDayNum = (d) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / dayMs);

  const kmByKey = new Map();
  const activeDayNums = new Set();
  for (const r of Array.isArray(runs) ? runs : []) {
    const km = Math.max(0, (Number(r?.distanceM) || 0) / 1000);
    if (km <= 0) continue;
    const d = toLocalNoon(r?.startedAt || nowMs);
    const key = toKey(d);
    kmByKey.set(key, (kmByKey.get(key) || 0) + km);
    activeDayNums.add(toDayNum(d));
  }

  // Eddington Number: largest integer E such that >= E days have >= E km
  const dailyKmsDesc = Array.from(kmByKey.values()).sort((a, b) => b - a);
  let eddingtonKm = 0;
  for (let i = 0; i < dailyKmsDesc.length; i++) {
    if (dailyKmsDesc[i] >= i + 1) eddingtonKm = i + 1;
    else break;
  }
  const nextTarget = eddingtonKm + 1;
  const daysAtNext = dailyKmsDesc.filter((k) => k >= nextTarget).length;
  const nextTargetDaysNeeded = Math.max(1, nextTarget - daysAtNext);

  // Streaks (using integer UTC calendar days to remain DST-safe)
  const sortedDays = Array.from(activeDayNums).sort((a, b) => a - b);
  let longestStreak = 0;
  let runLen = 0;
  for (let i = 0; i < sortedDays.length; i++) {
    if (i === 0 || sortedDays[i] === sortedDays[i - 1] + 1) runLen++;
    else runLen = 1;
    if (runLen > longestStreak) longestStreak = runLen;
  }

  const today = toLocalNoon(nowMs);
  const todayNum = toDayNum(today);
  let currentStreak = 0;
  let cursor = activeDayNums.has(todayNum) ? todayNum : activeDayNums.has(todayNum - 1) ? todayNum - 1 : null;
  while (cursor !== null && activeDayNums.has(cursor)) {
    currentStreak++;
    cursor--;
  }

  // 16-week grid aligned Monday (row 0) -> Sunday (row 6)
  const safeWeeks = Math.max(4, Math.min(52, Math.floor(Number(weeks) || 16)));
  const monIndex = (today.getDay() + 6) % 7; // 0=Mon..6=Sun
  const endDate = new Date(today.getTime());
  endDate.setDate(endDate.getDate() + (6 - monIndex));
  const totalCells = safeWeeks * 7;
  const startDate = new Date(endDate.getTime());
  startDate.setDate(startDate.getDate() - (totalCells - 1));

  const cells = [];
  let activeDays = 0;
  let totalKmWindow = 0;
  for (let i = 0; i < totalCells; i++) {
    const d = new Date(startDate.getTime());
    d.setDate(startDate.getDate() + i);
    const dNum = toDayNum(d);
    const key = toKey(d);
    const isFuture = dNum > todayNum;
    const km = isFuture ? 0 : Math.round((kmByKey.get(key) || 0) * 100) / 100;
    let level = 0;
    if (!isFuture && km > 0) {
      activeDays++;
      totalKmWindow += km;
      level = km < 3 ? 1 : km < 6 ? 2 : km < 10 ? 3 : 4;
    }
    cells.push({ key, km, level, isFuture });
  }

  return {
    weeks: safeWeeks,
    cells,
    activeDays,
    totalKmWindow: Math.round(totalKmWindow * 100) / 100,
    currentStreak,
    longestStreak,
    eddingtonKm,
    nextTarget,
    nextTargetDaysNeeded,
  };
}

// Local Haversine helper (keeps science.js standalone with zero circular imports)
function geoDistM(lat1, lng1, lat2, lng2) {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLng = (lng2 - lng1) * rad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371008.8 * Math.asin(Math.min(1, Math.sqrt(a)));
}

// --- 14. Minetti (2002) Grade-Adjusted Pace & Hysteresis Elevation ---
export function calculateGradeAdjustedPace(speedKmh, grade = 0) {
  const i = Math.max(-0.35, Math.min(0.35, Number(grade) || 0));
  const cost = (x) => 155.4 * x ** 5 - 30.4 * x ** 4 - 43.3 * x ** 3 + 46.3 * x ** 2 + 19.5 * x + 3.6;
  const costRatio = Math.max(0.55, Math.min(2.6, cost(i) / 3.6));
  const gapKmh = Math.round(Math.max(0, Number(speedKmh) || 0) * costRatio * 10) / 10;
  return {
    gapKmh,
    gapPace: paceFromKmh(gapKmh),
    costRatio: Math.round(costRatio * 1000) / 1000,
  };
}

export function computeElevationStats(points = []) {
  const eles = [];
  for (const p of Array.isArray(points) ? points : []) {
    const e = Array.isArray(p) ? p[4] : p?.ele;
    if (Number.isFinite(e)) eles.push(Number(e));
  }
  if (eles.length < 2) {
    return { hasElevation: false, ascentM: 0, descentM: 0, minEleM: null, maxEleM: null };
  }
  const deadband = 3.0;
  let anchor = eles[0];
  let ascentM = 0;
  let descentM = 0;
  let minEle = eles[0];
  let maxEle = eles[0];
  for (let i = 1; i < eles.length; i++) {
    const e = eles[i];
    if (e < minEle) minEle = e;
    if (e > maxEle) maxEle = e;
    if (e - anchor >= deadband) {
      ascentM += e - anchor;
      anchor = e;
    } else if (anchor - e >= deadband) {
      descentM += anchor - e;
      anchor = e;
    }
  }
  return {
    hasElevation: true,
    ascentM: Math.round(ascentM),
    descentM: Math.round(descentM),
    minEleM: Math.round(minEle),
    maxEleM: Math.round(maxEle),
  };
}

// --- 15. Heat/Humidity Pace Adjustment (Magnus Dew Point) & Fueling Calculator ---
export function calculateHeatAndFueling({
  tempC = 31,
  humidityPct = 78,
  baseSpeedKmh = 9.5,
  distanceKm = 10,
  weightKg = 65,
} = {}) {
  const T = Math.max(-5, Math.min(48, Number(tempC) || 31));
  const RH = Math.max(10, Math.min(100, Number(humidityPct) || 78));
  const spd = Math.max(3, Math.min(24, Number(baseSpeedKmh) || 9.5));
  const dist = Math.max(0.5, Math.min(100, Number(distanceKm) || 10));
  const w = Math.max(30, Math.min(180, Number(weightKg) || 65));

  const a = 17.625;
  const b = 243.04;
  const gamma = Math.log(RH / 100) + (a * T) / (b + T);
  const dewPointC = (b * gamma) / (a - gamma);
  const heatSumF = (T * 9) / 5 + 32 + ((dewPointC * 9) / 5 + 32);

  let slowdownPct = 0;
  if (heatSumF > 160) slowdownPct = 10.0;
  else if (heatSumF > 150) slowdownPct = 8.0;
  else if (heatSumF > 140) slowdownPct = 6.0;
  else if (heatSumF > 130) slowdownPct = 4.0;
  else if (heatSumF > 120) slowdownPct = 2.5;
  else if (heatSumF > 110) slowdownPct = 1.5;
  else if (heatSumF > 100) slowdownPct = 0.5;

  const adjustedSpeedKmh = Math.round((spd / (1 + slowdownPct / 100)) * 10) / 10;
  const adjustedPace = paceFromKmh(adjustedSpeedKmh);
  const riskLevel = slowdownPct === 0 ? 'Mát' : slowdownPct <= 2.5 ? 'Ấm' : slowdownPct <= 6 ? 'Nóng' : 'Rất nóng';

  const durationHr = dist / Math.max(3, adjustedSpeedKmh);
  // ACSM Position Stand (Sawka et al., 2007): 400–800 mL/h fluid, 500–700 mg Na/L (midpoint 600 mg/L)
  const waterMlPerHr = Math.round(Math.min(800, Math.max(400, 400 + (w - 50) * 3.5 + slowdownPct * 28)));
  const totalWaterMl = Math.round(waterMlPerHr * durationHr);
  // Jeukendrup (2014) Sports Medicine: <45m -> 0, 45m–2h -> 30 g/h, 2–2.5h -> 60 g/h, >2.5h -> 90 g/h
  const carbsGPerHr = durationHr < 0.75 ? 0 : durationHr <= 2.0 ? 30 : durationHr <= 2.5 ? 60 : 90;
  const totalCarbsG = Math.round(carbsGPerHr * durationHr);
  const gelsCount = totalCarbsG > 0 ? Math.max(1, Math.round(totalCarbsG / 25)) : 0;
  const sodiumMgPerHr = Math.round((waterMlPerHr / 1000) * 600);

  return {
    tempC: T,
    humidityPct: RH,
    dewPointC: Math.round(dewPointC * 10) / 10,
    heatSumF: Math.round(heatSumF),
    slowdownPct,
    adjustedSpeedKmh,
    adjustedPace,
    riskLevel,
    durationMin: Math.round(durationHr * 60),
    waterMlPerHr,
    totalWaterMl,
    carbsGPerHr,
    totalCarbsG,
    gelsCount,
    sodiumMgPerHr,
  };
}

// --- 16. Live Ghost Racer (inspired by ghost-runner) ---
export function evaluateGhostRace(ghostRun, elapsedMs = 0, currentDistM = 0) {
  if (!ghostRun || !(ghostRun.distanceM > 0) || !(ghostRun.durationMs > 0)) {
    return { active: false };
  }
  const tSec = Math.max(0, (Number(elapsedMs) || 0) / 1000);
  const totalSec = Math.max(1, ghostRun.durationMs / 1000);
  const pts = Array.isArray(ghostRun.points) ? ghostRun.points : [];

  let ghostDistM = 0;
  let lat = null;
  let lng = null;
  let finished = false;

  if (pts.length >= 2) {
    const cum = [0];
    const times = [Array.isArray(pts[0]) ? Number(pts[0][2]) || 0 : 0];
    for (let i = 1; i < pts.length; i++) {
      const p0 = pts[i - 1];
      const p1 = pts[i];
      const lat0 = Array.isArray(p0) ? p0[0] : p0.lat;
      const lng0 = Array.isArray(p0) ? p0[1] : p0.lng;
      const lat1 = Array.isArray(p1) ? p1[0] : p1.lat;
      const lng1 = Array.isArray(p1) ? p1[1] : p1.lng;
      cum.push(cum[i - 1] + geoDistM(lat0, lng0, lat1, lng1));
      times.push(Array.isArray(p1) ? Number(p1[2]) || 0 : (i / (pts.length - 1)) * totalSec);
    }
    const lastIdx = pts.length - 1;
    const lastT = times[lastIdx] > 0 ? times[lastIdx] : totalSec;
    if (tSec >= lastT) {
      finished = true;
      ghostDistM = cum[lastIdx] || ghostRun.distanceM;
      lat = Array.isArray(pts[lastIdx]) ? pts[lastIdx][0] : pts[lastIdx].lat;
      lng = Array.isArray(pts[lastIdx]) ? pts[lastIdx][1] : pts[lastIdx].lng;
    } else {
      for (let i = 1; i < pts.length; i++) {
        if (tSec <= times[i] || i === lastIdx) {
          const dt = Math.max(0.001, times[i] - times[i - 1]);
          const f = Math.max(0, Math.min(1, (tSec - times[i - 1]) / dt));
          const p0 = pts[i - 1];
          const p1 = pts[i];
          const lat0 = Array.isArray(p0) ? p0[0] : p0.lat;
          const lng0 = Array.isArray(p0) ? p0[1] : p0.lng;
          const lat1 = Array.isArray(p1) ? p1[0] : p1.lat;
          const lng1 = Array.isArray(p1) ? p1[1] : p1.lng;
          lat = lat0 + (lat1 - lat0) * f;
          lng = lng0 + (lng1 - lng0) * f;
          ghostDistM = cum[i - 1] + (cum[i] - cum[i - 1]) * f;
          break;
        }
      }
    }
  } else {
    const frac = Math.min(1, tSec / totalSec);
    finished = frac >= 1;
    ghostDistM = ghostRun.distanceM * frac;
  }

  const deltaM = Math.round((Number(currentDistM) || 0) - ghostDistM);
  const ghostSpeedMps = ghostRun.distanceM / totalSec;
  const deltaSec = Math.round(deltaM / Math.max(0.5, ghostSpeedMps));
  const status = finished ? 'finished' : deltaM >= 5 ? 'ahead' : deltaM <= -5 ? 'behind' : 'even';
  const label = deltaM >= 5 ? `Dẫn +${deltaM}m` : deltaM <= -5 ? `Tụt ${deltaM}m` : 'Ngang nhau';

  return {
    active: true,
    ghostDistM: Math.round(ghostDistM),
    deltaM,
    deltaSec,
    status,
    lat,
    lng,
    label,
    routeName: ghostRun.routeName || 'Ghost',
  };
}

// --- 17. Best Efforts Sliding Window (400m / 1K / 3K / 5K / 10K) ---
export function computeBestEfforts(runs = []) {
  const targets = [
    { id: '400m', label: '400m', targetM: 400 },
    { id: '1k', label: '1K', targetM: 1000 },
    { id: '3k', label: '3K', targetM: 3000 },
    { id: '5k', label: '5K', targetM: 5000 },
    { id: '10k', label: '10K', targetM: 10000 },
  ];
  const bestMap = new Map(targets.map((t) => [t.id, { sec: null, runId: null }]));

  for (const r of Array.isArray(runs) ? runs : []) {
    if (!r || (r.avgSpeedKmh || 0) > 40) continue;
    const pts = Array.isArray(r.points) ? r.points : [];
    let foundFromTrack = false;

    if (pts.length >= 2) {
      const cum = [0];
      const times = [Array.isArray(pts[0]) ? Number(pts[0][2]) || 0 : 0];
      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1];
        const p1 = pts[i];
        const lat0 = Array.isArray(p0) ? p0[0] : p0.lat;
        const lng0 = Array.isArray(p0) ? p0[1] : p0.lng;
        const lat1 = Array.isArray(p1) ? p1[0] : p1.lat;
        const lng1 = Array.isArray(p1) ? p1[1] : p1.lng;
        cum.push(cum[i - 1] + geoDistM(lat0, lng0, lat1, lng1));
        times.push(Array.isArray(p1) ? Number(p1[2]) || 0 : 0);
      }
      const totalTrackM = cum[cum.length - 1];
      if (totalTrackM >= 400 && times[times.length - 1] > 0) {
        foundFromTrack = true;
        for (const tg of targets) {
          if (totalTrackM < tg.targetM) continue;
          let left = 0;
          for (let right = 1; right < cum.length; right++) {
            while (left < right - 1 && cum[right] - cum[left + 1] >= tg.targetM) {
              left++;
            }
            const spanM = cum[right] - cum[left];
            if (spanM >= tg.targetM) {
              const dt = times[right] - times[left];
              if (dt > 0) {
                const segSpeed = spanM / dt;
                if (segSpeed <= 11.5 && segSpeed >= 0.8) {
                  const estSec = tg.targetM / segSpeed;
                  const cur = bestMap.get(tg.id);
                  if (cur.sec === null || estSec < cur.sec) {
                    bestMap.set(tg.id, { sec: estSec, runId: r.id || null });
                  }
                }
              }
            }
          }
        }
      }
    }

    if (!foundFromTrack && (r.distanceM || 0) >= 400 && (r.durationMs || 0) > 0 && (r.avgSpeedKmh || 0) <= 38) {
      const avgSecPerM = (r.durationMs / 1000) / r.distanceM;
      for (const tg of targets) {
        if (r.distanceM >= tg.targetM) {
          const estSec = tg.targetM * avgSecPerM;
          const cur = bestMap.get(tg.id);
          if (cur.sec === null || estSec < cur.sec) {
            bestMap.set(tg.id, { sec: estSec, runId: r.id || null });
          }
        }
      }
    }
  }

  return targets.map((tg) => {
    const best = bestMap.get(tg.id);
    const bestSec = best.sec !== null ? Math.round(best.sec) : null;
    const pace = bestSec !== null ? paceFromKmh((tg.targetM / 1000) / (bestSec / 3600)) : '--:--';
    return {
      ...tg,
      bestSec,
      timeStr: bestSec !== null ? formatRaceTime(bestSec / 60) : '--:--',
      pace,
      runId: best.runId,
    };
  });
}

// --- 18. 12-Zodiac Running Rank System (weak -> strong, Dragon max, high difficulty) ---
export const ZODIAC_RANKS = [
  { tier: 1, id: 'ty', emoji: '🐭', name: 'Tý · Chuột', title: 'Khởi hành', minKm: 0, minHours: 0, color: '#94a3b8' },
  { tier: 2, id: 'dau', emoji: '🐔', name: 'Dậu · Gà', title: 'Bình minh', minKm: 20, minHours: 2, color: '#a3e635' },
  { tier: 3, id: 'mao', emoji: '🐇', name: 'Mão · Thỏ', title: 'Tốc biến', minKm: 60, minHours: 6, color: '#4ade80' },
  { tier: 4, id: 'hoi', emoji: '🐷', name: 'Hợi · Heo', title: 'Bền sức', minKm: 130, minHours: 13, color: '#34d399' },
  { tier: 5, id: 'mui', emoji: '🐐', name: 'Mùi · Dê', title: 'Leo dốc', minKm: 240, minHours: 24, color: '#2dd4bf' },
  { tier: 6, id: 'tuat', emoji: '🐶', name: 'Tuất · Chó', title: 'Kiên trì', minKm: 400, minHours: 38, color: '#38bdf8' },
  { tier: 7, id: 'than', emoji: '🐒', name: 'Thân · Khỉ', title: 'Linh hoạt', minKm: 650, minHours: 60, color: '#60a5fa' },
  { tier: 8, id: 'ty_snake', emoji: '🐍', name: 'Tỵ · Rắn', title: 'Đường dài', minKm: 1000, minHours: 90, color: '#a78bfa' },
  { tier: 9, id: 'ngo', emoji: '🐎', name: 'Ngọ · Ngựa', title: 'Chiến mã', minKm: 1500, minHours: 130, color: '#e879f9' },
  { tier: 10, id: 'suu', emoji: '🐂', name: 'Sửu · Trâu', title: 'Thiết giáp', minKm: 2200, minHours: 185, color: '#fb923c' },
  { tier: 11, id: 'dan', emoji: '🐯', name: 'Dần · Hổ', title: 'Chúa sơn lâm', minKm: 3200, minHours: 260, color: '#ff2a3c' },
  { tier: 12, id: 'thin', emoji: '🐉', name: 'Thìn · RỒNG', title: 'Chí tôn tối thượng', minKm: 5000, minHours: 400, color: '#facc15' },
];

export function computeZodiacRank(runs = []) {
  let totalDistM = 0;
  let totalDurationMs = 0;
  let validRunCount = 0;

  for (const r of Array.isArray(runs) ? runs : []) {
    if (!r || typeof r !== 'object') continue;
    // Reject corrupted / cheating speed records (> 40 km/h)
    if (Number.isFinite(r.avgSpeedKmh) && r.avgSpeedKmh > 40) continue;
    const dist = Math.max(0, Number(r.distanceM) || 0);
    const dur = Math.max(0, Number(r.durationMs) || 0);
    if (dist <= 0 && dur <= 0) continue;
    totalDistM += dist;
    totalDurationMs += dur;
    validRunCount++;
  }

  const totalKm = Math.round((totalDistM / 1000) * 100) / 100;
  const totalHours = Math.round((totalDurationMs / 3600_000) * 100) / 100;

  let currentIdx = 0;
  for (let i = 0; i < ZODIAC_RANKS.length; i++) {
    const z = ZODIAC_RANKS[i];
    if (totalKm >= z.minKm && totalHours >= z.minHours) {
      currentIdx = i;
    } else {
      break;
    }
  }

  const rank = ZODIAC_RANKS[currentIdx];
  const nextRank = currentIdx < ZODIAC_RANKS.length - 1 ? ZODIAC_RANKS[currentIdx + 1] : null;
  const kmProgressPct = nextRank
    ? Math.max(0, Math.min(100, Math.round(((totalKm - rank.minKm) / Math.max(1, nextRank.minKm - rank.minKm)) * 100)))
    : 100;
  const hourProgressPct = nextRank
    ? Math.max(0, Math.min(100, Math.round(((totalHours - rank.minHours) / Math.max(0.1, nextRank.minHours - rank.minHours)) * 100)))
    : 100;
  const overallPct = Math.min(kmProgressPct, hourProgressPct);
  const remainingKm = nextRank ? Math.max(0, Math.round((nextRank.minKm - totalKm) * 10) / 10) : 0;
  const remainingHours = nextRank ? Math.max(0, Math.round((nextRank.minHours - totalHours) * 10) / 10) : 0;
  const score = Math.round(totalKm * 10 + totalHours * 50);

  return {
    rank,
    nextRank,
    totalKm,
    totalHours,
    validRunCount,
    kmProgressPct,
    hourProgressPct,
    overallPct,
    remainingKm,
    remainingHours,
    score,
  };
}

// --- 19. Physique Super Tiers & Complementary Gym Programs ---
export const PHYSIQUE_TIERS = [
  { tier: 1, id: 'nhap_mon', emoji: '🥉', name: 'Nhập Môn', title: 'Khởi động thói quen', minScore: 0, color: '#94a3b8' },
  { tier: 2, id: 'so_cap', emoji: '💪', name: 'Sơ Cấp', title: 'Xây nền thể lực', minScore: 150, color: '#a3e635' },
  { tier: 3, id: 'trung_cap', emoji: '🔥', name: 'Trung Cấp', title: 'Đốt mỡ săn chắc', minScore: 400, color: '#4ade80' },
  { tier: 4, id: 'kha_cung', emoji: '⚡', name: 'Khá Cứng', title: 'Cơ bắp rõ nét', minScore: 800, color: '#2dd4bf' },
  { tier: 5, id: 'cao_cap', emoji: '🛡️', name: 'Cao Cấp', title: 'Thể hình cân đối', minScore: 1500, color: '#38bdf8' },
  { tier: 6, id: 'tinh_anh', emoji: '🦅', name: 'Tinh Anh', title: 'Bền bỉ & mạnh mẽ', minScore: 2800, color: '#60a5fa' },
  { tier: 7, id: 'manh_thu', emoji: '🦁', name: 'Mãnh Thú', title: 'Thể hình vận động viên', minScore: 5000, color: '#a78bfa' },
  { tier: 8, id: 'chien_than', emoji: '🔱', name: 'Chiến Thần', title: 'Đỉnh sức mạnh & sức bền', minScore: 9000, color: '#fb923c' },
  { tier: 9, id: 'sieu_cap', emoji: '👑', name: 'Siêu Cấp', title: 'Thể hình siêu đẳng', minScore: 16000, color: '#ff2a3c' },
  { tier: 10, id: 'sieu_cap_than_thoai', emoji: '🐉', name: 'Siêu Cấp Thần Thoại', title: 'Rồng tối thượng', minScore: 30000, color: '#facc15' },
];

export function computePhysiqueTier(score = 0) {
  const s = Math.max(0, Math.round(Number(score) || 0));
  let idx = 0;
  for (let i = 0; i < PHYSIQUE_TIERS.length; i++) {
    if (s >= PHYSIQUE_TIERS[i].minScore) idx = i;
    else break;
  }
  const tier = PHYSIQUE_TIERS[idx];
  const nextTier = idx < PHYSIQUE_TIERS.length - 1 ? PHYSIQUE_TIERS[idx + 1] : null;
  const tierProgressPct = nextTier
    ? Math.max(0, Math.min(100, Math.round(((s - tier.minScore) / Math.max(1, nextTier.minScore - tier.minScore)) * 100)))
    : 100;
  const remainingPoints = nextTier ? Math.max(0, nextTier.minScore - s) : 0;
  return { tier, nextTier, tierProgressPct, remainingPoints };
}

export function computePhysiqueProfile({ runs = [], gymState = {}, profile = {} } = {}) {
  const zodiac = computeZodiacRank(runs);
  let gymCompletedExercises = 0;
  const completedMap = gymState?.completed && typeof gymState.completed === 'object' ? gymState.completed : {};
  for (const progMap of Object.values(completedMap)) {
    if (!progMap || typeof progMap !== 'object') continue;
    for (const done of Object.values(progMap)) {
      if (done === true) gymCompletedExercises++;
    }
  }
  const gymSessions = Math.max(0, Math.floor(Number(gymState?.sessionsCount) || 0));
  const bmiInfo = calculateBMI(profile.weightKg, profile.heightCm);
  const cardioScore = Math.round(zodiac.totalKm * 10 + zodiac.totalHours * 50);
  const gymScore = gymCompletedExercises * 35 + gymSessions * 120;
  const bmiBonus =
    bmiInfo.bmi >= 18.5 && bmiInfo.bmi < 23
      ? 100
      : bmiInfo.bmi >= 17.5 && bmiInfo.bmi < 25
        ? 50
        : 0;
  const physiqueScore = cardioScore + gymScore + bmiBonus;
  const tierInfo = computePhysiqueTier(physiqueScore);

  let physiqueTag = 'Đang siết mỡ';
  if (bmiInfo.bmi < 18.5) {
    physiqueTag = 'Tăng cơ';
  } else if (bmiInfo.bmi < 23) {
    physiqueTag =
      (gymSessions >= 2 || gymCompletedExercises >= 4) && zodiac.totalKm >= 5
        ? 'Thể hình cân đối'
        : 'Chuẩn thể thao';
  } else if (bmiInfo.bmi < 25) {
    physiqueTag = 'Săn chắc';
  }

  return {
    ...zodiac,
    ...tierInfo,
    cardioScore,
    gymScore,
    bmiBonus,
    physiqueScore,
    score: physiqueScore,
    gymCompletedExercises,
    gymSessions,
    bmi: bmiInfo.bmi,
    bmiCategory: bmiInfo.category,
    physiqueTag,
  };
}

export const GYM_PROGRAMS = [
  {
    id: 'foundation',
    short: 'Nền tảng',
    name: 'Nền tảng & Chống chấn thương',
    freq: '2 buổi/tuần · Nghỉ 45–60s',
    note: 'Giảm rủi ro chấn thương thể thao tới ~2/3 (Lauersen et al., 2014). Hợp Cấp 1–2 hoặc BMI ≥ 25.',
    exercises: [
      { id: 'g1', animKey: 'goblet_squat', name: 'Squat cầm tạ trước ngực (Goblet Squat)', muscle: 'Đùi trước & mông', primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['core', 'hamstrings'], tempo: '2-1-1', setsReps: '3×12', restSec: 60, cue: 'Hạ hông ngang gối, giữ lưng trung tính, gối thẳng mũi chân.' },
      { id: 'g2', animKey: 'glute_bridge', name: 'Nâng hông siết mông (Glute Bridge)', muscle: 'Mông & đùi sau', primaryMuscles: ['glutes', 'hamstrings'], secondaryMuscles: ['core'], tempo: '2-1-2', setsReps: '3×15', restSec: 60, cue: 'Siết mông đỉnh động tác, không ưỡn thắt lưng.' },
      { id: 'g3', animKey: 'calf_raise', name: 'Nhón bắp chân 1 chân (Single-Leg Calf Raise)', muscle: 'Bắp chân & gân gót', primaryMuscles: ['calves'], secondaryMuscles: ['core'], tempo: '1-1-3', setsReps: '3×12/chân', restSec: 45, cue: 'Lên nhanh 1s, hạ chậm 3s tăng độ bền gân.' },
      { id: 'g4', animKey: 'dead_bug', name: 'Nằm ngửa siết bụng & Plank (Dead Bug)', muscle: 'Cơ bụng lõi (Core)', primaryMuscles: ['core'], secondaryMuscles: ['shoulders'], tempo: '2-1-2', setsReps: '3×40s', restSec: 45, cue: 'Ép lưng dưới sát sàn, thở đều.' },
      { id: 'g5', animKey: 'push_up', name: 'Chống đẩy nghiêng & Kéo tạ lưng (Push-Up / Row)', muscle: 'Thân trên & tư thế chạy', primaryMuscles: ['chest', 'back'], secondaryMuscles: ['shoulders', 'arms', 'core'], tempo: '2-0-1', setsReps: '3×12', restSec: 60, cue: 'Giữ vai hạ thấp, mở ngực giúp hít thở sâu.' },
    ],
  },
  {
    id: 'hybrid',
    short: 'Toàn thân',
    name: 'Gym + Chạy Toàn Thân (Kết hợp)',
    freq: '2–3 buổi/tuần · Nghỉ 60–90s',
    note: 'Cân bằng tăng cơ (≥10 hiệp/nhóm cơ/tuần — Schoenfeld 2017) & sức bền. Hợp Cấp 3–4.',
    exercises: [
      { id: 'h1', animKey: 'back_squat', name: 'Squat gánh tạ đòn (Back Squat · tạ 70–80% sức tối đa)', muscle: 'Đùi trước & mông', primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['hamstrings', 'core', 'back'], tempo: '2-1-1', setsReps: '4×8', restSec: 90, cue: 'Gồng bụng chắc, kiểm soát pha hạ 2 giây.' },
      { id: 'h2', animKey: 'rdl', name: 'Gập hông sau tạ đòn (Romanian Deadlift / RDL)', muscle: 'Đùi sau & mông', primaryMuscles: ['hamstrings', 'glutes'], secondaryMuscles: ['back', 'core'], tempo: '3-1-1', setsReps: '3×8', restSec: 90, cue: 'Đẩy hông ra sau, thanh tạ sát ống đồng, lưng thẳng.' },
      { id: 'h3', animKey: 'split_squat', name: 'Squat tách chân trên bục (Bulgarian Split Squat)', muscle: 'Cân bằng đơn chân', primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['hamstrings', 'core'], tempo: '2-1-1', setsReps: '3×8/chân', restSec: 90, cue: 'Mô phỏng pha tiếp đất 1 chân khi chạy bộ.' },
      { id: 'h4', animKey: 'calf_raise', name: 'Nhón bắp chân có tạ (Weighted Calf Raise)', muscle: 'Bắp chân sâu & nông', primaryMuscles: ['calves'], secondaryMuscles: ['core'], tempo: '1-1-3', setsReps: '3×12', restSec: 60, cue: 'Bắp chân sâu chịu tới 6–8× trọng lượng cơ thể khi chạy.' },
      { id: 'h5', animKey: 'barbell_row', name: 'Kéo tạ đòn lưng & Chống đẩy (Barbell Row)', muscle: 'Thân trên', primaryMuscles: ['back', 'chest'], secondaryMuscles: ['arms', 'shoulders', 'core'], tempo: '2-0-1', setsReps: '3×10', restSec: 90, cue: 'Tăng lực đánh tay & giữ dáng thẳng cuối buổi chạy dài.' },
      { id: 'h6', animKey: 'side_plank', name: 'Plank nghiêng chống xoay (Side Plank)', muscle: 'Cơ bụng lõi (Core)', primaryMuscles: ['core'], secondaryMuscles: ['shoulders', 'glutes'], tempo: 'Giữ tĩnh', setsReps: '3×45s/bên', restSec: 45, cue: 'Chống sụp hông để bảo vệ khớp gối.' },
    ],
  },
  {
    id: 'power',
    short: 'Sức mạnh',
    name: 'Sức Mạnh Nặng & Bật Nhảy',
    freq: '2 buổi/tuần · Nghỉ 90–120s',
    note: 'Cải thiện 2–8% hiệu quả chạy ít tốn sức (Blagrove 2018; Balsalobre-Fernández 2016). Hợp Cấp 5–6.',
    exercises: [
      { id: 'p1', animKey: 'deadlift', name: 'Kéo tạ nặng từ sàn (Deadlift · 80–85% sức tối đa)', muscle: 'Lực đạp cực đại', primaryMuscles: ['glutes', 'hamstrings', 'quads'], secondaryMuscles: ['back', 'core'], tempo: '2-0-1', setsReps: '4×5', restSec: 120, cue: 'Hạ có kiểm soát, đạp lên phát lực nhanh & dứt khoát.' },
      { id: 'p2', animKey: 'single_leg_rdl', name: 'Gập hông sau 1 chân (Single-Leg RDL)', muscle: 'Đùi sau & cổ chân', primaryMuscles: ['hamstrings', 'glutes'], secondaryMuscles: ['core', 'calves'], tempo: '3-1-1', setsReps: '3×6/chân', restSec: 90, cue: 'Giữ hông cân bằng, không xoay xương chậu.' },
      { id: 'p3', animKey: 'pogo_jump', name: 'Bật lò xo cổ chân (Pogo Jumps)', muscle: 'Độ cứng gân đàn hồi', primaryMuscles: ['calves'], secondaryMuscles: ['quads', 'core'], tempo: 'Bộc phát', setsReps: '3×15', restSec: 90, cue: 'Tiếp đất mũi chân thật nhanh (<0.2s), gối gần thẳng.' },
      { id: 'p4', animKey: 'box_jump', name: 'Nhảy bật lên bục (Box Jump)', muscle: 'Công suất bộc phát', primaryMuscles: ['quads', 'glutes', 'calves'], secondaryMuscles: ['hamstrings', 'core'], tempo: 'Bộc phát', setsReps: '3×5', restSec: 120, cue: 'Bật tối đa, tiếp đất êm, bước xuống không nhảy xuống.' },
      { id: 'p5', animKey: 'split_squat', name: 'Squat tách chân có tạ (Weighted Split Squat)', muscle: 'Đẩy lực 1 chân', primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['hamstrings', 'core'], tempo: '2-1-1', setsReps: '3×6/chân', restSec: 90, cue: 'Đạp mạnh bằng gót chân trước, giữ thân thẳng.' },
      { id: 'p6', animKey: 'leg_raise', name: 'Treo xà nâng chân (Hanging Leg Raise)', muscle: 'Cơ bụng lõi (Core)', primaryMuscles: ['core'], secondaryMuscles: ['shoulders', 'arms', 'back'], tempo: '2-1-2', setsReps: '3×10', restSec: 60, cue: 'Kiểm soát chậm, không lấy đà.' },
    ],
  },
];

export function getExercisePhotos(animKey = 'goblet_squat') {
  const valid = new Set([
    'goblet_squat', 'glute_bridge', 'calf_raise', 'dead_bug', 'push_up',
    'back_squat', 'rdl', 'split_squat', 'barbell_row', 'side_plank',
    'deadlift', 'single_leg_rdl', 'pogo_jump', 'box_jump', 'leg_raise',
    'bench_press', 'incline_db_press', 'overhead_press', 'lateral_raise',
    'triceps_pushdown', 'cable_crunch', 'pull_up', 'lat_pulldown',
    'face_pull', 'bicep_curl',
  ]);
  const key = valid.has(animKey) ? animKey : 'goblet_squat';
  return [`./assets/gym/${key}_0.jpg`, `./assets/gym/${key}_1.jpg`];
}

// --- 19B. Evidence-Based Push / Pull / Legs + Abs Split (Schoenfeld 2016/2017, ACSM 2009) ---
export const GYM_PPL_SPLITS = [
  {
    id: 'push_chest',
    short: 'Ngực·Tay sau·Bụng',
    name: 'Buổi 1 · Ngực · Vai · Tay sau · Bụng (Đẩy)',
    freq: 'T2 / T5 · Nghỉ 60–120s',
    splitWhy: 'Ghép chung nhóm cơ Đẩy (Ngực → Vai → Tay sau) vì khi đẩy ngực thì vai trước và tay sau cùng tham gia, tránh kiệt sức trùng lặp ngày hôm sau (Schoenfeld 2016). Tập Bụng cuối buổi để lưng & lõi còn khỏe giữ dáng.',
    note: 'Tập bài nặng trước (Đẩy ngực đòn), kết thúc bằng cô lập (Bay vai, Tay sau, Bụng). Nghỉ 90–120s bài chính, 60s bài phụ (Grgic 2018).',
    exercises: [
      { id: 'ps1', animKey: 'bench_press', name: 'Đẩy ngực tạ đòn ngang (Barbell Bench Press)', muscle: 'Ngực giữa · Vai trước · Tay sau', primaryMuscles: ['chest'], secondaryMuscles: ['shoulders', 'arms'], tempo: '2-1-1', setsReps: '4×8', restSec: 120, cue: 'Khép bả vai sát ghế, hạ thanh ngang chân ngực, đạp chắc bàn chân xuống sàn.' },
      { id: 'ps2', animKey: 'incline_db_press', name: 'Đẩy ngực trên tạ đơn (Incline Dumbbell Press)', muscle: 'Ngực trên · Vai trước', primaryMuscles: ['chest', 'shoulders'], secondaryMuscles: ['arms'], tempo: '2-1-1', setsReps: '3×10', restSec: 90, cue: 'Dốc ghế 30°, hạ khuỷu ~45° so với thân để bảo vệ khớp vai.' },
      { id: 'ps3', animKey: 'overhead_press', name: 'Đẩy vai đứng tạ đòn (Overhead Press)', muscle: 'Vai trước · Vai giữa · Tay sau', primaryMuscles: ['shoulders'], secondaryMuscles: ['arms', 'core'], tempo: '2-0-1', setsReps: '3×8', restSec: 90, cue: 'Siết mông & bụng chắc khi đẩy, không ngửa thắt lưng.' },
      { id: 'ps4', animKey: 'lateral_raise', name: 'Bay vai ngang tạ đơn (Lateral Raise)', muscle: 'Vai giữa (tạo khung chữ V)', primaryMuscles: ['shoulders'], secondaryMuscles: [], tempo: '2-1-2', setsReps: '3×15', restSec: 60, cue: 'Nâng tạ ngang tầm vai, không giật đà, hạ chậm 2 giây.' },
      { id: 'ps5', animKey: 'triceps_pushdown', name: 'Kéo cáp tay sau (Triceps Pushdown)', muscle: 'Tay sau (cơ tam đầu)', primaryMuscles: ['arms'], secondaryMuscles: [], tempo: '2-1-2', setsReps: '3×12', restSec: 60, cue: 'Khóa khuỷu sát hông, chỉ gập-duỗi cẳng tay.' },
      { id: 'ps6', animKey: 'cable_crunch', name: 'Gập bụng dây cáp (Cable Crunch)', muscle: 'Cơ bụng trên & lõi (Core)', primaryMuscles: ['core'], secondaryMuscles: [], tempo: '2-1-2', setsReps: '3×15', restSec: 60, cue: 'Cuộn cột sống kéo khuỷu về phía gối, thở ra mạnh khi siết bụng.' },
    ],
  },
  {
    id: 'pull_back',
    short: 'Lưng·Tay trước·Bụng',
    name: 'Buổi 2 · Lưng · Xô · Tay trước · Bụng (Kéo)',
    freq: 'T3 / T6 · Nghỉ 60–120s',
    splitWhy: 'Ghép nhóm cơ Kéo (Lưng/Xô → Vai sau → Tay trước) để cơ được kích hoạt đồng bộ và có đủ 48–72h phục hồi hoàn toàn trước khi quay lại (Schoenfeld 2016). Ghép Bụng dưới cách ngày Đẩy 24–48h.',
    note: 'Tạo lưng chữ V & tư thế chạy thẳng: kết hợp kéo dọc (Xà/Lat) + kéo ngang (Row) + bảo vệ khớp vai (Face Pull).',
    exercises: [
      { id: 'pl1', animKey: 'pull_up', name: 'Kéo xà đơn (Pull-Up)', muscle: 'Lưng xô · Tay trước', primaryMuscles: ['back'], secondaryMuscles: ['arms', 'core'], tempo: '2-1-1', setsReps: '4×8', restSec: 120, cue: 'Kéo ngực hướng về xà, ép chặt cùi chỏ xuống hông, không vung chân.' },
      { id: 'pl2', animKey: 'lat_pulldown', name: 'Kéo cáp xô tay rộng (Wide-Grip Lat Pulldown)', muscle: 'Xô rộng (tạo lưng chữ V)', primaryMuscles: ['back'], secondaryMuscles: ['arms', 'shoulders'], tempo: '2-1-2', setsReps: '3×10', restSec: 90, cue: 'Ngực hơi ưỡn, kéo thanh ngang xương đòn, kiểm soát pha thả.' },
      { id: 'pl3', animKey: 'barbell_row', name: 'Kéo tạ đòn gập thân (Barbell Row)', muscle: 'Lưng giữa dày · Lõi', primaryMuscles: ['back'], secondaryMuscles: ['arms', 'core', 'hamstrings'], tempo: '2-1-1', setsReps: '3×10', restSec: 90, cue: 'Giữ lưng thẳng ~45°, kéo thanh tạ sát vào rốn, siết bả vai.' },
      { id: 'pl4', animKey: 'face_pull', name: 'Kéo dây cáp về mặt (Face Pull)', muscle: 'Vai sau · Chóp xoay (ngừa gù)', primaryMuscles: ['shoulders', 'back'], secondaryMuscles: ['arms'], tempo: '2-1-2', setsReps: '3×15', restSec: 60, cue: 'Kéo hai đầu dây về ngang tai, xoay ngoài cổ tay mở vai.' },
      { id: 'pl5', animKey: 'bicep_curl', name: 'Cuốn tạ đơn tay trước (Dumbbell Bicep Curl)', muscle: 'Tay trước (cơ nhị đầu)', primaryMuscles: ['arms'], secondaryMuscles: [], tempo: '2-1-2', setsReps: '3×12', restSec: 60, cue: 'Giữ khuỷu cố định cạnh sườn, hạ chậm cảm nhận căng cơ.' },
      { id: 'pl6', animKey: 'leg_raise', name: 'Treo xà nâng chân (Hanging Leg Raise)', muscle: 'Bụng dưới & cơ gập hông', primaryMuscles: ['core'], secondaryMuscles: ['arms', 'shoulders'], tempo: '2-1-2', setsReps: '3×12', restSec: 60, cue: 'Cuộn xương chậu lên cao thay vì chỉ đung đưa chân.' },
    ],
  },
  {
    id: 'legs_glutes',
    short: 'Chân·Mông',
    name: 'Buổi 3 · Chân · Mông · Bắp chân (Thân dưới)',
    freq: 'T4 / T7 · Nghỉ 90–120s',
    splitWhy: 'Ngày Chân KHÔNG cần nhồi bài bụng rời vì Squat nặng & RDL đã bắt cơ lõi (Core) gồng tối đa để giữ cột sống an toàn (ACSM 2009). Bố trí cách ngày chạy biến tốc/dài ≥24–48h.',
    note: 'Cân bằng mặt trước (Đùi trước) & mặt sau (Mông/Đùi sau) giúp tăng tốc chạy & phòng chấn thương gối tới 2/3 (Lauersen 2014).',
    exercises: [
      { id: 'lg1', animKey: 'back_squat', name: 'Squat gánh tạ đòn (Back Squat · 70–80% sức tối đa)', muscle: 'Đùi trước & Mông', primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['hamstrings', 'core', 'back'], tempo: '2-1-1', setsReps: '4×8', restSec: 120, cue: 'Hít sâu gồng bụng trước khi hạ, gối hướng theo mũi chân.' },
      { id: 'lg2', animKey: 'rdl', name: 'Gập hông sau tạ đòn (Romanian Deadlift / RDL)', muscle: 'Đùi sau & Mông', primaryMuscles: ['hamstrings', 'glutes'], secondaryMuscles: ['back', 'core'], tempo: '3-1-1', setsReps: '3×10', restSec: 90, cue: 'Đẩy hông ra sau hết cỡ, thanh tạ trượt sát ống đồng, lưng phẳng.' },
      { id: 'lg3', animKey: 'split_squat', name: 'Squat tách chân tạ đơn (Dumbbell Split Squat)', muscle: 'Cân bằng từng chân', primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['hamstrings', 'core'], tempo: '2-1-1', setsReps: '3×10/chân', restSec: 90, cue: 'Hạ gối sau gần chạm sàn, đạp mạnh gót chân trước đứng lên.' },
      { id: 'lg4', animKey: 'glute_bridge', name: 'Nâng hông siết mông (Glute Bridge)', muscle: 'Mông lớn & Đùi sau', primaryMuscles: ['glutes', 'hamstrings'], secondaryMuscles: ['core'], tempo: '2-1-2', setsReps: '3×15', restSec: 60, cue: 'Giữ siết mông đỉnh động tác 1 giây, không ưỡn lưng dưới.' },
      { id: 'lg5', animKey: 'calf_raise', name: 'Nhón bắp chân đứng (Standing Calf Raise)', muscle: 'Bắp chân & Gân gót', primaryMuscles: ['calves'], secondaryMuscles: [], tempo: '1-1-3', setsReps: '4×15', restSec: 60, cue: 'Nhón hết biên độ, hạ thật chậm 3 giây nuôi gân Achilles bền chắc.' },
    ],
  },
  {
    id: 'runner_core',
    short: 'Bổ trợ chạy',
    name: 'Buổi 4 · Sức Mạnh & Bật Nhảy Bổ Trợ Chạy',
    freq: '1–2 buổi/tuần · Nghỉ 60–90s',
    splitWhy: 'Nghiên cứu meta-analysis Blagrove (2018) & Balsalobre-Fernández (2016) chứng minh bài sức mạnh nặng + bật nhảy cải thiện 2–8% hiệu quả chạy ít tốn sức.',
    note: 'Hợp tập xen kẽ vào ngày chạy nhẹ hoặc trước cuối tuần để tăng lực bật sải chân.',
    exercises: [
      { id: 'rc1', animKey: 'goblet_squat', name: 'Squat cầm tạ trước ngực (Goblet Squat)', muscle: 'Đùi trước & Mông', primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['core', 'hamstrings'], tempo: '2-1-1', setsReps: '3×12', restSec: 60, cue: 'Giữ lưng thẳng, cùi chỏ chạm trong gối khi xuống sâu.' },
      { id: 'rc2', animKey: 'single_leg_rdl', name: 'Gập hông sau 1 chân (Single-Leg RDL)', muscle: 'Đùi sau & Cổ chân', primaryMuscles: ['hamstrings', 'glutes'], secondaryMuscles: ['core', 'calves'], tempo: '3-1-1', setsReps: '3×8/chân', restSec: 90, cue: 'Không xoay xương chậu, giúp bước chạy ổn định.' },
      { id: 'rc3', animKey: 'pogo_jump', name: 'Bật lò xo cổ chân (Pogo Jumps)', muscle: 'Độ đàn hồi gân gót', primaryMuscles: ['calves'], secondaryMuscles: ['quads', 'core'], tempo: 'Bộc phát', setsReps: '3×15', restSec: 90, cue: 'Tiếp đất mũi chân cực nhanh (<0.2s), gối gần thẳng.' },
      { id: 'rc4', animKey: 'box_jump', name: 'Nhảy bật lên bục (Box Jump)', muscle: 'Công suất bộc phát', primaryMuscles: ['quads', 'glutes', 'calves'], secondaryMuscles: ['hamstrings', 'core'], tempo: 'Bộc phát', setsReps: '3×5', restSec: 120, cue: 'Bật cao, tiếp đất êm bằng mũi rồi gót, bước xuống an toàn.' },
      { id: 'rc5', animKey: 'dead_bug', name: 'Nằm ngửa siết bụng & Plank (Dead Bug)', muscle: 'Ổn định cột sống (Core)', primaryMuscles: ['core'], secondaryMuscles: ['shoulders'], tempo: '2-1-2', setsReps: '3×40s', restSec: 45, cue: 'Ép lưng dưới sát thảm suốt bài tập.' },
    ],
  },
];

export const GYM_WARMUP_COOLDOWN = {
  source: 'Behm et al. 2016 · Appl Physiol Nutr Metab (DOI: 10.1139/apnm-2015-0235)',
  warmup: [
    'Xoay khớp vai, hông, gối & cổ chân (60 giây)',
    'Vung chân trước-sau & ngang mỗi bên 10 lần (60 giây)',
    'Đi gót / nhón mũi + nâng gối nhẹ tại chỗ (90 giây)',
    '1–2 hiệp khởi động tạ rất nhẹ (~40% mức tập) cho bài đầu tiên (90 giây)',
  ],
  cooldown: [
    'Giãn cơ đùi trước đứng 30 giây / chân',
    'Giãn cơ đùi sau gập hông nhẹ 30 giây / chân',
    'Giãn ngực & vai mở dựa tường 30 giây / bên',
    'Hít thở chậm sâu (4 giây vào – 6 giây ra) hạ nhịp tim (60 giây)',
  ],
};

// --- 21. Brzycki (1993) 1RM, Tanaka (2001) HR Zones, TDEE/Macro & Weekly Muscle Volume ---
export function estimateOneRepMax(weightKg = 0, reps = 1) {
  const w = Math.max(0, Number(weightKg) || 0);
  const r = Math.max(1, Math.min(40, Math.round(Number(reps) || 1)));
  if (w <= 0) return 0;
  if (r === 1) return Math.round(w);
  if (r <= 12) return Math.round(w * (36 / (37 - r)));
  return Math.round(w * (1 + r / 30)); // Epley fallback for high reps
}

export function calculateHeartRateZones(age = 26) {
  const a = Math.max(12, Math.min(95, Number(age) || 26));
  const hrMax = Math.round(208 - 0.7 * a);
  const defs = [
    { key: 'Z1', name: 'Hồi phục nhẹ', lo: 0.50, hi: 0.60, benefit: 'Thả lỏng, lưu thông máu sau buổi nặng.' },
    { key: 'Z2', name: 'Đốt mỡ & Nền bền', lo: 0.60, hi: 0.70, benefit: 'Nền hiếu khí, chạy nhẹ nói chuyện cả câu.' },
    { key: 'Z3', name: 'Sức bền hiếu khí', lo: 0.70, hi: 0.80, benefit: 'Cải thiện tim phổi, tốc độ đường dài.' },
    { key: 'Z4', name: 'Ngưỡng bền (Lactate)', lo: 0.80, hi: 0.90, benefit: 'Tăng sức chịu đựng ở tốc độ cao.' },
    { key: 'Z5', name: 'Tối đa (Biến tốc)', lo: 0.90, hi: 1.00, benefit: 'Kéo trần VO2max trong các đoạn HIIT ngắn.' },
  ];
  return {
    hrMax,
    zones: defs.map((z) => ({
      ...z,
      minBpm: Math.round(hrMax * z.lo),
      maxBpm: Math.round(hrMax * z.hi),
      pctRange: `${Math.round(z.lo * 100)}–${Math.round(z.hi * 100)}%`,
    })),
  };
}

export function calculateTdeeAndMacros(profile = {}) {
  const w = Math.max(30, Math.min(200, Number(profile?.weightKg) || 65));
  const h = Math.max(120, Math.min(225, Number(profile?.heightCm) || 170));
  const a = Math.max(12, Math.min(95, Number(profile?.age) || 26));
  const sex = profile?.sex === 'female' ? 'female' : 'male';
  const bmr = calculateBMR(w, h, a, sex);

  const lv = RUNNING_LEVELS.find((l) => l.id === profile?.levelId) || RUNNING_LEVELS[1];
  const activityFactors = [1.375, 1.48, 1.56, 1.65, 1.75, 1.85];
  const factor = activityFactors[Math.min(5, Math.max(0, (lv.rank || 2) - 1))];
  const tdee = Math.round(bmr * factor);

  const goal = profile?.goal || 'health';
  let delta = 0;
  let goalLabel = 'Giữ cân & tăng cơ nạc';
  if (goal === 'fatloss') {
    delta = -350;
    goalLabel = 'Giảm mỡ giữ cơ (−350 kcal/ngày)';
  } else if (goal === 'speed') {
    delta = 100;
    goalLabel = 'Tăng sức mạnh & tốc độ (+100 kcal)';
  } else if (goal === 'endurance') {
    delta = 250;
    goalLabel = 'Nạp năng lượng sức bền (+250 kcal)';
  }
  const targetKcal = Math.max(1300, tdee + delta);
  const proteinG = Math.round(w * (goal === 'fatloss' ? 1.8 : 1.62)); // Morton 2018 + ISSN 2017
  const fatG = Math.round((targetKcal * 0.25) / 9);
  const carbG = Math.max(80, Math.round((targetKcal - proteinG * 4 - fatG * 9) / 4));

  return { bmr, tdee, targetKcal, goalLabel, proteinG, fatG, carbG, factor };
}

export function computeWeeklyMuscleVolume(gymState = {}, splits = GYM_PPL_SPLITS, extraExercises = []) {
  const counts = {
    chest: { label: 'Ngực', sets: 0 },
    back: { label: 'Lưng / Xô', sets: 0 },
    shoulders: { label: 'Vai', sets: 0 },
    arms: { label: 'Tay trước/sau', sets: 0 },
    core: { label: 'Bụng / Lõi', sets: 0 },
    legs: { label: 'Đùi & Mông', sets: 0 },
    calves: { label: 'Bắp chân', sets: 0 },
  };
  const setLogs = gymState?.setLogs && typeof gymState.setLogs === 'object' ? gymState.setLogs : {};
  const mapGroup = (m) => (m === 'quads' || m === 'hamstrings' || m === 'glutes' ? 'legs' : m);
  const seenEx = new Set();

  const applyExercise = (ex) => {
    if (!ex || !ex.id || seenEx.has(ex.id)) return;
    seenEx.add(ex.id);
    const logs = Array.isArray(setLogs[ex.id]) ? setLogs[ex.id] : [];
    const doneSets = logs.filter((r) => r && r.done).length;
    if (doneSets <= 0) return;
    const counted = new Set();
    for (const m of ex.primaryMuscles || []) {
      const g = mapGroup(m);
      if (counts[g] && !counted.has(g)) {
        counts[g].sets += doneSets;
        counted.add(g);
      }
    }
  };

  for (const sp of splits) {
    for (const ex of sp.exercises || []) applyExercise(ex);
  }
  for (const ex of Array.isArray(extraExercises) ? extraExercises : []) applyExercise(ex);

  return Object.entries(counts).map(([key, v]) => ({
    key,
    label: v.label,
    sets: v.sets,
    target: 10, // Schoenfeld et al. 2017
    pct: Math.min(100, Math.round((v.sets / 10) * 100)),
  }));
}

export function getDetailedSessionGuide(session = {}, age = 26) {
  const { zones } = calculateHeartRateZones(age);
  const t = String(session?.type || '').toUpperCase();
  let zone = zones[1];
  let warmup = 'Xoay khớp + đi bộ nhanh 5p';
  let cooldown = 'Đi bộ thả lỏng + giãn bắp chân/đùi 5p';
  if (t.includes('BỀN') || t.includes('NGƯỠNG')) {
    zone = zones[3];
    warmup = 'Chạy nhẹ 5p + 2×20s rướn tốc';
  } else if (t.includes('BIẾN TỐC') || t.includes('DỐC')) {
    zone = zones[4];
    warmup = 'Chạy nhẹ 5p + nâng gối/đá gót';
  } else if (t.includes('DÀI')) {
    zone = zones[1];
    warmup = 'Xoay khớp + khởi đầu 5p thật chậm';
  } else if (t.includes('TẬP CƠ')) {
    zone = zones[0];
    warmup = 'Xoay vai/hông/gối 5p';
  }
  return {
    zoneKey: zone.key,
    hrRange: `${zone.minBpm}–${zone.maxBpm} bpm`,
    warmup,
    cooldown,
  };
}

export function recommendGymProgram(profile = {}) {
  const { bmi } = calculateBMI(profile.weightKg, profile.heightCm);
  const lv = RUNNING_LEVELS.find((l) => l.id === profile.levelId) || RUNNING_LEVELS[1];
  if (bmi >= 25 || lv.rank <= 2) return GYM_PROGRAMS[0];
  if (lv.rank >= 5) return GYM_PROGRAMS[2];
  return GYM_PROGRAMS[1];
}

// --- 20. Evidence-Based Hypertrophy Pillars (Google Scholar / ACSM / NSCA / BJSM) ---
export const GYM_SCIENCE_PILLARS = [
  {
    title: 'Khối lượng tuần',
    value: '≥10 hiệp / nhóm cơ',
    detail: 'Chia ≥2 buổi/tuần giúp tổng hợp cơ tối ưu (không dồn 1 buổi).',
    source: 'Schoenfeld et al. 2017 · J Sports Sci',
  },
  {
    title: 'Số lần & Tải tạ',
    value: '6–12 lần · 60–80% sức tối đa',
    detail: 'Tăng dần tạ hoặc số lần mỗi 1–2 tuần (progressive overload).',
    source: 'ACSM Position Stand 2009 / NSCA',
  },
  {
    title: 'Nghỉ giữa hiệp',
    value: '60–120 giây',
    detail: 'Bài phức hợp nặng (Squat/Deadlift) nghỉ ≥90–120s giữ chất lượng lực.',
    source: 'Grgic et al. 2018 · Sports Med',
  },
  {
    title: 'Đạm phục hồi',
    value: '1.6 g / kg cân nặng / ngày',
    detail: 'Ngưỡng tối ưu tăng cơ nạc & giữ cơ khi kết hợp chạy bộ.',
    source: 'Morton et al. 2018 · Br J Sports Med',
  },
];

export function calculateNutritionAndStrengthTargets(profile = {}, nowMs = Date.now()) {
  const w = Math.max(30, Math.min(200, Number(profile?.weightKg) || 65));
  const recheckMonths = Number(profile?.recheckMonths) === 3 ? 3 : 1;
  const cycleDays = recheckMonths * 30;
  const measuredAt = Number(profile?.bodyMeasuredAt) || null;
  const daysSinceCheck = measuredAt ? Math.max(0, Math.floor((nowMs - measuredAt) / 86400_000)) : null;
  const recheckDue = daysSinceCheck !== null && daysSinceCheck >= cycleDays;
  const daysRemaining = daysSinceCheck !== null ? Math.max(0, cycleDays - daysSinceCheck) : cycleDays;

  return {
    weightKg: w,
    proteinMinG: Math.round(w * 1.4),
    proteinOptG: Math.round(w * 1.62),
    recheckMonths,
    cycleDays,
    daysSinceCheck,
    recheckDue,
    daysRemaining,
    nextCheckLabel: recheckDue
      ? `Đã quá ${recheckMonths} tháng — nên cân đo lại!`
      : daysSinceCheck !== null
        ? `Còn ${daysRemaining} ngày tới kỳ cân lại (${recheckMonths} tháng)`
        : `Chu kỳ nhắc cân lại: ${recheckMonths} tháng/lần`,
  };
}

export function computeSuggestedGymLoad(exercise = {}, profile = {}) {
  const w = Math.max(30, Math.min(200, Number(profile?.weightKg) || 65));
  const sexMult = profile?.sex === 'female' ? 0.72 : 1.0;
  const lv = RUNNING_LEVELS.find((l) => l.id === profile?.levelId) || RUNNING_LEVELS[1];
  const lvFactor = [0.75, 0.9, 1.05, 1.2, 1.35, 1.5][Math.min(5, Math.max(0, (lv.rank || 2) - 1))];

  const bwRatioMap = {
    goblet_squat: 0.16,
    back_squat: 0.55,
    rdl: 0.45,
    split_squat: 0.22,
    barbell_row: 0.35,
    deadlift: 0.72,
    single_leg_rdl: 0.18,
    calf_raise: lv.rank >= 3 ? 0.22 : 0,
    bench_press: 0.50,
    incline_db_press: 0.36,
    overhead_press: 0.30,
    lateral_raise: 0.10,
    triceps_pushdown: 0.25,
    cable_crunch: 0.30,
    lat_pulldown: 0.45,
    face_pull: 0.18,
    bicep_curl: 0.18,
    pull_up: 0,
  };
  const ratio = typeof exercise?.bwRatio === 'number' ? exercise.bwRatio : (bwRatioMap[exercise?.animKey] ?? 0);

  const setsMatch = String(exercise?.setsReps || '3×10').match(/(\d+)\s*[×x]\s*(\d+)/i);
  const sets = setsMatch ? Math.max(1, Math.min(6, Number(setsMatch[1]))) : 3;
  const reps = setsMatch ? Math.max(1, Math.min(60, Number(setsMatch[2]))) : 10;

  if (ratio <= 0) {
    return {
      mode: 'bodyweight',
      weightKg: 0,
      sets,
      reps,
      label: `Trọng lượng cơ thể (${w} kg)`,
    };
  }
  const rawKg = w * ratio * sexMult * lvFactor;
  const roundedKg = Math.max(2, Math.round(rawKg / 2) * 2);
  return {
    mode: 'weighted',
    weightKg: roundedKg,
    sets,
    reps,
    label: `Gợi ý ~${roundedKg} kg (theo mức ${w} kg · ${lv.shortDiff})`,
  };
}
