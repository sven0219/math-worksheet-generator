# 开发与提交前机密检查

项目采用 Vite + TypeScript。安装依赖：`npm ci`；本地运行：`npm run dev`；生产构建与类型检查：`npm run build`；单元测试：`npm test`（使用 Node 内置测试器和现有 TypeScript 依赖，不需额外测试框架）。提交或推送前不强制运行单元测试。

试卷二维码使用版本号、出题设置和随机种子重建答案。`src/worksheet-link.ts` 管理解码和固定伪随机算法；v1～v3 使用 `src/generator.ts` 的旧版生成器，v4 使用 `src/advanced-generator.ts` 的混合题型生成器。已有版本的出题顺序、选项位掩码顺序和伪随机算法均不得改变；未来变化需新版本并保留旧解码。题型选项只可追加，不可重排。`src/problem-view.ts` 专门处理问题、答案和竖式展示。

题型测试覆盖 12 类题的答案、范围和换算、缺项唯一性、填运算符歧义、进退位、混合比例、重复计数、v1～v4 链接和损坏链接；`tests/fixtures/golden-worksheets.json` 固定两条种子回归；`print-templates.test.mjs` 检查打印页题量与转义。`tests/modules.mjs` 会编译 `src/problems/` 与相关 TypeScript 模块供 Node 测试使用。打印回归应分别检查带竖式的紧凑五列十行及普通两/三列卷面，八种底纹 × 50/100 题 × 答案开关，桌面与手机视口均须验证。

首次使用时安装 [Gitleaks](https://github.com/gitleaks/gitleaks)（例如 macOS 上运行 `brew install gitleaks`），确认 `gitleaks version` 可运行。

## Cloudflare Zaraz：统计「打印试卷」点击（方案 A）

前提：`math.svenshen.me` 的 DNS 记录为 **已代理（橙云）**。点击「打印试卷」时，前端会调用 `zaraz.track('print_worksheet', { questions, copies })`（见 `src/analytics.ts`），**不含题目或个人信息**。

### 控制台配置（一次性）

触发器不在「设置」页；在 **标记设置 → 工具配置 → 触发器**（英文界面为 *Tag setup → Tools configuration → Triggers*）。

1. [Cloudflare 控制台](https://dash.cloudflare.com) → 网站 **svenshen.me** → 左侧 **网站标记管理 / Zaraz**。
2. 顶栏点 **「标记设置」**（不是「设置」）。
3. 进入 **工具配置 / Tools configuration**，再点 **「触发器 / Triggers」** 子标签。
4. **创建触发器**：
   - 名称随意，如 `打印试卷`
   - 规则类型：**Match rule**（匹配规则）
   - 变量名：**Event Name**（事件名称）
   - 匹配：**Equals / 等于**
   - 匹配字符串：**`print_worksheet`**（须与代码一致）
   - 保存
5. 同一「工具配置」里点 **「操作 / Actions」** → 为某个工具（如 GA4）新建操作，**触发条件**选上一步的触发器；若无 GA4，可先只建触发器，再到顶栏 **「监视」** 观察（需前端已部署）。
6. 右上角 **Publish / 发布**。
7. 打开 `https://math.svenshen.me` 点「打印试卷」，在 **监视** 或 GA4 实时里确认。

### 访问量（与打印分开）

**Analytics & Logs → Web Analytics**：添加站点 `math.svenshen.me`，将 Beacon 片段加入 `index.html`（可选，与 Zaraz 并存）。Web Analytics 统计页面浏览，不替代 `print_worksheet` 事件。

### 局限

- 仅统计**点击「打印试卷」**；用户用浏览器菜单打印不计入。
- 不等于真实出纸。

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

### 注意

- `POST` 为公开接口，理论上可被刷数；访问量不大时可接受。若有滥用再为 Worker 加 Turnstile 或 Rate Limit。
- Zaraz 的 `print_worksheet` 与 D1 计数**互不替代**：前者便于 Cloudflare 监视，后者用于给用户看全站累计。

### 监视里没有数据时

1. 控制台在 `https://math.svenshen.me` 执行 `zaraz`，应是对象而非 `zaraz is not defined`。
2. **GitHub Pages + 橙云** 时，Zaraz 常常**不会**自动改写 HTML，须在 `index.html` 的 `</head>` 前加入  
   `<script src="/cdn-cgi/zaraz/i.js" referrerpolicy="origin"></script>`（仓库已包含；仅橙云有效，灰云/DNS only 下该请求无效，可忽略）。
3. Zaraz **设置** 中确认 **自动注入脚本** 可开可关（手动脚本与自动注入二选一即可）；至少一个已启用工具且已 **Publish**。
4. **监视 → Events** 查看 `print_worksheet`（触发器页的 24h 图更新较慢）。

每次提交前，在仓库根目录依次执行：

1. `git add <本次要提交的文件>`：将新增文件、修改与删除都暂存；检查 `git status --short`，避免遗漏文件。
2. `git diff --cached --binary | gitleaks stdin --redact`：用 Gitleaks 扫描完整的暂存区补丁（包括新增文件）；扫描结束后确认 Gitleaks 以退出码 0 结束。
3. `git diff --cached --check` 和 `git diff --cached`：检查格式并人工复核暂存区，确认没有机密或其他不应公开的内容。对于新建的文件也要逐一查看。

机密检查失败、无法执行或在检查后修改了待提交文件时，修复问题并重新运行检查；检查通过后才可提交。不要将扫描输出中的真实机密复制到日志。不要将 GitHub 令牌或私钥提交到仓库。
