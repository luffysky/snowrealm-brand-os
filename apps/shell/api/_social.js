// 造界所外殼 × Social OS 接線（2026-12-19）：
// 社群類交付物批准後同步到 Social OS 建立草稿（Threads/IG pending 待審核排程、
// 小紅書大陸人工草稿），不直接發布。密鑰只在後端 env，前端不碰。
const SOCIAL_RE = /社群|貼文|發文|Threads|Instagram|\bIG\b|小紅書|抖音|排程表|內容排程/i;
export function isSocialTask(t) {
  if (!t) return false;
  return t.stage === '分發' || t.who === '糖糖' ||
    SOCIAL_RE.test(`${t.title || t.t || ''} ${t.deliver || ''}`);
}
export function socialConfigured() {
  return Boolean(process.env.OFFICE_INTEGRATION_SECRET);
}
const base = () => (process.env.SOCIAL_OS_URL || 'https://social-os.snowrealm.pet').replace(/\/$/, '');

export async function syncTaskToSocial(sql, task) {
  if (!socialConfigured()) return { ok: false, error: 'OFFICE_INTEGRATION_SECRET 未設定，整合未啟用' };
  const text = (task.deliverable || task.output || '').trim() ||
    `${task.title}\n交付：${task.deliver || '—'}`;
  const r = await fetch(`${base()}/api/integrations/office`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-integration-secret': process.env.OFFICE_INTEGRATION_SECRET },
    body: JSON.stringify({
      sourceTaskId: String(task.id), title: task.title, who: task.who,
      stage: task.stage, purpose: task.purpose, text,
    }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || `Social OS ${r.status}`);
  const ref = (d.drafts || []).map(x => `${x.platform}:${x.status}`).join(' ');
  await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS social_status TEXT DEFAULT ''`;
  await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS social_ref TEXT DEFAULT ''`;
  await sql`UPDATE bo_tasks SET social_status='已同步', social_ref=${ref} WHERE id=${task.id}`;
  await sql`INSERT INTO bo_events(task_id,task_title,who,type,detail)
    VALUES(${task.id},${task.title},${task.who},'狀態變更',${('Social OS 草稿已建立（待審核排程）：' + ref).slice(0, 300)})`;
  return { ok: true, drafts: d.drafts, ref };
}

export async function fetchSocialStatus() {
  if (!socialConfigured()) return { ok: false, configured: false, error: 'OFFICE_INTEGRATION_SECRET 未設定' };
  const r = await fetch(`${base()}/api/integrations/office`, {
    headers: { 'x-integration-secret': process.env.OFFICE_INTEGRATION_SECRET },
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || `Social OS ${r.status}`);
  return { configured: true, ...d };
}
