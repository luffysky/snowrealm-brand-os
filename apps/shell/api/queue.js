import { timingSafeEqual } from 'node:crypto';
import { db, executeTask, isAdmin, qTasks, qEvents } from './ai.js';

// Cloud auto-execution queue. Triggered by Vercel Cron (Authorization:
// Bearer CRON_SECRET) or by the signed-in shell (x-admin-token).
// Guards: max 2 tasks per run, max 40 successful AI runs per rolling
// 24h (free-tier protection), max 3 attempts per task with backoff.
// Resting shift never runs: lead-post tasks transfer to the same post's
// on-duty colleague before execution.
const MAX_PER_RUN = 2;
const DAILY_CAP = 40;
const MAX_ATTEMPTS = 3;

// Lead posts: [early, middle, night] names (mirror of shell SHIFT_STAFF).
const LEAD_SHIFTS = [
  ['恆哥', '吳建宏', '鄭凱文'], ['葵葵', '林佳怡', '陳思妤'],
  ['阿默', '張志豪', '劉冠廷'], ['高老師', '王建國', '李文哲'],
  ['青青', '黃雅婷', '徐子涵'], ['糖糖', '蔡依庭', '楊子萱'],
  ['Leo', '謝承恩', '洪偉哲'], ['小白', '許庭瑋', '郭子睿'],
  ['阿算', '曾俊傑', '廖建廷'], ['顧姐', '宋雅雯', '韓子儀']
];
function taipeiShift() {
  const h = Number(new Intl.DateTimeFormat('en-US',
    { timeZone: 'Asia/Taipei', hour: 'numeric', hour12: false }).format(new Date())) % 24;
  return h >= 8 && h < 16 ? 0 : h >= 16 ? 1 : 2;
}
function onDutyWho(who) {
  const post = LEAD_SHIFTS.find(names => names.includes(who));
  return post ? post[taipeiShift()] : who;
}
function cronOk(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const a = Buffer.from(String(req.headers.authorization || ''));
  const b = Buffer.from('Bearer ' + secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST')
    return res.status(405).json({ error: 'method not allowed' });
  const admin = isAdmin(req);
  if (!cronOk(req) && admin !== true)
    return res.status(admin === null && !process.env.CRON_SECRET ? 503 : 401)
      .json({ error: 'unauthorized: set CRON_SECRET or send admin token' });
  const sql = await db();
  if (!sql) return res.status(503).json({ error: 'DATABASE_URL not set' });
  try {
    const done = await sql`SELECT count(*)::int AS n FROM bo_events
      WHERE detail LIKE 'AI 執行完成%' AND created_at > now() - interval '24 hours'`;
    const usedToday = done[0]?.n || 0;
    if (usedToday >= DAILY_CAP)
      return res.json({ ok: true, ran: 0, usedToday, cap: DAILY_CAP, note: 'daily free-tier cap reached' });
    const rows = await sql`SELECT * FROM bo_tasks
      WHERE status IN ('待辦','待命','錯誤')
        AND coalesce(attempts,0) < ${MAX_ATTEMPTS}
        AND (next_retry IS NULL OR next_retry <= now())
      ORDER BY id LIMIT ${MAX_PER_RUN}`;
    const results = [];
    for (const task of rows) {
      if (usedToday + results.filter(r => r.ok).length >= DAILY_CAP) break;
      const who = onDutyWho(task.who);
      if (who !== task.who) {
        await sql`UPDATE bo_tasks SET who=${who} WHERE id=${task.id}`;
        await sql`INSERT INTO bo_events(task_id,task_title,who,type,detail)
          VALUES(${task.id},${task.title},${who},'交接',${('原派 ' + task.who + ' 休息，自動轉交同崗位當班 ' + who + ' 執行').slice(0, 500)})`;
        task.who = who;
      }
      await sql`INSERT INTO bo_events(task_id,task_title,who,type,detail)
        VALUES(${task.id},${task.title},${task.who},'自動執行','佇列自動派工，員工自行執行')`;
      const r = await executeTask(sql, task);
      if (!r.ok) {
        const attempts = (task.attempts || 0) + 1;
        const backoffMin = attempts * 15;
        await sql`UPDATE bo_tasks SET attempts=${attempts},
          next_retry=now() + (${backoffMin} || ' minutes')::interval WHERE id=${task.id}`;
        await sql`INSERT INTO bo_events(task_id,task_title,who,type,detail)
          VALUES(${task.id},${task.title},${task.who},'重試排程',
            ${('第 ' + attempts + '/' + MAX_ATTEMPTS + ' 次失敗，' + backoffMin + ' 分鐘後自動重試').slice(0, 500)})`;
      }
      results.push({ id: task.id, title: task.title, who: task.who, ok: r.ok, provider: r.provider || null });
    }
    return res.json({ ok: true, ran: results.length, results, usedToday, cap: DAILY_CAP,
      tasks: await qTasks(sql), events: await qEvents(sql) });
  } catch (e) {
    return res.status(500).json({ error: 'internal error' });
  }
}
