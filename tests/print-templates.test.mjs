import test from 'node:test'
import assert from 'node:assert/strict'
import { advanced, links, printTemplates, sharedAnswersView } from './modules.mjs'

test('print page markup includes QR, fifty problems and escaped answers', () => {
  const settings = {
    count: 50, limit: 20, operations: ['+', '−'], operands: 2,
    additionRegrouping: 'any', subtractionRegrouping: 'any',
    problemTypes: ['calculation'], multiplicationTables: [2, 3, 4, 5, 6, 7, 8, 9],
  }
  const worksheet = {
    repeated: 0,
    problems: Array.from({ length: 50 }, (_, index) => ({
      text: `${index + 1} + 1`,
      answer: index + 2,
      type: 'calculation',
    })),
  }
  const ctx = {
    settings,
    paperStyle: 'plain',
    copies: 1,
    qrImages: ['data:image/png;base64,abc'],
    sheetUrlForCopy: () => 'https://example.test/?sheet=1',
    siteHost: 'example.test',
    generatedOn: '2026-11-30',
  }
  const seed = 123456
  const messages = printTemplates.worksheetMessages(seed)
  const html = printTemplates.printPage(ctx, worksheet, 0, 0, seed)
  assert(html.includes('扫码看答案'))
  assert(html.includes(`paper-kicker">${messages.kicker}</span>`))
  assert(html.includes(`paper-foot-note">${messages.footNote}</span>`))
  assert(!html.includes('paper-foot-host'))
  assert(html.includes('datetime="2026-11-30"'))
  assert(html.includes('>2026-11-30</time>'))
  assert(html.includes('paper-scroll') === false)
  assert(html.includes('class="problem-number">1.'))
  assert.equal((html.match(/class="problem /g) ?? []).length, 50)
  assert(!html.includes('<script>'))
  const levelHtml = printTemplates.printPage(
    { ...ctx, levelHeading: '计算闯关 · 第 3 关 · 100 以内口算' },
    worksheet,
    0,
    0,
  )
  assert(levelHtml.includes('计算闯关 · 第 3 关 · 100 以内口算'))
  assert(levelHtml.includes('paper-kicker">计算闯关 · '))
  const answerHtml = printTemplates.answerPage(ctx, worksheet, 0)
  assert(answerHtml.includes('参考答案'))
  assert(answerHtml.includes('paper-foot-host'))
  assert(answerHtml.includes('example.test'))
  assert(!answerHtml.includes('&lt;script&gt;'))
})

test('worksheet encouragements are reproducible for each seed and vary across seeds', () => {
  const seed = 8675309
  assert.deepEqual(printTemplates.worksheetMessages(seed), printTemplates.worksheetMessages(seed))
  const combinations = Array.from({ length: 64 }, (_, index) => printTemplates.worksheetMessages(index))
    .map(({ kicker, footNote }) => `${kicker}|${footNote}`)
  assert(new Set(combinations).size > 1)
})

test('multi-copy 50-question answers bundle two copies per answer A4', () => {
  const settings = {
    count: 50, limit: 10, operations: ['+'], operands: 2,
    additionRegrouping: 'any', subtractionRegrouping: 'any',
    problemTypes: ['calculation'], multiplicationTables: [2],
  }
  const worksheet = {
    repeated: 0,
    problems: Array.from({ length: 50 }, (_, index) => ({
      text: `${index} + 1`, answer: index + 1, type: 'calculation',
    })),
  }
  const ctx = {
    settings, paperStyle: 'plain', copies: 3, qrImages: [], sheetUrlForCopy: () => '#',
    siteHost: 'example.test', generatedOn: '2026-11-30',
  }
  assert.equal(printTemplates.answerPageCount(3, 50), 2)
  assert.equal(printTemplates.answerPageCount(1, 50), 1)
  assert.equal(printTemplates.answerPageCount(5, 100), 5)
  const html = printTemplates.answerPagesForWorksheets(ctx, [worksheet, worksheet, worksheet])
  assert.equal((html.match(/class="paper answer-page/g) ?? []).length, 2)
  assert(html.includes('answer-page-multi'))
  assert(html.includes('第 1、2 份'))
  assert(html.includes('第 3 份'))
})

test('60-question answers follow the worksheet numbering on one answer page per copy', () => {
  const settings = {
    count: 60, limit: 100, operands: 2, operations: ['+'], problemTypes: ['calculation'],
    multiplicationTables: [2], additionRegrouping: 'any', subtractionRegrouping: 'any',
  }
  const worksheet = {
    repeated: 0,
    problems: Array.from({ length: 60 }, (_, index) => ({
      text: `${index} + 1`, answer: index + 1, type: 'calculation',
    })),
  }
  const ctx = {
    settings, paperStyle: 'plain', copies: 2, qrImages: [], sheetUrlForCopy: () => '#',
    siteHost: 'example.test', generatedOn: '2026-11-30',
  }
  const html = printTemplates.answerPagesForWorksheets(ctx, [worksheet, worksheet])
  assert.equal((html.match(/class="paper answer-page"/g) ?? []).length, 2)
  const expected = worksheet.problems.map((_, index) => index + 1)
  assert.deepEqual(
    Array.from(html.matchAll(/class="answer-row"><span>(\d+)\./g), (match) => Number(match[1])),
    [...expected, ...expected],
  )
})

test('each paper style renders the expected page pattern', () => {
  const base = { count: 50, limit: 20, operands: 2, operations: ['+'], problemTypes: ['calculation'], multiplicationTables: [2] }
  const worksheet = { repeated: 0, problems: [{ text: '1 + 1', answer: 2, type: 'calculation' }] }
  const ctx = {
    settings: { ...base, additionRegrouping: 'any', subtractionRegrouping: 'any' },
    paperStyle: 'plain', copies: 1, qrImages: [], sheetUrlForCopy: () => '#',
    siteHost: 'example.test', generatedOn: '2026-11-30',
  }
  for (const paperStyle of ['plain', 'squares', 'large-squares', 'lines', 'double-lines', 'dots', 'tianzi', 'mi']) {
    const html = printTemplates.printPage({ ...ctx, paperStyle }, worksheet, 0, 0)
    if (paperStyle === 'plain') assert(!html.includes('page-pattern'))
    else {
      assert(html.includes(`pattern-${paperStyle}`), paperStyle)
      assert(html.includes('paper-' + paperStyle))
    }
  }
})

test('vertical fill prints parentheses and preserves answer numbering at every page size', () => {
  for (const count of [50, 60, 100]) {
    const settings = {
      count, limit: 999, operations: ['+', '−', '×', '÷'], operands: 2,
      additionRegrouping: 'any', subtractionRegrouping: 'any',
      problemTypes: count === 60 ? ['calculation', 'vertical'] : ['vertical'], multiplicationTables: [2],
    }
    const worksheet = advanced.generateMixedWorksheet(settings, links.seededRandom(921))
    const ctx = {
      settings, paperStyle: 'plain', copies: 1, qrImages: [], sheetUrlForCopy: () => '#',
      siteHost: 'example.test', generatedOn: '2026-12-27',
    }
    for (let page = 0; page < printTemplates.worksheetSheetCount(count); page++) {
      const html = printTemplates.printPage(ctx, worksheet, page, 0)
      assert(html.includes(`--question-columns:${count === 60 ? 3 : 5}`))
      assert(html.includes('竖式每对括号填一位数字'))
      const numbers = [...html.matchAll(/class="problem-number">(\d+)\./g)].map(([, number]) => Number(number))
      const perPage = count === 100 ? 50 : count
      assert.deepEqual(numbers, Array.from({ length: perPage }, (_, index) => page * perPage + index + 1))
      assert.match(html, /class="vertical-digit vertical-digit-blank"><span>\(<\/span><span>\)<\/span>/)
    }
    const answers = printTemplates.answerPage(ctx, worksheet, 0)
    assert(answers.includes('竖式从上到下、同一行从左到右'))
    const rows = [...answers.matchAll(/class="answer-row"><span>(\d+)\.<\/span><strong>([^<]+)<\/strong>/g)]
    assert.deepEqual(rows.map(([, number, answer]) => [Number(number), answer]),
      worksheet.problems.map((problem, index) => [index + 1, String(problem.answer)]))
  }
})

test('the QR answer view presents division blanks in the same order as the worksheet', () => {
  const problem = {
    type: 'vertical', text: '□4 ÷ 4 = 2□', question: '□4 ÷ 4 = 2□', answer: '1、8', solution: '84 ÷ 4 = 21',
    vertical: { top: 84, bottom: 4, operator: '÷', fill: { top: '□4', bottom: '4', result: '2□' } },
  }
  const html = sharedAnswersView.renderSharedAnswersHtml({
    worksheet: { problems: [problem], repeated: 0 }, settings: { count: 50, operands: 2 }, copy: 1,
  }, 'https://example.test/')
  assert(html.includes('竖式从上到下、同一行从左到右'))
  assert.match(html, /class="vertical-fill vertical-fill-division" role="img" aria-label="商：2空格，除数：4，被除数：空格4"/)
  assert.match(html, /填 <strong>1、8<\/strong>.*class="shared-solution">84 ÷ 4 = 21<\/small>/)
})

test('vertical calculation uses full working space and shows its answer in the QR view', () => {
  const settings = {
    count: 50, limit: 999, operations: ['−'], operands: 2,
    additionRegrouping: 'any', subtractionRegrouping: 'any',
    problemTypes: ['vertical-calculation'], multiplicationTables: [2],
  }
  const worksheet = advanced.generateMixedWorksheet(settings, links.seededRandom(712))
  const ctx = {
    settings, paperStyle: 'plain', copies: 1, qrImages: [], sheetUrlForCopy: () => '#',
    siteHost: 'example.test', generatedOn: '2026-12-28',
  }
  const worksheetHtml = printTemplates.printPage(ctx, worksheet, 0, 0)
  assert(worksheetHtml.includes('--question-columns:5'))
  assert(worksheetHtml.includes('vertical-equation'))
  assert(!worksheetHtml.includes('vertical-digit-blank'))
  assert(!worksheetHtml.includes('竖式每对括号填一位数字'))

  const first = worksheet.problems[0]
  const sharedHtml = sharedAnswersView.renderSharedAnswersHtml({
    worksheet: { problems: [first], repeated: 0 }, settings, copy: 1,
  }, 'https://example.test/')
  assert.match(sharedHtml, /class="vertical-equation" aria-label=/u)
  assert.match(sharedHtml, new RegExp(`= <strong>${first.answer}</strong>`))
  assert.match(sharedHtml, /class="shared-solution">/u)
})
