import type { Problem, Worksheet } from './generator'

export function escapeHtml(value: string | number): string {
  return String(value).replace(/[&<>"']/g, (character) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!)
}

export function questionText(problem: Problem): string {
  return problem.question ?? `${problem.text} =`
}

const blankParentheses = '<span>(</span><span>)</span>'

export function questionMarkup(problem: Problem): string {
  const symbolQuestion = problem.type === 'comparison' || problem.type === 'operator'
  return escapeHtml(questionText(problem)).replace(/[□○]/g, (marker) => {
    const label = symbolQuestion || marker === '○' ? '填写符号' : '填空'
    return `<span class="question-blank" role="img" aria-label="${label}">${blankParentheses}</span>`
  })
}

export function verticalMarkup(problem: Problem): string {
  const vertical = problem.vertical
  if (!vertical) return questionMarkup(problem)
  const { top, bottom, operator, fill } = vertical
  if (fill) {
    const division = operator === '÷'
    const label = division
      ? `商：${fill.result}，除数：${fill.bottom}，被除数：${fill.top}`
      : `${fill.top} ${operator} ${fill.bottom} = ${fill.result}`
    const above = verticalDigits(division ? fill.result : fill.top)
    const left = division ? verticalDigits(fill.bottom) : escapeHtml(operator)
    const right = verticalDigits(division ? fill.top : fill.bottom)
    return `<span class="vertical-fill${division ? ' vertical-fill-division' : ''}" role="img" aria-label="${escapeHtml(label.replaceAll('□', '空格'))}"><span class="vertical-fill-above">${above}</span><span class="vertical-fill-left">${left}</span><span class="vertical-fill-right">${right}</span>${division ? '' : `<span class="vertical-fill-result">${verticalDigits(fill.result)}</span>`}</span>`
  }
  if (operator === '÷') {
    return `<span class="vertical-division" aria-label="${top} 除以 ${bottom}"><span class="division-quotient" aria-hidden="true"></span><span class="division-numbers"><span>${bottom}</span><span class="division-dividend">${top}</span></span><span class="vertical-working" aria-hidden="true"></span></span>`
  }
  return `<span class="vertical-equation" aria-label="${top} ${operator} ${bottom}"><span class="vertical-top">${top}</span><span class="vertical-bottom"><span>${operator}</span><span>${bottom}</span></span><span class="vertical-working" aria-hidden="true"></span></span>`
}

function verticalDigits(digits: string): string {
  return `<span class="vertical-digits">${[...digits].map((digit) => digit === '□'
    ? `<span class="vertical-digit vertical-digit-blank">${blankParentheses}</span>`
    : `<span class="vertical-digit">${escapeHtml(digit)}</span>`).join('')}</span>`
}

export function answerMarkup(problem: Problem): string {
  if (problem.vertical) {
    const result = problem.vertical.fill
      ? `<span class="shared-result">填 <strong>${escapeHtml(problem.answer)}</strong></span>`
      : `<span class="shared-result">= <strong>${escapeHtml(problem.answer)}</strong></span>`
    const question = `<span class="shared-vertical">${verticalMarkup(problem)}${result}</span>`
    return `${question}${problem.solution ? `<small class="shared-solution">${escapeHtml(problem.solution)}</small>` : ''}`
  }
  if (!problem.question) {
    return `${escapeHtml(problem.text)} <span class="shared-result">= <strong>${escapeHtml(problem.answer)}</strong></span>`
  }
  const result = `<span class="shared-result">填 <strong>${escapeHtml(problem.answer)}</strong></span>`
  const question = `<span>${questionMarkup(problem)}</span> ${result}`
  return `${question}${problem.solution ? `<small class="shared-solution">${escapeHtml(problem.solution)}</small>` : ''}`
}

export function answerBlankOrder(worksheets: Worksheet[]): string {
  return worksheets.some(({ problems }) => problems.some((problem) => problem.vertical?.fill))
    ? '多个空按顺序填写（竖式从上到下、同一行从左到右）'
    : '多个空按顺序填写'
}

export function worksheetColumnCount(problems: Problem[], _operands: number, _limit: number): number {
  // Pure vertical sheets stay five columns × ten rows; all other mixes use three columns.
  if (problems.every((problem) => problem.vertical)) return 5
  return 3
}

export function worksheetTitle(levelHeading?: string): string {
  if (levelHeading) return levelHeading
  return '小小数学家 - 数学练习卷'
}

export function worksheetSubtitle(settings: { limit: number; operands: number; operations: string[]; problemTypes: string[] }): string {
  const arithmeticOnly = settings.problemTypes.length === 1 && settings.problemTypes[0] === 'calculation'
  if (arithmeticOnly) return `${settings.limit} 以内 · ${settings.operations.join(' · ')} · 每题 ${settings.operands} 个数字`
  const labels: Record<string, string> = {
    calculation: '口算', missing: '填空', comparison: '比较', operator: '填符号', multiplication: '口诀',
    vertical: '竖式填空', 'vertical-calculation': '竖式计算',
    remainder: '余数', time: '时间', money: '人民币', unit: '单位', fraction: '分数', decimal: '小数',
  }
  const joined = settings.problemTypes.map((type) => labels[type] ?? type).join(' · ')
  return joined.length > 44 ? `综合练习 · ${settings.problemTypes.length} 种题型` : `综合练习 · ${joined}`
}
