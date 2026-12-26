// SVG Metallic Rank Badges & Dynamic Aura Metadata for Moe Run v25 (0 dependencies, 100% offline).
// 10 Physique Super Tiers: Bronze Initiate -> Mythic Golden Dragon.

const RANK_THEMES = {
  1: { aura: '#94a3b8', glow: 'rgba(148,163,184,0.30)', accent: '#cbd5e1', lo: '#334155', bg: 'radial-gradient(circle at 30% 20%, rgba(148,163,184,0.16), rgba(14,16,21,0.94) 68%)', cls: 'rank-tier-1' },
  2: { aura: '#a3e635', glow: 'rgba(163,230,53,0.36)', accent: '#d9f99d', lo: '#365314', bg: 'radial-gradient(circle at 30% 20%, rgba(163,230,53,0.18), rgba(14,16,21,0.94) 68%)', cls: 'rank-tier-2' },
  3: { aura: '#fb923c', glow: 'rgba(251,146,60,0.40)', accent: '#fed7aa', lo: '#7c2d12', bg: 'radial-gradient(circle at 30% 20%, rgba(251,146,60,0.20), rgba(14,16,21,0.94) 68%)', cls: 'rank-tier-3' },
  4: { aura: '#2dd4bf', glow: 'rgba(45,212,191,0.42)', accent: '#99f6e4', lo: '#115e59', bg: 'radial-gradient(circle at 30% 20%, rgba(45,212,191,0.20), rgba(14,16,21,0.94) 68%)', cls: 'rank-tier-4' },
  5: { aura: '#38bdf8', glow: 'rgba(56,189,248,0.45)', accent: '#bae6fd', lo: '#0c4a6e', bg: 'radial-gradient(circle at 30% 20%, rgba(56,189,248,0.22), rgba(14,16,21,0.94) 68%)', cls: 'rank-tier-5' },
  6: { aura: '#60a5fa', glow: 'rgba(96,165,250,0.48)', accent: '#dbeafe', lo: '#1e3a8a', bg: 'radial-gradient(circle at 30% 20%, rgba(96,165,250,0.24), rgba(14,16,21,0.94) 68%)', cls: 'rank-tier-6' },
  7: { aura: '#a78bfa', glow: 'rgba(167,139,250,0.52)', accent: '#ede9fe', lo: '#4c1d95', bg: 'radial-gradient(circle at 30% 20%, rgba(167,139,250,0.26), rgba(14,16,21,0.94) 68%)', cls: 'rank-tier-7' },
  8: { aura: '#f97316', glow: 'rgba(249,115,22,0.55)', accent: '#ffedd5', lo: '#7c2d12', bg: 'radial-gradient(circle at 30% 20%, rgba(249,115,22,0.28), rgba(14,16,21,0.94) 68%)', cls: 'rank-tier-8' },
  9: { aura: '#ff2a3c', glow: 'rgba(255,42,60,0.62)', accent: '#fecdd3', lo: '#881337', bg: 'radial-gradient(circle at 30% 20%, rgba(255,42,60,0.32), rgba(14,16,21,0.95) 68%)', cls: 'rank-tier-9' },
  10: { aura: '#facc15', glow: 'rgba(250,204,21,0.72)', accent: '#fef08a', lo: '#713f12', bg: 'radial-gradient(circle at 30% 20%, rgba(250,204,21,0.32), rgba(255,42,60,0.14) 44%, rgba(10,11,15,0.96) 78%)', cls: 'rank-tier-10' },
};

export function getRankThemeMeta(tierNum = 1) {
  const n = Math.max(1, Math.min(10, Math.floor(Number(tierNum) || 1)));
  return RANK_THEMES[n] || RANK_THEMES[1];
}

