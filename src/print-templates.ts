import type { AppSettings } from './advanced-generator'
import type { Worksheet } from './generator'
import { answerBlankOrder, escapeHtml, questionMarkup, verticalMarkup, worksheetColumnCount, worksheetSubtitle, worksheetTitle } from './problem-view'
import type { PaperStyle } from './ui-constants'
import { operationNames } from './ui-constants'
import { seededRandom } from './worksheet-link'

const worksheetKickers = [
  '今天也要加油呀！',
  '每天进步一点点！',
  '相信自己，你可以！',
  '慢慢想，稳稳算！',
  '坚持练习，继续加油！',
  '认真思考，越练越棒！',
  '今天也要努力前进！',
  '小小进步，值得骄傲！',
  '专注每一步，你真棒！',
  '勇敢挑战，尽力就好！',
  '动动脑筋，答案会来！',
  '先认真，再相信自己！',
] as const

const worksheetFootNotes = [
  '认真检查每一道题，你真棒！',
  '做完再检查一遍，会更棒！',
  '每一道题，都是一次进步！',
  '不急不慌，认真就好！',
  '发现小错误，也是在学习！',
  '今天的努力，会变成实力！',
  '写好每一步，给自己点赞！',
  '坚持到底，就是了不起！',
  '做错没关系，弄懂最重要！',
  '一点点练习，带来大进步！',
  '认真检查，给自己一个好成绩！',
  '今天练习完，也要及时休息！',
] as const

export interface PrintContext {
  settings: AppSettings
  paperStyle: PaperStyle
  copies: number
  qrImages: string[]
  sheetUrlForCopy: (copyIndex: number) => string
  siteHost: string
  generatedOn: string
  /** 闯关模式下试卷主标题 */
  levelHeading?: string
}

export function questionsPerPage(count: AppSettings['count']): number {
  return count === 100 ? 50 : count
}

export function worksheetSheetCount(count: AppSettings['count']): number {
  return count === 100 ? 2 : 1
}

export function worksheetMessages(seed: number): { kicker: string; footNote: string } {
  const random = seededRandom(seed)
  return {
    kicker: worksheetKickers[Math.floor(random() * worksheetKickers.length)],
    footNote: worksheetFootNotes[Math.floor(random() * worksheetFootNotes.length)],
  }
}

function paperFootDate(ctx: PrintContext): string {
  return `<span class="paper-foot-meta"><time class="paper-foot-date" datetime="${escapeHtml(ctx.generatedOn)}">${escapeHtml(ctx.generatedOn)}</time></span>`
}

function paperFootMeta(ctx: PrintContext): string {
  return `<span class="paper-foot-meta"><span class="paper-foot-host">${escapeHtml(ctx.siteHost)}</span><span class="paper-foot-sep" aria-hidden="true">·</span><time class="paper-foot-date" datetime="${escapeHtml(ctx.generatedOn)}">${escapeHtml(ctx.generatedOn)}</time></span>`
}

function gridLines(step: number, width = 210, height = 297): string {
  const vertical = Array.from({ length: Math.floor(width / step) + 1 }, (_, index) => {
    const x = index * step
    return `<line x1="${x}" y1="0" x2="${x}" y2="${height}"/>`
  }).join('')
  const horizontal = Array.from({ length: Math.floor(height / step) + 1 }, (_, index) => {
    const y = index * step
    return `<line x1="0" y1="${y}" x2="${width}" y2="${y}"/>`
  }).join('')
  return vertical + horizontal
}

