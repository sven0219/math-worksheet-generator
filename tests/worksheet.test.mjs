import test from 'node:test'
import assert from 'node:assert/strict'
import { advanced, generator, links, view, learningLevels } from './modules.mjs'

const settings = (overrides = {}) => ({
  count: 100, limit: 200, operations: ['+', '−', '×', '÷'], operands: 4,
  additionRegrouping: 'any', subtractionRegrouping: 'any',
  problemTypes: ['calculation'], multiplicationTables: [2, 3, 4, 5, 6, 7, 8, 9],
  ...overrides,
})
const seeded = links.seededRandom
const apply = (operator, left, right) => {
  if (operator === '+') return left + right
  if (operator === '−') return left - right
  if (operator === '×') return left * right
  if (right === 0 || left % right !== 0) return NaN
  return left / right
}
const inRange = (value, limit = 200) => {
  assert(Number.isInteger(value) && value >= 0 && value <= limit, `out of range: ${value}`)
}
function evaluateTokens(tokens, limit = 200) {
  let term = Number(tokens[0])
  let total = 0
  let pending = '+'
  inRange(term, limit)
  for (let index = 1; index < tokens.length; index += 2) {
    const operator = tokens[index]
    const next = Number(tokens[index + 1])
    inRange(next, limit)
    if (operator === '×' || operator === '÷') {
      term = apply(operator, term, next)
      inRange(term, limit)
    } else {
      total = apply(pending, total, term)
      inRange(total, limit)
      pending = operator
      term = next
    }
  }
  total = apply(pending, total, term)
  inRange(total, limit)
  return total
}
function validate(problem, configuration) {
  const { type, question, answer } = problem
  const limit = configuration.limit
  assert(!/[()]/.test(question ?? problem.text), 'new problems have no parentheses')
  if (type === 'calculation') {
    assert.equal(evaluateTokens(problem.text.split(' '), limit), answer)
  } else if (type === 'missing') {
    const [left, right] = question.split(' = ')
    if (right === '□') assert.equal(evaluateTokens(left.split(' '), limit), answer)
    else {
      let matches = 0
      for (let candidate = 0; candidate <= limit; candidate++) {
        try {
          if (evaluateTokens(left.replace('□', String(candidate)).split(' '), limit) === Number(right)) {
            assert.equal(candidate, answer)
            matches++
          }
        } catch (cause) {
          // Invalid intermediate results are not admissible solutions.
          if (!String(cause.message).includes('out of range')) throw cause
        }
      }
      assert.equal(matches, 1, `non-unique missing operand: ${question}`)
    }
  } else if (type === 'comparison') {
    const [left, right] = question.split(' □ ')
    const value = evaluateTokens(left.split(' '), limit)
    assert.equal(answer, value > Number(right) ? '＞' : value < Number(right) ? '＜' : '＝')
  } else if (type === 'operator') {
    const match = /^(\d+) □ (\d+) = (\d+)$/.exec(question)
    const [, left, right, result] = match.map(Number)
    const matches = ['+', '−', '×', '÷'].filter((operation) => apply(operation, left, right) === result)
    assert.deepEqual(matches, [answer], `ambiguous operator: ${question}`)
    inRange(result, limit)
  } else if (type === 'multiplication') {
    const solved = question.replace('□', String(answer))
    const [left, right] = solved.split(' = ')
    assert.equal(evaluateTokens(left.split(' '), 81), Number(right))
    const factors = problem.solution.match(/^(\d+) × (\d+) =/)
    const division = problem.solution.match(/^\d+ ÷ (\d+) =/)
    assert(configuration.multiplicationTables.includes(Number((factors ?? division)[1])))
  } else if (type === 'vertical' || type === 'vertical-calculation') {
    const { top, bottom, operator, fill } = problem.vertical
    const result = apply(operator, top, bottom)
    inRange(top, limit); inRange(bottom, limit); inRange(result, limit)
    const markup = view.verticalMarkup(problem)
    if (!fill) {
      assert.equal(problem.answer, result)
      assert.equal(problem.question, `竖式 ${top} ${operator} ${bottom}`)
      assert(markup.includes(operator === '÷' ? 'vertical-division' : 'vertical-equation'))
      assert(!markup.includes('vertical-digit-blank'))
      return
    }
    const division = operator === '÷'
    const masks = division ? [fill.result, fill.bottom, fill.top] : [fill.top, fill.bottom, fill.result]
    const blankCount = masks.join('').split('□').length - 1
    assert(blankCount === 1 || blankCount === 2)
    assert.equal((markup.match(/class="vertical-digit vertical-digit-blank"/g) ?? []).length, blankCount)
    assert.equal(markup.includes('vertical-fill-division'), division)
    const solutions = []
    // Try every decimal-digit completion independently of the worksheet's range or carry settings.
    for (let candidate = 0; candidate < 10 ** blankCount; candidate++) {
      const digits = String(candidate).padStart(blankCount, '0').split('')
      let index = 0
      const completed = masks.map((mask) => mask.replaceAll('□', () => digits[index++]))
      if (completed.some((value) => /^0\d/.test(value))) continue
      const [first, second, third] = completed.map(Number)
      if (division ? apply(operator, third, second) === first : apply(operator, first, second) === third) {
        assert.deepEqual([first, second, third], division ? [result, bottom, top] : [top, bottom, result])
        solutions.push(digits.join('、'))
      }
    }
    assert.deepEqual(solutions, [answer], `ambiguous vertical fill: ${question}`)
  } else if (type === 'remainder') {
    const [dividend, divisor] = question.match(/\d+/g).map(Number)
    const [quotient, remainder] = answer.match(/\d+/g).map(Number)
    assert.equal(quotient * divisor + remainder, dividend)
    assert(divisor > 0 && quotient > 0 && remainder > 0 && remainder < divisor)
    for (const number of [dividend, divisor, quotient, remainder]) inRange(number, limit)
  } else if (type === 'decimal') {
    const [, left, operator, right] = /^(\d+\.\d) ([+−]) (\d+\.\d) = □$/.exec(question)
    const scaledLeft = Math.round(Number(left) * 10)
    const scaledRight = Math.round(Number(right) * 10)
    const result = apply(operator, scaledLeft, scaledRight)
    assert.equal(answer, (result / 10).toFixed(1))
    inRange(result, limit * 10)
  } else if (type === 'fraction') {
    const [, left, denominator, operator, right, secondDenominator] = /^(\d+)\/(\d+) ([+−]) (\d+)\/(\d+) = □$/.exec(question)
    assert.equal(denominator, secondDenominator)
    const [numerator, divisor = '1'] = String(answer).split('/')
    assert.equal(Number(numerator) * Number(denominator), apply(operator, Number(left), Number(right)) * Number(divisor))
    assert(Number(numerator) / Number(divisor) >= 0 && Number(numerator) / Number(divisor) <= 1)
  } else if (type === 'time') {
    if (question.includes('24 时制')) {
      const [hours, minutes, duration] = question.match(/\d+/g).map(Number)
      const total = hours * 60 + minutes + duration
      assert.equal(answer, `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`)
    } else assert.equal(answer, Number(question.match(/^\d+/)[0]) * 60)
  } else if (type === 'money') {
    const toFen = (text) => [...text.matchAll(/(\d+) (元|角|分)/g)].reduce((total, match) =>
      total + Number(match[1]) * ({ 元: 100, 角: 10, 分: 1 })[match[2]], 0)
    const [left, right] = problem.solution.split(' = ')
    assert.equal(toFen(left), toFen(right))
    assert(toFen(left) <= 2000)
  } else if (type === 'unit') {
    const factor = { 千米: 1000000, 米: 1000, 分米: 100, 厘米: 10, 毫米: 1, 千克: 1000, 克: 1 }
    const [, amount, unit, result, target] = /^(\d+) (\S+) = (\d+) (\S+)$/.exec(problem.solution)
    assert.equal(Number(amount) * factor[unit], Number(result) * factor[target])
    assert(Number(amount) <= 9000 && Number(result) <= 9000)
  } else assert.fail(`unvalidated type: ${type}`)
}

