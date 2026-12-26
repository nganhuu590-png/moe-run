import {
  RunTracker,
  CadenceMetronome,
  BackgroundKeepAlive,
  formatDistance,
  formatDuration,
  formatSpeed,
  formatPace,
  DEMO_ROUTES,
} from './tracker.js';
import {
  RUNNING_LEVELS,
  RUNNING_METHODS,
  RUN_GOALS,
  SCIENTIFIC_REFERENCES,
  GITHUB_OPEN_SOURCE_REFS,
  INTERVAL_WORKOUTS,
  PHYSIQUE_TIERS,
  ABBREVIATION_GLOSSARY,
  computePhysiqueProfile,
  classifyRunnerLevel,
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
  calculateHeatAndFueling,
  evaluateGhostRace,
  computeBestEfforts,
  calculateCalories,
  recommendSpeedForProfile,
  computeFitnessFatigue,
  compareRunSegments,
  computePersonalRecords,
  evaluateRunGoal,
} from './science.js';
import {
  GymExercisePlayer,
  renderMuscleBodyMapSvg,
  MUSCLE_LABELS,
} from './gym-visual.js';
import { renderRankBadgeSvg, getRankThemeMeta } from './rank-fx.js';
import {
  drawFitnessChart,
  drawWeeklyKmChart,
  drawSplitCompareChart,
  drawActivityHeatmap,
  shareOrDownloadRunCard,
} from './charts.js';
import { OfflineVectorMap, CITIES, detectCityForLatLng } from './map.js';
import {
  THEME_KEY,
  VOICE_KEY,
  AUTOPAUSE_KEY,
  migrateLegacyStorage,
  loadHistory,
  saveRun,
  deleteRun,
  clearHistory,
  loadProfile,
  saveProfile,
  recordBodyCheckIn,
  loadPlanProgress,
  savePlanProgress,
  saveActiveRun,
  loadActiveRun,
  clearActiveRun,
  loadGoalConfig,
  saveGoalConfig,
  loadIntervalId,
  saveIntervalId,
  loadMetronomeBpm,
  saveMetronomeBpm,
  loadKeepAlive,
  saveKeepAlive,
  loadCountdownEnabled,
  saveCountdownEnabled,
  loadCityId,
  saveCityId,
  isOnboarded,
  markOnboarded,
  loadGymProgress,
  saveGymProgress,
  downloadBackupJson,
  importRunsFromText,
  seedDemoHistory,
  downloadGpx,
  downloadTcx,
  downloadHistoryCsv,
} from './storage.js';
import {
  loadAccount,
  signOutAccount,
  loadFirebaseConfig,
  saveFirebaseConfig,
  loadSyncState,
  markPendingSync,
  signInLocalAccount,
  signInWithGoogleFirebase,
  syncAccountToCloud,
  fetchLeaderboardFromCloud,
} from './auth-sync.js';

migrateLegacyStorage();

const $ = (id) => document.getElementById(id);

const el = {
  offlineBadge: $('offline-badge'),
  gpsBadge: $('gps-badge'),
  btnAccount: $('btn-account'),
  brandRankDot: $('brand-rank-dot'),
  btnDemo: $('btn-demo'),
  btnMetronome: $('btn-metronome'),
  btnVoice: $('btn-voice'),
  btnTheme: $('btn-theme'),
  btnInstall: $('btn-install'),
  mapCanvas: $('map-canvas'),
  mapSearchInput: $('map-search-input'),
  btnSearchClear: $('btn-search-clear'),
  mapSearchResults: $('map-search-results'),
  mapCaption: $('map-caption'),
  reviewBanner: $('review-banner'),
  reviewBannerText: $('review-banner-text'),
  btnCloseReview: $('btn-close-review'),
  heatmapLegend: $('heatmap-legend'),
  btnZoomIn: $('btn-zoom-in'),
  btnZoomOut: $('btn-zoom-out'),
  btnHeatmap: $('btn-heatmap'),
  btnAllRoutes: $('btn-all-routes'),
  btnGpsCenter: $('btn-gps-center'),
  btnCityNt: $('btn-city-nt'),
  btnCityBmt: $('btn-city-bmt'),
  btnFitCity: $('btn-fit-city'),
  demoRouteBar: $('demo-route-bar'),
  bodyRecheckBanner: $('body-recheck-banner'),
  bodyRecheckText: $('body-recheck-text'),
  btnRecheckNow: $('btn-recheck-now'),
  goalSetupBar: $('goal-setup-bar'),
  goalExplainBox: $('goal-explain-box'),
  btnPacerMode: $('btn-pacer-mode'),
  goalLiveBar: $('goal-live-bar'),
  goalLiveText: $('goal-live-text'),
  pacerPill: $('pacer-pill'),
  goalProgress: $('goal-progress'),
  liveSplitsBar: $('live-splits-bar'),
  valDistance: $('val-distance'),
  valDuration: $('val-duration'),
  valSpeed: $('val-speed'),
  valPace: $('val-pace'),
  valCalories: $('val-calories'),
  valCaloriesNet: $('val-calories-net'),
  valAvgSpeed: $('val-avg-speed'),
  statusNote: $('status-note'),
  btnStart: $('btn-start'),
  btnLock: $('btn-lock'),
  btnPause: $('btn-pause'),
  btnResume: $('btn-resume'),
  btnStop: $('btn-stop'),
  btnUnlock: $('btn-unlock'),
  unlockFill: $('unlock-fill'),
  blackoutOverlay: $('blackout-overlay'),
  blackoutDist: $('blackout-dist'),
  blackoutTime: $('blackout-time'),
  blackoutPace: $('blackout-pace'),
  btnBlackoutUnlock: $('btn-blackout-unlock'),
  blackoutUnlockFill: $('blackout-unlock-fill'),
  // Tabs
  viewRun: $('view-run'),
  viewGym: $('view-gym'),
  viewPlan: $('view-plan'),
  viewAnalytics: $('view-analytics'),
  viewHistory: $('view-history'),
  tabRun: $('tab-run'),
  tabGym: $('tab-gym'),
  tabPlan: $('tab-plan'),
  tabAnalytics: $('tab-analytics'),
  tabHistory: $('tab-history'),
  // Plan (concise & level-synced)
  bannerLevel: $('banner-level'),
  bannerSub: $('banner-sub'),
  btnBodyCheckIn: $('btn-body-checkin'),
  btnReopenOnboard: $('btn-reopen-onboard'),
  calcMetBadge: $('calc-met-badge'),
  inpHeight: $('inp-height'),
  inpWeight: $('inp-weight'),
  inpAge: $('inp-age'),
  inpSex: $('inp-sex'),
  inpLevel: $('inp-level'),
  inpRecheckMonths: $('inp-recheck-months'),
  inpGoal: $('inp-goal'),
  valProteinTarget: $('val-protein-target'),
  bodyLogBox: $('body-log-box'),
  inpCalcKm: $('inp-calc-km'),
  inpCalcSpeed: $('inp-calc-speed'),
  calcResults: $('calc-results'),
  recSpeedNote: $('rec-speed-note'),
  inpAutoPause: $('inp-autopause'),
  inpKeepAlive: $('inp-keepalive'),
  inpCountdown: $('inp-countdown'),
  tdeeMacroBox: $('tdee-macro-box'),
  countdownOverlay: $('countdown-overlay'),
  countdownNum: $('countdown-num'),
  vdotBadge: $('vdot-badge'),
  zonesTable: $('zones-table'),
  planLevelTag: $('plan-level-tag'),
  btnAutoLevel: $('btn-auto-level'),
  planPctBadge: $('plan-pct-badge'),
  difficultyBar: $('difficulty-bar'),
  planReqBox: $('plan-req-box'),
  planProgressFill: $('plan-progress-fill'),
  planDays: $('plan-days'),
  btnGymLogSession: $('btn-gym-log-session'),
  gymPctBadge: $('gym-pct-badge'),
  gymProgramBar: $('gym-program-bar'),
  gymMuscleFilter: $('gym-muscle-filter'),
  gymNote: $('gym-note'),
  gymSplitScience: $('gym-split-science'),
  gymStageTitle: $('gym-stage-title'),
  gymStageTempo: $('gym-stage-tempo'),
  btnGymMode: $('btn-gym-mode'),
  btnGymPlay: $('btn-gym-play'),
  btnGymSpeed: $('btn-gym-speed'),
  btnGymAngle: $('btn-gym-angle'),
  gymPhotoStage: $('gym-photo-stage'),
  gymPhoto0: $('gym-photo-0'),
  gymPhoto1: $('gym-photo-1'),
  gymPhotoPhase: $('gym-photo-phase'),
  btnGymFrame0: $('btn-gym-frame-0'),
  btnGymFrame1: $('btn-gym-frame-1'),
  gymCanvas: $('gym-canvas'),
  gymMuscleMap: $('gym-muscle-map'),
  gymMuscleTags: $('gym-muscle-tags'),
  gymStageCue: $('gym-stage-cue'),
  gymLoadHint: $('gym-load-hint'),
  gym1rmBadge: $('gym-1rm-badge'),
  gymVolumeBadge: $('gym-volume-badge'),
  gymSetRows: $('gym-set-rows'),
  gymTimerVal: $('gym-timer-val'),
  btnGymTimerStop: $('btn-gym-timer-stop'),
  gymWarmupBox: $('gym-warmup-box'),
  gymExercises: $('gym-exercises'),
  gymProteinBadge: $('gym-protein-badge'),
  gymScienceBox: $('gym-science-box'),
  heatRiskBadge: $('heat-risk-badge'),
  inpTemp: $('inp-temp'),
  inpHumidity: $('inp-humidity'),
  heatResults: $('heat-results'),
  heatNote: $('heat-note'),
  methodsList: $('methods-list'),
  glossaryList: $('glossary-list'),
  refsList: $('refs-list'),
  ossList: $('oss-list'),
  // Analytics
  btnSeedDemo: $('btn-seed-demo'),
  anCtl: $('an-ctl'),
  anAtl: $('an-atl'),
  anTsb: $('an-tsb'),
  anAcwr: $('an-acwr'),
  anStatusBanner: $('an-status-banner'),
  anMuscleVolume: $('an-muscle-volume'),
  anHrMax: $('an-hr-max'),
  anHrZones: $('an-hr-zones'),
  anStreak: $('an-streak'),
  anBestStreak: $('an-best-streak'),
  anEddington: $('an-eddington'),
  anEddingtonNext: $('an-eddington-next'),
  chartHeatmap: $('chart-heatmap'),
  anVdotBadge: $('an-vdot-badge'),
  chartFitness: $('chart-fitness'),
  chartWeekly: $('chart-weekly'),
  racePredictions: $('race-predictions'),
  cmpRunA: $('cmp-run-a'),
  cmpRunB: $('cmp-run-b'),
  cmpSummary: $('cmp-summary'),
  chartSplits: $('chart-splits'),
  cmpTable: $('cmp-table'),
  btnCmpMap: $('btn-cmp-map'),
  // History & Physique Super Tier Rank
  rankHeroCard: $('rank-hero-card'),
  rankBadgeStage: $('rank-badge-stage'),
  rankBadgeSvg: $('rank-badge-svg'),
  rankEmoji: $('rank-emoji'),
  rankTitle: $('rank-title'),
  rankSummary: $('rank-summary'),
  btnRankResetPreview: $('btn-rank-reset-preview'),
  btnOpenAccount: $('btn-open-account'),
  rankNextText: $('rank-next-text'),
  syncStatusBadge: $('sync-status-badge'),
  rankPhysiquePills: $('rank-physique-pills'),
  rankTierLabel: $('rank-tier-label'),
  rankTierProgress: $('rank-tier-progress'),
  physiqueTierTable: $('physique-tier-table'),
  inlineLbBadge: $('inline-lb-badge'),
  inlineLbSortBar: $('inline-lb-sort-bar'),
  inlineLeaderboardList: $('inline-leaderboard-list'),
  histTotalKm: $('hist-total-km'),
  histTotalKcal: $('hist-total-kcal'),
  histCount: $('hist-count'),
  prLongest: $('pr-longest'),
  prSpeed: $('pr-speed'),
  prBestKm: $('pr-best-km'),
  prKcal: $('pr-kcal'),
  prEfforts: $('pr-efforts'),
  btnExportCsv: $('btn-export-csv'),
  btnBackupJson: $('btn-backup-json'),
  btnImportFile: $('btn-import-file'),
  inpImportFile: $('inp-import-file'),
  histImportNote: $('hist-import-note'),
  historyList: $('history-list'),
  historyEmpty: $('history-empty'),
  btnClearHistory: $('btn-clear-history'),
  // Dialogs
  dlgStop: $('dlg-confirm-stop'),
  dlgStopSummary: $('dlg-stop-summary'),
  inpStopRpe: $('inp-stop-rpe'),
  dlgClear: $('dlg-confirm-clear'),
  dlgInstall: $('dlg-install'),
  btnPromptInstall: $('btn-prompt-install'),
  // Account & Leaderboard dialog
  dlgAccount: $('dlg-account'),
  accStatusBox: $('acc-status-box'),
  btnGoogleLogin: $('btn-google-login'),
  btnSyncNow: $('btn-sync-now'),
  btnSignOut: $('btn-sign-out'),
  accLocalForm: $('acc-local-form'),
  inpAccName: $('inp-acc-name'),
  inpAccEmail: $('inp-acc-email'),
  btnLocalLogin: $('btn-local-login'),
  lbSourceBadge: $('lb-source-badge'),
  lbSortBar: $('lb-sort-bar'),
  leaderboardList: $('leaderboard-list'),
  inpFbApiKey: $('inp-fb-apikey'),
  inpFbDomain: $('inp-fb-domain'),
  inpFbProject: $('inp-fb-project'),
  btnSaveFb: $('btn-save-fb'),
  // Onboarding dialog
  dlgOnboarding: $('dlg-onboarding'),
  btnObGoogle: $('btn-ob-google'),
  obGoogleStatus: $('ob-google-status'),
  obName: $('ob-name'),
  obCity: $('ob-city'),
  obHeight: $('ob-height'),
  obWeight: $('ob-weight'),
  obAge: $('ob-age'),
  obSex: $('ob-sex'),
  obLevel: $('ob-level'),
  obRecheck: $('ob-recheck'),
  obGoal: $('ob-goal'),
  obPreview: $('ob-preview'),
};

// Default Dark Gymmer theme
let voiceEnabled = localStorage.getItem(VOICE_KEY) !== '0';
let autoPauseEnabled = localStorage.getItem(AUTOPAUSE_KEY) === '1';
let keepAliveEnabled = loadKeepAlive();
let countdownEnabled = loadCountdownEnabled();
let countdownTimer = null;
let previewTierNum = null;
const keepAlive = new BackgroundKeepAlive({ enabled: keepAliveEnabled });
let lastCheckpointMs = 0;
let currentTheme = localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
let profile = loadProfile();
let planState = loadPlanProgress();
let gymState = loadGymProgress();
let selectedGymExId = null;
let gymMuscleFilterMode = 'all';
let gymVisualMode = 'photo'; // 'photo' | '3d'
let gymPhotoPlaying = true;
let gymPhotoFrame = 0;
let gymPhotoSpeed = 1;
let gymPhotoTimer = null;
let gymPlayer = null;
let gymTimerId = null;
let gymTimerEndMs = 0;
let lbSortMode = 'physique';
let lastLbItems = [];
let lastLbLocalUid = 'me';
let goalConfig = loadGoalConfig();
let intervalId = loadIntervalId();
if (intervalId && !INTERVAL_WORKOUTS.some((w) => w.id === intervalId)) {
  intervalId = saveIntervalId(null);
}
if (intervalId && goalConfig.goalId !== 'free') {
  goalConfig = saveGoalConfig({ ...goalConfig, goalId: 'free' });
}
const METRO_STEPS = [0, 165, 170, 175, 180, 185];
let metronomeBpm = loadMetronomeBpm();
const metronome = new CadenceMetronome({ bpm: metronomeBpm });
let ghostRun = null;
let allRoutesActive = false;
let currentCityId = loadCityId();
const cityDataCache = new Map();
let autoDetectedCityOnce = false;
let pocketLocked = false;

