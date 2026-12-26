// Offline 3D-Shaded Biomechanical Exercise Animator & Anatomical Muscle Map SVG for Moe Run.
// Zero dependencies, 100% offline. Inspired by open-source GitHub gym apps:
// d4nieldev/MuscleMap, founden-bot/muscle-map, HichamELBSI/react-native-body-highlighter, DuarteSantos8/openGym.

export const MUSCLE_LABELS = {
  quads: 'Đùi trước',
  glutes: 'Mông',
  hamstrings: 'Đùi sau',
  calves: 'Bắp chân',
  core: 'Core / Bụng',
  chest: 'Ngực',
  back: 'Lưng / Xô',
  shoulders: 'Vai',
  arms: 'Tay',
};

const ANGLE_PRESETS = {
  three_quarter: { yaw: 0.56, pitch: 0.16, label: '3/4' },
  side: { yaw: 1.44, pitch: 0.08, label: 'Ngang' },
  front: { yaw: 0.08, pitch: 0.14, label: 'Trước' },
};
const ANGLE_ORDER = ['three_quarter', 'side', 'front'];
const SPEED_ORDER = [0.75, 1, 1.25];

const lerp = (a, b, t) => a + (b - a) * t;
const lerpPt = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const easeInOut = (t) => 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, t)));

// Compute smooth knee/elbow/hip cycle phase (0 = start/top, 1 = bottom/peak, returns 0)
function pingPong(phase01) {
  const p = ((phase01 % 1) + 1) % 1;
  return p < 0.5 ? easeInOut(p * 2) : easeInOut((1 - p) * 2);
}

// Standing base skeleton helper (world meters: y up, floor y=0, facing +Z)
function makeStanding(extra = {}) {
  const hipY = extra.hipY ?? 0.92;
  const torsoLean = extra.torsoLean ?? 0.04; // forward +Z lean in rad
  const torsoLen = 0.52;
  const shY = hipY + Math.cos(torsoLean) * torsoLen;
  const shZ = (extra.hipZ ?? 0) + Math.sin(torsoLean) * torsoLen;
  const hipZ = extra.hipZ ?? 0;
  const hipW = 0.135;
  const shW = 0.195;
  const kneeZ = extra.kneeZ ?? 0.06;
  const kneeY = extra.kneeY ?? 0.49;
  const footX = extra.footX ?? 0.16;
  const footY = extra.footY ?? 0.06;
  const ankleZ = extra.ankleZ ?? 0;
  const toeZ = ankleZ + 0.15;

  const joints = {
    head: [0, shY + 0.22, shZ + Math.sin(torsoLean) * 0.08],
    neck: [0, shY + 0.06, shZ + 0.01],
    lSh: [-shW, shY, shZ],
    rSh: [shW, shY, shZ],
    lHip: [-hipW, hipY, hipZ],
    rHip: [hipW, hipY, hipZ],
    lKnee: [-footX * 1.05, kneeY, kneeZ],
    rKnee: [footX * 1.05, kneeY, kneeZ],
    lAnk: [-footX, footY, ankleZ],
    rAnk: [footX, footY, ankleZ],
    lToe: [-footX, Math.max(0.01, footY - 0.045), toeZ],
    rToe: [footX, Math.max(0.01, footY - 0.045), toeZ],
    lElb: [-shW - 0.07, shY - 0.24, shZ + 0.05],
    rElb: [shW + 0.07, shY - 0.24, shZ + 0.05],
    lWr: [-shW - 0.05, shY - 0.45, shZ + 0.11],
    rWr: [shW + 0.05, shY - 0.45, shZ + 0.11],
  };
  return joints;
}

