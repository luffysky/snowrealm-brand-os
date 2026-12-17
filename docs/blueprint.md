# AI 品牌公司藍圖：組織圖 × Brand OS 17 個 skill 對照 × 9 人 MVP

版本：2026-12-17
狀態：內部規劃草案，承接 Brand OS 既有規劃；名稱、定價、ads/edm 包裝方式仍待 Lin 拍板。對外不承諾排名、流量、成交或廣告成效。

## 一句話結論

不要做 20 個聊天機器人假裝員工。做 **1 個總指揮＋部門專員＋共用 brand-profile＋品管／人類關卡**。
Brand OS 現有 17 個 skill 已覆蓋策略、內容、社群、商務與 GEO 的大半骨架；真正缺的是讓它像「公司」而不是工具包的三個職位：**客戶經理、研究員、數據分析師**，再加一個不拆賣的**創意總監／品管**角色。

## 組織圖

```text
                         Lin（老闆／最終批准）
                                  │
                    總指揮 Orchestrator（brand-os）
          先問目的：曝光 or 成交 → 查有無品牌 → 派工 → 彙整交付
                                  │
        ┌──────────────┬──────────┴──────────┬──────────────┐
     前台部門        策略部門              創意／內容部門      成長／成交部門
  客戶經理*        研究員*                創意總監／品管*     社群經理
  報價跟進         品牌策略師             文案                廣告投手
  專案進度         命名                   視覺方向            SEO/GEO 專員
                                          網站文案            KOL／活動
                                                              CRM／商務自動化
                                                              數據分析師*
                                  │
                    共用大腦：brand-profile.json＋BRAND.md
                    所有專員共讀共寫，不重複訪談、不各說各話
                                  │
              人類關卡：對外發布、預算、簽約收款、商標／宣稱合規、最終品味定版
```

`*` ＝目前缺口或需新增／強化，不是現有 17 個 skill 已完整覆蓋。

## 職位 × 現有 skill 對照表

| 部門 | AI 員工 | 對應現有 skill／模組 | 狀態 | 交付物 |
|---|---|---|---|---|
| 總指揮 | 總經理 Orchestrator | `brand-os`（Complete 專屬） | 已規劃，未建 | 派工計畫、進度彙整、最終交付包 |
| 前台 | 客戶經理 Account | 無完整對應；`quote-followup` 只管報價後跟進 | **缺口 1** | 訪談紀錄、需求摘要、報價草稿、進度回報、結案摘要 |
| 策略 | 市場研究員 | `competitor-map` 部分覆蓋競品 | **缺口 2：需強化** | 競品證據表、客群原話、搜尋／評論證據、來源與日期 |
| 策略 | 品牌策略師 | `brand-strategy`＋`brand-audit`＋`marketing-funnel-audit` | 已規劃 | 定位、STP、訊息架構、漏斗漏洞與修法 |
| 策略 | 命名專員 | `naming-lab` | 已規劃 | 命名候選、網域／帳號可用性提示；商標僅提示自行查核 |
| 創意 | 創意總監／品管 | 無獨立 skill；應內建 orchestrator＋各 skill 品管清單 | **缺口 3：不拆賣** | 一致性檢查、禁用詞／誇大宣稱攔截、退回修改意見 |
| 創意 | 文案 | `brand-voice`＋`brand-story`＋`website-copy` | 已規劃 | 品牌故事、語氣指南、網站／銷售頁文案 |
| 創意 | 視覺設計方向 | `visual-brief` | 已規劃；最終定版需人審 | 色彩字體規格、版型方向、品牌手冊範本 |
| 內容 | 社群經理 | `social-engine`＋`content-repurpose`＋`schedule-ops` | 已規劃 | 內容支柱、月行事曆、多平台版本、排程表 |
| 成長 | 廣告投手 | `ads-engine`（執行模組，包裝待拍板） | 已規劃，未定包裝 | 受眾、素材方向、預算分配、CPC/CPA/ROAS 判讀 |
| 成長 | EDM 經營 | `edm-engine`（執行模組，包裝待拍板） | 已規劃，未定包裝 | 名單分群、主旨內容、寄送節奏、開信點擊判讀 |
| 成長 | SEO/GEO 專員 | `geo-visibility`（GEO Toolkit） | **已有實品** | 健檢、robots、llms.txt、Schema、修復順序 |
| 成長 | KOL／活動經理 | `kol-outreach`＋`campaign-planner` | 已規劃 | KOL 名單、邀約話術、活動檔期與 KPI |
| 成交 | CRM／商務自動化 | `lead-automation`＋`quote-followup` | 已規劃 | 詢問分類、CRM 建檔、報價與未回覆追蹤 |
| 成交 | 數據分析師 | 無獨立 skill | **缺口 4** | baseline、月報、漏斗判讀、下一輪只改哪一層 |
| 後台 | 財務／法務 | 不做 AI 員工 | 人類負責 | 簽約、收款、發票、商標與廣告合規最終判斷 |