function clearLifetimeHeatmapUi() {
  allRoutesActive = false;
  el.btnAllRoutes?.classList.remove('active-heat');
}

function clearGhostState() {
  ghostRun = null;
  map.setGhostPos(null);
}
let renderedSplitCount = -1;
let unlockTimer = null;
let unlockStartMs = 0;
let unlockRaf = 0;
let deferredInstallPrompt = null;
let pendingStopAction = false;
let currentTab = 'run';
let comparePair = { aId: null, bId: null };

function applyTheme(theme) {
  currentTheme = theme === 'light' ? 'light' : 'dark';
  if (currentTheme === 'light') {
    document.documentElement.setAttribute('data-theme', 'light');
    el.btnTheme.textContent = '☾';
  } else {
    document.documentElement.removeAttribute('data-theme');
    el.btnTheme.textContent = '☀';
  }
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', currentTheme === 'light' ? '#f1f5f9' : '#050507');
  localStorage.setItem(THEME_KEY, currentTheme);
  map.setTheme(currentTheme);
  if (gymPlayer) gymPlayer.setTheme(currentTheme);
  if (currentTab === 'analytics') renderAnalytics();
}

const map = new OfflineVectorMap(el.mapCanvas, {
  theme: currentTheme,
  onPan: () => el.btnGpsCenter.classList.remove('following'),
});
applyTheme(currentTheme);

const tracker = new RunTracker({
  profile,
  goalConfig,
  intervalId,
  autoPause: autoPauseEnabled,
  onUpdate: (snap) => {
    renderTelemetry(snap);
    maybeCheckpointRun(snap);
  },
  onStatus: (ev) => {
    if (ev.message) el.statusNote.textContent = ev.message;
    if (ev.type === 'auto_paused' || ev.type === 'auto_resumed') {
      maybeCheckpointRun(tracker.getSnapshot(), true);
    }
  },
  onSplit: (split) => announceSplit(split),
  onGoalMilestone: (ev) => announceGoalMilestone(ev),
  onIntervalPhase: (ev) => announceIntervalPhase(ev),
});

function maybeCheckpointRun(snap, force = false) {
  if (snap.state === 'idle') return;
  const now = Date.now();
  if (!force && now - lastCheckpointMs < 2000) return;
  lastCheckpointMs = now;
  const serialized = tracker.serializeState();
  if (serialized) saveActiveRun(serialized);
}

function applyVoiceUi() {
  el.btnVoice.textContent = voiceEnabled ? '🔊' : '🔇';
  el.btnVoice.classList.toggle('active-voice', voiceEnabled);
  el.btnVoice.setAttribute('aria-pressed', String(voiceEnabled));
}

function applyMetronomeUi() {
  if (!el.btnMetronome) return;
  el.btnMetronome.textContent = metronomeBpm > 0 ? String(metronomeBpm) : '🥁';
  el.btnMetronome.classList.toggle('active-metro', metronomeBpm > 0);
  el.btnMetronome.setAttribute('aria-pressed', String(metronomeBpm > 0));
  el.btnMetronome.title = metronomeBpm > 0 ? `Nhịp bước chân: ${metronomeBpm} SPM` : 'Bật nhịp bước chân (SPM)';
}

function announceSplit(split) {
  if (!split) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try { navigator.vibrate([60, 50, 80]); } catch { /* ignore */ }
  }
  if (!voiceEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.18);
    }
  } catch {
    // Ignore audio context restriction
  }
  try {
    if ('speechSynthesis' in window) {
      const utter = new SpeechSynthesisUtterance(
        `Đã hoàn thành ki lô mét số ${split.km}, tốc độ ${split.speedKmh} ki lô mét mỗi giờ`
      );
      utter.lang = 'vi-VN';
      utter.rate = 1.05;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utter);
    }
  } catch {
    // Ignore speech synthesis unsupported
  }
}

function announceGoalMilestone(ev) {
  if (!ev || !ev.goal) return;
  const isDone = ev.milestone === 'done';
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try { navigator.vibrate(isDone ? [120, 60, 120, 60, 180] : [70, 50, 70]); } catch { /* ignore */ }
  }
  el.statusNote.textContent = isDone
    ? `🎯 HOÀN THÀNH MỤC TIÊU ${ev.goal.label}!`
    : `🔥 Đã đạt 50% mục tiêu ${ev.goal.label}`;
  if (!voiceEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = isDone ? 1046 : 784;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + (isDone ? 0.28 : 0.16));
    }
  } catch { /* ignore */ }
  try {
    if ('speechSynthesis' in window) {
      const msg = isDone
        ? `Chúc mừng, bạn đã hoàn thành mục tiêu ${ev.goal.label}`
        : `Bạn đã hoàn thành một nửa mục tiêu ${ev.goal.label}`;
      const utter = new SpeechSynthesisUtterance(msg);
      utter.lang = 'vi-VN';
      utter.rate = 1.05;
      window.speechSynthesis.speak(utter);
    }
  } catch { /* ignore */ }
}

function announceIntervalPhase(ev) {
  if (!ev || !ev.workout) return;
  const isWork = ev.phase === 'work';
  const isDone = ev.phase === 'done';
  const vibPattern = isDone ? [120, 60, 120, 60, 180] : isWork ? [100, 40, 100] : [60];
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try { navigator.vibrate(vibPattern); } catch { /* ignore */ }
  }
  const msgText = isDone
    ? `Hoàn thành bài biến tốc ${ev.workout.label}`
    : isWork
      ? `Vòng ${ev.round} trên ${ev.totalRounds}: tăng tốc`
      : `Vòng ${ev.round}: hồi phục nhẹ`;
  el.statusNote.textContent = `⏱ ${msgText}`;
  if (!voiceEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = isDone ? 1046 : isWork ? 920 : 587;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + (isDone ? 0.28 : 0.16));
    }
  } catch { /* ignore */ }
  try {
    if ('speechSynthesis' in window) {
      const utter = new SpeechSynthesisUtterance(msgText);
      utter.lang = 'vi-VN';
      utter.rate = 1.05;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utter);
    }
  } catch { /* ignore */ }
}

function applyGoalSetupUi() {
  const rec = recommendSpeedForProfile(profile);
  if (el.goalSetupBar) {
    for (const btn of el.goalSetupBar.querySelectorAll('[data-goal-id]')) {
      const id = btn.getAttribute('data-goal-id');
      btn.classList.toggle('active', !intervalId && id === goalConfig.goalId);
    }
    for (const btn of el.goalSetupBar.querySelectorAll('[data-interval-id]')) {
      btn.classList.toggle('active-interval', btn.getAttribute('data-interval-id') === intervalId);
    }
  }
  if (el.btnPacerMode) {
    const labels = {
      off: 'Dẫn tốc: Tắt',
      easy: `Nhẹ ${rec.easyPace}`,
      tempo: `Bền ${rec.tempoPace}`,
    };
    el.btnPacerMode.textContent = labels[goalConfig.pacerMode] || 'Dẫn tốc: Tắt';
    el.btnPacerMode.classList.toggle('active-pacer', goalConfig.pacerMode !== 'off');
  }
  if (el.goalExplainBox) {
    if (intervalId) {
      const iv = INTERVAL_WORKOUTS.find((w) => w.id === intervalId);
      el.goalExplainBox.textContent = iv ? `💡 ${iv.label}: ${iv.desc}` : '';
    } else {
      const g = RUN_GOALS.find((x) => x.id === goalConfig.goalId) || RUN_GOALS[0];
      const pacerNote =
        goalConfig.pacerMode === 'easy'
          ? ` · Dẫn tốc Nhẹ (${rec.easyPace}/km)`
          : goalConfig.pacerMode === 'tempo'
            ? ` · Dẫn tốc Bền nhanh (${rec.tempoPace}/km)`
            : '';
      el.goalExplainBox.textContent = `💡 ${g.label}: ${g.desc}${pacerNote}`;
    }
  }
  const nut = calculateNutritionAndStrengthTargets(profile);
  if (el.bodyRecheckBanner) {
    el.bodyRecheckBanner.hidden = !nut.recheckDue;
    if (nut.recheckDue && el.bodyRecheckText) {
      el.bodyRecheckText.textContent = `⚖️ Đã ${nut.daysSinceCheck} ngày chưa cân đo lại — cập nhật để chỉnh tốc độ & mức tạ!`;
    }
  }
}

function renderTelemetry(snap) {
  el.valDistance.textContent = formatDistance(snap.distanceM);
  el.valDuration.textContent = formatDuration(snap.elapsedMs);
  el.valSpeed.textContent = formatSpeed(snap.currentSpeedKmh);
  el.valPace.textContent = formatPace(snap.currentPaceSec || snap.avgPaceSec);
  el.valAvgSpeed.textContent = formatSpeed(snap.avgSpeedKmh);
  el.valCalories.textContent = String(snap.caloriesGross || 0);
  el.valCaloriesNet.textContent = String(snap.caloriesNet || 0);

  if (snap.demoMode) {
    el.gpsBadge.textContent = 'DEMO ±4m';
    el.gpsBadge.className = 'badge badge-info';
  } else if (snap.gpsError) {
    el.gpsBadge.textContent = 'GPS: yếu';
    el.gpsBadge.className = 'badge badge-warn';
    el.statusNote.textContent = snap.gpsError;
  } else if (Number.isFinite(snap.gpsAccuracy)) {
    const acc = Math.round(snap.gpsAccuracy);
    el.gpsBadge.textContent = `GPS ±${acc}m`;
    el.gpsBadge.className = acc <= 25 ? 'badge badge-ok' : 'badge badge-warn';
  } else {
    el.gpsBadge.textContent = 'GPS: chờ';
    el.gpsBadge.className = 'badge badge-muted';
  }

  const idle = snap.state === 'idle';
  const running = snap.state === 'running';
  const paused = snap.state === 'paused';
  if (idle && pocketLocked) pocketLocked = false;
  if (el.blackoutOverlay) {
    el.blackoutOverlay.hidden = idle || !pocketLocked;
    if (!el.blackoutOverlay.hidden) {
      el.blackoutDist.textContent = `${formatDistance(snap.distanceM)} km`;
      el.blackoutTime.textContent = formatDuration(snap.elapsedMs);
      const gpsTxt = snap.demoMode
        ? 'DEMO'
        : Number.isFinite(snap.gpsAccuracy)
          ? `GPS ±${Math.round(snap.gpsAccuracy)}m`
          : 'GPS chờ';
      el.blackoutPace.textContent = `${formatPace(snap.currentPaceSec || snap.avgPaceSec)} /km · ${gpsTxt}`;
    }
  }

  // Sync Cadence Metronome with running state
  if (running && metronomeBpm > 0) {
    metronome.setBpm(metronomeBpm);
    metronome.start();
  } else {
    metronome.stop();
  }

  el.btnStart.hidden = !idle;
  el.btnLock.hidden = idle || pocketLocked;
  el.btnPause.hidden = !running || pocketLocked;
  el.btnResume.hidden = !paused || pocketLocked;
  el.btnStop.hidden = idle || pocketLocked;
  el.btnUnlock.hidden = idle || !pocketLocked;
  el.btnDemo.disabled = !idle;
  el.btnDemo.classList.toggle('active', snap.demoMode);
  el.btnDemo.setAttribute('aria-pressed', String(snap.demoMode));
  el.demoRouteBar.hidden = !snap.demoMode || !idle;
  el.goalSetupBar.hidden = !idle;

  // Live Goal, Interval Coach, Ghost Racer & Pacer progress
  const rec = recommendSpeedForProfile(profile);
  const ivState = evaluateIntervalProgress(snap.intervalId || intervalId, snap.elapsedMs, snap.distanceM);
  const gRace = ghostRun && !idle ? evaluateGhostRace(ghostRun, snap.elapsedMs, snap.distanceM) : { active: false };
  if (gRace.active && gRace.lat !== null && gRace.lng !== null) {
    map.setGhostPos({ lat: gRace.lat, lng: gRace.lng });
  } else if (idle || !ghostRun) {
    map.setGhostPos(null);
  }
  const gState = evaluateRunGoal({
    goalId: snap.goalConfig?.goalId || goalConfig.goalId,
    pacerMode: snap.goalConfig?.pacerMode || goalConfig.pacerMode,
    distanceM: snap.distanceM,
    elapsedMs: snap.elapsedMs,
    currentSpeedKmh: snap.currentSpeedKmh,
    avgSpeedKmh: snap.avgSpeedKmh,
    easyKmh: rec.easyKmh,
    tempoKmh: rec.tempoKmh,
  });
  const showLiveGoal = !idle && (ivState.active || gRace.active || gState.active);
  el.goalLiveBar.hidden = !showLiveGoal;
  if (showLiveGoal) {
    if (ivState.active) {
      const remLabel = ivState.phase === 'done'
        ? 'Xong bài tập'
        : ivState.workout.mode === 'distance'
          ? `Còn ${ivState.remaining}m`
          : `Còn ${formatDuration(ivState.remaining).slice(3)}`;
      el.goalLiveText.textContent = `${ivState.workout.label} · Vòng ${ivState.round}/${ivState.totalRounds} · ${remLabel}`;
      el.goalProgress.hidden = false;
      el.goalProgress.value = ivState.pct;
      el.pacerPill.hidden = false;
      if (ivState.phase === 'done') {
        el.pacerPill.textContent = 'HOÀN THÀNH';
        el.pacerPill.className = 'pacer-pill done';
      } else if (ivState.phase === 'work') {
        el.pacerPill.textContent = 'TĂNG TỐC';
        el.pacerPill.className = 'pacer-pill work';
      } else {
        el.pacerPill.textContent = 'HỒI PHỤC';
        el.pacerPill.className = 'pacer-pill rest';
      }
    } else if (gRace.active) {
      const ghostPct = Math.min(100, Math.round((snap.distanceM / Math.max(1, ghostRun.distanceM)) * 100));
      el.goalLiveText.textContent = `👻 Ghost ${gRace.routeName} · ${ghostPct}%`;
      el.goalProgress.hidden = false;
      el.goalProgress.value = ghostPct;
      el.pacerPill.hidden = false;
      el.pacerPill.textContent = gRace.label;
      el.pacerPill.className = gRace.status === 'ahead'
        ? 'pacer-pill ghost-ahead'
        : gRace.status === 'behind'
          ? 'pacer-pill ghost-behind'
          : 'pacer-pill ghost-even';
    } else {
      if (gState.hasGoal) {
        const etaStr = gState.etaSec && gState.pct < 100 ? ` · Còn ~${formatDuration(gState.etaSec * 1000).slice(3)}` : '';
        el.goalLiveText.textContent = `${gState.goal.label} · ${gState.pct}% · ${gState.remainingText}${etaStr}`;
        el.goalProgress.hidden = false;
        el.goalProgress.value = gState.pct;
      } else {
        el.goalLiveText.textContent = `Dẫn tốc ${goalConfig.pacerMode === 'tempo' ? 'Bền nhanh' : 'Nhẹ'} (${gState.targetKmh} km/h)`;
        el.goalProgress.hidden = true;
      }
      if (gState.pacerStatus !== 'off') {
        el.pacerPill.hidden = false;
        el.pacerPill.textContent = gState.pacerLabel;
        el.pacerPill.className = `pacer-pill ${gState.pacerStatus}`;
      } else {
        el.pacerPill.hidden = true;
      }
    }
  }

  // Live 1 km Splits strip
  const splits = snap.splits || [];
  if (splits.length !== renderedSplitCount) {
    renderedSplitCount = splits.length;
    el.liveSplitsBar.hidden = splits.length === 0;
    if (splits.length > 0) {
      el.liveSplitsBar.innerHTML = splits
        .map((s) => `<span class="split-pill"><b>K${s.km}</b>${formatPace(s.paceSec || s.splitSec)}</span>`)
        .join('');
      el.liveSplitsBar.scrollLeft = el.liveSplitsBar.scrollWidth;
    } else {
      el.liveSplitsBar.innerHTML = '';
    }
  }

  if (running) {
    const rName = DEMO_ROUTES[snap.demoRouteKey]?.label || 'Trần Phú';
    el.statusNote.textContent = snap.demoMode
      ? `DEMO x8: ${rName}`
      : 'GPS vệ tinh offline đang ghi nhận...';
  } else if (paused) {
    el.statusNote.textContent = snap.recovered
      ? `Đã khôi phục buổi chạy dở (${formatDistance(snap.distanceM)} km) — bấm TIẾP TỤC`
      : snap.autoPaused
        ? 'TỰ TẠM DỪNG (ĐỨNG YÊN)'
        : 'TẠM DỪNG';
  } else if (snap.demoMode) {
    el.statusNote.textContent = `DEMO: ${DEMO_ROUTES[snap.demoRouteKey]?.label || 'Trần Phú'}`;
  } else if (!snap.gpsError) {
    el.statusNote.textContent = `Bật GPS là hiện vị trí offline tại ${CITIES[currentCityId]?.shortName || 'Nha Trang'}`;
  }

  map.setActiveRoute(snap.points);
  if (snap.lastPosition) {
    map.setGps(snap.lastPosition);
    if (!snap.demoMode && !autoDetectedCityOnce && snap.state === 'idle') {
      const detected = detectCityForLatLng(snap.lastPosition.lat, snap.lastPosition.lng);
      if (detected && detected !== currentCityId) {
        autoDetectedCityOnce = true;
        loadOfflineCity(detected);
      }
    }
  }
}

