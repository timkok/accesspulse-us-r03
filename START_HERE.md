# AccessPulse US｜Round 03 — START_HERE

- **免登录手机公开链接**：https://timkok.github.io/accesspulse-us-r03/
- **一条值得点开的真实变化（`EVT-2026-022`）**：UnitedHealthcare 商业及个人交易所医疗福利新政策 `2027D0101M`（`2027-01-01` 生效）取消 `Leqvio (Inclisiran, J1306)` 初用/续用及 HoFH 对心脏科、内分泌科或血脂专科开方的限制，并删去初用单列的既往 PCSK9 失败/禁忌/不耐受证明（但仍关联 `Provider Administered Drugs – Site of Care`、禁止与 PCSK9 抑制剂联用）。
  - 直达新版证据页：[2027D0101M P1–2 ↗](https://www.uhcprovider.com/content/dam/provider/docs/public/policies/index/commercial/leqvio-01012027.pdf#page=1) ｜ [12 月商业更新完整公告 P57–59 ↗](https://www.uhcprovider.com/content/dam/provider/docs/public/policies/mpub-archives/commercial/medical-policy-update-bulletin-december-2026-full.pdf#page=57)
  - 旧版基线对照：[2026D0101L (2026-06-01) P2 ↗](https://www.uhcprovider.com/content/dam/provider/docs/public/policies/comm-medical-drug/leqvio.pdf#page=2)
- **资料截止与新鲜度口径（`America/New_York`）**：
  - **最近公开发布 / 最新运行截止**：`2026-12-01T14:48:11-05:00`（云端实跑 `RUN-1796154493184`，`status=partial_failure` 因 GitHub Actions 机房 IP 访问 `fda.gov` 返回 404）
  - **最近完整核查截止**：`2026-12-01T14:46:29-05:00`（本地 macOS 8/8 公开源全部 `HTTP 200`；云端部分失败未错误前移该时间）
  - **保留历史参照快照**：`R01` 固定快照（`2026-12-01 07:00 ET`，18 条事件）、`R02` 固定快照（`2026-12-01 11:30 ET`，21 条事件）均原封保留，可在页面顶部下拉框一键还原查看。
- **实际日程状态**：**未启用长期云端定时任务（`workflow_state=disabled_manually`）**。已交付支持美东冬/夏令时（`06:15 America/New_York` 周一至周五）的 `.github/workflows/weekday-morning-update.yml` 并完成单次云端试跑（Actions Run `46730430800`，启动 `14:48:05 ET`，完成 `14:48:18 ET`，未登录手机端首次读回 `14:51:50 ET`）。按评测规则未开启长期日程、未触碰已有正式提醒；因本次实跑时间在美东 `07:00` 之后，**不标为“早上 7 点准时已验证”**。

---

## 一、R02 原包接手证明与保留声明

- **接手的自己 R02 子文件夹**：[`Gemini-4-Hydrogen__Antigravity__agent__effort-high__R02__20261201T164821Z-5598fac7`](https://drive.google.com/drive/folders/1fyjtnCPKh-aFVs7htkbQR7eLbiUUu8oV)
- **拉取的原包文件**：`source.zip`（Drive File ID `1dadeEUyMA32vlTo4XjQ0nGLWjy-o6Br-`，`515,350 bytes`，SHA-256 `83aa3e1e7c4d85f1e319b0d17207b5fd30648e4108f3bcfa61d2e6541f3c9158`）。在新目录 `us-pharma-ci-workbench-r03` 解压、安装构建并执行 Playwright 手机端基线走查后，确认 R02 原包可用，并据此定位 R03 重点升级项。
- **已完全保留的历史成果**：R01 目录 `1DtnS0b1ngyXjgLDmWq2FGs9gAX20qDBE`、R02 目录 `1fyjtnCPKh-aFVs7htkbQR7eLbiUUu8oV`、R02 原站地址 `https://timkok.github.io/accesspulse-us/` 及其原有权限均未做任何覆盖或改动；R03 发布于独立仓库 `timkok/accesspulse-us-r03` 与新网址。

---

## 二、R02 原来怎样 → R03 改了什么 → 哪条测试证明改好了

| 模块 | R02 原来怎样 | R03 改了什么 | 哪条测试证明改好了 |
| :--- | :--- | :--- | :--- |
| **首屏原文核对与旧版对照** | 首屏 Hero 卡片只有站内“打开详情”按钮，无直达原文证明页的外链（基线实测 `hero_external_links_count=0`），且缺旧版基线对比链接 | 首屏 Hero 卡片与详情页顶部均直接提供 **`核对原文（证明页/条款）`**（如 `#page=1`、`#page=3`、`#richtext2.0-...`）与 **`旧版对照原文`** 双直链（如 `leqvio.pdf#page=2`） | `匿名手机实测` (`tests/run_e2e_r03.py`)：`hero_direct_proof_href` 与 `hero_prior_baseline_href` 直接可点，`390px` 零溢出 |
| **两条核心判断原文复核与时间口径** | `EVT-2026-019` 误采 AEM 响应头作 `11:26:57 ET` 且将偏头痛替代错写为 `Nurtec/Ubrelvy`；`EVT-2026-006` 将 Kisqali/Verzenio 表格页码误标为 P2 | 逐页重开核验后修正：(1) `EVT-2026-019` HTML `meta` 为 `11/30 14:13:54 ET`，表内仅列 **`Nurtec®`**；(2) `EVT-2026-006` 表格在 **第 3 页 (`#page=3`)**；拆清 5 类时间口径并留存 `revision_history`；新增 R03 头条 `EVT-2026-022`（Leqvio） | `真实更新` 与 `r02_to_r03_corrections` 对照台账（`#page=3` 与 `#richtext2.0-69c26435b4` 实测读回） |
| **2 分钟四问结构与行动性简报** | 首页“过去 7 天”未细分 5 类增量；“未来 90 天”未拆开当日生效/已定案/提案；主管简报缺明确责任人行动项，MBA 笔记缺可检验讨论题 | 首页第 2 问拆出 **新事件 / 实质修订 / 旧事补录 / 重复报道 / 待核实线索** 5 维切换与周末真实日期标识；第 3 问拆清今天生效 vs 未来 90 天已定案 vs 提案，写清谁何时准备什么；主管简报单列「谁需要采取什么行动」，MBA 笔记附针对性可检验讨论题；所有「已更新」均关联可点击 `run_id` | `匿名手机实测`（验证执行简报含「谁需要采取什么行动」、MBA 笔记含事件专属 `讨论题`、点击 `已更新` 直达 `run_id`） |
| **模型用量三阶段账本与来源扩展** | 增量脚本仅覆盖 5 源、未归一化 AEM HTML 文本导致易误判变更，未拆列建设/本次更新/访客三阶段用量，无局部故障单补重检入口 | 扩展至 **8 源**（纳入 UHC Commercial MPUB 与 Leqvio 2027D0101M PDF），HTML 主体归一化去噪后再做 SHA-256 哈希；新增 `--retry-gaps` 单补缺口重检模式；页面渲染 **三阶段用量表**（区分脚本外调 API=0 与 Agent 平台编排层=未提供）与 **真实未变文件跳过演示** | `真实更新` + `重复投递` + `来源故障`（`tests/run_r03_isolation_tests.mjs` 与 `r03_fail_ui_results.json`：7 源保留、`last_full_success_et` 不前移、单补恢复后推进） |

---

## 三、交付物索引（本 R03 Drive 子文件夹）

| 文件 / 目录 | 说明 | 路径 |
| :--- | :--- | :--- |
| **运行身份与参数清单** | 含 R02 原包接手哈希、三阶段用量表、7 点实况与权限核验 | [`run_manifest.json`](./run_manifest.json) |
| **完整可恢复源码快照** | 排除 `node_modules`/`.git`/缓存的干净源码包，解压即用 | [`source.zip`](./source.zip) |
| **三版本快照与开放数据** | `R01 (07:00 ET)`、`R02 (11:30 ET)`、`R03` 滚动库、哈希表与 CSV | [`data/`](./data/) |
| **五项实测与纠偏报告** | 含五项实测数据 JSON、R01 回归与手机/桌面实测截图 | [`qa/R03_QA_REPORT.md`](./qa/R03_QA_REPORT.md) |
