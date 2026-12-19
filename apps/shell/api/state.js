import { neon } from '@neondatabase/serverless';
import { timingSafeEqual } from 'node:crypto';
import { isSocialTask, syncTaskToSocial } from './_social.js';
const STAGES=['會議','收案','研究','策略','生成','品管','分發','成交','月報複測'];
const STATUS=['待辦','待處理','待命','進行中','待批准','完成','錯誤'];
const EVENTS=['派工','推進','批准','退回','完成','刪除','狀態變更','錯誤'];
const MAX_TASKS=500;
function isAdmin(req){const expected=process.env.ADMIN_TOKEN;
 if(!expected)return null;const a=Buffer.from(String(req.headers['x-admin-token']||''));
 const b=Buffer.from(expected);return a.length===b.length&&timingSafeEqual(a,b)}
const seed=[
 ['一頁式服務頁報價草稿（健診 NT$8,800？）','葵葵','收案','成交','需求摘要＋報價草稿','進行中',true],
 ['競品與客群證據表（附來源與日期）','阿默','研究','曝光','競品證據表＋客群原話','進行中',false],
 ['彙整本週派工與交付進度','恆哥','策略','成交','派工計畫＋進度彙整','進行中',false],
 ['造界所健檢 44/85 後的定位與訊息架構','高老師','策略','成交','定位句＋訊息支柱＋漏斗修法','進行中',false],
 ['品牌故事與服務頁核心文案','青青','生成','成交','語氣指南＋核心文案','待命',false],
 ['社群第一週內容排程','糖糖','分發','曝光','第一週內容＋排程表','進行中',false],
 ['GEO 模組 AI 可見度稽核','小白','品管','曝光','稽核報告＋修復清單','待命',false],
 ['廣告漏斗數據判讀','Leo','成交','成交','CPA／ROAS 判讀＋下一步','待命',false],
 ['數據月報與下一步建議','阿算','月報複測','成交','月報＋一個下一步','待命',false]];