function showTab(tab) {
  currentTab = tab;
  const mapTabs = [
    ['run', el.viewRun, el.tabRun],
    ['gym', el.viewGym, el.tabGym],
    ['plan', el.viewPlan, el.tabPlan],
    ['analytics', el.viewAnalytics, el.tabAnalytics],
    ['history', el.viewHistory, el.tabHistory],
  ];
  for (const [key, view, btn] of mapTabs) {
    const active = key === tab;
    view.classList.toggle('active', active);
    view.hidden = !active;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  }
  if (tab === 'run') {
    stopGymPlayback();
    map.resize();
  } else if (tab === 'gym') {
    renderGymView();
    if (gymVisualMode === '3d') {
      gymPlayer?.resize();
      gymPlayer?.start();
    } else {
      startGymPhotoLoop();
    }
  } else if (tab === 'plan') {
    stopGymPlayback();
    renderPlanView();
  } else if (tab === 'analytics') {
    stopGymPlayback();
    renderAnalytics();
  } else if (tab === 'history') {
    stopGymPlayback();
    renderHistory();
  }
}

function populateStaticPlanControls() {
  el.inpLevel.innerHTML = '';
  if (el.obLevel) el.obLevel.innerHTML = '';
  for (const lv of RUNNING_LEVELS) {
    const opt = document.createElement('option');
    opt.value = lv.id;
    opt.textContent = lv.name;
    el.inpLevel.append(opt);
    if (el.obLevel) {
      const obOpt = document.createElement('option');
      obOpt.value = lv.id;
      obOpt.textContent = `${lv.shortDiff} · ${lv.difficulty}`;
      el.obLevel.append(obOpt);
    }
  }
  el.inpHeight.value = String(profile.heightCm);
  el.inpWeight.value = String(profile.weightKg);
  el.inpAge.value = String(profile.age);
  el.inpSex.value = profile.sex;
  el.inpLevel.value = profile.levelId;
  if (el.inpRecheckMonths) el.inpRecheckMonths.value = String(profile.recheckMonths === 3 ? 3 : 1);
  el.inpGoal.value = profile.goal;
  el.inpCalcKm.value = String(profile.calcDistanceKm);
  el.inpCalcSpeed.value = String(profile.calcSpeedKmh);
  if (el.inpAutoPause) el.inpAutoPause.checked = autoPauseEnabled;
  if (el.inpKeepAlive) el.inpKeepAlive.checked = keepAliveEnabled;
  if (el.inpCountdown) el.inpCountdown.checked = countdownEnabled;

  // 3 ultra-short golden rules
  el.methodsList.innerHTML = RUNNING_METHODS.map((m) =>
    `<div class="method-item"><strong>${m.title}</strong><span>${m.summary}</span></div>`
  ).join('');

  // Plain-Vietnamese abbreviation glossary
  if (el.glossaryList) {
    el.glossaryList.innerHTML = ABBREVIATION_GLOSSARY.map((g) =>
      `<div class="glossary-item"><dt>${g.term}</dt><dd>${g.meaning}</dd></div>`
    ).join('');
  }

  // 8 references tucked inside <details>
  el.refsList.innerHTML = SCIENTIFIC_REFERENCES.map((r) =>
    `<li><strong>${r.authors} (${r.year})</strong> — ${r.title} <em>${r.venue}</em>.</li>`
  ).join('');

  // 5 curated GitHub open-source inspirations
  if (el.ossList) {
    el.ossList.innerHTML = GITHUB_OPEN_SOURCE_REFS.map((g) =>
      `<li><strong>${g.repo}</strong> — ${g.feature}.</li>`
    ).join('');
  }
}

function readProfileFromInputs() {
  profile = saveProfile({
    ...profile,
    heightCm: Number(el.inpHeight.value) || 170,
    weightKg: Number(el.inpWeight.value) || 65,
    age: Number(el.inpAge.value) || 26,
    sex: el.inpSex.value === 'female' ? 'female' : 'male',
    levelId: el.inpLevel.value,
    recheckMonths: Number(el.inpRecheckMonths?.value) === 3 ? 3 : 1,
    goal: el.inpGoal.value,
    calcDistanceKm: Number(el.inpCalcKm.value) || 5,
    calcSpeedKmh: Number(el.inpCalcSpeed.value) || 9.5,
  });
  const rec = recommendSpeedForProfile(profile);
  profile = saveProfile({ ...profile, thresholdSpeedKmh: rec.tempoKmh });
  tracker.setProfile(profile);
  applyGoalSetupUi();
  renderPlanView();
  if (currentTab === 'gym') renderGymView();
}

function renderPlanView() {
  const cal = calculateCalories({
    weightKg: profile.weightKg,
    heightCm: profile.heightCm,
    age: profile.age,
    sex: profile.sex,
    distanceKm: profile.calcDistanceKm,
    speedKmh: profile.calcSpeedKmh,
  });
  const rec = recommendSpeedForProfile(profile);
  const lv = rec.level;

  el.bannerLevel.textContent = `CẤP ${lv.rank}`;
  el.bannerSub.textContent = `Chạy nhẹ ${rec.easyKmh} km/h (${rec.easyPace}/km) · Bền nhanh ${rec.tempoKmh} km/h`;
  el.vdotBadge.textContent = `Thể lực ${rec.vdot} (VDOT)`;
  el.calcMetBadge.textContent = `Đốt ${cal.met}× nghỉ (MET) · ${cal.durationMin}p`;

  el.calcResults.innerHTML = `
    <div class="kpi-box"><span class="metric-label">CALO ĐỐT</span><strong class="accent-volt">${cal.grossKcal}</strong><small>Thực đốt ${cal.netKcal} kcal</small></div>
    <div class="kpi-box"><span class="metric-label">TỐC ĐỘ NHẸ</span><strong>${rec.easyKmh}</strong><small>${rec.easyPace}/km · ${lv.sessionsPerWeek} buổi/tuần</small></div>
    <div class="kpi-box"><span class="metric-label">BMI (CƠ THỂ)</span><strong>${cal.bmi.bmi}</strong><small>${cal.bmi.category}</small></div>
  `;

  el.recSpeedNote.className = cal.bmi.bmi >= 27.5 ? 'callout warn' : 'callout ok';
  el.recSpeedNote.textContent = cal.bmi.bmi >= 27.5
    ? `BMI ${cal.bmi.bmi}: giảm tốc xuống ≤${rec.easyKmh} km/h để bảo vệ gối.`
    : `${lv.speedRange} · ${lv.weeklyKm} · ${lv.focus}`;

  // Nutrition & 1-3 Month Body Check-In Log
  const nut = calculateNutritionAndStrengthTargets(profile);
  if (el.valProteinTarget) el.valProteinTarget.textContent = `${nut.proteinMinG}–${nut.proteinOptG} g/ngày`;
  if (el.bodyLogBox) {
    const log = Array.isArray(profile.bodyLog) ? profile.bodyLog : [];
    if (log.length === 0) {
      el.bodyLogBox.innerHTML = `<strong>Chưa có mốc cân đo lưu trữ.</strong> Bấm <em>Cân lại (1–3 tháng)</em> để lưu lịch sử chiều cao & cân nặng — ${nut.nextCheckLabel}.`;
    } else {
      const latest = log[log.length - 1];
      const prev = log.length >= 2 ? log[log.length - 2] : null;
      const diffW = prev ? Math.round((latest.weightKg - prev.weightKg) * 10) / 10 : 0;
      const diffStr = prev ? ` (${diffW > 0 ? '+' : ''}${diffW} kg so với ${prev.date})` : '';
      el.bodyLogBox.innerHTML = `<strong>Đo gần nhất (${latest.date}):</strong> ${latest.heightCm} cm · ${latest.weightKg} kg · BMI ${latest.bmi}${diffStr}. ${nut.nextCheckLabel}.`;
    }
  }

  // Difficulty-Split Weekly Plan (6 levels, 1 line per session)
  el.planLevelTag.textContent = `CẤP ${lv.rank} · ${lv.difficulty.toUpperCase()}`;
  if (el.difficultyBar) {
    el.difficultyBar.innerHTML = '';
    for (const item of RUNNING_LEVELS) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = item.id === lv.id ? 'diff-chip active' : 'diff-chip';
      chip.textContent = item.shortDiff;
      chip.title = `${item.name} — ${item.requirement}`;
      chip.addEventListener('click', () => {
        el.inpLevel.value = item.id;
        readProfileFromInputs();
      });
      el.difficultyBar.append(chip);
    }
  }
  if (el.planReqBox) {
    const stars = '★'.repeat(lv.stars) + '☆'.repeat(Math.max(0, 6 - lv.stars));
    el.planReqBox.textContent = `${stars} Độ khó ${lv.difficulty} · Yêu cầu: ${lv.requirement} · Khối lượng: ${lv.weeklyKm}`;
  }
  if (!planState.completed[lv.id]) planState.completed[lv.id] = {};
  const doneMap = planState.completed[lv.id];
  const sessions = lv.plan || [];
  let doneCount = 0;
  el.planDays.innerHTML = '';
  for (const d of sessions) {
    const isDone = Boolean(doneMap[d.id]);
    if (isDone) doneCount++;
    const li = document.createElement('li');
    li.className = 'check-item';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = isDone;
    cb.addEventListener('change', () => {
      planState.completed[lv.id][d.id] = cb.checked;
      savePlanProgress(planState);
      renderPlanView();
    });
    const bodyWrap = document.createElement('div');
    bodyWrap.className = 'plan-check-body';
    const text = document.createElement('span');
    text.className = 'check-line';
    text.textContent = `${d.day} · ${d.type} · ${d.line}`;
    const guide = getDetailedSessionGuide(d, profile.age);
    const sub = document.createElement('span');
    sub.className = 'plan-detail-sub';
    sub.textContent = `Nhịp tim ${guide.zoneKey} (${guide.hrRange}) · Khởi động: ${guide.warmup} · Thả lỏng: ${guide.cooldown}`;
    bodyWrap.append(text, sub);
    li.append(cb, bodyWrap);
    el.planDays.append(li);
  }
  const pct = sessions.length ? Math.round((doneCount / sessions.length) * 100) : 0;
  el.planPctBadge.textContent = `${pct}%`;
  el.planProgressFill.style.width = `${pct}%`;

  // TDEE & Macro nutrition breakdown (Mifflin 1990 · Morton 2018 · ISSN 2017)
  if (el.tdeeMacroBox) {
    const m = calculateTdeeAndMacros(profile);
    el.tdeeMacroBox.innerHTML = `
      <div class="macro-grid">
        <div class="kpi-box"><span class="metric-label">MỤC TIÊU</span><strong class="accent-volt">${m.targetKcal}</strong><small>kcal/ngày</small></div>
        <div class="kpi-box"><span class="metric-label">ĐẠM</span><strong>${m.proteinG}g</strong><small>Protein</small></div>
        <div class="kpi-box"><span class="metric-label">TINH BỘT</span><strong>${m.carbG}g</strong><small>Carb</small></div>
        <div class="kpi-box"><span class="metric-label">CHẤT BÉO</span><strong>${m.fatG}g</strong><small>Fat</small></div>
      </div>
      <div class="mini-help-note" style="margin-top:6px">BMR (nền): ${m.bmr} kcal · TDEE (tổng ngày ×${m.factor}): ${m.tdee} kcal · ${m.goalLabel}.</div>
    `;
  }

  // Compact 5 VDOT zones
  el.zonesTable.innerHTML =
    `<div class="tbl-row head"><span>Z</span><span>Mục đích</span><span>Tốc độ</span><span>Pace</span></div>` +
    rec.zones.map((z) => `
      <div class="tbl-row">
        <span class="zone-chip z-${z.key}">${z.key}</span>
        <span>${z.name.split(' (')[0]}</span>
        <strong>${z.kmh} km/h</strong>
        <span>${z.pace}/km</span>
      </div>
    `).join('');

  renderHeatFuel();
  renderGymView();
}

function applyGymPhotoFrame(frameIdx = 0) {
  gymPhotoFrame = frameIdx ? 1 : 0;
  el.gymPhoto0?.classList.toggle('active', gymPhotoFrame === 0);
  el.gymPhoto1?.classList.toggle('active', gymPhotoFrame === 1);
  el.btnGymFrame0?.classList.toggle('active', gymPhotoFrame === 0);
  el.btnGymFrame1?.classList.toggle('active', gymPhotoFrame === 1);
  if (el.gymPhotoPhase) {
    el.gymPhotoPhase.textContent = gymPhotoFrame === 0
      ? 'TƯ THẾ 1/2 · BẮT ĐẦU'
      : 'TƯ THẾ 2/2 · ĐỈNH ĐỘNG TÁC';
  }
}

function stopGymPhotoLoop() {
  if (gymPhotoTimer !== null) {
    clearInterval(gymPhotoTimer);
    gymPhotoTimer = null;
  }
}

function startGymPhotoLoop() {
  stopGymPhotoLoop();
  if (gymVisualMode !== 'photo' || !gymPhotoPlaying || currentTab !== 'gym') return;
  const intervalMs = Math.round(1350 / (gymPhotoSpeed || 1));
  gymPhotoTimer = setInterval(() => {
    applyGymPhotoFrame(gymPhotoFrame === 0 ? 1 : 0);
  }, intervalMs);
}

function stopGymPlayback() {
  stopGymPhotoLoop();
  gymPlayer?.stop();
}

function syncGymStageControls() {
  const is3d = gymVisualMode === '3d';
  if (el.btnGymMode) {
    el.btnGymMode.textContent = is3d ? '🧊 3D xoay' : '📸 Ảnh thật';
    el.btnGymMode.classList.toggle('active', true);
  }
  if (el.gymPhotoStage) el.gymPhotoStage.hidden = is3d;
  if (el.gymCanvas) el.gymCanvas.hidden = !is3d;
  if (el.btnGymAngle) el.btnGymAngle.hidden = !is3d;

  if (is3d && gymPlayer) {
    const st = gymPlayer.getState();
    if (el.btnGymPlay) {
      el.btnGymPlay.textContent = st.playing ? '⏸' : '▶';
      el.btnGymPlay.classList.toggle('active', st.playing);
      el.btnGymPlay.setAttribute('aria-pressed', String(st.playing));
    }
    if (el.btnGymSpeed) el.btnGymSpeed.textContent = `${st.speed}x`;
    if (el.btnGymAngle) el.btnGymAngle.textContent = st.angleLabel;
  } else {
    if (el.btnGymPlay) {
      el.btnGymPlay.textContent = gymPhotoPlaying ? '⏸' : '▶';
      el.btnGymPlay.classList.toggle('active', gymPhotoPlaying);
      el.btnGymPlay.setAttribute('aria-pressed', String(gymPhotoPlaying));
    }
    if (el.btnGymSpeed) el.btnGymSpeed.textContent = `${gymPhotoSpeed}x`;
  }
}

