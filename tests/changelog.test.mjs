import test from 'node:test'
import assert from 'node:assert/strict'
import { changelogView } from './modules.mjs'

test('the changelog introduces the site before its dated history and links back to the fork', () => {
  const html = changelogView.renderChangelogHtml('https://example.test/fork/')
  assert.match(html, /href="https:\/\/example\.test\/fork\/"/)
  const entries = [...html.matchAll(/<h2><time datetime="(\d{4}-\d{2}-\d{2})">\1<\/time><\/h2>\s*<ul><li>/g)]
  const dates = entries.map(([, date]) => date)
  assert(dates.includes('2026-12-28') && dates.includes('2026-11-03'))
  assert.match(html, /隐形 Turnstile/)
  assert.deepEqual(dates, [...new Set(dates)].sort().reverse())
  const intro = html.indexOf('为什么做这个网站？')
  assert(intro >= 0 && intro < entries[0].index)
})

test('the latest update dialog uses the first changelog entry and links to the full history', () => {
  const history = changelogView.renderChangelogHtml('https://example.test/fork/')
  const [, latestDate, latestItems] = /<time datetime="([^"]+)">[^<]+<\/time><\/h2>\s*(<ul>.*?<\/ul>)/.exec(history)
  const dialog = changelogView.renderLatestUpdateDialog()
  assert.match(dialog, /^<dialog\b[^>]*aria-labelledby="latest-update-title"/)
  assert(dialog.includes(`<time datetime="${latestDate}">${latestDate}</time>`))
  assert(dialog.includes(latestItems))
  assert.equal((dialog.match(/<time /g) ?? []).length, 1)
  assert.match(dialog, /href="\?changelog"/)
  assert.match(dialog, /<form method="dialog"><button[^>]*aria-label="关闭本次更新"/)
})

test('each fork claims the notice once and a same-day update can claim it again', () => {
  const values = new Map()
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }
  const claim = sitePath => changelogView.claimLatestUpdateNotice(storage, sitePath)
  assert.equal(claim('/fork/'), true)
  assert.equal(claim('/fork/'), false)
  const [[key, value]] = values
  const latest = JSON.parse(value)
  values.set(key, JSON.stringify({ ...latest, changes: ['同一天的较早内容'] }))
  assert.equal(claim('/fork/'), true)
  assert.equal(claim('/fork/'), false)
  assert.equal(claim('/another-fork/'), true)
})
