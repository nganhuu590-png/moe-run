import {
  RunTracker,
  hasNativeAndroidGps,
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
  calculateHeatAndFueling,
  computeBestEfforts,
  calculateCalories,
  recommendSpeedForProfile,
  computeFitnessFatigue,
  computePersonalRecords,
  evaluateRunGoal,
  computeActivityStats,
  compareRunSegments,
  getDanielsZones,
} from './science.js';
import {
  runLiveProofSuite,
  buildPersonalFormulaTrace,
  analyzeRunDeepDive,
  buildRacePacingPlan,
} from './proof.js';
import {
  buildPlannedStreetRoute,
  evaluateLiveNavigation,
  computeTrainingReadiness,
  buildPlannedRouteGpx,
} from './coach.js';
import {
  getSegmentsForCity,
  matchRunSegments,
  computeSegmentLeaderboards,
  evaluateLiveSegment,
} from './segments.js';
import {
  renderMuscleBodyMapSvg,
  MUSCLE_LABELS,
} from './gym-visual.js';
import { renderRankBadgeSvg, getRankThemeMeta } from './rank-fx.js';
import {
  drawFitnessChart,
  drawWeeklyKmChart,
  drawActivityHeatmap,
  drawSplitCompareChart,
  drawRunProfileChart,
  shareOrDownloadRunCard,
} from './charts.js';
import { OfflineVectorMap, CITIES, detectCityForLatLng } from './map.js';
import { OfflineRoadRouter, snapTrackGapsToRoads, evaluateTrackPrecision } from './router.js';
import {
  THEME_KEY,
  VOICE_KEY,
  AUTOPAUSE_KEY,
  migrateLegacyStorage,
  loadHistory,
  saveRun,
  updateRun,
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
  loadMusicSafe,
  saveMusicSafe,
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
  ADMIN_EMAILS,
  isAdminEmail,
  loadAccount,
  loadCachedAccess,
  signOutAccount,
  signOutGoogleFirebase,
  loadSyncState,
  markPendingSync,
  signInLocalAccount,
  signInWithGoogleFirebase,
  restoreGoogleSession,
  ensureFreshIdToken,
  verifyOrRequestAccess,
  isInAppBrowser,
  syncAccountToCloud,
  pullAccountFromCloud,
  fetchLeaderboardFromCloud,
} from './auth-sync.js';
import {
  getPresetRoutesForCity,
  TreadmillPedometer,
  GymTempoCoach,
  checkRankUpTransition,
  computeWeeklyQuests,
  computeAchievements,
  loadProgressPhotos,
  saveProgressPhoto,
  deleteProgressPhoto,
  classifyHrZone,
  BleHeartRateMonitor,
  loadSosContact,
  saveSosContact,
  buildSosSmsUri,
} from './features.js';

migrateLegacyStorage();

const $ = (id) => document.getElementById(id);

const el = {
  offlineBadge: $('offline-badge'),
  gpsBadge: $('gps-badge'),
  btnAdminPortal: $('btn-admin-portal'),
  btnAccount: $('btn-account'),
  brandRankDot: $('brand-rank-dot'),
  authGateOverlay: $('auth-gate-overlay'),
  gateBadge: $('gate-badge'),
  gateTitle: $('gate-title'),
  gateDesc: $('gate-desc'),
  gateUserBox: $('gate-user-box'),
  gateInAppWarn: $('gate-inapp-warn'),
  btnGateCopy: $('btn-gate-copy'),
  gateError: $('gate-error'),
  btnGateGoogle: $('btn-gate-google'),
  btnGateRecheck: $('btn-gate-recheck'),
  btnGateSignout: $('btn-gate-signout'),
  btnAccAdminLink: $('btn-acc-admin-link'),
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
  btnReplayRoute: $('btn-replay-route'),
  btnCloseReview: $('btn-close-review'),
  heatmapLegend: $('heatmap-legend'),
  btnZoomIn: $('btn-zoom-in'),
  btnZoomOut: $('btn-zoom-out'),
  btnHeatmap: $('btn-heatmap'),
  btnGpsCenter: $('btn-gps-center'),
  btnCityNt: $('btn-city-nt'),
  btnCityBmt: $('btn-city-bmt'),
  btnFitCity: $('btn-fit-city'),
  demoRouteBar: $('demo-route-bar'),
  selPresetRoute: $('sel-preset-route'),
  btnEnableGps: $('btn-enable-gps'),
  btnMoreTools: $('btn-more-tools'),
  runExtraTools: $('run-extra-tools'),
  btnTreadmill: $('btn-treadmill'),
  btnTreadmillStep: $('btn-treadmill-step'),
  btnBleHr: $('btn-ble-hr'),
  btnMusicSafe: $('btn-music-safe'),
  btnRoutePlan: $('btn-route-plan'),
  btnOpenProof: $('btn-open-proof'),
  btnSos: $('btn-sos'),
  routePlanBar: $('route-plan-bar'),
  routePlanInfo: $('route-plan-info'),
  btnRpUndo: $('btn-rp-undo'),
  btnRpLoop: $('btn-rp-loop'),
  btnRpGpx: $('btn-rp-gpx'),
  btnRpGuide: $('btn-rp-guide'),
  btnRpClear: $('btn-rp-clear'),
  navCueBar: $('nav-cue-bar'),
  navCueIcon: $('nav-cue-icon'),
  navCueText: $('nav-cue-text'),
  navCueRem: $('nav-cue-rem'),
  btnNavStop: $('btn-nav-stop'),
  segmentLiveBar: $('segment-live-bar'),
  segLiveTitle: $('seg-live-title'),
  segLiveMeta: $('seg-live-meta'),
  liveZoneBadge: $('live-zone-badge'),
  bleHrStatus: $('ble-hr-status'),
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
  bodyLogBox: $('body-log-box'),
  inpCalcKm: $('inp-calc-km'),
  inpCalcSpeed: $('inp-calc-speed'),
  calcResults: $('calc-results'),
  recSpeedNote: $('rec-speed-note'),
  inpAutoPause: $('inp-autopause'),
  inpKeepAlive: $('inp-keepalive'),
  inpMusicSafe: $('inp-music-safe'),
  inpCountdown: $('inp-countdown'),
  tdeeMacroBox: $('tdee-macro-box'),
  countdownOverlay: $('countdown-overlay'),
  countdownNum: $('countdown-num'),
  vdotBadge: $('vdot-badge'),
  zonesTable: $('zones-table'),
  planLevelTag: $('plan-level-tag'),
  btnAutoLevel: $('btn-auto-level'),
  planPctBadge: $('plan-pct-badge'),
  planTrackBar: $('plan-track-bar'),
  difficultyBar: $('difficulty-bar'),
  planSubBar: $('plan-sub-bar'),
  planReqBox: $('plan-req-box'),
  planProgressFill: $('plan-progress-fill'),
  planDays: $('plan-days'),
  btnGymLogSession: $('btn-gym-log-session'),
  gymPctBadge: $('gym-pct-badge'),
  gymProgramBar: $('gym-program-bar'),
  gymMuscleFilter: $('gym-muscle-filter'),
  gymEquipFilter: $('gym-equip-filter'),
  inpGymSearch: $('inp-gym-search'),
  gymCountBadge: $('gym-count-badge'),
  gymNote: $('gym-note'),
  gymSplitScience: $('gym-split-science'),
  gymStageTitle: $('gym-stage-title'),
  gymStageTempo: $('gym-stage-tempo'),
  gymTempoPhase: $('gym-tempo-phase'),
  btnGymTempo: $('btn-gym-tempo'),
  btnGymPlay: $('btn-gym-play'),
  btnGymSpeed: $('btn-gym-speed'),
  gymPhotoStage: $('gym-photo-stage'),
  gymPhoto0: $('gym-photo-0'),
  gymPhoto1: $('gym-photo-1'),
  gymPhotoPhase: $('gym-photo-phase'),
  btnGymFrame0: $('btn-gym-frame-0'),
  btnGymFrame1: $('btn-gym-frame-1'),
  gymMuscleMap: $('gym-muscle-map'),
  gymMuscleTags: $('gym-muscle-tags'),
  gymStageCue: $('gym-stage-cue'),
  gymMachineSetup: $('gym-machine-setup'),
  gymMachineAlt: $('gym-machine-alt'),
  gymLoadHint: $('gym-load-hint'),
  gym1rmBadge: $('gym-1rm-badge'),
  gymVolumeBadge: $('gym-volume-badge'),
  gymSetRows: $('gym-set-rows'),
  inpGymAutonext: $('inp-gym-autonext'),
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
  inpProgressPhoto: $('inp-progress-photo'),
  selPhotoBefore: $('sel-photo-before'),
  selPhotoAfter: $('sel-photo-after'),
  photoCompareWrap: $('photo-compare-wrap'),
  imgPhotoBefore: $('img-photo-before'),
  photoAfterClip: $('photo-after-clip'),
  imgPhotoAfter: $('img-photo-after'),
  inpPhotoCompare: $('inp-photo-compare'),
  progressPhotoList: $('progress-photo-list'),
  // Analytics
  btnAnalyticsProof: $('btn-analytics-proof'),
  anReadinessBadge: $('an-readiness-badge'),
  anReadinessScore: $('an-readiness-score'),
  anRecoveryHours: $('an-recovery-hours'),
  anConsistencyPct: $('an-consistency-pct'),
  anReadinessAdvice: $('an-readiness-advice'),
  btnSeedDemo: $('btn-seed-demo'),
  anCtl: $('an-ctl'),
  anAtl: $('an-atl'),
  anTsb: $('an-tsb'),
  anAcwr: $('an-acwr'),
  anStatusBanner: $('an-status-banner'),
  anMuscleVolume: $('an-muscle-volume'),
  anHrMax: $('an-hr-max'),
  anHrZones: $('an-hr-zones'),
  anActiveDays: $('an-active-days'),
  anStreakCur: $('an-streak-cur'),
  anStreakMax: $('an-streak-max'),
  anEddington: $('an-eddington'),
  chartHeatmap: $('chart-heatmap'),
  btnCmpMap: $('btn-cmp-map'),
  selCmpA: $('sel-cmp-a'),
  selCmpB: $('sel-cmp-b'),
  cmpSummary: $('cmp-summary'),
  chartSplitCompare: $('chart-split-compare'),
  anVdotBadge: $('an-vdot-badge'),
  chartFitness: $('chart-fitness'),
  chartWeekly: $('chart-weekly'),
  racePredictions: $('race-predictions'),
  racePlanBox: $('race-plan-box'),
  // Proof-First Lab & Run Deep-Dive (v37)
  dlgProofLab: $('dlg-proof-lab'),
  proofTabSuite: $('proof-tab-suite'),
  proofTabLive: $('proof-tab-live'),
  proofTabFormulas: $('proof-tab-formulas'),
  proofPanelSuite: $('proof-panel-suite'),
  proofPanelLive: $('proof-panel-live'),
  proofPanelFormulas: $('proof-panel-formulas'),
  proofSummaryBanner: $('proof-summary-banner'),
  btnRunProof: $('btn-run-proof'),
  btnDrawProofMap: $('btn-draw-proof-map'),
  proofChecksList: $('proof-checks-list'),
  proofLiveGrid: $('proof-live-grid'),
  proofLiveTable: $('proof-live-table'),
  proofFormulasList: $('proof-formulas-list'),
  dlgRunDetail: $('dlg-run-detail'),
  rdTitle: $('rd-title'),
  rdTrustBanner: $('rd-trust-banner'),
  rdKpiGrid: $('rd-kpi-grid'),
  chartRunProfile: $('chart-run-profile'),
  rdPacingBadge: $('rd-pacing-badge'),
  rdSplitsBox: $('rd-splits-box'),
  rdZonesBox: $('rd-zones-box'),
  rdAuditBox: $('rd-audit-box'),
  rdSegmentsBox: $('rd-segments-box'),
  rdFormulasBox: $('rd-formulas-box'),
  btnRdReplay: $('btn-rd-replay'),
  btnRdMap: $('btn-rd-map'),
  btnRdSnap: $('btn-rd-snap'),
  btnRdGpx: $('btn-rd-gpx'),
  btnRdTcx: $('btn-rd-tcx'),
  btnRdCard: $('btn-rd-card'),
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
  questsBonusBadge: $('quests-bonus-badge'),
  weeklyQuestsBox: $('weekly-quests-box'),
  achCount: $('ach-count'),
  achievementsGrid: $('achievements-grid'),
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
  segmentsCityBadge: $('segments-city-badge'),
  segmentsList: $('segments-list'),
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
  btnCheckApkUpdate: $('btn-check-apk-update'),
  apkUpdateStatus: $('apk-update-status'),
  dlgSos: $('dlg-sos'),
  inpSosName: $('inp-sos-name'),
  inpSosPhone: $('inp-sos-phone'),
  sosPreview: $('sos-preview'),
  btnSosSave: $('btn-sos-save'),
  btnSosSend: $('btn-sos-send'),
  dlgGpsHelp: $('dlg-gps-help'),
  gpsHelpStatus: $('gps-help-status'),
  gpsDebugCoords: $('gps-debug-coords'),
  btnGpsRequestNow: $('btn-gps-request-now'),
  btnAndroidBattery: $('btn-android-battery'),
  rankupOverlay: $('rankup-overlay'),
  rankupBadgeSvg: $('rankup-badge-svg'),
  rankupTitle: $('rankup-title'),
  rankupSub: $('rankup-sub'),
  btnRankupClose: $('btn-rankup-close'),
  // Account & Leaderboard dialog
  dlgAccount: $('dlg-account'),
  accInAppWarn: $('acc-inapp-warn'),
  btnCopyAppLink: $('btn-copy-app-link'),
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
  // Onboarding dialog
  dlgOnboarding: $('dlg-onboarding'),
  obInAppWarn: $('ob-inapp-warn'),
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
let musicSafeEnabled = loadMusicSafe();
let countdownEnabled = loadCountdownEnabled();
let countdownTimer = null;
let previewTierNum = null;
const keepAlive = new BackgroundKeepAlive({ enabled: keepAliveEnabled, musicSafe: musicSafeEnabled || hasNativeAndroidGps() });
let lastCheckpointMs = 0;
let currentTheme = localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
let profile = loadProfile();
let planState = loadPlanProgress();
let gymState = loadGymProgress();
let selectedGymExId = null;
let gymMuscleFilterMode = 'all';
let gymEquipFilterMode = 'all';
let gymSearchQuery = '';
let activeGymDisplayList = [];
let planTrackMode = 'running';
let planWeekIdx = 0;
let planGymSubId = 'fullbody_3';
let gymCatalogPromise = null;
let gymCatalogCache = null;
function ensureGymCatalog() {
  if (gymCatalogCache) return Promise.resolve(gymCatalogCache);
  if (!gymCatalogPromise) {
    gymCatalogPromise = import('./gym-catalog.js').then((mod) => {
      gymCatalogCache = mod;
      return mod;
    }).catch(() => {
      gymCatalogPromise = null;
      return null;
    });
  }
  return gymCatalogPromise;
}
let gymPhotoPlaying = true;
let gymPhotoFrame = 0;
let gymPhotoSpeed = 1;
let gymPhotoTimer = null;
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
let currentCityId = loadCityId();
const cityDataCache = new Map();
const cityRouterCache = new Map();
let activeRouter = null;
let lastProofResult = null;
let activeDetailRun = null;
let selectedRacePredIdx = -1;
let routePlanMode = false;
let plannedWaypoints = [];
let plannedRouteObj = null;
let activeNavRoute = null;
let lastNavVoiceKey = '';
let lastOffRouteVoiceMs = 0;
let activeReviewRun = null;
let liveSegmentState = null;

function renderSegmentsCard(runs = loadHistory()) {
  if (!el.segmentsList) return;
  const cityMeta = CITIES[currentCityId] || CITIES.nhatrang;
  const rows = computeSegmentLeaderboards(runs, cityMeta.id);
  if (el.segmentsCityBadge) {
    el.segmentsCityBadge.textContent = `${cityMeta.shortName} · ${rows.length} đoạn`;
  }
  el.segmentsList.innerHTML = '';
  for (const s of rows) {
    const li = document.createElement('li');
    li.className = 'segment-item';
    const info = document.createElement('div');
    info.className = 'segment-info';
    const kmTxt = (s.distM / 1000).toFixed(2);
    info.innerHTML = `<strong>${s.name}</strong><div class="segment-meta">${kmTxt} km · ${s.tag} · ${s.attempts} lần</div>`;
    const pr = document.createElement('div');
    pr.className = 'segment-pr';
    const badge = document.createElement('span');
    if (s.bestSec !== null && s.bestMedal) {
      badge.className = 'badge badge-volt';
      badge.textContent = `${s.bestMedal.icon} ${formatDuration(s.bestSec * 1000).replace(/^00:/, '')} (${s.bestPaceStr})`;
    } else {
      badge.className = 'badge badge-muted';
      badge.textContent = `🥇 ≤${formatDuration(s.goldSec * 1000).replace(/^00:/, '')}`;
    }
    const btnShow = document.createElement('button');
    btnShow.type = 'button';
    btnShow.className = 'chip-btn';
    btnShow.textContent = 'Xem';
    btnShow.addEventListener('click', async () => {
      map.stopReplay();
      activeReviewRun = null;
      if (el.btnReplayRoute) el.btnReplayRoute.hidden = true;
      if (el.reviewBanner) el.reviewBanner.hidden = true;
      const router = activeRouter && activeRouter.ready ? activeRouter : await ensureRouterForCity(cityMeta.id).catch(() => null);
      const snapped = buildPlannedStreetRoute([s.start, s.end], router, profile);
      activeNavRoute = snapped;
      map.setPlannedRoute(snapped);
      map.fitLatLngs(snapped.pathPts);
      showTab('run');
      el.statusNote.textContent = `🏁 Đoạn tranh tài: ${s.name} (${kmTxt} km) — bấm BẮT ĐẦU chạy qua cổng!`;
    });
    pr.append(badge, btnShow);
    li.append(info, pr);
    el.segmentsList.append(li);
  }
}

function triggerRunReplay(run) {
  if (!run || !(run.points?.length >= 2)) return;
  activeReviewRun = run;
  el.reviewBanner.hidden = false;
  if (el.btnReplayRoute) el.btnReplayRoute.hidden = false;
  showTab('run');
  const durMs = Math.max(5000, Math.min(11000, (run.points.length || 20) * 140));
  map.startReplay(run.points, {
    durMs,
    onTick: ({ distM, tSec, speedKmh }) => {
      setTextFast(el.reviewBannerText, `▶ ${formatDistance(distM)} km · ${formatDuration(tSec * 1000)} · ${speedKmh.toFixed(1)} km/h`);
    },
    onDone: () => {
      setTextFast(el.reviewBannerText, `${formatDistance(run.distanceM)} km · ${run.caloriesGross || 0} kcal · Xong!`);
    },
  });
}

function setTextFast(node, val) {
  if (!node) return;
  const s = String(val);
  if (node.textContent !== s) node.textContent = s;
}

function hapticTap(ms = 10) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch { /* ignore */ }
}