export function pagePattern(style: PaperStyle): string {
  if (style === 'plain') return ''
  const xs = Array.from({ length: 24 }, (_, i) => 12 + i * 8)
  const ys = Array.from({ length: 35 }, (_, i) => 12 + i * 8)
  let contents = ''
  if (style === 'squares') {
    contents = xs.map((x) => `<line x1="${x}" y1="0" x2="${x}" y2="297"/>`).join('') +
      ys.map((y) => `<line x1="0" y1="${y}" x2="210" y2="${y}"/>`).join('')
  } else if (style === 'large-squares') {
    contents = gridLines(20)
  } else if (style === 'lines') {
    contents = ys.map((y) => `<line x1="0" y1="${y}" x2="210" y2="${y}"/>`).join('')
  } else if (style === 'double-lines') {
    contents = Array.from({ length: 20 }, (_, index) => {
      const y = 12 + index * 14
      return `<line x1="0" y1="${y}" x2="210" y2="${y}"/>`
    }).join('')
  } else if (style === 'dots') {
    contents = xs.map((x) => ys.map((y) => `<circle cx="${x}" cy="${y}" r=".38"/>`).join('')).join('')
  } else if (style === 'tianzi') {
    contents = Array.from({ length: 15 }, (_, i) => 8 + i * 14).map((x) =>
      `<line x1="${x}" y1="0" x2="${x}" y2="297"/>`,
    ).join('')
  } else {
    contents = gridLines(12)
  }
  return `<svg class="page-pattern pattern-${style}" viewBox="0 0 210 297" preserveAspectRatio="none" aria-hidden="true" focusable="false">${contents}</svg>`
}

export function printPage(
  ctx: PrintContext,
  worksheet: Worksheet,
  page: number,
  copyIndex: number,
  seed = copyIndex,
): string {
  const { settings, paperStyle, copies, qrImages, sheetUrlForCopy, levelHeading } = ctx
  const messages = worksheetMessages(seed)
  const copyLabel = copies > 1 ? `第 ${copyIndex + 1} 份 · ` : ''
  const levelLabel = levelHeading ? '计算闯关 · ' : ''
  const kicker = `${copyLabel}${levelLabel}${messages.kicker}`
  const perPage = questionsPerPage(settings.count)
  const start = page * perPage
  const problems = worksheet.problems.slice(start, start + perPage)
  const columnCount = worksheetColumnCount(problems, settings.operands, settings.limit)
  const rows = Math.ceil(perPage / columnCount)
  const columns = Array.from({ length: columnCount }, (_, column) =>
    problems.slice(column * rows, column * rows + rows))
  const dense = perPage === 60 ? ' paper-dense' : ''
  const verticalHint = problems.some((problem) => problem.vertical?.fill) ? ' · 竖式每对括号填一位数字' : ''
  return `<section class="paper paper-${paperStyle} ${columnCount === 5 ? 'compact-paper' : ''}${dense}" aria-label="试卷第 ${page + 1} 页">${pagePattern(paperStyle)}
    <div class="paper-top">
      <div class="paper-heading"><div><span class="paper-kicker">${escapeHtml(kicker)}</span><h2>${worksheetTitle(levelHeading)}</h2></div><div class="paper-heading-right"><div class="paper-qr-stack"><a class="paper-qr" href="${sheetUrlForCopy(copyIndex)}" aria-label="扫码查看这份试卷的答案">${qrImages[copyIndex] ? `<img src="${qrImages[copyIndex]}" alt="扫码查看这份试卷的答案" width="90" height="90">` : '<span>二维码生成中</span>'}</a><span class="paper-qr-hint">扫码看答案</span></div></div></div>
      <p class="paper-subtitle">${worksheetSubtitle({ ...settings, operations: settings.operations.map((operation) => operationNames[operation]) })}${verticalHint}</p>
      <div class="student-fields"><span>姓名：<i></i></span><span>日期：<i></i></span><span>班级：<i></i></span><span>得分：<i></i></span><span>用时：<i></i> 分 <i></i> 秒</span></div>
    </div>
    <div class="paper-columns" style="--question-columns:${columnCount};--question-rows:${rows}">${columns.map((column, columnIndex) => `<div class="problem-column">${column.map((problem, index) =>
      `<div class="problem ${problem.vertical ? 'vertical-problem' : ''}" data-problem-type="${problem.type ?? 'calculation'}"><span class="problem-number">${start + columnIndex * rows + index + 1}.</span><span class="problem-expression">${problem.vertical ? verticalMarkup(problem) : questionMarkup(problem)}</span>${!problem.question ? '<span class="answer-area" aria-hidden="true"></span>' : ''}</div>`
    ).join('')}</div>`).join('')}</div>
    <div class="paper-foot"><span class="paper-foot-note">${escapeHtml(messages.footNote)}</span>${paperFootDate(ctx)}</div>
  </section>`
}

