// Lazy-loaded Multi-Machine Gym Catalog (48 exercises across 6 equipment types) & 3-Track Hybrid Plans.
// Zero external dependencies, zero URLs, reuses the 50 bundled offline Gym photos (0 KB extra images).
// Evidence base: Haugen 2023, Maeo 2021 & 2023, Llanos-Lagos 2024, Blagrove 2018, Schoenfeld 2016/2017, ACSM/NSCA.

export const EQUIPMENT_FILTERS = [
  { id: 'all', label: 'Tất cả máy' },
  { id: 'machine', label: '⚙️ Máy khối' },
  { id: 'cable', label: '🔗 Máy cáp' },
  { id: 'smith', label: '🔩 Máy Smith' },
  { id: 'barbell', label: '🏋️ Tạ đòn' },
  { id: 'dumbbell', label: '💪 Tạ đơn' },
  { id: 'bodyweight', label: '🤸 Xà/Thân' },
];

export const GYM_MACHINE_LIBRARY = [
  // === NGỰC (8 bài) ===
  {
    id: 'mc_bench', animKey: 'bench_press', name: 'Đẩy ngực tạ đòn ngang (Barbell Bench Press)',
    muscle: 'Ngực giữa · Vai trước · Tay sau', primaryMuscles: ['chest'], secondaryMuscles: ['shoulders', 'arms'],
    equipment: 'barbell', equipmentLabel: '🏋️ Tạ đòn', bwRatio: 0.50, tempo: '2-1-1', setsReps: '4×8', restSec: 120,
    cue: 'Khép bả vai sát ghế, hạ thanh ngang chân ngực, đạp chắc bàn chân.',
    machineSetup: 'Chỉnh chốt an toàn ngang ngực dưới, rộng tay ~1.4× vai.',
    altMachine: 'Máy đẩy ngực ngồi (Seated Chest Press) hoặc Đẩy ngực máy Smith',
  },
  {
    id: 'mc_inc_db', animKey: 'incline_db_press', name: 'Đẩy ngực trên tạ đơn (Incline Dumbbell Press)',
    muscle: 'Ngực trên · Vai trước', primaryMuscles: ['chest', 'shoulders'], secondaryMuscles: ['arms'],
    equipment: 'dumbbell', equipmentLabel: '💪 Tạ đơn', bwRatio: 0.36, tempo: '2-1-1', setsReps: '3×10', restSec: 90,
    cue: 'Dốc ghế 30°, hạ khuỷu góc 45° bảo vệ khớp vai.',
    machineSetup: 'Ghế nghiêng 30° (nấc 2–3), không để quá dốc 45° ăn vào vai.',
    altMachine: 'Máy đẩy ngực trên (Incline Chest Press) hoặc Smith dốc',
  },
  {
    id: 'mc_chest_press', animKey: 'bench_press', name: 'Máy đẩy ngực ngồi (Seated Chest Press Machine)',
    muscle: 'Ngực giữa · An toàn gần thất bại', primaryMuscles: ['chest'], secondaryMuscles: ['shoulders', 'arms'],
    equipment: 'machine', equipmentLabel: '⚙️ Máy khối', bwRatio: 0.52, tempo: '2-1-1', setsReps: '4×10', restSec: 90,
    cue: 'Ép lưng sát đệm, đẩy thẳng hết biên độ nhưng không khóa khớp khuỷu.',
    machineSetup: 'Chỉnh ghế sao cho tay cầm ngang giữa ngực, chốt tạ vừa sức.',
    altMachine: 'Đẩy ngực tạ đòn/tạ đơn hoặc Máy Smith ngang',
  },
  {
    id: 'mc_pec_deck', animKey: 'incline_db_press', name: 'Máy ép ngực cánh bướm (Pec Deck / Fly Machine)',
    muscle: 'Ngực giữa & rãnh ngực', primaryMuscles: ['chest'], secondaryMuscles: ['shoulders'],
    equipment: 'machine', equipmentLabel: '⚙️ Máy khối', bwRatio: 0.34, tempo: '2-1-2', setsReps: '3×12', restSec: 60,
    cue: 'Giữ khuỷu hơi chùng cố định, ép hai tay trước ngực siết 1 giây.',
    machineSetup: 'Ghế vừa để khuỷu tay ngang vai; giới hạn góc mở sau vừa phải.',
    altMachine: 'Ép ngực cáp chữ thập (Cable Crossover) hoặc Fly tạ đơn',
  },
  {
    id: 'mc_cable_fly', animKey: 'incline_db_press', name: 'Ép ngực cáp chữ thập (Cable Crossover Low-to-High)',
    muscle: 'Ngực trên · Căng đều cả cung', primaryMuscles: ['chest'], secondaryMuscles: ['shoulders'],
    equipment: 'cable', equipmentLabel: '🔗 Máy cáp', bwRatio: 0.24, tempo: '2-1-2', setsReps: '3×15', restSec: 60,
    cue: 'Bước 1 chân trước giữ thăng bằng, khép tay chéo nhẹ ngang cằm.',
    machineSetup: 'Ròng rọc chỉnh thấp nhất (ngực trên) hoặc ngang vai (ngực giữa).',
    altMachine: 'Máy ép ngực Pec Deck hoặc Fly tạ đơn ghế dốc',
  },
  {
    id: 'mc_smith_inc', animKey: 'incline_db_press', name: 'Đẩy ngực trên máy Smith (Smith Incline Press)',
    muscle: 'Ngực trên · Quỹ đạo cố định', primaryMuscles: ['chest', 'shoulders'], secondaryMuscles: ['arms'],
    equipment: 'smith', equipmentLabel: '🔩 Máy Smith', bwRatio: 0.46, tempo: '2-1-1', setsReps: '3×10', restSec: 90,
    cue: 'Hạ chậm thanh ray về sát xương đòn trên, đẩy dứt khoát.',
    machineSetup: 'Kéo ghế dốc 30° canh thanh Smith chạm đúng phần ngực trên.',
    altMachine: 'Đẩy ngực trên tạ đơn hoặc Máy đẩy ngực ngồi',
  },
  {
    id: 'mc_dip_mach', animKey: 'push_up', name: 'Máy trợ lực xà kép ngực dưới (Assisted Chest Dip)',
    muscle: 'Ngực dưới · Tay sau', primaryMuscles: ['chest', 'arms'], secondaryMuscles: ['shoulders'],
    equipment: 'machine', equipmentLabel: '⚙️ Máy khối', bwRatio: 0.45, tempo: '2-1-1', setsReps: '3×10', restSec: 75,
    cue: 'Hơi đổ thân về trước 15–20°, mở nhẹ khuỷu để ăn vào ngực dưới.',
    machineSetup: 'Chọn mức tạ trợ lực cao hơn nếu mới tập (tạ càng nặng càng nhẹ).',
    altMachine: 'Chống đẩy dốc xuống hoặc Ép cáp từ trên xuống (High-to-Low)',
  },
  {
    id: 'mc_pushup', animKey: 'push_up', name: 'Chống đẩy chuẩn form (Push-Up)',
    muscle: 'Ngực · Vai · Core', primaryMuscles: ['chest'], secondaryMuscles: ['shoulders', 'arms', 'core'],
    equipment: 'bodyweight', equipmentLabel: '🤸 Xà/Thân', bwRatio: 0, tempo: '2-0-1', setsReps: '3×15', restSec: 60,
    cue: 'Thân thẳng từ đầu đến gót, hạ ngực gần chạm sàn rồi đẩy hết.',
    machineSetup: 'Không cần máy; có thể chống tay cao hơn trên bục nếu mới bắt đầu.',
    altMachine: 'Máy đẩy ngực ngồi (Seated Chest Press)',
  },

  // === LƯNG & XÔ (8 bài) ===
  {
    id: 'mc_pullup', animKey: 'pull_up', name: 'Kéo xà đơn (Pull-Up)',
    muscle: 'Lưng xô rộng · Tay trước', primaryMuscles: ['back'], secondaryMuscles: ['arms', 'core'],
    equipment: 'bodyweight', equipmentLabel: '🤸 Xà/Thân', bwRatio: 0, tempo: '2-1-1', setsReps: '4×8', restSec: 120,
    cue: 'Kéo ngực hướng lên thanh xà, ép cùi chỏ về hông, không vung đà.',
    machineSetup: 'Cầm rộng hơn vai ~1 gang tay, có thể dùng dây kháng lực trợ lực.',
    altMachine: 'Máy kéo xà trợ lực (Assisted Pull-Up) hoặc Lat Pulldown',
  },
  {
    id: 'mc_assist_pull', animKey: 'pull_up', name: 'Máy kéo xà trợ lực (Assisted Pull-Up Machine)',
    muscle: 'Lưng xô · Dễ tăng tiến', primaryMuscles: ['back'], secondaryMuscles: ['arms'],
    equipment: 'machine', equipmentLabel: '⚙️ Máy khối', bwRatio: 0.42, tempo: '2-1-1', setsReps: '3×10', restSec: 90,
    cue: 'Quỳ/đứng lên bàn đỡ, kéo chậm bằng cơ xô, thả không dội chốt.',
    machineSetup: 'Chỉnh tạ đối trọng (chọn số cao để nhẹ hơn, giảm dần theo tuần).',
    altMachine: 'Kéo cáp xô tay rộng (Wide Lat Pulldown)',
  },
  {
    id: 'mc_lat_pd', animKey: 'lat_pulldown', name: 'Kéo cáp xô tay rộng (Wide-Grip Lat Pulldown)',
    muscle: 'Xô rộng (tạo khung chữ V)', primaryMuscles: ['back'], secondaryMuscles: ['arms', 'shoulders'],
    equipment: 'cable', equipmentLabel: '🔗 Máy cáp', bwRatio: 0.48, tempo: '2-1-2', setsReps: '3×10', restSec: 90,
    cue: 'Hơi ngả 10°, kéo thanh xuống xương đòn, kiểm soát pha thả 2s.',
    machineSetup: 'Khóa đệm đùi sát chắc, chọn thanh dài uốn cong hai đầu.',
    altMachine: 'Máy kéo xô khối Iso-Lateral hoặc Máy kéo xà trợ lực',
  },
  {
    id: 'mc_iso_lat', animKey: 'lat_pulldown', name: 'Máy kéo xô khối Iso-Lateral (Diverging Lat Machine)',
    muscle: 'Xô từng bên · Cân bằng trái/phải', primaryMuscles: ['back'], secondaryMuscles: ['arms'],
    equipment: 'machine', equipmentLabel: '⚙️ Máy khối', bwRatio: 0.50, tempo: '2-1-2', setsReps: '3×10', restSec: 90,
    cue: 'Kéo hai tay độc lập đều lực, siết chặt bả vai ở điểm thấp nhất.',
    machineSetup: 'Đệm đùi khóa vừa khít, chỉnh chiều cao ghế với tay nắm thẳng.',
    altMachine: 'Kéo cáp xô tay rộng (Wide Lat Pulldown)',
  },
  {
    id: 'mc_cable_row', animKey: 'barbell_row', name: 'Ngồi kéo cáp lưng giữa (Seated Cable Row)',
    muscle: 'Lưng giữa dày · Hình thoi', primaryMuscles: ['back'], secondaryMuscles: ['arms', 'shoulders'],
    equipment: 'cable', equipmentLabel: '🔗 Máy cáp', bwRatio: 0.46, tempo: '2-1-2', setsReps: '3×12', restSec: 90,
    cue: 'Ngực ưỡn thẳng, kéo tay cầm chữ V sát bụng dưới, không ngả lưng.',
    machineSetup: 'Đặt chân vững trên bàn, gối hơi chùng 15°, lưng thẳng.',
    altMachine: 'Máy kéo lưng tỳ ngực (Chest-Supported Machine Row)',
  },
  {
    id: 'mc_chest_row', animKey: 'barbell_row', name: 'Máy kéo lưng tỳ ngực (Chest-Supported Machine Row)',
    muscle: 'Lưng giữa · Giảm tải thắt lưng', primaryMuscles: ['back'], secondaryMuscles: ['arms', 'shoulders'],
    equipment: 'machine', equipmentLabel: '⚙️ Máy khối', bwRatio: 0.44, tempo: '2-1-1', setsReps: '4×10', restSec: 90,
    cue: 'Ép sát ngực vào đệm, kéo cùi chỏ ra sau, giữ đỉnh 1 giây.',
    machineSetup: 'Chỉnh đệm ngực vừa tầm tay nắm, an toàn cho ngày sau chạy dài.',
    altMachine: 'Ngồi kéo cáp lưng giữa (Seated Cable Row)',
  },
  {
    id: 'mc_st_arm_pd', animKey: 'lat_pulldown', name: 'Kéo cáp tay thẳng cô lập xô (Straight-Arm Pulldown)',
    muscle: 'Xô thuần (không mỏi tay trước)', primaryMuscles: ['back'], secondaryMuscles: ['core'],
    equipment: 'cable', equipmentLabel: '🔗 Máy cáp', bwRatio: 0.24, tempo: '2-1-2', setsReps: '3×15', restSec: 60,
    cue: 'Khuỷu hơi chùng cố định, ép tay thẳng từ trên mặt xuống đùi.',
    machineSetup: 'Ròng rọc cao nhất, dùng thanh thẳng ngắn hoặc dây thừng.',
    altMachine: 'Kéo xô cáp tay rộng hoặc Pullover tạ đơn',
  },
  {
    id: 'mc_bb_row', animKey: 'barbell_row', name: 'Kéo tạ đòn gập thân (Barbell Bent-Over Row)',
    muscle: 'Lưng dày toàn diện · Core', primaryMuscles: ['back'], secondaryMuscles: ['arms', 'core', 'hamstrings'],
    equipment: 'barbell', equipmentLabel: '🏋️ Tạ đòn', bwRatio: 0.40, tempo: '2-1-1', setsReps: '3×10', restSec: 90,
    cue: 'Gập thân ~45° lưng phẳng, kéo thanh sát rốn, không giật người.',
    machineSetup: 'Dùng thanh Olympic, chân rộng bằng vai, gồng bụng chắc.',
    altMachine: 'Máy kéo lưng tỳ ngực (Chest-Supported Row)',
  },

  // === VAI (6 bài) ===
  {
    id: 'mc_ohp', animKey: 'overhead_press', name: 'Đẩy vai đứng tạ đòn (Barbell Overhead Press)',
    muscle: 'Vai trước · Vai giữa · Core', primaryMuscles: ['shoulders'], secondaryMuscles: ['arms', 'core'],
    equipment: 'barbell', equipmentLabel: '🏋️ Tạ đòn', bwRatio: 0.30, tempo: '2-0-1', setsReps: '3×8', restSec: 90,
    cue: 'Siết mông và bụng chống ưỡn lưng, đẩy thanh thẳng qua đỉnh đầu.',
    machineSetup: 'Chỉnh giá đỡ tạ ngang xương đòn trên; tay rộng hơn vai chút.',
    altMachine: 'Máy đẩy vai ngồi (Seated Shoulder Press Machine)',
  },
  {
    id: 'mc_sh_press_m', animKey: 'overhead_press', name: 'Máy đẩy vai ngồi (Seated Shoulder Press Machine)',
    muscle: 'Vai trước & Vai giữa (an toàn)', primaryMuscles: ['shoulders'], secondaryMuscles: ['arms'],
    equipment: 'machine', equipmentLabel: '⚙️ Máy khối', bwRatio: 0.34, tempo: '2-1-1', setsReps: '4×10', restSec: 90,
    cue: 'Lưng dán đệm, đẩy lên đều hai tay không khóa cứng khuỷu.',
    machineSetup: 'Chỉnh ghế sao cho tay nắm ngang tầm cằm/dưới tai.',
    altMachine: 'Đẩy vai ngồi tạ đơn hoặc Máy Smith',
  },
  {
    id: 'mc_lat_db', animKey: 'lateral_raise', name: 'Bay vai ngang tạ đơn (Dumbbell Lateral Raise)',
    muscle: 'Vai giữa (rộng bờ vai)', primaryMuscles: ['shoulders'], secondaryMuscles: [],
    equipment: 'dumbbell', equipmentLabel: '💪 Tạ đơn', bwRatio: 0.10, tempo: '2-1-2', setsReps: '3×15', restSec: 60,
    cue: 'Đưa nhẹ tay trước 15°, nâng ngang vai không nhún cầu vai.',
    machineSetup: 'Chọn cặp tạ nhẹ để giữ chuẩn kỹ thuật, không lắc hông.',
    altMachine: 'Bay vai ngang máy cáp (Cable Lateral Raise)',
  },
  {
    id: 'mc_lat_cable', animKey: 'lateral_raise', name: 'Bay vai ngang máy cáp (Cable Lateral Raise)',
    muscle: 'Vai giữa (căng liên tục 100%)', primaryMuscles: ['shoulders'], secondaryMuscles: [],
    equipment: 'cable', equipmentLabel: '🔗 Máy cáp', bwRatio: 0.08, tempo: '2-1-2', setsReps: '3×15/bên', restSec: 60,
    cue: 'Đứng nghiêng cạnh máy cáp, kéo đều từ thấp ngang tầm vai.',
    machineSetup: 'Ròng rọc chỉnh ngang cổ tay (hoặc thấp nhất) gắn tay nắm đơn.',
    altMachine: 'Bay vai ngang tạ đơn hoặc Máy bay vai khối',
  },
  {
    id: 'mc_rev_pec', animKey: 'face_pull', name: 'Máy ép vai sau (Reverse Pec Deck Machine)',
    muscle: 'Vai sau · Giữ tư thế chạy thẳng', primaryMuscles: ['shoulders', 'back'], secondaryMuscles: [],
    equipment: 'machine', equipmentLabel: '⚙️ Máy khối', bwRatio: 0.22, tempo: '2-1-2', setsReps: '3×15', restSec: 60,
    cue: 'Áp ngực vào đệm, mở rộng tay về sau ngang vai, không ưỡn ngực.',
    machineSetup: 'Đưa hai càng máy về nấc sát trước nhất; ghế để tay ngang vai.',
    altMachine: 'Kéo dây cáp về mặt (Face Pull)',
  },
  {
    id: 'mc_face_pull', animKey: 'face_pull', name: 'Kéo dây cáp về mặt (Cable Face Pull)',
    muscle: 'Vai sau · Chóp xoay (ngừa gù)', primaryMuscles: ['shoulders', 'back'], secondaryMuscles: ['arms'],
    equipment: 'cable', equipmentLabel: '🔗 Máy cáp', bwRatio: 0.18, tempo: '2-1-2', setsReps: '3×15', restSec: 60,
    cue: 'Kéo hai đầu dây về ngang tai, xoay ngoài cổ tay mở lồng ngực.',
    machineSetup: 'Ròng rọc ngang mặt gắn dây thừng đôi.',
    altMachine: 'Máy ép vai sau (Reverse Pec Deck)',
  },

  // === TAY TRƯỚC & TAY SAU (7 bài) ===
  {
    id: 'mc_db_curl', animKey: 'bicep_curl', name: 'Cuốn tạ đơn tay trước (Dumbbell Bicep Curl)',
    muscle: 'Tay trước (cơ nhị đầu)', primaryMuscles: ['arms'], secondaryMuscles: [],
    equipment: 'dumbbell', equipmentLabel: '💪 Tạ đơn', bwRatio: 0.18, tempo: '2-1-2', setsReps: '3×12', restSec: 60,
    cue: 'Cố định khuỷu cạnh sườn, hạ chậm 2 giây cảm nhận giãn cơ.',
    machineSetup: 'Đứng thẳng hoặc tựa ghế nghiêng nhẹ tránh đung đưa lưng.',
    altMachine: 'Máy cuốn tay trước đệm dốc (Preacher Curl Machine)',
  },
  {
    id: 'mc_preacher_m', animKey: 'bicep_curl', name: 'Máy cuốn tay trước đệm dốc (Preacher Curl Machine)',
    muscle: 'Tay trước cô lập đỉnh', primaryMuscles: ['arms'], secondaryMuscles: [],
    equipment: 'machine', equipmentLabel: '⚙️ Máy khối', bwRatio: 0.24, tempo: '2-1-2', setsReps: '3×12', restSec: 60,
    cue: 'Tỳ nách sát đỉnh đệm, không giật vai khi kéo lên hay thả rơi đáy.',
    machineSetup: 'Chỉnh ghế để khuỷu tay thẳng hàng với trục xoay của máy.',
    altMachine: 'Cuốn cáp tay trước (Cable Curl) hoặc Tạ đơn tựa ghế',
  },
  {
    id: 'mc_cable_curl', animKey: 'bicep_curl', name: 'Cuốn cáp tay trước (Standing Cable Bicep Curl)',
    muscle: 'Tay trước (lực căng đều)', primaryMuscles: ['arms'], secondaryMuscles: [],
    equipment: 'cable', equipmentLabel: '🔗 Máy cáp', bwRatio: 0.24, tempo: '2-1-2', setsReps: '3×12', restSec: 60,
    cue: 'Giữ cổ tay thẳng, cuốn lên sát vai và giữ siết 1 giây.',
    machineSetup: 'Ròng rọc thấp nhất, gắn thanh thẳng ngắn hoặc thanh EZ.',
    altMachine: 'Máy cuốn tay trước đệm dốc hoặc Tạ đơn',
  },
  {
    id: 'mc_hammer', animKey: 'bicep_curl', name: 'Cuốn tạ búa cẳng tay (Hammer Curl)',
    muscle: 'Cơ cánh tay & Cẳng tay', primaryMuscles: ['arms'], secondaryMuscles: [],
    equipment: 'dumbbell', equipmentLabel: '💪 Tạ đơn', bwRatio: 0.18, tempo: '2-1-2', setsReps: '3×12', restSec: 60,
    cue: 'Lòng bàn tay hướng vào nhau suốt quá trình nâng và hạ.',
    machineSetup: 'Không cần máy; dùng cáp dây thừng cũng tạo cảm giác tương tự.',
    altMachine: 'Cuốn cáp dây thừng (Rope Hammer Curl)',
  },
  {
    id: 'mc_tri_pd', animKey: 'triceps_pushdown', name: 'Kéo cáp tay sau (Rope Triceps Pushdown)',
    muscle: 'Tay sau (đầu ngoài & trong)', primaryMuscles: ['arms'], secondaryMuscles: [],
    equipment: 'cable', equipmentLabel: '🔗 Máy cáp', bwRatio: 0.26, tempo: '2-1-2', setsReps: '3×12', restSec: 60,
    cue: 'Khóa chặt khuỷu cạnh hông, xòe nhẹ hai đầu dây ở điểm cuối.',
    machineSetup: 'Ròng rọc cao nhất, gắn dây thừng hoặc thanh chữ V.',
    altMachine: 'Máy ấn tay sau ngồi (Seated Triceps Press)',
  },
  {
    id: 'mc_tri_oh_cab', animKey: 'triceps_pushdown', name: 'Duỗi cáp tay sau qua đầu (Overhead Cable Extension)',
    muscle: 'Tay sau đầu dài (+40% kích thích — Maeo 2023)', primaryMuscles: ['arms'], secondaryMuscles: ['core'],
    equipment: 'cable', equipmentLabel: '🔗 Máy cáp', bwRatio: 0.22, tempo: '2-1-2', setsReps: '3×12', restSec: 60,
    cue: 'Quay lưng lại máy cáp, duỗi cẳng tay vươn qua đầu cảm nhận kéo giãn.',
    machineSetup: 'Ròng rọc cao ngang vai/hông gắn dây thừng.',
    altMachine: 'Duỗi tay sau qua đầu tạ đơn hoặc Máy tay sau',
  },
  {
    id: 'mc_tri_dip_m', animKey: 'triceps_pushdown', name: 'Máy ấn tay sau ngồi (Seated Triceps Press Machine)',
    muscle: 'Tay sau dày & lực đẩy khỏe', primaryMuscles: ['arms'], secondaryMuscles: ['chest', 'shoulders'],
    equipment: 'machine', equipmentLabel: '⚙️ Máy khối', bwRatio: 0.42, tempo: '2-1-1', setsReps: '3×10', restSec: 75,
    cue: 'Dựng thẳng lưng, khép khuỷu gần thân, ấn thẳng xuống có kiểm soát.',
    machineSetup: 'Chỉnh đệm đùi khóa chặt để thân không bị nhấc lên khi tạ nặng.',
    altMachine: 'Kéo cáp tay sau (Triceps Pushdown)',
  },

  // === CHÂN, MÔNG & BẮP CHÂN (13 bài) ===
  {
    id: 'mc_back_sq', animKey: 'back_squat', name: 'Squat gánh tạ đòn (Barbell Back Squat)',
    muscle: 'Đùi trước · Mông · Core', primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['hamstrings', 'core', 'back'],
    equipment: 'barbell', equipmentLabel: '🏋️ Tạ đòn', bwRatio: 0.55, tempo: '2-1-1', setsReps: '4×8', restSec: 120,
    cue: 'Hít sâu gồng bụng trước khi hạ, gối mở hướng mũi chân.',
    machineSetup: 'Đặt thanh an toàn trong khung Squat cao hơn đáy hông 5cm.',
    altMachine: 'Máy đạp đùi 45° (Leg Press) hoặc Máy Hack Squat',
  },
  {
    id: 'mc_leg_press', animKey: 'back_squat', name: 'Máy đạp đùi 45° (Leg Press Machine)',
    muscle: 'Đùi trước & Mông (tải lớn, đỡ lưng)', primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['hamstrings'],
    equipment: 'machine', equipmentLabel: '⚙️ Máy khối', bwRatio: 1.15, tempo: '2-1-1', setsReps: '4×10', restSec: 120,
    cue: 'KHÔNG khóa thẳng đầu gối khi đạp lên; hạ sâu không cong mông.',
    machineSetup: 'Chân giữa bàn ăn đều đùi trước; đặt chân cao ăn nhiều mông/đùi sau.',
    altMachine: 'Máy Hack Squat hoặc Squat gánh tạ đòn',
  },
  {
    id: 'mc_hack_sq', animKey: 'back_squat', name: 'Máy Squat trượt nghiêng (Hack Squat Machine)',
    muscle: 'Đùi trước dày · Ổn định cột sống', primaryMuscles: ['quads'], secondaryMuscles: ['glutes', 'calves'],
    equipment: 'machine', equipmentLabel: '⚙️ Máy khối', bwRatio: 0.72, tempo: '2-1-1', setsReps: '3×10', restSec: 120,
    cue: 'Ép lưng và mông dán chặt đệm, hạ chậm hết tầm gối rồi đạp.',
    machineSetup: 'Mở chốt tay sau khi nâng nhẹ; kiểm tra điểm đỡ an toàn cuối ray.',
    altMachine: 'Máy đạp đùi 45° (Leg Press) hoặc Squat máy Smith',
  },
  {
    id: 'mc_leg_ext', animKey: 'goblet_squat', name: 'Máy đá đùi trước (Leg Extension Machine)',
    muscle: 'Đùi trước cô lập (bảo vệ khớp gối)', primaryMuscles: ['quads'], secondaryMuscles: [],
    equipment: 'machine', equipmentLabel: '⚙️ Máy khối', bwRatio: 0.42, tempo: '2-1-2', setsReps: '3×12', restSec: 60,
    cue: 'Đá thẳng giữ siết đỉnh 1s, hạ chậm 2s tránh rơi tạ đập chốt.',
    machineSetup: 'Chỉnh lưng ghế để khoeo gối sát mép ghế; đệm cổ chân trên mu bàn.',
    altMachine: 'Squat tách chân hoặc Goblet Squat',
  },
  {
    id: 'mc_seat_curl', animKey: 'rdl', name: 'Máy móc đùi sau ngồi (Seated Leg Curl)',
    muscle: 'Đùi sau (+50% tăng cơ — Maeo 2021)', primaryMuscles: ['hamstrings'], secondaryMuscles: ['calves'],
    equipment: 'machine', equipmentLabel: '⚙️ Máy khối', bwRatio: 0.36, tempo: '2-1-2', setsReps: '3×12', restSec: 75,
    cue: 'Gập hông ngồi thẳng giữ căng đùi sau tối đa, kéo hết góc gập.',
    machineSetup: 'Khóa đệm đùi chắc xuống đùi dưới; trục máy ngang đầu gối.',
    altMachine: 'Máy móc đùi sau nằm (Lying Leg Curl) hoặc RDL',
  },
  {
    id: 'mc_ly_curl', animKey: 'rdl', name: 'Máy móc đùi sau nằm (Lying Leg Curl)',
    muscle: 'Đùi sau (phòng rách cơ khi chạy nhanh)', primaryMuscles: ['hamstrings'], secondaryMuscles: ['calves', 'glutes'],
    equipment: 'machine', equipmentLabel: '⚙️ Máy khối', bwRatio: 0.30, tempo: '2-1-2', setsReps: '3×12', restSec: 75,
    cue: 'Ép sát hông xuống ghế, không nhấc mông khi kéo đệm về sau.',
    machineSetup: 'Đệm lăn tỳ ngay trên gót Achilles, trục máy trùng khớp gối.',
    altMachine: 'Máy móc đùi sau ngồi (Seated Leg Curl)',
  },
  {
    id: 'mc_hip_thrust', animKey: 'glute_bridge', name: 'Máy đẩy hông mông (Hip Thrust Machine)',
    muscle: 'Mông lớn · Tăng lực đạp chạy bộ', primaryMuscles: ['glutes'], secondaryMuscles: ['hamstrings', 'core'],
    equipment: 'machine', equipmentLabel: '⚙️ Máy khối', bwRatio: 0.78, tempo: '2-1-2', setsReps: '4×10', restSec: 90,
    cue: 'Cằm hơi gập nhìn thẳng, siết mông đỉnh động tác không ưỡn lưng.',
    machineSetup: 'Thắt dây đệm ngang nếp hông, cẳng chân vuông góc ở điểm cao nhất.',
    altMachine: 'Glute Bridge tạ đòn hoặc Kéo cáp hông (Cable Pull-Through)',
  },
  {
    id: 'mc_hip_ab_ad', animKey: 'glute_bridge', name: 'Máy mở & khép hông (Hip Abductor / Adductor)',
    muscle: 'Mông nhỡ & Đùi trong (giữ gối chạy thẳng)', primaryMuscles: ['glutes'], secondaryMuscles: ['quads'],
    equipment: 'machine', equipmentLabel: '⚙️ Máy khối', bwRatio: 0.45, tempo: '2-1-2', setsReps: '3×15', restSec: 60,
    cue: 'Đẩy mở mượt bằng cơ mông ngoài, giữ 1s ở điểm mở rộng nhất.',
    machineSetup: 'Quay đệm ngoài (mở hông - mông nhỡ) hoặc trong (khép hông).',
    altMachine: 'Đi bộ ngang dây chun (Monster Walk) hoặc Side Plank',
  },
  {
    id: 'mc_smith_sq', animKey: 'back_squat', name: 'Squat máy Smith (Smith Machine Squat)',
    muscle: 'Đùi trước & Mông (dẫn hướng an toàn)', primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['hamstrings', 'core'],
    equipment: 'smith', equipmentLabel: '🔩 Máy Smith', bwRatio: 0.52, tempo: '2-1-1', setsReps: '3×10', restSec: 90,
    cue: 'Bước chân hơi trước thanh ray 10–15cm, ngồi sâu kiểm soát gối.',
    machineSetup: 'Cài chốt an toàn hai bên thấp hơn đáy squat 1 nấc.',
    altMachine: 'Máy đạp đùi 45° (Leg Press) hoặc Back Squat',
  },
  {
    id: 'mc_rdl', animKey: 'rdl', name: 'Gập hông sau tạ đòn (Romanian Deadlift / RDL)',
    muscle: 'Đùi sau · Mông · Chuỗi sau', primaryMuscles: ['hamstrings', 'glutes'], secondaryMuscles: ['back', 'core'],
    equipment: 'barbell', equipmentLabel: '🏋️ Tạ đòn', bwRatio: 0.45, tempo: '3-1-1', setsReps: '3×10', restSec: 90,
    cue: 'Đẩy hông thẳng ra sau, thanh tạ sát ống đồng, lưng phẳng tuyệt đối.',
    machineSetup: 'Hạ tới giữa ống đồng (khi thấy căng đùi sau) rồi siết mông lên.',
    altMachine: 'Máy móc đùi sau ngồi hoặc Ghế gập lưng 45°',
  },
  {
    id: 'mc_split_sq', animKey: 'split_squat', name: 'Squat tách chân tạ đơn (Bulgarian Split Squat)',
    muscle: 'Sức mạnh 1 chân (đúng dáng chạy)', primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['hamstrings', 'core'],
    equipment: 'dumbbell', equipmentLabel: '💪 Tạ đơn', bwRatio: 0.22, tempo: '2-1-1', setsReps: '3×10/chân', restSec: 90,
    cue: 'Đặt mu bàn chân sau lên ghế, đạp gót chân trước đứng thẳng.',
    machineSetup: 'Khoảng cách bước ~2.5 bàn chân từ ghế sau.',
    altMachine: 'Đạp đùi 1 chân trên máy Leg Press hoặc Smith Lunge',
  },
  {
    id: 'mc_seat_calf', animKey: 'calf_raise', name: 'Máy nhón bắp chân ngồi (Seated Calf Raise Machine)',
    muscle: 'Cơ dép sâu (chịu tải 6–8× cân nặng)', primaryMuscles: ['calves'], secondaryMuscles: [],
    equipment: 'machine', equipmentLabel: '⚙️ Máy khối', bwRatio: 0.40, tempo: '1-1-3', setsReps: '4×15', restSec: 60,
    cue: 'Gối gập 90° nhắm trúng cơ dép (Soleus) bảo vệ gân Achilles khi chạy.',
    machineSetup: 'Chỉnh đệm đùi tỳ chắc sát phía trên đầu gối; mũi chân vững.',
    altMachine: 'Nhón bắp chân đứng hoặc Đạp mũi chân trên Leg Press',
  },
  {
    id: 'mc_stand_calf', animKey: 'calf_raise', name: 'Máy nhón bắp chân đứng (Standing Calf Raise Machine)',
    muscle: 'Bắp chân nông & gân gót', primaryMuscles: ['calves'], secondaryMuscles: ['core'],
    equipment: 'machine', equipmentLabel: '⚙️ Máy khối', bwRatio: 0.46, tempo: '1-1-3', setsReps: '4×15', restSec: 60,
    cue: 'Nhón tối đa, giữ 1s, hạ gót chậm 3s tăng độ đàn hồi sải chân.',
    machineSetup: 'Đệm vai chỉnh sát dưới chiều cao đứng; chỉ đặt 1/3 mũi chân.',
    altMachine: 'Nhón bắp chân 1 chân cầm tạ đơn',
  },

  // === BỤNG & LƯNG DƯỚI (6 bài) ===
  {
    id: 'mc_cab_crunch', animKey: 'cable_crunch', name: 'Gập bụng dây cáp (Kneeling Cable Crunch)',
    muscle: 'Cơ bụng trên & lõi (Core)', primaryMuscles: ['core'], secondaryMuscles: [],
    equipment: 'cable', equipmentLabel: '🔗 Máy cáp', bwRatio: 0.30, tempo: '2-1-2', setsReps: '3×15', restSec: 60,
    cue: 'Quỳ cố định hông, cuộn cột sống kéo khuỷu hướng về đầu gối.',
    machineSetup: 'Ròng rọc cao nhất gắn dây thừng, quỳ trên thảm cách trụ 60cm.',
    altMachine: 'Máy gập bụng ngồi (Seated Ab Crunch Machine)',
  },
  {
    id: 'mc_ab_mach', animKey: 'cable_crunch', name: 'Máy gập bụng ngồi (Seated Ab Crunch Machine)',
    muscle: 'Cơ bụng 6 múi · Dễ tăng tạ', primaryMuscles: ['core'], secondaryMuscles: [],
    equipment: 'machine', equipmentLabel: '⚙️ Máy khối', bwRatio: 0.36, tempo: '2-1-2', setsReps: '3×15', restSec: 60,
    cue: 'Thở mạnh ra khi cuộn bụng xuống, không kéo bằng cổ hay cánh tay.',
    machineSetup: 'Chỉnh ghế để tay cầm ngang xương đòn và bàn chân khóa dưới đệm.',
    altMachine: 'Gập bụng dây cáp (Cable Crunch)',
  },
  {
    id: 'mc_woodchop', animKey: 'side_plank', name: 'Xoay eo / Chống xoay cáp (Cable Woodchopper & Pallof)',
    muscle: 'Liên sườn · Chống xoay khi chạy', primaryMuscles: ['core'], secondaryMuscles: ['shoulders'],
    equipment: 'cable', equipmentLabel: '🔗 Máy cáp', bwRatio: 0.16, tempo: '2-1-2', setsReps: '3×12/bên', restSec: 60,
    cue: 'Siết hông cố định, xoay thân trên theo đường chéo hoặc giữ thẳng.',
    machineSetup: 'Ròng rọc chỉnh ngang ngực gắn tay nắm đơn.',
    altMachine: 'Plank nghiêng chống xoay (Side Plank)',
  },
  {
    id: 'mc_back_ext', animKey: 'glute_bridge', name: 'Ghế gập lưng dưới 45° (Back Extension / Roman Chair)',
    muscle: 'Lưng dưới · Mông · Đùi sau', primaryMuscles: ['back', 'glutes'], secondaryMuscles: ['hamstrings', 'core'],
    equipment: 'machine', equipmentLabel: '⚙️ Máy khối', bwRatio: 0.14, tempo: '2-1-2', setsReps: '3×15', restSec: 60,
    cue: 'Gập ở khớp hông, nâng lên lưng thẳng song song thân, không ưỡn quá.',
    machineSetup: 'Đệm trên thấp hơn nếp hông 3cm để gập xoay tự nhiên.',
    altMachine: 'Glute Bridge hoặc RDL tạ nhẹ',
  },
  {
    id: 'mc_leg_raise', animKey: 'leg_raise', name: 'Treo xà nâng chân (Hanging Leg Raise)',
    muscle: 'Bụng dưới & cơ gập hông', primaryMuscles: ['core'], secondaryMuscles: ['arms', 'shoulders'],
    equipment: 'bodyweight', equipmentLabel: '🤸 Xà/Thân', bwRatio: 0, tempo: '2-1-2', setsReps: '3×12', restSec: 60,
    cue: 'Cuộn xương chậu hướng lên trần, hạ chậm tránh đung đưa.',
    machineSetup: 'Có thể dùng ghế tựa tay (Captain Chair) nếu tay nắm nhanh mỏi.',
    altMachine: 'Máy gập bụng ngồi hoặc Dead Bug',
  },
  {
    id: 'mc_dead_bug', animKey: 'dead_bug', name: 'Dead Bug & Plank ổn định lõi',
    muscle: 'Cơ bụng lõi sâu (bảo vệ cột sống)', primaryMuscles: ['core'], secondaryMuscles: ['shoulders'],
    equipment: 'bodyweight', equipmentLabel: '🤸 Xà/Thân', bwRatio: 0, tempo: '2-1-2', setsReps: '3×40s', restSec: 45,
    cue: 'Ép lưng dưới sát thảm suốt bài, duỗi tay chân đối bên chậm rãi.',
    machineSetup: 'Chỉ cần thảm tập sàn, hợp khởi động hoặc tập tại nhà.',
    altMachine: 'Chống xoay dây cáp (Pallof Press)',
  },
];