function matchesMuscleFilter(ex, mode) {
  if (!ex || mode === 'all') return true;
  const all = new Set([...(ex.primaryMuscles || []), ...(ex.secondaryMuscles || [])]);
  if (mode === 'chest') return all.has('chest');
  if (mode === 'back') return all.has('back');
  if (mode === 'shoulders_arms') return all.has('shoulders') || all.has('arms');
  if (mode === 'core') return all.has('core');
  if (mode === 'legs') return all.has('quads') || all.has('glutes') || all.has('hamstrings') || all.has('calves');
  return true;
}

function renderGymSetLogger(ex) {
  if (!ex || !el.gymSetRows) return;
  const sug = computeSuggestedGymLoad(ex, profile);
  if (el.gymLoadHint) el.gymLoadHint.textContent = `💪 ${sug.label}`;

  if (!gymState.setLogs || typeof gymState.setLogs !== 'object') gymState.setLogs = {};
  if (!Array.isArray(gymState.setLogs[ex.id]) || gymState.setLogs[ex.id].length !== sug.sets) {
    gymState.setLogs[ex.id] = Array.from({ length: sug.sets }, () => ({
      kg: sug.weightKg,
      reps: sug.reps,
      done: false,
    }));
  }
  const rows = gymState.setLogs[ex.id];
  const calcTotalVolume = () =>
    Math.round(
      Object.values(gymState.setLogs || {}).reduce(
        (sum, arr) =>
          sum +
          (Array.isArray(arr)
            ? arr.reduce((s, r) => s + (r?.done ? (Number(r.kg) || 0) * (Number(r.reps) || 0) : 0), 0)
            : 0),
        0
      )
    );
  const updateVolBadge = () => {
    if (el.gymVolumeBadge) el.gymVolumeBadge.textContent = `Tổng tạ: ${calcTotalVolume().toLocaleString('vi-VN')} kg`;
    if (el.gym1rmBadge) {
      const doneRows = rows.filter((r) => r && r.done && Number(r.kg) > 0);
      const pool = doneRows.length ? doneRows : rows.filter((r) => Number(r?.kg) > 0);
      let best1Rm = 0;
      for (const r of pool) {
        const est = estimateOneRepMax(Number(r.kg) || 0, Number(r.reps) || 1);
        if (est > best1Rm) best1Rm = est;
      }
      el.gym1rmBadge.textContent = best1Rm > 0 ? `1RM: ~${best1Rm} kg` : '1RM: -- kg';
    }
  };
  updateVolBadge();

  el.gymSetRows.innerHTML = '';
  rows.forEach((row, idx) => {
    const div = document.createElement('div');
    div.className = row.done ? 'set-row done' : 'set-row';
    const num = document.createElement('span');
    num.className = 'set-row-num';
    num.textContent = `Hiệp ${idx + 1}`;

    const wWrap = document.createElement('label');
    wWrap.className = 'set-input-wrap';
    const wInp = document.createElement('input');
    wInp.type = 'number';
    wInp.min = '0';
    wInp.max = '400';
    wInp.step = '1';
    wInp.value = String(row.kg);
    wInp.setAttribute('aria-label', `Tạ kg hiệp ${idx + 1}`);
    const onKgChange = () => {
      rows[idx].kg = Math.max(0, Number(wInp.value) || 0);
      gymState = saveGymProgress(gymState);
      updateVolBadge();
    };
    wInp.addEventListener('input', onKgChange);
    wInp.addEventListener('change', onKgChange);
    wWrap.append(wInp, document.createTextNode('kg'));

    const rWrap = document.createElement('label');
    rWrap.className = 'set-input-wrap';
    const rInp = document.createElement('input');
    rInp.type = 'number';
    rInp.min = '1';
    rInp.max = '100';
    rInp.step = '1';
    rInp.value = String(row.reps);
    rInp.setAttribute('aria-label', `Số lần hiệp ${idx + 1}`);
    const onRepsChange = () => {
      rows[idx].reps = Math.max(1, Number(rInp.value) || 1);
      gymState = saveGymProgress(gymState);
      updateVolBadge();
    };
    rInp.addEventListener('input', onRepsChange);
    rInp.addEventListener('change', onRepsChange);
    rWrap.append(rInp, document.createTextNode('lần'));

    const doneBtn = document.createElement('button');
    doneBtn.type = 'button';
    doneBtn.className = row.done ? 'set-done-btn checked' : 'set-done-btn';
    doneBtn.textContent = '✓';
    doneBtn.setAttribute('aria-pressed', String(Boolean(row.done)));
    doneBtn.title = row.done ? 'Bỏ đánh dấu xong hiệp' : `Đánh dấu xong & nghỉ ${ex.restSec}s`;
    doneBtn.addEventListener('click', () => {
      const nextDone = !rows[idx].done;
      rows[idx].done = nextDone;
      div.classList.toggle('done', nextDone);
      doneBtn.classList.toggle('checked', nextDone);
      doneBtn.setAttribute('aria-pressed', String(nextDone));
      gymState = saveGymProgress(gymState);
      updateVolBadge();
      if (nextDone) startGymRestTimer(ex.restSec || 60);
    });

    div.append(num, wWrap, rWrap, doneBtn);
    el.gymSetRows.append(div);
  });
}

function renderGymScienceBox() {
  if (!el.gymScienceBox) return;
  const nut = calculateNutritionAndStrengthTargets(profile);
  if (el.gymProteinBadge) el.gymProteinBadge.textContent = `Đạm ~${nut.proteinOptG}g/ngày (${nut.weightKg}kg)`;
  el.gymScienceBox.innerHTML = GYM_SCIENCE_PILLARS.map(
    (p) => `<div class="sci-pillar">
      <span class="sci-pillar-title">${p.title}</span>
      <strong>${p.value}</strong>
      <p>${p.detail}</p>
      <cite>${p.source}</cite>
    </div>`
  ).join('');
}

function renderGymStage(ex) {
  if (!ex) return;
  if (!gymPlayer && el.gymCanvas) {
    gymPlayer = new GymExercisePlayer(el.gymCanvas, {
      theme: currentTheme,
      exercise: ex,
      onStateChange: syncGymStageControls,
    });
  }
  if (el.gymStageTitle) el.gymStageTitle.textContent = ex.name;
  if (el.gymStageTempo) {
    const tempoRaw = ex.tempo || '2-1-1';
    const tempoTxt = /^\d/.test(tempoRaw) ? `Nhịp ${tempoRaw} (hạ-giữ-lên)` : `Kiểu: ${tempoRaw}`;
    el.gymStageTempo.textContent = `${tempoTxt} · ${ex.setsReps}`;
  }
  if (el.gymStageCue) el.gymStageCue.textContent = `💡 Form chuẩn: ${ex.cue}`;
  if (el.gymMuscleMap) {
    el.gymMuscleMap.innerHTML = renderMuscleBodyMapSvg(ex.primaryMuscles || [], ex.secondaryMuscles || []);
  }
  if (el.gymMuscleTags) {
    const pTags = (ex.primaryMuscles || []).map(
      (m) => `<span class="muscle-tag primary">${MUSCLE_LABELS[m] || m}</span>`
    );
    const sTags = (ex.secondaryMuscles || []).map(
      (m) => `<span class="muscle-tag secondary">${MUSCLE_LABELS[m] || m}</span>`
    );
    el.gymMuscleTags.innerHTML = [...pTags, ...sTags].join('');
  }
  renderGymSetLogger(ex);
  // Real-human exercise photos (free-exercise-db, offline)
  const [p0, p1] = getExercisePhotos(ex.animKey);
  if (el.gymPhoto0 && el.gymPhoto0.getAttribute('src') !== p0) {
    el.gymPhoto0.setAttribute('src', p0);
    el.gymPhoto0.alt = `${ex.name} — tư thế bắt đầu`;
  }
  if (el.gymPhoto1 && el.gymPhoto1.getAttribute('src') !== p1) {
    el.gymPhoto1.setAttribute('src', p1);
    el.gymPhoto1.alt = `${ex.name} — tư thế đỉnh động tác`;
  }
  applyGymPhotoFrame(0);
  if (gymPlayer) gymPlayer.setExercise(ex);

  if (gymVisualMode === '3d') {
    stopGymPhotoLoop();
    if (currentTab === 'gym' && gymPlayer) {
      gymPlayer.resize();
      gymPlayer.start();
    }
  } else {
    gymPlayer?.stop();
    if (currentTab === 'gym') startGymPhotoLoop();
  }
  syncGymStageControls();
}

function renderGymView() {
  if (!el.gymExercises || !el.gymProgramBar) return;
  const prog = GYM_PPL_SPLITS.find((p) => p.id === gymState.programId) || GYM_PPL_SPLITS[0];
  el.gymProgramBar.innerHTML = '';
  for (const p of GYM_PPL_SPLITS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = p.id === prog.id ? 'diff-chip active' : 'diff-chip';
    btn.textContent = p.short;
    btn.addEventListener('click', () => {
      gymState = saveGymProgress({ ...gymState, programId: p.id });
      selectedGymExId = null;
      gymMuscleFilterMode = 'all';
      renderGymView();
    });
    el.gymProgramBar.append(btn);
  }
  if (el.gymMuscleFilter) {
    for (const btn of el.gymMuscleFilter.querySelectorAll('[data-muscle-filter]')) {
      btn.classList.toggle('active', btn.getAttribute('data-muscle-filter') === gymMuscleFilterMode);
    }
  }
  const sessions = Math.max(0, Number(gymState.sessionsCount) || 0);
  el.gymNote.textContent = `${prog.name} (${prog.freq}) · Đã log ${sessions} buổi Gym — ${prog.note}`;
  if (el.gymSplitScience) {
    el.gymSplitScience.textContent = `🔬 Vì sao chia vậy? ${prog.splitWhy}`;
  }
  if (el.gymWarmupBox) {
    el.gymWarmupBox.innerHTML = `
      <div class="warmup-col"><strong>🔥 Khởi động động 5 phút</strong><ul>${GYM_WARMUP_COOLDOWN.warmup.map((w) => `<li>${w}</li>`).join('')}</ul></div>
      <div class="warmup-col"><strong>🧘 Thả lỏng &amp; giãn cơ 5 phút</strong><ul>${GYM_WARMUP_COOLDOWN.cooldown.map((c) => `<li>${c}</li>`).join('')}</ul></div>
      <div class="mini-help-note">Nguồn: ${GYM_WARMUP_COOLDOWN.source}</div>
    `;
  }
  if (!gymState.completed[prog.id]) gymState.completed[prog.id] = {};
  const doneMap = gymState.completed[prog.id];
  const filtered = prog.exercises.filter((x) => matchesMuscleFilter(x, gymMuscleFilterMode));
  const listToShow = filtered.length > 0 ? filtered : prog.exercises;
  const activeEx = listToShow.find((x) => x.id === selectedGymExId) || listToShow[0];
  selectedGymExId = activeEx?.id || null;
  renderGymStage(activeEx);
  renderGymScienceBox();

  let doneCount = 0;
  for (const ex of prog.exercises) {
    if (doneMap[ex.id]) doneCount++;
  }
  el.gymExercises.innerHTML = '';
  for (const ex of listToShow) {
    const checked = Boolean(doneMap[ex.id]);
    const li = document.createElement('li');
    li.className = ex.id === selectedGymExId ? 'check-item gym-item selected' : 'check-item gym-item';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = checked;
    cb.addEventListener('click', (e) => e.stopPropagation());
    cb.addEventListener('change', () => {
      gymState.completed[prog.id][ex.id] = cb.checked;
      gymState = saveGymProgress(gymState);
      markPendingSync();
      renderGymView();
      renderRankAndAccount();
    });
    const body = document.createElement('div');
    body.className = 'gym-item-body';
    const main = document.createElement('div');
    main.className = 'gym-item-main';
    const nm = document.createElement('span');
    nm.textContent = ex.name;
    const meta = document.createElement('span');
    meta.className = 'gym-item-meta';
    meta.textContent = `${ex.setsReps} · ${ex.restSec}s`;
    main.append(nm, meta);
    const cue = document.createElement('div');
    cue.className = 'gym-item-cue';
    cue.textContent = `${ex.muscle} — chạm để xem ảnh & ghi hiệp`;
    body.append(main, cue);
    const thumb = document.createElement('img');
    thumb.className = 'gym-item-thumb';
    thumb.loading = 'lazy';
    thumb.src = getExercisePhotos(ex.animKey)[0];
    thumb.alt = ex.name;
    li.append(cb, thumb, body);
    li.addEventListener('click', () => {
      selectedGymExId = ex.id;
      for (const row of el.gymExercises.querySelectorAll('.gym-item')) row.classList.remove('selected');
      li.classList.add('selected');
      renderGymStage(ex);
    });
    el.gymExercises.append(li);
  }
  const pct = prog.exercises.length ? Math.round((doneCount / prog.exercises.length) * 100) : 0;
  el.gymPctBadge.textContent = `${pct}%`;
}

function stopGymRestTimer() {
  if (gymTimerId !== null) {
    clearInterval(gymTimerId);
    gymTimerId = null;
  }
  gymTimerEndMs = 0;
  if (el.gymTimerVal) el.gymTimerVal.textContent = '00:00';
  if (el.btnGymTimerStop) el.btnGymTimerStop.hidden = true;
}

function startGymRestTimer(seconds) {
  stopGymRestTimer();
  const sec = Math.max(5, Number(seconds) || 60);
  gymTimerEndMs = Date.now() + sec * 1000;
  if (el.btnGymTimerStop) el.btnGymTimerStop.hidden = false;
  const tick = () => {
    const remMs = gymTimerEndMs - Date.now();
    if (remMs <= 0) {
      stopGymRestTimer();
      el.gymTimerVal.textContent = 'XONG!';
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try { navigator.vibrate([120, 50, 120]); } catch { /* ignore */ }
      }
      if (voiceEnabled) {
        try {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (AudioCtx) {
            const ctx = new AudioCtx();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.frequency.value = 980;
            gain.gain.value = 0.09;
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.25);
          }
        } catch { /* ignore */ }
      }
      return;
    }
    const remSec = Math.ceil(remMs / 1000);
    el.gymTimerVal.textContent = `${String(Math.floor(remSec / 60)).padStart(2, '0')}:${String(remSec % 60).padStart(2, '0')}`;
  };
  tick();
  gymTimerId = setInterval(tick, 250);
}

function updateOnboardingPreview() {
  if (!el.obPreview) return;
  const draft = {
    heightCm: Number(el.obHeight.value) || 170,
    weightKg: Number(el.obWeight.value) || 65,
    age: Number(el.obAge.value) || 26,
    sex: el.obSex.value === 'female' ? 'female' : 'male',
    levelId: el.obLevel.value || 'beginner_5k',
    recheckMonths: Number(el.obRecheck?.value) === 3 ? 3 : 1,
    goal: el.obGoal.value || 'health',
  };
  const rec = recommendSpeedForProfile(draft);
  const gymProg = recommendGymProgram(draft);
  const nut = calculateNutritionAndStrengthTargets(draft);
  el.obPreview.textContent = `BMI ${rec.bmi} (${rec.category}) · Chạy nhẹ ${rec.easyPace}/km · Đạm ~${nut.proteinOptG}g/ngày · Gym: ${gymProg.short}`;
}

