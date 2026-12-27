// Offline-First Google Account & Cloud Leaderboard Sync for Moe Run (0 dependencies).
// Runs 100% offline with local account + pending sync queue.
// When user configures Firebase (apiKey/authDomain/projectId) and signs in with Google while online,
// automatically syncs profile, Zodiac rank, and run history to Firestore via REST API.

export const ACCOUNT_KEY = 'moe_run_account_v1';
export const ACCESS_CACHE_KEY = 'moe_run_access_v1';
export const FIREBASE_CFG_KEY = 'moe_run_firebase_cfg_v1';
export const SYNC_STATE_KEY = 'moe_run_sync_state_v1';
export const AUTH_REDIRECT_KEY = 'moe_run_auth_redirect_v1';

// Sole approved Admin email list (enforced server-side in firestore.rules with email_verified == true).
export const ADMIN_EMAILS = ['nganmoe2k3@gmail.com'];

export function isAdminEmail(email) {
  const norm = String(email || '').trim().toLowerCase();
  return Boolean(norm && ADMIN_EMAILS.includes(norm));
}

export function loadCachedAccess() {
  const raw = safeGet(ACCESS_CACHE_KEY);
  if (!raw) return null;
  try {
    const p = JSON.parse(raw);
    return p && p.uid && p.status ? p : null;
  } catch {
    return null;
  }
}

export function saveCachedAccess(rec) {
  if (!rec || !rec.uid || !rec.status) return null;
  const clean = {
    uid: String(rec.uid),
    email: String(rec.email || '').trim().toLowerCase().slice(0, 120),
    displayName: String(rec.displayName || '').trim().slice(0, 64),
    photoURL: String(rec.photoURL || '').trim().slice(0, 600),
    status: String(rec.status),
    role: rec.role === 'admin' ? 'admin' : 'member',
    requestedAt: String(rec.requestedAt || new Date().toISOString()),
    updatedAt: String(rec.updatedAt || new Date().toISOString()),
    updatedBy: String(rec.updatedBy || 'self').slice(0, 120),
    note: String(rec.note || '').slice(0, 200),
    verifiedAt: new Date().toISOString(),
  };
  safeSet(ACCESS_CACHE_KEY, clean);
  return clean;
}

export function clearCachedAccess() {
  safeRemove(ACCESS_CACHE_KEY);
}

// Built-in Firebase Web App config for project `nganmoerun` (public client keys only).
export const DEFAULT_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyBoKm6N8aQQFRE0Z_Ox0UVG1asQdxtTFbU',
  authDomain: 'nganmoerun.firebaseapp.com',
  projectId: 'nganmoerun',
  appId: '1:476646623493:web:32a1c0eb1cfaac57974f6c',
};

const FIREBASE_SDK_BASE = 'https://www.gstatic.com/firebasejs/11.0.2';
const FIRESTORE_API_BASE = 'https://firestore.googleapis.com/v1/projects';

let sessionIdToken = null;

function safeGet(key) {
  if (typeof localStorage === 'undefined') return null;
  try { return localStorage.getItem(key); } catch { return null; }
}

function safeSet(key, val) {
  if (typeof localStorage === 'undefined') return false;
  try {
    localStorage.setItem(key, JSON.stringify(val));
    return true;
  } catch {
    return false;
  }
}

function safeRemove(key) {
  if (typeof localStorage === 'undefined') return;
  try { localStorage.removeItem(key); } catch { /* ignore */ }
}

export function loadAccount() {
  const raw = safeGet(ACCOUNT_KEY);
  if (!raw) return null;
  try {
    const p = JSON.parse(raw);
    return p && p.uid ? p : null;
  } catch {
    return null;
  }
}

export function saveAccount(acc) {
  if (!acc || !acc.uid) return null;
  const clean = {
    uid: String(acc.uid),
    displayName: String(acc.displayName || 'Runner').trim().slice(0, 48),
    email: String(acc.email || '').trim().slice(0, 80),
    photoURL: String(acc.photoURL || '').trim(),
    provider: acc.provider === 'google' ? 'google' : 'local',
    signedInAt: acc.signedInAt || new Date().toISOString(),
  };
  safeSet(ACCOUNT_KEY, clean);
  return clean;
}

export function signOutAccount() {
  sessionIdToken = null;
  safeRemove(ACCOUNT_KEY);
  clearCachedAccess();
}

export async function signOutGoogleFirebase(cfg = loadFirebaseConfig()) {
  signOutAccount();
  try {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
    const effCfg = getEffectiveFirebaseConfig(cfg);
    if (!effCfg || !effCfg.apiKey || !effCfg.projectId) return true;
    const { initializeApp, getApps, authMod } = await loadFirebaseAuthModules();
    const { getAuth, signOut } = authMod;
    const app = getApps().length ? getApps()[0] : initializeApp(effCfg);
    const auth = getAuth(app);
    await signOut(auth);
  } catch {
    // Ignore SDK sign-out errors offline or in unit tests
  }
  return true;
}

export function setSessionIdToken(token) {
  sessionIdToken = token ? String(token) : null;
}

export function getSessionIdToken() {
  return sessionIdToken;
}