test('all 13 types: range, arithmetic, unique blanks/operators and specialty conversions', () => {
  for (const [type] of advanced.problemTypeOptions) {
    for (const limit of [5, 20, 200]) {
      for (let seed = 0; seed < 5; seed++) {
        const configuration = settings({ problemTypes: [type], limit })
        const worksheet = advanced.generateMixedWorksheet(configuration, seeded(seed + 17))
        assert.equal(worksheet.problems.length, 100)
        for (const problem of worksheet.problems) validate(problem, configuration)
      }
    }
  }
})

test('balanced mixing, shuffled order, repeat accounting and v6 QR round trip', () => {
  const types = advanced.problemTypeOptions.map(([type]) => type)
  for (const count of [50, 100]) {
    const configuration = settings({ count, problemTypes: [...types].reverse() })
    const worksheet = advanced.generateMixedWorksheet(configuration, seeded(12345))
    const counts = types.map((type) => worksheet.problems.filter((problem) => problem.type === type).length)
    assert(Math.max(...counts) - Math.min(...counts) <= 1)
    assert(worksheet.problems.slice(0, types.length).some((problem, index) => problem.type !== types[index]))
    const encoded = links.encodeSheet(configuration, 12345, 2)
    assert.match(encoded, /^6\./)
    const decoded = links.decodeSheet(encoded)
    assert.equal(decoded.copy, 2)
    assert.deepEqual(decoded.sheet.worksheet, worksheet)
    for (const problem of worksheet.problems) validate(problem, configuration)
  }
  const configuration = settings({ count: 50, limit: 3, problemTypes: ['remainder'] })
  const worksheet = advanced.generateMixedWorksheet(configuration, seeded(2))
  assert.equal(worksheet.repeated, 49)
  assert.equal(new Set(worksheet.problems.map((problem) => problem.question)).size, 1)
})