function openOnboardingDialog() {
  if (!el.dlgOnboarding) return;
  const acc = loadAccount();
  el.obName.value = acc?.displayName || '';
  if (el.obGoogleStatus) {
    el.obGoogleStatus.textContent = acc?.provider === 'google'
      ? `✅ Đã đăng nhập Google: ${acc.displayName}${acc.email ? ` (${acc.email})` : ''}`
      : 'Dùng tài khoản Google để lưu chiều cao, cân nặng & lịch sử chạy/Gym giữa máy tính và điện thoại.';
  }
  if (el.btnObGoogle) {
    el.btnObGoogle.textContent = acc?.provider === 'google' ? 'Đã đăng nhập Google ✓' : 'Đăng nhập bằng Google';
  }
  el.obCity.value = currentCityId;
  el.obHeight.value = String(profile.heightCm);
  el.obWeight.value = String(profile.weightKg);
  el.obAge.value = String(profile.age);
  el.obSex.value = profile.sex;
  el.obLevel.value = profile.levelId;
  if (el.obRecheck) el.obRecheck.value = String(profile.recheckMonths === 3 ? 3 : 1);
  el.obGoal.value = profile.goal;
  updateOnboardingPreview();
  if (!el.dlgOnboarding.open) el.dlgOnboarding.showModal();
}

function renderHeatFuel() {
  if (!el.heatResults) return;
  const hf = calculateHeatAndFueling({
    tempC: Number(el.inpTemp?.value) || 31,
    humidityPct: Number(el.inpHumidity?.value) || 78,
    baseSpeedKmh: profile.calcSpeedKmh || 9.5,
    distanceKm: profile.calcDistanceKm || 5,
    weightKg: profile.weightKg || 65,
  });
  el.heatRiskBadge.textContent = `${hf.riskLevel} (-${hf.slowdownPct}%)`;
  el.heatRiskBadge.className = hf.slowdownPct >= 6
    ? 'badge badge-warn'
    : hf.slowdownPct >= 2.5
      ? 'badge badge-info'
      : 'badge badge-ok';
  el.heatResults.innerHTML = `
    <div class="kpi-box"><span class="metric-label">TỐC ĐỘ AN TOÀN</span><strong class="accent-volt">${hf.adjustedPace}</strong><small>${hf.adjustedSpeedKmh} km/h</small></div>
    <div class="kpi-box"><span class="metric-label">NƯỚC / GIỜ</span><strong>${hf.waterMlPerHr}</strong><small>ml (tổng ${hf.totalWaterMl})</small></div>
    <div class="kpi-box"><span class="metric-label">TINH BỘT / GEL</span><strong>${hf.gelsCount > 0 ? `${hf.gelsCount} gel` : '0'}</strong><small>${hf.totalCarbsG}g · ${hf.sodiumMgPerHr}mg muối Na</small></div>
  `;
  el.heatNote.className = hf.slowdownPct >= 6 ? 'callout warn' : 'callout ok';
  el.heatNote.textContent = `Điểm sương ${hf.dewPointC}°C (chỉ số nóng ${hf.heatSumF}°F) — chạy ${hf.durationMin}p nên chậm ~${hf.slowdownPct}% để giữ nhịp tim an toàn.`;
}

function renderAnalytics() {
  const runs = loadHistory();
  const ff = computeFitnessFatigue(runs, profile.thresholdSpeedKmh || 11.5);

  el.anCtl.textContent = ff.ctl.toFixed(1);
  el.anAtl.textContent = ff.atl.toFixed(1);
  el.anTsb.textContent = ff.tsb.toFixed(1);
  el.anAcwr.textContent = ff.acwr.toFixed(2);
  el.anStatusBanner.className = `callout ${ff.statusKey === 'ok' ? 'ok' : ff.statusKey === 'warn' ? 'warn' : ff.statusKey === 'danger' ? 'danger' : ''}`;
  el.anStatusBanner.innerHTML = `<strong>${ff.status}:</strong> ${ff.advice}`;
  el.anVdotBadge.textContent = `VDOT ${ff.bestVdot}`;

  if (el.anMuscleVolume) {
    const vols = computeWeeklyMuscleVolume(gymState, GYM_PPL_SPLITS);
    el.anMuscleVolume.innerHTML = vols.map((v) => `
      <div class="vol-bar-row">
        <span>${v.label}</span>
        <div class="vol-track"><div class="vol-fill${v.sets >= v.target ? ' hit' : ''}" style="width:${v.pct}%"></div></div>
        <span style="text-align:right;color:${v.sets >= v.target ? 'var(--volt)' : 'var(--text-muted)'}">${v.sets}/${v.target} hiệp</span>
      </div>
    `).join('');
  }

  if (el.anHrZones) {
    const hr = calculateHeartRateZones(profile.age);
    if (el.anHrMax) el.anHrMax.textContent = `HRmax ${hr.hrMax} bpm`;
    el.anHrZones.innerHTML =
      `<div class="tbl-row hr-row head"><span>Vùng</span><span>Mục đích</span><span>Nhịp tim</span><span>% Max</span></div>` +
      hr.zones.map((z, i) => {
        const cls = ['z-E', 'z-M', 'z-T', 'z-I', 'z-R'][i] || 'z-E';
        return `<div class="tbl-row hr-row">
          <span class="zone-chip ${cls}">${z.key}</span>
          <span>${z.name}</span>
          <strong>${z.minBpm}–${z.maxBpm} bpm</strong>
          <span>${z.pctRange}</span>
        </div>`;
      }).join('');
  }

  drawFitnessChart(el.chartFitness, ff.series28d, currentTheme);
  drawWeeklyKmChart(el.chartWeekly, ff.weeklyKm, currentTheme);

  const actStats = computeActivityStats(runs);
  el.anStreak.textContent = String(actStats.currentStreak);
  el.anBestStreak.textContent = String(actStats.longestStreak);
  el.anEddington.textContent = `E${actStats.eddingtonKm}`;
  el.anEddingtonNext.textContent = `+${actStats.nextTargetDaysNeeded} ngày ≥${actStats.nextTarget}km`;
  drawActivityHeatmap(el.chartHeatmap, actStats, currentTheme);

  el.racePredictions.innerHTML = ff.predictions.map((p) =>
    `<div class="pred-box"><strong>${p.timeStr}</strong><span>${p.label}</span></div>`
  ).join('');

  // Auto-select two >= 1 km runs by default so segment comparison is immediately useful
  const eligible = runs.filter((r) => (r.distanceM || 0) >= 1000);
  const pickPool = eligible.length >= 2 ? eligible : runs;

  if (runs.length > 0) {
    if (!comparePair.aId || !runs.some((r) => r.id === comparePair.aId)) {
      comparePair.aId = pickPool[0].id;
    }
    if (!comparePair.bId || !runs.some((r) => r.id === comparePair.bId)) {
      comparePair.bId = (pickPool[1] || pickPool[0]).id;
    }
  }

  const fillSelect = (sel, selectedId) => {
    sel.innerHTML = '';
    for (const r of runs) {
      const opt = document.createElement('option');
      opt.value = r.id;
      const dt = new Date(r.startedAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
      opt.textContent = `${dt} · ${r.routeName || 'NT'} (${formatDistance(r.distanceM)}km)`;
      sel.append(opt);
    }
    if (selectedId && runs.some((r) => r.id === selectedId)) sel.value = selectedId;
  };

  fillSelect(el.cmpRunA, comparePair.aId);
  fillSelect(el.cmpRunB, comparePair.bId);
  renderComparison();
}

function renderComparison() {
  const runs = loadHistory();
  const runA = runs.find((r) => r.id === el.cmpRunA.value) || null;
  const runB = runs.find((r) => r.id === el.cmpRunB.value) || null;
  comparePair = { aId: runA?.id || null, bId: runB?.id || null };
  el.btnCmpMap.disabled = !runA;

  if (!runA) {
    el.cmpSummary.textContent = 'Bấm "Nạp mẫu 42 ngày" để xem so sánh từng đoạn 1 km.';
    el.cmpTable.innerHTML = '';
    drawSplitCompareChart(el.chartSplits, { rows: [] }, currentTheme);
    return;
  }

  const cmp = compareRunSegments(runA, runB);
  const deltaText = cmp.deltaTotalSpeedKmh !== null
    ? (cmp.deltaTotalSpeedKmh >= 0 ? `A +${cmp.deltaTotalSpeedKmh} km/h` : `A ${cmp.deltaTotalSpeedKmh} km/h`)
    : '';
  el.cmpSummary.innerHTML = `<strong>${cmp.pacingStyle}</strong>${deltaText ? ` · ${deltaText}` : ''}${cmp.fastestA ? ` · Max Km ${cmp.fastestA.km} (${cmp.fastestA.pace})` : ''}`;

  drawSplitCompareChart(el.chartSplits, cmp, currentTheme);

  el.cmpTable.innerHTML =
    `<div class="tbl-row cmp head"><span>Đoạn</span><span>Buổi A</span><span>Buổi B</span><span>Chênh</span></div>` +
    cmp.rows.map((r) => {
      const aStr = r.a ? `${r.a.pace} (${r.a.speedKmh})` : '--';
      const bStr = r.b ? `${r.b.pace} (${r.b.speedKmh})` : '--';
      let dStr = '--', dCls = '';
      if (r.deltaSec !== null) {
        dStr = r.deltaSec <= 0 ? `${r.deltaSec}s` : `+${r.deltaSec}s`;
        dCls = r.deltaSec <= 0 ? 'pos-fast' : 'pos-slow';
      }
      return `<div class="tbl-row cmp"><strong>Km ${r.km}</strong><span>${aStr}</span><span>${bStr}</span><span class="${dCls}">${dStr}</span></div>`;
    }).join('');
}

function renderRankAndAccount(list = loadHistory()) {
  const physiqueInfo = computePhysiqueProfile({ runs: list, gymState, profile });
  const acc = loadAccount();
  const syncState = loadSyncState();
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
  const curTier = physiqueInfo.tier;
  const nextTier = physiqueInfo.nextTier;
  const displayTier = (previewTierNum ? PHYSIQUE_TIERS.find((t) => t.tier === previewTierNum) : null) || curTier;
  const isPreviewing = Boolean(previewTierNum && displayTier.tier !== curTier.tier);
  const themeMeta = getRankThemeMeta(displayTier.tier);

  if (el.rankHeroCard) {
    el.rankHeroCard.style.setProperty('--rank-aura', themeMeta.aura);
    el.rankHeroCard.style.setProperty('--rank-glow', themeMeta.glow);
    el.rankHeroCard.style.setProperty('--rank-bg', themeMeta.bg);
    for (let i = 1; i <= 10; i++) el.rankHeroCard.classList.remove(`rank-tier-${i}`);
    el.rankHeroCard.classList.add(themeMeta.cls);
  }
  if (el.rankBadgeSvg) {
    el.rankBadgeSvg.innerHTML = renderRankBadgeSvg(displayTier.tier);
  }
  if (el.btnRankResetPreview) {
    el.btnRankResetPreview.hidden = !isPreviewing;
  }

  if (el.brandRankDot) el.brandRankDot.textContent = curTier.emoji;
  if (el.rankEmoji) el.rankEmoji.textContent = displayTier.emoji;
  if (el.rankTitle) {
    el.rankTitle.textContent = `${displayTier.name} · Bậc ${displayTier.tier}/10${isPreviewing ? ' (Xem thử)' : ''}`;
    el.rankTitle.style.color = themeMeta.accent;
  }
  if (el.rankSummary) {
    el.rankSummary.textContent = `${physiqueInfo.physiqueScore} điểm thể hình · ${physiqueInfo.totalKm.toFixed(2)} km · ${physiqueInfo.gymSessions} buổi Gym`;
  }
  if (el.rankNextText) {
    el.rankNextText.textContent = nextTier
      ? `Lên ${nextTier.emoji} ${nextTier.name}: cần thêm ${physiqueInfo.remainingPoints.toLocaleString('vi-VN')} điểm thể hình`
      : `👑 Đã đạt đỉnh tối thượng ${curTier.emoji} ${curTier.name}!`;
  }
  if (el.rankPhysiquePills) {
    el.rankPhysiquePills.innerHTML = `
      <div class="physique-pill"><span>Thể hình</span><strong>${physiqueInfo.physiqueScore}đ</strong><small>${physiqueInfo.physiqueTag}</small></div>
      <div class="physique-pill"><span>Gym</span><strong>${physiqueInfo.gymSessions} buổi</strong><small>${physiqueInfo.gymCompletedExercises} bài tick</small></div>
      <div class="physique-pill"><span>BMI (Cơ thể)</span><strong>${physiqueInfo.bmi}</strong><small>${physiqueInfo.bmiBonus > 0 ? `+${physiqueInfo.bmiBonus} điểm` : physiqueInfo.bmiCategory}</small></div>
    `;
  }
  if (el.rankTierLabel) el.rankTierLabel.textContent = `Điểm ${physiqueInfo.tierProgressPct}%`;
  if (el.rankTierProgress) el.rankTierProgress.value = physiqueInfo.tierProgressPct;

  if (el.syncStatusBadge) {
    if (!acc) {
      el.syncStatusBadge.textContent = 'Chưa đăng nhập';
      el.syncStatusBadge.className = 'badge badge-muted';
    } else if (!isOnline && syncState.pendingCount > 0) {
      el.syncStatusBadge.textContent = `Chờ mạng (${syncState.pendingCount})`;
      el.syncStatusBadge.className = 'badge badge-warn';
    } else if (acc.provider === 'google' && syncState.pendingCount === 0 && syncState.lastSyncedAt) {
      el.syncStatusBadge.textContent = 'Cloud ✓';
      el.syncStatusBadge.className = 'badge badge-ok';
    } else if (acc.provider === 'local') {
      el.syncStatusBadge.textContent = `Lưu máy (${syncState.pendingCount} chờ)`;
      el.syncStatusBadge.className = 'badge badge-info';
    } else {
      el.syncStatusBadge.textContent = `Chờ sync (${syncState.pendingCount})`;
      el.syncStatusBadge.className = 'badge badge-warn';
    }
  }

  if (el.physiqueTierTable) {
    el.physiqueTierTable.innerHTML =
      `<div class="tbl-row tier-row head"><span></span><span>Bậc · Danh hiệu (chạm xem thử)</span><span>Điểm</span></div>` +
      PHYSIQUE_TIERS.map((t) => {
        const isCurrent = t.tier === curTier.tier;
        const isPrev = previewTierNum === t.tier && !isCurrent;
        const reached = t.tier <= curTier.tier;
        const cls = `tbl-row tier-row${isCurrent ? ' current' : ''}${isPrev ? ' previewing' : ''}${reached ? ' reached' : ''}`;
        return `<div class="${cls}" data-preview-tier="${t.tier}" role="button" tabindex="0"><span>${t.emoji}</span><strong>${t.tier}. ${t.name} <small style="opacity:.68;font-weight:600">· ${t.title}</small></strong><span>${t.minScore.toLocaleString('vi-VN')}đ</span></div>`;
      }).join('');
    for (const row of el.physiqueTierTable.querySelectorAll('[data-preview-tier]')) {
      const pick = () => {
        const tierId = Number(row.getAttribute('data-preview-tier'));
        previewTierNum = tierId === curTier.tier || previewTierNum === tierId ? null : tierId;
        renderRankAndAccount(list);
      };
      row.addEventListener('click', pick);
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          pick();
        }
      });
    }
  }

  // Keep inline leaderboard on Rank tab fresh with local profile even before opening dialog
  const localEntry = {
    uid: acc?.uid || 'me',
    displayName: acc?.displayName || 'Bạn (Trên máy)',
    totalKm: physiqueInfo.totalKm,
    totalHours: physiqueInfo.totalHours,
    gymDoneCount: physiqueInfo.gymCompletedExercises,
    gymSessions: physiqueInfo.gymSessions,
    bmi: physiqueInfo.bmi,
    physiqueTag: physiqueInfo.physiqueTag,
    score: physiqueInfo.physiqueScore,
    rankTier: curTier.tier,
    rankName: curTier.name,
    rankEmoji: curTier.emoji,
  };
  lastLbLocalUid = localEntry.uid;
  if (!lastLbItems.length) {
    lastLbItems = [localEntry];
  } else {
    const idx = lastLbItems.findIndex((x) => x.uid === localEntry.uid);
    if (idx >= 0) lastLbItems[idx] = { ...lastLbItems[idx], ...localEntry };
    else lastLbItems.unshift(localEntry);
  }
  renderLeaderboardRows();
  return physiqueInfo;
}