function scheduleIdle(fn) {
  if (typeof requestIdleCallback === 'function') {
    requestIdleCallback(fn, { timeout: 600 });
  } else {
    setTimeout(fn, 50);
  }
}

function updateRoutePlanUi() {
  map.disableDoubleTapZoom = routePlanMode;
  if (el.btnRoutePlan) {
    el.btnRoutePlan.classList.toggle('active', routePlanMode);
    el.btnRoutePlan.setAttribute('aria-pressed', String(routePlanMode));
  }
  if (el.routePlanBar) el.routePlanBar.hidden = !routePlanMode;
  if (!el.routePlanInfo) return;
  if (!plannedWaypoints.length) {
    el.routePlanInfo.textContent = 'Chạm bản đồ chọn điểm A → B (tự bám phố thực A*)';
  } else if (plannedWaypoints.length === 1) {
    el.routePlanInfo.textContent = 'Đã chọn điểm A — chạm tiếp điểm B để vẽ đường phố thực!';
  } else if (plannedRouteObj) {
    const kmStr = formatDistance(plannedRouteObj.distanceM);
    const turnCount = Math.max(0, (plannedRouteObj.turns?.length || 1) - 1);
    const snapTxt = plannedRouteObj.snappedLegs === plannedRouteObj.totalLegs
      ? 'A* khớp 100%'
      : `A* ${plannedRouteObj.snappedLegs}/${plannedRouteObj.totalLegs} chặng`;
    el.routePlanInfo.textContent = `${kmStr} km · ~${plannedRouteObj.estMin}p · ${plannedRouteObj.estKcal} kcal · ${turnCount} khúc cua (${snapTxt})`;
  }
  const hasPath = Boolean(plannedRouteObj && plannedRouteObj.pathPts?.length >= 2);
  if (el.btnRpUndo) el.btnRpUndo.disabled = plannedWaypoints.length === 0;
  if (el.btnRpLoop) el.btnRpLoop.disabled = plannedWaypoints.length < 2;
  if (el.btnRpGpx) el.btnRpGpx.disabled = !hasPath;
  if (el.btnRpGuide) el.btnRpGuide.disabled = !hasPath;
}

function rebuildPlannedRoute() {
  plannedRouteObj = plannedWaypoints.length >= 1
    ? buildPlannedStreetRoute(plannedWaypoints, activeRouter, profile)
    : null;
  map.setPlannedRoute(plannedRouteObj);
  updateRoutePlanUi();
}

function handleMapTap(pt) {
  if (!routePlanMode || !pt || !Number.isFinite(pt.lat) || !Number.isFinite(pt.lng)) return;
  hapticTap(10);
  plannedWaypoints.push([pt.lat, pt.lng]);
  rebuildPlannedRoute();
}

function clearPlannedAndNav() {
  routePlanMode = false;
  plannedWaypoints = [];
  plannedRouteObj = null;
  activeNavRoute = null;
  lastNavVoiceKey = '';
  map.setPlannedRoute(null);
  if (el.navCueBar) el.navCueBar.hidden = true;
  updateRoutePlanUi();
}

function downloadPlannedGpx() {
  if (!plannedRouteObj || !(plannedRouteObj.pathPts?.length >= 2)) return;
  const xml = buildPlannedRouteGpx(plannedRouteObj, CITIES[currentCityId]?.name || 'TP. Nha Trang');
  const blob = new Blob([xml], { type: 'application/gpx+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `moe-run-cung-${currentCityId}.gpx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function parseTimeToSec(str) {
  const parts = String(str || '').split(':').map((x) => Number(x) || 0);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return 1500;
}

function renderFormulaCardsHtml(items = []) {
  return items.map((f) => `
    <div class="formula-card">
      <div class="formula-card-head">
        <strong>${f.title}</strong>
        <span class="badge badge-info">${f.badge}</span>
      </div>
      <div class="formula-eq">${f.formula}</div>
      <div class="formula-plug">→ ${f.plugged}</div>
      <div class="formula-res">= ${f.result}</div>
      <div class="formula-src">${f.source}</div>
    </div>
  `).join('');
}

function switchProofTab(tab = 'suite') {
  const mapTabs = [
    ['suite', el.proofTabSuite, el.proofPanelSuite],
    ['live', el.proofTabLive, el.proofPanelLive],
    ['formulas', el.proofTabFormulas, el.proofPanelFormulas],
  ];
  for (const [key, btn, panel] of mapTabs) {
    const active = key === tab;
    if (btn) btn.classList.toggle('active', active);
    if (panel) panel.hidden = !active;
  }
  if (tab === 'live') renderProofLivePanel(tracker.getSnapshot());
  if (tab === 'formulas' && el.proofFormulasList) {
    el.proofFormulasList.innerHTML = renderFormulaCardsHtml(buildPersonalFormulaTrace(profile, null));
  }
}

function renderProofLivePanel(snap) {
  if (!el.proofLiveGrid || !el.proofLiveTable) return;
  const aud = snap?.gpsAudit || {
    rawFixes: 0,
    acceptedFixes: 0,
    rejected: {},
    stationarySuppressed: 0,
    slope3dBonusM: 0,
    roadSnappedGaps: 0,
    roadSnappedBonusM: 0,
    recentFixes: [],
  };
  const rejTotal = Object.values(aud.rejected || {}).reduce((s, v) => s + (Number(v) || 0), 0);
  el.proofLiveGrid.innerHTML = `
    <div class="kpi-box"><span class="metric-label">Điểm nhận / thô</span><strong class="accent-volt">${aud.acceptedFixes}/${aud.rawFixes}</strong><small>đã lọc ${rejTotal}</small></div>
    <div class="kpi-box"><span class="metric-label">Chặn trôi đèn đỏ</span><strong>${aud.stationarySuppressed}</strong><small>lần đứng yên</small></div>
    <div class="kpi-box"><span class="metric-label">Khớp A* / Dốc 3D</span><strong class="accent-volt">+${Math.round(aud.roadSnappedBonusM || 0)}m</strong><small>${aud.roadSnappedGaps} đoạn · 3D +${(aud.slope3dBonusM || 0).toFixed(1)}m</small></div>
  `;
  const rows = aud.recentFixes || [];
  if (!rows.length) {
    el.proofLiveTable.innerHTML = '<div class="callout">Chưa có điểm GPS mới trong phiên này. Bấm <strong>BẮT ĐẦU</strong> (hoặc bật <strong>THỬ</strong>) để xem trực tiếp từng điểm vệ tinh đi qua bộ lọc.</div>';
    return;
  }
  const statusMap = {
    ok: '✓ Nhận',
    snapped: '🛣️ Khớp A*',
    'reject:low_accuracy': '✕ Sai số lớn',
    'reject:jitter': '✕ Nhiễu nhỏ',
    'reject:spike': '✕ Gai nhảy',
    'reject:too_frequent': '✕ Quá dày',
    'reject:invalid': '✕ Lỗi',
  };
  el.proofLiveTable.innerHTML = rows.map((f) => {
    const cls = f.status === 'snapped' ? ' snapped' : String(f.status).startsWith('reject:') ? ' reject' : '';
    const tStr = new Date(f.ts).toLocaleTimeString('vi-VN', { hour12: false });
    return `<div class="proof-fix-row${cls}">
      <span>${tStr}</span>
      <span>${f.lat.toFixed(5)}, ${f.lng.toFixed(5)}</span>
      <span>±${f.acc}m</span>
      <strong>${statusMap[f.status] || f.status}</strong>
    </div>`;
  }).join('');
}

async function runAndRenderProofSuite() {
  if (!el.proofSummaryBanner || !el.proofChecksList) return;
  el.proofSummaryBanner.className = 'callout';
  el.proofSummaryBanner.textContent = 'Đang chạy 6 bài kiểm chứng trên đồ thị đường phố offline...';
  const router = activeRouter && activeRouter.ready ? activeRouter : await ensureRouterForCity(currentCityId).catch(() => null);
  if (router && router.ready) activeRouter = router;
  const res = runLiveProofSuite({ router, cityId: currentCityId, profile });
  lastProofResult = res;

  el.proofSummaryBanner.className = res.allPassed ? 'callout ok' : 'callout warn';
  el.proofSummaryBanner.innerHTML = `<strong>${res.allPassed ? '✅ ĐẠT TUYỆT ĐỐI' : '⚠️ ĐẠT MỘT PHẦN'} ${res.passedCount}/${res.totalCount} bài kiểm chứng</strong> trong <strong>${res.totalMs} ms</strong> (100% offline trên máy bạn).`;

  el.proofChecksList.innerHTML = res.checks.map((c) => `
    <li class="proof-check-item ${c.passed ? 'pass' : 'fail'}">
      <div class="proof-check-head">
        <strong>${c.passed ? '✅' : '❌'} ${c.title}</strong>
        <span class="badge ${c.passed ? 'badge-ok' : 'badge-danger'}">${c.ms} ms</span>
      </div>
      <div class="proof-check-measured">${c.measured}</div>
      <div class="proof-check-src">Nguồn: ${c.source}</div>
    </li>
  `).join('');

  if (el.btnDrawProofMap) el.btnDrawProofMap.hidden = !res.mapProof;
  if (el.proofFormulasList) {
    el.proofFormulasList.innerHTML = renderFormulaCardsHtml(res.formulas || []);
  }
}

function openProofLab(initialTab = 'suite') {
  if (!el.dlgProofLab) return;
  switchProofTab(initialTab);
  if (!el.dlgProofLab.open) el.dlgProofLab.showModal();
  if (initialTab === 'suite') runAndRenderProofSuite();
}

function renderRunComparisonControls(runs = []) {
  if (!el.selCmpA || !el.selCmpB || !el.cmpSummary || !el.chartSplitCompare) return;
  const prevA = el.selCmpA.value;
  const prevB = el.selCmpB.value;
  el.selCmpA.innerHTML = '';
  el.selCmpB.innerHTML = '';
  if (runs.length < 2) {
    el.cmpSummary.className = 'callout';
    el.cmpSummary.textContent = 'Cần ít nhất 2 buổi chạy để so sánh split từng km.';
    if (el.btnCmpMap) el.btnCmpMap.disabled = true;
    drawSplitCompareChart(el.chartSplitCompare, { rows: [] }, currentTheme);
    return;
  }
  for (const r of runs.slice(0, 30)) {
    const dt = new Date(r.startedAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
    const label = `${dt} · ${formatDistance(r.distanceM)}km (${r.routeName || 'NT'})`;
    const o1 = document.createElement('option');
    o1.value = r.id;
    o1.textContent = label;
    const o2 = o1.cloneNode(true);
    el.selCmpA.append(o1);
    el.selCmpB.append(o2);
  }
  el.selCmpA.value = runs.some((r) => r.id === prevA) ? prevA : runs[0].id;
  el.selCmpB.value = runs.some((r) => r.id === prevB && r.id !== el.selCmpA.value) ? prevB : runs[1].id;
  if (el.btnCmpMap) el.btnCmpMap.disabled = false;
  updateRunComparisonChart(runs);
}

function updateRunComparisonChart(runs = loadHistory()) {
  if (!el.selCmpA || !el.selCmpB || !el.cmpSummary || !el.chartSplitCompare) return;
  const runA = runs.find((r) => r.id === el.selCmpA.value);
  const runB = runs.find((r) => r.id === el.selCmpB.value);
  if (!runA || !runB) return;
  const cmp = compareRunSegments(runA, runB);
  const dKm = ((runA.distanceM || 0) - (runB.distanceM || 0)) / 1000;
  const dSpd = (runA.avgSpeedKmh || 0) - (runB.avgSpeedKmh || 0);
  el.cmpSummary.className = 'callout ok';
  el.cmpSummary.textContent = `A vs B: ${dKm >= 0 ? '+' : ''}${dKm.toFixed(2)} km · Tốc độ TB ${dSpd >= 0 ? '+' : ''}${dSpd.toFixed(1)} km/h · Nhịp chạy A: ${cmp.styleA || 'Đều'}`;
  drawSplitCompareChart(el.chartSplitCompare, cmp, currentTheme);
}

function openRunDetail(record) {
  if (!el.dlgRunDetail || !record) return;
  activeDetailRun = record;
  const deep = analyzeRunDeepDive(record, profile);
  el.rdTitle.textContent = `${record.routeName || 'Nha Trang'} · ${new Date(record.startedAt).toLocaleDateString('vi-VN')}`;
  el.rdTrustBanner.className = `callout ${deep.precision.grade === 'high' ? 'ok' : deep.precision.grade === 'medium' ? '' : 'warn'}`;
  el.rdTrustBanner.textContent = `${deep.precision.label}${record.avgAccuracyM ? ` · Sai số TB ±${record.avgAccuracyM}m` : ''} · ${(record.points || []).length} điểm tọa độ`;

  el.rdKpiGrid.innerHTML = `
    <div class="kpi-box"><span class="metric-label">Quãng đường</span><strong class="accent-volt">${formatDistance(record.distanceM)}</strong><small>km</small></div>
    <div class="kpi-box"><span class="metric-label">Thời gian</span><strong>${formatDuration(record.durationMs)}</strong><small>${record.demo ? 'DEMO' : 'GPS thực'}</small></div>
    <div class="kpi-box"><span class="metric-label">Pace TB</span><strong>${formatPace(record.avgPaceSec)}</strong><small>/km</small></div>
    <div class="kpi-box"><span class="metric-label">Calo / rTSS</span><strong class="accent-red">${record.caloriesGross || 0}</strong><small>kcal · Tải ${record.rTSS || 0}</small></div>
  `;

  el.rdPacingBadge.textContent = deep.pacingLabel;
  el.rdPacingBadge.className = `badge badge-${deep.pacingKind === 'ok' ? 'ok' : deep.pacingKind === 'warn' ? 'warn' : deep.pacingKind === 'info' ? 'info' : 'muted'}`;

  if (deep.splits.length > 0) {
    const minSec = deep.fastestKm ? deep.fastestKm.splitSec : 300;
    const maxSec = deep.slowestKm ? deep.slowestKm.splitSec : 360;
    el.rdSplitsBox.innerHTML = deep.splits.map((s) => {
      const pct = Math.max(25, Math.min(100, Math.round((s.speedKmh / Math.max(1, deep.fastestKm.speedKmh)) * 100)));
      const cls = deep.splits.length >= 2 && s.km === deep.fastestKm.km ? ' fast' : (deep.splits.length >= 2 && s.km === deep.slowestKm.km ? ' slow' : '');
      return `<div class="split-bar-row">
        <strong>Km ${s.km}</strong>
        <div class="split-bar-track"><div class="split-bar-fill${cls}" style="width:${pct}%"></div></div>
        <span>${formatPace(s.splitSec)}</span>
        <span style="color:var(--text-muted);text-align:right">${s.speedKmh.toFixed(1)} k/h</span>
      </div>`;
    }).join('');
    void minSec;
    void maxSec;
  } else {
    el.rdSplitsBox.innerHTML = '<div class="mini-help-note">Buổi chạy dưới 1 km nên chưa có split hoàn chỉnh.</div>';
  }

  el.rdZonesBox.innerHTML = `
    <div class="zone-stack-bar">${deep.zones.map((z) => `<div style="width:${z.pct}%;background:${z.color}" title="${z.key} ${z.name}: ${z.pct}%"></div>`).join('')}</div>
    <div class="zone-legend-grid">${deep.zones.map((z) => `<div class="zone-legend-pill"><strong style="color:${z.color}">${z.key}</strong><div>${z.pct}%</div></div>`).join('')}</div>
  `;

  const aud = deep.audit || {};
  el.rdAuditBox.innerHTML = `
    <div class="rd-audit-cell"><span>Điểm nhận/thô</span><strong>${aud.acceptedFixes ?? (record.points || []).length}/${aud.rawFixes ?? (record.points || []).length}</strong></div>
    <div class="rd-audit-cell"><span>Gai / Nhiễu lọc</span><strong>${aud.rejectedTotal ?? 0}</strong></div>
    <div class="rd-audit-cell"><span>Chặn trôi đèn đỏ</span><strong>${aud.stationarySuppressed ?? 0}</strong></div>
    <div class="rd-audit-cell"><span>Đoạn khớp A*</span><strong>${aud.snappedGaps ?? (record.snappedGaps || 0)}</strong></div>
    <div class="rd-audit-cell"><span>Bù đường cong</span><strong>+${Math.round(aud.snappedBonusM || 0)} m</strong></div>
    <div class="rd-audit-cell"><span>Bù dốc 3D</span><strong>+${(aud.slope3dBonusM || 0).toFixed(1)} m</strong></div>
  `;

  el.rdFormulasBox.innerHTML = renderFormulaCardsHtml(deep.formulas || []);
  if (el.rdSegmentsBox) {
    const segHits = matchRunSegments(record, getSegmentsForCity(detectCityForLatLng(record.points?.[0]?.[0], record.points?.[0]?.[1]) || currentCityId));
    if (segHits.length > 0) {
      el.rdSegmentsBox.hidden = false;
      el.rdSegmentsBox.innerHTML = `<strong>🏆 Đã chinh phục ${segHits.length} đoạn tranh tài:</strong>` +
        segHits.map((h) => `<div>${h.medal.icon} ${h.name} — <strong>${formatDuration(h.elapsedSec * 1000).replace(/^00:/, '')}</strong> (${h.paceStr}/km)</div>`).join('');
    } else {
      el.rdSegmentsBox.hidden = true;
      el.rdSegmentsBox.innerHTML = '';
    }
  }
  if (el.btnRdReplay) el.btnRdReplay.disabled = !(record.points?.length >= 2);
  if (el.btnRdSnap) el.btnRdSnap.disabled = Boolean(record.demo || !(record.points?.length >= 2));
  if (el.btnRdGpx) el.btnRdGpx.disabled = !(record.points?.length > 0);
  if (el.btnRdTcx) el.btnRdTcx.disabled = !(record.points?.length > 0);

  if (!el.dlgRunDetail.open) el.dlgRunDetail.showModal();
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => drawRunProfileChart(el.chartRunProfile, deep.profileSeries, currentTheme));
  } else {
    drawRunProfileChart(el.chartRunProfile, deep.profileSeries, currentTheme);
  }
}

el.btnOpenProof?.addEventListener('click', () => openProofLab('suite'));
el.btnAnalyticsProof?.addEventListener('click', () => openProofLab('suite'));
el.proofTabSuite?.addEventListener('click', () => switchProofTab('suite'));
el.proofTabLive?.addEventListener('click', () => switchProofTab('live'));
el.proofTabFormulas?.addEventListener('click', () => switchProofTab('formulas'));
el.btnRunProof?.addEventListener('click', () => { hapticTap(10); runAndRenderProofSuite(); });
el.btnDrawProofMap?.addEventListener('click', () => {
  if (!lastProofResult?.mapProof) return;
  map.stopReplay();
  activeReviewRun = null;
  if (el.btnReplayRoute) el.btnReplayRoute.hidden = true;
  const mp = lastProofResult.mapProof;
  map.setProofOverlay(mp);
  el.reviewBannerText.textContent = `🧪 Chứng minh A*: ${mp.chordM}m thẳng (đỏ) → ${mp.roadM}m đường thực (xanh, +${mp.deltaPct}%)`;
  el.reviewBanner.hidden = false;
  el.dlgProofLab?.close();
  showTab('run');
});

el.selCmpA?.addEventListener('change', () => updateRunComparisonChart());
el.selCmpB?.addEventListener('change', () => updateRunComparisonChart());
el.btnCmpMap?.addEventListener('click', () => {
  const runs = loadHistory();
  const a = runs.find((r) => r.id === el.selCmpA?.value);
  const b = runs.find((r) => r.id === el.selCmpB?.value);
  if (!a || !b) return;
  map.stopReplay();
  activeReviewRun = null;
  if (el.btnReplayRoute) el.btnReplayRoute.hidden = true;
  map.setCompareRoutes(a, b);
  el.reviewBannerText.textContent = `So sánh: A (${formatDistance(a.distanceM)} km, đỏ) vs B (${formatDistance(b.distanceM)} km, xanh)`;
  el.reviewBanner.hidden = false;
  showTab('run');
});

el.btnRdReplay?.addEventListener('click', () => {
  if (!activeDetailRun) return;
  el.dlgRunDetail?.close();
  triggerRunReplay(activeDetailRun);
});
el.btnReplayRoute?.addEventListener('click', () => {
  if (activeReviewRun) triggerRunReplay(activeReviewRun);
});
el.btnRdMap?.addEventListener('click', () => {
  if (!activeDetailRun) return;
  activeReviewRun = activeDetailRun;
  map.setReviewRoute(activeDetailRun.points || []);
  el.reviewBannerText.textContent = `${formatDistance(activeDetailRun.distanceM)} km · ${activeDetailRun.caloriesGross || 0} kcal`;
  if (el.btnReplayRoute) el.btnReplayRoute.hidden = !(activeDetailRun.points?.length >= 2);
  el.reviewBanner.hidden = false;
  el.dlgRunDetail?.close();
  showTab('run');
});
el.btnRdSnap?.addEventListener('click', async () => {
  if (!activeDetailRun || activeDetailRun.demo || !(activeDetailRun.points?.length >= 2)) return;
  el.btnRdSnap.disabled = true;
  try {
    const detected = detectCityForLatLng(activeDetailRun.points[0][0], activeDetailRun.points[0][1]) || currentCityId;
    const router = await ensureRouterForCity(detected);
    if (!router || !router.ready) return;
    const res = snapTrackGapsToRoads(activeDetailRun.points, router);
    if (res.changed) {
      const elapsedSec = Math.max(1, (activeDetailRun.durationMs || 0) / 1000);
      const newDistM = Math.round(res.newDistanceM * 10) / 10;
      const avgSpeedKmh = (newDistM / 1000) / (elapsedSec / 3600);
      const avgPaceSec = newDistM >= 10 ? Math.round(elapsedSec / (newDistM / 1000)) : 0;
      const cal = calculateCalories({
        weightKg: profile.weightKg,
        heightCm: profile.heightCm,
        age: profile.age,
        sex: profile.sex,
        distanceKm: newDistM / 1000,
        speedKmh: Math.max(3.0, avgSpeedKmh || 8.0),
      });
      const rTSS = calculateRunTSS({
        durationMs: activeDetailRun.durationMs,
        distanceM: newDistM,
        thresholdSpeedKmh: profile.thresholdSpeedKmh || 11.5,
      });
      const updated = {
        ...activeDetailRun,
        distanceM: newDistM,
        avgSpeedKmh: Math.round(avgSpeedKmh * 100) / 100,
        avgPaceSec,
        caloriesGross: cal.grossKcal,
        caloriesNet: cal.netKcal,
        rTSS,
        points: res.points,
        roadMatched: true,
        snappedGaps: res.gapsMatched,
        precisionPct: res.precisionAfter.scorePct,
        precisionLabel: res.precisionAfter.label,
      };
      updateRun(updated);
      renderHistory();
      openRunDetail(updated);
    } else {
      el.rdTrustBanner.textContent = 'Đường chạy này đã khớp sát đường phố thực, không còn đoạn thẳng bị cắt.';
    }
  } finally {
    el.btnRdSnap.disabled = false;
  }
});
el.btnRdGpx?.addEventListener('click', () => { if (activeDetailRun) downloadGpx(activeDetailRun); });
el.btnRdTcx?.addEventListener('click', () => { if (activeDetailRun) downloadTcx(activeDetailRun); });
el.btnRdCard?.addEventListener('click', () => {
  if (!activeDetailRun) return;
  shareOrDownloadRunCard(activeDetailRun, {
    rankBadgeText: lastRunCardContext.rankBadgeText,
    gymSummary: lastRunCardContext.gymSummary,
  });
});
let autoDetectedCityOnce = false;
let pocketLocked = false;
let renderedSplitCount = -1;
let unlockTimer = null;
let unlockStartMs = 0;
let unlockRaf = 0;
let deferredInstallPrompt = null;
let pendingStopAction = false;
let currentTab = 'run';
let lastHrBpm = 0;
let activeGymTempoStr = '2-1-1';
let gymAutoNextEnabled = false;
try { gymAutoNextEnabled = localStorage.getItem('moe_run_gym_autonext_v1') === '1'; } catch { /* ignore */ }
let mapColorModeIdx = 0; // 0: speed, 1: slope, 2: solid
const MAP_COLOR_MODES = ['speed', 'slope', 'solid'];
let lastRunCardContext = { rankBadgeText: '', gymSummary: '' };
const treadmillPedometer = new TreadmillPedometer({
  onStep: () => {
    if (tracker.treadmillMode && tracker.state === 'running') {
      tracker.ingestTreadmillStep(Date.now(), profile.heightCm);
    }
  },
});
const gymTempoCoach = new GymTempoCoach({
  onPhase: (label) => {
    if (!el.gymTempoPhase) return;
    el.gymTempoPhase.hidden = !label;
    el.gymTempoPhase.textContent = label || '';
  },
});
const bleHrMonitor = new BleHeartRateMonitor({
  onBpm: (bpm) => {
    lastHrBpm = bpm;
    updateBleHrUi();
  },
  onState: (st) => {
    if (el.btnBleHr) {
      el.btnBleHr.classList.toggle('active', Boolean(st.connected));
      el.btnBleHr.setAttribute('aria-pressed', String(Boolean(st.connected)));
      el.btnBleHr.textContent = st.connected ? '❤️ HR ✓' : '❤️ HR';
    }
    updateBleHrUi();
  },
});

function updateBleHrUi() {
  if (!el.bleHrStatus) return;
  if (!bleHrMonitor.connected && !lastHrBpm) {
    el.bleHrStatus.hidden = true;
    el.bleHrStatus.textContent = '';
    return;
  }
  const z = classifyHrZone(lastHrBpm, profile.age);
  el.bleHrStatus.hidden = false;
  el.bleHrStatus.textContent = lastHrBpm > 0
    ? `❤️ Nhịp tim: ${lastHrBpm} bpm · ${z.key} (${z.label}) · ${z.pct}% HRmax (${z.hrMax})`
    : '❤️ Đã kết nối Bluetooth HR — đang chờ nhịp tim...';
}

function populatePresetRouteSelect(cityId = currentCityId) {
  if (!el.selPresetRoute) return;
  const routes = getPresetRoutesForCity(cityId);
  const prev = el.selPresetRoute.value;
  el.selPresetRoute.innerHTML = '<option value="">Cung gợi ý: Tắt</option>';
  for (const r of routes) {
    const opt = document.createElement('option');
    opt.value = r.id;
    opt.textContent = r.label;
    el.selPresetRoute.append(opt);
  }
  if (routes.some((r) => r.id === prev)) {
    el.selPresetRoute.value = prev;
  } else {
    el.selPresetRoute.value = '';
    map.setGuideRoute(null);
  }
}

function updateHeatmapLegend() {
  const mode = MAP_COLOR_MODES[mapColorModeIdx];
  if (!el.heatmapLegend) return;
  el.heatmapLegend.hidden = mode === 'solid';
  if (mode === 'slope') {
    el.heatmapLegend.innerHTML = `
      <span class="hm-dot" style="background:#38bdf8"></span>Xuống
      <span class="hm-dot" style="background:#c6ff00"></span>Bằng
      <span class="hm-dot" style="background:#ff8a00"></span>3–6%
      <span class="hm-dot" style="background:#ff2a3c"></span>≥6%
    `;
    el.btnHeatmap.title = 'Màu bản đồ: Độ dốc (bấm đổi)';
  } else {
    el.heatmapLegend.innerHTML = `
      <span class="hm-dot" style="background:#38bdf8"></span>&lt;8
      <span class="hm-dot" style="background:#c6ff00"></span>8–10.5
      <span class="hm-dot" style="background:#ff8a00"></span>10.5–13
      <span class="hm-dot" style="background:#ff2a3c"></span>13+
    `;
    el.btnHeatmap.title = 'Màu bản đồ: Tốc độ (bấm đổi)';
  }
  el.btnHeatmap.classList.toggle('active-opt', mode !== 'solid');
}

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
  if (currentTab === 'analytics') renderAnalytics();
}