test('vertical calculation uses full working-space problems and v6 while v5 remains fill-only', () => {
  const full = settings({ count: 50, limit: 999, operations: ['+'], problemTypes: ['vertical-calculation'] })
  const fullSheet = advanced.generateMixedWorksheet(full, seeded(41))
  for (const problem of fullSheet.problems) {
    assert.equal(problem.type, 'vertical-calculation')
    assert.equal(problem.vertical.fill, undefined)
    assert.equal(problem.answer, apply(problem.vertical.operator, problem.vertical.top, problem.vertical.bottom))
  }
  assert.match(links.encodeSheet(full, 41, 1), /^6\./)
  assert.deepEqual(links.decodeSheet(links.encodeSheet(full, 41, 1)).sheet.worksheet, fullSheet)

  const fill = settings({ ...full, problemTypes: ['vertical'] })
  assert.match(links.encodeSheet(fill, 41, 1), /^5\./)
})

test('vertical fill uses two digits when possible and falls back without ambiguous puzzles', () => {
  for (const operation of ['+', '−', '×', '÷']) {
    const configuration = settings({ count: 50, limit: 999, operations: [operation], problemTypes: ['vertical'] })
    const worksheet = advanced.generateMixedWorksheet(configuration, seeded(42))
    assert(worksheet.problems.some((problem) => /、/.test(problem.answer)), operation)
    for (const problem of worksheet.problems) {
      assert.equal(problem.vertical.operator, operation)
      validate(problem, configuration)
    }
  }
  const narrow = settings({ count: 50, limit: 2, operations: ['+'], problemTypes: ['vertical'] })
  const worksheet = advanced.generateMixedWorksheet(narrow, seeded(42))
  assert(worksheet.repeated > 0)
  assert.equal(worksheet.repeated, 50 - new Set(worksheet.problems.map((problem) => problem.question)).size)
  for (const problem of worksheet.problems) {
    assert.match(problem.answer, /^\d$/)
    validate(problem, narrow)
  }
  assert.throws(() => advanced.generateMixedWorksheet({ ...narrow, additionRegrouping: 'with-carry' }, seeded(42)), /放宽/)
})