export function loadFirebaseConfig() {
  const raw = safeGet(FIREBASE_CFG_KEY);
  if (!raw) return { ...DEFAULT_FIREBASE_CONFIG };
  try {
    const c = JSON.parse(raw);
    if (c && c.apiKey && c.authDomain && c.projectId) {
      return {
        apiKey: String(c.apiKey).trim(),
        authDomain: String(c.authDomain).trim(),
        projectId: String(c.projectId).trim(),
        appId: c.appId ? String(c.appId).trim() : DEFAULT_FIREBASE_CONFIG.appId,
      };
    }
    return { ...DEFAULT_FIREBASE_CONFIG };
  } catch {
    return { ...DEFAULT_FIREBASE_CONFIG };
  }
}

export function saveFirebaseConfig(cfg) {
  if (!cfg || !cfg.apiKey || !cfg.authDomain || !cfg.projectId) {
    safeRemove(FIREBASE_CFG_KEY);
    return null;
  }
  const clean = {
    apiKey: String(cfg.apiKey).trim(),
    authDomain: String(cfg.authDomain).trim(),
    projectId: String(cfg.projectId).trim(),
  };
  safeSet(FIREBASE_CFG_KEY, clean);
  return clean;
}

export function loadSyncState() {
  const raw = safeGet(SYNC_STATE_KEY);
  const fallback = { pendingCount: 0, lastModifiedAt: null, lastSyncedAt: null, lastError: null };
  if (!raw) return fallback;
  try {
    const p = JSON.parse(raw);
    return {
      pendingCount: Math.max(0, Number(p?.pendingCount) || 0),
      lastModifiedAt: p?.lastModifiedAt || null,
      lastSyncedAt: p?.lastSyncedAt || null,
      lastError: p?.lastError || null,
    };
  } catch {
    return fallback;
  }
}

export function markPendingSync() {
  const cur = loadSyncState();
  const next = {
    ...cur,
    pendingCount: cur.pendingCount + 1,
    lastModifiedAt: new Date().toISOString(),
  };
  safeSet(SYNC_STATE_KEY, next);
  return next;
}

export function markSyncDone(nowIso = new Date().toISOString()) {
  const next = {
    pendingCount: 0,
    lastModifiedAt: nowIso,
    lastSyncedAt: nowIso,
    lastError: null,
  };
  safeSet(SYNC_STATE_KEY, next);
  return next;
}

export function markSyncError(message) {
  const cur = loadSyncState();
  const next = {
    ...cur,
    lastError: String(message || 'Sync error').slice(0, 120),
  };
  safeSet(SYNC_STATE_KEY, next);
  return next;
}

export function signInLocalAccount({ displayName, email = '' } = {}) {
  const cleanName = String(displayName || '').trim().slice(0, 48);
  const cleanEmail = String(email || '').trim().slice(0, 80);
  if (!cleanName) throw new Error('Vui lòng nhập tên hiển thị');
  const slug = cleanEmail ? cleanEmail.toLowerCase().replace(/[^a-z0-9]/g, '_') : String(Date.now());
  return saveAccount({
    uid: `local_${slug.slice(0, 28)}`,
    displayName: cleanName,
    email: cleanEmail,
    provider: 'local',
    signedInAt: new Date().toISOString(),
  });
}

export function isInAppBrowser(ua = typeof navigator !== 'undefined' ? navigator.userAgent : '') {
  return /Zalo|FBAN|FBAV|FB_IAB|Instagram|Line\/|BytedanceWebview|Musical_ly|TikTok|MicroMessenger/i.test(String(ua || ''));
}

export function getEffectiveFirebaseConfig(
  cfg = loadFirebaseConfig(),
  hostname = typeof location !== 'undefined' ? location.hostname : ''
) {
  if (!cfg || typeof cfg !== 'object') return cfg;
  if (String(hostname || '').toLowerCase() === 'nganmoerun.web.app' && cfg.projectId === 'nganmoerun') {
    return { ...cfg, authDomain: 'nganmoerun.web.app' };
  }
  return { ...cfg };
}

export function formatFirebaseAuthError(err) {
  const code = String(err?.code || '');
  const msg = String(err?.message || '');
  if (/disallowed_useragent/i.test(code) || /disallowed_useragent/i.test(msg)) {
    return 'Trình duyệt trong Zalo/App bị Google chặn đăng nhập — hãy bấm dấu ⋯ → "Mở bằng Safari / Chrome".';
  }
  if (code === 'auth/popup-blocked') {
    return 'Trình duyệt đang chặn cửa sổ đăng nhập Google — hãy cho phép popup hoặc thử lại bằng chuyển hướng.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Bạn đã đóng cửa sổ đăng nhập Google trước khi hoàn tất.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'Tên miền hiện tại chưa được cấp phép trong Firebase Auth (Authorized Domains). Hãy mở bằng nganmoerun.web.app.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Đăng nhập Google chưa được bật trong Firebase Authentication.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Lỗi mạng khi kết nối Google — kiểm tra Wi-Fi/4G rồi thử lại.';
  }
  if (code) return `Không đăng nhập được Google (${code}).`;
  return msg || 'Không thể đăng nhập Google.';
}

async function loadFirebaseAuthModules() {
  const [{ initializeApp, getApps }, authMod] = await Promise.all([
    import(`${FIREBASE_SDK_BASE}/firebase-app.js`),
    import(`${FIREBASE_SDK_BASE}/firebase-auth.js`),
  ]);
  return { initializeApp, getApps, authMod };
}

function saveGoogleUser(user, idToken) {
  setSessionIdToken(idToken);
  return saveAccount({
    uid: user.uid,
    displayName: user.displayName || user.email || 'Google Runner',
    email: user.email || '',
    photoURL: user.photoURL || '',
    provider: 'google',
    signedInAt: new Date().toISOString(),
  });
}