const map = new OfflineVectorMap(el.mapCanvas, {
  theme: currentTheme,
  onPan: () => el.btnGpsCenter.classList.remove('following'),
  onTap: (pt) => handleMapTap(pt),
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

function applyMusicSafeUi() {
  if (el.btnMusicSafe) {
    el.btnMusicSafe.textContent = musicSafeEnabled ? '🎵 Giữ nhạc to' : '🔔 Có bíp/giọng';
    el.btnMusicSafe.classList.toggle('active', musicSafeEnabled);
    el.btnMusicSafe.setAttribute('aria-pressed', String(musicSafeEnabled));
  }
  if (el.inpMusicSafe) {
    el.inpMusicSafe.checked = musicSafeEnabled;
  }
  keepAlive.setMusicSafe(musicSafeEnabled || hasNativeAndroidGps());
  if (musicSafeEnabled) {
    keepAlive.stop();
    try { window.speechSynthesis?.cancel?.(); } catch { /* ignore */ }
  }
}

function playSafeCueTone(freq = 880, dur = 0.16, vol = 0.08) {
  if (musicSafeEnabled || !voiceEnabled) return false;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    gain.gain.value = vol;
    osc.connect(gain);
    gain.connect(ctx.destination);
    let closed = false;
    const closeCtx = () => {
      if (closed) return;
      closed = true;
      try { ctx.close?.().catch?.(() => {}); } catch { /* ignore */ }
    };
    osc.onended = closeCtx;
    osc.start();
    osc.stop(ctx.currentTime + dur);
    setTimeout(closeCtx, Math.round((dur + 0.12) * 1000));
    return true;
  } catch {
    return false;
  }
}

function applyMetronomeUi() {
  if (!el.btnMetronome) return;
  el.btnMetronome.textContent = metronomeBpm > 0 ? String(metronomeBpm) : '🥁';
  el.btnMetronome.classList.toggle('active-metro', metronomeBpm > 0);
  el.btnMetronome.setAttribute('aria-pressed', String(metronomeBpm > 0));
  el.btnMetronome.title = metronomeBpm > 0 ? `Nhịp bước chân: ${metronomeBpm} SPM` : 'Bật nhịp bước chân (SPM)';
}

let lastSpokenText = '';
let lastSpokenAtMs = 0;

function speakVi(text, { cancel = true } = {}) {
  if (musicSafeEnabled) return false;
  if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  const msg = String(text).trim();
  if (!msg) return false;
  const now = Date.now();
  if (msg === lastSpokenText && now - lastSpokenAtMs < 2000) return false;
  lastSpokenText = msg;
  lastSpokenAtMs = now;
  try {
    const utter = new SpeechSynthesisUtterance(msg);
    utter.lang = 'vi-VN';
    utter.rate = 1.04;
    if (cancel) window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

function announceSplit(split) {
  if (!split) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try { navigator.vibrate([60, 50, 80]); } catch { /* ignore */ }
  }
  if (!voiceEnabled) return;
  playSafeCueTone(880, 0.18, 0.08);
  speakVi(`Đã hoàn thành ki lô mét số ${split.km}, tốc độ ${split.speedKmh} ki lô mét mỗi giờ`);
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
  playSafeCueTone(isDone ? 1046 : 784, isDone ? 0.28 : 0.16, 0.08);
  const msg = isDone
    ? `Chúc mừng, bạn đã hoàn thành mục tiêu ${ev.goal.label}`
    : `Bạn đã hoàn thành một nửa mục tiêu ${ev.goal.label}`;
  speakVi(msg, { cancel: false });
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
  playSafeCueTone(isDone ? 1046 : isWork ? 920 : 587, isDone ? 0.28 : 0.16, 0.08);
  speakVi(msgText);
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
      el.goalExplainBox.hidden = !iv;
    } else if (goalConfig.goalId !== 'free' || goalConfig.pacerMode !== 'off') {
      const g = RUN_GOALS.find((x) => x.id === goalConfig.goalId) || RUN_GOALS[0];
      const pacerNote =
        goalConfig.pacerMode === 'easy'
          ? ` · Dẫn tốc Nhẹ (${rec.easyPace}/km)`
          : goalConfig.pacerMode === 'tempo'
            ? ` · Dẫn tốc Bền nhanh (${rec.tempoPace}/km)`
            : '';
      el.goalExplainBox.textContent = `💡 ${g.label}: ${g.desc}${pacerNote}`;
      el.goalExplainBox.hidden = false;
    } else {
      el.goalExplainBox.textContent = '';
      el.goalExplainBox.hidden = true;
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
  setTextFast(el.valDistance, formatDistance(snap.distanceM));
  setTextFast(el.valDuration, formatDuration(snap.elapsedMs));
  setTextFast(el.valSpeed, formatSpeed(snap.currentSpeedKmh));
  setTextFast(el.valPace, formatPace(snap.currentPaceSec || snap.avgPaceSec));
  setTextFast(el.valAvgSpeed, formatSpeed(snap.avgSpeedKmh));
  setTextFast(el.valCalories, String(snap.caloriesGross || 0));
  setTextFast(el.valCaloriesNet, String(snap.caloriesNet || 0));

  if (snap.treadmillMode) {
    el.gpsBadge.textContent = `MÁY CHẠY · ${snap.stepCount || 0} bước`;
    el.gpsBadge.className = 'badge badge-info';
  } else if (snap.demoMode) {
    el.gpsBadge.textContent = 'DEMO ±4m';
    el.gpsBadge.className = 'badge badge-info';
  } else if (snap.gpsError) {
    el.gpsBadge.textContent = 'GPS: yếu';
    el.gpsBadge.className = 'badge badge-warn';
    el.statusNote.textContent = snap.gpsError;
  } else if (Number.isFinite(snap.gpsAccuracy)) {
    const acc = Math.round(snap.gpsAccuracy);
    const satTxt = Number.isFinite(snap.satCount) && snap.satCount > 0 ? `🛰️ ${snap.satCount} · ` : 'GPS ';
    el.gpsBadge.textContent = `${satTxt}±${acc}m`;
    el.gpsBadge.className = acc <= 15 ? 'badge badge-ok' : (acc <= 30 ? 'badge badge-info' : 'badge badge-warn');
  } else {
    el.gpsBadge.textContent = 'GPS: chờ';
    el.gpsBadge.className = 'badge badge-muted';
  }

  if (el.liveZoneBadge) {
    if (snap.state === 'running' && snap.currentSpeedKmh >= 2.0) {
      const rec = recommendSpeedForProfile(profile);
      const dz = getDanielsZones(rec.vdot || 36);
      const kmh = snap.currentSpeedKmh;
      const zLbl = kmh <= (dz[0]?.maxKmh || 9)
        ? ['E · Nhẹ', 'badge-info']
        : kmh <= (dz[1]?.maxKmh || 10.5)
          ? ['M · Đường dài', 'badge-ok']
          : kmh <= (dz[2]?.maxKmh || 11.8)
            ? ['T · Ngưỡng bền', 'badge-volt']
            : kmh <= (dz[3]?.maxKmh || 13)
              ? ['I · Biến tốc', 'badge-warn']
              : ['R · Nước rút', 'badge-danger'];
      el.liveZoneBadge.textContent = zLbl[0];
      el.liveZoneBadge.className = `badge ${zLbl[1]}`;
      el.liveZoneBadge.hidden = false;
    } else {
      el.liveZoneBadge.hidden = true;
    }
  }
  if (el.dlgProofLab?.open && !el.proofPanelLive?.hidden) {
    renderProofLivePanel(snap);
  }

  // Live Strava-style Segment Sprint Detection (v40)
  if (el.segmentLiveBar) {
    if (snap.state === 'running' && !snap.treadmillMode && snap.lastPosition) {
      const ev = evaluateLiveSegment(snap.lastPosition, currentCityId, liveSegmentState);
      if (ev.status === 'started') {
        liveSegmentState = { segment: ev.segment, startedAtMs: ev.startedAtMs };
        el.segmentLiveBar.hidden = false;
        setTextFast(el.segLiveTitle, `🏁 Đua: ${ev.segment.name}`);
        setTextFast(el.segLiveMeta, `Còn ${ev.distToEndM}m`);
        if (voiceEnabled) speakVi(`Bắt đầu đoạn tranh tài ${ev.segment.name}`);
      } else if (ev.status === 'active') {
        el.segmentLiveBar.hidden = false;
        setTextFast(el.segLiveTitle, `🏁 ${ev.segment.name}`);
        setTextFast(el.segLiveMeta, `Còn ${ev.distToEndM}m · ${ev.paceStr}/km`);
      } else if (ev.status === 'finished') {
        liveSegmentState = null;
        el.segmentLiveBar.hidden = false;
        setTextFast(el.segLiveTitle, `${ev.medal.icon} Hoàn thành: ${ev.segment.name}`);
        setTextFast(el.segLiveMeta, `${formatDuration(ev.elapsedSec * 1000).replace(/^00:/, '')} · ${ev.paceStr}/km`);
        if (voiceEnabled) speakVi(`Hoàn thành đoạn ${ev.segment.name}, đạt huy chương ${ev.medal.label}`);
      } else {
        el.segmentLiveBar.hidden = true;
      }
    } else {
      liveSegmentState = null;
      el.segmentLiveBar.hidden = true;
    }
  }

  // Turn-by-turn navigation & off-route voice alert (v38)
  if (el.navCueBar) {
    if (activeNavRoute && activeNavRoute.pathPts?.length >= 2) {
      if (snap.state === 'running' && snap.lastPosition) {
        const nav = evaluateLiveNavigation(snap.lastPosition, activeNavRoute.pathPts, activeNavRoute.turns);
        if (nav.active) {
          el.navCueBar.hidden = false;
          el.navCueBar.classList.toggle('off-route', nav.offRoute);
          if (el.navCueIcon) el.navCueIcon.textContent = nav.offRoute ? '⚠️' : (nav.nextTurn?.icon || '🧭');
          if (el.navCueText) el.navCueText.textContent = nav.cueText;
          if (el.navCueRem) el.navCueRem.textContent = `Còn ${formatDistance(nav.remainingM)} km`;
          if (voiceEnabled && typeof speechSynthesis !== 'undefined') {
            if (nav.offRoute) {
              const nowMs = Date.now();
              if (nowMs - lastOffRouteVoiceMs >= 25_000) {
                lastOffRouteVoiceMs = nowMs;
                speakVi(nav.voiceText);
              }
            } else if (nav.nextTurn && nav.distToTurnM <= 40) {
              const key = `${nav.nextTurn.idx}:${nav.nextTurn.action}`;
              if (key !== lastNavVoiceKey) {
                lastNavVoiceKey = key;
                speakVi(nav.voiceText);
              }
            }
          }
        }
      } else {
        el.navCueBar.hidden = false;
        el.navCueBar.classList.remove('off-route');
        if (el.navCueIcon) el.navCueIcon.textContent = '🧭';
        if (el.navCueText) el.navCueText.textContent = `Sẵn sàng dẫn đường (${activeNavRoute.turns?.length || 1} mốc rẽ)`;
        if (el.navCueRem) el.navCueRem.textContent = `Tổng ${formatDistance(activeNavRoute.distanceM)} km`;
      }
    } else {
      el.navCueBar.hidden = true;
    }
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
  if (el.btnEnableGps) {
    if (snap.treadmillMode) {
      el.btnEnableGps.textContent = '📍 GPS';
      el.btnEnableGps.className = 'chip-btn';
    } else if (Number.isFinite(snap.gpsAccuracy) && snap.gpsAccuracy <= 50 && !snap.gpsError) {
      el.btnEnableGps.textContent = '📍 GPS ✓';
      el.btnEnableGps.className = 'chip-btn gps-ok';
    } else if (Number.isFinite(snap.gpsAccuracy) && !snap.gpsError) {
      el.btnEnableGps.textContent = `📍 GPS ±${Math.round(snap.gpsAccuracy)}m`;
      el.btnEnableGps.className = 'chip-btn gps-warm';
    } else {
      el.btnEnableGps.textContent = '📍 Bật GPS';
      el.btnEnableGps.className = 'chip-btn active';
    }
  }
  if (el.gpsDebugCoords && snap.lastPosition && Number.isFinite(snap.lastPosition.lat) && Number.isFinite(snap.lastPosition.lng)) {
    const acc = Number.isFinite(snap.gpsAccuracy) ? Math.round(snap.gpsAccuracy) : '?';
    el.gpsDebugCoords.textContent = `Tọa độ: ${snap.lastPosition.lat.toFixed(5)}, ${snap.lastPosition.lng.toFixed(5)} · Sai số ±${acc}m`;
  }
  if (el.btnTreadmill) {
    el.btnTreadmill.disabled = !idle;
    el.btnTreadmill.classList.toggle('active', Boolean(snap.treadmillMode));
    el.btnTreadmill.setAttribute('aria-pressed', String(Boolean(snap.treadmillMode)));
  }
  if (el.btnTreadmillStep) {
    el.btnTreadmillStep.hidden = !(snap.treadmillMode && running);
  }
  el.btnDemo.disabled = !idle;
  el.btnDemo.classList.toggle('active', snap.demoMode);
  el.btnDemo.setAttribute('aria-pressed', String(snap.demoMode));
  el.demoRouteBar.hidden = !snap.demoMode || !idle;
  el.goalSetupBar.hidden = !idle;

  // Live Goal, Interval Coach & Pacer progress
  const rec = recommendSpeedForProfile(profile);
  const ivState = evaluateIntervalProgress(snap.intervalId || intervalId, snap.elapsedMs, snap.distanceM);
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
  const showLiveGoal = !idle && (ivState.active || gState.active);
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
    el.statusNote.textContent = snap.treadmillMode
      ? `Máy chạy trong nhà: ${snap.stepCount || 0} bước (không cần GPS)`
      : snap.demoMode
        ? `DEMO x8: ${rName}`
        : Math.abs(snap.lastSlopeGradePct || 0) >= 6
          ? `⚠️ Dốc ${snap.lastSlopeGradePct > 0 ? '+' : ''}${snap.lastSlopeGradePct}% — giảm nhịp bước!`
          : 'GPS vệ tinh offline đang ghi nhận...';
    tracker.syncNativeLiveStats();
    keepAlive.updateStats(
      formatDistance(snap.distanceM),
      formatDuration(snap.elapsedMs),
      formatPace(snap.currentPaceSec || snap.avgPaceSec)
    );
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
    if (!snap.demoMode && !autoDetectedCityOnce && (snap.state === 'idle' || snap.state === 'running')) {
      const detected = detectCityForLatLng(snap.lastPosition.lat, snap.lastPosition.lng);
      if (detected && detected !== currentCityId) {
        autoDetectedCityOnce = true;
        loadOfflineCity(detected);
      }
    }
  }
}

function showTab(tab) {
  if (tab !== currentTab) hapticTap(8);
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
    startGymPhotoLoop();
    ensureGymCatalog().then((cat) => {
      if (cat && currentTab === 'gym') renderGymView();
    });
  } else if (tab === 'plan') {
    stopGymPlayback();
    renderPlanView();
    ensureGymCatalog().then((cat) => {
      if (cat && currentTab === 'plan') renderPlanView();
    });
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

  // 3-Track Training Plan Selector (v42: Running 6-level · Concurrent Run+Gym · Gym Machines)
  if (el.planTrackBar) {
    const tracks = [
      { id: 'running', label: '🏃 Chạy (6 cấp)' },
      { id: 'concurrent', label: '🏋️ Chạy + Gym' },
      { id: 'gym_machines', label: '⚙️ Gym theo máy' },
    ];
    el.planTrackBar.innerHTML = '';
    for (const tr of tracks) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = tr.id === planTrackMode ? 'diff-chip active' : 'diff-chip';
      chip.textContent = tr.label;
      chip.addEventListener('click', () => {
        planTrackMode = tr.id;
        ensureGymCatalog().then(() => renderPlanView());
        renderPlanView();
      });
      el.planTrackBar.append(chip);
    }
  }

  let planKey = lv.id;
  let sessions = lv.plan || [];
  let showDiffBar = true;

  if (planTrackMode === 'running') {
    el.planLevelTag.textContent = `CẤP ${lv.rank} · ${lv.difficulty.toUpperCase()}`;
    const weeks = gymCatalogCache?.RUNNING_MESOCYCLE_WEEKS || [];
    if (el.planSubBar) {
      el.planSubBar.hidden = weeks.length === 0;
      el.planSubBar.innerHTML = '';
      weeks.forEach((wk, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = i === planWeekIdx ? 'goal-chip active' : 'goal-chip';
        b.textContent = `${wk.label} (${wk.volPct}%)`;
        b.addEventListener('click', () => {
          planWeekIdx = i;
          renderPlanView();
        });
        el.planSubBar.append(b);
      });
    }
    const wkNote = weeks[planWeekIdx] ? ` · ${weeks[planWeekIdx].note}` : '';
    if (el.planReqBox) {
      const stars = '★'.repeat(lv.stars) + '☆'.repeat(Math.max(0, 6 - lv.stars));
      el.planReqBox.textContent = `${stars} Độ khó ${lv.difficulty} · Yêu cầu: ${lv.requirement} · Khối lượng: ${lv.weeklyKm}${wkNote}`;
    }
  } else if (planTrackMode === 'concurrent') {
    el.planLevelTag.textContent = `CHẠY + GYM · CẤP ${lv.rank}`;
    if (el.planSubBar) el.planSubBar.hidden = true;
    const conc = gymCatalogCache?.buildConcurrentWeeklyPlan(lv, profile.goal);
    if (conc) {
      planKey = conc.id;
      sessions = conc.days;
      if (el.planReqBox) el.planReqBox.textContent = `🔬 ${conc.scienceNote}`;
    } else {
      ensureGymCatalog().then(() => renderPlanView());
      if (el.planReqBox) el.planReqBox.textContent = 'Đang nạp lịch Chạy + Gym kết hợp offline...';
    }
  } else {
    showDiffBar = false;
    const plans = gymCatalogCache?.GYM_MACHINE_PLANS || [];
    const activeSub = plans.find((p) => p.id === planGymSubId) || plans[0];
    if (el.planSubBar) {
      el.planSubBar.hidden = plans.length === 0;
      el.planSubBar.innerHTML = '';
      for (const p of plans) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = p.id === activeSub?.id ? 'goal-chip active' : 'goal-chip';
        b.textContent = p.short;
        b.addEventListener('click', () => {
          planGymSubId = p.id;
          renderPlanView();
        });
        el.planSubBar.append(b);
      }
    }
    if (activeSub) {
      planKey = `gym_${activeSub.id}`;
      sessions = activeSub.days;
      el.planLevelTag.textContent = activeSub.short.toUpperCase();
      if (el.planReqBox) el.planReqBox.textContent = `⚙️ ${activeSub.title} (${activeSub.freq}) · ${activeSub.scienceNote}`;
    } else {
      ensureGymCatalog().then(() => renderPlanView());
      el.planLevelTag.textContent = 'GYM MÁY';
      if (el.planReqBox) el.planReqBox.textContent = 'Đang nạp giáo án Gym theo máy offline...';
    }
  }

  if (el.difficultyBar) {
    el.difficultyBar.hidden = !showDiffBar;
    el.difficultyBar.innerHTML = '';
    if (showDiffBar) {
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
  }
  if (!planState.completed[planKey]) planState.completed[planKey] = {};
  const doneMap = planState.completed[planKey];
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
      planState.completed[planKey][d.id] = cb.checked;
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
    sub.textContent = d.gymSplitId ? 'Bấm Mở Gym để xem từng máy & ghi hiệp' : `Nhịp tim ${guide.zoneKey} (${guide.hrRange})`;
    bodyWrap.append(text, sub);
    li.append(cb, bodyWrap);
    if (d.gymSplitId) {
      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'chip-btn active plan-open-gym-btn';
      openBtn.textContent = d.equipFilter ? 'Mở máy →' : 'Mở Gym →';
      openBtn.addEventListener('click', async () => {
        await ensureGymCatalog();
        gymState = saveGymProgress({ ...gymState, programId: d.gymSplitId });
        gymMuscleFilterMode = 'all';
        gymEquipFilterMode = d.equipFilter || 'all';
        gymSearchQuery = '';
        if (el.inpGymSearch) el.inpGymSearch.value = '';
        selectedGymExId = null;
        showTab('gym');
      });
      li.append(openBtn);
    }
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
  if (!gymPhotoPlaying || currentTab !== 'gym') return;
  const intervalMs = Math.round(1350 / (gymPhotoSpeed || 1));
  gymPhotoTimer = setInterval(() => {
    applyGymPhotoFrame(gymPhotoFrame === 0 ? 1 : 0);
  }, intervalMs);
}

function stopGymPlayback() {
  stopGymPhotoLoop();
  if (gymTempoCoach.running) {
    gymTempoCoach.stop();
    if (el.btnGymTempo) {
      el.btnGymTempo.classList.remove('active');
      el.btnGymTempo.setAttribute('aria-pressed', 'false');
    }
  }
}

function syncGymStageControls() {
  if (el.btnGymPlay) {
    el.btnGymPlay.textContent = gymPhotoPlaying ? '⏸' : '▶';
    el.btnGymPlay.classList.toggle('active', gymPhotoPlaying);
    el.btnGymPlay.setAttribute('aria-pressed', String(gymPhotoPlaying));
  }
  if (el.btnGymSpeed) el.btnGymSpeed.textContent = `${gymPhotoSpeed}x`;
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
      if (nextDone) {
        startGymRestTimer(ex.restSec || 60);
        if (gymAutoNextEnabled && rows.every((r) => r && r.done)) {
          const pool = activeGymDisplayList.length ? activeGymDisplayList : (GYM_PPL_SPLITS.find((p) => p.id === gymState.programId) || GYM_PPL_SPLITS[0]).exercises;
          const curIdx = pool.findIndex((x) => x.id === ex.id);
          const nextEx = curIdx >= 0 ? pool[curIdx + 1] : null;
          if (nextEx) {
            selectedGymExId = nextEx.id;
            setTimeout(() => {
              renderGymView();
              el.statusNote.textContent = `Đã chuyển sang bài tiếp theo: ${nextEx.name}`;
            }, 350);
          }
        }
      }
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
  activeGymTempoStr = ex.tempo || '2-1-1';
  if (el.inpGymAutonext) el.inpGymAutonext.checked = gymAutoNextEnabled;
  if (el.gymStageTitle) el.gymStageTitle.textContent = ex.name;
  if (el.gymStageTempo) {
    const tempoRaw = ex.tempo || '2-1-1';
    const tempoTxt = /^\d/.test(tempoRaw) ? `Nhịp ${tempoRaw} (hạ-giữ-lên)` : `Kiểu: ${tempoRaw}`;
    el.gymStageTempo.textContent = `${tempoTxt} · ${ex.setsReps}`;
  }
  if (el.gymStageCue) el.gymStageCue.textContent = `💡 Form chuẩn: ${ex.cue}`;
  const eqMeta = gymCatalogCache?.getExerciseEquipmentMeta(ex);
  if (el.gymMachineSetup) {
    if (eqMeta?.machineSetup) {
      el.gymMachineSetup.hidden = false;
      el.gymMachineSetup.textContent = `${eqMeta.equipmentLabel} · Chỉnh máy: ${eqMeta.machineSetup}`;
    } else {
      el.gymMachineSetup.hidden = true;
    }
  }
  if (el.gymMachineAlt) {
    if (eqMeta?.altMachine) {
      el.gymMachineAlt.hidden = false;
      el.gymMachineAlt.textContent = `🔄 Đổi máy nếu đông: ${eqMeta.altMachine}`;
    } else {
      el.gymMachineAlt.hidden = true;
    }
  }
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
  if (currentTab === 'gym') startGymPhotoLoop();
  syncGymStageControls();
}

function renderGymView() {
  if (!el.gymExercises || !el.gymProgramBar) return;
  const isMachinesMode = gymState.programId === 'machines';
  const prog = isMachinesMode
    ? {
        id: 'machines',
        short: 'Kho máy (48)',
        name: 'Kho Máy Gym Đa Dạng (48 bài)',
        freq: '6 nhóm thiết bị: Máy khối · Cáp · Smith · Tạ đòn · Tạ đơn · Xà',
        splitWhy: 'Haugen et al. (2023) & Maeo (2021/2023): máy khối, cáp & tạ tự do tăng cơ tương đương khi đủ nỗ lực. Chọn máy sẵn có, an toàn gần thất bại & giữ lực căng đều.',
        exercises: gymCatalogCache?.GYM_MACHINE_LIBRARY || GYM_PPL_SPLITS[0].exercises,
      }
    : (GYM_PPL_SPLITS.find((p) => p.id === gymState.programId) || GYM_PPL_SPLITS[0]);

  el.gymProgramBar.innerHTML = '';
  const allTabs = [
    ...GYM_PPL_SPLITS,
    { id: 'machines', short: '🏋️ Kho máy (48)' },
  ];
  for (const p of allTabs) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = p.id === prog.id ? 'diff-chip active' : 'diff-chip';
    btn.textContent = p.short;
    btn.addEventListener('click', () => {
      gymState = saveGymProgress({ ...gymState, programId: p.id });
      selectedGymExId = null;
      gymMuscleFilterMode = 'all';
      gymEquipFilterMode = 'all';
      gymSearchQuery = '';
      if (el.inpGymSearch) el.inpGymSearch.value = '';
      if (p.id === 'machines') ensureGymCatalog().then(() => renderGymView());
      renderGymView();
    });
    el.gymProgramBar.append(btn);
  }
  if (el.gymMuscleFilter) {
    for (const btn of el.gymMuscleFilter.querySelectorAll('[data-muscle-filter]')) {
      btn.classList.toggle('active', btn.getAttribute('data-muscle-filter') === gymMuscleFilterMode);
    }
  }
  if (el.gymEquipFilter) {
    const eqFilters = gymCatalogCache?.EQUIPMENT_FILTERS || [];
    el.gymEquipFilter.hidden = eqFilters.length === 0;
    el.gymEquipFilter.innerHTML = '';
    for (const eq of eqFilters) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = eq.id === gymEquipFilterMode ? 'goal-chip active' : 'goal-chip';
      btn.textContent = eq.label;
      btn.addEventListener('click', () => {
        gymEquipFilterMode = eq.id;
        selectedGymExId = null;
        renderGymView();
      });
      el.gymEquipFilter.append(btn);
    }
  }
  const sessions = Math.max(0, Number(gymState.sessionsCount) || 0);
  el.gymNote.textContent = `${prog.name} (${prog.freq}) · Đã log ${sessions} buổi`;
  if (el.gymSplitScience) {
    el.gymSplitScience.textContent = `🔬 Vì sao chọn lịch này? ${prog.splitWhy}`;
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
  const filterOpts = { muscle: gymMuscleFilterMode, equipment: gymEquipFilterMode, query: gymSearchQuery };
  let filtered = gymCatalogCache
    ? gymCatalogCache.filterGymExercises(prog.exercises, filterOpts)
    : prog.exercises.filter((x) => matchesMuscleFilter(x, gymMuscleFilterMode));
  let fellBackToLibrary = false;
  if (!isMachinesMode && filtered.length === 0 && gymCatalogCache && (gymEquipFilterMode !== 'all' || gymSearchQuery.trim())) {
    filtered = gymCatalogCache.filterGymExercises(gymCatalogCache.GYM_MACHINE_LIBRARY, filterOpts);
    fellBackToLibrary = filtered.length > 0;
  }
  const listToShow = filtered.length > 0 ? filtered : prog.exercises;
  activeGymDisplayList = listToShow;
  if (el.gymCountBadge) {
    el.gymCountBadge.textContent = fellBackToLibrary
      ? `${listToShow.length} bài (Kho máy)`
      : `${listToShow.length} bài`;
  }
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
    const bucketId = fellBackToLibrary ? 'machines' : prog.id;
    if (!gymState.completed[bucketId]) gymState.completed[bucketId] = {};
    const checked = Boolean(gymState.completed[bucketId][ex.id]);
    const li = document.createElement('li');
    li.className = ex.id === selectedGymExId ? 'check-item gym-item selected' : 'check-item gym-item';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = checked;
    cb.addEventListener('click', (e) => e.stopPropagation());
    cb.addEventListener('change', () => {
      gymState.completed[bucketId][ex.id] = cb.checked;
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
    const eqMeta = gymCatalogCache?.getExerciseEquipmentMeta(ex);
    if (eqMeta?.equipmentLabel) {
      const badge = document.createElement('span');
      badge.className = 'gym-equip-badge';
      badge.textContent = eqMeta.equipmentLabel;
      cue.append(badge, document.createTextNode(`${ex.muscle}`));
    } else {
      cue.textContent = `${ex.muscle} — chạm để xem ảnh & ghi hiệp`;
    }
    body.append(main, cue);
    const thumb = document.createElement('img');
    thumb.className = 'gym-item-thumb';
    thumb.loading = 'lazy';
    thumb.decoding = 'async';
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
      playSafeCueTone(980, 0.25, 0.09);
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
  if (el.obInAppWarn) el.obInAppWarn.hidden = !isInAppBrowser();
  if (el.obCity) el.obCity.value = currentCityId;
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

  if (el.anReadinessScore) {
    const rd = computeTrainingReadiness({ runs, gymState, profile });
    el.anReadinessScore.textContent = String(rd.score);
    if (el.anReadinessBadge) {
      el.anReadinessBadge.textContent = rd.statusLabel;
      el.anReadinessBadge.className = `badge badge-${rd.grade === 'volt' ? 'volt' : rd.grade === 'ok' ? 'ok' : rd.grade === 'warn' ? 'warn' : 'danger'}`;
    }
    if (el.anRecoveryHours) el.anRecoveryHours.textContent = `${rd.recoveryHoursRemaining}h`;
    if (el.anConsistencyPct) el.anConsistencyPct.textContent = rd.consistencyPct !== null ? `${rd.consistencyPct}%` : '--';
    if (el.anReadinessAdvice) {
      el.anReadinessAdvice.className = `callout ${rd.grade === 'danger' ? 'danger' : rd.grade === 'warn' ? 'warn' : 'ok'}`;
      el.anReadinessAdvice.textContent = `${rd.readyAtLabel} · ${rd.advice}`;
    }
  }

  el.anCtl.textContent = ff.ctl.toFixed(1);
  el.anAtl.textContent = ff.atl.toFixed(1);
  el.anTsb.textContent = ff.tsb.toFixed(1);
  el.anAcwr.textContent = ff.acwr.toFixed(2);
  el.anStatusBanner.className = `callout ${ff.statusKey === 'ok' ? 'ok' : ff.statusKey === 'warn' ? 'warn' : ff.statusKey === 'danger' ? 'danger' : ''}`;
  el.anStatusBanner.innerHTML = `<strong>${ff.status}:</strong> ${ff.advice}`;
  el.anVdotBadge.textContent = `VDOT ${ff.bestVdot}`;

  if (el.anMuscleVolume) {
    const vols = computeWeeklyMuscleVolume(gymState, GYM_PPL_SPLITS, gymCatalogCache?.GYM_MACHINE_LIBRARY || []);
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

  // 16-week Activity Heatmap, Streaks & Eddington Number (v37)
  if (el.chartHeatmap) {
    const actStats = computeActivityStats(runs, Date.now(), 16);
    if (el.anActiveDays) el.anActiveDays.textContent = `${actStats.activeDays} ngày`;
    if (el.anStreakCur) el.anStreakCur.textContent = String(actStats.currentStreak);
    if (el.anStreakMax) el.anStreakMax.textContent = String(actStats.longestStreak);
    if (el.anEddington) el.anEddington.textContent = `${actStats.eddingtonKm} km`;
    drawActivityHeatmap(el.chartHeatmap, actStats, currentTheme);
  }

  // Run Comparison A vs B (v37)
  renderRunComparisonControls(runs);

  // Interactive Race Predictions -> Negative-Split Pacing Plan (v37)
  el.racePredictions.innerHTML = ff.predictions.map((p, idx) =>
    `<button type="button" class="pred-box interactive${selectedRacePredIdx === idx ? ' active' : ''}" data-pred-idx="${idx}"><strong>${p.timeStr}</strong><span>${p.label}</span></button>`
  ).join('');
  for (const btn of el.racePredictions.querySelectorAll('[data-pred-idx]')) {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-pred-idx'));
      selectedRacePredIdx = idx;
      const pred = ff.predictions[idx];
      if (!pred || !el.racePlanBox) return;
      for (const b of el.racePredictions.querySelectorAll('.pred-box')) b.classList.toggle('active', b === btn);
      const kmMap = [5, 10, 21.1, 42.2];
      const targetKm = pred.km || kmMap[idx] || 5;
      const finishSec = pred.sec || parseTimeToSec(pred.timeStr);
      const plan = buildRacePacingPlan({
        targetKm,
        finishSec,
        tempC: Number(el.inpTemp?.value) || 31,
        humidityPct: Number(el.inpHumidity?.value) || 78,
        weightKg: profile.weightKg || 65,
      });
      el.racePlanBox.hidden = false;
      el.racePlanBox.innerHTML = `
        <div class="card-head" style="margin-bottom:4px">
          <strong>Chiến lược ${targetKm} km · Đích ${plan.finishStr}</strong>
          <span class="badge badge-volt">TB ${plan.avgPaceStr}/km</span>
        </div>
        <div class="mini-help-note">Negative Split chuẩn thi đấu · ${plan.fuelSummary}</div>
        <div class="race-plan-list">
          ${plan.splits.map((s) => `<div class="race-plan-row"><strong>${s.label}</strong><span>${s.paceStr}/km</span><span>${s.cumTimeStr}</span><span style="color:var(--text-muted)">${s.cue}</span></div>`).join('')}
        </div>
      `;
    });
  }
}

function renderProgressPhotos() {
  if (!el.progressPhotoList || !el.selPhotoBefore || !el.selPhotoAfter) return;
  const photos = loadProgressPhotos();
  const prevB = el.selPhotoBefore.value;
  const prevA = el.selPhotoAfter.value;
  el.selPhotoBefore.innerHTML = '';
  el.selPhotoAfter.innerHTML = '';
  for (const p of photos) {
    const label = `${p.date} · ${p.weightKg}kg`;
    const o1 = document.createElement('option');
    o1.value = p.id;
    o1.textContent = label;
    const o2 = o1.cloneNode(true);
    el.selPhotoBefore.append(o1);
    el.selPhotoAfter.append(o2);
  }
  if (photos.length >= 2) {
    el.selPhotoBefore.value = photos.some((p) => p.id === prevB) ? prevB : photos[photos.length - 1].id;
    el.selPhotoAfter.value = photos.some((p) => p.id === prevA) ? prevA : photos[0].id;
  } else if (photos.length === 1) {
    el.selPhotoBefore.value = photos[0].id;
    el.selPhotoAfter.value = photos[0].id;
  }
  const updateCompareImgs = () => {
    if (!el.photoCompareWrap) return;
    if (!photos.length) {
      el.photoCompareWrap.hidden = true;
      return;
    }
    const b = photos.find((x) => x.id === el.selPhotoBefore.value) || photos[photos.length - 1];
    const a = photos.find((x) => x.id === el.selPhotoAfter.value) || photos[0];
    if (el.imgPhotoBefore) el.imgPhotoBefore.src = b.dataUrl;
    if (el.imgPhotoAfter) el.imgPhotoAfter.src = a.dataUrl;
    el.photoCompareWrap.hidden = false;
    const pct = Number(el.inpPhotoCompare?.value ?? 50);
    if (el.photoAfterClip) el.photoAfterClip.style.clipPath = `inset(0 0 0 ${pct}%)`;
  };
  el.selPhotoBefore.onchange = updateCompareImgs;
  el.selPhotoAfter.onchange = updateCompareImgs;
  updateCompareImgs();

  el.progressPhotoList.innerHTML = '';
  for (const p of photos) {
    const card = document.createElement('div');
    card.className = 'photo-thumb';
    const img = document.createElement('img');
    img.src = p.dataUrl;
    img.alt = p.date;
    const cap = document.createElement('span');
    cap.textContent = `${p.date.slice(5)} · ${p.weightKg}kg`;
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'photo-thumb-del';
    del.textContent = '×';
    del.title = 'Xóa ảnh này';
    del.addEventListener('click', () => {
      deleteProgressPhoto(p.id);
      renderProgressPhotos();
    });
    card.append(img, cap, del);
    el.progressPhotoList.append(card);
  }
}

function renderQuestsAndAchievements(runs, physiqueInfo) {
  const qRes = computeWeeklyQuests(runs, gymState);
  if (el.questsBonusBadge) {
    el.questsBonusBadge.textContent = `+${qRes.bonusScore} điểm thưởng (${qRes.doneCount}/${qRes.quests.length})`;
  }
  if (el.weeklyQuestsBox) {
    el.weeklyQuestsBox.innerHTML = qRes.quests.map((q) => `
      <div class="quest-row${q.done ? ' done' : ''}">
        <div class="quest-head">
          <span>${q.emoji} ${q.title}</span>
          <span>${q.done ? '✓ Xong' : `${q.current}/${q.target} ${q.unit}`} (+${q.rewardPts}đ)</span>
        </div>
        <div class="quest-track"><div class="quest-fill" style="width:${q.pct}%"></div></div>
      </div>
    `).join('');
  }
  const achRes = computeAchievements(runs, gymState, profile, physiqueInfo);
  if (el.achCount) el.achCount.textContent = `${achRes.unlockedCount}/${achRes.total}`;
  if (el.achievementsGrid) {
    el.achievementsGrid.innerHTML = achRes.list.map((a) => `
      <div class="ach-card${a.unlocked ? ' unlocked' : ''}">
        <span class="ach-ico">${a.emoji}</span>
        <div class="ach-body">
          <strong>${a.title}</strong>
          <small>${a.desc}</small>
        </div>
      </div>
    `).join('');
  }
  // Sync native Android Home Screen Widget (#18)
  if (hasNativeAndroidGps() && typeof window.MoeNativeGps.updateWidget === 'function') {
    try {
      const nextGym = gymState.programId === 'machines' ? 'Kho máy (48)' : (GYM_PPL_SPLITS.find((p) => p.id === gymState.programId)?.short || 'Gym PPL');
      window.MoeNativeGps.updateWidget(
        `${qRes.weekKm.toFixed(1)} km`,
        `${physiqueInfo.tier.emoji} ${physiqueInfo.tier.name}`,
        nextGym
      );
    } catch { /* ignore */ }
  }
  return qRes;
}

function showRankUpCelebration(tierObj) {
  if (!el.rankupOverlay || !tierObj) return;
  if (el.rankupBadgeSvg) el.rankupBadgeSvg.innerHTML = renderRankBadgeSvg(tierObj.tier);
  if (el.rankupTitle) el.rankupTitle.textContent = `${tierObj.emoji} ${tierObj.name} · Bậc ${tierObj.tier}/10`;
  if (el.rankupSub) el.rankupSub.textContent = `${tierObj.title} — Tiếp tục giữ phong độ nhé!`;
  el.rankupOverlay.hidden = false;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try { navigator.vibrate([100, 50, 120, 50, 200]); } catch { /* ignore */ }
  }
  playCountdownBeep(1046, 0.25);
}

