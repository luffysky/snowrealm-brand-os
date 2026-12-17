import { neon } from '@neondatabase/serverless';
import { timingSafeEqual } from 'node:crypto';

// Cloudflare Workers AI image generation for the design department.
// Model: @cf/black-forest-labs/flux-1-schnell
// Free quota: 10,000 Neurons/day per Cloudflare account (resets 00:00 UTC),
// roughly 100-200 FLUX schnell images/day depending on steps/size.
// Token lives ONLY in Vercel env vars; never in repo or frontend.
const MODEL = process.env.CLOUDFLARE_IMAGE_MODEL || '@cf/black-forest-labs/flux-1-schnell';
const TIMEOUT_MS = 60000;
const MAX_PROMPT = 800;

function isAdmin(req) {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected) return null;
  const a = Buffer.from(String(req.headers['x-admin-token'] || ''));
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
function configured() {
  return !!(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN);
}
async function db() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) return null;
  const sql = neon(url);
  await sql`CREATE TABLE IF NOT EXISTS bo_tasks (id SERIAL PRIMARY KEY,title TEXT NOT NULL,who TEXT NOT NULL,status TEXT NOT NULL DEFAULT '待辦',created_at TIMESTAMPTZ DEFAULT now())`;
  await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS image TEXT DEFAULT ''`;
  await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS deliverable TEXT DEFAULT ''`;
  await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS provider TEXT DEFAULT ''`;
  await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS model TEXT DEFAULT ''`;
  await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ`;
  await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS deliver_ms INT DEFAULT 0`;
  await sql`CREATE TABLE IF NOT EXISTS bo_events (id SERIAL PRIMARY KEY,task_id INT,task_title TEXT,who TEXT,type TEXT NOT NULL,detail TEXT DEFAULT '',created_at TIMESTAMPTZ DEFAULT now())`;
  await sql`CREATE TABLE IF NOT EXISTS bo_kv (key TEXT PRIMARY KEY,value JSONB NOT NULL)`;
  return sql;
}
const qTasks = sql => sql`SELECT id,title AS t,who,stage,purpose,deliver,status AS s,need_approval AS need,output,error_reason,image,provider,model,delivered_at,deliver_ms,(deliverable<>'') AS has_deliverable,length(deliverable) AS deliverable_chars FROM bo_tasks ORDER BY id`;
const qEvents = sql => sql`SELECT id,task_id,task_title,who,type,detail,created_at FROM bo_events ORDER BY id DESC LIMIT 60`;

async function generate(prompt) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(
      'https://api.cloudflare.com/client/v4/accounts/' +
        encodeURIComponent(process.env.CLOUDFLARE_ACCOUNT_ID) +
        '/ai/run/' + MODEL,
      { method: 'POST',
        headers: { 'Content-Type': 'application/json',
          Authorization: 'Bearer ' + process.env.CLOUDFLARE_API_TOKEN },
        body: JSON.stringify({ prompt, steps: 4 }),
        signal: ctrl.signal });
    const ct = r.headers.get('content-type') || '';
    if (!r.ok) throw new Error('HTTP ' + r.status);
    if (ct.includes('image/')) {
      const buf = Buffer.from(await r.arrayBuffer());
      return 'data:' + ct.split(';')[0] + ';base64,' + buf.toString('base64');
    }
    const d = await r.json().catch(() => null);
    const b64 = d?.result?.image;
    if (!b64) throw new Error('回傳無圖片');
    return 'data:image/jpeg;base64,' + b64;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('逾時（' + TIMEOUT_MS / 1000 + ' 秒）');
    throw e;
  } finally { clearTimeout(timer); }
}

export default async function handler(req, res) {
  if (req.method === 'GET') {
    // Status only: configured or not, never token values.
    return res.json({ provider: 'Cloudflare Workers AI', model: MODEL,
      configured: configured(), quota: '10,000 Neurons/天（免費，00:00 UTC 重置）' });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  const admin = isAdmin(req);
  if (admin === null) return res.status(503).json({ error: 'writes disabled: ADMIN_TOKEN not set' });
  if (!admin) return res.status(401).json({ error: 'unauthorized' });
  const b = req.body || {};
  const prompt = String(b.prompt || '').trim().slice(0, MAX_PROMPT);
  if (!prompt) return res.status(400).json({ error: 'prompt required' });
  const title = String(b.title || b.t || '').slice(0, 160);
  const who = String(b.who || '顧姐').slice(0, 40);
  if (!configured()) {
    return res.status(503).json({ error:
      'Cloudflare 生圖未設定，未執行。請在 Cloudflare dashboard 建 Workers AI API token，' +
      '並在 Vercel 環境變數設定 CLOUDFLARE_ACCOUNT_ID 與 CLOUDFLARE_API_TOKEN 後重新部署。' });
  }
  const sql = await db();
  try {
    const t0 = Date.now();
    const image = await generate(prompt);
    const ms = Date.now() - t0;
    let tasks = null, events = null;
    if (sql) {
      let taskId = null;
      if (title) {
        const rows = await sql`SELECT id FROM bo_tasks WHERE title=${title} ORDER BY id DESC LIMIT 1`;
        taskId = rows[0]?.id ?? null;
        if (taskId) await sql`UPDATE bo_tasks SET image=${image} WHERE id=${taskId}`;
      }
      await sql`INSERT INTO bo_kv(key,value)VALUES(${'image:' + (taskId || Date.now())},
        ${JSON.stringify({ prompt, who, model: MODEL, at: new Date().toISOString() })}::jsonb)
        ON CONFLICT(key)DO UPDATE SET value=EXCLUDED.value`;
      await sql`INSERT INTO bo_events(task_id,task_title,who,type,detail)VALUES(
        ${taskId},${title},${who},'狀態變更',
        ${('AI 生圖完成・Cloudflare ' + MODEL + '・' + ms + 'ms・提示詞：' + prompt).slice(0, 500)})`;
      tasks = await qTasks(sql); events = await qEvents(sql);
    }
    return res.json({ ok: true, provider: 'Cloudflare Workers AI', model: MODEL, ms, image, tasks, events });
  } catch (e) {
    const reason = 'AI 生圖失敗：' + String(e.message || e).slice(0, 160);
    if (sql && title) {
      try {
        const rows = await sql`SELECT id FROM bo_tasks WHERE title=${title} ORDER BY id DESC LIMIT 1`;
        await sql`INSERT INTO bo_events(task_id,task_title,who,type,detail)VALUES(
          ${rows[0]?.id ?? null},${title},${who},'錯誤',${reason.slice(0, 500)})`;
      } catch { /* event log best-effort */ }
    }
    return res.status(502).json({ error: reason });
  }
}
