import test from 'node:test'
import assert from 'node:assert/strict'
import { printTemplates } from './modules.mjs'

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
  const html = printTemplates.printPage(ctx, worksheet, 0, 0)
  assert(html.includes('扫码看答案'))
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
  assert(levelHtml.includes('paper-kicker">计算闯关</span>'))
  const answerHtml = printTemplates.answerPage(ctx, worksheet, 0)
  assert(answerHtml.includes('参考答案'))
  assert(answerHtml.includes('paper-foot-host'))
  assert(answerHtml.includes('example.test'))
  assert(!answerHtml.includes('&lt;script&gt;'))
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