// Dynamic Google Sign-In via Firebase Auth ESM (popup on desktop, auto-redirect fallback on mobile/popup-blocked)
export async function signInWithGoogleFirebase(cfg = loadFirebaseConfig(), { forceRedirect = false } = {}) {
  const effCfg = getEffectiveFirebaseConfig(cfg);
  if (!effCfg || !effCfg.apiKey || !effCfg.authDomain || !effCfg.projectId) {
    throw new Error('Chưa có cấu hình Firebase hợp lệ.');
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('Đang tắt mạng — hãy bật Wi-Fi/4G để đăng nhập Google.');
  }
  if (isInAppBrowser()) {
    throw new Error('Trình duyệt trong Zalo/App bị Google chặn đăng nhập — hãy bấm dấu ⋯ → "Mở bằng Safari / Chrome".');
  }
  const { initializeApp, getApps, authMod } = await loadFirebaseAuthModules();
  const {
    getAuth,
    GoogleAuthProvider,
    signInWithPopup,
    signInWithRedirect,
    setPersistence,
    browserLocalPersistence,
  } = authMod;
  const app = getApps().length ? getApps()[0] : initializeApp(effCfg);
  const auth = getAuth(app);
  try {
    await setPersistence(auth, browserLocalPersistence);
  } catch {
    // Ignore storage persistence errors on restricted contexts
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  if (forceRedirect) {
    if (typeof localStorage !== 'undefined') {
      try { localStorage.setItem(AUTH_REDIRECT_KEY, '1'); } catch { /* ignore */ }
    }
    await signInWithRedirect(auth, provider);
    return { redirecting: true };
  }

  try {
    const cred = await signInWithPopup(auth, provider);
    const idToken = await cred.user.getIdToken();
    return saveGoogleUser(cred.user, idToken);
  } catch (err) {
    const code = String(err?.code || '');
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment' ||
      code === 'auth/internal-error'
    ) {
      if (typeof localStorage !== 'undefined') {
        try { localStorage.setItem(AUTH_REDIRECT_KEY, '1'); } catch { /* ignore */ }
      }
      await signInWithRedirect(auth, provider);
      return { redirecting: true };
    }
    throw new Error(formatFirebaseAuthError(err));
  }
}

export async function ensureFreshIdToken(cfg = loadFirebaseConfig(), { forceRefresh = false } = {}) {
  if (!forceRefresh && sessionIdToken) return sessionIdToken;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return sessionIdToken;
  const effCfg = getEffectiveFirebaseConfig(cfg);
  if (!effCfg || !effCfg.apiKey || !effCfg.authDomain || !effCfg.projectId) return sessionIdToken;
  try {
    const { initializeApp, getApps, authMod } = await loadFirebaseAuthModules();
    const { getAuth, onAuthStateChanged } = authMod;
    const app = getApps().length ? getApps()[0] : initializeApp(effCfg);
    const auth = getAuth(app);
    if (typeof auth.authStateReady === 'function') {
      await auth.authStateReady();
    }
    let user = auth.currentUser || null;
    if (!user) {
      user = await new Promise((resolve) => {
        let settled = false;
        const done = (u) => {
          if (settled) return;
          settled = true;
          resolve(u);
        };
        const timer = setTimeout(() => done(null), 8000);
        const unsub = onAuthStateChanged(
          auth,
          (u) => {
            clearTimeout(timer);
            try { unsub(); } catch { /* ignore */ }
            done(u);
          },
          () => {
            clearTimeout(timer);
            try { unsub(); } catch { /* ignore */ }
            done(null);
          }
        );
      });
    }
    if (user) {
      const freshToken = await user.getIdToken(Boolean(forceRefresh));
      saveGoogleUser(user, freshToken);
      return freshToken;
    }
  } catch {
    // Keep existing sessionIdToken if SDK refresh fails
  }
  return sessionIdToken;
}

export async function restoreGoogleSession(cfg = loadFirebaseConfig()) {
  const existing = loadAccount();
  let hadRedirect = false;
  if (typeof localStorage !== 'undefined') {
    try { hadRedirect = localStorage.getItem(AUTH_REDIRECT_KEY) === '1'; } catch { /* ignore */ }
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { account: existing, fromRedirect: false };
  }
  if (!hadRedirect && existing?.provider !== 'google') {
    return { account: existing, fromRedirect: false };
  }
  const effCfg = getEffectiveFirebaseConfig(cfg);
  if (!effCfg || !effCfg.apiKey || !effCfg.authDomain || !effCfg.projectId) {
    return { account: existing, fromRedirect: false };
  }

  try {
    const { initializeApp, getApps, authMod } = await loadFirebaseAuthModules();
    const { getAuth, getRedirectResult, onAuthStateChanged } = authMod;
    const app = getApps().length ? getApps()[0] : initializeApp(effCfg);
    const auth = getAuth(app);

    if (hadRedirect) {
      try { localStorage.removeItem(AUTH_REDIRECT_KEY); } catch { /* ignore */ }
      const redirCred = await getRedirectResult(auth);
      if (redirCred?.user) {
        const idToken = await redirCred.user.getIdToken();
        return { account: saveGoogleUser(redirCred.user, idToken), fromRedirect: true };
      }
    }

    if (typeof auth.authStateReady === 'function') {
      await auth.authStateReady();
    }
    let restoredUser = auth.currentUser || null;
    if (!restoredUser) {
      restoredUser = await new Promise((resolve) => {
        let settled = false;
        const done = (u) => {
          if (settled) return;
          settled = true;
          resolve(u);
        };
        const timer = setTimeout(() => done(null), 8000);
        const unsub = onAuthStateChanged(
          auth,
          (u) => {
            clearTimeout(timer);
            try { unsub(); } catch { /* ignore */ }
            done(u);
          },
          () => {
            clearTimeout(timer);
            try { unsub(); } catch { /* ignore */ }
            done(null);
          }
        );
      });
    }

    if (restoredUser) {
      const idToken = await restoredUser.getIdToken();
      return { account: saveGoogleUser(restoredUser, idToken), fromRedirect: hadRedirect };
    }
    return { account: existing, fromRedirect: false };
  } catch (err) {
    if (hadRedirect) {
      return { account: existing, fromRedirect: false, error: formatFirebaseAuthError(err) };
    }
    return { account: existing, fromRedirect: false };
  }
}

