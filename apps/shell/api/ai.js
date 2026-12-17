import { neon } from '@neondatabase/serverless';
import { timingSafeEqual } from 'node:crypto';

// Free-tier AI fallback chain (Chinese tasks first):
// Zhipu GLM -> Gemini -> Groq -> SiliconFlow -> ModelScope -> OpenRouter.
// Keys live ONLY in Vercel env vars; never in repo or frontend.
// Unset key = provider skipped. Mainland platforms need real-name
// verification; their keys are set later by the account holder.
const TIMEOUT_MS = 20000;
const ROLES = {
  '董事長': '公司最終決策者，批准報價、對外發布、預算與合約',
  '小妍': '執行長，日常營運與大陸市場負責人',
  '恆哥': '總指揮：先問目的（曝光或成交）、查有無品牌、派工、彙整交付',
  '葵葵': '客戶經理：訪談收案、需求摘要、報價草稿、進度回報',
  '阿默': '研究員：競品與客群證據，附來源與查證日期，沒證據就標未驗證',
  '高老師': '品牌策略師：定位、訊息架構、漏斗修法',
  '青青': '文案：品牌故事、服務頁文案、語氣指南，台灣用詞',
  '糖糖': '社群經理：社群內容、趨勢追蹤、排程',
  'Leo': '廣告投手：先看 CPA 再談感覺，漏斗數據判讀',
  '小白': 'SEO/GEO 專員：AI 可見度稽核、robots／llms.txt，不保證排名或引用',
  '阿算': 'CRM＋數據分析師：月報只給一個下一步',
  '顧姐': '創意總監／品管：紅筆巡邏，退件給具體修改'
};
const STAGE_GUIDE = {
  '會議': '整理會議結論：目的、負責人、交付物與下一步行動',
  '收案': '整理需求摘要、缺漏資訊清單與下一步確認問題',
  '研究': '整理證據表，區分已驗證事實／假設／推測，缺來源標未驗證',
  '策略': '給定位與訊息架構，含支持性分析與對立性視角',
  '生成': '直接產出可交付草稿，台灣用詞，不捏造績效',
  '品管': '逐項檢查並列出退件修改清單，具體到句子',
  '分發': '給通路排程與每篇內容草稿',
  '成交': '給成交路徑、報價或數據判讀與下一步行動',
  '月報複測': '彙整數據，只給一個下一步建議'
};
const BRAND_PROFILE = '造界所 / SnowRealm：一整套行銷核心引擎，先生成再優化；入口先問目的（曝光或成交），再查有無品牌。健檢 44/85、行動入口 3/15；AI 搜尋曝光因服務頁未上線列無法驗證。不捏造績效、不保證排名／流量／成交。';

