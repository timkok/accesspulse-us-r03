#!/usr/bin/env python3
"""
Build Round 03 baseline dataset directly on top of R02 frozen snapshot (2026-12-01 11:30 ET),
without altering R01 (07:00 ET) or R02 (11:30 ET) frozen snapshots:
1) Adds verified R03 new primary event EVT-2026-022: UHC 2027-01-01 removes Leqvio specialist & standalone PCSK9 failure gates (2027D0101M).
2) Applies two primary-source audit corrections to R02 high-impact judgments (EVT-2026-019 & EVT-2026-006, plus EVT-2026-020 date precision) with full audit trail.
3) Populates 5 distinct timestamps, direct proof_url, prior_baseline_url, prep_owner/prep_action, executive_action, and evidence-grounded MBA discussion questions.
"""
import csv
import json
from pathlib import Path

ROOT = Path("/Users/tian/.gemini/antigravity/scratch/us-pharma-ci-workbench-r03")
DATA_DIR = ROOT / "data"
PUBLIC_DATA_DIR = ROOT / "public" / "data"
R02_SNAP = DATA_DIR / "snapshots" / "snapshot_2026-12-01_1130ET.json"
OUT_DB = DATA_DIR / "workbench_db.json"

db = json.loads(R02_SNAP.read_text(encoding="utf-8"))

