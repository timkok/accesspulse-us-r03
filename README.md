# AccessPulse US｜Round 03（早 7 点药策晨报工作台）

服务于美国制药行业 Market Access、Payer Coverage、Pricing & Reimbursement 与 Rutgers MBA（Pharmaceutical Management & Marketing）课堂分析的响应式商业情报工作台。本轮从自身 **Round 02** 交付原包独立升级。

## 公开访问与权限边界
- **R03 免登录手机/桌面公开阅读链接**：https://timkok.github.io/accesspulse-us-r03/
- **R02 原站保留地址（未改动）**：https://timkok.github.io/accesspulse-us/
- **权限说明**：公开站点为纯静态只读界面（访客操作消耗 `0` 模型 Token，匿名 `POST` 写入被拒 `HTTP 405`）；编辑、导入、发布与 CI 调度仅限仓库所有者或本机授权服务端（`server.mjs`）。

## 干净目录恢复与本地启动验证
```bash
unzip source.zip -d accesspulse-r03
cd accesspulse-r03
npm ci
npm run build

# 方式 A：只读静态预览（模拟公开手机访问）
npx vite preview --host 127.0.0.1 --port 4173

# 方式 B：完整本地授权服务（含 .access_key 私密控制）
npm start
```

## 增量更新与可隔离验收测试
```bash
# 1. 增量更新（优先 SHA-256 哈希比对；未变化跳过模型，0 Script API Token）
node pipeline/daily_update.mjs

# 2. 仅补失败缺口来源（恢复故障源后运行）
node pipeline/daily_update.mjs --retry-gaps

# 3. 隔离测试套件（R01 回归 + R03 重复投递/快照还原/来源故障恢复）
node tests/run_pipeline_tests.mjs
node tests/run_r03_isolation_tests.mjs

# 4. 匿名手机 Playwright 实测（390x844 + 1280x860）
python3 tests/run_e2e_r03.py https://timkok.github.io/accesspulse-us-r03/
```