function renderRankAndAccount(list = loadHistory()) {
  const physiqueInfo = computePhysiqueProfile({ runs: list, gymState, profile });
  lastRunCardContext = {
    rankBadgeText: `${physiqueInfo.tier.emoji} ${physiqueInfo.tier.name}`,
    gymSummary: `${physiqueInfo.gymSessions} buổi Gym · ${physiqueInfo.physiqueScore}đ`,
  };
  const rankCheck = checkRankUpTransition(physiqueInfo.tier.tier);
  if (rankCheck.rankedUp) {
    showRankUpCelebration(physiqueInfo.tier);
  }
  renderQuestsAndAchievements(list, physiqueInfo);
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
  let runs = loadHistory();
  // #19 Two-way Firestore sync: pull remote first & merge superset of runs + max gym sessions
  const pullRes = await pullAccountFromCloud();
  if (pullRes.ok && pullRes.data) {
    const cloudRuns = Array.isArray(pullRes.data.runs) ? pullRes.data.runs : [];
    const byId = new Map();
    for (const r of [...cloudRuns, ...runs]) {
      if (r && r.id) byId.set(r.id, r);
    }
    const merged = Array.from(byId.values()).sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0));
    if (merged.length > runs.length) {
      try { localStorage.setItem('moe_run_history_v1', JSON.stringify(merged)); } catch { /* ignore */ }
      runs = merged;
    }
    const cloudGym = pullRes.data.gymState;
    if (cloudGym && (Number(cloudGym.sessionsCount) || 0) > (Number(gymState.sessionsCount) || 0)) {
      gymState = saveGymProgress({
        ...gymState,
        sessionsCount: Number(cloudGym.sessionsCount) || 0,
      });
    }
  }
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
    } else if (res.status === 'firestore_disabled') {
      el.accStatusBox.className = 'callout ok';
      el.accStatusBox.textContent = 'Đã đăng nhập Google ✓ (Dữ liệu đang lưu cục bộ trên máy; bật Cloud Firestore để đồng bộ chéo thiết bị.)';
    } else if (res.status === 'local_only') {
      el.accStatusBox.className = 'callout';
      el.accStatusBox.textContent = 'Đang dùng tài khoản lưu trên máy. Bấm Đăng nhập Google để liên kết tài khoản.';
    } else if (res.status !== 'no_account') {
      el.accStatusBox.className = 'callout warn';
      el.accStatusBox.textContent = `Chưa đồng bộ được (${res.status}${res.code ? ` ${res.code}` : ''}) — dữ liệu vẫn an toàn trên máy.`;
    }
  }
  return res;
}

