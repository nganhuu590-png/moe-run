// Offline-First Google Account & Cloud Leaderboard Sync for Moe Run (0 dependencies).
// Runs 100% offline with local account + pending sync queue.
// When user configures Firebase (apiKey/authDomain/projectId) and signs in with Google while online,
// automatically syncs profile, Zodiac rank, and run history to Firestore via REST API.

export const ACCOUNT_KEY = 'moe_run_account_v1';
export const FIREBASE_CFG_KEY = 'moe_run_firebase_cfg_v1';
export const SYNC_STATE_KEY = 'moe_run_sync_state_v1';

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

// Dynamic Google Sign-In via Firebase Auth ESM (only invoked on explicit user tap while online)
export async function signInWithGoogleFirebase(cfg = loadFirebaseConfig()) {
  if (!cfg || !cfg.apiKey || !cfg.authDomain || !cfg.projectId) {
    throw new Error('Chưa gắn cấu hình Firebase — hãy nhập API Key, Auth Domain, Project ID trước.');
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('Đang tắt mạng — hãy bật Wi-Fi/4G để đăng nhập Google.');
  }
  const [{ initializeApp, getApps }, { getAuth, GoogleAuthProvider, signInWithPopup }] = await Promise.all([
    import(`${FIREBASE_SDK_BASE}/firebase-app.js`),
    import(`${FIREBASE_SDK_BASE}/firebase-auth.js`),
  ]);
  const app = getApps().length ? getApps()[0] : initializeApp(cfg);
  const auth = getAuth(app);
  const provider = new GoogleAuthProvider();
  const cred = await signInWithPopup(auth, provider);
  const user = cred.user;
  const idToken = await user.getIdToken();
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