export function isAdmin(req) {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected) return null;
  const a = Buffer.from(String(req.headers['x-admin-token'] || ''));
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
function providers() {
  return [
    // Zhipu GLM Flash models are officially listed free (open.bigmodel.cn).
    { name: '智譜GLM', key: process.env.ZHIPU_API_KEY, model: process.env.ZHIPU_MODEL || 'glm-4.7-flash',
      url: 'https://open.bigmodel.cn/api/paas/v4/chat/completions' },
    { name: 'Gemini', key: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL || 'gemini-2.5-flash' },
    { name: 'Groq', key: process.env.GROQ_API_KEY, model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
      url: 'https://api.groq.com/openai/v1/chat/completions' },
    // SiliconFlow: models <=9B are permanently free; pick by the official
    // free label in the model plaza, override via SILICONFLOW_MODEL.
    { name: '矽基流動', key: process.env.SILICONFLOW_API_KEY, model: process.env.SILICONFLOW_MODEL || 'Qwen/Qwen3-8B',
      url: 'https://api.siliconflow.cn/v1/chat/completions' },
    // ModelScope API-Inference: OpenAI-compatible, needs Alibaba Cloud
    // real-name binding; model pool changes, override via MODELSCOPE_MODEL.
    { name: '魔搭', key: process.env.MODELSCOPE_API_KEY, model: process.env.MODELSCOPE_MODEL || 'Qwen/Qwen3-8B',
      url: 'https://api-inference.modelscope.cn/v1/chat/completions' },
    { name: 'OpenRouter', key: process.env.OPENROUTER_API_KEY, model: process.env.OPENROUTER_MODEL || 'openrouter/free',
      url: 'https://openrouter.ai/api/v1/chat/completions' }
  ];
}
async function fetchJson(url, opts) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(url, { ...opts, signal: ctrl.signal });
    const text = await r.text();
    let data = null;
    try { data = JSON.parse(text); } catch { /* keep null */ }
    if (!r.ok) {
      const msg = data?.error?.message || data?.error || text.slice(0, 160);
      throw new Error('HTTP ' + r.status + ' ' + String(msg).slice(0, 160));
    }
    return data;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('逾時（' + TIMEOUT_MS / 1000 + ' 秒）');
    throw e;
  } finally { clearTimeout(timer); }
}
async function callProvider(p, prompt) {
  if (p.name === 'Gemini') {
    const d = await fetchJson(
      'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(p.model) + ':generateContent',
      { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': p.key },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { maxOutputTokens: 2048, temperature: 0.7 } }) });
    return d?.candidates?.[0]?.content?.parts?.map(x => x.text || '').join('').trim();
  }
  const d = await fetchJson(p.url,
    { method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + p.key },
      body: JSON.stringify({ model: p.model, max_tokens: 2048, temperature: 0.7,
        messages: [{ role: 'user', content: prompt }] }) });
  return d?.choices?.[0]?.message?.content?.trim();
}
export async function db() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) return null;
  const sql = neon(url);
  await sql`CREATE TABLE IF NOT EXISTS bo_tasks (id SERIAL PRIMARY KEY,title TEXT NOT NULL,who TEXT NOT NULL,status TEXT NOT NULL DEFAULT '待辦',created_at TIMESTAMPTZ DEFAULT now())`;
  await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS stage TEXT DEFAULT '收案'`;
  await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS purpose TEXT DEFAULT '成交'`;
  await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS deliver TEXT DEFAULT '—'`;
  await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS need_approval BOOLEAN DEFAULT false`;
  await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS output TEXT DEFAULT ''`;
  await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS error_reason TEXT DEFAULT ''`;
 await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS image TEXT DEFAULT ''`;
  await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS deliverable TEXT DEFAULT ''`;
  await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS provider TEXT DEFAULT ''`;
  await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS model TEXT DEFAULT ''`;
  await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ`;
  await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS deliver_ms INT DEFAULT 0`;
  await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS attempts INT DEFAULT 0`;
  await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS next_retry TIMESTAMPTZ`;
  await sql`CREATE TABLE IF NOT EXISTS bo_events (id SERIAL PRIMARY KEY,task_id INT,task_title TEXT,who TEXT,type TEXT NOT NULL,detail TEXT DEFAULT '',created_at TIMESTAMPTZ DEFAULT now())`;
  return sql;
}
export const qTasks = sql => sql`SELECT id,title AS t,who,stage,purpose,deliver,status AS s,need_approval AS need,output,error_reason,image,provider,model,delivered_at,deliver_ms,(deliverable<>'') AS has_deliverable,length(deliverable) AS deliverable_chars FROM bo_tasks ORDER BY id`;
export const qEvents = sql => sql`SELECT id,task_id,task_title,who,type,detail,created_at FROM bo_events ORDER BY id DESC LIMIT 60`;