export function buildCloudPayload({ account, profile, plan, gymState, runs = [], rankInfo, physiqueInfo }) {
  const info = physiqueInfo || rankInfo || {};
  const safeRuns = (Array.isArray(runs) ? runs : []).slice(0, 120).map((r) => ({
    id: r.id,
    routeName: r.routeName || '',
    startedAt: r.startedAt || 0,
    durationMs: r.durationMs || 0,
    distanceM: r.distanceM || 0,
    avgSpeedKmh: r.avgSpeedKmh || 0,
    caloriesGross: r.caloriesGross || 0,
    rpe: r.rpe || 0,
  }));
  const physiqueScore = info.physiqueScore ?? info.score ?? 0;
  return {
    uid: account.uid,
    displayName: account.displayName,
    totalKm: info.totalKm || 0,
    totalHours: info.totalHours || 0,
    gymDoneCount: info.gymCompletedExercises || 0,
    gymSessions: info.gymSessions || 0,
    bmi: info.bmi || 0,
    physiqueTag: info.physiqueTag || '',
    physiqueScore,
    cardioScore: info.cardioScore || 0,
    gymScore: info.gymScore || 0,
    score: physiqueScore,
    rankTier: info.tier?.tier || info.rank?.tier || 1,
    rankName: info.tier?.name || info.rank?.name || 'Nhập Môn',
    rankEmoji: info.tier?.emoji || info.rank?.emoji || '🥉',
    levelId: profile?.levelId || 'beginner_5k',
    updatedAt: new Date().toISOString(),
    profileJson: JSON.stringify(profile || {}),
    planJson: JSON.stringify(plan || {}),
    gymJson: JSON.stringify(gymState || {}),
    historyJson: JSON.stringify(safeRuns),
  };
}

function toFirestoreFields(obj) {
  const fields = {};
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === 'number' && Number.isFinite(v)) {
      fields[k] = Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
    } else {
      fields[k] = { stringValue: String(v ?? '') };
    }
  }
  return fields;
}

function fromFirestoreFields(fields = {}) {
  const out = {};
  for (const [k, val] of Object.entries(fields)) {
    if (val.integerValue !== undefined) out[k] = Number(val.integerValue);
    else if (val.doubleValue !== undefined) out[k] = Number(val.doubleValue);
    else if (val.stringValue !== undefined) out[k] = val.stringValue;
  }
  return out;
}