# 1) Add new primary event EVT-2026-022 (UHC Leqvio 2027D0101M)
evt_22 = {
    "event_id": "EVT-2026-022",
    "primary_event_id": "EVT-2026-022",
    "title": "UnitedHealthcare Commercial & Individual Exchange Remove Leqvio (Inclisiran) Specialist Prescriber & Standalone Prior PCSK9 Failure Criteria Effective Jan 1, 2027 (Policy 2027D0101M)",
    "title_zh": "UHC 商业及个人交易所医疗福利政策将取消 Leqvio (Inclisiran, J1306) 指定专科处方与单列既往 PCSK9 失败要求（2027-01-01 生效）",
    "summary_2min": "UHC Commercial 与 Individual Exchange 共享新版医疗福利药品政策 2027D0101M（12 月更新公告第 57–59 页）规定，2027-01-01 起取消原发高脂血症/HeFH/ASCVD 及 HoFH 初用/续用对心脏科、内分泌科或血脂专科开方的限制，并删去初用单列的既往 PCSK9 失败/禁忌/不耐受证明；未用过 PCSK9 者仍须满足 LDL-C ≥ 55 mg/dL 及他汀/他汀不耐受条件，且仍关联 Site of Care 与不联用 PCSK9 抑制剂条款。",
    "old_state": "现行 2026-06-01 生效商业政策 2026D0101L（第 1–2 页）规定：初用与续用（含 HeFH/ASCVD/原发性高脂血症及 HoFH）均须由心脏科、内分泌科或血脂专科医生开方；初用还单列强制提交既往 PCSK9 治疗失败、有禁忌或不耐受的病历，且 LDL-C ≥ 55 mg/dL 为全员并列必选条件。",
    "new_state": "2027-01-01 起（共享模板 2027D0101M，合并归档 2026D0101L 与 IEXD0101.12）：全面删除上述三类专科限制及单列的既往 PCSK9 失败/禁忌/不耐受证明；原发性高脂血症/HeFH/ASCVD 初用改为满足「既往用过 PCSK9」或「LDL-C ≥ 55 mg/dL + ≥12 周他汀/他汀不耐受」两分支之一，续用与 HoFH 同步取消专科限制，但仍保留禁联用 PCSK9、FDA 剂量、≤12 个月授权与 Site of Care 关联政策。",
    "why_now": "UHC 在 2026 年 12 月完整版商业公告（第 57–59 页）及新政 PDF 2027D0101M（服务器 Last-Modified 11/30 14:08–14:16 ET，列入 12/01 汇总）首次公开 2027-01-01 生效文本；直接关系 Novartis Leqvio (J1306) 2027 Q1 商业与 Exchange 渠道从专科向初级保健/普通内科扩面的准入准备，但需实测院端 Buy-and-Bill 与表单上线是否匹配。",
    "time_uncertainty": None,
    "delta_category": "new_event",
    "proof_url": "https://www.uhcprovider.com/content/dam/provider/docs/public/policies/index/commercial/leqvio-01012027.pdf#page=1",
    "proof_locator": "2027D0101M P1–2（及 12 月完整公告 P57–59 左右对照栏）",
    "prior_baseline_url": "https://www.uhcprovider.com/content/dam/provider/docs/public/policies/comm-medical-drug/leqvio.pdf#page=2",
    "prior_baseline_label": "2026-06-01 旧版商业政策 2026D0101L 第 2 页",
    "prep_owner": "Market Access & Field Reimbursement (FRM) / Hub 团队",
    "prep_action": "2027-01-01 前更新商业/Exchange 渠道 PA 核对清单（删去非必要专科与单列 PCSK9 失败证明负担），核查目标诊所 Buy-and-Bill/Site of Care 输注路径，并于 1 月生效后用首批实测审批率验证 ePA 表单同步情况。",
    "executive_action": "请 Market Access 与 Field Access/Hub 负责人在 2027-01-01 前完成三项动作：(1) 按 2027D0101M 双分支重构院端 PA 资料包模板；(2) 盘点此前因「非指定专科」或「缺 PCSK9 失败史」被拒的商业/Exchange 目标诊所与 AIC 输注承接能力；(3) 2027 年 1 月上旬实测更新后 ePA 表单与首批通过率后再决定是否重配面向 PCP 的商业推广资源。",
    "mba_discussion_question": "如果你负责市场准入（Market Access）的工作，面对 UHC 取消 Leqvio 指定专科处方与单列 PCSK9 失败要求，哪些可核验的实证数据（如 Hub 拒付原因代码占比、ASO vs 标准计划渗透、PCP 诊所 Buy-and-Bill 与 Site of Care 承接率、2027 Q1 首交通过率）足以支持你正式调整商业与准入决策？",
    "is_weekend_event": False,
    "last_updated_run_id": "RUN-R03-INITIAL",
    "classification": "new_development",
    "classification_label": "新进展（R03 深度核验）",
    "window_bucket": "today_new",
    "is_effective_today": False,
    "is_in_7d_window": True,
    "is_in_90d_calendar": True,
    "dates": {
        "announcement_date": "2026-12-01",
        "announcement_date_precision": "day",
        "earliest_provable_public_time": "2026-11-30T14:08:53-05:00",
        "earliest_provable_public_precision": "datetime_et",
        "substantive_change_date": "2026-12-01",
        "substantive_change_precision": "day",
        "effective_date": "2027-01-01",
        "effective_date_precision": "day",
        "first_ingested_et": "2026-12-01T14:45:00-05:00",
        "price_applicability_period": "CY 2027 起（2027-01-01 生效，授权期 ≤ 12 个月）",
        "contract_year": "CY 2027",
        "comment_deadline": None,
    },
    "policy_status": "finalized",
    "policy_status_label": "已定案/待生效",
    "topics": ["Payer PA / Formulary", "Commercial & Exchange", "Specialty Medical Benefit"],
    "channels": ["Commercial", "Individual Exchange", "Medical Benefit (J1306)"],
    "impacted_entities": {
        "companies": ["Novartis", "UnitedHealthcare", "Amgen / Regeneron-Sanofi (PCSK9 参照)"],
        "products": ["Leqvio (inclisiran, J1306)", "Repatha", "Praluent", "Juxtapid (HoFH 禁联用)"],
        "payers": ["UnitedHealthcare Commercial", "UnitedHealthcare Individual Exchange"],
        "roles": ["Market Access", "Field Reimbursement (FRM)", "Payer Marketing", "Medical Affairs"],
    },
    "evidence_strength": "strong_primary",
    "evidence_strength_label": "强·四份官方原文逐条核对",
    "commercial_impact_score": 95,
    "urgency_score": 95,
    "ranking_rationale": "商业及 Exchange 双渠道准入门槛实质放宽（删除专科限制+单列 PCSK9 失败门槛），将于 31 天后（2027-01-01）生效，直接影响 J1306 处方端扩面与 Hub/PA 工作流。",
    "delta_from_prior_state": "相比 2026-06-01 版 2026D0101L，2027D0101M 合并 Commercial 与 Individual Exchange，删除全线指定专科处方限制与初用单列既往 PCSK9 失败证明，将 LDL-C ≥ 55 mg/dL 收归非 PCSK9 既往用药分支。",
    "analysis_chain": {
        "raw_facts": "[事实] 12 月完整商业公告（PDF 第 57–59 页，Last-Modified 2026-11-30 14:16 ET）与 2027D0101M（Last-Modified 2026-11-30 14:08 ET）列明：2027-01-01 起取消 Cardiologist/Endocrinologist/Lipid specialist 处方要求（覆盖初用、续用及 HoFH），并删除初用单列 PCSK9 失败/禁忌/不耐受证明，参考文献第 12 条纳入 2026 ACC/AHA 血脂指南。",
        "prior_state": "[此前状态] 2026-06-01 生效的 2026D0101L（第 1–2 页）强制上述三类专科开方，并在初用单列 PCSK9 失败/禁忌/不耐受证明及全员 LDL-C ≥ 55 mg/dL。",
        "key_delta": "[本次差异] 删除指定专科要求、单列 PCSK9 失败证明及 High Risk/Very High Risk 定义；原发性高脂血症/HeFH/ASCVD 初用改为两选一分支（既往用过 PCSK9，或 LDL-C ≥ 55 mg/dL + 他汀/不耐受记录）；保留不与 PCSK9/Juxtapid 联用及 Site of Care 关联。",
        "affected_mechanisms_and_roles": "对适用该政策的全科/普通内科及心脏/内分泌诊所，2027-01-01 起无须为已删除字段额外凑证明；但 Market Access/FRM 仍须核验他汀≥12 周或 PCSK9 既往史分支，并解决 J1306 诊所 Buy-and-Bill 与 Provider Administered Drugs – Site of Care 输注路径。",
        "commercial_implications": "[推断] 若此前区域内大量申请因非专科开方或缺少 PCSK9 失败史被卡单，这次删项有望缩短 PA 准备时间；但公告未披露预计批准率、销量增量或 GTN/返利交换，且 J1306 输注落地仍受诊所垫资与 Site of Care 制约。",
        "next_verification_steps": "2027-01-01 前用 Hub 历史拒付原因编码测算真实瓶颈占比；生效当天核对会员福利文本、ePA 表单同步及首月真实审批周转天数。",
    },
    "uncertainties": {
        "known_facts": "UHC Commercial 与 Individual Exchange 共享 2027D0101M 将于 2027-01-01 删除专科和单列 PCSK9 失败限制。",
        "missing_evidence": "缺少：1) 各 ASO 自保雇主会员合同例外比例；2) 2027-01-01 前端 ePA 表单同步上线时点；3) 历史因专科/PCSK9 失败被拒的真实 PA 占比；4) 政策变更是否伴随返利调整及非专科诊所 Site of Care 输注转化率。",
        "affected_decisions": "决定是否将现场准入（FRM）和商业推广预算从心血管专科进一步投向 PCP/综合内科。",
        "next_institution_and_doc": "内部 Hub/SP 拒付原因台账 + 2027-01-01 UHC Provider Portal 在线 PA 表单 & 重点会员福利说明书（SPD）。",
        "source_conflict_note": None,
    },
    "merged_duplicate_count": 0,
    "revision_history": [
        {
            "revision_id": "REV-R03-022-01",
            "timestamp_et": "2026-12-01T14:45:00-05:00",
            "change_type": "created",
            "summary": "R03 实测抓取并逐页核对 UHC 12 月完整商业公告（P57–59）、2027D0101M（P1–2/P6）及 2026D0101L 旧版基线（P1–2），补充入库。",
            "source_id": "SRC-UHC-LEQVIO-2027",
        }
    ],
}