17 個 skill 清單核對：brand-audit、brand-strategy、competitor-map、naming-lab、visual-brief、brand-voice、website-copy、social-engine、content-repurpose、lead-automation、quote-followup、geo-visibility、brand-story、marketing-funnel-audit、campaign-planner、schedule-ops、kol-outreach。ads-engine／edm-engine 為額外執行模組，是否單買、併入 Complete 或只做服務月費，待拍板。

## 三個缺口怎麼補（不膨脹成新產品線）

### 1. 客戶經理：先做 orchestrator 的前台模式，不急著拆賣
- 輸入：客戶一句需求、既有素材、預算與時程。
- 動作：先問目的（曝光／成交）、查有無品牌、整理需求摘要、產報價草稿與交付清單、排里程碑。
- 護欄：不自行承諾業績、不自行降價、不代替 Lin 簽約收款；報價與對外訊息先給 Lin 批准。
- 為什麼重要：沒有前台，後面 17 個 skill 再強，也只是工具箱；有前台，才是「接案的公司」。

### 2. 研究員：強化 competitor-map，不另開泛用研究工具
- 每個競品結論附公開來源連結與查證日期；查不到就標「無法查證」，不用模型想像補齊。
- 客群痛點優先用真實原話：評論、社群留言、訪談紀錄；推測必須標記「AI 推測待確認」。
- 產出直接寫回 brand-profile 的 `competitors[]` 與 `audience.pain`，供策略與文案接力。

### 3. 數據分析師：先做月報範本＋判讀規則，不假裝直連後台
- skill 版維持既定口徑：買家把數據貼進自己的 AI 對話，本機判讀、不回傳、無遙測；直連 Meta／Google Ads API 只屬服務版。
- 每月只回答四件事：跟 baseline 比變了什麼、哪一層漏斗最漏、證據是什麼、下個月只改哪一件事。
- 指標對齊入口目的：曝光型看自然流量／AI 引用／觸及；成交型看詢問、轉換、廣告費效率。目標量測，不寫保證。

### 品管／創意總監：內建，不拆賣
- 檢查定位句、語氣、禁用詞、證據來源、誇大宣稱、行動入口是否一致。
- 不合格就退回對應專員並寫明改哪裡，不自己重寫全部，避免總指揮變成萬能文案。
- 視覺最終定版、對外發布、預算支出由 Lin 批准。

## 9 人 MVP（先跑起來，不要一次建完整公司）

| # | MVP 員工 | 用哪個 skill／模式 | 第一版只做到 |
|---|---|---|---|
| 1 | 總指揮 | `brand-os` orchestrator 精簡版 | 問目的、查有無品牌、派工、彙整 |
| 2 | 客戶經理 | orchestrator 前台模式（新） | 需求摘要、報價草稿、進度回報 |
| 3 | 研究員 | `competitor-map` 強化版 | 競品證據表、客群原話、來源日期 |
| 4 | 策略師 | `brand-strategy`＋`brand-audit` | 定位、訊息架構、健檢評分 |
| 5 | 文案 | `brand-voice`＋`brand-story` | 語氣指南、品牌故事、核心文案 |
| 6 | 社群經理 | `social-engine`＋`content-repurpose` | 內容支柱、首月行事曆、多平台稿 |
| 7 | 廣告投手 | `ads-engine` 精簡判讀 | 受眾／素材建議、預算與成效判讀 |
| 8 | SEO/GEO 專員 | `geo-visibility`（已有） | 健檢與修復清單 |
| 9 | CRM＋數據 | `lead-automation`＋`quote-followup`＋月報範本（新） | 詢問跟進、baseline、月報判讀 |