export async function syncAccountToCloud({
  account = loadAccount(),
  profile,
  plan,
  gymState,
  runs = [],
  rankInfo,
  physiqueInfo,
  cfg = loadFirebaseConfig(),
  idToken = sessionIdToken,
  fetchFn = globalThis.fetch,
} = {}) {
  if (!account) return { ok: false, status: 'no_account' };
  const state = loadSyncState();
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { ok: false, status: 'offline', pendingCount: state.pendingCount };
  }
  if (!cfg || !cfg.projectId || account.provider !== 'google' || !idToken) {
    return { ok: false, status: 'local_only', pendingCount: state.pendingCount };
  }
  if (typeof fetchFn !== 'function') {
    return { ok: false, status: 'no_fetch', pendingCount: state.pendingCount };
  }

  const payload = buildCloudPayload({ account, profile, plan, gymState, runs, rankInfo, physiqueInfo });
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${idToken}`,
  };
  const baseDoc = `${FIRESTORE_API_BASE}/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents`;
  const lbFields = {
    uid: payload.uid,
    displayName: payload.displayName,
    totalKm: payload.totalKm,
    totalHours: payload.totalHours,
    gymDoneCount: payload.gymDoneCount,
    gymSessions: payload.gymSessions,
    bmi: payload.bmi,
    physiqueTag: payload.physiqueTag,
    score: payload.physiqueScore,
    rankTier: payload.rankTier,
    rankName: payload.rankName,
    rankEmoji: payload.rankEmoji,
    updatedAt: payload.updatedAt,
  };

  try {
    const [uRes, lRes] = await Promise.all([
      fetchFn(`${baseDoc}/users/${encodeURIComponent(account.uid)}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ fields: toFirestoreFields(payload) }),
      }),
      fetchFn(`${baseDoc}/leaderboard/${encodeURIComponent(account.uid)}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ fields: toFirestoreFields(lbFields) }),
      }),
    ]);
    if (!uRes.ok || !lRes.ok) {
      const code = !uRes.ok ? uRes.status : lRes.status;
      if (code === 403) {
        return { ok: false, status: 'firestore_disabled', code: 403 };
      }
      markSyncError(`HTTP ${code}`);
      return { ok: false, status: 'http_error', code };
    }
    const done = markSyncDone(payload.updatedAt);
    return { ok: true, status: 'synced', syncedAt: done.lastSyncedAt };
  } catch (err) {
    markSyncError(err?.message || 'Network error');
    return { ok: false, status: 'network_error', error: err?.message || 'Network error' };
  }
}

export async function pullAccountFromCloud({
  account = loadAccount(),
  cfg = loadFirebaseConfig(),
  idToken = sessionIdToken,
  fetchFn = globalThis.fetch,
} = {}) {
  if (!account || account.provider !== 'google') return { ok: false, status: 'local_only' };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, status: 'offline' };
  if (!cfg || !cfg.projectId || !idToken || typeof fetchFn !== 'function') {
    return { ok: false, status: 'not_ready' };
  }
  const baseDoc = `${FIRESTORE_API_BASE}/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents`;
  try {
    const res = await fetchFn(`${baseDoc}/users/${encodeURIComponent(account.uid)}`, {
      method: 'GET',
      cache: 'no-store',
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (res.status === 404) return { ok: true, status: 'empty', data: null };
    if (res.status === 403) return { ok: false, status: 'firestore_disabled', code: 403 };
    if (!res.ok) return { ok: false, status: 'http_error', code: res.status };
    const doc = await res.json();
    const raw = fromFirestoreFields(doc?.fields || {});
    const safeParse = (txt, fallback) => {
      try { return txt ? JSON.parse(txt) : fallback; } catch { return fallback; }
    };
    return {
      ok: true,
      status: 'pulled',
      data: {
        updatedAt: raw.updatedAt || null,
        profile: safeParse(raw.profileJson, null),
        plan: safeParse(raw.planJson, null),
        gymState: safeParse(raw.gymJson, null),
        runs: safeParse(raw.historyJson, []),
      },
    };
  } catch (err) {
    return { ok: false, status: 'network_error', error: err?.message || 'Network error' };
  }
}

export async function fetchLeaderboardFromCloud({
  cfg = loadFirebaseConfig(),
  idToken = sessionIdToken,
  localEntry = null,
  fetchFn = globalThis.fetch,
} = {}) {
  const localOnly = { source: 'local', items: localEntry ? [localEntry] : [] };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return localOnly;
  if (!cfg || !cfg.projectId || !idToken || typeof fetchFn !== 'function') return localOnly;

  try {
    const url = `${FIRESTORE_API_BASE}/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents:runQuery`;
    const res = await fetchFn(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'leaderboard' }],
          orderBy: [{ field: { fieldPath: 'score' }, direction: 'DESCENDING' }],
          limit: 20,
        },
      }),
    });
    if (!res.ok) return localOnly;
    const rows = await res.json();
    const items = (Array.isArray(rows) ? rows : [])
      .filter((r) => r?.document?.fields)
      .map((r) => fromFirestoreFields(r.document.fields));
    if (localEntry && !items.some((i) => i.uid === localEntry.uid)) {
      items.push(localEntry);
      items.sort((a, b) => (b.score || 0) - (a.score || 0));
    }
    return { source: 'cloud', items };
  } catch {
    return localOnly;
  }
}

// --- v29: Approval Gate & Web Admin REST Helpers (Firestore v1) ---
function getBaseDoc(cfg) {
  return `${FIRESTORE_API_BASE}/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents`;
}

function authHeaders(idToken) {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${idToken}`,
  };
}

function buildAccessPayload(fields) {
  const nowIso = new Date().toISOString();
  const rawPhoto = String(fields.photoURL || '').trim().slice(0, 600);
  const safePhoto = /^https?:\/\//i.test(rawPhoto) ? rawPhoto : '';
  return {
    uid: String(fields.uid || ''),
    email: String(fields.email || '').trim().toLowerCase().slice(0, 120),
    displayName: String(fields.displayName || '').trim().slice(0, 64),
    photoURL: safePhoto,
    status: ['approved', 'pending', 'kicked'].includes(fields.status) ? fields.status : 'pending',
    role: fields.role === 'admin' ? 'admin' : 'member',
    requestedAt: String(fields.requestedAt || nowIso).slice(0, 48),
    updatedAt: String(fields.updatedAt || nowIso).slice(0, 48),
    updatedBy: String(fields.updatedBy || 'self').trim().slice(0, 120) || 'self',
    note: String(fields.note || '').slice(0, 200),
  };
}