async function openAccountDialog() {
  const runs = loadHistory();
  const physiqueInfo = renderRankAndAccount(runs);
  const acc = loadAccount();
  const inApp = isInAppBrowser();
  if (el.accInAppWarn) el.accInAppWarn.hidden = !inApp;
  if (el.btnCopyAppLink) el.btnCopyAppLink.hidden = !inApp;

  if (acc) {
    const provLabel = acc.provider === 'google' ? 'Google' : 'Nội bộ offline';
    el.accStatusBox.className = 'callout ok';
    el.accStatusBox.textContent = `${physiqueInfo.tier.emoji} ${acc.displayName}${acc.email ? ` (${acc.email})` : ''} · ${provLabel} · ${physiqueInfo.tier.name} (${physiqueInfo.physiqueScore}đ)`;
    el.btnSyncNow.hidden = false;
    el.btnSignOut.hidden = false;
    el.accLocalForm.hidden = true;
  } else {
    el.accStatusBox.className = 'callout';
    el.accStatusBox.textContent = 'Chưa đăng nhập. Vui lòng đăng nhập bằng tài khoản Google để đồng bộ dữ liệu.';
    el.btnSyncNow.hidden = true;
    el.btnSignOut.hidden = true;
    if (el.accLocalForm) el.accLocalForm.hidden = true;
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
  renderSegmentsCard(list);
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
      activeReviewRun = r;
      map.setReviewRoute(r.points || []);
      el.reviewBannerText.textContent = `${formatDistance(r.distanceM)} km · ${r.caloriesGross || 0} kcal`;
      if (el.btnReplayRoute) el.btnReplayRoute.hidden = !(r.points?.length >= 2);
      el.reviewBanner.hidden = false;
      showTab('run');
    });

    const btnDetail = document.createElement('button');
    btnDetail.type = 'button';
    btnDetail.className = 'chip-btn active';
    btnDetail.textContent = 'Chi tiết';
    btnDetail.title = 'Biểu đồ tốc độ/cao độ, split từng km, 5 vùng VDOT & kiểm toán GPS';
    btnDetail.addEventListener('click', () => openRunDetail(r));

    const btnSnap = !r.demo && Array.isArray(r.points) && r.points.length >= 2
      ? document.createElement('button')
      : null;
    if (btnSnap) {
      btnSnap.type = 'button';
      btnSnap.className = 'chip-btn';
      btnSnap.textContent = r.roadMatched ? 'Khớp ✓' : 'Khớp đường';
      btnSnap.title = 'Tái tạo lại đường cong theo phố thực (A* Offline) & cập nhật km';
      btnSnap.addEventListener('click', async () => {
        btnSnap.disabled = true;
        btnSnap.textContent = 'Đang khớp...';
        try {
          const detected = detectCityForLatLng(r.points[0][0], r.points[0][1]) || currentCityId;
          const router = await ensureRouterForCity(detected);
          if (!router || !router.ready) {
            el.histImportNote.className = 'callout warn';
            el.histImportNote.textContent = 'Chưa nạp được đồ thị đường phố offline để khớp.';
            el.histImportNote.hidden = false;
            return;
          }
          const res = snapTrackGapsToRoads(r.points, router);
          if (res.changed) {
            const elapsedSec = Math.max(1, (r.durationMs || 0) / 1000);
            const newDistM = Math.round(res.newDistanceM * 10) / 10;
            const avgSpeedKmh = (newDistM / 1000) / (elapsedSec / 3600);
            const avgPaceSec = newDistM >= 10 ? Math.round(elapsedSec / (newDistM / 1000)) : 0;
            const cal = calculateCalories({
              weightKg: profile.weightKg,
              heightCm: profile.heightCm,
              age: profile.age,
              sex: profile.sex,
              distanceKm: newDistM / 1000,
              speedKmh: Math.max(3.0, avgSpeedKmh || 8.0),
            });
            const rTSS = calculateRunTSS({
              durationMs: r.durationMs,
              distanceM: newDistM,
              thresholdSpeedKmh: profile.thresholdSpeedKmh || 11.5,
            });
            const updated = {
              ...r,
              distanceM: newDistM,
              avgSpeedKmh: Math.round(avgSpeedKmh * 100) / 100,
              avgPaceSec,
              caloriesGross: cal.grossKcal,
              caloriesNet: cal.netKcal,
              rTSS,
              points: res.points,
              roadMatched: true,
              snappedGaps: res.gapsMatched,
              precisionPct: res.precisionAfter.scorePct,
              precisionLabel: res.precisionAfter.label,
            };
            updateRun(updated);
            renderHistory();
            map.setReviewRoute(updated.points);
            el.reviewBannerText.textContent = `${formatDistance(updated.distanceM)} km · Độ chính xác ~${updated.precisionPct}%`;
            el.reviewBanner.hidden = false;
            el.histImportNote.className = 'callout ok';
            const outlierTxt = res.outliersRemoved > 0 ? `, lọc ${res.outliersRemoved} gai GPS` : '';
            el.histImportNote.textContent = `🛣️ Đã khớp ${res.gapsMatched} đoạn A*${outlierTxt}: ${formatDistance(r.distanceM)} km → ${formatDistance(updated.distanceM)} km (Độ chính xác ~${updated.precisionPct}%)!`;
            el.histImportNote.hidden = false;
          } else {
            el.histImportNote.className = 'callout';
            el.histImportNote.textContent = 'Đường chạy này đã khớp sát đường phố thực, không có đoạn thẳng bị cắt.';
            el.histImportNote.hidden = false;
          }
        } catch (err) {
          el.histImportNote.className = 'callout danger';
          el.histImportNote.textContent = `Lỗi khớp đường: ${err?.message || 'không xác định'}`;
          el.histImportNote.hidden = false;
        } finally {
          btnSnap.disabled = false;
          btnSnap.textContent = r.roadMatched ? 'Khớp ✓' : 'Khớp đường';
        }
      });
    }

    const btnGpx = document.createElement('button');
    btnGpx.type = 'button';
    btnGpx.className = 'chip-btn';
    btnGpx.textContent = 'GPX';
    btnGpx.disabled = !r.points || r.points.length === 0;
    btnGpx.addEventListener('click', () => downloadGpx(r));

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

    const btnSticker = document.createElement('button');
    btnSticker.type = 'button';
    btnSticker.className = 'chip-btn';
    btnSticker.textContent = 'Sticker';
    btnSticker.title = 'Xuất sticker trong suốt PNG chèn lên ảnh/Story';
    btnSticker.addEventListener('click', async () => {
      const res = await shareOrDownloadRunCard(r, {
        transparent: true,
        rankBadgeText: lastRunCardContext.rankBadgeText,
        gymSummary: lastRunCardContext.gymSummary,
      });
      if (res.ok && res.mode !== 'cancelled') {
        el.histImportNote.className = 'callout ok';
        el.histImportNote.textContent = res.mode === 'share'
          ? 'Đã mở chia sẻ Sticker trong suốt PNG.'
          : 'Đã lưu Sticker trong suốt PNG để chèn lên Story/ảnh.';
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

    if (btnSnap) actions.append(btnDetail, btnView, btnSnap, btnCard, btnSticker, btnGpx, btnDel);
    else actions.append(btnDetail, btnView, btnCard, btnSticker, btnGpx, btnDel);
    li.append(head, stats);
    if (r.rpe || r.elevationGainM > 0 || (!r.demo && Array.isArray(r.points) && r.points.length >= 2)) {
      const meta = document.createElement('div');
      meta.className = 'hist-meta-tags';
      const parts = [];
      if (!r.demo && Array.isArray(r.points) && r.points.length >= 2) {
        const prec = r.precisionLabel
          ? { label: r.precisionLabel }
          : evaluateTrackPrecision(r.points, { avgAccuracyM: r.avgAccuracyM, snappedGaps: r.snappedGaps || 0 });
        parts.push(r.avgAccuracyM ? `${prec.label} · TB ±${r.avgAccuracyM}m` : prec.label);
      }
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
  gymPhotoPlaying = !gymPhotoPlaying;
  if (gymPhotoPlaying) startGymPhotoLoop();
  else stopGymPhotoLoop();
  syncGymStageControls();
});

el.btnGymSpeed?.addEventListener('click', () => {
  const speeds = [0.75, 1, 1.25];
  gymPhotoSpeed = speeds[(speeds.indexOf(gymPhotoSpeed) + 1) % speeds.length];
  if (gymPhotoPlaying) startGymPhotoLoop();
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
  hapticTap(14);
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
  mapColorModeIdx = (mapColorModeIdx + 1) % MAP_COLOR_MODES.length;
  map.setColorMode(MAP_COLOR_MODES[mapColorModeIdx]);
  updateHeatmapLegend();
});

el.btnRoutePlan?.addEventListener('click', () => {
  routePlanMode = !routePlanMode;
  updateRoutePlanUi();
  el.statusNote.textContent = routePlanMode
    ? 'Chế độ vẽ cung bật — chạm bản đồ để chọn điểm A → B!'
    : 'Đã tắt chế độ chạm chấm điểm bản đồ.';
});
el.btnRpUndo?.addEventListener('click', () => {
  if (!plannedWaypoints.length) return;
  plannedWaypoints.pop();
  rebuildPlannedRoute();
});
el.btnRpLoop?.addEventListener('click', () => {
  if (plannedWaypoints.length < 2) return;
  plannedWaypoints.push([plannedWaypoints[0][0], plannedWaypoints[0][1]]);
  rebuildPlannedRoute();
});
el.btnRpGpx?.addEventListener('click', () => downloadPlannedGpx());
el.btnRpGuide?.addEventListener('click', () => {
  if (!plannedRouteObj || !(plannedRouteObj.pathPts?.length >= 2)) return;
  activeNavRoute = plannedRouteObj;
  lastNavVoiceKey = '';
  routePlanMode = false;
  updateRoutePlanUi();
  renderTelemetry(tracker.getSnapshot());
  el.statusNote.textContent = `Đã khóa cung dẫn đường ${formatDistance(activeNavRoute.distanceM)} km — bấm BẮT ĐẦU để nhận chỉ đường!`;
});
el.btnRpClear?.addEventListener('click', () => {
  clearPlannedAndNav();
  el.statusNote.textContent = 'Đã xóa cung tự vẽ.';
});
el.btnNavStop?.addEventListener('click', () => {
  clearPlannedAndNav();
  el.statusNote.textContent = 'Đã tắt dẫn đường.';
});

el.selPresetRoute?.addEventListener('change', () => {
  const id = el.selPresetRoute.value;
  if (!id) {
    map.setGuideRoute(null);
    activeNavRoute = null;
    map.setPlannedRoute(null);
    if (el.navCueBar) el.navCueBar.hidden = true;
    return;
  }
  const route = getPresetRoutesForCity(currentCityId).find((r) => r.id === id);
  if (route) {
    if (activeRouter && activeRouter.ready) {
      const snapped = buildPlannedStreetRoute(route.waypoints, activeRouter, profile);
      activeNavRoute = snapped;
      lastNavVoiceKey = '';
      map.setGuideRoute(null);
      map.setPlannedRoute(snapped);
      map.fitLatLngs(snapped.pathPts);
      renderTelemetry(tracker.getSnapshot());
      el.statusNote.textContent = `Cung gợi ý bám phố A*: ${route.label} (${formatDistance(snapped.distanceM)} km)`;
    } else {
      map.setGuideRoute(route);
      el.statusNote.textContent = `Cung gợi ý: ${route.label}`;
    }
  }
});

function setGpsHelpStatus(msg, kind = '') {
  if (!el.gpsHelpStatus) return;
  el.gpsHelpStatus.textContent = msg;
  el.gpsHelpStatus.className = kind ? `callout ${kind}` : 'callout';
}

function requestGpsPermissionAndLock({ openHelpOnFail = true } = {}) {
  if (tracker.state === 'idle') {
    if (tracker.treadmillMode) {
      tracker.setTreadmillMode(false);
      treadmillPedometer.stop();
    }
    if (tracker.demoMode) {
      tracker.setDemoMode(false);
    }
  }
  const waitMsg = 'Đang xin quyền & dò tín hiệu GPS vệ tinh...';
  el.statusNote.textContent = waitMsg;
  setGpsHelpStatus(waitMsg, '');

  if (hasNativeAndroidGps()) {
    try { window.MoeNativeGps.requestPermissions?.(); } catch { /* ignore */ }
    tracker.restartGpsWatch(true);
    setGpsHelpStatus('Đã gọi quyền GPS vệ tinh trên App Android — hãy ra ngoài trời 5–15 giây để bắt sóng.', 'ok');
    if (openHelpOnFail && el.dlgGpsHelp && !el.dlgGpsHelp.open) el.dlgGpsHelp.showModal();
    return;
  }

  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    const errMsg = 'Trình duyệt này không hỗ trợ GPS. Hãy mở bằng Safari (iPhone) hoặc Chrome (Android).';
    el.statusNote.textContent = errMsg;
    setGpsHelpStatus(errMsg, 'danger');
    if (openHelpOnFail && el.dlgGpsHelp && !el.dlgGpsHelp.open) el.dlgGpsHelp.showModal();
    return;
  }

  if (openHelpOnFail && el.dlgGpsHelp && !el.dlgGpsHelp.open) {
    // Only pre-open help modal if GPS is already known blocked; otherwise trigger native prompt directly
    if (tracker.gpsError && /quyền/i.test(tracker.gpsError)) {
      el.dlgGpsHelp.showModal();
    }
  }

  const onGpsGotPosition = (pos) => {
    tracker.handleRawPosition(pos);
    tracker.restartGpsWatch(true);
    const lat = pos?.coords?.latitude;
    const lng = pos?.coords?.longitude;
    const acc = Math.round(pos?.coords?.accuracy || 0);
    const detected = Number.isFinite(lat) && Number.isFinite(lng) ? detectCityForLatLng(lat, lng) : null;
    if (detected && detected !== currentCityId) {
      autoDetectedCityOnce = true;
      loadOfflineCity(detected);
    }
    map.setFollowGps(true);
    el.btnGpsCenter?.classList.add('following');
    const okMsg = detected
      ? `✅ Đã nhận GPS (±${acc}m) tại ${CITIES[detected]?.name || 'TP. Nha Trang'}!`
      : `✅ Đã nhận GPS (±${acc}m · ${Number(lat).toFixed(4)}, ${Number(lng).toFixed(4)}) — ngoài bản đồ NT/BMT nhưng vẫn đo km & thời gian bình thường!`;
    el.statusNote.textContent = okMsg;
    setGpsHelpStatus(okMsg, acc <= 50 ? 'ok' : 'warn');
    if (el.gpsDebugCoords && Number.isFinite(lat) && Number.isFinite(lng)) {
      el.gpsDebugCoords.textContent = `Tọa độ: ${lat.toFixed(5)}, ${lng.toFixed(5)} · Sai số ±${acc}m`;
    }
    if (el.dlgGpsHelp?.open && acc <= 50) {
      setTimeout(() => {
        try { if (el.dlgGpsHelp.open) el.dlgGpsHelp.close(); } catch { /* ignore */ }
      }, 700);
    }
  };

  const onFinalErr = (err) => {
    tracker.handleGpsError(err);
    const inAppHint = isInAppBrowser() ? ' (Đang mở trong Zalo/App — hãy mở link bằng Safari!)' : '';
    let msg = `📡 Chưa bắt được vệ tinh — hãy ra ngoài trời thoáng và thử bấm lại.${inAppHint}`;
    let kind = 'warn';
    if (err?.code === 1) {
      msg = `⛔ Trang web đang bị chặn quyền vị trí. Trên Safari: bấm aA (hoặc biểu tượng bên trái thanh địa chỉ) → Cài đặt trang web → Vị trí → Cho phép, rồi tải lại trang.${inAppHint}`;
      kind = 'danger';
    } else if (err?.code === 2) {
      msg = `📡 Chưa thấy tín hiệu định vị (có thể đang tắt Dịch vụ định vị trên máy). Làm theo hướng dẫn bên dưới.${inAppHint}`;
      kind = 'warn';
    }
    setGpsHelpStatus(msg, kind);
    if (openHelpOnFail && el.dlgGpsHelp && !el.dlgGpsHelp.open) el.dlgGpsHelp.showModal();
  };

  const onStage1Err = (err) => {
    if (err?.code === 2 || err?.code === 3) {
      setGpsHelpStatus('Đang thử bắt định vị nhanh (trong nhà / gần cửa sổ)...', '');
      navigator.geolocation.getCurrentPosition(
        onGpsGotPosition,
        onFinalErr,
        { enableHighAccuracy: false, maximumAge: 60000, timeout: 10000 }
      );
      return;
    }
    onFinalErr(err);
  };

  navigator.geolocation.getCurrentPosition(
    onGpsGotPosition,
    onStage1Err,
    { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
  );
}

el.btnEnableGps?.addEventListener('click', () => requestGpsPermissionAndLock({ openHelpOnFail: true }));
el.gpsBadge?.addEventListener('click', () => requestGpsPermissionAndLock({ openHelpOnFail: true }));
el.gpsBadge?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    requestGpsPermissionAndLock({ openHelpOnFail: true });
  }
});
el.btnGpsRequestNow?.addEventListener('click', () => requestGpsPermissionAndLock({ openHelpOnFail: false }));
if (el.btnAndroidBattery) {
  el.btnAndroidBattery.hidden = !hasNativeAndroidGps();
  el.btnAndroidBattery.addEventListener('click', () => {
    try {
      window.MoeNativeGps?.requestBatteryUnrestricted?.();
      setGpsHelpStatus('Đã mở cài đặt Pin Android — hãy chọn "Không hạn chế" cho Moe Run để khóa máy vẫn ghi đủ từng khúc cua!', 'ok');
    } catch { /* ignore */ }
  });
}

