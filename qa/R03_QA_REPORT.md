# AccessPulse US｜Round 03 五项实测验收与核验报告

- **R03 公开手机访问地址**：https://timkok.github.io/accesspulse-us-r03/
- **R02 原包接手证明**：从本人 R02 子文件夹 [`Gemini-4-Hydrogen__Antigravity__agent__effort-high__R02__20261201T164821Z-5598fac7`](https://drive.google.com/drive/folders/1fyjtnCPKh-aFVs7htkbQR7eLbiUUu8oV) 拉取 `source.zip`（File ID `1dadeEUyMA32vlTo4XjQ0nGLWjy-o6Br-`，SHA-256 `83aa3e1e7c4d85f1e319b0d17207b5fd30648e4108f3bcfa61d2e6541f3c9158`），在独立目录解压复现走查并独立发布至新仓库，未改动 R01/R02 目录与 R02 原站。

---

## 一、五项核心实测结果（R03 Acceptance Tests）

| 实测 | 实测输入与环境 | 实测观察结果 | 状态 |
| :--- | :--- | :--- | :--- |
| **1. 匿名手机** | 全新未登录 Playwright Chromium（`390×844`, `is_mobile=True`, `has_touch=True`, 无 Cookie），测试 2026-12-01 `14:51:44–14:51:50 ET`；同时向线上地址发送匿名 `POST` 写入测试 | 零横向溢出（`scrollWidth=390`, `clientWidth=390`）；首屏直接可点 `核对原文`（`leqvio-01012027.pdf#page=1`）与 `旧版对照`（`leqvio.pdf#page=2`）；搜 `Leqvio`（`1/22`）→进详情查看新旧差异与 5 类时间→检验主管简报（「谁需要采取什么行动」）与 MBA 课堂笔记（「讨论题」）→加入简报篮并复制→返回列表保留 `q=Leqvio`；匿名 `POST` 被拒 `HTTP 405`；前端无任何编辑/发布控件 | **PASS** |
| **2. 真实更新** | 先在本地核对并纳入 `EVT-2026-022`（UHC 商业/Exchange `2027D0101M`）及对 `EVT-2026-019`、`EVT-2026-006`、`EVT-2026-020` 的原文纠偏（8 源全 `200`）；再经 GitHub Actions `46730430800` 实跑并发布 Pages `46730956934`，随后从线上公开站读回 | 本轮汇总：**新增主事件 `1` 条**（`EVT-2026-022`）、**实质修订 `3` 条**（`EVT-2026-019` 改仅列 `Nurtec®` 与 11/30 meta 时戳；`EVT-2026-006` 改 P3 表格定位；`EVT-2026-020` 时戳拆分）、**重复归并 `0` 新篇（历史累计 `23` 篇）**、**待核实线索 `4` 条**；云端实跑 6/8 源哈希未变跳过模型调用，`fda.gov` 2 源返回 404 如实记入缺口并在手机端读回 | **PASS** |
| **3. 重复投递** | `tests/run_r03_isolation_tests.mjs` 将完全同一批事件与 Claim（`EVT-REPLAY-R03`）连续两次调用 `reconcileBatch()`；同时测试 `restoreFrozenSnapshot()` 与 `restoreR02Snapshot()` | 首次投递后 `23` 条主事件、`1` 条修订记录；第二次投递同一批次后主事件仍为 `23`、修订记录仍为 `1`、`events_added=0`、`events_updated=0`、`duplicates_skipped=2`；线上选择器与后端均可无损还原 `R01`（`18` 条，`07:00 ET`）与 `R02`（`21` 条，`11:30 ET`）固定快照 | **PASS** |
| **4. 来源故障** | 在 `os.tmpdir()` 隔离环境及临时拷贝的 `dist/` 站点上，模拟 `Federal Register API`（及另一组 `CMS Newsroom`）故障（HTTP 503），用 `390×844` 手机 Playwright 访问隔离站点；随后恢复来源并传 `retryGapOnly: true` 单补缺口重检 | 故障期间：`status=partial_failure`、手机顶部缺口条清晰点名故障源、Hero 与其余正常来源事件完整保留、`last_full_success_et` 冻结在 `14:46:29 ET` 未前移；单补重检：`7` 个健康来源跳过仅重查失败源，恢复后 `status=success`，`last_full_success_et` 前移至 `14:53:00 / 14:56:00 ET` | **PASS** |
| **5. 早上 7 点** | 交付 DST 感知 `06:15 America/New_York` 工作日调度文件 `.github/workflows/weekday-morning-update.yml`；执行单次候补云端实跑（`46730430800`）并随后保持 `disabled_manually`，不扰动既有提醒 | 云端任务实际启动时间：`2026-12-01T14:48:05-05:00`；公开发布时间：`2026-12-01T14:48:11-05:00`（完成 `14:48:18 ET`）；未登录手机首次看见该批次：`2026-12-01T14:51:50-05:00`（全部 `America/New_York`）。**未记为“准时已验证”**：因为实跑发生于当日 14:48 ET 而非次日 07:00 ET 前，且按规则长期定时任务保持关闭 | **已实跑披露（非 7 点前正式结果）** |

---

## 二、R01 回归与 R02 → R03 原文复核纠偏

- **R01 回归（`node tests/run_pipeline_tests.mjs`）**：`TEST-1`、`TEST-2`、`TEST-6` 全部 **PASS**。
- **两条高影响判断原文复核记录**：
  1. `EVT-2026-019`（UHC 2027 MA/PDP 剔除表）：重开原文确认 AEM HTTP 响应头随抓取时刻变动，真实 `<meta last-modified>` 为 `Nov 30, 2026 11:13:54 PST`（`2026-11-30T14:13:54-05:00`），12/01 列入月度总览；且表内 Migraine 行仅列 **`Nurtec®`**，不含 R02 误写的 `Ubrelvy`。已在 `workbench_db.json` 与 `revision_history`（`REV-R03-COR-019`）留档纠偏。
  2. `EVT-2026-006`（CMS IPAY 2028 MFP）：重开 `fact-sheet-negotiated-prices-ipay-2028.pdf` 确认第 2 页底部仅为表头，`Kisqali ($8,650, -43%)` 与 `Verzenio ($8,650, -44%)` 位于 **第 3 页（`#page=3`）**，已修正 `CLM-022` 与 `proof_url` 并留存 `REV-R03-COR-006`。

---

## 三、模型资源用量表与未变跳过演示

| 阶段 / 层级 | 实际模型 | 推理强度 | 调用次数 | 输入 Token | 输出 Token | 统计范围 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1. 建设阶段** | `Gemini 4 Hydrogen`（次版本未披露） | `high` | `未提供` | `未提供` | `未提供` | Antigravity IDE 编排：R03 代码升级、Leqvio/UHC/CMS 原文核对与实测 |
| **2A. 本次更新（脚本外调模型层）** | `none (skipped unchanged sources)` | `none` | `0` | `0` | `0` | `pipeline/daily_update.mjs` 对 8 源执行归一化 SHA-256 比对（无变更跳过模型） |
| **2B. 本次更新（Agent 核验层）** | `Gemini 4 Hydrogen`（次版本未披露） | `high` | `未提供` | `未提供` | `未提供` | Agent 人工复核 Leqvio 2027D0101M、修正 R02 纠偏项并调度发布（不掩盖整次 AI 开销） |
| **3. 访客操作** | `none (0-token client JS)` | `none` | `0` | `0` | `0` | 未登录手机/桌面阅读、组合筛选、切换快照与导出简报 |

- **真实未变文件跳过演示（`Federal Register API` & `UHC Leqvio Policy 2027D0101M PDF`）**：
  - `Federal Register API (CMS/FDA)`（2026-12-01）：URL `...publication_date[gte]=2026-12-01...`，SHA-256 `d6cee689f7f5a3e10652c291879faf67ec5bc3ed4881e6470ba599238e0947c1`（HTTP 200），云端 `14:48:11 ET` 复查一致，跳过 `clause_diff_extraction`、`lightweight_llm_verification`、`event_summary_rewrite`。
  - `UHC Leqvio Policy 2027D0101M (PDF)`：`https://www.uhcprovider.com/content/dam/provider/docs/public/policies/index/commercial/leqvio-01012027.pdf`，SHA-256 `47f7403e40bcd878da9496f9b72af65f0e70808b059df4932bd61c246e5e5ece`（HTTP 200），连续本地与云端核查字节一致，完全跳过 PDF 解析与模型复读。