export async function verifyOrRequestAccess({
  account = loadAccount(),
  cfg = loadFirebaseConfig(),
  idToken,
  fetchFn = globalThis.fetch,
} = {}) {
  if (!account || account.provider !== 'google') {
    clearCachedAccess();
    return { ok: false, status: 'signed_out', role: 'member', record: null };
  }
  const emailLower = String(account.email || '').trim().toLowerCase();
  const isAdm = isAdminEmail(emailLower);
  const isRealFetch = fetchFn === globalThis.fetch;

  // Offline policy: approved friends keep using the app offline; unverified/pending/kicked stay locked.
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    const cached = loadCachedAccess();
    if (cached && cached.uid === account.uid && cached.status === 'approved') {
      return {
        ok: true,
        status: 'approved',
        role: isAdm ? 'admin' : (cached.role || 'member'),
        offline: true,
        note: cached.note || '',
        record: cached,
      };
    }
    return { ok: false, status: 'offline_unverified', role: isAdm ? 'admin' : 'member', offline: true, record: null };
  }

  let token = idToken !== undefined ? idToken : sessionIdToken;
  if (!token && idToken === undefined && isRealFetch) {
    token = await ensureFreshIdToken(cfg, { forceRefresh: false });
  }

  if (!cfg || !cfg.projectId || !token || typeof fetchFn !== 'function') {
    const cached = loadCachedAccess();
    if (cached && cached.uid === account.uid && cached.status === 'approved') {
      return {
        ok: true,
        status: 'approved',
        role: isAdm ? 'admin' : (cached.role || 'member'),
        offline: true,
        note: cached.note || '',
        record: cached,
      };
    }
    return { ok: false, status: 'not_ready', role: isAdm ? 'admin' : 'member', record: null };
  }

  const baseDoc = getBaseDoc(cfg);
  const accessUrl = `${baseDoc}/access/${encodeURIComponent(account.uid)}`;

  try {
    let getRes = await fetchFn(accessUrl, {
      method: 'GET',
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}` },
    });

    if (getRes.status === 401 && isRealFetch) {
      const refreshed = await ensureFreshIdToken(cfg, { forceRefresh: true });
      if (refreshed) {
        token = refreshed;
        getRes = await fetchFn(accessUrl, {
          method: 'GET',
          cache: 'no-store',
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    }

    if (getRes.ok) {
      const doc = await getRes.json();
      const raw = fromFirestoreFields(doc?.fields || {});
      const rec = buildAccessPayload({
        ...raw,
        uid: raw.uid || account.uid,
        email: raw.email || emailLower,
        displayName: raw.displayName || account.displayName || '',
        photoURL: raw.photoURL || account.photoURL || '',
      });

      // Self-heal admin record if ever flagged non-approved
      if (isAdm && (rec.status !== 'approved' || rec.role !== 'admin')) {
        const fixed = buildAccessPayload({
          ...rec,
          status: 'approved',
          role: 'admin',
          updatedAt: new Date().toISOString(),
          updatedBy: emailLower,
          note: rec.note || 'Admin chính',
        });
        await fetchFn(accessUrl, {
          method: 'PATCH',
          headers: authHeaders(token),
          body: JSON.stringify({ fields: toFirestoreFields(fixed) }),
        }).catch(() => {});
        saveCachedAccess(fixed);
        return { ok: true, status: 'approved', role: 'admin', note: fixed.note, record: fixed };
      }

      if (rec.status === 'approved') {
        const finalRole = isAdm ? 'admin' : rec.role;
        const stored = saveCachedAccess({ ...rec, role: finalRole });
        return { ok: true, status: 'approved', role: finalRole, note: rec.note, record: stored };
      }

      // v30 FIX: If user is currently `pending` (NEVER `kicked`), check if Admin later added them to `/invites/{email}`
      if (rec.status === 'pending' && !isAdm && emailLower) {
        try {
          const invRes = await fetchFn(`${baseDoc}/invites/${encodeURIComponent(emailLower)}`, {
            method: 'GET',
            cache: 'no-store',
            headers: { Authorization: `Bearer ${token}` },
          });
          if (invRes.ok) {
            const upgraded = buildAccessPayload({
              ...rec,
              uid: rec.uid || account.uid,
              email: rec.email || emailLower,
              role: 'member',
              status: 'approved',
              updatedAt: new Date().toISOString(),
              updatedBy: 'invite',
              requestedAt: rec.requestedAt || new Date().toISOString(),
            });
            const upRes = await fetchFn(accessUrl, {
              method: 'PATCH',
              headers: authHeaders(token),
              body: JSON.stringify({ fields: toFirestoreFields(upgraded) }),
            });
            if (upRes.ok) {
              const stored = saveCachedAccess(upgraded);
              return { ok: true, status: 'approved', role: 'member', note: upgraded.note, record: stored };
            }
          }
        } catch {
          // Stay pending if invite upgrade check fails
        }
      }

      clearCachedAccess();
      return { ok: false, status: rec.status, role: rec.role, note: rec.note, record: rec };
    }

    if (getRes.status === 404) {
      const nowIso = new Date().toISOString();
      let status = 'pending';
      let role = 'member';
      let updatedBy = 'self';
      let note = '';

      if (isAdm) {
        status = 'approved';
        role = 'admin';
        updatedBy = emailLower;
        note = 'Admin chính';
      } else if (emailLower) {
        try {
          const invRes = await fetchFn(`${baseDoc}/invites/${encodeURIComponent(emailLower)}`, {
            method: 'GET',
            cache: 'no-store',
            headers: { Authorization: `Bearer ${token}` },
          });
          if (invRes.ok) {
            status = 'approved';
            updatedBy = 'invite';
          }
        } catch {
          // If invite check fails, safely default to pending
        }
      }

      const payload = buildAccessPayload({
        uid: account.uid,
        email: emailLower,
        displayName: account.displayName || emailLower || 'Google User',
        photoURL: account.photoURL || '',
        status,
        role,
        requestedAt: nowIso,
        updatedAt: nowIso,
        updatedBy,
        note,
      });

      const patchRes = await fetchFn(accessUrl, {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify({ fields: toFirestoreFields(payload) }),
      });

      if (!patchRes.ok) {
        if (isAdm) {
          const fallbackAdm = saveCachedAccess(payload);
          return { ok: true, status: 'approved', role: 'admin', note: payload.note, record: fallbackAdm, warning: `HTTP ${patchRes.status}` };
        }
        clearCachedAccess();
        return { ok: false, status: 'error', code: patchRes.status, error: `Không gửi được yêu cầu phê duyệt (HTTP ${patchRes.status}).` };
      }

      if (payload.status === 'approved') {
        const stored = saveCachedAccess(payload);
        return { ok: true, status: 'approved', role: payload.role, note: payload.note, record: stored };
      }
      clearCachedAccess();
      return { ok: false, status: 'pending', role: 'member', note: '', record: payload };
    }

    if (getRes.status === 403 && isAdm) {
      const admRec = saveCachedAccess(buildAccessPayload({
        uid: account.uid,
        email: emailLower,
        displayName: account.displayName || 'Admin',
        photoURL: account.photoURL || '',
        status: 'approved',
        role: 'admin',
        updatedBy: emailLower,
        note: 'Admin chính',
      }));
      return { ok: true, status: 'approved', role: 'admin', record: admRec, warning: 'HTTP 403' };
    }

    const cached = loadCachedAccess();
    if (cached && cached.uid === account.uid && cached.status === 'approved') {
      return { ok: true, status: 'approved', role: isAdm ? 'admin' : (cached.role || 'member'), offline: true, note: cached.note || '', record: cached };
    }
    return { ok: false, status: 'error', code: getRes.status, error: `Lỗi kiểm tra quyền (HTTP ${getRes.status}).` };
  } catch (err) {
    const cached = loadCachedAccess();
    if (cached && cached.uid === account.uid && cached.status === 'approved') {
      return { ok: true, status: 'approved', role: isAdm ? 'admin' : cached.role, offline: true, record: cached };
    }
    return { ok: false, status: 'error', error: err?.message || 'Lỗi mạng khi kiểm tra quyền truy cập.' };
  }
}

export async function adminListAccessRequests({
  cfg = loadFirebaseConfig(),
  idToken,
  fetchFn = globalThis.fetch,
} = {}) {
  let token = idToken !== undefined ? idToken : sessionIdToken;
  if (!token && idToken === undefined && fetchFn === globalThis.fetch) {
    token = await ensureFreshIdToken(cfg, { forceRefresh: false });
  }
  if (!cfg?.projectId || !token || typeof fetchFn !== 'function') {
    throw new Error('Thiếu phiên đăng nhập Admin hợp lệ.');
  }
  const url = `${getBaseDoc(cfg)}:runQuery`;
  const res = await fetchFn(url, {
    method: 'POST',
    cache: 'no-store',
    headers: authHeaders(token),
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'access' }],
        limit: 200,
      },
    }),
  });
  if (!res.ok) throw new Error(`Không tải được danh sách tài khoản (HTTP ${res.status}).`);
  const rows = await res.json();
  const order = { pending: 0, approved: 1, kicked: 2 };
  return (Array.isArray(rows) ? rows : [])
    .filter((r) => r?.document?.fields)
    .map((r) => fromFirestoreFields(r.document.fields))
    .sort((a, b) => {
      const oa = order[a.status] ?? 9;
      const ob = order[b.status] ?? 9;
      if (oa !== ob) return oa - ob;
      return String(b.updatedAt || b.requestedAt || '').localeCompare(String(a.updatedAt || a.requestedAt || ''));
    });
}

export async function adminSetUserAccess({
  uid,
  existingRecord = {},
  status,
  note = '',
  adminEmail = loadAccount()?.email || ADMIN_EMAILS[0],
  cfg = loadFirebaseConfig(),
  idToken,
  fetchFn = globalThis.fetch,
} = {}) {
  if (!uid || !['approved', 'pending', 'kicked'].includes(status)) {
    throw new Error('Thiếu UID hoặc trạng thái không hợp lệ.');
  }
  let token = idToken !== undefined ? idToken : sessionIdToken;
  if (!token && idToken === undefined && fetchFn === globalThis.fetch) {
    token = await ensureFreshIdToken(cfg, { forceRefresh: false });
  }
  if (!cfg?.projectId || !token || typeof fetchFn !== 'function') {
    throw new Error('Thiếu phiên đăng nhập Admin hợp lệ.');
  }
  const baseDoc = getBaseDoc(cfg);
  const nowIso = new Date().toISOString();
  const emailLower = String(existingRecord.email || '').trim().toLowerCase();
  const payload = buildAccessPayload({
    uid,
    email: emailLower,
    displayName: existingRecord.displayName || emailLower || 'Google User',
    photoURL: existingRecord.photoURL || '',
    status,
    role: existingRecord.role === 'admin' && isAdminEmail(emailLower) ? 'admin' : 'member',
    requestedAt: existingRecord.requestedAt || nowIso,
    updatedAt: nowIso,
    updatedBy: String(adminEmail || ADMIN_EMAILS[0]).toLowerCase(),
    note: String(note ?? existingRecord.note ?? '').slice(0, 200),
  });

  const res = await fetchFn(`${baseDoc}/access/${encodeURIComponent(uid)}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify({ fields: toFirestoreFields(payload) }),
  });
  if (!res.ok) throw new Error(`Cập nhật quyền thất bại (HTTP ${res.status}).`);

  // When kicking a user, also remove them from leaderboard & revoke any pre-approved invite.
  if (status === 'kicked') {
    const cleanups = [
      fetchFn(`${baseDoc}/leaderboard/${encodeURIComponent(uid)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {}),
    ];
    if (emailLower) {
      cleanups.push(
        fetchFn(`${baseDoc}/invites/${encodeURIComponent(emailLower)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => {})
      );
    }
    await Promise.all(cleanups);
  }
  return payload;
}