MVP 刻意先不做：完整視覺識別定版、KOL 大規模外聯、活動執行、影音製作、直連廣告／CRM API。這些等有付費客戶與真實數據再補，避免先建一間沒案子的公司。

## 一個案子怎麼跑（工作流）

1. **收案**：客戶經理問目的、預算、時程、既有素材 → 需求摘要＋報價草稿 → Lin 批准。
2. **研究**：研究員查競品與客群證據 → 寫入 brand-profile，推測標記清楚。
3. **策略**：策略師定定位、受眾、訊息支柱；有品牌者先跑 audit／漏斗篩漏洞。
4. **生成**：文案產故事與核心文案；社群產內容支柱與首月行事曆；GEO 補 AI 搜尋曝光基礎。
5. **品管**：創意總監模式查一致性、證據與宣稱風險 → Lin 批准對外版本。
6. **分發**：社群／EDM／廣告只打漏斗補不上的那一層；未審核內容不自動發布。
7. **成交**：詢問進 CRM、報價跟進、未回覆提醒；價格與承諾不由 AI 自行更改。
8. **複測**：數據分析師用同一口徑對 baseline，月報只給下一輪一個優先修正。
9. **寫回**：所有結論、素材、成效寫回 brand-profile，下一位專員不用重問。

## 建置順序（接既有 Brand OS 批次，不另起爐灶）

1. **第一批（Starter）**：brand-profile＋brand-audit＋brand-strategy＋brand-voice；同時把「客戶經理前台模式」寫進 orchestrator 規格，入口先問目的、查有無品牌。
2. **第二批（Creator）**：brand-story＋marketing-funnel-audit＋social-engine＋content-repurpose；competitor-map 強化證據格式可提前併入研究員角色。
3. **第三批**：campaign-planner＋schedule-ops＋kol-outreach＋lead-automation＋quote-followup＋competitor-map＋naming-lab＋visual-brief＋website-copy。
4. **第四批（Complete）**：ads-engine＋edm-engine（包裝拍板後）＋orchestrator 完整版＋產業配方＋Studio 白牌；數據月報範本在有第一個付費客戶前先以服務交付形式驗證，再決定是否拆成 skill。
5. **驗證方式**：用造界所自己當第一個客戶跑完整月，留下需求摘要、定位、內容、GEO、詢問與月報的真實紀錄；賣的是「AI 品牌公司跑過一輪的證據」，不是組織圖本身。

## 支持性分析 vs 對立性視角

支持：你已有 GEO 實品、17 個 skill 規劃、brand-profile 共用核心與三客群配方，骨架比從零想像完整；補上前台、研究證據與數據月報，就能從 skill 包升級成公司敘事，服務固定包也更好賣。

對立：組織圖很容易變成自我感動的簡報。客戶不買「你有幾個 AI 員工」，只買定位變清楚、內容持續產出、詢問有人跟進、月底看得懂成效。若第一個月沒有真實案子跑完整流程，先擴編只會增加維護成本。先跑 9 人 MVP、用造界所自己驗證，再決定哪些職位值得拆賣。

## 待 Lin 拍板

1. ~~客戶經理、研究員強化、數據月報：先做內建模式／範本（建議），還是各拆一個新 skill 賣？~~ **已拍板（2026-12-17）：直接補、內建不拆賣。** 已寫入 brand-os-starter 的 brand-os 入口 references（account-manager／research-evidence／data-monthly-report／qc-creative-director）。
2. ads-engine／edm-engine 包裝：單買、併入 Complete、或只做服務月費模組？（既有待拍板項）
3. MVP 第一個客戶：用造界所自己跑完整月（建議），還是直接找第一位付費健診客戶邊跑邊修？