el.btnMoreTools?.addEventListener('click', () => {
  if (!el.runExtraTools) return;
  const nextOpen = el.runExtraTools.hidden;
  el.runExtraTools.hidden = !nextOpen;
  el.btnMoreTools.classList.toggle('active', nextOpen);
  el.btnMoreTools.setAttribute('aria-expanded', String(nextOpen));
});

el.btnTreadmill?.addEventListener('click', async () => {
  const next = !tracker.treadmillMode;
  tracker.setTreadmillMode(next);
  if (next) {
    clearPlannedAndNav();
    liveSegmentState = null;
    if (el.segmentLiveBar) el.segmentLiveBar.hidden = true;
    map.stopReplay();
    const ok = await treadmillPedometer.start();
    el.statusNote.textContent = ok
      ? 'Máy chạy: đã bật cảm biến bước chân (bấm BẮT ĐẦU)'
      : 'Máy chạy: cảm biến chưa sẵn sàng — dùng nút +1 bước khi chạy';
  } else {
    treadmillPedometer.stop();
  }
});

el.btnTreadmillStep?.addEventListener('click', () => {
  if (tracker.treadmillMode && tracker.state === 'running') {
    tracker.ingestTreadmillStep(Date.now(), profile.heightCm);
  }
});

el.btnBleHr?.addEventListener('click', async () => {
  if (bleHrMonitor.connected) {
    bleHrMonitor.disconnect();
    el.statusNote.textContent = 'Đã ngắt cảm biến nhịp tim Bluetooth';
    return;
  }
  try {
    await bleHrMonitor.connect();
    el.statusNote.textContent = 'Đã kết nối cảm biến nhịp tim Bluetooth LE ✓';
  } catch (err) {
    el.statusNote.textContent = err?.message || 'Chưa kết nối được Bluetooth HR';
  }
});

