import { neon } from '@neondatabase/serverless';

// Full AI deliverable (markdown) for one task. Read-only, same public
// demo-data policy as /api/state GET; writes stay behind ADMIN_TOKEN.
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'method not allowed' });
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) return res.status(503).json({ error: 'DATABASE_URL not set' });
  const id = Number(req.query?.id || 0);
  const title = String(req.query?.title || '').slice(0, 160);
  if (!id && !title) return res.status(400).json({ error: 'id or title required' });
  try {
    const sql = neon(url);
    await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS deliverable TEXT DEFAULT ''`;
    await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS provider TEXT DEFAULT ''`;
    await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS model TEXT DEFAULT ''`;
    await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ`;
    await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS deliver_ms INT DEFAULT 0`;
    const rows = id
      ? await sql`SELECT id,title,who,stage,purpose,deliver,status,output,deliverable,provider,model,delivered_at,deliver_ms,image FROM bo_tasks WHERE id=${id} LIMIT 1`
      : await sql`SELECT id,title,who,stage,purpose,deliver,status,output,deliverable,provider,model,delivered_at,deliver_ms,image FROM bo_tasks WHERE title=${title} ORDER BY id DESC LIMIT 1`;
    const t = rows[0];
    if (!t) return res.status(404).json({ error: 'task not found' });
    const full = t.deliverable || '';
    return res.json({
      id: t.id, title: t.title, who: t.who, stage: t.stage, purpose: t.purpose,
      deliver: t.deliver, status: t.status, summary: t.output || '',
      content: full || t.output || '',
      legacy: !full && !!t.output,
      provider: t.provider || '', model: t.model || '',
      delivered_at: t.delivered_at, ms: t.deliver_ms || 0,
      image: t.image || ''
    });
  } catch (e) {
    return res.status(500).json({ error: 'internal error' });
  }
}
