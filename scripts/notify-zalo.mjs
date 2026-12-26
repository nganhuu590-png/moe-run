import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_ENV_PATH = 'C:\\Users\\nganh\\.gemini\\antigravity\\scratch\\zalo-agy-bridge\\.env';
const DEFAULT_REPORT_PATH = path.resolve('D:/appchaybo/duanaaa/REPORT.md');
const MAX_CHARS = 1800;

function parseEnvFile(filePath) {
  const out = {};
  if (!fs.existsSync(filePath)) return out;
  const raw = fs.readFileSync(filePath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

function truncateText(text, limit) {
  const s = String(text || '').trim();
  return s.length <= limit ? s : s.slice(0, limit - 3) + '...';
}

async function main() {
  const env = parseEnvFile(process.env.ZALO_ENV_PATH || DEFAULT_ENV_PATH);
  const token = env.ZALO_BOT_TOKEN || '';
  const chatId = env.ALLOWED_CHAT_ID || '';
  const baseUrl = (env.ZALO_API_BASE || 'https://bot-api.zaloplatforms.com').replace(/\/+$/, '');

  if (!token || !chatId) {
    console.error('ZALO_ERR: Missing ZALO_BOT_TOKEN or ALLOWED_CHAT_ID in bridge .env');
    process.exit(1);
  }

  let message = process.argv.slice(2).join(' ').trim();
  if (!message && fs.existsSync(DEFAULT_REPORT_PATH)) {
    message = fs.readFileSync(DEFAULT_REPORT_PATH, 'utf8');
  }
  const safeText = truncateText(message, MAX_CHARS);
  if (!safeText) {
    console.error('ZALO_ERR: Empty message');
    process.exit(1);
  }

  const endpoint = `${baseUrl}/bot${token}/sendMessage`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text: safeText }),
    signal: AbortSignal.timeout(20_000),
  });

  const bodyText = await res.text();
  let ok = res.ok;
  let desc = '';
  try {
    const json = JSON.parse(bodyText);
    if (typeof json.ok === 'boolean') ok = ok && json.ok;
    if (json.description) desc = String(json.description);
    else if (json.error_code) desc = `code=${json.error_code}`;
  } catch {
    desc = 'non-json response';
  }

  if (!ok) {
    console.error(`ZALO_FAIL HTTP=${res.status} ok=${ok}${desc ? ` (${desc})` : ''}`);
    process.exit(1);
  }

  console.log(`ZALO_OK HTTP=${res.status} ok=true chars=${safeText.length}`);
}

main().catch((err) => {
  // Never leak URLs or secrets in error messages
  console.error(`ZALO_ERR: ${err?.name || 'Error'}`);
  process.exit(1);
});