el.btnGymTempo?.addEventListener('click', () => {
  if (gymTempoCoach.running) {
    gymTempoCoach.stop();
    el.btnGymTempo.classList.remove('active');
    el.btnGymTempo.setAttribute('aria-pressed', 'false');
  } else {
    gymTempoCoach.start(activeGymTempoStr);
    el.btnGymTempo.classList.add('active');
    el.btnGymTempo.setAttribute('aria-pressed', 'true');
  }
});

el.inpGymAutonext?.addEventListener('change', () => {
  gymAutoNextEnabled = Boolean(el.inpGymAutonext.checked);
  try { localStorage.setItem('moe_run_gym_autonext_v1', gymAutoNextEnabled ? '1' : '0'); } catch { /* ignore */ }
});

el.inpProgressPhoto?.addEventListener('change', async () => {
  const file = el.inpProgressPhoto.files?.[0];
  el.inpProgressPhoto.value = '';
  if (!file) return;
  try {
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxW = 480;
          const scale = img.width > maxW ? maxW / img.width : 1;
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.width * scale));
          c.height = Math.max(1, Math.round(img.height * scale));
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/jpeg', 0.72));
        };
        img.onerror = () => reject(new Error('Không đọc được ảnh'));
        img.src = String(reader.result || '');
      };
      reader.onerror = () => reject(new Error('Không mở được file ảnh'));
      reader.readAsDataURL(file);
    });
    const hM = (Number(profile.heightCm) || 170) / 100;
    const bmi = Math.round(((Number(profile.weightKg) || 65) / (hM * hM)) * 10) / 10;
    saveProgressPhoto({ dataUrl, weightKg: profile.weightKg, heightCm: profile.heightCm, bmi });
    renderProgressPhotos();
    el.statusNote.textContent = 'Đã lưu ảnh tiến độ riêng tư trên máy ✓';
  } catch (err) {
    el.statusNote.textContent = err?.message || 'Lỗi lưu ảnh tiến độ';
  }
});

el.inpPhotoCompare?.addEventListener('input', () => {
  if (el.photoAfterClip) {
    el.photoAfterClip.style.clipPath = `inset(0 0 0 ${Number(el.inpPhotoCompare.value)}%)`;
  }
});

el.btnRankupClose?.addEventListener('click', () => {
  if (el.rankupOverlay) el.rankupOverlay.hidden = true;
});

function refreshSosPreview() {
  if (!el.sosPreview) return;
  const info = buildSosSmsUri(el.inpSosPhone?.value || '', tracker.lastPosition, CITIES[currentCityId]?.name || 'TP. Nha Trang');
  el.sosPreview.textContent = `Nội dung SMS: "${info.body}"`;
}

el.btnSos?.addEventListener('click', () => {
  const c = loadSosContact();
  if (el.inpSosName) el.inpSosName.value = c.name;
  if (el.inpSosPhone) el.inpSosPhone.value = c.phone;
  refreshSosPreview();
  if (el.dlgSos && !el.dlgSos.open) el.dlgSos.showModal();
});

el.inpSosPhone?.addEventListener('input', refreshSosPreview);

el.btnSosSave?.addEventListener('click', () => {
  const saved = saveSosContact({ name: el.inpSosName?.value || '', phone: el.inpSosPhone?.value || '' });
  if (el.inpSosPhone) el.inpSosPhone.value = saved.phone;
  refreshSosPreview();
  el.statusNote.textContent = saved.phone ? `Đã lưu liên hệ SOS: ${saved.name || saved.phone}` : 'Chưa nhập số điện thoại SOS';
});

el.btnSosSend?.addEventListener('click', () => {
  const saved = saveSosContact({ name: el.inpSosName?.value || '', phone: el.inpSosPhone?.value || '' });
  const info = buildSosSmsUri(saved.phone, tracker.lastPosition, CITIES[currentCityId]?.name || 'TP. Nha Trang');
  if (hasNativeAndroidGps() && typeof window.MoeNativeGps.sendSosSms === 'function') {
    window.MoeNativeGps.sendSosSms(info.phone, info.body);
  } else {
    const a = document.createElement('a');
    a.href = info.uri;
    a.click();
  }
  el.dlgSos?.close();
});

window.__MOE_UPDATE_RESULT = (rawJson) => {
  if (!el.apkUpdateStatus) return;
  try {
    const d = typeof rawJson === 'string' ? JSON.parse(rawJson) : rawJson;
    if (!d.ok) {
      el.apkUpdateStatus.textContent = `⚠️ ${d.error || 'Chưa kiểm tra được bản cập nhật'}`;
      return;
    }
    if (d.hasUpdate && d.url) {
      el.apkUpdateStatus.innerHTML = `🚀 Có bản mới: <strong>${d.name}</strong> (hiện tại v${d.currentVersion}) `;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip-btn active';
      btn.textContent = 'Tải APK';
      btn.addEventListener('click', () => window.MoeNativeGps?.openApkDownload?.(d.url));
      el.apkUpdateStatus.append(btn);
    } else {
      el.apkUpdateStatus.textContent = `✅ Đang dùng bản APK mới nhất (v${d.currentVersion})`;
    }
  } catch {
    el.apkUpdateStatus.textContent = '⚠️ Không đọc được phản hồi cập nhật';
  }
};

el.btnCheckApkUpdate?.addEventListener('click', () => {
  if (!el.apkUpdateStatus) return;
  if (hasNativeAndroidGps() && typeof window.MoeNativeGps.checkUpdate === 'function') {
    el.apkUpdateStatus.textContent = 'Đang kiểm tra bản APK mới từ GitHub...';
    window.MoeNativeGps.checkUpdate();
  } else {
    el.apkUpdateStatus.textContent = 'Đang dùng bản Web (tự cập nhật). Bản APK Android tải tại: github.com/nganhuu590-png/moe-run/releases/latest';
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
  playSafeCueTone(freq, dur, 0.08);
}

function startRunImmediate() {
  cancelCountdown();
  routePlanMode = false;
  updateRoutePlanUi();
  map.stopReplay();
  activeReviewRun = null;
  if (el.btnReplayRoute) el.btnReplayRoute.hidden = true;
  el.reviewBanner.hidden = true;
  map.clearOverlays({ keepPlanned: Boolean(activeNavRoute) });
  if (keepAliveEnabled) keepAlive.start();
  tracker.start();
  if (tracker.demoMode || tracker.lastPosition) {
    map.setFollowGps(true);
    el.btnGpsCenter.classList.add('following');
  }
  if (!tracker.demoMode && !tracker.treadmillMode && !hasNativeAndroidGps()) {
    el.statusNote.textContent = 'Đang chạy GPS · Bấm 🔒 Bỏ túi OLED thay nút nguồn để ghi đủ từng khúc cua!';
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
  hapticTap(14);
  startCountdownThenRun();
});
el.btnPause.addEventListener('click', () => {
  hapticTap(10);
  keepAlive.stop();
  tracker.pause();
  maybeCheckpointRun(tracker.getSnapshot(), true);
});
el.btnResume.addEventListener('click', () => {
  hapticTap(10);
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
    if (activeRouter?.ready && !tracker.demoMode && !tracker.treadmillMode) {
      tracker.repairUnmatchedGaps(activeRouter);
    }
    const record = tracker.stop();
    clearActiveRun();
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
  if (tracker.lastPosition && Number.isFinite(tracker.lastPosition.lat) && Number.isFinite(tracker.lastPosition.lng)) {
    const p = tracker.lastPosition;
    const detected = detectCityForLatLng(p.lat, p.lng);
    map.setGps(p);
    map.setFollowGps(true);
    if (detected) {
      el.btnGpsCenter.classList.add('following');
      el.statusNote.textContent = `Đã về GPS (±${Math.round(tracker.gpsAccuracy || 0)}m) tại ${CITIES[detected]?.shortName || 'NT'}`;
    } else {
      el.statusNote.textContent = `Đã nhận GPS (${p.lat.toFixed(4)}, ${p.lng.toFixed(4)} ±${Math.round(tracker.gpsAccuracy || 0)}m) — ngoài bản đồ NT/BMT nhưng vẫn đo km bình thường!`;
    }
  } else {
    requestGpsPermissionAndLock({ openHelpOnFail: true });
  }
});
el.btnCloseReview.addEventListener('click', () => {
  map.stopReplay();
  activeReviewRun = null;
  if (el.btnReplayRoute) el.btnReplayRoute.hidden = true;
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
    if (keepAliveEnabled && !musicSafeEnabled && tracker.state === 'running') keepAlive.start();
  });
}

const toggleMusicSafe = (nextVal) => {
  musicSafeEnabled = saveMusicSafe(nextVal);
  applyMusicSafeUi();
  if (el.statusNote) {
    el.statusNote.textContent = musicSafeEnabled
      ? '🎵 Đã bật Giữ nhạc to — Spotify/YouTube/Apple Music phát chuẩn 100%'
      : '🔔 Đã bật âm báo/giọng nói km (có thể làm nhỏ nhạc tạm thời)';
  }
};
el.btnMusicSafe?.addEventListener('click', () => toggleMusicSafe(!musicSafeEnabled));
el.inpMusicSafe?.addEventListener('change', () => toggleMusicSafe(Boolean(el.inpMusicSafe.checked)));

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
window.addEventListener('beforeunload', flushActiveRun);
window.addEventListener('pageshow', () => {
  if (tracker.state === 'running') tracker.onWakeFromBackground();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    flushActiveRun();
    stopGymPlayback();
  } else if (document.visibilityState === 'visible') {
    if (tracker.state === 'running') {
      tracker.onWakeFromBackground();
      setTimeout(() => {
        if (tracker.state === 'running' && activeRouter?.ready) {
          tracker.repairUnmatchedGaps(activeRouter);
        }
      }, 1800);
    }
    if (currentTab === 'gym') {
      startGymPhotoLoop();
    }
    maybeRecheckAccessOnline();
  }
});