function renderLeaderboardRows() {
  const sorted = [...lastLbItems];
  if (lbSortMode === 'km') {
    sorted.sort((a, b) => (Number(b.totalKm) || 0) - (Number(a.totalKm) || 0));
  } else if (lbSortMode === 'gym') {
    sorted.sort((a, b) => {
      const ga = (Number(b.gymSessions) || 0) * 120 + (Number(b.gymDoneCount) || 0) * 35;
      const gb = (Number(a.gymSessions) || 0) * 120 + (Number(a.gymDoneCount) || 0) * 35;
      return ga - gb;
    });
  } else {
    sorted.sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));
  }

  for (const bar of [el.lbSortBar, el.inlineLbSortBar]) {
    if (!bar) continue;
    for (const btn of bar.querySelectorAll('[data-lb-sort]')) {
      btn.classList.toggle('active', btn.getAttribute('data-lb-sort') === lbSortMode);
    }
  }

  for (const targetList of [el.leaderboardList, el.inlineLeaderboardList]) {
    if (!targetList) continue;
    targetList.innerHTML = '';
    sorted.forEach((item, idx) => {
      const li = document.createElement('li');
      li.className = item.uid === lastLbLocalUid ? 'lb-row me' : 'lb-row';
      const left = document.createElement('span');
      const tagTxt = item.physiqueTag ? ` · ${item.physiqueTag}` : '';
      left.textContent = `#${idx + 1} ${item.rankEmoji || '🥉'} ${item.displayName || 'Runner'}${tagTxt}`;
      const right = document.createElement('span');
      if (lbSortMode === 'km') {
        right.textContent = `${Number(item.totalKm || 0).toFixed(1)}km · ${Number(item.totalHours || 0).toFixed(1)}h`;
      } else if (lbSortMode === 'gym') {
        right.textContent = `${Number(item.gymSessions || 0)}b · ${Number(item.gymDoneCount || 0)} bài`;
      } else {
        right.textContent = `${Number(item.score || 0)}đ · BMI ${Number(item.bmi || 0).toFixed(1)}`;
      }
      li.append(left, right);
      targetList.append(li);
    });
  }
}

async function triggerAutoSync({ silent = true } = {}) {
  const runs = loadHistory();
  const physiqueInfo = computePhysiqueProfile({ runs, gymState, profile });
  const res = await syncAccountToCloud({
    profile,
    plan: planState,
    gymState,
    runs,
    physiqueInfo,
  });
  renderRankAndAccount(runs);
  if (!silent && el.accStatusBox) {
    if (res.ok) {
      el.accStatusBox.className = 'callout ok';
      el.accStatusBox.textContent = 'Đã đồng bộ hồ sơ Thể Hình, Rank 12 Con Giáp & lịch sử lên Cloud ✓';
    } else if (res.status === 'offline') {
      el.accStatusBox.className = 'callout warn';
      el.accStatusBox.textContent = `Đang offline — còn ${res.pendingCount} thay đổi sẽ tự đồng bộ khi có mạng.`;
    } else if (res.status === 'local_only') {
      el.accStatusBox.className = 'callout';
      el.accStatusBox.textContent = 'Đang dùng tài khoản lưu trên máy. Gắn cấu hình Firebase & đăng nhập Google để đồng bộ Cloud.';
    } else if (res.status !== 'no_account') {
      el.accStatusBox.className = 'callout danger';
      el.accStatusBox.textContent = `Đồng bộ chưa thành công (${res.status}${res.code ? ` ${res.code}` : ''}) — dữ liệu vẫn an toàn trên máy.`;
    }
  }
  return res;
}

async function openAccountDialog() {
  const runs = loadHistory();
  const physiqueInfo = renderRankAndAccount(runs);
  const acc = loadAccount();
  const fb = loadFirebaseConfig();
  if (el.inpFbApiKey) el.inpFbApiKey.value = fb?.apiKey || '';
  if (el.inpFbDomain) el.inpFbDomain.value = fb?.authDomain || '';
  if (el.inpFbProject) el.inpFbProject.value = fb?.projectId || '';

  if (acc) {
    const provLabel = acc.provider === 'google' ? 'Google' : 'Nội bộ offline';
    el.accStatusBox.className = 'callout ok';
    el.accStatusBox.textContent = `${physiqueInfo.tier.emoji} ${acc.displayName}${acc.email ? ` (${acc.email})` : ''} · ${provLabel} · ${physiqueInfo.tier.name} (${physiqueInfo.physiqueScore}đ)`;
    el.btnSyncNow.hidden = false;
    el.btnSignOut.hidden = false;
    el.accLocalForm.hidden = true;
  } else {
    el.accStatusBox.className = 'callout';
    el.accStatusBox.textContent = 'Chưa đăng nhập. Dữ liệu vẫn lưu an toàn trên máy và tự đồng bộ khi có mạng.';
    el.btnSyncNow.hidden = true;
    el.btnSignOut.hidden = true;
    el.accLocalForm.hidden = false;
  }

  const localEntry = {
    uid: acc?.uid || 'me',
    displayName: acc?.displayName || 'Bạn (Trên máy)',
    totalKm: physiqueInfo.totalKm,
    totalHours: physiqueInfo.totalHours,
    gymDoneCount: physiqueInfo.gymCompletedExercises,
    gymSessions: physiqueInfo.gymSessions,
    bmi: physiqueInfo.bmi,
    physiqueTag: physiqueInfo.physiqueTag,
    score: physiqueInfo.physiqueScore,
    rankTier: physiqueInfo.tier.tier,
    rankName: physiqueInfo.tier.name,
    rankEmoji: physiqueInfo.tier.emoji,
  };
  lastLbLocalUid = localEntry.uid;
  el.leaderboardList.innerHTML = '';
  const lb = await fetchLeaderboardFromCloud({ localEntry });
  const srcText = lb.source === 'cloud' ? 'Cloud ✓' : 'Trên máy';
  const srcCls = lb.source === 'cloud' ? 'badge badge-ok' : 'badge badge-muted';
  el.lbSourceBadge.textContent = srcText;
  el.lbSourceBadge.className = srcCls;
  if (el.inlineLbBadge) {
    el.inlineLbBadge.textContent = srcText;
    el.inlineLbBadge.className = srcCls;
  }
  lastLbItems = lb.items || [localEntry];
  renderLeaderboardRows();

  if (!el.dlgAccount.open) el.dlgAccount.showModal();
}

function renderHistory() {
  const list = loadHistory();
  renderRankAndAccount(list);
  const totalM = list.reduce((s, r) => s + (r.distanceM || 0), 0);
  const totalKcal = list.reduce((s, r) => s + (r.caloriesGross || 0), 0);
  el.histTotalKm.textContent = formatDistance(totalM);
  el.histTotalKcal.textContent = String(Math.round(totalKcal));
  el.histCount.textContent = String(list.length);
  const pr = computePersonalRecords(list);
  el.prLongest.textContent = formatDistance(pr.longestDistM);
  el.prSpeed.textContent = formatSpeed(pr.fastestAvgKmh);
  el.prBestKm.textContent = pr.bestKmPace;
  el.prKcal.textContent = String(pr.maxCalories);
  const efforts = computeBestEfforts(list);
  el.prEfforts.innerHTML = efforts
    .map((ef) => `<div class="effort-pill"><span>${ef.label}</span><strong>${ef.timeStr}</strong></div>`)
    .join('');
  el.historyEmpty.hidden = list.length > 0;
  el.btnClearHistory.disabled = list.length === 0;
  el.historyList.innerHTML = '';

  for (const r of list) {
    const li = document.createElement('li');
    li.className = 'history-item';

    const head = document.createElement('div');
    head.className = 'hist-head';
    const dt = document.createElement('span');
    dt.className = 'hist-date';
    dt.textContent = `${r.routeName || 'Nha Trang'} · ${new Date(r.startedAt).toLocaleString('vi-VN', {
      day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
    })}`;
    const tag = document.createElement('span');
    tag.className = r.demo ? 'badge badge-info' : 'badge badge-ok';
    tag.textContent = `${r.demo ? 'DEMO' : 'GPS'} · Tải tập ${r.rTSS || 0}`;
    head.append(dt, tag);

    const stats = document.createElement('div');
    stats.className = 'hist-stats';
    for (const [val, lbl] of [
      [`${formatDistance(r.distanceM)}`, 'km'],
      [formatDuration(r.durationMs), 'time'],
      [`${formatSpeed(r.avgSpeedKmh)}`, 'km/h'],
      [`${r.caloriesGross || 0}`, 'kcal'],
    ]) {
      const box = document.createElement('div');
      box.className = 'hist-stat';
      box.innerHTML = `<strong>${val}</strong><span>${lbl}</span>`;
      stats.append(box);
    }

    const actions = document.createElement('div');
    actions.className = 'hist-actions';

    const btnView = document.createElement('button');
    btnView.type = 'button';
    btnView.className = 'chip-btn active';
    btnView.textContent = 'Nhiệt';
    btnView.addEventListener('click', () => {
      clearGhostState();
      clearLifetimeHeatmapUi();
      map.setReviewRoute(r.points || []);
      el.reviewBannerText.textContent = `${formatDistance(r.distanceM)} km · ${r.caloriesGross || 0} kcal`;
      el.reviewBanner.hidden = false;
      showTab('run');
    });

    const btnCmp = document.createElement('button');
    btnCmp.type = 'button';
    btnCmp.className = 'chip-btn';
    btnCmp.textContent = 'So sánh';
    btnCmp.addEventListener('click', () => {
      comparePair.aId = r.id;
      showTab('analytics');
    });

    const btnGpx = document.createElement('button');
    btnGpx.type = 'button';
    btnGpx.className = 'chip-btn';
    btnGpx.textContent = 'GPX';
    btnGpx.disabled = !r.points || r.points.length === 0;
    btnGpx.addEventListener('click', () => downloadGpx(r));

    const btnTcx = document.createElement('button');
    btnTcx.type = 'button';
    btnTcx.className = 'chip-btn';
    btnTcx.textContent = 'TCX';
    btnTcx.title = 'Xuất Garmin TCX';
    btnTcx.disabled = !r.points || r.points.length === 0;
    btnTcx.addEventListener('click', () => downloadTcx(r));

    const btnGhost = document.createElement('button');
    btnGhost.type = 'button';
    btnGhost.className = 'chip-btn';
    btnGhost.textContent = 'Ghost';
    btnGhost.title = 'Đua với buổi chạy này';
    btnGhost.addEventListener('click', () => {
      ghostRun = r;
      clearLifetimeHeatmapUi();
      map.setReviewRoute(r.points || []);
      el.reviewBannerText.textContent = `👻 Ghost: ${r.routeName || 'NT'} (${formatDistance(r.distanceM)}km)`;
      el.reviewBanner.hidden = false;
      el.statusNote.textContent = 'Đã chọn Ghost — bấm BẮT ĐẦU để đua trực tiếp';
      showTab('run');
    });

    const btnCard = document.createElement('button');
    btnCard.type = 'button';
    btnCard.className = 'chip-btn';
    btnCard.textContent = 'Thẻ';
    btnCard.title = 'Tạo ảnh thẻ thành tích PNG offline';
    btnCard.addEventListener('click', async () => {
      const res = await shareOrDownloadRunCard(r);
      if (res.ok && res.mode !== 'cancelled') {
        el.histImportNote.className = 'callout ok';
        el.histImportNote.textContent = res.mode === 'share'
          ? 'Đã mở chia sẻ thẻ thành tích PNG.'
          : 'Đã lưu ảnh thẻ thành tích PNG (1080×1350).';
        el.histImportNote.hidden = false;
      }
    });

    const btnDel = document.createElement('button');
    btnDel.type = 'button';
    btnDel.className = 'chip-btn danger';
    btnDel.textContent = 'Xóa';
    btnDel.addEventListener('click', () => {
      deleteRun(r.id);
      renderHistory();
    });

    actions.append(btnView, btnCmp, btnGhost, btnCard, btnGpx, btnTcx, btnDel);
    li.append(head, stats);
    if (r.rpe || r.elevationGainM > 0) {
      const meta = document.createElement('div');
      meta.className = 'hist-meta-tags';
      const parts = [];
      if (r.rpe) parts.push(`Độ mệt ${r.rpe}/10`);
      if (r.elevationGainM > 0) parts.push(`↗ +${r.elevationGainM}m`);
      if (r.gapKmh > 0 && r.elevationGainM > 0) parts.push(`Quy đổi bằng ${r.gapKmh.toFixed(1)} km/h`);
      meta.textContent = parts.join(' · ');
      li.append(meta);
    }
    li.append(actions);
    el.historyList.append(li);
  }
}

// --- Events ---
el.btnMetronome.addEventListener('click', () => {
  const idx = METRO_STEPS.indexOf(metronomeBpm);
  const next = METRO_STEPS[(idx + 1) % METRO_STEPS.length];
  metronomeBpm = saveMetronomeBpm(next);
  metronome.setBpm(metronomeBpm);
  if (metronomeBpm > 0 && tracker.state === 'running') metronome.start();
  else metronome.stop();
  applyMetronomeUi();
  el.statusNote.textContent = metronomeBpm > 0
    ? `Nhịp bước chân: ${metronomeBpm} SPM`
    : 'Đã tắt nhịp bước chân';
});

el.btnVoice.addEventListener('click', () => {
  voiceEnabled = !voiceEnabled;
  localStorage.setItem(VOICE_KEY, voiceEnabled ? '1' : '0');
  applyVoiceUi();
});

function renderSearchResults(query) {
  const trimmed = String(query || '').trim();
  el.btnSearchClear.hidden = !trimmed;
  if (!trimmed) {
    el.mapSearchResults.hidden = true;
    el.mapSearchResults.innerHTML = '';
    return;
  }
  const items = map.searchPlaces(trimmed, 6);
  if (!items.length) {
    const cityLabel = CITIES[currentCityId]?.shortName || 'Nha Trang';
    el.mapSearchResults.innerHTML = `<li style="opacity:.65;cursor:default">Không tìm thấy trong ${cityLabel}</li>`;
    el.mapSearchResults.hidden = false;
    return;
  }
  el.mapSearchResults.innerHTML = '';
  for (const item of items) {
    const li = document.createElement('li');
    li.innerHTML = `<span>${item.name}</span><span class="badge badge-info">${item.type}</span>`;
    li.addEventListener('click', () => {
      el.mapSearchInput.value = item.name;
      el.mapSearchResults.hidden = true;
      el.btnGpsCenter.classList.remove('following');
      map.setSearchPin({ name: item.name, lat: item.lat, lng: item.lng });
      el.statusNote.textContent = `Đã ghim: ${item.name} (Offline)`;
    });
    el.mapSearchResults.append(li);
  }
  el.mapSearchResults.hidden = false;
}

el.mapSearchInput.addEventListener('input', () => renderSearchResults(el.mapSearchInput.value));
el.mapSearchInput.addEventListener('focus', () => {
  if (el.mapSearchInput.value.trim()) renderSearchResults(el.mapSearchInput.value);
});
el.btnSearchClear.addEventListener('click', () => {
  el.mapSearchInput.value = '';
  el.btnSearchClear.hidden = true;
  el.mapSearchResults.hidden = true;
  map.setSearchPin(null);
});
el.mapSearchInput.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    el.mapSearchResults.hidden = true;
    el.mapSearchInput.blur();
  }
});
document.addEventListener('click', (e) => {
  if (!el.mapSearchResults.hidden && !e.target.closest('.map-search')) {
    el.mapSearchResults.hidden = true;
  }
});