test('v1/v2/v3 decoders preserve original generated worksheets', () => {
  for (const version of [1, 2, 3]) {
    for (const limit of [2, 20, 200, 1000]) {
      for (const operands of [2, 3, 4]) {
        const configuration = settings({ limit, operands })
        const generate = version === 1 ? generator.generateWorksheetV1 : version === 2 ? generator.generateWorksheetV2 : generator.generateWorksheet
        const expected = generate(configuration, seeded(19))
        const link = `${version}.100.${limit}.${operands}.15.${version === 3 ? '0.0.' : ''}j.1`
        const decoded = links.decodeSheet(link)
        assert(decoded, link)
        assert.deepEqual(decoded.sheet.worksheet, expected)
      }
    }
  }
})

test('strict carry/borrow settings still apply to every calculation and vertical fill', () => {
  const carries = (left, right) => {
    while (left || right) {
      if (left % 10 + right % 10 >= 10) return true
      left = Math.floor(left / 10); right = Math.floor(right / 10)
    }
    return false
  }
  const borrows = (left, right) => {
    while (left || right) {
      if (left % 10 < right % 10) return true
      left = Math.floor(left / 10); right = Math.floor(right / 10)
    }
    return false
  }
  const walk = (node, configuration) => {
    if (node.kind === 'number') return
    walk(node.left, configuration); walk(node.right, configuration)
    if (node.operator === '+') assert.equal(carries(node.left.value, node.right.value), configuration.additionRegrouping === 'with-carry')
    if (node.operator === '−') assert.equal(borrows(node.left.value, node.right.value), configuration.subtractionRegrouping === 'with-borrow')
  }
  for (const additionRegrouping of ['with-carry', 'without-carry']) {
    for (const subtractionRegrouping of ['with-borrow', 'without-borrow']) {
      const configuration = settings({ additionRegrouping, subtractionRegrouping, problemTypes: ['calculation', 'vertical', 'vertical-calculation'] })
      const worksheet = advanced.generateMixedWorksheet(configuration, seeded(2))
      for (const problem of worksheet.problems) {
        if (problem.expression) walk(problem.expression, configuration)
        if (problem.vertical?.operator === '+') assert.equal(carries(problem.vertical.top, problem.vertical.bottom), additionRegrouping === 'with-carry')
        if (problem.vertical?.operator === '−') assert.equal(borrows(problem.vertical.top, problem.vertical.bottom), subtractionRegrouping === 'with-borrow')
      }
    }
  }
})

test('口诀专项按运算过滤乘除题型', () => {
  const multiplyOnly = settings({ count: 60, problemTypes: ['multiplication'], operations: ['×'], limit: 20 })
  const divideOnly = settings({ count: 60, problemTypes: ['multiplication'], operations: ['÷'], limit: 20 })
  for (let seed = 0; seed < 30; seed++) {
    const mulSheet = advanced.generateMixedWorksheet(multiplyOnly, seeded(40 + seed))
  for (const problem of mulSheet.problems) {
      assert(problem.type === 'multiplication')
      assert(!/÷/.test(problem.question ?? problem.text), problem.question)
    }
    const divSheet = advanced.generateMixedWorksheet(divideOnly, seeded(80 + seed))
    for (const problem of divSheet.problems) {
      assert(problem.type === 'multiplication')
      assert(/÷/.test(problem.question ?? problem.text), problem.question)
    }
  }
})

test('learning levels each generate a valid worksheet', () => {
  let index = 0
  for (const level of learningLevels.learningLevels) {
    assert.equal(level.settings.count, 60, `${level.id} should use 60 questions per page`)
    const applied = learningLevels.applyLearningLevel(level.id)
    const worksheet = advanced.generateMixedWorksheet(applied.settings, seeded(900 + index))
    assert.equal(worksheet.problems.length, applied.settings.count)
    for (const problem of worksheet.problems) validate(problem, applied.settings)
    index++
  }
})

test('v4 QR accepts limit up to 999', () => {
  const configuration = settings({ count: 50, limit: 999, problemTypes: ['calculation'], operands: 2, operations: ['+', '−'] })
  const worksheet = advanced.generateMixedWorksheet(configuration, seeded(777))
  const encoded = links.encodeSheet(configuration, 777, 1)
  const decoded = links.decodeSheet(encoded)
  assert(decoded)
  assert.deepEqual(decoded.sheet.worksheet, worksheet)
})

