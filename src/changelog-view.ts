import { escapeHtml } from './problem-view'

const updates = [
  {
    date: '2026-12-31',
    changes: [
      '试卷标题上方和页脚的鼓励语会随每份试卷随机更换；同一份试卷的多页内容保持一致。',
    ],
  },
  {
    date: '2026-12-28',
    changes: [
      '打印统计接口接入隐形 Turnstile：正常打印无需操作，校验失败也不会阻断打印。',
      '新增“竖式计算”题型；按钮按“填空题、竖式计算、竖式填空”排列，可分别选用；纯竖式仍为每页 50 题五列排版。',
      '主样式改为随站点本地加载，不再等待外部字体服务，离线字体不可用时也能正常预览和打印。',
    ],
  },
  {
    date: '2026-12-27',
    changes: [
      '竖式计算改为竖式填空，支持加减乘除，优先留两个空且答案唯一。',
      '新增更新日志页；首页首次访问或有新内容时，会居中弹出一次「本次更新」。',
      '试卷和参考答案页左侧留出 25 毫米装订边，答题空间不变。',
    ],
  },
  {
    date: '2026-12-25',
    changes: [
      '练习卷默认每页 60 题，可切回 50 题；纯竖式仍是每页 50 题。',
      '填空、比较大小、填运算符等题型统一用括号留空，打印和扫码看到的题干一致。',
    ],
  },
  {
    date: '2026-12-01',
    changes: [
      '新增「计算闯关」，按老师推荐的练习顺序设置 10 个关卡，点选就能生成练习卷。',
      '数字范围扩到 999 以内，九九口诀默认练 2～9 全表。',
      '简化设置，卷面固定为清爽白纸。',
    ],
  },
  {
    date: '2026-11-30',
    changes: [
      '出题和打印设置合并；普通试卷统一为三列，新增每页 60 题选项。',
      '50 题模式下，多份试卷的答案可以两份合印一张 A4。',
      '新增全站累计打印份数展示。',
    ],
  },
  {
    date: '2026-11-12',
    changes: [
      '新增填空、比较大小、口诀、竖式和生活数学等题型，可混合组卷。',
      '新增年级练习预设，卷面底纹扩展到八种。',
    ],
  },
  {
    date: '2026-11-11',
    changes: [
      '加法可选择是否进位，减法可选择是否退位。',
      '多数字算式不再使用分组括号，按先乘除、后加减计算。',
    ],
  },
  {
    date: '2026-11-03',
    changes: [
      '练习卷生成器初版：在浏览器里选择数字范围和运算方式，生成并打印 A4 试卷。',
      '支持一次打印多份不同的试卷，可打印参考答案，也可扫码查看对应答案。',
    ],
  },
]

const latestUpdate = updates[0]
const latestUpdateVersion = JSON.stringify(latestUpdate)

export function claimLatestUpdateNotice(storage: Pick<Storage, 'getItem' | 'setItem'>, sitePath: string): boolean {
  const key = `math-worksheet:seen-update:${sitePath}`
  if (storage.getItem(key) === latestUpdateVersion) return false
  storage.setItem(key, latestUpdateVersion)
  return true
}

function renderUpdateItems(changes: string[]): string {
  return `<ul>${changes.map((change) => `<li>${escapeHtml(change)}</li>`).join('')}</ul>`
}

export function renderLatestUpdateDialog(): string {
  const { date, changes } = latestUpdate
  return `<dialog class="latest-update-dialog" aria-labelledby="latest-update-title">
    <div class="latest-update-heading">
      <h2 id="latest-update-title">本次更新 <time datetime="${date}">${date}</time></h2>
      <form method="dialog"><button type="submit" class="changelog-link" autofocus aria-label="关闭本次更新">关闭</button></form>
    </div>
    ${renderUpdateItems(changes)}
    <a class="latest-update-details" href="?changelog">查看完整更新日志 <span aria-hidden="true">→</span></a>
  </dialog>`
}

export function renderChangelogHtml(homeUrl: string): string {
  return `<main class="changelog-page">
    <a class="changelog-link" href="${escapeHtml(homeUrl)}">← 返回出题</a>
    <h1>更新日志</h1>
    <section class="changelog-intro" aria-labelledby="changelog-intro-title">
      <h2 id="changelog-intro-title">为什么做这个网站？</h2>
      <p>孩子上小学后，老师建议在家练练计算。以前我常上网找练习卷，要找到难度和题量都合适的，并不容易。后来有了 AI，我就试着用 Vibe Coding 做了这个小工具：想练什么就选什么，生成后可以直接打印。</p>
      <p>我也在家里用它，会根据实际练习时遇到的问题继续更新。网站完全免费、没有广告。题目、预览和答案都在浏览器本地生成，不用注册或登录，也不用提交孩子或家长的个人信息。</p>
    </section>
    ${updates.map(({ date, changes }) => `<section class="changelog-entry">
      <h2><time datetime="${date}">${date}</time></h2>
      ${renderUpdateItems(changes)}
    </section>`).join('')}
  </main>`
}