el.btnTheme.addEventListener('click', () => applyTheme(currentTheme === 'dark' ? 'light' : 'dark'));

el.btnDemo.addEventListener('click', () => {
  const next = !tracker.demoMode;
  if (next) {
    const firstCityRoute = Object.values(DEMO_ROUTES).find((r) => r.city === currentCityId);
    if (firstCityRoute && DEMO_ROUTES[tracker.demoRouteKey]?.city !== currentCityId) {
      tracker.setDemoRoute(firstCityRoute.id);
    }
    syncDemoRouteButtons(currentCityId);
  }
  tracker.setDemoMode(next);
  if (next) {
    el.reviewBanner.hidden = true;
    clearLifetimeHeatmapUi();
    map.clearOverlays();
    const wp = DEMO_ROUTES[tracker.demoRouteKey].waypoints[0];
    map.focusCenter(wp[0] + 0.006, wp[1], 14.6);
    el.btnGpsCenter.classList.add('following');
    map.setFollowGps(true);
  }
});

function syncDemoRouteButtons(cityId) {
  for (const b of el.demoRouteBar.querySelectorAll('[data-demo-route]')) {
    const matchCity = (b.getAttribute('data-city') || 'nhatrang') === cityId;
    b.hidden = !matchCity;
    b.classList.toggle('active', matchCity && b.getAttribute('data-demo-route') === tracker.demoRouteKey);
  }
}

for (const btn of el.demoRouteBar.querySelectorAll('[data-demo-route]')) {
  btn.addEventListener('click', () => {
    const key = btn.getAttribute('data-demo-route');
    tracker.setDemoRoute(key);
    syncDemoRouteButtons(currentCityId);
    const wp = DEMO_ROUTES[key].waypoints[0];
    map.focusCenter(wp[0] + 0.006, wp[1], 14.5);
  });
}

for (const btn of el.goalSetupBar.querySelectorAll('[data-goal-id]')) {
  btn.addEventListener('click', () => {
    intervalId = saveIntervalId(null);
    tracker.setIntervalWorkout(null);
    goalConfig = saveGoalConfig({ ...goalConfig, goalId: btn.getAttribute('data-goal-id') });
    tracker.setGoalConfig(goalConfig);
    applyGoalSetupUi();
  });
}

for (const btn of el.goalSetupBar.querySelectorAll('[data-interval-id]')) {
  btn.addEventListener('click', () => {
    const picked = btn.getAttribute('data-interval-id');
    const nextId = intervalId === picked ? null : picked;
    intervalId = saveIntervalId(nextId);
    tracker.setIntervalWorkout(intervalId);
    if (intervalId) {
      goalConfig = saveGoalConfig({ ...goalConfig, goalId: 'free' });
      tracker.setGoalConfig(goalConfig);
    }
    applyGoalSetupUi();
  });
}

el.btnGymLogSession?.addEventListener('click', () => {
  gymState = saveGymProgress({ ...gymState, sessionsCount: (Number(gymState.sessionsCount) || 0) + 1 });
  markPendingSync();
  triggerAutoSync();
  renderGymView();
  renderRankAndAccount();
  el.statusNote.textContent = `Đã ghi nhận buổi Gym #${gymState.sessionsCount} (+120 điểm thể hình)`;
});

el.btnGymMode?.addEventListener('click', () => {
  gymVisualMode = gymVisualMode === 'photo' ? '3d' : 'photo';
  if (gymVisualMode === '3d') {
    stopGymPhotoLoop();
    if (currentTab === 'gym' && gymPlayer) {
      gymPlayer.resize();
      gymPlayer.start();
    }
  } else {
    gymPlayer?.stop();
    if (currentTab === 'gym') startGymPhotoLoop();
  }
  syncGymStageControls();
});

el.btnGymFrame0?.addEventListener('click', () => {
  gymPhotoPlaying = false;
  stopGymPhotoLoop();
  applyGymPhotoFrame(0);
  syncGymStageControls();
});

el.btnGymFrame1?.addEventListener('click', () => {
  gymPhotoPlaying = false;
  stopGymPhotoLoop();
  applyGymPhotoFrame(1);
  syncGymStageControls();
});

el.btnGymPlay?.addEventListener('click', () => {
  if (gymVisualMode === '3d') {
    if (!gymPlayer) return;
    gymPlayer.togglePlay();
  } else {
    gymPhotoPlaying = !gymPhotoPlaying;
    if (gymPhotoPlaying) startGymPhotoLoop();
    else stopGymPhotoLoop();
  }
  syncGymStageControls();
});

el.btnGymSpeed?.addEventListener('click', () => {
  if (gymVisualMode === '3d') {
    if (!gymPlayer) return;
    gymPlayer.cycleSpeed();
  } else {
    const speeds = [0.75, 1, 1.25];
    gymPhotoSpeed = speeds[(speeds.indexOf(gymPhotoSpeed) + 1) % speeds.length];
    if (gymPhotoPlaying) startGymPhotoLoop();
  }
  syncGymStageControls();
});

el.btnGymAngle?.addEventListener('click', () => {
  if (!gymPlayer) return;
  gymPlayer.cycleAngle();
  syncGymStageControls();
});

for (const bar of [el.lbSortBar, el.inlineLbSortBar]) {
  if (!bar) continue;
  for (const btn of bar.querySelectorAll('[data-lb-sort]')) {
    btn.addEventListener('click', () => {
      lbSortMode = btn.getAttribute('data-lb-sort') || 'physique';
      renderLeaderboardRows();
    });
  }
}

el.btnPacerMode.addEventListener('click', () => {
  const order = ['off', 'easy', 'tempo'];
  const next = order[(order.indexOf(goalConfig.pacerMode) + 1) % order.length];
  goalConfig = saveGoalConfig({ ...goalConfig, pacerMode: next });
  tracker.setGoalConfig(goalConfig);
  applyGoalSetupUi();
});

// Pocket Lock: full-screen OLED blackout overlay while running, hold 0.8s (or Enter/Space) to unlock
el.btnLock.addEventListener('click', () => {
  if (tracker.state === 'idle') return;
  pocketLocked = true;
  if (keepAliveEnabled) keepAlive.start();
  renderTelemetry(tracker.getSnapshot());
  el.statusNote.textContent = 'Đã khóa đen OLED — giữ 0.8s để mở';
});

function cancelUnlockHold() {
  if (unlockTimer) { clearTimeout(unlockTimer); unlockTimer = null; }
  if (unlockRaf) { cancelAnimationFrame(unlockRaf); unlockRaf = 0; }
  if (el.unlockFill) el.unlockFill.style.width = '0%';
  if (el.blackoutUnlockFill) el.blackoutUnlockFill.style.width = '0%';
}

function finishUnlock() {
  cancelUnlockHold();
  pocketLocked = false;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try { navigator.vibrate(40); } catch { /* ignore */ }
  }
  renderTelemetry(tracker.getSnapshot());
}

function bindHoldToUnlock(btn) {
  if (!btn) return;
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    cancelUnlockHold();
    unlockStartMs = performance.now();
    const tickFill = () => {
      const frac = Math.min(1, (performance.now() - unlockStartMs) / 800);
      const pct = `${Math.round(frac * 100)}%`;
      if (el.unlockFill) el.unlockFill.style.width = pct;
      if (el.blackoutUnlockFill) el.blackoutUnlockFill.style.width = pct;
      if (frac < 1 && unlockTimer) unlockRaf = requestAnimationFrame(tickFill);
    };
    unlockTimer = setTimeout(finishUnlock, 800);
    unlockRaf = requestAnimationFrame(tickFill);
  });
  btn.addEventListener('pointerup', cancelUnlockHold);
  btn.addEventListener('pointerleave', cancelUnlockHold);
  btn.addEventListener('pointercancel', cancelUnlockHold);
  btn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      finishUnlock();
    }
  });
}

bindHoldToUnlock(el.btnUnlock);
bindHoldToUnlock(el.btnBlackoutUnlock);

el.btnHeatmap.addEventListener('click', () => {
  const next = !map.heatmapMode;
  map.setHeatmapMode(next);
  el.btnHeatmap.classList.toggle('active-opt', next);
  el.heatmapLegend.hidden = !next;
});

el.btnAllRoutes.addEventListener('click', () => {
  allRoutesActive = !allRoutesActive;
  el.btnAllRoutes.classList.toggle('active-heat', allRoutesActive);
  if (allRoutesActive) {
    const routes = loadHistory().map((r) => r.points || []);
    const validCount = routes.filter((pts) => pts.length >= 2).length;
    map.setLifetimeRoutes(routes);
    el.statusNote.textContent = validCount > 0
      ? `Bản đồ nhiệt: ${validCount} tuyến chạy đã lưu`
      : 'Chưa có tuyến chạy nào để vẽ nhiệt';
  } else {
    map.setLifetimeRoutes(null);
  }
});

function cancelCountdown() {
  if (countdownTimer !== null) {
    clearTimeout(countdownTimer);
    countdownTimer = null;
  }
  if (el.countdownOverlay) el.countdownOverlay.hidden = true;
}

function playCountdownBeep(freq = 720, dur = 0.12) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try { navigator.vibrate(dur > 0.2 ? [80, 40, 120] : 45); } catch { /* ignore */ }
  }
  if (!voiceEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    }
  } catch { /* ignore */ }
}

function startRunImmediate() {
  cancelCountdown();
  el.reviewBanner.hidden = true;
  clearLifetimeHeatmapUi();
  map.clearOverlays();
  if (keepAliveEnabled) keepAlive.start();
  tracker.start();
  if (tracker.demoMode || tracker.lastPosition) {
    map.setFollowGps(true);
    el.btnGpsCenter.classList.add('following');
  }
}

function startCountdownThenRun() {
  if (!countdownEnabled || !el.countdownOverlay || !el.countdownNum) {
    startRunImmediate();
    return;
  }
  cancelCountdown();
  let n = 3;
  el.countdownOverlay.hidden = false;
  const tick = () => {
    if (n <= 0) {
      playCountdownBeep(1046, 0.24);
      startRunImmediate();
      return;
    }
    el.countdownNum.textContent = String(n);
    // Restart pop animation cleanly
    el.countdownNum.style.animation = 'none';
    void el.countdownNum.offsetWidth;
    el.countdownNum.style.animation = '';
    playCountdownBeep(660, 0.11);
    n -= 1;
    countdownTimer = setTimeout(tick, 900);
  };
  tick();
}

el.countdownOverlay?.addEventListener('click', () => {
  cancelCountdown();
  el.statusNote.textContent = 'Đã hủy đếm ngược xuất phát';
});

el.btnStart.addEventListener('click', () => {
  if (tracker.state !== 'idle') return;
  startCountdownThenRun();
});
el.btnPause.addEventListener('click', () => {
  keepAlive.stop();
  tracker.pause();
  maybeCheckpointRun(tracker.getSnapshot(), true);
});
el.btnResume.addEventListener('click', () => {
  if (keepAliveEnabled) keepAlive.start();
  tracker.resume();
  maybeCheckpointRun(tracker.getSnapshot(), true);
});

el.btnStop.addEventListener('click', () => {
  if (tracker.state === 'running') {
    pendingStopAction = true;
    tracker.pause();
  } else {
    pendingStopAction = false;
  }
  const snap = tracker.getSnapshot();
  el.dlgStopSummary.textContent = `${formatDistance(snap.distanceM)} km · ${formatDuration(snap.elapsedMs)} · TB ${formatSpeed(snap.avgSpeedKmh)} km/h · ${snap.caloriesGross} kcal`;
  el.inpStopRpe.value = '5';
  el.dlgStop.showModal();
});

el.dlgStop.addEventListener('close', () => {
  const val = el.dlgStop.returnValue;
  if (val === 'save') {
    keepAlive.stop();
    const record = tracker.stop();
    clearActiveRun();
    clearGhostState();
    clearLifetimeHeatmapUi();
    if (record && (record.durationMs >= 1000 || record.distanceM > 0)) {
      const rpeVal = Number(el.inpStopRpe.value);
      if (Number.isFinite(rpeVal) && rpeVal >= 1 && rpeVal <= 10) record.rpe = rpeVal;
      saveRun(record);
      markPendingSync();
      triggerAutoSync();
      el.statusNote.textContent = `Đã lưu ${formatDistance(record.distanceM)} km (${record.caloriesGross} kcal)`;
      renderRankAndAccount();
    }
    tracker.resetData();
    if (tracker.demoMode) tracker.setDemoMode(true);
    renderTelemetry(tracker.getSnapshot());
  } else if (val === 'discard') {
    keepAlive.stop();
    tracker.stop();
    clearActiveRun();
    clearGhostState();
    clearLifetimeHeatmapUi();
    tracker.resetData();
    if (tracker.demoMode) tracker.setDemoMode(true);
    renderTelemetry(tracker.getSnapshot());
  } else if (pendingStopAction) {
    tracker.resume();
  }
  pendingStopAction = false;
});

el.btnZoomIn.addEventListener('click', () => map.zoomBy(0.7));
el.btnZoomOut.addEventListener('click', () => map.zoomBy(-0.7));
function syncCityPills(cityId) {
  const isBmt = cityId === 'bmt';
  if (el.btnCityNt) {
    el.btnCityNt.classList.toggle('active', !isBmt);
    el.btnCityNt.setAttribute('aria-pressed', String(!isBmt));
  }
  if (el.btnCityBmt) {
    el.btnCityBmt.classList.toggle('active', isBmt);
    el.btnCityBmt.setAttribute('aria-pressed', String(isBmt));
  }
}

for (const [btn, cityId] of [[el.btnCityNt, 'nhatrang'], [el.btnCityBmt, 'bmt']]) {
  btn?.addEventListener('click', () => {
    if (cityId !== currentCityId) {
      autoDetectedCityOnce = true;
      el.btnGpsCenter.classList.remove('following');
      map.setFollowGps(false);
      loadOfflineCity(cityId, { userInitiated: true });
    } else {
      el.btnGpsCenter.classList.remove('following');
      map.fitCity();
    }
  });
}
el.btnFitCity.addEventListener('click', () => {
  el.btnGpsCenter.classList.remove('following');
  map.fitCity();
});
el.btnGpsCenter.addEventListener('click', () => {
  if (tracker.lastPosition) {
    map.setGps(tracker.lastPosition);
    map.setFollowGps(true);
    el.btnGpsCenter.classList.add('following');
  } else {
    el.statusNote.textContent = 'Chưa có GPS — bật DEMO hoặc ra ngoài trời';
  }
});
el.btnCloseReview.addEventListener('click', () => {
  clearGhostState();
  clearLifetimeHeatmapUi();
  map.clearOverlays();
  el.reviewBanner.hidden = true;
});

el.tabRun.addEventListener('click', () => showTab('run'));
el.tabGym?.addEventListener('click', () => showTab('gym'));
el.tabPlan.addEventListener('click', () => showTab('plan'));
el.tabAnalytics.addEventListener('click', () => showTab('analytics'));
el.tabHistory.addEventListener('click', () => showTab('history'));

for (const input of [el.inpHeight, el.inpWeight, el.inpAge, el.inpSex, el.inpLevel, el.inpRecheckMonths, el.inpGoal, el.inpCalcKm, el.inpCalcSpeed]) {
  input?.addEventListener('input', readProfileFromInputs);
  input?.addEventListener('change', readProfileFromInputs);
}
for (const input of [el.inpTemp, el.inpHumidity]) {
  input.addEventListener('input', renderHeatFuel);
  input.addEventListener('change', renderHeatFuel);
}

if (el.inpAutoPause) {
  el.inpAutoPause.addEventListener('change', () => {
    autoPauseEnabled = Boolean(el.inpAutoPause.checked);
    localStorage.setItem(AUTOPAUSE_KEY, autoPauseEnabled ? '1' : '0');
    tracker.setAutoPause(autoPauseEnabled);
  });
}

