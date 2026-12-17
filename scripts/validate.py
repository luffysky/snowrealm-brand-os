#!/usr/bin/env python3
"""Brand OS 全套交付檢查：description 單行/長度/消歧、檔案齊全、範例標記。"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "packages" / "skills"
REPO = Path(__file__).resolve().parent.parent
SKILLS = ["brand-os", "brand-audit", "brand-strategy", "brand-voice", "competitor-map", "naming-lab", "visual-brief", "website-copy", "social-engine", "content-repurpose", "lead-automation", "quote-followup", "brand-story", "marketing-funnel-audit", "campaign-planner", "schedule-ops", "kol-outreach", "ads-engine", "edm-engine"]
REQUIRED = [
    
    "brand-profile/SPEC.md", "brand-profile/brand-profile-template.md",
    "sample/brand-profile.md", "sample/brand-audit-report.md",
    "brand-os/references/profile-fields.md",
    "brand-os/references/interview-questions.md",
    "brand-audit/references/scoring-rubric.md",
    "brand-audit/references/report-template.md",
    "brand-strategy/references/interview-questions.md",
    "brand-voice/references/voice-template.md",
    "brand-os/references/account-manager.md",
    "brand-os/references/research-evidence.md",
    "brand-os/references/data-monthly-report.md",
    "brand-os/references/qc-creative-director.md",
]
errors = []

for rel in REQUIRED:
    if not (ROOT / rel).is_file():
        errors.append(f"缺檔案：{rel}")

for skill in SKILLS:
    path = ROOT / skill / "SKILL.md"
    if not path.is_file():
        errors.append(f"缺 SKILL.md：{skill}")
        continue
    text = path.read_text(encoding="utf-8")
    m = re.search(r"^---\n(.*?)\n---", text, re.S)
    if not m:
        errors.append(f"{skill}：無 frontmatter")
        continue
    fm = m.group(1)
    name = re.search(r"^name:\s*(\S+)", fm, re.M)
    if not name or name.group(1) != skill:
        errors.append(f"{skill}：name 與資料夾不符")
    desc_lines = [ln for ln in fm.splitlines() if ln.startswith("description:")]
    if len(desc_lines) != 1:
        errors.append(f"{skill}：description 必須單行（找到 {len(desc_lines)} 行）")
        continue
    desc = desc_lines[0].split("description:", 1)[1].strip().strip('"')
    if len(desc) > 1024:
        errors.append(f"{skill}：description {len(desc)} 字元 > 1024")
    if "Not for" not in desc:
        errors.append(f"{skill}：description 缺消歧句 Not for")
    if not re.search(r"[一-鿿]", desc) or not re.search(r"[A-Za-z]{4,}", desc):
        errors.append(f"{skill}：description 需含繁中與英文觸發詞")
    for needle in ["Pre-delivery QA", "誠實界線", "不保證"]:
        if needle not in text:
            errors.append(f"{skill}：內文缺「{needle}」")
    print(f"{skill}: description {len(desc)} 字元")

sample = (ROOT / "sample/brand-profile.md").read_text(encoding="utf-8")
if "待確認" not in sample:
    errors.append("sample profile 未標待確認")
report = (ROOT / "sample/brand-audit-report.md").read_text(encoding="utf-8")
scores = [int(x) for x in re.findall(r"\| [^|]+ \| (\d+)/\d+ \|", report)]
total = re.search(r"總分：(\d+) / (\d+)", report)
if total and sum(scores) != int(total.group(1)):
    errors.append(f"範例報告總分不符：逐項合計 {sum(scores)} vs 總分 {total.group(1)}")
else:
    print(f"sample audit: 逐項 {scores} 合計 {sum(scores)}")

for path in ROOT.rglob("*.md"):
    text = path.read_text(encoding="utf-8")
    for bad in ["保證流量", "保證成交", "保證排名", "example.com"]:
        # 禁用詞表與誠實界線中提及「不保證/禁用」屬正常，只抓肯定承諾寫法
        for line in text.splitlines():
            if bad in line and not re.search(r"不|禁|無|沒有|避免|不要", line):
                errors.append(f"{path.relative_to(ROOT)}：疑似保證式承諾「{line.strip()[:60]}」")

if errors:
    print("\nFAIL:")
    for e in errors:
        print(" -", e)
    sys.exit(1)
print("\nALL CHECKS PASSED")