// Fallback equipment/machine hints for the 4 classic PPL splits
const FALLBACK_META_BY_ANIM = {
  bench_press: { equipment: 'barbell', equipmentLabel: '🏋️ Tạ đòn', machineSetup: 'Chỉnh chốt an toàn ngang ngực dưới, rộng tay ~1.4× vai.', altMachine: 'Máy đẩy ngực ngồi (Seated Chest Press) hoặc Máy Smith' },
  incline_db_press: { equipment: 'dumbbell', equipmentLabel: '💪 Tạ đơn', machineSetup: 'Dốc ghế 30°, không chỉnh quá dốc 45°.', altMachine: 'Máy đẩy ngực trên hoặc Ép ngực cáp' },
  overhead_press: { equipment: 'barbell', equipmentLabel: '🏋️ Tạ đòn', machineSetup: 'Giá đỡ ngang xương đòn, siết mông và bụng chắc.', altMachine: 'Máy đẩy vai ngồi (Seated Shoulder Press)' },
  lateral_raise: { equipment: 'dumbbell', equipmentLabel: '💪 Tạ đơn', machineSetup: 'Chọn tạ nhẹ kiểm soát 2s hạ, không lắc hông.', altMachine: 'Bay vai ngang máy cáp (Cable Lateral Raise)' },
  triceps_pushdown: { equipment: 'cable', equipmentLabel: '🔗 Máy cáp', machineSetup: 'Ròng rọc cao nhất, gắn dây thừng/thanh V.', altMachine: 'Máy ấn tay sau ngồi (Seated Triceps Press)' },
  cable_crunch: { equipment: 'cable', equipmentLabel: '🔗 Máy cáp', machineSetup: 'Ròng rọc cao nhất gắn dây thừng, quỳ cách trụ 60cm.', altMachine: 'Máy gập bụng ngồi (Seated Ab Crunch)' },
  pull_up: { equipment: 'bodyweight', equipmentLabel: '🤸 Xà/Thân', machineSetup: 'Nắm xà rộng hơn vai ~1 gang tay.', altMachine: 'Máy kéo xà trợ lực (Assisted Pull-Up) hoặc Lat Pulldown' },
  lat_pulldown: { equipment: 'cable', equipmentLabel: '🔗 Máy cáp', machineSetup: 'Khóa chặt đệm đùi, chọn thanh cong dài.', altMachine: 'Máy kéo xô khối Iso-Lateral' },
  barbell_row: { equipment: 'barbell', equipmentLabel: '🏋️ Tạ đòn', machineSetup: 'Gập thân ~45° lưng phẳng, kéo thanh sát rốn.', altMachine: 'Máy kéo lưng tỳ ngực (Chest-Supported Row) hoặc Ngồi kéo cáp' },
  face_pull: { equipment: 'cable', equipmentLabel: '🔗 Máy cáp', machineSetup: 'Ròng rọc ngang mặt gắn dây thừng đôi.', altMachine: 'Máy ép vai sau (Reverse Pec Deck)' },
  bicep_curl: { equipment: 'dumbbell', equipmentLabel: '💪 Tạ đơn', machineSetup: 'Khuỷu cố định cạnh sườn, hạ chậm 2 giây.', altMachine: 'Máy cuốn tay trước (Preacher Curl) hoặc Cuốn cáp' },
  leg_raise: { equipment: 'bodyweight', equipmentLabel: '🤸 Xà/Thân', machineSetup: 'Có thể dùng ghế tựa tay Captain Chair đỡ mỏi vai.', altMachine: 'Máy gập bụng ngồi' },
  back_squat: { equipment: 'barbell', equipmentLabel: '🏋️ Tạ đòn', machineSetup: 'Chốt an toàn dưới đáy squat 5cm.', altMachine: 'Máy đạp đùi 45° (Leg Press) hoặc Hack Squat' },
  rdl: { equipment: 'barbell', equipmentLabel: '🏋️ Tạ đòn', machineSetup: 'Hạ sát ống đồng tới căng đùi sau rồi siết mông lên.', altMachine: 'Máy móc đùi sau ngồi (Seated Leg Curl)' },
  split_squat: { equipment: 'dumbbell', equipmentLabel: '💪 Tạ đơn', machineSetup: 'Bước trước ~2.5 bàn chân, mu bàn chân sau tỳ ghế.', altMachine: 'Đạp đùi 1 chân trên máy Leg Press' },
  glute_bridge: { equipment: 'machine', equipmentLabel: '⚙️ Máy khối', machineSetup: 'Đệm ngang nếp hông, cẳng chân vuông góc đỉnh.', altMachine: 'Máy đẩy hông Hip Thrust hoặc Cable Pull-Through' },
  calf_raise: { equipment: 'machine', equipmentLabel: '⚙️ Máy khối', machineSetup: 'Mũi chân 1/3 đặt bục, hạ chậm 3s.', altMachine: 'Máy nhón bắp chân ngồi / đứng' },
  goblet_squat: { equipment: 'dumbbell', equipmentLabel: '💪 Tạ đơn', machineSetup: 'Ôm tạ sát ngực, lưng trung tính.', altMachine: 'Máy đá đùi trước (Leg Extension) hoặc Leg Press' },
  single_leg_rdl: { equipment: 'dumbbell', equipmentLabel: '💪 Tạ đơn', machineSetup: 'Cân bằng hông, không xoay xương chậu.', altMachine: 'Máy móc đùi sau nằm / ngồi' },
  pogo_jump: { equipment: 'bodyweight', equipmentLabel: '🤸 Xà/Thân', machineSetup: 'Nền phẳng êm vừa phải, tiếp đất mũi chân.', altMachine: 'Nhón bắp chân nhịp nhanh' },
  box_jump: { equipment: 'bodyweight', equipmentLabel: '🤸 Xà/Thân', machineSetup: 'Chọn bục cao 35–60cm, bước xuống không nhảy lùi.', altMachine: 'Đạp đùi nhanh nhẹ trên Leg Press' },
  dead_bug: { equipment: 'bodyweight', equipmentLabel: '🤸 Xà/Thân', machineSetup: 'Thảm sàn êm, ép lưng dưới sát thảm.', altMachine: 'Chống xoay cáp (Cable Pallof)' },
  side_plank: { equipment: 'bodyweight', equipmentLabel: '🤸 Xà/Thân', machineSetup: 'Cẳng tay vuông góc vai trên thảm.', altMachine: 'Xoay eo dây cáp (Cable Woodchopper)' },
  push_up: { equipment: 'bodyweight', equipmentLabel: '🤸 Xà/Thân', machineSetup: 'Chống tay trên bục nếu mới bắt đầu.', altMachine: 'Máy đẩy ngực ngồi (Seated Chest Press)' },
  deadlift: { equipment: 'barbell', equipmentLabel: '🏋️ Tạ đòn', machineSetup: 'Thanh tạ sát giữa bàn chân, lưng phẳng tuyệt đối.', altMachine: 'Ghế gập lưng 45° + Máy đạp đùi' },
};

