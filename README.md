# SnowRealm Brand OS — 造界所 AI 品牌公司

一整套行銷核心引擎：先無中生有生成品牌，再診斷優化。不是診斷工具，是 AI 品牌公司的完整作業系統。

## 結構

```
packages/skills/   19 個 skill 模組（入口 brand-os + 18 專長）+ brand-profile 共用品牌檔案
apps/shell/        AI 品牌公司外殼（虛擬辦公室 + 操作後台）
assets/            總部大樓與角色概念圖
docs/              藍圖、公司規章、員工設定、架構、角色動畫規格
scripts/           驗證工具
```

## 核心原則

- 入口先問目的：流量曝光還是成交率；再查有無品牌：沒有從 0 搭建，有才分析優化
- 客戶資料留在本機，不回傳、無遙測；直連廣告平台 API 只屬服務版
- 不保證排名、流量、詢盤、銷售或廣告成效；目標是量測，不是承諾
- 報價、合約、付款、對外發布、預算須經負責人批准

## 驗證

```
python3 scripts/validate.py
```

## 狀態

- 內核 19 skill 已完成並通過 validate；未在真 Codex / Claude Code 實裝測觸發
- 外殼原型已完成（五層縮放：園區→整棟樓→樓層→房間→個人）；正式版 Next.js + Supabase + Vercel
- 角色動畫：Live2D 式 WebGL 多圖層變形，角色圖由外部生成後自動分離組裝（見 docs/character-animation-spec.md）
- 定價為建議價，未經市場驗證，未上架

© SnowRealm. All rights reserved.