function getEmblemPaths(tierNum, accent) {
  switch (tierNum) {
    case 1: // Bronze Initiate — Chevron
      return `<path d="M36 56 L50 42 L64 56" fill="none" stroke="${accent}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M40 66 L50 56 L60 66" fill="none" stroke="${accent}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity="0.75"/>`;
    case 2: // Iron Flex — Twin Chevrons + Dot
      return `<path d="M33 52 L50 36 L67 52" fill="none" stroke="${accent}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M37 64 L50 51 L63 64" fill="none" stroke="${accent}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
              <circle cx="50" cy="30" r="3.5" fill="${accent}"/>`;
    case 3: // Flame — Mid Tier
      return `<path d="M50 28 C58 38 66 44 65 56 C64 65 57 72 50 72 C43 72 36 65 35 56 C34 46 42 40 44 35 C45 41 48 42 50 28 Z" fill="${accent}" opacity="0.92"/>
              <path d="M50 46 C54 51 57 55 56 61 C55 66 52 68 50 68 C48 68 45 66 44 61 C44 55 47 51 50 46 Z" fill="#fff7ed" opacity="0.85"/>`;
    case 4: // Lightning Bolt
      return `<polygon points="54,27 36,53 49,53 45,73 65,46 52,46" fill="${accent}"/>`;
    case 5: // Diamond Aegis
      return `<polygon points="50,27 68,50 50,73 32,50" fill="none" stroke="${accent}" stroke-width="4"/>
              <polygon points="50,36 60,50 50,64 40,50" fill="${accent}" opacity="0.85"/>`;
    case 6: // Elite Wings
      return `<path d="M50 38 L24 30 L31 46 L42 48 L34 59 L50 56 L66 59 L58 48 L69 46 L76 30 Z" fill="${accent}" opacity="0.9"/>
              <circle cx="50" cy="49" r="5.5" fill="#fff"/>`;
    case 7: // Beast Star Crest
      return `<polygon points="50,27 56,42 72,43 60,53 64,69 50,60 36,69 40,53 28,43 44,42" fill="${accent}"/>
              <polygon points="50,38 54,48 46,48" fill="#1e1b4b"/>`;
    case 8: // War God Trident
      return `<path d="M50 26 V72 M36 33 V46 C36 53 44 54 50 54 C56 54 64 53 64 46 V33" fill="none" stroke="${accent}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
              <polygon points="50,22 44,32 56,32" fill="${accent}"/>
              <polygon points="36,27 31,35 41,35" fill="${accent}"/>
              <polygon points="64,27 59,35 69,35" fill="${accent}"/>`;
    case 9: // Super Crown
      return `<path d="M27 61 L31 36 L44 48 L50 30 L56 48 L69 36 L73 61 Z" fill="${accent}"/>
              <rect x="29" y="64" width="42" height="6" rx="3" fill="${accent}"/>
              <circle cx="50" cy="54" r="4" fill="#fff"/>`;
    case 10: // Mythic Golden Dragon Crest
    default:
      return `<path d="M50 20 L60 30 L74 26 L68 42 L80 48 L64 56 L68 72 L50 64 L32 72 L36 56 L20 48 L32 42 L26 26 L40 30 Z" fill="none" stroke="${accent}" stroke-width="2.4" opacity="0.9"/>
              <path d="M32 61 L35 37 L44 47 L50 28 L56 47 L65 37 L68 61 Z" fill="${accent}"/>
              <circle cx="50" cy="49" r="5" fill="#ff2a3c"/>
              <circle cx="50" cy="49" r="2.2" fill="#fff"/>`;
  }
}

export function renderRankBadgeSvg(tier = 1) {
  const tierNum = Math.max(1, Math.min(10, Math.floor(Number(typeof tier === 'object' ? tier?.tier : tier) || 1)));
  const th = getRankThemeMeta(tierNum);
  const gradId = `rb-g-${tierNum}`;
  const coreId = `rb-c-${tierNum}`;
  const outerRing = tierNum >= 7
    ? `<polygon points="50,3 88,24 88,76 50,97 12,76 12,24" fill="none" stroke="${th.aura}" stroke-width="2.2" opacity="0.85"/>`
    : '';
  const stars = tierNum >= 9
    ? `<circle cx="18" cy="24" r="2.2" fill="${th.accent}"/><circle cx="82" cy="24" r="2.2" fill="${th.accent}"/><circle cx="50" cy="8" r="2.6" fill="#fff"/>`
    : '';

  return `<svg class="rank-badge-svg" viewBox="0 0 100 100" role="img" aria-label="Huy hiệu bậc ${tierNum}">
    <defs>
      <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${th.accent}"/>
        <stop offset="45%" stop-color="${th.aura}"/>
        <stop offset="100%" stop-color="${th.lo}"/>
      </linearGradient>
      <radialGradient id="${coreId}" cx="50%" cy="32%" r="68%">
        <stop offset="0%" stop-color="#1f2536"/>
        <stop offset="100%" stop-color="#0a0c12"/>
      </radialGradient>
    </defs>
    ${outerRing}
    <path d="M50 9 L83 25 L80 65 C78 78 65 88 50 92 C35 88 22 78 20 65 L17 25 Z" fill="url(#${gradId})" stroke="${th.accent}" stroke-width="1.6"/>
    <path d="M50 16 L76 29 L73.5 63 C72 73 61 81.5 50 85 C39 81.5 28 73 26.5 63 L24 29 Z" fill="url(#${coreId})" stroke="${th.aura}" stroke-width="1.2" opacity="0.96"/>
    ${getEmblemPaths(tierNum, th.accent)}
    ${stars}
  </svg>`;
}