new_claims_22 = [
    {
        "claim_id": "CLM-026",
        "event_id": "EVT-2026-022",
        "claim_text": "2027D0101M（Effective Jan 1, 2027）合并 Commercial 与 Individual Exchange，删除初用/续用及 HoFH 指定专科处方限制及单列 PCSK9 失败/禁忌/不耐受条件，并将 LDL-C ≥ 55 mg/dL 置于非 PCSK9 既往治疗分支内，仍关联 Site of Care。",
        "epistemic_tag": "fact",
        "source_id": "SRC-UHC-LEQVIO-2027",
        "institution": "UnitedHealthcare",
        "document_title": "Leqvio® (Inclisiran) – Commercial and Individual Exchange Medical Benefit Drug Policy (2027D0101M)",
        "published_date": "2026-11-30T14:08:53-05:00",
        "date_precision": "datetime_et",
        "locator": "P1–2 Application & Coverage Rationale; P6 Policy History (Last-Modified Nov 30 14:08:53 EST)",
        "direct_url": "https://www.uhcprovider.com/content/dam/provider/docs/public/policies/index/commercial/leqvio-01012027.pdf#page=1",
        "access_status": "verified_200",
        "is_duplicate_reprint": False,
    },
    {
        "claim_id": "CLM-027",
        "event_id": "EVT-2026-022",
        "claim_text": "12 月商业医疗政策更新完整公告左栏列明删除指定专科（Cardiologist/Endocrinologist/Lipid specialist）、单列 PCSK9 失败证明及 High Risk 等三项定义，右栏列明新版准入条件。",
        "epistemic_tag": "fact",
        "source_id": "SRC-UHC-MPUB-FULL-DEC26",
        "institution": "UnitedHealthcare",
        "document_title": "UnitedHealthcare Commercial Medical Policy Update Bulletin: December 2026 (Full)",
        "published_date": "2026-11-30T14:16:45-05:00",
        "date_precision": "datetime_et",
        "locator": "Pages 57–59 Leqvio (Inclisiran) Summary of Changes & Revised Criteria (Last-Modified Nov 30 14:16:45 EST)",
        "direct_url": "https://www.uhcprovider.com/content/dam/provider/docs/public/policies/mpub-archives/commercial/medical-policy-update-bulletin-december-2026-full.pdf#page=57",
        "access_status": "verified_200",
        "is_duplicate_reprint": False,
    },
    {
        "claim_id": "CLM-028",
        "event_id": "EVT-2026-022",
        "claim_text": "旧版基线 2026D0101L（Effective June 1, 2026）第 1–2 页要求初用/续用及 HoFH 均由心脏科/内分泌科/血脂专科开方，并在初用单列提交既往 PCSK9 失败/禁忌/不耐受记录。",
        "epistemic_tag": "fact",
        "source_id": "SRC-UHC-LEQVIO-2026",
        "institution": "UnitedHealthcare",
        "document_title": "Leqvio® (Inclisiran) – Commercial Medical Benefit Drug Policy (2026D0101L, Old Baseline)",
        "published_date": "2026-05-29",
        "date_precision": "day",
        "locator": "Pages 1–2 Coverage Rationale (Last-Modified May 29, 2026)",
        "direct_url": "https://www.uhcprovider.com/content/dam/provider/docs/public/policies/comm-medical-drug/leqvio.pdf#page=2",
        "access_status": "verified_200",
        "is_duplicate_reprint": False,
    },
    {
        "claim_id": "CLM-029",
        "event_id": "EVT-2026-022",
        "claim_text": "12 月医疗政策汇总门户列明 Commercial、Individual Exchange、Medicare Advantage 与 Community Plan 为各自独立的月度公告体系，商业公告不自动等同 Medicare/Medicaid 规则。",
        "epistemic_tag": "fact",
        "source_id": "SRC-UHC-MPUB-INDEX-DEC26",
        "institution": "UnitedHealthcare",
        "document_title": "Medical Policy Updates: December 2026 (Portal Index)",
        "published_date": "2026-12-01",
        "date_precision": "day",
        "locator": "Commercial Plans / Exchange Plans / Community Plan / Medicare Advantage Bulletin Index",
        "direct_url": "https://www.uhcprovider.com/en/resource-library/news/2026/mpub-updates-dec-2026.html",
        "access_status": "verified_200",
        "is_duplicate_reprint": False,
    },
]