const seedCoins={'恆哥':20000,'顧姐':20000,'高老師':16000,'葵葵':12000,'阿默':12000,'青青':12000,'Leo':12000,'阿算':12000,'糖糖':8000,'小白':8000};
async function db(){const url=process.env.DATABASE_URL||process.env.POSTGRES_URL;
 if(!url)return null;const sql=neon(url);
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
 await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS social_status TEXT DEFAULT ''`;
 await sql`ALTER TABLE bo_tasks ADD COLUMN IF NOT EXISTS social_ref TEXT DEFAULT ''`;
 await sql`CREATE TABLE IF NOT EXISTS bo_events (id SERIAL PRIMARY KEY,task_id INT,task_title TEXT,who TEXT,type TEXT NOT NULL,detail TEXT DEFAULT '',created_at TIMESTAMPTZ DEFAULT now())`;
 await sql`CREATE TABLE IF NOT EXISTS bo_coins (name TEXT PRIMARY KEY,balance INT NOT NULL DEFAULT 0)`;
 await sql`CREATE TABLE IF NOT EXISTS bo_kv (key TEXT PRIMARY KEY,value JSONB NOT NULL)`;
 await sql`DELETE FROM bo_tasks a USING bo_tasks b WHERE a.title=b.title AND a.id>b.id`;
 const flag=await sql`SELECT value FROM bo_kv WHERE key='seed_v2'`;
 if(flag.length===0){await sql`DELETE FROM bo_tasks`;
  for(const[t,who,stage,purpose,deliver,status,need]of seed)
   await sql`INSERT INTO bo_tasks(title,who,stage,purpose,deliver,status,need_approval)VALUES(${t},${who},${stage},${purpose},${deliver},${status},${need})`;
  await sql`INSERT INTO bo_kv(key,value)VALUES('seed_v2','true'::jsonb) ON CONFLICT(key)DO NOTHING`;}
 const[{c}]=await sql`SELECT count(*)::int AS c FROM bo_coins`;
 if(c===0)for(const[name,bal]of Object.entries(seedCoins))
  await sql`INSERT INTO bo_coins(name,balance)VALUES(${name},${bal})`;
 return sql}
const q=sql=>sql`SELECT id,title AS t,who,stage,purpose,deliver,status AS s,need_approval AS need,output,error_reason,image,provider,model,delivered_at,deliver_ms,(deliverable<>'') AS has_deliverable,length(deliverable) AS deliverable_chars,social_status,social_ref FROM bo_tasks ORDER BY id`;
const qe=sql=>sql`SELECT id,task_id,task_title,who,type,detail,created_at FROM bo_events ORDER BY id DESC LIMIT 60`;
async function log(sql,title,who,type,detail){const r=await sql`SELECT id FROM bo_tasks WHERE title=${title} ORDER BY id DESC LIMIT 1`;await sql`INSERT INTO bo_events(task_id,task_title,who,type,detail)VALUES(${r[0]?.id??null},${title},${who||''},${EVENTS.includes(type)?type:'狀態變更'},${String(detail||'').slice(0,300)})`}
export default async function handler(req,res){
 const sql=await db();
 if(!sql)return res.status(503).json({error:'DATABASE_URL not set'});
 try{
  if(req.method==='GET'){const tasks=await q(sql);
   const rows=await sql`SELECT name,balance FROM bo_coins`;
   return res.json({tasks,events:await qe(sql),coins:Object.fromEntries(rows.map(r=>[r.name,r.balance])),source:'neon',serverTime:new Date().toISOString()})}
  if(req.method==='POST'){const admin=isAdmin(req);
   if(admin===null)return res.status(503).json({error:'writes disabled: ADMIN_TOKEN not set'});
   if(!admin)return res.status(401).json({error:'unauthorized'});
   const b=req.body||{},title=String(b.t||b.title||'').slice(0,160);
   if(b.action==='add'&&title&&b.who){
    const[{n}]=await sql`SELECT count(*)::int AS n FROM bo_tasks`;
    if(n>=MAX_TASKS)return res.status(409).json({error:'task limit reached'});
    await sql`INSERT INTO bo_tasks(title,who,stage,purpose,deliver,status,need_approval)VALUES(${title},${String(b.who).slice(0,40)},${STAGES.includes(b.stage)?b.stage:'收案'},${b.purpose==='曝光'?'曝光':'成交'},${String(b.deliver||'—').slice(0,200)},${STATUS.includes(b.s)?b.s:'進行中'},${!!b.need})`;await log(sql,title,b.who,'派工',b.stage||'');
   }else if(b.action==='update'&&title){
    await sql`UPDATE bo_tasks SET stage=${STAGES.includes(b.stage)?b.stage:'收案'},status=${STATUS.includes(b.status)?b.status:'進行中'},need_approval=${!!b.need},output=COALESCE(${b.output===undefined?null:String(b.output).slice(0,500)},output),error_reason=COALESCE(${b.error_reason===undefined?null:String(b.error_reason).slice(0,300)},error_reason) WHERE title=${title}`;await log(sql,title,b.who,b.eventType||(b.status==='完成'?'完成':'推進'),(b.stage||'')+' '+(b.status||''));
    if(b.eventType==='批准'){try{const rows=await sql`SELECT id,title,who,stage,purpose,deliver,output,deliverable FROM bo_tasks WHERE title=${title} ORDER BY id DESC LIMIT 1`;
     if(rows.length&&isSocialTask(rows[0]))await syncTaskToSocial(sql,rows[0])}catch(e){
     await log(sql,title,b.who,'錯誤','Social OS 同步失敗：'+String(e.message||e).slice(0,160))}}
   }else if(b.action==='delete'&&title){
    await log(sql,title,b.who,'刪除','');await sql`DELETE FROM bo_tasks WHERE title=${title}`;
   }else if(b.action==='status'&&title&&STATUS.includes(b.status)){
    await sql`UPDATE bo_tasks SET status=${b.status},error_reason=${String(b.error_reason||'').slice(0,300)} WHERE title=${title}`;await log(sql,title,b.who,b.status==='錯誤'?'錯誤':'狀態變更',b.error_reason||b.status);
   }else return res.status(400).json({error:'bad action'});
   return res.json({tasks:await q(sql),events:await qe(sql),source:'neon',serverTime:new Date().toISOString()})}
  return res.status(405).json({error:'method not allowed'});
 }catch(e){return res.status(500).json({error:'internal error'})}}
