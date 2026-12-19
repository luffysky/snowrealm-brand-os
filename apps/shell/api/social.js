import { neon } from '@neondatabase/serverless';
import { timingSafeEqual } from 'node:crypto';
import { fetchSocialStatus, isSocialTask, syncTaskToSocial } from './_social.js';

// GET：Social OS 排程狀態＋成效（糖糖桌子／社群部入口、月報回流用，唯讀彙總）
// POST {title}：手動同步單一社群任務（管理員），批准時 state.js 也會自動同步。
function isAdmin(req) {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected) return null;
  const a = Buffer.from(String(req.headers['x-admin-token'] || ''));
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      try { return res.json(await fetchSocialStatus()); }
      catch (e) { return res.json({ ok: false, configured: true, error: String(e.message || e).slice(0, 200) }); }
    }
    if (req.method === 'POST') {
      const admin = isAdmin(req);
      if (admin === null) return res.status(503).json({ error: 'writes disabled: ADMIN_TOKEN not set' });
      if (!admin) return res.status(401).json({ error: 'unauthorized' });
      const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
      if (!url) return res.status(503).json({ error: 'DATABASE_URL not set' });
      const sql = neon(url);
      const title = String((req.body || {}).title || '').slice(0, 160);
      const rows = await sql`SELECT id,title,who,stage,purpose,deliver,output,deliverable FROM bo_tasks WHERE title=${title} ORDER BY id DESC LIMIT 1`;
      if (!rows.length) return res.status(404).json({ error: 'task not found' });
      if (!isSocialTask(rows[0])) return res.status(400).json({ error: '非社群類任務，不同步' });
      const out = await syncTaskToSocial(sql, rows[0]);
      return res.json(out);
    }
    return res.status(405).json({ error: 'method not allowed' });
  } catch (e) { return res.status(500).json({ error: String(e.message || 'internal error').slice(0, 200) }); }
}