export const EXERCISE_ANIMS = {
  goblet_squat: {
    cycleSec: 3.0,
    downLabel: 'HẠ XUỐNG · HÍT VÀO',
    upLabel: 'ĐẨY LÊN · THỞ RA',
    equipment: 'goblet',
    arrow: { from: [0, 1.38, -0.35], to: [0, 0.85, -0.35] },
    pose(p) {
      const k = pingPong(p);
      const j = makeStanding({
        hipY: lerp(0.92, 0.50, k),
        hipZ: lerp(0, -0.22, k),
        torsoLean: lerp(0.05, 0.48, k),
        kneeY: lerp(0.49, 0.48, k),
        kneeZ: lerp(0.03, 0.24, k),
        footX: 0.19,
      });
      // Hands holding dumbbell/kettlebell at chest
      const chestY = (j.lSh[1] + j.rSh[1]) / 2 - 0.12;
      const chestZ = (j.lSh[2] + j.rSh[2]) / 2 + 0.19;
      j.lElb = [-0.21, chestY - 0.12, chestZ - 0.05];
      j.rElb = [0.21, chestY - 0.12, chestZ - 0.05];
      j.lWr = [-0.07, chestY + 0.02, chestZ + 0.04];
      j.rWr = [0.07, chestY + 0.02, chestZ + 0.04];
      return { joints: j, gobletPos: [0, chestY + 0.01, chestZ + 0.05], phaseDown: p < 0.5 };
    },
  },

  back_squat: {
    cycleSec: 3.2,
    downLabel: 'HẠ HÔNG · GỒNG CORE',
    upLabel: 'ĐẠP GÓT · THỞ RA',
    equipment: 'barbell',
    arrow: { from: [0, 1.56, -0.36], to: [0, 1.05, -0.36] },
    pose(p) {
      const k = pingPong(p);
      const j = makeStanding({
        hipY: lerp(0.92, 0.49, k),
        hipZ: lerp(0, -0.24, k),
        torsoLean: lerp(0.06, 0.56, k),
        kneeY: lerp(0.49, 0.47, k),
        kneeZ: lerp(0.03, 0.23, k),
        footX: 0.20,
      });
      const barY = j.lSh[1] + 0.04;
      const barZ = j.lSh[2] - 0.06;
      j.lElb = [-0.31, barY - 0.20, barZ - 0.04];
      j.rElb = [0.31, barY - 0.20, barZ - 0.04];
      j.lWr = [-0.34, barY, barZ];
      j.rWr = [0.34, barY, barZ];
      return { joints: j, bar: { left: [-0.88, barY, barZ], right: [0.88, barY, barZ], plateR: 0.21 }, phaseDown: p < 0.5 };
    },
  },

  glute_bridge: {
    cycleSec: 2.8,
    downLabel: 'NÂNG HÔNG · SIẾT MÔNG',
    upLabel: 'HẠ CHẬM · HÍT VÀO',
    equipment: 'mat',
    arrow: { from: [0, 0.14, 0.05], to: [0, 0.56, 0.05] },
    pose(p) {
      const k = pingPong(p);
      const hipY = lerp(0.10, 0.42, k);
      const j = {
        head: [0, 0.13, -0.74],
        neck: [0, 0.10, -0.58],
        lSh: [-0.19, 0.09, -0.49],
        rSh: [0.19, 0.09, -0.49],
        lHip: [-0.14, hipY, 0.02],
        rHip: [0.14, hipY, 0.02],
        lKnee: [-0.15, 0.44, 0.36],
        rKnee: [0.15, 0.44, 0.36],
        lAnk: [-0.15, 0.06, 0.58],
        rAnk: [0.15, 0.06, 0.58],
        lToe: [-0.15, 0.02, 0.72],
        rToe: [0.15, 0.02, 0.72],
        lElb: [-0.28, 0.06, -0.22],
        rElb: [0.28, 0.06, -0.22],
        lWr: [-0.28, 0.04, 0.08],
        rWr: [0.28, 0.04, 0.08],
      };
      return { joints: j, phaseDown: p < 0.5, centerY: 0.30 };
    },
  },

  calf_raise: {
    cycleSec: 2.6,
    downLabel: 'NHÓN CAO · SIẾT BẮP',
    upLabel: 'HẠ CHẬM 3s',
    equipment: 'dumbbell',
    arrow: { from: [0.42, 0.10, 0], to: [0.42, 0.32, 0] },
    pose(p) {
      const k = pingPong(p);
      const lift = lerp(0, 0.13, k);
      const j = makeStanding({
        hipY: 0.92 + lift,
        kneeY: 0.49 + lift,
        footY: 0.06 + lift,
        footX: 0.13,
        kneeZ: 0.01,
        ankleZ: -0.02,
      });
      j.lToe = [-0.13, 0.015, 0.13];
      j.rToe = [0.13, 0.015, 0.13];
      j.lElb = [-0.25, j.lSh[1] - 0.25, 0.02];
      j.rElb = [0.25, j.rSh[1] - 0.25, 0.02];
      j.lWr = [-0.26, j.lSh[1] - 0.49, 0.04];
      j.rWr = [0.26, j.rSh[1] - 0.49, 0.04];
      return { joints: j, dumbbells: [j.lWr, j.rWr], phaseDown: p < 0.5 };
    },
  },

  dead_bug: {
    cycleSec: 3.6,
    downLabel: 'DUỖI TAY CHÂN ĐỐI BÊN',
    upLabel: 'THU VỀ · ÉP LƯNG',
    equipment: 'mat',
    pose(p) {
      const phaseA = Math.sin(p * Math.PI * 2);
      const extR = Math.max(0, phaseA); // right leg + left arm extend
      const extL = Math.max(0, -phaseA); // left leg + right arm extend
      const j = {
        head: [0, 0.14, -0.66],
        neck: [0, 0.10, -0.50],
        lSh: [-0.18, 0.10, -0.42],
        rSh: [0.18, 0.10, -0.42],
        lHip: [-0.13, 0.10, 0.08],
        rHip: [0.13, 0.10, 0.08],
        lKnee: [-0.14, lerp(0.46, 0.18, extL), lerp(0.08, 0.46, extL)],
        rKnee: [0.14, lerp(0.46, 0.18, extR), lerp(0.08, 0.46, extR)],
        lAnk: [-0.14, lerp(0.46, 0.14, extL), lerp(0.44, 0.86, extL)],
        rAnk: [0.14, lerp(0.46, 0.14, extR), lerp(0.44, 0.86, extR)],
        lToe: [-0.14, lerp(0.57, 0.25, extL), lerp(0.46, 0.90, extL)],
        rToe: [0.14, lerp(0.57, 0.25, extR), lerp(0.46, 0.90, extR)],
        lElb: [-0.20, lerp(0.36, 0.19, extR), lerp(-0.42, -0.66, extR)],
        rElb: [0.20, lerp(0.36, 0.19, extL), lerp(-0.42, -0.66, extL)],
        lWr: [-0.20, lerp(0.60, 0.18, extR), lerp(-0.42, -0.92, extR)],
        rWr: [0.20, lerp(0.60, 0.18, extL), lerp(-0.42, -0.92, extL)],
      };
      return { joints: j, phaseDown: phaseA >= 0, centerY: 0.34 };
    },
  },

  push_up: {
    cycleSec: 2.6,
    downLabel: 'HẠ NGỰC · HÍT VÀO',
    upLabel: 'ĐẨY MẠNH · THỞ RA',
    equipment: 'mat',
    arrow: { from: [0.42, 0.56, 0.32], to: [0.42, 0.22, 0.32] },
    pose(p) {
      const k = pingPong(p);
      const shY = lerp(0.54, 0.22, k);
      const hipY = lerp(0.34, 0.17, k);
      const j = {
        head: [0, shY + 0.08, 0.62],
        neck: [0, shY + 0.03, 0.45],
        lSh: [-0.20, shY, 0.36],
        rSh: [0.20, shY, 0.36],
        lHip: [-0.14, hipY, -0.14],
        rHip: [0.14, hipY, -0.14],
        lKnee: [-0.13, lerp(0.20, 0.11, k), -0.46],
        rKnee: [0.13, lerp(0.20, 0.11, k), -0.46],
        lAnk: [-0.12, 0.08, -0.78],
        rAnk: [0.12, 0.08, -0.78],
        lToe: [-0.12, 0.02, -0.76],
        rToe: [0.12, 0.02, -0.76],
        lElb: [lerp(-0.27, -0.40, k), lerp(0.31, 0.24, k), lerp(0.34, 0.22, k)],
        rElb: [lerp(0.27, 0.40, k), lerp(0.31, 0.24, k), lerp(0.34, 0.22, k)],
        lWr: [-0.26, 0.03, 0.38],
        rWr: [0.26, 0.03, 0.38],
      };
      return { joints: j, phaseDown: p < 0.5, centerY: 0.30 };
    },
  },

  rdl: {
    cycleSec: 3.4,
    downLabel: 'ĐẨY HÔNG SAU · HÍT VÀO',
    upLabel: 'SIẾT MÔNG LÊN · THỞ RA',
    equipment: 'barbell',
    arrow: { from: [0, 0.90, -0.35], to: [0, 0.56, -0.48] },
    pose(p) {
      const k = pingPong(p);
      const j = makeStanding({
        hipY: lerp(0.92, 0.80, k),
        hipZ: lerp(0, -0.24, k),
        torsoLean: lerp(0.05, 1.18, k),
        kneeY: lerp(0.49, 0.46, k),
        kneeZ: lerp(0.02, -0.02, k),
        footX: 0.14,
      });
      const handY = lerp(0.75, 0.35, k);
      const handZ = lerp(0.14, 0.22, k);
      j.lElb = [-0.22, lerp(j.lSh[1] - 0.22, (j.lSh[1] + handY) / 2, k), lerp(j.lSh[2] + 0.06, handZ - 0.04, k)];
      j.rElb = [0.22, lerp(j.rSh[1] - 0.22, (j.rSh[1] + handY) / 2, k), lerp(j.rSh[2] + 0.06, handZ - 0.04, k)];
      j.lWr = [-0.24, handY, handZ];
      j.rWr = [0.24, handY, handZ];
      return { joints: j, bar: { left: [-0.88, handY, handZ], right: [0.88, handY, handZ], plateR: 0.20 }, phaseDown: p < 0.5 };
    },
  },

  split_squat: {
    cycleSec: 3.0,
    downLabel: 'HẠ GỐI SAU · GIỮ THẲNG',
    upLabel: 'ĐẠP CHÂN TRƯỚC LÊN',
    equipment: 'dumbbell',
    arrow: { from: [0.40, 1.18, 0.08], to: [0.40, 0.72, 0.08] },
    pose(p) {
      const k = pingPong(p);
      const hipY = lerp(0.92, 0.56, k);
      const lean = lerp(0.08, 0.22, k);
      const shY = hipY + Math.cos(lean) * 0.52;
      const shZ = Math.sin(lean) * 0.52;
      const j = {
        head: [0, shY + 0.22, shZ + 0.02],
        neck: [0, shY + 0.06, shZ + 0.01],
        lSh: [-0.19, shY, shZ],
        rSh: [0.19, shY, shZ],
        lHip: [-0.13, hipY, 0],
        rHip: [0.13, hipY, 0],
        // Right leg forward
        rKnee: [0.14, lerp(0.50, 0.49, k), lerp(0.24, 0.40, k)],
        rAnk: [0.14, 0.06, 0.36],
        rToe: [0.14, 0.02, 0.51],
        // Left leg rear elevated / split
        lKnee: [-0.14, lerp(0.52, 0.16, k), lerp(-0.22, -0.20, k)],
        lAnk: [-0.14, lerp(0.32, 0.32, k), -0.58],
        lToe: [-0.14, 0.28, -0.68],
        lElb: [-0.24, shY - 0.25, shZ + 0.02],
        rElb: [0.24, shY - 0.25, shZ + 0.02],
        lWr: [-0.25, shY - 0.48, shZ + 0.05],
        rWr: [0.25, shY - 0.48, shZ + 0.05],
      };
      return { joints: j, dumbbells: [j.lWr, j.rWr], phaseDown: p < 0.5 };
    },
  },

  barbell_row: {
    cycleSec: 2.6,
    downLabel: 'KÉO TẠ VỀ RỐN · SIẾT LƯNG',
    upLabel: 'HẠ CÓ KIỂM SOÁT',
    equipment: 'barbell',
    arrow: { from: [0, 0.46, 0.30], to: [0, 0.80, 0.16] },
    pose(p) {
      const k = pingPong(p);
      const j = makeStanding({
        hipY: 0.82,
        hipZ: -0.20,
        torsoLean: 0.96,
        kneeY: 0.46,
        kneeZ: 0.08,
        footX: 0.16,
      });
      const barY = lerp(0.46, 0.80, k);
      const barZ = lerp(0.28, 0.10, k);
      j.lElb = [-0.27, lerp(0.69, 0.96, k), lerp(0.24, -0.05, k)];
      j.rElb = [0.27, lerp(0.69, 0.96, k), lerp(0.24, -0.05, k)];
      j.lWr = [-0.29, barY, barZ];
      j.rWr = [0.29, barY, barZ];
      return { joints: j, bar: { left: [-0.88, barY, barZ], right: [0.88, barY, barZ], plateR: 0.19 }, phaseDown: p < 0.5 };
    },
  },

  side_plank: {
    cycleSec: 3.4,
    downLabel: 'GIỮ THẲNG · SIẾT HÔNG',
    upLabel: 'THỞ ĐỀU · CHỐNG XOAY',
    equipment: 'mat',
    pose(p) {
      const breathe = Math.sin(p * Math.PI * 2) * 0.025;
      const hipY = 0.32 + breathe;
      const j = {
        head: [0, 0.52 + breathe, 0.62],
        neck: [0, 0.48 + breathe, 0.46],
        lSh: [0.02, 0.58 + breathe, 0.36],
        rSh: [-0.02, 0.34 + breathe, 0.36],
        lHip: [0.02, hipY + 0.11, -0.10],
        rHip: [-0.02, hipY - 0.08, -0.10],
        lKnee: [0.01, 0.28 + breathe * 0.5, -0.45],
        rKnee: [-0.01, 0.17 + breathe * 0.5, -0.45],
        lAnk: [0.01, 0.14, -0.78],
        rAnk: [-0.01, 0.06, -0.78],
        lToe: [0.08, 0.14, -0.84],
        rToe: [0.07, 0.06, -0.84],
        // Right elbow supports body on floor; left arm reaches skyward
        rElb: [-0.04, 0.06, 0.38],
        rWr: [0.16, 0.04, 0.48],
        lElb: [0.04, 0.84 + breathe, 0.36],
        lWr: [0.05, 1.08 + breathe, 0.36],
      };
      return { joints: j, phaseDown: breathe >= 0, centerY: 0.46 };
    },
  },

  deadlift: {
    cycleSec: 3.4,
    downLabel: 'ĐẠP SÀN · KÉO DỨT KHOÁT',
    upLabel: 'HẠ SÁT ỐNG ĐỒNG',
    equipment: 'barbell',
    arrow: { from: [0, 0.24, 0.28], to: [0, 0.78, 0.22] },
    pose(p) {
      const k = pingPong(p); // 0 = standing top, 1 = floor start
      const j = makeStanding({
        hipY: lerp(0.92, 0.58, k),
        hipZ: lerp(0, -0.32, k),
        torsoLean: lerp(0.04, 1.06, k),
        kneeY: lerp(0.49, 0.45, k),
        kneeZ: lerp(0.02, 0.18, k),
        footX: 0.18,
      });
      const barY = lerp(0.75, 0.22, k);
      const barZ = lerp(0.16, 0.22, k);
      j.lElb = [-0.26, (j.lSh[1] + barY) / 2, (j.lSh[2] + barZ) / 2];
      j.rElb = [0.26, (j.lSh[1] + barY) / 2, (j.rSh[2] + barZ) / 2];
      j.lWr = [-0.29, barY, barZ];
      j.rWr = [0.29, barY, barZ];
      return { joints: j, bar: { left: [-0.90, barY, barZ], right: [0.90, barY, barZ], plateR: 0.22 }, phaseDown: p < 0.5 };
    },
  },

  single_leg_rdl: {
    cycleSec: 3.4,
    downLabel: 'GẬP HÔNG · CHÂN SAU THẲNG',
    upLabel: 'SIẾT MÔNG ĐỨNG LÊN',
    equipment: 'dumbbell',
    pose(p) {
      const k = pingPong(p);
      const lean = lerp(0.05, 1.24, k);
      const hipY = 0.90;
      const shY = hipY + Math.cos(lean) * 0.52;
      const shZ = Math.sin(lean) * 0.52;
      const j = {
        head: [0, shY + 0.18 * Math.cos(lean), shZ + 0.20 * Math.sin(lean)],
        neck: [0, shY + 0.05 * Math.cos(lean), shZ + 0.06 * Math.sin(lean)],
        lSh: [-0.19, shY, shZ],
        rSh: [0.19, shY, shZ],
        lHip: [-0.13, hipY, 0],
        rHip: [0.13, hipY, 0],
        // Standing right leg
        rKnee: [0.13, 0.48, lerp(0.02, 0.06, k)],
        rAnk: [0.13, 0.06, 0],
        rToe: [0.13, 0.02, 0.15],
        // Extended back left leg
        lKnee: [-0.13, lerp(0.49, 0.80, k), lerp(0, -0.44, k)],
        lAnk: [-0.13, lerp(0.06, 0.72, k), lerp(0, -0.84, k)],
        lToe: [-0.13, lerp(0.02, 0.59, k), lerp(0.14, -0.88, k)],
        lElb: [-0.20, lerp(shY - 0.24, 0.62, k), lerp(shZ + 0.03, shZ - 0.02, k)],
        rElb: [0.20, lerp(shY - 0.24, 0.62, k), lerp(shZ + 0.03, shZ - 0.02, k)],
        lWr: [-0.20, lerp(shY - 0.48, 0.36, k), lerp(shZ + 0.06, shZ - 0.02, k)],
        rWr: [0.20, lerp(shY - 0.48, 0.36, k), lerp(shZ + 0.06, shZ - 0.02, k)],
      };
      return { joints: j, dumbbells: [j.lWr, j.rWr], phaseDown: p < 0.5 };
    },
  },

  pogo_jump: {
    cycleSec: 1.0,
    downLabel: 'TIẾP ĐẤT MŨI CHÂN <0.2s',
    upLabel: 'BẬT LÒ XO NHANH',
    equipment: 'none',
    arrow: { from: [0.40, 0.12, 0], to: [0.40, 0.48, 0] },
    pose(p) {
      // Quick bounce curve
      const s = Math.sin(p * Math.PI);
      const air = Math.pow(Math.max(0, s), 0.75) * 0.26;
      const crouch = p < 0.15 || p > 0.85 ? 0.06 : 0;
      const j = makeStanding({
        hipY: 0.92 + air - crouch,
        kneeY: 0.49 + air - crouch * 0.5,
        kneeZ: 0.03 + crouch * 1.1,
        footY: 0.06 + air,
        footX: 0.12,
      });
      j.lToe = [-0.12, Math.max(0.015, 0.02 + air - (air > 0.03 ? 0.03 : 0)), 0.13];
      j.rToe = [0.12, Math.max(0.015, 0.02 + air - (air > 0.03 ? 0.03 : 0)), 0.13];
      j.lElb = [-0.25, j.lSh[1] - 0.22 + air * 0.15, 0.06];
      j.rElb = [0.25, j.rSh[1] - 0.22 + air * 0.15, 0.06];
      j.lWr = [-0.23, j.lSh[1] - 0.05 + air * 0.25, 0.22];
      j.rWr = [0.23, j.rSh[1] - 0.05 + air * 0.25, 0.22];
      return { joints: j, phaseDown: p < 0.5, centerY: 0.96 };
    },
  },

  box_jump: {
    cycleSec: 2.8,
    downLabel: 'LẤY ĐÀ · VUNG TAY BẬT',
    upLabel: 'TIẾP ĐẤT ÊM TRÊN BỤC',
    equipment: 'box',
    pose(p) {
      let hipY = 0.92, hipZ = -0.38, lean = 0.08, kneeY = 0.49, kneeZ = -0.34, footY = 0.06, footZ = -0.38;
      let armLift = 0;
      if (p < 0.24) {
        const k = easeInOut(p / 0.24);
        hipY = lerp(0.92, 0.62, k);
        hipZ = lerp(-0.38, -0.52, k);
        lean = lerp(0.08, 0.65, k);
        kneeZ = lerp(-0.34, -0.22, k);
        armLift = lerp(0, -0.45, k);
      } else if (p < 0.56) {
        const t = (p - 0.24) / 0.32;
        const arc = Math.sin(t * Math.PI);
        hipY = lerp(0.62, 1.05, t) + arc * 0.32;
        hipZ = lerp(-0.52, 0.22, t);
        lean = lerp(0.65, 0.35, t);
        footY = lerp(0.06, 0.52, t) + arc * 0.24;
        footZ = lerp(-0.38, 0.28, t);
        kneeY = footY + 0.34 + arc * 0.14;
        kneeZ = footZ + 0.18;
        armLift = lerp(-0.45, 0.55, Math.min(1, t * 1.4));
      } else if (p < 0.80) {
        const k = easeInOut((p - 0.56) / 0.24);
        hipY = lerp(1.05, 1.38, k);
        hipZ = lerp(0.22, 0.28, k);
        lean = lerp(0.35, 0.08, k);
        footY = 0.52;
        footZ = 0.28;
        kneeY = lerp(0.88, 0.95, k);
        kneeZ = lerp(0.42, 0.30, k);
        armLift = lerp(0.55, 0, k);
      } else {
        const k = easeInOut((p - 0.80) / 0.20);
        hipY = lerp(1.38, 0.92, k);
        hipZ = lerp(0.28, -0.38, k);
        lean = 0.08;
        footY = lerp(0.52, 0.06, k);
        footZ = lerp(0.28, -0.38, k);
        kneeY = footY + 0.43;
        kneeZ = footZ + 0.04;
      }
      const shY = hipY + Math.cos(lean) * 0.52;
      const shZ = hipZ + Math.sin(lean) * 0.52;
      const j = {
        head: [0, shY + 0.22, shZ + 0.03],
        neck: [0, shY + 0.06, shZ + 0.01],
        lSh: [-0.19, shY, shZ],
        rSh: [0.19, shY, shZ],
        lHip: [-0.13, hipY, hipZ],
        rHip: [0.13, hipY, hipZ],
        lKnee: [-0.14, kneeY, kneeZ],
        rKnee: [0.14, kneeY, kneeZ],
        lAnk: [-0.14, footY, footZ],
        rAnk: [0.14, footY, footZ],
        lToe: [-0.14, footY - 0.04, footZ + 0.14],
        rToe: [0.14, footY - 0.04, footZ + 0.14],
        lElb: [-0.25, shY - 0.18 + armLift * 0.35, shZ + armLift * 0.30],
        rElb: [0.25, shY - 0.18 + armLift * 0.35, shZ + armLift * 0.30],
        lWr: [-0.24, shY - 0.30 + armLift * 0.65, shZ + armLift * 0.48 + 0.08],
        rWr: [0.24, shY - 0.30 + armLift * 0.65, shZ + armLift * 0.48 + 0.08],
      };
      return { joints: j, phaseDown: p < 0.56, centerY: 0.92 };
    },
  },

  leg_raise: {
    cycleSec: 3.0,
    downLabel: 'NÂNG CHÂN · CUỘN CHẬU',
    upLabel: 'HẠ CHẬM · KHÔNG ĐUNG ĐƯA',
    equipment: 'pullbar',
    arrow: { from: [0.38, 0.36, 0.36], to: [0.38, 0.92, 0.42] },
    pose(p) {
      const k = pingPong(p);
      const barY = 1.92;
      const shY = 1.46;
      const hipY = 0.94;
      const legAng = lerp(0.05, 1.52, k);
      const j = {
        head: [0, shY + 0.18, 0.02],
        neck: [0, shY + 0.05, 0.01],
        lSh: [-0.21, shY, 0],
        rSh: [0.21, shY, 0],
        lElb: [-0.24, barY - 0.24, 0],
        rElb: [0.24, barY - 0.24, 0],
        lWr: [-0.27, barY, 0],
        rWr: [0.27, barY, 0],
        lHip: [-0.13, hipY, lerp(0, 0.05, k)],
        rHip: [0.13, hipY, lerp(0, 0.05, k)],
        lKnee: [-0.13, hipY - Math.cos(legAng) * 0.42, lerp(0, 0.05, k) + Math.sin(legAng) * 0.42],
        rKnee: [0.13, hipY - Math.cos(legAng) * 0.42, lerp(0, 0.05, k) + Math.sin(legAng) * 0.42],
        lAnk: [-0.13, hipY - Math.cos(legAng) * 0.80, lerp(0, 0.05, k) + Math.sin(legAng) * 0.80],
        rAnk: [0.13, hipY - Math.cos(legAng) * 0.80, lerp(0, 0.05, k) + Math.sin(legAng) * 0.80],
        lToe: [-0.13, hipY - Math.cos(legAng) * 0.85 + 0.08 * Math.sin(legAng), lerp(0, 0.05, k) + Math.sin(legAng) * 0.85 + 0.10 * Math.cos(legAng)],
        rToe: [0.13, hipY - Math.cos(legAng) * 0.85 + 0.08 * Math.sin(legAng), lerp(0, 0.05, k) + Math.sin(legAng) * 0.85 + 0.10 * Math.cos(legAng)],
      };
      return { joints: j, phaseDown: p < 0.5, centerY: 1.0 };
    },
  },
};

