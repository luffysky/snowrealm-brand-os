# 架構

## 內核（packages/skills）
1 個 orchestrator（brand-os）+ 專長部門 skill + 共用 brand-profile + QC/批准閘門。
四個部門模式內建於入口：客戶經理、研究員、數據月報、創意總監/QC，不拆賣。
GEO 模組引用既有 GEO Toolkit，不重做。

## 外殼（apps/shell）
- 原型：託管 web app，虛擬辦公室 + 操作後台共用狀態（派工、批准、brand-profile、月報、雪幣薪資、規章）
- 五層語意縮放：L0 園區 / L1 整棟樓（預設全屏）/ L2 樓層 / L3 房間 / L4 個人
- 場景只留浮動控制，其餘進選單抽屜
- 正式版：Next.js + TypeScript + Tailwind + Supabase (PostgreSQL/Auth) + Vercel
- 資料模型：employees / tasks / approvals / brand_profile / metrics / snowcoin_ledger

## 角色渲染
2.5D 等角場景 + Live2D 式 WebGL 多圖層網格變形。
閒置動畫在本機運算，不呼叫 AI、不燒 token。