# Remove EVT-2026-022 if rebuilding idempotently, then insert at top
db["events"] = [evt_22] + [e for e in db["events"] if e["event_id"] != "EVT-2026-022"]
db["claims"] = [c for c in db["claims"] if c["event_id"] != "EVT-2026-022"] + new_claims_22

# 2) Audit & fix EVT-2026-019 and EVT-2026-006 (plus enrich EVT-2026-020 & all events with R03 fields)
for ev in db["events"]:
    if ev["event_id"] == "EVT-2026-019":
        ev["title_zh"] = "UnitedHealthcare 公布 2027 Medicare Advantage & Part D 处方目录剔除清单（9 类 10 药，原文仅列 Nurtec 替代 Qulipta）"
        ev["new_state"] = (
            "2027-01-01 起在 UHC MA (Non-SNP/D-SNP/C-SNP) 与 Standalone PDP 目录移出 9 大治疗领域共 10 项药物："
            "Tysabri→Tyruko、Jubbonti→Conexxence/Stoboclo、Wyost→Bomyntra/Osenvelt、Veltassa→Lokelma、"
            "Qulipta→仅 Nurtec（R03 原文纠偏：原文表未列 Ubrelvy）、Veozah→Lynkuet、Insulin Glargine-yfgn→Lantus/Toujeo Solostar、"
            "dexlansoprazole→omeprazole/pantoprazole、Ventolin→Albuterol AER HFA、Trospium→Myrbetriq/Gemtesa。"
        )
        ev["why_now"] = "该网页 <meta last-modified> 为 2026-11-30 14:13:54 ET，列入 UHC 12 月 1 日网络月报汇总并在 R02 首录；距离 2027-01-01 切换仅余 31 天，需立刻核对受影响处方患者迁移与重认证。"
        ev["proof_url"] = "https://www.uhcprovider.com/en/resource-library/news/2026/medicare-prescription-formulary-updates-2027.html#richtext2.0-69c26435b4"
        ev["proof_locator"] = "h2#richtext2.0-69c26435b4 'Key medication coverage updates' 10行对照表"
        ev["prior_baseline_url"] = "https://www.uhcprovider.com/en/resource-library/drug-lists-pharmacy.html"
        ev["prior_baseline_label"] = "UHC 2026 现行药房目录索引入口（逐计划比对基线）"
        ev["prep_owner"] = "Market Access / Key Account (Payer) / 神经科与骨密度销售团队"
        ev["prep_action"] = "2027-01-01 前向受影响患者及处方医生同步目录切换路径（如 Tysabri→Tyruko、Qulipta→Nurtec、Jubbonti/Wyost→互换生物类似药），并逐计划核对 PreCheckMyScript 例外申请条件。"
        ev["executive_action"] = "请 Medicare Payer 准入团队及神经/免疫/偏头痛重点区域负责人在 2027-01-01 前完成 10 项被剔除药物患者的目录转换与医疗例外排查（特别注意 Qulipta 在该表优选替代仅列 Nurtec，不含 Ubrelvy）。"
        ev["mba_discussion_question"] = "如果你负责 AbbVie（Qulipta）或 Biogen（Tysabri）的 Medicare Part D 准入，面对 UHC 将 Qulipta 单切向 Nurtec、将 Tysabri 切向生物类似药 Tyruko，需要拿到哪三项证据才能判断应靠追加返利保席位还是转攻医疗例外（Medical Exception）留存患者？"
        ev["dates"]["announcement_date"] = "2026-12-01"
        ev["dates"]["announcement_date_precision"] = "day"
        ev["dates"]["earliest_provable_public_time"] = "2026-11-30T14:13:54-05:00"
        ev["dates"]["earliest_provable_public_precision"] = "datetime_et"
        ev["dates"]["substantive_change_date"] = "2026-11-30"
        ev["dates"]["substantive_change_precision"] = "day"
        ev["dates"]["first_ingested_et"] = "2026-12-01T11:30:00-05:00"
        ev["last_updated_run_id"] = "RUN-R03-INITIAL"
        ev["uncertainties"]["source_conflict_note"] = "R02→R03 纠偏：1) AEM 页面 HTTP Last-Modified 头随请求时间动态变化，不可作发布时点，真实 HTML <meta last-modified> 为 2026-11-30 14:13:54 ET，12/01 列入月度总览；2) 原文 Migraine 行仅列 Nurtec®，不含 R02 误写的 Ubrelvy。"
        ev["revision_history"] = [r for r in ev["revision_history"] if not r["revision_id"].startswith("REV-R03-")]
        ev["revision_history"].append({
            "revision_id": "REV-R03-COR-019",
            "timestamp_et": "2026-12-01T14:45:00-05:00",
            "change_type": "r02_to_r03_correction",
            "summary": "R03 原文复核纠偏：(1) 依据 HTML meta last-modified 将最早可证明公开时间更正为 2026-11-30 14:13:54 ET（原 R02 误采 AEM 响应头 11:26:57 ET）；(2) 核对 Key medication coverage updates 表 Migraine 行仅列 Nurtec®，删除 R02 误加的 Ubrelvy，并补全 10 行药名与锚点直链。",
            "source_id": "SRC-UHC-MA-2027-REAUDIT",
        })

    elif ev["event_id"] == "EVT-2026-006":
        ev["proof_url"] = "https://www.cms.gov/files/document/fact-sheet-negotiated-prices-ipay-2028.pdf#page=3"
        ev["proof_locator"] = "Fact Sheet Page 3（13 药价格表）及 11/25 CSV（HCPCS/退选列）"
        ev["prior_baseline_url"] = "https://www.cms.gov/files/document/fact-sheet-negotiated-prices-ipay-2027.pdf#page=2"
        ev["prior_baseline_label"] = "IPAY 2027 基线 Fact Sheet（Tradjenta $78 基线对照）"
        ev["prep_owner"] = "Pricing & GTN / Market Access Strategy / Oncology & Immunology 团队"
        ev["prep_action"] = "依据 11/25 CSV HCPCS 单位 MFP 与 IPAY 2027 退选（Janumet/Ofev/Pomalyst 2027-12-31 终止）重新校准 2027–2028 年 Part B/D 净价预测模型与竞品定标。"
        ev["executive_action"] = "请 Pricing & GTN 团队基于 Fact Sheet 第 3 页价格表与 11/25 CSV 重新测算 CY 2028 Part B（J0129/J0717/J3247/J3380）Buy-and-Bill 医院端利差影响及 CDK4/6（Kisqali/Verzenio 均价 $8,650）对商业净价的锚定风险。"
        ev["mba_discussion_question"] = "CMS 在 IPAY 2028 中首次同时给 Kisqali (-43%) 与 Verzenio (-44%) 给出相同的 $8,650 30 天 MFP，并下调 Orencia/Cimzia/Cosentyx/Entyvio 的 Part B HCPCS 支付限额。这会如何通过 340B/ASP 联动挤压竞品商业净价，又缺少哪些实际渠道返利数据？"
        ev["dates"]["earliest_provable_public_time"] = "2026-11-23T16:20:21-05:00"
        ev["dates"]["earliest_provable_public_precision"] = "datetime_et"
        ev["dates"]["first_ingested_et"] = "2026-12-01T07:00:00-05:00"
        ev["last_updated_run_id"] = "RUN-R03-INITIAL"
        ev["revision_history"] = [r for r in ev["revision_history"] if not r["revision_id"].startswith("REV-R03-")]
        ev["revision_history"].append({
            "revision_id": "REV-R03-COR-006",
            "timestamp_et": "2026-12-01T14:45:00-05:00",
            "change_type": "r02_to_r03_correction",
            "summary": "R03 原文复核纠偏：重新打开 fact-sheet-negotiated-prices-ipay-2028.pdf 验证 Page 2 仅含表头，Kisqali ($8,650, -43%) 与 Verzenio ($8,650, -44%) 实际表格行位于 Page 3 (#page=3)，同步复核 11/25 CSV 中的 HCPCS 单价与 3 药 Deselect 标记。",
            "source_id": "SRC-CMS-IPAY2028-REAUDIT",
        })

    elif ev["event_id"] == "EVT-2026-020":
        ev["title_zh"] = "UnitedHealthcare 简化专科转诊规则：12/15 起有效期延至 12 个月且取消就诊次数限制（不免除药物 PA）"
        ev["dates"]["announcement_date"] = "2026-12-01"
        ev["dates"]["announcement_date_precision"] = "day"
        ev["dates"]["earliest_provable_public_time"] = "2026-11-30T14:15:41-05:00"
        ev["dates"]["earliest_provable_public_precision"] = "datetime_et"
        ev["dates"]["substantive_change_date"] = "2026-11-30"
        ev["dates"]["substantive_change_precision"] = "day"
        ev["dates"]["first_ingested_et"] = "2026-12-01T11:30:00-05:00"
        ev["proof_url"] = "https://www.uhcprovider.com/en/resource-library/news/2026/specialist-referral-requirements-change.html"
        ev["proof_locator"] = "'What this means for your practice' & 'What isn't changing' 条款"
        ev["prep_owner"] = "Field Access / FRM & Specialty Clinic Coordinators"
        ev["prep_action"] = "2026-12-15 起向诊所宣导新转诊自动 12 个月有效且不限次数，但严格强调「药物 PA 仍独立审批」，防止院端误以为免 PA。"
        ev["last_updated_run_id"] = "RUN-R03-INITIAL"
        ev["revision_history"] = [r for r in ev["revision_history"] if not r["revision_id"].startswith("REV-R03-")]
        ev["revision_history"].append({
            "revision_id": "REV-R03-COR-020",
            "timestamp_et": "2026-12-01T14:45:00-05:00",
            "change_type": "r02_to_r03_correction",
            "summary": "R03 时戳修正：HTML meta last-modified 证实为 2026-11-30 14:15:41 ET，12/01 列入月度总览，不再将动态响应头 08:00 ET 当作发布时间。",
            "source_id": "SRC-UHC-REF-REAUDIT",
        })

    # Ensure every event has consistent R03 metadata fields
    if not ev.get("delta_category"):
        cls = ev["classification"]
        if cls == "substantive_update":
            ev["delta_category"] = "substantive_revision"
        elif cls == "needs_verification":
            ev["delta_category"] = "pending_verification"
        elif cls == "baseline_policy" or ev.get("window_bucket") == "pre_window_baseline":
            ev["delta_category"] = "backfill"
        elif cls == "duplicate_only":
            ev["delta_category"] = "duplicate_merged"
        else:
            ev["delta_category"] = "new_event"

    if not ev["dates"].get("earliest_provable_public_time"):
        ev["dates"]["earliest_provable_public_time"] = ev["dates"]["announcement_date"]
        ev["dates"]["earliest_provable_public_precision"] = ev["dates"]["announcement_date_precision"]
    if not ev["dates"].get("first_ingested_et"):
        ev["dates"]["first_ingested_et"] = (
            "2026-12-01T11:30:00-05:00" if ev["event_id"] in ("EVT-2026-019", "EVT-2026-020", "EVT-2026-021") else "2026-12-01T07:00:00-05:00"
        )
    if not ev.get("prep_owner"):
        ev["prep_owner"] = " / ".join(ev["impacted_entities"]["roles"][:2])
    if not ev.get("prep_action"):
        ev["prep_action"] = ev["analysis_chain"]["next_verification_steps"]
    if ev["event_id"] in ("EVT-2026-008",) or (ev["dates"]["announcement_date"] in ("2026-11-28", "2026-11-29", "2026-11-22", "2026-11-23") and not ev.get("is_weekend_event")):
        # 2026-11-22, 11-23 (Sun), 11-28 (Sat), 11-29 (Sun): Nov 23 2026 is Monday, Nov 28-29 is Sat-Sun, Nov 21-22 is Sat-Sun!
        if ev["dates"]["announcement_date"] in ("2026-11-21", "2026-11-22", "2026-11-28", "2026-11-29"):
            ev["is_weekend_event"] = True