// --- Dual-View Anatomical Muscle Body Map SVG (Front & Back) ---
export function renderMuscleBodyMapSvg(primaryMuscles = [], secondaryMuscles = []) {
  const prim = new Set(Array.isArray(primaryMuscles) ? primaryMuscles : []);
  const sec = new Set(Array.isArray(secondaryMuscles) ? secondaryMuscles : []);
  const cls = (m) => {
    if (prim.has(m)) return 'muscle-group muscle-primary';
    if (sec.has(m)) return 'muscle-group muscle-secondary';
    return 'muscle-group';
  };

  return `<svg class="gym-muscle-svg" viewBox="0 0 280 206" role="img" aria-label="Bản đồ nhóm cơ mặt trước và mặt sau">
  <defs>
    <filter id="glow-primary" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="2.2" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <linearGradient id="body-shell" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1e2431"/>
      <stop offset="100%" stop-color="#12161f"/>
    </linearGradient>
  </defs>

  <!-- FRONT VIEW (cx = 72) -->
  <g transform="translate(72, 12)">
    <text x="0" y="188" text-anchor="middle" class="muscle-label">TRƯỚC</text>
    <!-- Head & Neck -->
    <ellipse cx="0" cy="14" rx="10" ry="12" fill="url(#body-shell)" stroke="#394358" stroke-width="1"/>
    <rect x="-4.5" y="25" width="9" height="7" rx="2" fill="url(#body-shell)" stroke="#394358" stroke-width="0.9"/>
    <!-- Torso base silhouette -->
    <path d="M-21 33 Q-24 55 -16 74 L-18 96 L18 96 L16 74 Q24 55 21 33 Z" fill="url(#body-shell)" stroke="#333c4f" stroke-width="1"/>
    <!-- Shoulders (Front Deltoids) -->
    <path class="${cls('shoulders')}" d="M-20 32 C-28 33 -32 40 -30 49 L-22 49 C-22 42 -21 36 -18 33 Z"/>
    <path class="${cls('shoulders')}" d="M20 32 C28 33 32 40 30 49 L22 49 C22 42 21 36 18 33 Z"/>
    <!-- Chest (Pectorals) -->
    <path class="${cls('chest')}" d="M-19 36 C-12 34 -3 35 -1 39 L-1 54 C-7 57 -15 55 -20 50 Z"/>
    <path class="${cls('chest')}" d="M19 36 C12 34 3 35 1 39 L1 54 C7 57 15 55 20 50 Z"/>
    <!-- Arms (Biceps & Forearms) -->
    <path class="${cls('arms')}" d="M-29 50 L-22 50 L-25 71 L-32 70 Z"/>
    <path class="${cls('arms')}" d="M-32 72 L-25 73 L-29 94 L-35 93 Z"/>
    <path class="${cls('arms')}" d="M29 50 L22 50 L25 71 L32 70 Z"/>
    <path class="${cls('arms')}" d="M32 72 L25 73 L29 94 L35 93 Z"/>
    <!-- Hands -->
    <ellipse cx="-33" cy="99" rx="3.4" ry="5" fill="#181d27" stroke="#394358" stroke-width="0.9"/>
    <ellipse cx="33" cy="99" rx="3.4" ry="5" fill="#181d27" stroke="#394358" stroke-width="0.9"/>
    <!-- Core (Abs 6-pack + Obliques) -->
    <g class="${cls('core')}">
      <rect x="-9.5" y="56.5" width="8.5" height="8" rx="2"/>
      <rect x="1" y="56.5" width="8.5" height="8" rx="2"/>
      <rect x="-9" y="66" width="8" height="8" rx="2"/>
      <rect x="1" y="66" width="8" height="8" rx="2"/>
      <path d="M-8.5 75.5 H-1 V85 L-7 82 Z"/>
      <path d="M8.5 75.5 H1 V85 L7 82 Z"/>
      <path d="M-19 56 Q-14 68 -13 85 L-17 83 Q-20 68 -21 57 Z"/>
      <path d="M19 56 Q14 68 13 85 L17 83 Q20 68 21 57 Z"/>
    </g>
    <!-- Pelvis -->
    <path d="M-17 86 L0 97 L17 86 L15 99 L0 103 L-15 99 Z" fill="#181d27" stroke="#394358" stroke-width="0.9"/>
    <!-- Quads -->
    <g class="${cls('quads')}">
      <path d="M-19 98 C-21 112 -19 125 -15 135 L-7 135 C-4 123 -3 111 -5 100 Z"/>
      <path d="M19 98 C21 112 19 125 15 135 L7 135 C4 123 3 111 5 100 Z"/>
    </g>
    <!-- Knees -->
    <ellipse cx="-11" cy="138" rx="4.2" ry="3.4" fill="#181d27" stroke="#394358" stroke-width="0.8"/>
    <ellipse cx="11" cy="138" rx="4.2" ry="3.4" fill="#181d27" stroke="#394358" stroke-width="0.8"/>
    <!-- Calves (Front view) -->
    <g class="${cls('calves')}">
      <path d="M-15 142 C-17 151 -15 161 -13 170 L-8 170 C-6 161 -6 151 -8 142 Z"/>
      <path d="M15 142 C17 151 15 161 13 170 L8 170 C6 161 6 151 8 142 Z"/>
    </g>
    <!-- Feet -->
    <ellipse cx="-11" cy="173" rx="5.5" ry="2.8" fill="#181d27" stroke="#394358" stroke-width="0.9"/>
    <ellipse cx="11" cy="173" rx="5.5" ry="2.8" fill="#181d27" stroke="#394358" stroke-width="0.9"/>
  </g>

  <!-- Subtle Center Divider -->
  <line x1="140" y1="20" x2="140" y2="178" stroke="#2c3547" stroke-width="1" stroke-dasharray="3 4"/>

  <!-- BACK VIEW (cx = 208) -->
  <g transform="translate(208, 12)">
    <text x="0" y="188" text-anchor="middle" class="muscle-label">SAU</text>
    <!-- Head & Neck -->
    <ellipse cx="0" cy="14" rx="10" ry="12" fill="url(#body-shell)" stroke="#394358" stroke-width="1"/>
    <rect x="-4.5" y="25" width="9" height="7" rx="2" fill="url(#body-shell)" stroke="#394358" stroke-width="0.9"/>
    <!-- Torso base -->
    <path d="M-21 33 Q-24 55 -16 74 L-18 96 L18 96 L16 74 Q24 55 21 33 Z" fill="url(#body-shell)" stroke="#333c4f" stroke-width="1"/>
    <!-- Back (Traps + Lats + Erectors) -->
    <g class="${cls('back')}">
      <path d="M-13 31 L0 26 L13 31 L10 42 L0 48 L-10 42 Z"/>
      <path d="M-20 40 C-17 48 -11 56 -2 56 L-2 77 L-14 75 C-19 63 -22 50 -20 40 Z"/>
      <path d="M20 40 C17 48 11 56 2 56 L2 77 L14 75 C19 63 22 50 20 40 Z"/>
    </g>
    <!-- Shoulders (Rear Delts) -->
    <path class="${cls('shoulders')}" d="M-20 32 C-28 33 -32 40 -30 49 L-22 49 C-22 42 -21 36 -18 33 Z"/>
    <path class="${cls('shoulders')}" d="M20 32 C28 33 32 40 30 49 L22 49 C22 42 21 36 18 33 Z"/>
    <!-- Arms (Triceps + Forearms) -->
    <path class="${cls('arms')}" d="M-29 50 L-22 50 L-25 71 L-32 70 Z"/>
    <path class="${cls('arms')}" d="M-32 72 L-25 73 L-29 94 L-35 93 Z"/>
    <path class="${cls('arms')}" d="M29 50 L22 50 L25 71 L32 70 Z"/>
    <path class="${cls('arms')}" d="M32 72 L25 73 L29 94 L35 93 Z"/>
    <!-- Hands -->
    <ellipse cx="-33" cy="99" rx="3.4" ry="5" fill="#181d27" stroke="#394358" stroke-width="0.9"/>
    <ellipse cx="33" cy="99" rx="3.4" ry="5" fill="#181d27" stroke="#394358" stroke-width="0.9"/>
    <!-- Glutes -->
    <g class="${cls('glutes')}">
      <path d="M-17 80 C-10 78 -3 79 -1 83 L-1 101 C-10 103 -18 99 -19 91 Z"/>
      <path d="M17 80 C10 78 3 79 1 83 L1 101 C10 103 18 99 19 91 Z"/>
    </g>
    <!-- Hamstrings -->
    <g class="${cls('hamstrings')}">
      <path d="M-18 102 C-20 115 -18 127 -15 136 L-7 136 C-4 125 -4 114 -6 102 Z"/>
      <path d="M18 102 C20 115 18 127 15 136 L7 136 C4 125 4 114 6 102 Z"/>
    </g>
    <!-- Calves (Gastrocnemius + Soleus) -->
    <g class="${cls('calves')}">
      <path d="M-15 141 C-19 149 -17 161 -13 170 L-8 170 C-5 161 -5 149 -8 141 Z"/>
      <path d="M15 141 C19 149 17 161 13 170 L8 170 C5 161 5 149 8 141 Z"/>
    </g>
    <!-- Feet -->
    <ellipse cx="-11" cy="173" rx="5.5" ry="2.8" fill="#181d27" stroke="#394358" stroke-width="0.9"/>
    <ellipse cx="11" cy="173" rx="5.5" ry="2.8" fill="#181d27" stroke="#394358" stroke-width="0.9"/>
  </g>
</svg>`;
}