export async function executeTask(sql, task) {
  const list = providers();
  const title = task.title;
const configured = list.filter(p => p.key);
const missing = list.filter(p => !p.key).map(p => p.name);
if (!configured.length) {
  const reason = '六家 AI 均未設定 key（' + missing.join('、') + '），未執行。請在 Vercel 環境變數設定 ZHIPU_API_KEY／GEMINI_API_KEY／GROQ_API_KEY／SILICONFLOW_API_KEY／MODELSCOPE_API_KEY／OPENROUTER_API_KEY（大陸平台需實名）後重新部署。';
  await sql`UPDATE bo_tasks SET status='錯誤',error_reason=${reason} WHERE id=${task.id}`;
  await sql`INSERT INTO bo_events(task_id,task_title,who,type,detail)VALUES(${task.id},${title},${task.who},'錯誤',${reason.slice(0, 500)})`;
  return { ok:false, code:503, error:reason, missing };
}
await sql`UPDATE bo_tasks SET status='進行中',need_approval=false,error_reason='' WHERE id=${task.id}`;
const prompt = [
  '你是造界所 AI 品牌公司的員工「' + task.who + '」，職責：' + (ROLES[task.who] || '依任務階段交付') + '。',
  'brand-profile 摘要：' + BRAND_PROFILE,
  '任務：' + task.title,
  '階段：' + task.stage + '（' + (STAGE_GUIDE[task.stage] || '依階段交付') + '）',
  '目的：' + (task.purpose || '成交') + '；交付物：' + (task.deliver || '—'),
  '用繁體中文（台灣用詞）直接產出交付內容，不要前言寒暄；區分已驗證事實與假設；不捏造數據、不保證成效；需要董事長批准的事項（報價／發布／預算）標明待批准。'
].join('\n');
const failures = [];
for (const p of configured) {
  const t0 = Date.now();
  try {
    const output = await callProvider(p, prompt);
    if (!output) throw new Error('回傳內容為空');
    const ms = Date.now() - t0;
    const full = output.slice(0, 30000);
    const summary = output.replace(/[#>*`|_-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180);
    await sql`UPDATE bo_tasks SET status='待批准',need_approval=true,output=${summary},deliverable=${full},provider=${p.name},model=${p.model},delivered_at=now(),deliver_ms=${ms},error_reason='',attempts=0,next_retry=NULL WHERE id=${task.id}`;
    await sql`INSERT INTO bo_events(task_id,task_title,who,type,detail)VALUES(${task.id},${title},${task.who},'狀態變更',${('AI 執行完成・' + p.name + ' ' + p.model + '・' + ms + 'ms').slice(0, 500)})`;
    return { ok:true, provider:p.name, model:p.model, ms, output:summary, deliverable_chars:full.length, skipped:missing, failures };
  } catch (e) {
    failures.push(p.name + '：' + String(e.message || e).slice(0, 200));
  }
}
const reason = 'AI 執行失敗（' + failures.join('；') + '）' + (missing.length ? '；未設定：' + missing.join('、') : '');
await sql`UPDATE bo_tasks SET status='錯誤',error_reason=${reason.slice(0, 300)} WHERE id=${task.id}`;
await sql`INSERT INTO bo_events(task_id,task_title,who,type,detail)VALUES(${task.id},${title},${task.who},'錯誤',${reason.slice(0, 500)})`;
return { ok:false, code:502, error:reason, failures, missing };
}

export default async function handler(req, res) {
  const list = providers();
  if (req.method === 'GET') {
    // Connection status only: configured or not, never key values.
    return res.json({ providers: list.map(p => ({ name: p.name, model: p.model, configured: !!p.key })) });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  const admin = isAdmin(req);
  if (admin === null) return res.status(503).json({ error: 'writes disabled: ADMIN_TOKEN not set' });
  if (!admin) return res.status(401).json({ error: 'unauthorized' });
  const sql = await db();
  if (!sql) return res.status(503).json({ error: 'DATABASE_URL not set' });
  try {
    const b = req.body || {};
    const title = String(b.title || b.t || '').slice(0, 160);
    if (!title) return res.status(400).json({ error: 'title required' });
    const rows = await sql`SELECT * FROM bo_tasks WHERE title=${title} ORDER BY id DESC LIMIT 1`;
    const task = rows[0];
    if (!task) return res.status(404).json({ error: 'task not found' });
    const r = await executeTask(sql, task);
    const payload = { ...r, tasks: await qTasks(sql), events: await qEvents(sql) };
    return r.ok ? res.json(payload) : res.status(r.code || 502).json(payload);
  } catch (e) {
    return res.status(500).json({ error: 'internal error' });
  }
}