/** 50 题模式可合印两份答案；60 或 100 题模式每份答案单独一页。 */
export function answerCopiesPerPage(count: number): number {
  return count === 50 ? 2 : 1
}

export function answerPageCount(copies: number, count: number): number {
  return Math.ceil(copies / answerCopiesPerPage(count))
}

function answerColumnsMarkup(worksheet: Worksheet, count: number): string {
  const columnCount = 2
  const rows = Math.ceil(count / columnCount)
  const columns = Array.from({ length: columnCount }, (_, column) =>
    worksheet.problems.slice(column * rows, column * rows + rows))
  return `<div class="answer-columns" style="--answer-columns:${columnCount};--answer-rows:${rows}">${columns.map((column, columnIndex) =>
    `<div class="answer-column">${column.map((problem, index) =>
      `<div class="answer-row"><span>${columnIndex * rows + index + 1}.</span><strong>${escapeHtml(problem.answer)}</strong></div>`
    ).join('')}</div>`).join('')}</div>`
}

function answerBundlePage(
  ctx: PrintContext,
  group: Array<{ worksheet: Worksheet; copyIndex: number }>,
): string {
  const { settings, copies } = ctx
  const bundled = group.length > 1
  const copyNumbers = group.map(({ copyIndex }) => copyIndex + 1)
  const title = copies > 1
    ? bundled ? `参考答案 · 第 ${copyNumbers.join('、')} 份` : `参考答案 · 第 ${copyNumbers[0]} 份`
    : '参考答案'
  const bundleNote = copies > 1 && settings.count === 50
    ? bundled ? '50 题多份时两份答案合印一张，省纸 · ' : ''
    : ''
  const bundles = group.map(({ worksheet, copyIndex }) =>
    `<div class="answer-bundle"${copies > 1 ? ` aria-label="第 ${copyIndex + 1} 份答案"` : ''}>${copies > 1 ? `<p class="answer-bundle-label">第 ${copyIndex + 1} 份</p>` : ''}${answerColumnsMarkup(worksheet, settings.count)}</div>`).join('')
  const blankOrder = answerBlankOrder(group.map(({ worksheet }) => worksheet))
  return `<section class="paper answer-page${bundled ? ' answer-page-multi' : ''}" aria-label="参考答案">
    <div class="paper-top"><div class="paper-heading"><div><span class="paper-kicker">家长核对专用 · 与题目分开</span><h2>${title}</h2></div><span class="paper-page">${settings.count} 题</span></div>
      <p class="paper-subtitle">${bundleNote}按题号查找答案 · ${blankOrder} · 分数可填等值形式</p></div>
    <div class="answer-bundles" style="--answer-bundles:${group.length}">${bundles}</div>
    <div class="paper-foot"><span class="paper-foot-note">答案页与题目分开打印</span>${paperFootMeta(ctx)}</div>
  </section>`
}

export function answerPagesForWorksheets(ctx: PrintContext, worksheets: Worksheet[]): string {
  const per = answerCopiesPerPage(ctx.settings.count)
  const bundles = worksheets.map((worksheet, copyIndex) => ({ worksheet, copyIndex }))
  let html = ''
  for (let index = 0; index < bundles.length; index += per) {
    html += answerBundlePage(ctx, bundles.slice(index, index + per))
  }
  return html
}

export function answerPage(ctx: PrintContext, worksheet: Worksheet, copyIndex: number): string {
  return answerBundlePage(ctx, [{ worksheet, copyIndex }])
}
