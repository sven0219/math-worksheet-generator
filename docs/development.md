# 开发与提交前机密检查

项目采用 Vite + TypeScript。安装依赖：`npm ci`；本地运行：`npm run dev`；生产构建与类型检查：`npm run build`；单元测试：`npm test`（使用 Node 内置测试器和现有 TypeScript 依赖，不需额外测试框架）。提交或推送前不强制运行单元测试。

试卷二维码使用版本号、出题设置和随机种子重建答案。`src/worksheet-link.ts` 管理解码和固定伪随机算法；v1～v3 使用 `src/generator.ts` 的旧版生成器，v4 解码使用混合题型生成器并保留原竖式计算，v5 解码既有竖式填空，v6 支持新增的“竖式计算”。已有版本的出题顺序、选项位掩码顺序和伪随机算法均不得改变；未来变化需新版本并保留旧解码。题型选项只可追加，不可重排；设置页可单独调整展示顺序。`src/problem-view.ts` 专门处理问题、答案和竖式展示。

题型测试覆盖 13 类题的答案、范围和换算、缺项与竖式填空的唯一性、填运算符歧义、进退位、混合比例、重复计数、v1～v6 链接和损坏链接；`tests/fixtures/golden-worksheets.json` 固定两条种子回归；`print-templates.test.mjs` 检查打印页题量与转义。`tests/modules.mjs` 会编译 `src/problems/` 与相关 TypeScript 模块供 Node 测试使用。打印回归应分别检查纯竖式的五列十行及混合卷的三列版式，覆盖八种底纹、50/60/100 题及答案开关，在桌面与手机视口均须验证。

开发预览由 `index.html` 直接链接 `src/style.css`；外部字体不是渲染前置项，缺少网络字体时页面使用系统字体回退。

公开更新日志由 `src/changelog-view.ts` 维护。参照 `worklogs/` 按日期倒序整理用户可感知的变化，不直接发布开发记录。首页提示使用最新一组的日期与摘要判断是否有新内容；同日补充也会重新提示，不需要单独维护版本号。

首次使用时安装 [Gitleaks](https://github.com/gitleaks/gitleaks)（例如 macOS 上运行 `brew install gitleaks`），确认 `gitleaks version` 可运行。

## 全站「已打印 xx 份」计数（Cloudflare Worker + D1）

页面上展示的数字来自 `GET /api/print-stats`；点击打印时前端 `POST` 当前份数（1～10）。需在同一 Cloudflare 账号为 **`math.svenshen.me`** 部署 Worker（GitHub Pages 只托管静态页，不能单独存全站计数）。

### 一次性部署（站点维护者）

在仓库根目录：

1. `cd workers/print-stats && npm install`
2. `npx wrangler login`（若尚未登录）
3. `npx wrangler d1 create math-print-stats` → 把返回的 **database_id** 写入 `wrangler.jsonc` 里 `d1_databases[0].database_id`（替换占位 UUID）
4. `npm run db:migrate:remote`（在 D1 建表）
5. `npm run deploy`（路由已设为 `math.svenshen.me/api/print-stats`）

部署成功后，首页标题区下方应出现 **「上线至今已打印 N 份试卷」** 横幅；未部署 Worker 时不显示（不影响出题与打印）。

### Turnstile（防刷 `POST`，隐形、绑在「打印」上）

`GET /api/print-stats` 仍公开读取；`POST` 在写入 D1 前必须通过隐形 Turnstile。Worker 会强制校验 `success === true`、`action = print_stats` 和允许的前端 hostname；Token 由 Siteverify 单次消费，Secret 缺失、Siteverify 异常或校验失败均返回 `403`。

**一次性配置（站点维护者）**

1. 在 Cloudflare Turnstile 创建 **Invisible** 小组件。生产域名加入自己的站点域名；本地开发需要时再加入 `localhost`、`127.0.0.1`。
2. 将 Secret Key 写入 Worker 的 `TURNSTILE_SECRET`（Cloudflare Dashboard 的 Worker **Variables and Secrets**），不要写进仓库或前端环境变量。
3. 将 `workers/print-stats/wrangler.jsonc` 的 `TURNSTILE_HOSTNAMES` 改为自己的生产域名。生产列表不能包含 `localhost` 或 `127.0.0.1`。
4. 在 GitHub **Settings → Secrets and variables → Actions** 添加公开的 Site Key `VITE_TURNSTILE_SITE_KEY`。前端会在点击打印时发送标准字段 `cf-turnstile-response`。
5. 重新部署 Worker 与 Pages。只部署前端或只部署 Worker 都不能完成接入。

### 注意

- 无 token、伪造 token、已消费 token 或 hostname/action 不匹配时，`POST` 返回 `403`。
- Fork 未配置这项能力时，原有出题与打印不受影响，但不会更新全站计数。

每次提交前，在仓库根目录依次执行：

1. `git add <本次要提交的文件>`：将新增文件、修改与删除都暂存；检查 `git status --short`，避免遗漏文件。
2. `git diff --cached --binary | gitleaks stdin --redact`：用 Gitleaks 扫描完整的暂存区补丁（包括新增文件）；扫描结束后确认 Gitleaks 以退出码 0 结束。
3. `git diff --cached --check` 和 `git diff --cached`：检查格式并人工复核暂存区，确认没有机密或其他不应公开的内容。对于新建的文件也要逐一查看。

机密检查失败、无法执行或在检查后修改了待提交文件时，修复问题并重新运行检查；检查通过后才可提交。不要将扫描输出中的真实机密复制到日志。不要将 GitHub 令牌或私钥提交到仓库。
