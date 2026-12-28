import {
  generateCalculationProblem,
  type Expression,
  type Operation,
  type Problem,
} from '../generator'
import type { AppSettings } from '../app-settings'
import { apply, pick, randomInt, specialtyOperations } from './utils'

export function calculation(settings: AppSettings, random: () => number): Problem {
  return { ...generateCalculationProblem(settings, random), type: 'calculation' }
}

function replacementValue(expression: Expression, position: number, replacement: number, limit: number): number | null {
  let leaf = 0
  const visit = (node: Expression): number | null => {
    if (node.kind === 'number') return leaf++ === position ? replacement : node.value
    const left = visit(node.left)
    const right = visit(node.right)
    if (left === null || right === null) return null
    const value = apply(node.operator, left, right)
    return value !== null && value >= 0 && value <= limit ? value : null
  }
  return visit(expression)
}

export function missing(settings: AppSettings, random: () => number): Problem {
  const base = generateCalculationProblem(settings, random)
  const tokens = base.text.split(' ')
  const numberIndexes = tokens.map((_, index) => index).filter((index) => index % 2 === 0)
  const uniquePositions = numberIndexes.map((_, position) => position).filter((position) => {
    if (!base.expression) return false
    let solutions = 0
    for (let value = 0; value <= settings.limit; value++) {
      if (replacementValue(base.expression, position, value, settings.limit) === base.answer) solutions++
      if (solutions > 1) return false
    }
    return solutions === 1
  })
  const hiddenPosition = pick([...uniquePositions, numberIndexes.length], random)
  const solution = `${base.text} = ${base.answer}`
  if (hiddenPosition === numberIndexes.length) {
    return {
      type: 'missing', text: `${base.text} = □`, question: `${base.text} = □`,
      answer: base.answer, solution,
    }
  }
  const tokenIndex = numberIndexes[hiddenPosition]
  const answer = Number(tokens[tokenIndex])
  tokens[tokenIndex] = '□'
  const question = `${tokens.join(' ')} = ${base.answer}`
  return { type: 'missing', text: question, question, answer, solution }
}

export function comparison(settings: AppSettings, random: () => number): Problem {
  const useExpression = random() < 0.5
  const base = useExpression ? generateCalculationProblem(settings, random) : null
  const leftValue = base ? Number(base.answer) : randomInt(0, settings.limit, random)
  const right = random() < 0.25 ? leftValue : randomInt(0, settings.limit, random)
  const answer = leftValue > right ? '＞' : leftValue < right ? '＜' : '＝'
  const leftText = base?.text ?? String(leftValue)
  const question = `${leftText} □ ${right}`
  return { type: 'comparison', text: question, question, answer, solution: `${leftText} ${answer} ${right}` }
}

export function operatorProblem(settings: AppSettings, random: () => number): Problem | null {
  for (let attempt = 0; attempt < 500; attempt++) {
    const left = randomInt(1, settings.limit, random)
    const right = randomInt(1, settings.limit, random)
    const operator = pick(specialtyOperations, random)
    const result = apply(operator, left, right)
    if (result === null || result < 0 || result > settings.limit || !Number.isInteger(result)) continue
    const matches = specialtyOperations.filter((candidate) => apply(candidate, left, right) === result)
    if (matches.length !== 1 || matches[0] !== operator) continue
    const question = `${left} □ ${right} = ${result}`
    return {
      type: 'operator', text: question, question, answer: operator,
      solution: `${left} ${operator} ${right} = ${result}`,
    }
  }
  return null
}

function multiplicationModes(settings: AppSettings): number[] {
  const mul = settings.operations.includes('×')
  const div = settings.operations.includes('÷')
  if (mul && div) return [0, 1, 2, 3]
  if (div) return [1]
  if (mul) return [0, 2, 3]
  return [0, 1, 2, 3]
}

export function multiplication(settings: AppSettings, random: () => number): Problem {
  const table = pick(settings.multiplicationTables, random)
  const factor = randomInt(2, 9, random)
  const product = table * factor
  const modes = multiplicationModes(settings)
  const mode = pick(modes, random)
  if (mode === 0) {
    const question = `${table} × ${factor} = □`
    return { type: 'multiplication', text: question, question, answer: product, solution: `${table} × ${factor} = ${product}` }
  }
  if (mode === 1) {
    const question = `${product} ÷ ${table} = □`
    return { type: 'multiplication', text: question, question, answer: factor, solution: `${product} ÷ ${table} = ${factor}` }
  }
  if (mode === 2) {
    const question = `□ × ${factor} = ${product}`
    return { type: 'multiplication', text: question, question, answer: table, solution: `${table} × ${factor} = ${product}` }
  }
  const question = `${table} × □ = ${product}`
  return { type: 'multiplication', text: question, question, answer: factor, solution: `${table} × ${factor} = ${product}` }
}