export function getExerciseEquipmentMeta(ex = {}) {
  if (ex && ex.equipment && ex.machineSetup) {
    return {
      equipment: ex.equipment,
      equipmentLabel: ex.equipmentLabel || '⚙️ Máy tập',
      machineSetup: ex.machineSetup,
      altMachine: ex.altMachine || '',
    };
  }
  const fb = FALLBACK_META_BY_ANIM[ex?.animKey] || {
    equipment: 'machine',
    equipmentLabel: '⚙️ Máy / Tạ',
    machineSetup: 'Điều chỉnh ghế/đệm vừa tầm khớp, thử 1 hiệp nhẹ trước khi tăng tạ.',
    altMachine: '',
  };
  return fb;
}

function foldVi(str = '') {
  return String(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

export function filterGymExercises(list = [], { muscle = 'all', equipment = 'all', query = '' } = {}) {
  const q = foldVi(query);
  return (Array.isArray(list) ? list : []).filter((ex) => {
    if (!ex) return false;
    if (muscle && muscle !== 'all') {
      const allM = new Set([...(ex.primaryMuscles || []), ...(ex.secondaryMuscles || [])]);
      let ok = false;
      if (muscle === 'chest') ok = allM.has('chest');
      else if (muscle === 'back') ok = allM.has('back');
      else if (muscle === 'shoulders_arms') ok = allM.has('shoulders') || allM.has('arms');
      else if (muscle === 'core') ok = allM.has('core');
      else if (muscle === 'legs') ok = allM.has('quads') || allM.has('glutes') || allM.has('hamstrings') || allM.has('calves');
      if (!ok) return false;
    }
    if (equipment && equipment !== 'all') {
      const meta = getExerciseEquipmentMeta(ex);
      if (meta.equipment !== equipment) return false;
    }
    if (q) {
      const meta = getExerciseEquipmentMeta(ex);
      const hay = foldVi(`${ex.name} ${ex.muscle} ${meta.equipmentLabel} ${meta.machineSetup} ${meta.altMachine}`);
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

// === 3-TRACK TRAINING PLANS (Running 4-week cycle · Concurrent Run+Gym · Gym Machine Splits) ===
export const RUNNING_MESOCYCLE_WEEKS = [
  { id: 'w1', label: 'T1 · Nền', volPct: 85, note: 'Tuần 1/4: Làm quen tải lượng (~85%), ưu tiên đúng form & ngủ đủ 7–8h.' },
  { id: 'w2', label: 'T2 · Tăng', volPct: 95, note: 'Tuần 2/4: Tăng dần khối lượng (+10%), tuân quy tắc an toàn ACWR 0.8–1.3.' },
  { id: 'w3', label: 'T3 · Đỉnh', volPct: 105, note: 'Tuần 3/4: Tuần tải cao nhất (~105%), bù đủ nước & đạm 1.6 g/kg/ngày.' },
  { id: 'w4', label: 'T4 · Xả tải', volPct: 75, note: 'Tuần 4/4 (Deload −25%): Giảm khối lượng để cơ & gân siêu bù khỏe hơn.' },
];

export function buildConcurrentWeeklyPlan(level = {}, goal = 'health') {
  const rank = Math.max(1, Math.min(6, Number(level?.rank) || 2));
  const easyKmh = Number(level?.defaultEasyKmh) || 8.4;
  const tempoKmh = Number(level?.defaultTempoKmh) || 9.8;
  const isFatLoss = goal === 'fatloss';
  const days = [
    {
      id: 'c1', day: 'T2', type: 'GYM ĐẨY',
      line: isFatLoss ? '40p · Ngực/Vai/Tay sau + Bụng (máy khối & cáp)' : '45p · Ngực/Vai/Tay sau + Bụng (ưu tiên tăng sức mạnh)',
      gymSplitId: 'push_chest',
    },
    {
      id: 'c2', day: 'T3', type: 'CHẠY NHẸ',
      line: `${rank >= 4 ? 45 : 30}p · Chạy nhẹ nền hiếu khí (${easyKmh} km/h)`,
    },
    {
      id: 'c3', day: 'T4', type: 'GYM CHÂN',
      line: rank >= 4 ? '50p · Leg Press / Hack Squat / Seated Leg Curl / Bắp chân' : '40p · Goblet/Leg Press / Leg Curl / Mông & Bắp chân',
      gymSplitId: 'legs_glutes',
    },
    {
      id: 'c4', day: 'T5', type: 'GYM KÉO',
      line: '45p · Lưng xô (Lat Pulldown / Row) + Tay trước + Face Pull',
      gymSplitId: 'pull_back',
    },
    {
      id: 'c5', day: 'T6', type: rank >= 3 ? 'BỀN NHANH' : 'CHẠY NHẸ',
      line: rank >= 3
        ? `Cách Chân ≥48h · 2×${rank >= 5 ? 10 : 6}p ngưỡng (${tempoKmh} km/h)`
        : '25p chạy nhẹ + 4×15s rướn tốc ngắn',
    },
    {
      id: 'c6', day: 'CN', type: 'CHẠY DÀI',
      line: `${rank >= 5 ? 90 : rank >= 3 ? 60 : 40}p · Chạy dài đều sức (${Math.max(6.5, easyKmh - 0.3).toFixed(1)} km/h)`,
    },
  ];
  return {
    id: `concurrent_${level?.id || 'beginner_5k'}`,
    title: `Chạy + Gym Kết Hợp · Cấp ${rank} (${level?.difficulty || 'Cơ bản'})`,
    scienceNote: 'Tách buổi Chân nặng (T4) khỏi Chạy bền nhanh (T6) & Chạy dài (CN) ≥48h giúp tăng hiệu quả chạy 3–8% mà không kiệt sức trùng lặp (Blagrove 2018; Llanos-Lagos 2024).',
    days,
  };
}

export const GYM_MACHINE_PLANS = [
  {
    id: 'fullbody_3',
    short: 'Toàn thân 3b',
    title: 'Toàn Thân Máy Khối (3 buổi/tuần)',
    freq: 'T2 · T4 · T6 · 45–55p/buổi',
    scienceNote: 'Hợp người mới & runner bận rộn: dùng máy khối an toàn khi gần mỏi, đủ kích thích cơ 3 lần/tuần (Haugen 2023; Schoenfeld 2016).',
    days: [
      { id: 'gm3_1', day: 'T2', type: 'TOÀN THÂN A', line: 'Leg Press · Chest Press · Lat Pulldown · Seated Leg Curl · Ab Crunch', gymSplitId: 'machines', equipFilter: 'machine' },
      { id: 'gm3_2', day: 'T4', type: 'TOÀN THÂN B', line: 'Hack Squat · Shoulder Press · Chest-Supported Row · Hip Thrust · Calf', gymSplitId: 'machines', equipFilter: 'machine' },
      { id: 'gm3_3', day: 'T6', type: 'TOÀN THÂN C', line: 'Cable Crossover · Seated Cable Row · Cable Lateral · Leg Ext · Cable Crunch', gymSplitId: 'machines', equipFilter: 'cable' },
    ],
  },
  {
    id: 'upper_lower_4',
    short: 'Trên/Dưới 4b',
    title: 'Thân Trên / Thân Dưới theo Máy (4 buổi/tuần)',
    freq: 'T2 · T3 · T5 · T6 · ~50p/buổi',
    scienceNote: 'Mỗi nhóm cơ đạt 10–14 hiệp/tuần với 72h phục hồi giữa các buổi cùng nhóm cơ (Schoenfeld 2017; Maeo 2021).',
    days: [
      { id: 'gm4_1', day: 'T2', type: 'TRÊN A', line: 'Chest Press · Iso-Lateral Lat · Shoulder Press · Cable Row · Triceps Pushdown', gymSplitId: 'push_chest', equipFilter: 'machine' },
      { id: 'gm4_2', day: 'T3', type: 'DƯỚI A', line: 'Leg Press 45° · Seated Leg Curl · Leg Extension · Hip Thrust · Seated Calf', gymSplitId: 'legs_glutes', equipFilter: 'machine' },
      { id: 'gm4_3', day: 'T5', type: 'TRÊN B', line: 'Smith Incline · Assisted Pull-Up · Reverse Pec Deck · Preacher Curl · Overhead Cable Tri', gymSplitId: 'pull_back', equipFilter: 'cable' },
      { id: 'gm4_4', day: 'T6', type: 'DƯỚI B', line: 'Hack Squat · Lying Leg Curl · Hip Abductor · Standing Calf · Ab Crunch', gymSplitId: 'legs_glutes', equipFilter: 'machine' },
    ],
  },
  {
    id: 'ppl_5',
    short: 'PPL 5b',
    title: 'Đẩy / Kéo / Chân Chuyên Sâu (5 buổi/tuần)',
    freq: 'T2–T6 · ~55–65p/buổi',
    scienceNote: 'Kết hợp tạ đòn/Smith (nền lực) + máy khối & cáp (giữ đường lực căng đều, an toàn gần thất bại — Haugen 2023; Maeo 2023).',
    days: [
      { id: 'gm5_1', day: 'T2', type: 'ĐẨY (NGỰC/VAI)', line: 'Smith Incline · Pec Deck · Shoulder Press · Cable Lateral · Overhead Cable Tri', gymSplitId: 'push_chest', equipFilter: 'all' },
      { id: 'gm5_2', day: 'T3', type: 'KÉO (LƯNG/XÔ)', line: 'Wide Lat Pulldown · Chest-Supported Row · Straight-Arm PD · Face Pull · Preacher Curl', gymSplitId: 'pull_back', equipFilter: 'all' },
      { id: 'gm5_3', day: 'T4', type: 'CHÂN (ĐÙI/MÔNG)', line: 'Leg Press · Hack Squat · Seated Leg Curl · Hip Thrust · Seated/Standing Calf', gymSplitId: 'legs_glutes', equipFilter: 'machine' },
      { id: 'gm5_4', day: 'T5', type: 'THÂN TRÊN', line: 'Chest Press · Cable Row · Cable Crossover · Reverse Pec Deck · Cable Curl', gymSplitId: 'machines', equipFilter: 'cable' },
      { id: 'gm5_5', day: 'T6', type: 'CHÂN & LÕI', line: 'Smith Squat · Lying Leg Curl · Leg Extension · Back Extension · Cable Crunch', gymSplitId: 'runner_core', equipFilter: 'all' },
    ],
  },
];