test('invalid settings and damaged or impossible QR links fail safely', () => {
  for (const overrides of [
    { limit: 1000 }, { count: 12 }, { operands: 5 }, { operations: [] }, { problemTypes: [] },
    { problemTypes: ['unknown'] },
    { multiplicationTables: [12] }, { problemTypes: ['remainder'], limit: 2 },
    { limit: 5, problemTypes: ['calculation'], operations: ['+'], additionRegrouping: 'with-carry' },
  ]) assert.throws(() => advanced.generateMixedWorksheet(settings(overrides), seeded(1)))
  for (const link of [null, '', 'bad', '5.50.20.2.3.0.0.1.73.1.1',
    '4.50.1000.2.3.0.0.1.73.1.1', '5.50.1000.2.3.0.0.w.73.1.1', '4.50.20.2.3.0.0.zzz.73.1.1',
    '4.50.20.2.3.0.0.1.zzz.1.1', '4.50.5.2.1.2.0.1.73.1.1',
    '4.50.20.2.3.0.0.1.73.zzzzzzzzzzzz.1', '4.50.20.2.3.0.0.g.0.1.1',
    '4.50.20.2.3.0.0.35s.73.1.1', '5.50.20.2.3.0.0.36o.73.1.1',
    '6.50.20.2.3.0.0.1.73.1.1',
  ]) assert.equal(links.decodeSheet(link), null, String(link))
})

test('all answer blanks appear as parentheses on worksheets and QR answers', () => {
  const worksheet = advanced.generateMixedWorksheet(settings({ problemTypes: advanced.problemTypeOptions.map(([type]) => type) }), seeded(3))
  const legacyOperator = { type: 'operator', question: '3 ○ 9 = 12', answer: '+' }
  for (const problem of [...worksheet.problems, legacyOperator]) {
    const question = view.questionText(problem)
    assert(!question.includes('= ='))
    if (problem.type === 'comparison') assert(!question.includes('='))
    const blankCount = (question.match(/[□○]/g) ?? []).length
    if (problem.type !== 'calculation' && problem.type !== 'vertical-calculation') assert(blankCount > 0)
    const printed = problem.vertical ? view.verticalMarkup(problem) : view.questionMarkup(problem)
    const shared = view.answerMarkup(problem)
    for (const markup of [printed, shared]) {
      assert.equal((markup.replace(/<[^>]+>/g, '').match(/\(\)/g) ?? []).length, blankCount, question)
      assert.doesNotMatch(markup, /[□○]/)
    }
    assert(shared.includes('shared-result'))
  }
  assert.match(view.questionMarkup(legacyOperator), /aria-label="填写符号"/)
  assert.equal(view.escapeHtml('<script>&'), '&lt;script&gt;&amp;')
  assert.equal(view.worksheetColumnCount(worksheet.problems, 4, 200), 3)
  assert.equal(view.worksheetColumnCount(worksheet.problems.filter((problem) => problem.vertical), 4, 200), 5)
  assert.equal(view.worksheetSubtitle(settings({ problemTypes: advanced.problemTypeOptions.map(([type]) => type) })), '综合练习 · 13 种题型')
})

test('all answer blanks show parentheses in both worksheets and QR answers', () => {
  const visibleText = (markup) => markup.replace(/<[^>]+>/g, '')
  for (const [type, question, expected, answer] of [
    ['missing', '□ + 9 = 12', '() + 9 = 12', 3],
    ['missing', '3 + 9 = □', '3 + 9 = ()', 12],
    ['comparison', '3 □ 9', '3 () 9', '＜'],
    ['operator', '3 ○ 9 = 12', '3 () 9 = 12', '+'],
    ['money', '123 分 = □ 元 □ 角 □ 分', '123 分 = () 元 () 角 () 分', '1 元 2 角 3 分'],
    ['time', '7:30 过 30 分是 □（24 时制）', '7:30 过 30 分是 ()（24 时制）', '8:00'],
  ]) {
    const problem = { type, question, answer }
    assert.equal(visibleText(view.questionMarkup(problem)), expected)
    assert.equal(visibleText(view.answerMarkup(problem)), `${expected} 填 ${answer}`)
  }
})