# Also update CLM-022 and CLM-023 and CLM-024 locators/URLs
for cl in db["claims"]:
    if cl["claim_id"] == "CLM-022":
        cl["locator"] = "Fact Sheet Page 3 Table Rows: Kisqali ($8,650, -43%) & Verzenio ($8,650, -44%)"
        cl["direct_url"] = "https://www.cms.gov/files/document/fact-sheet-negotiated-prices-ipay-2028.pdf#page=3"
    elif cl["claim_id"] == "CLM-023":
        cl["published_date"] = "2026-11-30T14:13:54-05:00"
        cl["date_precision"] = "datetime_et"
        cl["locator"] = "HTML <meta last-modified> Nov 30 14:13:54 EST; Dec 1 Overview List; h2#richtext2.0-69c26435b4 Table (10 rows, Migraine -> Nurtec only)"
        cl["direct_url"] = "https://www.uhcprovider.com/en/resource-library/news/2026/medicare-prescription-formulary-updates-2027.html#richtext2.0-69c26435b4"
    elif cl["claim_id"] == "CLM-024":
        cl["published_date"] = "2026-11-30T14:15:41-05:00"
        cl["date_precision"] = "datetime_et"
        cl["locator"] = "HTML <meta last-modified> Nov 30 14:15:41 EST; Dec 1 Overview List; Body bullets & 'What isn't changing'"