export async function adminDeleteUserAccess({
  uid,
  email = '',
  cfg = loadFirebaseConfig(),
  idToken,
  fetchFn = globalThis.fetch,
} = {}) {
  if (!uid) throw new Error('Thiếu UID cần xóa.');
  let token = idToken !== undefined ? idToken : sessionIdToken;
  if (!token && idToken === undefined && fetchFn === globalThis.fetch) {
    token = await ensureFreshIdToken(cfg, { forceRefresh: false });
  }
  if (!cfg?.projectId || !token || typeof fetchFn !== 'function') {
    throw new Error('Thiếu phiên đăng nhập Admin hợp lệ.');
  }
  const baseDoc = getBaseDoc(cfg);
  const headers = { Authorization: `Bearer ${token}` };
  const emailLower = String(email || '').trim().toLowerCase();
  const res = await fetchFn(`${baseDoc}/access/${encodeURIComponent(uid)}`, {
    method: 'DELETE',
    headers,
  });
  if (!res.ok && res.status !== 404) {
    throw new Error(`Không xóa được hồ sơ quyền (HTTP ${res.status}).`);
  }
  const cleanups = [
    fetchFn(`${baseDoc}/users/${encodeURIComponent(uid)}`, { method: 'DELETE', headers }).catch(() => {}),
    fetchFn(`${baseDoc}/leaderboard/${encodeURIComponent(uid)}`, { method: 'DELETE', headers }).catch(() => {}),
  ];
  if (emailLower) {
    cleanups.push(
      fetchFn(`${baseDoc}/invites/${encodeURIComponent(emailLower)}`, { method: 'DELETE', headers }).catch(() => {})
    );
  }
  await Promise.all(cleanups);
  return true;
}