if (el.inpKeepAlive) {
  el.inpKeepAlive.addEventListener('change', () => {
    keepAliveEnabled = saveKeepAlive(el.inpKeepAlive.checked);
    keepAlive.setEnabled(keepAliveEnabled);
    if (keepAliveEnabled && tracker.state === 'running') keepAlive.start();
  });
}

if (el.inpCountdown) {
  el.inpCountdown.addEventListener('change', () => {
    countdownEnabled = saveCountdownEnabled(el.inpCountdown.checked);
  });
}

el.btnRankResetPreview?.addEventListener('click', () => {
  previewTierNum = null;
  renderRankAndAccount();
});

el.btnExportCsv.addEventListener('click', () => downloadHistoryCsv(loadHistory()));
el.btnBackupJson.addEventListener('click', () => downloadBackupJson());
el.btnImportFile.addEventListener('click', () => el.inpImportFile.click());
el.inpImportFile.addEventListener('change', async () => {
  const file = el.inpImportFile.files?.[0];
  el.inpImportFile.value = '';
  if (!file) return;
  try {
    const text = await file.text();
    const res = importRunsFromText(text, file.name, profile);
    if (res.restoredProfile) {
      profile = res.restoredProfile;
      tracker.setProfile(profile);
      populateStaticPlanControls();
    }
    if (res.restoredPlan) planState = res.restoredPlan;
    el.histImportNote.className = 'callout ok';
    el.histImportNote.textContent = `Đã nhập +${res.added} buổi chạy (tổng ${res.total} buổi).`;
    el.histImportNote.hidden = false;
    markPendingSync();
    triggerAutoSync();
    renderHistory();
  } catch (err) {
    el.histImportNote.className = 'callout danger';
    el.histImportNote.textContent = `Lỗi nhập file: ${err.message}`;
    el.histImportNote.hidden = false;
  }
});

// Autosave active run on pagehide / app backgrounding
const flushActiveRun = () => {
  if (tracker.state !== 'idle') maybeCheckpointRun(tracker.getSnapshot(), true);
};
window.addEventListener('pagehide', flushActiveRun);
window.addEventListener('pageshow', () => {
  if (tracker.state === 'running') tracker.onWakeFromBackground();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    flushActiveRun();
    stopGymPlayback();
  } else if (document.visibilityState === 'visible') {
    if (tracker.state === 'running') tracker.onWakeFromBackground();
    if (currentTab === 'gym') {
      if (gymVisualMode === '3d') gymPlayer?.start();
      else startGymPhotoLoop();
    }
  }
});

el.btnSeedDemo.addEventListener('click', () => {
  seedDemoHistory(profile);
  comparePair = { aId: null, bId: null };
  renderAnalytics();
});
el.cmpRunA.addEventListener('change', renderComparison);
el.cmpRunB.addEventListener('change', renderComparison);
el.btnCmpMap.addEventListener('click', () => {
  const runs = loadHistory();
  const runA = runs.find((r) => r.id === el.cmpRunA.value);
  const runB = runs.find((r) => r.id === el.cmpRunB.value);
  if (!runA) return;
  clearGhostState();
  clearLifetimeHeatmapUi();
  map.setCompareRoutes(runA, runB);
  el.reviewBannerText.textContent = `A (${formatDistance(runA.distanceM)}km) vs B (${runB ? formatDistance(runB.distanceM) : 0}km)`;
  el.reviewBanner.hidden = false;
  showTab('run');
});

el.btnClearHistory.addEventListener('click', () => el.dlgClear.showModal());
el.dlgClear.addEventListener('close', () => {
  if (el.dlgClear.returnValue === 'clear') {
    clearHistory();
    renderHistory();
  }
});

el.btnInstall.addEventListener('click', () => {
  el.btnPromptInstall.hidden = !deferredInstallPrompt;
  el.dlgInstall.showModal();
});
el.btnPromptInstall.addEventListener('click', async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  el.btnPromptInstall.hidden = true;
  el.dlgInstall.close();
});
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
});

el.btnRecheckNow?.addEventListener('click', openOnboardingDialog);
el.btnReopenOnboard?.addEventListener('click', openOnboardingDialog);
el.btnBodyCheckIn?.addEventListener('click', () => {
  profile = recordBodyCheckIn(profile, {
    heightCm: Number(el.inpHeight.value) || profile.heightCm,
    weightKg: Number(el.inpWeight.value) || profile.weightKg,
    recheckMonths: Number(el.inpRecheckMonths?.value) === 3 ? 3 : 1,
  });
  const rec = recommendSpeedForProfile(profile);
  profile = saveProfile({ ...profile, thresholdSpeedKmh: rec.tempoKmh });
  tracker.setProfile(profile);
  applyGoalSetupUi();
  renderPlanView();
  if (el.gymSetRows) renderGymView();
  renderRankAndAccount();
  markPendingSync();
  triggerAutoSync();
  el.statusNote.textContent = `Đã lưu mốc cân đo mới: ${profile.heightCm} cm · ${profile.weightKg} kg`;
});

if (el.gymMuscleFilter) {
  for (const btn of el.gymMuscleFilter.querySelectorAll('[data-muscle-filter]')) {
    btn.addEventListener('click', () => {
      gymMuscleFilterMode = btn.getAttribute('data-muscle-filter') || 'all';
      selectedGymExId = null;
      renderGymView();
    });
  }
}

el.btnObGoogle?.addEventListener('click', async () => {
  try {
    if (el.obGoogleStatus) el.obGoogleStatus.textContent = 'Đang mở đăng nhập Google...';
    const acc = await signInWithGoogleFirebase();
    if (acc && el.obName) el.obName.value = acc.displayName || '';
    if (el.obGoogleStatus) {
      el.obGoogleStatus.textContent = `✅ Đã đăng nhập Google: ${acc.displayName}${acc.email ? ` (${acc.email})` : ''}`;
    }
    if (el.btnObGoogle) el.btnObGoogle.textContent = 'Đã đăng nhập Google ✓';
    markPendingSync();
    await triggerAutoSync({ silent: true });
  } catch (err) {
    if (el.obGoogleStatus) {
      el.obGoogleStatus.textContent = `⚠️ ${err?.message || 'Chưa đăng nhập được Google — bạn có thể bấm Dùng tạm Offline bên dưới.'}`;
    }
  }
});

el.btnGymTimerStop?.addEventListener('click', stopGymRestTimer);
for (const btn of document.querySelectorAll('[data-rest-sec]')) {
  btn.addEventListener('click', () => startGymRestTimer(Number(btn.getAttribute('data-rest-sec'))));
}
for (const inp of [el.obHeight, el.obWeight, el.obAge, el.obSex, el.obLevel, el.obRecheck, el.obGoal]) {
  inp?.addEventListener('input', updateOnboardingPreview);
  inp?.addEventListener('change', updateOnboardingPreview);
}
el.dlgOnboarding?.addEventListener('close', () => {
  if (el.dlgOnboarding.returnValue === 'save') {
    const nextProf = {
      heightCm: Number(el.obHeight.value) || 170,
      weightKg: Number(el.obWeight.value) || 65,
      age: Number(el.obAge.value) || 26,
      sex: el.obSex.value === 'female' ? 'female' : 'male',
      levelId: el.obLevel.value || 'beginner_5k',
      recheckMonths: Number(el.obRecheck?.value) === 3 ? 3 : 1,
      goal: el.obGoal.value || 'health',
    };
    const rec = recommendSpeedForProfile(nextProf);
    profile = recordBodyCheckIn(
      { ...profile, ...nextProf, thresholdSpeedKmh: rec.tempoKmh },
      { heightCm: nextProf.heightCm, weightKg: nextProf.weightKg, recheckMonths: nextProf.recheckMonths }
    );
    tracker.setProfile(profile);
    const gymRec = recommendGymProgram(profile);
    const pplMap = { foundation: 'runner_core', hybrid: 'push_chest', power: 'legs_glutes' };
    gymState = saveGymProgress({ ...gymState, programId: pplMap[gymRec.id] || 'push_chest' });
    const name = el.obName.value.trim();
    if (name && !loadAccount()) {
      try { signInLocalAccount({ displayName: name }); } catch { /* ignore */ }
    }
    if (el.obCity.value && el.obCity.value !== currentCityId) {
      loadOfflineCity(el.obCity.value, { userInitiated: true });
    }
    populateStaticPlanControls();
    applyGoalSetupUi();
    renderPlanView();
    renderGymView();
    renderRankAndAccount();
    markPendingSync();
    triggerAutoSync();
  }
  markOnboarded();
});

el.btnAutoLevel?.addEventListener('click', () => {
  const runs = loadHistory().filter((r) => (r.distanceM || 0) >= 1000 && (!Number.isFinite(r.avgSpeedKmh) || r.avgSpeedKmh <= 40));
  if (!runs.length) {
    el.planReqBox.textContent = 'Chưa có buổi chạy ≥1 km để tự gợi ý — hãy chọn độ khó phù hợp bên trên.';
    return;
  }
  const bestSpeed = Math.max(...runs.map((r) => r.avgSpeedKmh || 0));
  const picked = classifyRunnerLevel(bestSpeed);
  el.inpLevel.value = picked.id;
  readProfileFromInputs();
});

el.btnAccount?.addEventListener('click', openAccountDialog);
el.btnOpenAccount?.addEventListener('click', openAccountDialog);

el.btnLocalLogin?.addEventListener('click', () => {
  try {
    signInLocalAccount({ displayName: el.inpAccName.value, email: el.inpAccEmail.value });
    markPendingSync();
    el.inpAccName.value = '';
    el.inpAccEmail.value = '';
    openAccountDialog();
  } catch (err) {
    el.accStatusBox.className = 'callout danger';
    el.accStatusBox.textContent = err.message;
  }
});

el.btnGoogleLogin?.addEventListener('click', async () => {
  try {
    el.accStatusBox.className = 'callout';
    el.accStatusBox.textContent = 'Đang mở đăng nhập Google...';
    await signInWithGoogleFirebase();
    markPendingSync();
    await triggerAutoSync({ silent: false });
    openAccountDialog();
  } catch (err) {
    el.accStatusBox.className = 'callout warn';
    el.accStatusBox.textContent = err.message || 'Không thể đăng nhập Google';
  }
});

el.btnSyncNow?.addEventListener('click', () => triggerAutoSync({ silent: false }));

el.btnSignOut?.addEventListener('click', () => {
  signOutAccount();
  renderRankAndAccount();
  openAccountDialog();
});

el.btnSaveFb?.addEventListener('click', () => {
  const saved = saveFirebaseConfig({
    apiKey: el.inpFbApiKey.value,
    authDomain: el.inpFbDomain.value,
    projectId: el.inpFbProject.value,
  });
  el.accStatusBox.className = saved ? 'callout ok' : 'callout warn';
  el.accStatusBox.textContent = saved
    ? `Đã lưu cấu hình Firebase (${saved.projectId}) — bấm "Đăng nhập Google" để kết nối Cloud.`
    : 'Đã xóa cấu hình Firebase (chưa đủ apiKey / authDomain / projectId).';
});

window.addEventListener('online', () => {
  triggerAutoSync();
});
window.addEventListener('offline', () => {
  renderRankAndAccount();
});

if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
  for (const dlg of [el.dlgStop, el.dlgClear, el.dlgInstall, el.dlgAccount, el.dlgOnboarding]) {
    dlg.addEventListener('click', (e) => {
      if (e.target !== dlg) return;
      const rect = dlg.getBoundingClientRect();
      const inside =
        rect.top <= e.clientY &&
        e.clientY <= rect.top + rect.height &&
        rect.left <= e.clientX &&
        e.clientX <= rect.left + rect.width;
      if (!inside) dlg.close('cancel');
    });
  }
}

async function loadOfflineCity(cityId = 'nhatrang', { userInitiated = false } = {}) {
  const meta = CITIES[cityId] || CITIES.nhatrang;
  currentCityId = meta.id;
  saveCityId(meta.id);
  tracker.setCityName(meta.name);
  syncCityPills(meta.id);
  if (el.mapSearchInput) {
    el.mapSearchInput.placeholder = `Tìm đường / hẻm ${meta.shortName}...`;
    el.mapSearchInput.setAttribute('aria-label', `Tìm đường và hẻm offline tại ${meta.shortName}`);
    if (userInitiated) {
      el.mapSearchInput.value = '';
      el.btnSearchClear.hidden = true;
      el.mapSearchResults.hidden = true;
    }
  }
  if (tracker.state === 'idle') {
    const firstCityRoute = Object.values(DEMO_ROUTES).find((r) => r.city === meta.id);
    if (firstCityRoute && DEMO_ROUTES[tracker.demoRouteKey]?.city !== meta.id) {
      tracker.setDemoRoute(firstCityRoute.id);
    }
    syncDemoRouteButtons(meta.id);
    if (tracker.demoMode && userInitiated && firstCityRoute) {
      const wp = firstCityRoute.waypoints[0];
      map.focusCenter(wp[0] + 0.006, wp[1], 14.5);
    }
  }

  try {
    let data = cityDataCache.get(meta.id);
    if (!data) {
      el.mapCaption.textContent = `Đang nạp ${meta.shortName}...`;
      const res = await fetch(meta.dataFile);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = await res.arrayBuffer();
      const u8 = new Uint8Array(buf);
      let text;
      // Detect gzip magic bytes 0x1f 0x8b (handles both raw .gz and transparent CDN decompression)
      if (u8.length >= 2 && u8[0] === 0x1f && u8[1] === 0x8b && typeof DecompressionStream !== 'undefined') {
        const ds = new DecompressionStream('gzip');
        const stream = new Blob([u8]).stream().pipeThrough(ds);
        text = await new Response(stream).text();
      } else {
        text = new TextDecoder('utf-8').decode(u8);
      }
      data = JSON.parse(text);
      cityDataCache.set(meta.id, data);
    }
    clearLifetimeHeatmapUi();
    map.loadData(data, meta);
    el.mapCaption.textContent = `${data.roads.length.toLocaleString('vi-VN')} đường · Offline`;
    if (userInitiated) {
      el.statusNote.textContent = `Đã chuyển bản đồ offline: ${meta.name}`;
    }
  } catch (err) {
    el.mapCaption.textContent = `Lỗi nạp ${meta.shortName}`;
    el.statusNote.textContent = err.message;
  }
}

async function registerSw() {
  if (!('serviceWorker' in navigator)) {
    el.offlineBadge.textContent = 'SW off';
    return;
  }
  try {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let refreshed = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController && !refreshed) {
        refreshed = true;
        window.location.reload();
      }
    });
    const reg = await navigator.serviceWorker.register('./sw.js', { scope: './' });
    reg.update?.().catch(() => {});
    const markReady = () => {
      el.offlineBadge.textContent = 'Offline ✓';
      el.offlineBadge.className = 'badge badge-ok';
    };
    if (reg.active) {
      markReady();
    } else if (reg.installing) {
      const installingWorker = reg.installing;
      installingWorker.addEventListener('statechange', () => {
        if (installingWorker.state === 'activated') markReady();
      });
    }
    navigator.serviceWorker.ready.then(markReady);
  } catch {
    el.offlineBadge.textContent = 'Chưa cache';
    el.offlineBadge.className = 'badge badge-warn';
  }
}

applyVoiceUi();
applyMetronomeUi();
applyGoalSetupUi();
populateStaticPlanControls();
loadOfflineCity(currentCityId);
registerSw();
const recoveredRun = loadActiveRun();
if (recoveredRun) {
  tracker.restoreState(recoveredRun);
  if (recoveredRun.goalConfig) {
    goalConfig = saveGoalConfig(recoveredRun.goalConfig);
  }
  if (Object.prototype.hasOwnProperty.call(recoveredRun, 'intervalId')) {
    intervalId = saveIntervalId(recoveredRun.intervalId || null);
  }
  applyGoalSetupUi();
}
if (!tracker.demoMode) tracker.startPassiveWatch();
renderTelemetry(tracker.getSnapshot());
renderPlanView();
renderHistory();
if (!recoveredRun && !isOnboarded()) {
  openOnboardingDialog();
}