// --- 3D-Shaded Canvas Biomechanical Exercise Player ---
export class GymExercisePlayer {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.ctx = canvas?.getContext ? canvas.getContext('2d') : null;
    this.theme = opts.theme === 'light' ? 'light' : 'dark';
    this.exercise = opts.exercise || null;
    this.playing = true;
    this.speed = 1;
    this.angle = 'three_quarter';
    this.customYaw = null;
    this.customPitch = null;
    this.dragging = false;
    this.dragStartX = 0;
    this.dragStartY = 0;
    this.dragBaseYaw = 0;
    this.dragBasePitch = 0;
    this.rafId = 0;
    this.lastTs = 0;
    this.elapsed = 0;
    this.width = 340;
    this.height = 225;
    this.onStateChange = opts.onStateChange || (() => {});
    this._bindDragEvents();
  }

  _bindDragEvents() {
    const c = this.canvas;
    if (!c || typeof c.addEventListener !== 'function') return;
    this._onPointerDown = (e) => {
      if (e.button && e.button !== 0) return;
      const cur = this._getCameraAngles();
      this.dragging = true;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      this.dragBaseYaw = cur.yaw;
      this.dragBasePitch = cur.pitch;
      try { c.setPointerCapture?.(e.pointerId); } catch { /* ignore */ }
    };
    this._onPointerMove = (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.dragStartX;
      const dy = e.clientY - this.dragStartY;
      this.customYaw = this.dragBaseYaw + dx * 0.012;
      this.customPitch = Math.max(-0.35, Math.min(0.75, this.dragBasePitch + dy * 0.008));
      this.angle = 'custom';
      this.renderFrame(this.elapsed);
      this.onStateChange(this.getState());
    };
    this._onPointerUp = () => {
      this.dragging = false;
    };
    c.addEventListener('pointerdown', this._onPointerDown);
    c.addEventListener('pointermove', this._onPointerMove);
    c.addEventListener('pointerup', this._onPointerUp);
    c.addEventListener('pointercancel', this._onPointerUp);
    c.addEventListener('pointerleave', this._onPointerUp);
  }

  rotateBy(deltaYaw = 0, deltaPitch = 0) {
    const cur = this._getCameraAngles();
    this.customYaw = cur.yaw + (Number(deltaYaw) || 0);
    this.customPitch = Math.max(-0.35, Math.min(0.75, cur.pitch + (Number(deltaPitch) || 0)));
    this.angle = 'custom';
    this.renderFrame(this.elapsed);
    this.onStateChange(this.getState());
  }

  _getCameraAngles() {
    if (this.angle === 'custom' && Number.isFinite(this.customYaw)) {
      return { yaw: this.customYaw, pitch: Number.isFinite(this.customPitch) ? this.customPitch : 0.16, label: '360°' };
    }
    return ANGLE_PRESETS[this.angle] || ANGLE_PRESETS.three_quarter;
  }

  setTheme(theme) {
    this.theme = theme === 'light' ? 'light' : 'dark';
    this.renderFrame(this.elapsed);
  }

  setExercise(ex) {
    this.exercise = ex || null;
    this.elapsed = 0;
    this.renderFrame(0);
    this.onStateChange(this.getState());
  }

  setPlaying(flag) {
    this.playing = Boolean(flag);
    if (this.playing) this.start();
    else {
      this._cancelRaf();
      this.renderFrame(this.elapsed);
    }
    this.onStateChange(this.getState());
  }

  togglePlay() {
    this.setPlaying(!this.playing);
    return this.playing;
  }

  cycleSpeed() {
    const idx = SPEED_ORDER.indexOf(this.speed);
    this.speed = SPEED_ORDER[(idx + 1) % SPEED_ORDER.length];
    this.onStateChange(this.getState());
    return this.speed;
  }

  setAngle(mode) {
    if (ANGLE_PRESETS[mode]) {
      this.angle = mode;
      this.customYaw = null;
      this.customPitch = null;
      this.renderFrame(this.elapsed);
      this.onStateChange(this.getState());
    }
  }

  cycleAngle() {
    const idx = ANGLE_ORDER.indexOf(this.angle);
    this.angle = idx === -1 ? 'three_quarter' : ANGLE_ORDER[(idx + 1) % ANGLE_ORDER.length];
    this.customYaw = null;
    this.customPitch = null;
    this.renderFrame(this.elapsed);
    this.onStateChange(this.getState());
    return this.angle;
  }

  getState() {
    return {
      playing: this.playing,
      speed: this.speed,
      angle: this.angle,
      angleLabel: this.angle === 'custom' ? '360°' : (ANGLE_PRESETS[this.angle]?.label || '3/4'),
    };
  }

  resize() {
    if (!this.canvas || !this.ctx) return;
    const rect = this.canvas.getBoundingClientRect ? this.canvas.getBoundingClientRect() : { width: 340, height: 200 };
    const w = Math.max(180, Math.round(rect.width || this.canvas.clientWidth || 340));
    const h = Math.max(140, Math.round(rect.height || this.canvas.clientHeight || 200));
    const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    if (this.ctx.setTransform) this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  start() {
    if (!this.ctx || !this.playing) return;
    if (this.rafId) return;
    if (typeof requestAnimationFrame !== 'function') return;
    this.resize();
    this.lastTs = 0;
    const tick = (ts) => {
      if (!this.playing) {
        this.rafId = 0;
        return;
      }
      if (this.lastTs > 0) {
        const dt = Math.min(0.08, (ts - this.lastTs) / 1000);
        this.elapsed += dt * this.speed;
      }
      this.lastTs = ts;
      this.renderFrame(this.elapsed);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    this._cancelRaf();
  }

  _cancelRaf() {
    if (this.rafId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.rafId);
    }
    this.rafId = 0;
    this.lastTs = 0;
  }

  destroy() {
    this.playing = false;
    this._cancelRaf();
    const c = this.canvas;
    if (c && typeof c.removeEventListener === 'function' && this._onPointerDown) {
      c.removeEventListener('pointerdown', this._onPointerDown);
      c.removeEventListener('pointermove', this._onPointerMove);
      c.removeEventListener('pointerup', this._onPointerUp);
      c.removeEventListener('pointercancel', this._onPointerUp);
      c.removeEventListener('pointerleave', this._onPointerUp);
    }
  }

  _project(pt, centerY = 0.86) {
    const preset = this._getCameraAngles();
    const cy = Math.cos(preset.yaw);
    const sy = Math.sin(preset.yaw);
    const cp = Math.cos(preset.pitch);
    const sp = Math.sin(preset.pitch);

    const x0 = pt[0];
    const y0 = pt[1] - centerY;
    const z0 = pt[2];

    // Rotate around Y (yaw)
    const x1 = x0 * cy - z0 * sy;
    const z1 = x0 * sy + z0 * cy;
    // Rotate around X (pitch)
    const y2 = y0 * cp - z1 * sp;
    const z2 = y0 * sp + z1 * cp;

    const camDist = 4.2;
    const persp = camDist / Math.max(1.2, camDist - z2);
    const scale = Math.min(this.width, this.height) * 0.49;

    return {
      x: this.width * 0.5 + x1 * scale * persp,
      y: this.height * 0.54 - y2 * scale * persp,
      z: z2,
      s: persp * scale,
    };
  }

  _segmentColor(muscleKey, primSet, secSet) {
    const isLight = this.theme === 'light';
    if (muscleKey && primSet.has(muscleKey)) {
      return { base: '#e52538', hi: '#ff707e', lo: '#7f111d', rim: 'rgba(255,140,152,0.55)', glow: true };
    }
    if (muscleKey && secSet.has(muscleKey)) {
      return { base: '#d4821a', hi: '#ffd080', lo: '#6d3e08', rim: 'rgba(255,214,138,0.35)', glow: false };
    }
    // Studio titanium / graphite athletic body
    return isLight
      ? { base: '#475569', hi: '#94a3b8', lo: '#1e293b', rim: 'rgba(255,255,255,0.28)', glow: false }
      : { base: '#3e4a5e', hi: '#7a8ca8', lo: '#1a202c', rim: 'rgba(226,232,240,0.24)', glow: false };
  }

  _drawCapsule(a, b, rA, rB, colors) {
    const ctx = this.ctx;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const pxA = Math.max(1.8, rA * a.s);
    const pxB = Math.max(1.8, rB * b.s);

    const mx = (a.x + b.x) * 0.5;
    const my = (a.y + b.y) * 0.5;
    const maxR = Math.max(pxA, pxB);
    const grad = ctx.createLinearGradient
      ? ctx.createLinearGradient(mx - nx * maxR, my - ny * maxR, mx + nx * maxR, my + ny * maxR)
      : null;
    if (grad && grad.addColorStop) {
      grad.addColorStop(0, colors.hi);
      grad.addColorStop(0.55, colors.base);
      grad.addColorStop(1, colors.lo);
    }

    ctx.save();
    if (colors.glow && 'shadowColor' in ctx) {
      ctx.shadowColor = 'rgba(255,42,60,0.45)';
      ctx.shadowBlur = 7;
    }
    const baseAng = Math.atan2(ny, nx);
    ctx.beginPath();
    ctx.moveTo(a.x + nx * pxA, a.y + ny * pxA);
    ctx.lineTo(b.x + nx * pxB, b.y + ny * pxB);
    ctx.arc(b.x, b.y, pxB, baseAng, baseAng + Math.PI, true);
    ctx.lineTo(a.x - nx * pxA, a.y - ny * pxA);
    ctx.arc(a.x, a.y, pxA, baseAng + Math.PI, baseAng, true);
    ctx.closePath();
    ctx.fillStyle = grad || colors.base;
    ctx.fill();
    ctx.restore();
  }

  _drawFloorGrid(centerY) {
    const ctx = this.ctx;
    const isLight = this.theme === 'light';
    ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.10)' : 'rgba(148,163,184,0.13)';
    ctx.lineWidth = 1;
    const step = 0.35;
    const extent = 1.4;
    for (let v = -extent; v <= extent + 0.01; v += step) {
      const a = this._project([v, 0, -extent], centerY);
      const b = this._project([v, 0, extent], centerY);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      const c = this._project([-extent, 0, v], centerY);
      const d = this._project([extent, 0, v], centerY);
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
      ctx.stroke();
    }
  }

  _drawMat(centerY) {
    const ctx = this.ctx;
    const pts = [
      this._project([-0.42, 0.008, -0.96], centerY),
      this._project([0.42, 0.008, -0.96], centerY),
      this._project([0.42, 0.008, 0.90], centerY),
      this._project([-0.42, 0.008, 0.90], centerY),
    ];
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.fillStyle = this.theme === 'light' ? 'rgba(15,23,42,0.12)' : 'rgba(20,26,38,0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(198,255,0,0.42)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  _drawPlyoBox(centerY) {
    const ctx = this.ctx;
    const x0 = -0.34, x1 = 0.34, z0 = 0.06, z1 = 0.62, h = 0.48;
    const p = (x, y, z) => this._project([x, y, z], centerY);
    const faces = [
      { pts: [p(x0, 0, z0), p(x1, 0, z0), p(x1, h, z0), p(x0, h, z0)], col: '#181e2a' },
      { pts: [p(x0, 0, z1), p(x1, 0, z1), p(x1, h, z1), p(x0, h, z1)], col: '#222a3a' },
      { pts: [p(x0, 0, z0), p(x0, 0, z1), p(x0, h, z1), p(x0, h, z0)], col: '#1e2533' },
      { pts: [p(x1, 0, z0), p(x1, 0, z1), p(x1, h, z1), p(x1, h, z0)], col: '#283145' },
      { pts: [p(x0, h, z0), p(x1, h, z0), p(x1, h, z1), p(x0, h, z1)], col: '#313c52', top: true },
    ].sort((a, b) => {
      const za = a.pts.reduce((s, q) => s + q.z, 0) / 4;
      const zb = b.pts.reduce((s, q) => s + q.z, 0) / 4;
      return za - zb;
    });
    for (const f of faces) {
      ctx.beginPath();
      ctx.moveTo(f.pts[0].x, f.pts[0].y);
      for (let i = 1; i < 4; i++) ctx.lineTo(f.pts[i].x, f.pts[i].y);
      ctx.closePath();
      ctx.fillStyle = f.col;
      ctx.fill();
      ctx.strokeStyle = f.top ? 'rgba(198,255,0,0.75)' : 'rgba(148,163,184,0.22)';
      ctx.lineWidth = f.top ? 1.4 : 0.9;
      ctx.stroke();
    }
  }

  _drawPullBar(centerY) {
    const ctx = this.ctx;
    const drawPost = (x) => {
      const a = this._project([x, 0, 0], centerY);
      const b = this._project([x, 1.94, 0], centerY);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    };
    drawPost(-0.56);
    drawPost(0.56);
    const l = this._project([-0.58, 1.92, 0], centerY);
    const r = this._project([0.58, 1.92, 0], centerY);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(l.x, l.y);
    ctx.lineTo(r.x, r.y);
    ctx.stroke();
  }

  _drawBarbell(bar, centerY) {
    const ctx = this.ctx;
    const l = this._project(bar.left, centerY);
    const r = this._project(bar.right, centerY);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = Math.max(3, 0.032 * (l.s + r.s) * 0.5);
    ctx.beginPath();
    ctx.moveTo(l.x, l.y);
    ctx.lineTo(r.x, r.y);
    ctx.stroke();

    // 3D Olympic bumper plates
    const drawPlate = (worldPt, dir) => {
      const p1 = this._project([worldPt[0] - dir * 0.16, worldPt[1], worldPt[2]], centerY);
      const p2 = this._project([worldPt[0] - dir * 0.10, worldPt[1], worldPt[2]], centerY);
      const rx = Math.max(4, (bar.plateR || 0.21) * 0.36 * p1.s);
      const ry = Math.max(9, (bar.plateR || 0.21) * p1.s);
      for (const pt of [p1, p2]) {
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#151922';
        ctx.fill();
        ctx.strokeStyle = '#ff2a3c';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    };
    drawPlate(bar.left, -1);
    drawPlate(bar.right, 1);
    ctx.restore();
  }

  _drawDumbbell(worldPt, centerY, size = 0.085) {
    const ctx = this.ctx;
    const a = this._project([worldPt[0] - size * 0.7, worldPt[1], worldPt[2]], centerY);
    const b = this._project([worldPt[0] + size * 0.7, worldPt[1], worldPt[2]], centerY);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    for (const pt of [a, b]) {
      const r = Math.max(4, size * 0.56 * pt.s);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fillStyle = '#161b26';
      ctx.fill();
      ctx.strokeStyle = '#c6ff00';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }

  renderFrame(tSec = 0) {
    const ctx = this.ctx;
    if (!ctx) return;
    const w = this.width;
    const h = this.height;
    const isLight = this.theme === 'light';

    // Stage spotlight backdrop
    const bg = ctx.createRadialGradient
      ? ctx.createRadialGradient(w * 0.5, h * 0.42, 16, w * 0.5, h * 0.5, Math.max(w, h) * 0.75)
      : null;
    if (bg && bg.addColorStop) {
      if (isLight) {
        bg.addColorStop(0, '#f8fafc');
        bg.addColorStop(1, '#dce3ee');
      } else {
        bg.addColorStop(0, '#19202e');
        bg.addColorStop(0.65, '#0c0f16');
        bg.addColorStop(1, '#050609');
      }
    }
    ctx.fillStyle = bg || (isLight ? '#e2e8f0' : '#0b0e14');
    ctx.fillRect(0, 0, w, h);

    const ex = this.exercise || {};
    const animKey = ex.animKey && EXERCISE_ANIMS[ex.animKey] ? ex.animKey : 'goblet_squat';
    const anim = EXERCISE_ANIMS[animKey];
    const cycle = Math.max(0.8, anim.cycleSec || 3.0);
    const p = ((tSec % cycle) + cycle) % cycle / cycle;
    const pose = anim.pose(p);
    const centerY = pose.centerY ?? 0.86;
    const j = pose.joints;
    const prim = new Set(Array.isArray(ex.primaryMuscles) ? ex.primaryMuscles : []);
    const sec = new Set(Array.isArray(ex.secondaryMuscles) ? ex.secondaryMuscles : []);

    // Floor & ground equipment
    this._drawFloorGrid(centerY);
    if (anim.equipment === 'mat') this._drawMat(centerY);
    if (anim.equipment === 'box') this._drawPlyoBox(centerY);
    if (anim.equipment === 'pullbar') this._drawPullBar(centerY);

    // Dynamic floor shadow beneath body center
    const hipMid = [(j.lHip[0] + j.rHip[0]) * 0.5, 0.01, (j.lHip[2] + j.rHip[2]) * 0.5];
    const shd = this._project(hipMid, centerY);
    const shadowScale = Math.max(0.45, Math.min(1.05, 1.1 - ((j.lHip[1] + j.rHip[1]) * 0.5 - 0.5) * 0.45));
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(shd.x, shd.y, Math.max(18, 0.36 * shd.s * shadowScale), Math.max(5, 0.11 * shd.s * shadowScale), 0, 0, Math.PI * 2);
    ctx.fillStyle = isLight ? 'rgba(15,23,42,0.18)' : 'rgba(0,0,0,0.56)';
    ctx.fill();
    ctx.restore();

    // Motion guide arrow (subtle volt vector)
    if (anim.arrow) {
      const af = this._project(anim.arrow.from, centerY);
      const at = this._project(anim.arrow.to, centerY);
      ctx.save();
      ctx.strokeStyle = 'rgba(198,255,0,0.50)';
      ctx.lineWidth = 2;
      if (ctx.setLineDash) ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(af.x, af.y);
      ctx.lineTo(at.x, at.y);
      ctx.stroke();
      ctx.restore();
    }

    // Project all anatomical joints
    const P = {};
    for (const [k, v] of Object.entries(j)) {
      P[k] = this._project(v, centerY);
    }

    const drawables = [];
    const addLimb = (aKey, bKey, rA, rB, muscle) => {
      const a = P[aKey];
      const b = P[bKey];
      drawables.push({
        z: (a.z + b.z) * 0.5,
        draw: () => this._drawCapsule(a, b, rA, rB, this._segmentColor(muscle, prim, sec)),
      });
    };

    // Torso: studio graphite athletic shell + subtle targeted muscle overlay (chest / back / core)
    const torsoZ = (P.lSh.z + P.rSh.z + P.lHip.z + P.rHip.z) * 0.25;
    drawables.push({
      z: torsoZ,
      draw: () => {
        const shellCols = this._segmentColor(null, prim, sec);
        const cxTop = (P.lSh.x + P.rSh.x) * 0.5;
        const cyTop = (P.lSh.y + P.rSh.y) * 0.5;
        const cxBot = (P.lHip.x + P.rHip.x) * 0.5;
        const cyBot = (P.lHip.y + P.rHip.y) * 0.5;
        const torsoLen = Math.hypot(cxTop - cxBot, cyTop - cyBot) || 1;
        // Normal perpendicular to spine (prevents bow-tie twist in side/3-4 hinge poses!)
        const tx = -(cyTop - cyBot) / torsoLen;
        const ty = (cxTop - cxBot) / torsoLen;
        const shScale = (P.lSh.s + P.rSh.s) * 0.5;
        const halfShSpan = Math.max(0.12 * shScale, Math.hypot(P.rSh.x - P.lSh.x, P.rSh.y - P.lSh.y) * 0.5);
        const halfHipSpan = Math.max(0.09 * shScale, Math.hypot(P.rHip.x - P.lHip.x, P.rHip.y - P.lHip.y) * 0.5);

        const tl = { x: cxTop - tx * halfShSpan, y: cyTop - ty * halfShSpan };
        const tr = { x: cxTop + tx * halfShSpan, y: cyTop + ty * halfShSpan };
        const bl = { x: cxBot - tx * halfHipSpan, y: cyBot - ty * halfHipSpan };
        const br = { x: cxBot + tx * halfHipSpan, y: cyBot + ty * halfHipSpan };
        const spAng = Math.atan2(ty, tx);

        const grad = ctx.createLinearGradient
          ? ctx.createLinearGradient(tl.x, tl.y, br.x, br.y)
          : null;
        if (grad && grad.addColorStop) {
          grad.addColorStop(0, shellCols.hi);
          grad.addColorStop(0.5, shellCols.base);
          grad.addColorStop(1, shellCols.lo);
        }
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(tl.x, tl.y);
        ctx.lineTo(tr.x, tr.y);
        ctx.lineTo(br.x, br.y);
        ctx.lineTo(bl.x, bl.y);
        ctx.closePath();
        ctx.fillStyle = grad || shellCols.base;
        ctx.fill();
        ctx.strokeStyle = shellCols.rim || 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Sculpted athletic upper chest / back overlay band
        const upperM = prim.has('chest') ? 'chest' : prim.has('back') ? 'back' : sec.has('chest') ? 'chest' : sec.has('back') ? 'back' : null;
        if (upperM) {
          const uc = this._segmentColor(upperM, prim, sec);
          const ux = cxTop + (cxBot - cxTop) * 0.25;
          const uy = cyTop + (cyBot - cyTop) * 0.25;
          if (uc.glow && 'shadowColor' in ctx) { ctx.shadowColor = 'rgba(255,42,60,0.5)'; ctx.shadowBlur = 8; }
          ctx.beginPath();
          ctx.ellipse(ux, uy, halfShSpan * 0.72, Math.max(5, 0.09 * shScale), spAng, 0, Math.PI * 2);
          ctx.fillStyle = uc.base;
          ctx.fill();
          ctx.shadowBlur = 0;
        }

        // Targeted core / abs patch (crisp & proportional, never turning whole torso yellow)
        if (prim.has('core') || sec.has('core')) {
          const cc = this._segmentColor('core', prim, sec);
          const mx = cxTop + (cxBot - cxTop) * 0.62;
          const my = cyTop + (cyBot - cyTop) * 0.62;
          if (cc.glow && 'shadowColor' in ctx) { ctx.shadowColor = 'rgba(255,42,60,0.5)'; ctx.shadowBlur = 7; }
          ctx.beginPath();
          ctx.ellipse(mx, my, halfHipSpan * 0.66, Math.max(5, 0.12 * shScale), spAng, 0, Math.PI * 2);
          ctx.fillStyle = cc.base;
          ctx.fill();
          ctx.shadowBlur = 0;
        }

        // Rounded shoulder trapezius bridge
        ctx.beginPath();
        ctx.ellipse(cxTop, cyTop, halfShSpan * 0.90, Math.max(4, 0.052 * shScale), spAng, 0, Math.PI * 2);
        ctx.fillStyle = shellCols.base;
        ctx.fill();

        // Dark athletic compression shorts / pelvis + glutes highlight
        const isGlute = prim.has('glutes') || sec.has('glutes');
        const gColors = isGlute ? this._segmentColor('glutes', prim, sec) : { base: '#1a202c', glow: false };
        if (gColors.glow && 'shadowColor' in ctx) { ctx.shadowColor = 'rgba(255,42,60,0.55)'; ctx.shadowBlur = 9; }
        ctx.beginPath();
        ctx.ellipse(cxBot, cyBot, halfHipSpan * 1.04, Math.max(6, 0.088 * shScale), spAng, 0, Math.PI * 2);
        ctx.fillStyle = gColors.base;
        ctx.fill();
        ctx.restore();
      },
    });

    // Upper & lower limbs with anatomical taper radii (meters)
    const legMuscle = prim.has('hamstrings') && !prim.has('quads') ? 'hamstrings' : prim.has('quads') ? 'quads' : sec.has('quads') ? 'quads' : sec.has('hamstrings') ? 'hamstrings' : null;
    addLimb('lHip', 'lKnee', 0.088, 0.064, legMuscle);
    addLimb('rHip', 'rKnee', 0.088, 0.064, legMuscle);
    addLimb('lKnee', 'lAnk', 0.060, 0.042, 'calves');
    addLimb('rKnee', 'rAnk', 0.060, 0.042, 'calves');
    // Athletic shoes
    addLimb('lAnk', 'lToe', 0.040, 0.032, null);
    addLimb('rAnk', 'rToe', 0.040, 0.032, null);

    // Arms & Shoulders
    addLimb('lSh', 'lElb', 0.060, 0.046, prim.has('shoulders') || sec.has('shoulders') ? 'shoulders' : 'arms');
    addLimb('rSh', 'rElb', 0.060, 0.046, prim.has('shoulders') || sec.has('shoulders') ? 'shoulders' : 'arms');
    addLimb('lElb', 'lWr', 0.045, 0.032, 'arms');
    addLimb('rElb', 'rWr', 0.045, 0.032, 'arms');

    // Neck & sculpted 3D anatomical head (with facing visor contour for clear orientation)
    addLimb('neck', 'head', 0.048, 0.042, null);
    drawables.push({
      z: P.head.z,
      draw: () => {
        const r = Math.max(8, 0.112 * P.head.s);
        const hg = ctx.createRadialGradient
          ? ctx.createRadialGradient(P.head.x - r * 0.3, P.head.y - r * 0.35, r * 0.1, P.head.x, P.head.y, r)
          : null;
        if (hg && hg.addColorStop) {
          hg.addColorStop(0, isLight ? '#cbd5e1' : '#8b9ab2');
          hg.addColorStop(0.65, isLight ? '#475569' : '#3a4659');
          hg.addColorStop(1, isLight ? '#1e293b' : '#181f2b');
        }
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(P.head.x, P.head.y, r * 0.90, r * 1.06, 0, 0, Math.PI * 2);
        ctx.fillStyle = hg || '#64748b';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.18)';
        ctx.lineWidth = 0.9;
        ctx.stroke();

        // Subtle forward visor stripe shows which direction the athlete is facing
        const fDir = this._project([j.head[0], j.head[1] + 0.01, j.head[2] + 0.11], centerY);
        ctx.strokeStyle = 'rgba(198,255,0,0.68)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(fDir.x - r * 0.30, fDir.y);
        ctx.lineTo(fDir.x + r * 0.30, fDir.y);
        ctx.stroke();
        ctx.restore();
      },
    });

    // Subtle joint shading caps (blend naturally like athletic mannequin)
    for (const [k, mKey, rM] of [
      ['lSh', prim.has('shoulders') || sec.has('shoulders') ? 'shoulders' : null, 0.056],
      ['rSh', prim.has('shoulders') || sec.has('shoulders') ? 'shoulders' : null, 0.056],
      ['lKnee', null, 0.050],
      ['rKnee', null, 0.050],
    ]) {
      const jp = P[k];
      const jc = this._segmentColor(mKey, prim, sec);
      drawables.push({
        z: jp.z + 0.004,
        draw: () => {
          ctx.beginPath();
          ctx.arc(jp.x, jp.y, Math.max(3.5, rM * jp.s), 0, Math.PI * 2);
          ctx.fillStyle = jc.base;
          ctx.fill();
        },
      });
    }

    // Painter's algorithm sort: back-to-front
    drawables.sort((a, b) => a.z - b.z);
    for (const d of drawables) d.draw();

    // Foreground equipment overlays
    if (pose.bar) this._drawBarbell(pose.bar, centerY);
    if (pose.gobletPos) this._drawDumbbell(pose.gobletPos, centerY, 0.10);
    if (pose.dumbbells) {
      for (const db of pose.dumbbells) this._drawDumbbell(db, centerY, 0.075);
    }

    // Minimal phase HUD inside canvas (top-left phase, bottom-right angle/speed — zero collision)
    ctx.save();
    ctx.font = '800 9.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    const phaseLabel = pose.phaseDown ? anim.downLabel : anim.upLabel;
    ctx.fillStyle = pose.phaseDown ? '#c6ff00' : '#ff5563';
    ctx.fillText(phaseLabel, 9, 15);
    ctx.textAlign = 'left';
    ctx.fillStyle = isLight ? 'rgba(15,23,42,0.45)' : 'rgba(148,163,184,0.62)';
    ctx.fillText('Kéo để xoay 360°', 9, h - 8);
    ctx.textAlign = 'right';
    ctx.fillStyle = isLight ? 'rgba(15,23,42,0.58)' : 'rgba(203,213,225,0.72)';
    ctx.fillText(`${this.getState().angleLabel} · ${this.speed}x`, w - 9, h - 8);
    ctx.restore();
  }
}