export async function adminListInvites({
  cfg = loadFirebaseConfig(),
  idToken,
  fetchFn = globalThis.fetch,
} = {}) {
  let token = idToken !== undefined ? idToken : sessionIdToken;
  if (!token && idToken === undefined && fetchFn === globalThis.fetch) {
    token = await ensureFreshIdToken(cfg, { forceRefresh: false });
  }
  if (!cfg?.projectId || !token || typeof fetchFn !== 'function') {
    throw new Error('Thiếu phiên đăng nhập Admin hợp lệ.');
  }
  const url = `${getBaseDoc(cfg)}:runQuery`;
  const res = await fetchFn(url, {
    method: 'POST',
    cache: 'no-store',
    headers: authHeaders(token),
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'invites' }],
        limit: 200,
      },
    }),
  });
  if (!res.ok) throw new Error(`Không tải được danh sách duyệt trước (HTTP ${res.status}).`);
  const rows = await res.json();
  return (Array.isArray(rows) ? rows : [])
    .filter((r) => r?.document?.fields)
    .map((r) => fromFirestoreFields(r.document.fields))
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

export async function adminAddInvite({
  email,
  note = '',
  adminEmail = loadAccount()?.email || ADMIN_EMAILS[0],
  cfg = loadFirebaseConfig(),
  idToken,
  fetchFn = globalThis.fetch,
} = {}) {
  const emailLower = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLower) || emailLower.length > 120) {
    throw new Error('Email Gmail không hợp lệ.');
  }
  let token = idToken !== undefined ? idToken : sessionIdToken;
  if (!token && idToken === undefined && fetchFn === globalThis.fetch) {
    token = await ensureFreshIdToken(cfg, { forceRefresh: false });
  }
  if (!cfg?.projectId || !token || typeof fetchFn !== 'function') {
    throw new Error('Thiếu phiên đăng nhập Admin hợp lệ.');
  }
  const payload = {
    email: emailLower,
    note: String(note || '').trim().slice(0, 200),
    createdAt: new Date().toISOString(),
    createdBy: String(adminEmail || ADMIN_EMAILS[0]).toLowerCase(),
  };
  const res = await fetchFn(`${getBaseDoc(cfg)}/invites/${encodeURIComponent(emailLower)}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify({ fields: toFirestoreFields(payload) }),
  });
  if (!res.ok) throw new Error(`Không thêm được email duyệt trước (HTTP ${res.status}).`);
  return payload;
}

export async function adminDeleteInvite({
  email,
  cfg = loadFirebaseConfig(),
  idToken,
  fetchFn = globalThis.fetch,
} = {}) {
  const emailLower = String(email || '').trim().toLowerCase();
  if (!emailLower) throw new Error('Thiếu email cần thu hồi.');
  let token = idToken !== undefined ? idToken : sessionIdToken;
  if (!token && idToken === undefined && fetchFn === globalThis.fetch) {
    token = await ensureFreshIdToken(cfg, { forceRefresh: false });
  }
  if (!cfg?.projectId || !token || typeof fetchFn !== 'function') {
    throw new Error('Thiếu phiên đăng nhập Admin hợp lệ.');
  }
  const res = await fetchFn(`${getBaseDoc(cfg)}/invites/${encodeURIComponent(emailLower)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok && res.status !== 404) {
    throw new Error(`Không thu hồi được email duyệt trước (HTTP ${res.status}).`);
  }
  return true;
}