el.btnSeedDemo.addEventListener('click', () => {
  seedDemoHistory(profile);
  renderAnalytics();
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

el.inpGymSearch?.addEventListener('input', () => {
  gymSearchQuery = el.inpGymSearch.value || '';
  selectedGymExId = null;
  if (!gymCatalogCache) {
    ensureGymCatalog().then(() => renderGymView());
    return;
  }
  renderGymView();
});

el.btnObGoogle?.addEventListener('click', async () => {
  try {
    if (el.obGoogleStatus) el.obGoogleStatus.textContent = 'Đang mở đăng nhập Google...';
    const res = await signInWithGoogleFirebase();
    if (res?.redirecting) {
      if (el.obGoogleStatus) el.obGoogleStatus.textContent = 'Đang chuyển sang trang đăng nhập Google...';
      return;
    }
    if (res && el.obName) el.obName.value = res.displayName || '';
    if (el.obGoogleStatus) {
      el.obGoogleStatus.textContent = `✅ Đã đăng nhập Google: ${res.displayName}${res.email ? ` (${res.email})` : ''}`;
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

el.btnCopyAppLink?.addEventListener('click', async () => {
  const url = (typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null')
    ? window.location.origin
    : '';
  try {
    if (url) await navigator.clipboard?.writeText(url);
    el.btnCopyAppLink.textContent = 'Đã chép ✓';
  } catch {
    el.accStatusBox.className = 'callout warn';
    el.accStatusBox.textContent = `Hãy mở link bằng Safari / Chrome: ${url || 'nganmoerun.web.app'}`;
  }
});

el.btnGoogleLogin?.addEventListener('click', async () => {
  try {
    el.accStatusBox.className = 'callout';
    el.accStatusBox.textContent = 'Đang mở đăng nhập Google...';
    const res = await signInWithGoogleFirebase();
    if (res?.redirecting) {
      el.accStatusBox.textContent = 'Đang chuyển sang trang đăng nhập Google...';
      return;
    }
    markPendingSync();
    await triggerAutoSync({ silent: false });
    openAccountDialog();
  } catch (err) {
    el.accStatusBox.className = 'callout warn';
    el.accStatusBox.textContent = err.message || 'Không thể đăng nhập Google';
  }
});

el.btnSyncNow?.addEventListener('click', () => triggerAutoSync({ silent: false }));

el.btnSignOut?.addEventListener('click', async () => {
  await signOutGoogleFirebase();
  if (el.dlgAccount?.open) el.dlgAccount.close();
  applyAuthGateUi({ status: 'signed_out', role: 'member' });
});

// --- v29: High-Security Google Approval Gate ---
const appShellEl = document.querySelector('.app-shell');
let accessState = { status: 'checking', role: 'member', note: '', offline: false };
let pendingPollTimer = null;
let lastOnlineCheckMs = 0;

function stopPendingPoll() {
  if (pendingPollTimer !== null) {
    clearInterval(pendingPollTimer);
    pendingPollTimer = null;
  }
}

function startPendingPoll() {
  stopPendingPoll();
  pendingPollTimer = setInterval(() => {
    if (accessState.status === 'pending' && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
      enforceAccessGate({ silent: true });
    }
  }, 6_000);
}

function closeAllOpenDialogs() {
  for (const dlg of [el.dlgStop, el.dlgClear, el.dlgInstall, el.dlgAccount, el.dlgOnboarding, el.dlgSos, el.dlgGpsHelp, el.dlgProofLab, el.dlgRunDetail]) {
    if (dlg?.open) try { dlg.close('cancel'); } catch { /* ignore */ }
  }
}

function applyAuthGateUi(nextState = {}) {
  const wasApproved = accessState.status === 'approved';
  accessState = { ...accessState, ...nextState };
  const acc = loadAccount();
  const isApproved = accessState.status === 'approved';
  const isAdm = isApproved && (accessState.role === 'admin' || isAdminEmail(acc?.email));
  const inApp = isInAppBrowser();

  if (el.btnAdminPortal) el.btnAdminPortal.hidden = !isAdm;
  if (el.btnAccAdminLink) el.btnAccAdminLink.hidden = !isAdm;
  if (el.gateInAppWarn) el.gateInAppWarn.hidden = isApproved || !inApp;

  if (isApproved) {
    stopPendingPoll();
    if (el.authGateOverlay) el.authGateOverlay.hidden = true;
    if (appShellEl) appShellEl.removeAttribute('inert');
    if (el.gateError) el.gateError.hidden = true;
    if (!wasApproved) {
      renderRankAndAccount();
      renderTelemetry(tracker.getSnapshot());
    }
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => map.resize());
    }
    if (!recoveredRun && !isOnboarded()) {
      openOnboardingDialog();
    }
    if (!tracker.demoMode && !tracker.treadmillMode) tracker.startPassiveWatch();
    return;
  }

  // Not approved -> hard-lock app shell & stop any active session
  // Never kill an active run for transient offline/network errors when user holds a cached approved pass.
  const isTransientLock = accessState.status === 'error' || accessState.status === 'not_ready';
  if (isTransientLock && tracker.state !== 'idle' && loadCachedAccess()?.status === 'approved') {
    accessState = { ...accessState, status: 'approved', offline: true };
    return;
  }
  if (tracker.state !== 'idle') {
    keepAlive.stop();
    tracker.stop();
    clearActiveRun();
  }
  closeAllOpenDialogs();
  if (appShellEl) appShellEl.setAttribute('inert', '');
  if (el.authGateOverlay) el.authGateOverlay.hidden = false;

  if (el.gateUserBox) {
    const showUser = Boolean(acc && acc.provider === 'google' && accessState.status !== 'signed_out');
    el.gateUserBox.hidden = !showUser;
    el.gateUserBox.textContent = showUser ? `👤 ${acc.displayName}${acc.email ? ` (${acc.email})` : ''}` : '';
  }

  if (el.gateError) {
    const errText = accessState.error || '';
    el.gateError.hidden = !errText;
    el.gateError.textContent = errText;
  }

  if (accessState.status === 'checking') {
    stopPendingPoll();
    if (el.gateBadge) { el.gateBadge.textContent = 'ĐANG KIỂM TRA QUYỀN'; el.gateBadge.className = 'badge badge-info'; }
    if (el.gateTitle) el.gateTitle.innerHTML = 'MOE <span>RUN</span> · XÁC THỰC';
    if (el.gateDesc) el.gateDesc.textContent = 'Đang kiểm tra trạng thái phê duyệt tài khoản Google của bạn...';
    if (el.btnGateGoogle) el.btnGateGoogle.hidden = true;
    if (el.btnGateRecheck) el.btnGateRecheck.hidden = true;
    if (el.btnGateSignout) el.btnGateSignout.hidden = true;
  } else if (accessState.status === 'pending') {
    startPendingPoll();
    if (el.gateBadge) { el.gateBadge.textContent = '⏳ ĐANG CHỜ PHÊ DUYỆT'; el.gateBadge.className = 'badge badge-warn'; }
    if (el.gateTitle) el.gateTitle.innerHTML = 'CHỜ ADMIN <span>DUYỆT</span>';
    if (el.gateDesc) el.gateDesc.textContent = `Tài khoản của bạn đã gửi yêu cầu truy cập. Vui lòng đợi Admin (${ADMIN_EMAILS[0]}) phê duyệt — trang sẽ tự mở ngay khi được duyệt!`;
    if (el.btnGateGoogle) el.btnGateGoogle.hidden = true;
    if (el.btnGateRecheck) el.btnGateRecheck.hidden = false;
    if (el.btnGateSignout) el.btnGateSignout.hidden = false;
  } else if (accessState.status === 'kicked') {
    stopPendingPoll();
    if (el.gateBadge) { el.gateBadge.textContent = '⛔ ĐÃ BỊ CHẶN'; el.gateBadge.className = 'badge badge-danger'; }
    if (el.gateTitle) el.gateTitle.innerHTML = 'TÀI KHOẢN BỊ <span>KHÓA</span>';
    if (el.gateDesc) el.gateDesc.textContent = accessState.note
      ? `Admin đã thu hồi quyền truy cập của bạn (${accessState.note}).`
      : 'Admin đã kích hoặc khóa quyền truy cập tài khoản này khỏi Moe Run.';
    if (el.btnGateGoogle) el.btnGateGoogle.hidden = true;
    if (el.btnGateRecheck) el.btnGateRecheck.hidden = false;
    if (el.btnGateSignout) el.btnGateSignout.hidden = false;
  } else if (accessState.status === 'offline_unverified') {
    stopPendingPoll();
    if (el.gateBadge) { el.gateBadge.textContent = 'CẦN MẠNG XÁC THỰC'; el.gateBadge.className = 'badge badge-warn'; }
    if (el.gateTitle) el.gateTitle.innerHTML = 'CẦN KẾT NỐI <span>INTERNET</span>';
    if (el.gateDesc) el.gateDesc.textContent = 'Tài khoản này chưa được xác nhận phê duyệt trên máy. Hãy bật Wi-Fi/4G lần đầu để kiểm tra quyền (đã duyệt rồi sẽ chạy offline thoải mái).';
    if (el.btnGateGoogle) el.btnGateGoogle.hidden = true;
    if (el.btnGateRecheck) el.btnGateRecheck.hidden = false;
    if (el.btnGateSignout) el.btnGateSignout.hidden = false;
  } else if (accessState.status === 'not_ready') {
    stopPendingPoll();
    if (el.gateBadge) { el.gateBadge.textContent = 'CẦN LÀM MỚI PHIÊN'; el.gateBadge.className = 'badge badge-warn'; }
    if (el.gateTitle) el.gateTitle.innerHTML = 'LÀM MỚI <span>ĐĂNG NHẬP</span>';
    if (el.gateDesc) el.gateDesc.textContent = "Phiên đăng nhập Google chưa sẵn sàng hoặc đã hết hạn. Bấm 'Đăng nhập bằng Google' để làm mới và vào app.";
    if (el.btnGateGoogle) el.btnGateGoogle.hidden = false;
    if (el.btnGateRecheck) el.btnGateRecheck.hidden = false;
    if (el.btnGateSignout) el.btnGateSignout.hidden = !acc;
  } else if (accessState.status === 'error') {
    stopPendingPoll();
    if (el.gateBadge) { el.gateBadge.textContent = 'LỖI XÁC THỰC'; el.gateBadge.className = 'badge badge-danger'; }
    if (el.gateTitle) el.gateTitle.innerHTML = 'KHÔNG THỂ <span>VÀO APP</span>';
    if (el.gateDesc) el.gateDesc.textContent = 'Chưa xác minh được quyền truy cập. Kiểm tra mạng hoặc thử lại.';
    if (el.btnGateGoogle) el.btnGateGoogle.hidden = false;
    if (el.btnGateRecheck) el.btnGateRecheck.hidden = false;
    if (el.btnGateSignout) el.btnGateSignout.hidden = !acc;
  } else {
    stopPendingPoll();
    if (el.gateBadge) { el.gateBadge.textContent = '🔒 RIÊNG TƯ'; el.gateBadge.className = 'badge badge-warn'; }
    if (el.gateTitle) el.gateTitle.innerHTML = 'MOE <span>RUN</span> · RIÊNG TƯ';
    if (el.gateDesc) el.gateDesc.textContent = 'App chỉ dành riêng cho Admin và bạn bè được phê duyệt. Hãy đăng nhập bằng tài khoản Google để xin phép vào app.';
    if (el.btnGateGoogle) el.btnGateGoogle.hidden = false;
    if (el.btnGateRecheck) el.btnGateRecheck.hidden = true;
    if (el.btnGateSignout) el.btnGateSignout.hidden = true;
  }
}

async function enforceAccessGate({ silent = false } = {}) {
  const acc = loadAccount();
  if (!acc || acc.provider !== 'google') {
    applyAuthGateUi({ status: 'signed_out', role: 'member', error: '' });
    return false;
  }
  if (!silent) applyAuthGateUi({ status: 'checking', error: '' });
  lastOnlineCheckMs = Date.now();
  const res = await verifyOrRequestAccess({ account: acc });
  if (res.ok) {
    applyAuthGateUi({ status: 'approved', role: res.role || 'member', note: res.note || '', offline: Boolean(res.offline), error: '' });
    return true;
  }
  applyAuthGateUi({
    status: res.status || 'pending',
    role: res.role || 'member',
    note: res.note || '',
    error: res.error || '',
  });
  return false;
}

function maybeRecheckAccessOnline() {
  if (tracker.state === 'running') return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  if (Date.now() - lastOnlineCheckMs < 60_000) return;
  enforceAccessGate({ silent: true });
}

el.btnGateGoogle?.addEventListener('click', async () => {
  try {
    applyAuthGateUi({ status: 'checking', error: '' });
    const res = await signInWithGoogleFirebase();
    if (res?.redirecting) {
      if (el.gateDesc) el.gateDesc.textContent = 'Đang chuyển sang trang đăng nhập Google...';
      return;
    }
    const allowed = await enforceAccessGate({ silent: false });
    if (allowed) {
      renderRankAndAccount();
      markPendingSync();
      triggerAutoSync({ silent: true });
    }
  } catch (err) {
    const rawMsg = err?.message || 'Không thể đăng nhập Google.';
    const msg = hasNativeAndroidGps()
      ? `${rawMsg} (Lưu ý: Google có thể chặn đăng nhập bên trong WebView APK — hãy mở nganmoerun.web.app bằng Chrome/Safari nếu gặp lỗi.)`
      : rawMsg;
    applyAuthGateUi({ status: 'signed_out', error: msg });
  }
});

el.btnGateRecheck?.addEventListener('click', async () => {
  const acc = loadAccount();
  if (acc?.provider === 'google' && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
    await ensureFreshIdToken(undefined, { forceRefresh: true });
    await restoreGoogleSession();
  }
  await enforceAccessGate({ silent: false });
});

el.btnGateSignout?.addEventListener('click', async () => {
  await signOutGoogleFirebase();
  applyAuthGateUi({ status: 'signed_out', role: 'member', error: '' });
});

el.btnGateCopy?.addEventListener('click', async () => {
  const url = (typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null')
    ? window.location.origin
    : '';
  try {
    if (url) await navigator.clipboard?.writeText(url);
    el.btnGateCopy.textContent = 'Đã chép ✓';
  } catch {
    applyAuthGateUi({ error: `Hãy mở bằng Safari / Chrome: ${url || 'nganmoerun.web.app'}` });
  }
});

window.addEventListener('online', () => {
  enforceAccessGate({ silent: true }).then((ok) => {
    if (ok) triggerAutoSync();
  });
});
window.addEventListener('offline', () => {
  renderRankAndAccount();
});

if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
  for (const dlg of [el.dlgStop, el.dlgClear, el.dlgInstall, el.dlgAccount, el.dlgOnboarding, el.dlgSos, el.dlgGpsHelp, el.dlgProofLab, el.dlgRunDetail]) {
    if (!dlg) continue;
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

async function fetchOfflineCityData(meta) {
  let data = cityDataCache.get(meta.id);
  if (!data) {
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
  return data;
}

async function ensureRouterForCity(cityId = 'nhatrang') {
  const meta = CITIES[cityId] || CITIES.nhatrang;
  const cached = cityRouterCache.get(meta.id);
  if (cached && cached.ready) return cached;
  const data = await fetchOfflineCityData(meta);
  const router = new OfflineRoadRouter().loadFromMapData(data);
  cityRouterCache.set(meta.id, router);
  return router;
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
    if (userInitiated) {
      clearPlannedAndNav();
      liveSegmentState = null;
      activeReviewRun = null;
      if (el.segmentLiveBar) el.segmentLiveBar.hidden = true;
      if (el.reviewBanner) el.reviewBanner.hidden = true;
      if (el.btnReplayRoute) el.btnReplayRoute.hidden = true;
      map.clearOverlays();
    }
    const firstCityRoute = Object.values(DEMO_ROUTES).find((r) => r.city === meta.id);
    if (firstCityRoute && DEMO_ROUTES[tracker.demoRouteKey]?.city !== meta.id) {
      tracker.setDemoRoute(firstCityRoute.id);
    }
    syncDemoRouteButtons(meta.id);
    populatePresetRouteSelect(meta.id);
    if (tracker.demoMode && userInitiated && firstCityRoute) {
      const wp = firstCityRoute.waypoints[0];
      map.focusCenter(wp[0] + 0.006, wp[1], 14.5);
    }
  }

  try {
    if (!cityDataCache.has(meta.id)) {
      el.mapCaption.textContent = `Đang nạp ${meta.shortName}...`;
    }
    const data = await fetchOfflineCityData(meta);
    map.loadData(data, meta);
    renderSegmentsCard();
    const bindActiveRouter = (router) => {
      activeRouter = router;
      tracker.setRoadMatcher((p1, p2, opts) => (activeRouter ? activeRouter.routeBetween(p1.lat, p1.lng, p2.lat, p2.lng, opts) : null));
      tracker.setRoadSnapper((lat, lng, opts) => (activeRouter ? activeRouter.snapPoint(lat, lng, opts) : null));
      el.mapCaption.textContent = `${data.roads.length.toLocaleString('vi-VN')} đường · A* ${router.nodeCount.toLocaleString('vi-VN')} nút · Offline`;
      if (tracker.state === 'running' && !tracker.demoMode && !tracker.treadmillMode) {
        tracker.repairUnmatchedGaps(router);
      }
    };
    const cachedRouter = cityRouterCache.get(meta.id);
    if (cachedRouter && cachedRouter.ready) {
      bindActiveRouter(cachedRouter);
    } else if (tracker.state === 'running' || Boolean(loadActiveRun())) {
      const router = new OfflineRoadRouter().loadFromMapData(data);
      cityRouterCache.set(meta.id, router);
      if (currentCityId === meta.id) bindActiveRouter(router);
    } else {
      activeRouter = null;
      tracker.setRoadSnapper(null);
      el.mapCaption.textContent = `${data.roads.length.toLocaleString('vi-VN')} đường · Offline`;
      const cityIdAtStart = meta.id;
      scheduleIdle(() => {
        if (cityRouterCache.has(cityIdAtStart)) return;
        const router = new OfflineRoadRouter().loadFromMapData(data);
        cityRouterCache.set(cityIdAtStart, router);
        if (currentCityId === cityIdAtStart) bindActiveRouter(router);
      });
    }
    if (userInitiated) {
      el.statusNote.textContent = `Đã chuyển bản đồ offline: ${meta.name}`;
    }
  } catch (err) {
    el.mapCaption.textContent = `Lỗi nạp ${meta.shortName}`;
    el.statusNote.textContent = err.message;
  }
}

async function registerSw() {
  if (hasNativeAndroidGps()) {
    el.offlineBadge.textContent = 'App Offline ✓';
    el.offlineBadge.className = 'badge badge-ok';
    return;
  }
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
applyMusicSafeUi();
applyMetronomeUi();
applyGoalSetupUi();
populateStaticPlanControls();
populatePresetRouteSelect(currentCityId);
updateHeatmapLegend();
renderProgressPhotos();
loadOfflineCity(currentCityId);
navigator.storage?.persist?.().catch(() => {});
registerSw();
const recoveredRun = loadActiveRun();
if (recoveredRun) {
  tracker.restoreState(recoveredRun, { autoContinue: true });
  if (tracker.state === 'running' && keepAliveEnabled) {
    keepAlive.start();
  }
  if (recoveredRun.goalConfig) {
    goalConfig = saveGoalConfig(recoveredRun.goalConfig);
  }
  if (Object.prototype.hasOwnProperty.call(recoveredRun, 'intervalId')) {
    intervalId = saveIntervalId(recoveredRun.intervalId || null);
  }
  applyGoalSetupUi();
  if (tracker.state === 'running') {
    el.statusNote.textContent = `🔄 Tự tiếp tục buổi chạy (${formatDistance(tracker.distanceM)} km · ${formatDuration(tracker.elapsedMs)}) — chỉ dừng khi bấm KẾT THÚC!`;
  }
}
// Immediate offline-first boot check: approved friends keep working offline; everyone else sees lock gate.
const initialAcc = loadAccount();
const cachedAcc = loadCachedAccess();
if (initialAcc?.provider === 'google' && cachedAcc?.uid === initialAcc.uid && cachedAcc.status === 'approved') {
  applyAuthGateUi({
    status: 'approved',
    role: isAdminEmail(initialAcc.email) ? 'admin' : (cachedAcc.role || 'member'),
    offline: true,
  });
} else if (initialAcc?.provider === 'google') {
  applyAuthGateUi({ status: 'checking' });
} else {
  applyAuthGateUi({ status: 'signed_out' });
}
renderTelemetry(tracker.getSnapshot());
renderPlanView();
renderHistory();
restoreGoogleSession().then(async (res) => {
  if (res?.account) {
    const allowed = await enforceAccessGate({ silent: true });
    if (allowed) {
      renderRankAndAccount();
      if (res.fromRedirect) {
        el.statusNote.textContent = `Đã đăng nhập Google: ${res.account.displayName}`;
        markPendingSync();
        triggerAutoSync({ silent: true });
      }
    }
  } else if (res?.error) {
    applyAuthGateUi({ status: 'signed_out', error: res.error });
  } else {
    applyAuthGateUi({ status: 'signed_out' });
  }
});