function verticalBase(settings: AppSettings, random: () => number) {
  const base = generateCalculationProblem({ ...settings, operands: 2 }, random)
  const node = base.expression
  if (!node || node.kind !== 'operation') throw new Error('竖式表达式无效。')
  return {
    text: base.text, result: node.value,
    vertical: { top: node.left.value, bottom: node.right.value, operator: node.operator },
  }
}

function fullVerticalProblem(
  settings: AppSettings,
  random: () => number,
  type: 'vertical' | 'vertical-calculation',
): Problem {
  const { text, result, vertical } = verticalBase(settings, random)
  return {
    type, text: `竖式 ${text}`, question: `竖式 ${text}`,
    answer: result, solution: `${text} = ${result}`, vertical,
  }
}

export function verticalV4(settings: AppSettings, random: () => number): Problem {
  return fullVerticalProblem(settings, random, 'vertical')
}

export function verticalCalculation(settings: AppSettings, random: () => number): Problem {
  return fullVerticalProblem(settings, random, 'vertical-calculation')
}

interface DigitPosition {
  field: number
  index: number
  place: number
  digit: number
  minimum: number
}

function hasUniqueCompletion(operator: Operation, values: number[], blanks: DigitPosition[]): boolean {
  const candidate = [...values]
  let solutions = 0
  const search = (index: number): boolean => {
    if (index === blanks.length) {
      // Uniqueness must follow from the printed digits, not the generator settings.
      if (apply(operator, candidate[0], candidate[1]) === candidate[2]) solutions++
      return solutions > 1
    }
    const { field, place, digit, minimum } = blanks[index]
    const current = candidate[field]
    for (let replacement = minimum; replacement <= 9; replacement++) {
      candidate[field] = current + (replacement - digit) * place
      if (search(index + 1)) return true
    }
    candidate[field] = current
    return false
  }
  return !search(0) && solutions === 1
}

export function vertical(settings: AppSettings, random: () => number): Problem {
  const { text, result, vertical } = verticalBase(settings, random)
  const { operator } = vertical
  const values = [vertical.top, vertical.bottom, result]
  const digits = values.map((value) => [...String(value)])
  // Long division reads quotient first, then divisor and dividend from left to right.
  const order = operator === '÷' ? [2, 1, 0] : [0, 1, 2]
  const positions: DigitPosition[] = order.flatMap((field) => digits[field].map((digit, index) => ({
    field, index, digit: Number(digit), place: 10 ** (digits[field].length - index - 1),
    minimum: index === 0 && digits[field].length > 1 ? 1 : 0,
  })))
  const pairs = positions.flatMap((first, index) => positions.slice(index + 1).map((second) => [first, second]))
    .filter((pair) => hasUniqueCompletion(operator, values, pair))
  // If no pair works, at least one result digit can always be hidden on its own.
  const blanks = pick(pairs.length ? pairs : positions.map((position) => [position])
    .filter((single) => hasUniqueCompletion(operator, values, single)), random)
  for (const { field, index } of blanks) digits[field][index] = '□'
  const [top, bottom, maskedResult] = digits.map((value) => value.join(''))
  const question = `${top} ${operator} ${bottom} = ${maskedResult}`
  return {
    type: 'vertical', text: question, question, solution: `${text} = ${result}`,
    answer: blanks.map(({ digit }) => digit).join('、'),
    vertical: { ...vertical, fill: { top, bottom, result: maskedResult } },
  }
}

export function remainderProblem(settings: AppSettings, random: () => number): Problem {
  if (settings.limit < 3) throw new Error('有余数除法至少需要 3 以内的范围，请扩大数字范围。')
  const divisor = randomInt(2, Math.min(9, settings.limit - 1), random)
  const maximumQuotient = Math.floor((settings.limit - 1) / divisor)
  const quotient = randomInt(1, maximumQuotient, random)
  const remainder = randomInt(1, Math.min(divisor - 1, settings.limit - quotient * divisor), random)
  const dividend = quotient * divisor + remainder
  const question = `${dividend} ÷ ${divisor} = □ …… □`
  const answer = `${quotient} …… ${remainder}`
  return { type: 'remainder', text: question, question, answer, solution: `${dividend} ÷ ${divisor} = ${answer}` }
}
