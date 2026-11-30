import type { AppSettings } from './advanced-generator'
import type { Worksheet } from './generator'
import { escapeHtml, questionMarkup, verticalMarkup, worksheetColumnCount, worksheetSubtitle, worksheetTitle } from './problem-view'
import type { PaperStyle } from './ui-constants'
import { operationNames } from './ui-constants'

export interface PrintContext {
  settings: AppSettings
  paperStyle: PaperStyle
  copies: number
  qrImages: string[]
  sheetUrlForCopy: (copyIndex: number) => string
  siteHost: string
  generatedOn: string
}

export function questionsPerPage(count: AppSettings['count']): number {
  return count === 100 ? 50 : count
}

export function worksheetSheetCount(count: AppSettings['count']): number {
  return count === 100 ? 2 : 1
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

function miPattern(step = 16, width = 210, height = 297): string {
  const cols = Math.floor(width / step)
  const rows = Math.floor(height / step)
  let diagonals = ''
  for (let column = 0; column < cols; column++) {
    for (let row = 0; row < rows; row++) {
      const left = column * step
      const top = row * step
      const right = left + step
      const bottom = top + step
      diagonals += `<line class="pattern-dash" x1="${left}" y1="${top}" x2="${right}" y2="${bottom}"/>`
      diagonals += `<line class="pattern-dash" x1="${right}" y1="${top}" x2="${left}" y2="${bottom}"/>`
    }
  }
  return gridLines(step, width, height) + diagonals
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
    contents = Array.from({ length: 18 }, (_, index) => {
      const y = 10 + index * 16
      return `<line x1="0" y1="${y}" x2="210" y2="${y}"/><line class="pattern-rule" x1="0" y1="${y + 4.5}" x2="210" y2="${y + 4.5}"/>`
    }).join('')
  } else if (style === 'dots') {
    contents = xs.map((x) => ys.map((y) => `<circle cx="${x}" cy="${y}" r=".38"/>`).join('')).join('')
  } else if (style === 'tianzi') {
    const tianzi = Array.from({ length: 13 }, (_, i) => 10 + i * 16).map((x) =>
      `<line x1="${x}" y1="0" x2="${x}" y2="297"/>`).join('') +
      Array.from({ length: 19 }, (_, i) => 9 + i * 16).map((y) =>
        `<line x1="0" y1="${y}" x2="210" y2="${y}"/>`).join('')
    const cross = Array.from({ length: 12 }, (_, i) => 18 + i * 16).map((x) =>
      `<line class="pattern-dash" x1="${x}" y1="0" x2="${x}" y2="297"/>`).join('') +
      Array.from({ length: 18 }, (_, i) => 17 + i * 16).map((y) =>
        `<line class="pattern-dash" x1="0" y1="${y}" x2="210" y2="${y}"/>`).join('')
    contents = tianzi + cross
  } else {
    contents = miPattern()
  }
  return `<svg class="page-pattern pattern-${style}" viewBox="0 0 210 297" preserveAspectRatio="none" aria-hidden="true" focusable="false">${contents}</svg>`
}

export function printPage(
  ctx: PrintContext,
  worksheet: Worksheet,
  page: number,
  copyIndex: number,
): string {
  const { settings, paperStyle, copies, qrImages, sheetUrlForCopy } = ctx
  const perPage = questionsPerPage(settings.count)
  const start = page * perPage
  const problems = worksheet.problems.slice(start, start + perPage)
  const columnCount = worksheetColumnCount(problems, settings.operands, settings.limit)
  const rows = Math.ceil(perPage / columnCount)
  const columns = Array.from({ length: columnCount }, (_, column) =>
    problems.slice(column * rows, column * rows + rows))
  const dense = perPage === 60 ? ' paper-dense' : ''
  return `<section class="paper paper-${paperStyle} ${columnCount === 5 ? 'compact-paper' : ''}${dense}" aria-label="试卷第 ${page + 1} 页">${pagePattern(paperStyle)}
    <div class="paper-top">
      <div class="paper-heading"><div><span class="paper-kicker">${copies > 1 ? `第 ${copyIndex + 1} 份 · ` : ''}今天也要加油呀！</span><h2>${worksheetTitle()}</h2></div><div class="paper-heading-right"><div class="paper-qr-stack"><a class="paper-qr" href="${sheetUrlForCopy(copyIndex)}" aria-label="扫码查看这份试卷的答案">${qrImages[copyIndex] ? `<img src="${qrImages[copyIndex]}" alt="扫码查看这份试卷的答案" width="90" height="90">` : '<span>二维码生成中</span>'}</a><span class="paper-qr-hint">扫码看答案</span></div></div></div>
      <p class="paper-subtitle">${worksheetSubtitle({ ...settings, operations: settings.operations.map((operation) => operationNames[operation]) })}</p>
      <div class="student-fields"><span>姓名：<i></i></span><span>日期：<i></i></span><span>班级：<i></i></span><span>得分：<i></i></span><span>用时：<i></i> 分 <i></i> 秒</span></div>
    </div>
    <div class="paper-columns" style="--question-columns:${columnCount};--question-rows:${rows}">${columns.map((column, columnIndex) => `<div class="problem-column">${column.map((problem, index) =>
      `<div class="problem ${problem.vertical ? 'vertical-problem' : ''}" data-problem-type="${problem.type ?? 'calculation'}"><span class="problem-number">${start + columnIndex * rows + index + 1}.</span><span class="problem-expression">${problem.vertical ? verticalMarkup(problem) : questionMarkup(problem)}</span>${!problem.question ? '<span class="answer-area" aria-hidden="true"></span>' : ''}</div>`
    ).join('')}</div>`).join('')}</div>
    <div class="paper-foot"><span class="paper-foot-note">认真检查每一道题，你真棒！</span>${paperFootMeta(ctx)}</div>
  </section>`
}

/** 50 题多份打印时，每两张答案 A4 各放一份；100 题仍是一份一页。 */
export function answerCopiesPerPage(count: number): number {
  return count === 50 ? 2 : 1 // 60 题与 100 题答案页各占一张 A4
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
      `<div class="answer-row"><span>${columnIndex * 25 + index + 1}.</span><strong>${escapeHtml(problem.answer)}</strong></div>`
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
  return `<section class="paper answer-page${bundled ? ' answer-page-multi' : ''}" aria-label="参考答案">
    <div class="paper-top"><div class="paper-heading"><div><span class="paper-kicker">家长核对专用 · 与题目分开</span><h2>${title}</h2></div><span class="paper-page">${settings.count} 题</span></div>
      <p class="paper-subtitle">${bundleNote}按题号查找答案 · 多个空按顺序填写 · 分数可填等值形式</p></div>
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