# Update meta cleanly (daily_update.mjs will overwrite run timestamp, hashes, and usage telemetry during live run)
db["meta"]["snapshot_id"] = "SNAP-R03-2026-12-01"
db["meta"]["round"] = "R03"
db["meta"]["r02_to_r03_corrections"] = [
    {
        "event_id": "EVT-2026-019",
        "title_zh": "UHC 2027 MA & PDP 处方目录剔除清单",
        "original_r02_judgment": "误将动态响应头作为 12/01 11:26:57 ET 发布时点，且将偏头痛替代药写成 Nurtec/Ubrelvy。",
        "change_reason": "R03 重开原文与 HTML meta 验证真实修改时刻为 11/30 14:13:54 ET，12/01 列入月报；原文表 Migraine 行仅列 Nurtec® 并不含 Ubrelvy。",
        "new_primary_evidence": "HTML <meta last-modified> Nov 30 11:13:54 PST；Key medication coverage updates 10 行全文。",
        "evidence_url": "https://www.uhcprovider.com/en/resource-library/news/2026/medicare-prescription-formulary-updates-2027.html#richtext2.0-69c26435b4",
    },
    {
        "event_id": "EVT-2026-006",
        "title_zh": "CMS IPAY 2028 13 药 MFP 与 11/25 CSV 更新",
        "original_r02_judgment": "CLM-022 标注 Kisqali ($8,650, -43%) 与 Verzenio ($8,650, -44%) 位于 Fact Sheet 第 2 页表格。",
        "change_reason": "R03 重开 PDF 实测第 2 页底部仅含表头，完整药物价格行位于第 3 页（#page=3）。",
        "new_primary_evidence": "fact-sheet-negotiated-prices-ipay-2028.pdf 第 3 页表格行与 11/25 CSV HCPCS 定价列。",
        "evidence_url": "https://www.cms.gov/files/document/fact-sheet-negotiated-prices-ipay-2028.pdf#page=3",
    },
]

OUT_DB.write_text(json.dumps(db, ensure_ascii=False, indent=2), encoding="utf-8")
(DATA_DIR / "events.json").write_text(json.dumps(db["events"], ensure_ascii=False, indent=2), encoding="utf-8")
(DATA_DIR / "claims.json").write_text(json.dumps(db["claims"], ensure_ascii=False, indent=2), encoding="utf-8")
if PUBLIC_DATA_DIR.exists():
    (PUBLIC_DATA_DIR / "workbench_db.json").write_text(json.dumps(db, ensure_ascii=False, indent=2), encoding="utf-8")

print("Built R03 dataset:", len(db["events"]), "events,", len(db["claims"]), "claims.")
