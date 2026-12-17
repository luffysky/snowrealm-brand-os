import { neon } from '@neondatabase/serverless';

const seedTasks = [
  { t: '造界所品牌健檢', who: '恆哥', s: '進行中' },
  { t: 'GEO 模組上架檢查', who: '小白', s: '待批准' },
  { t: '社群第一週內容', who: '糖糖', s: '待辦' },
];
const seedCoins = { '恆哥': 20000, '葵葵': 12000, '阿默': 12000, '高老師': 16000,
  '青青': 12000, '糖糖': 8000, 'Leo': 12000, '小白': 8000, '阿算': 12000, '顧姐': 20000 };

async function db() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) return null;
  const sql = neon(url);
  await sql`CREATE TABLE IF NOT EXISTS bo_tasks (
    id SERIAL PRIMARY KEY, title TEXT NOT NULL, who TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT '待辦', created_at TIMESTAMPTZ DEFAULT now())`;
  await sql`CREATE TABLE IF NOT EXISTS bo_coins (
    name TEXT PRIMARY KEY, balance INT NOT NULL DEFAULT 0)`;
  await sql`CREATE TABLE IF NOT EXISTS bo_kv (
    key TEXT PRIMARY KEY, value JSONB NOT NULL)`;
  const [{ n }] = await sql`SELECT count(*)::int AS n FROM bo_tasks`;
  if (n === 0) for (const t of seedTasks)
    await sql`INSERT INTO bo_tasks (title, who, status) VALUES (${t.t}, ${t.who}, ${t.s})`;
  const [{ c }] = await sql`SELECT count(*)::int AS c FROM bo_coins`;
  if (c === 0) for (const [name, bal] of Object.entries(seedCoins))
    await sql`INSERT INTO bo_coins (name, balance) VALUES (${name}, ${bal})`;
  return sql;
}

export default async function handler(req, res) {
  const sql = await db();
  if (!sql) return res.status(503).json({ error: 'DATABASE_URL not set: connect Neon in Vercel Storage' });
  try {
    if (req.method === 'GET') {
      const tasks = await sql`SELECT title AS t, who, status AS s FROM bo_tasks ORDER BY id`;
      const coinRows = await sql`SELECT name, balance FROM bo_coins`;
      const coins = Object.fromEntries(coinRows.map(r => [r.name, r.balance]));
      return res.json({ tasks, coins, source: 'neon' });
    }
    if (req.method === 'POST') {
      const { action, title, who, status } = req.body || {};
      if (action === 'add' && title && who)
        await sql`INSERT INTO bo_tasks (title, who, status) VALUES (${String(title).slice(0,120)}, ${String(who).slice(0,40)}, '待辦')`;
      else if (action === 'status' && title && status)
        await sql`UPDATE bo_tasks SET status = ${String(status).slice(0,20)} WHERE title = ${String(title).slice(0,120)}`;
      else return res.status(400).json({ error: 'bad action' });
      const tasks = await sql`SELECT title AS t, who, status AS s FROM bo_tasks ORDER BY id`;
      return res.json({ tasks, source: 'neon' });
    }
    return res.status(405).json({ error: 'method not allowed' });
  } catch (e) {
    return res.status(500).json({ error: String(e.message || e).slice(0, 200) });
  }
}
