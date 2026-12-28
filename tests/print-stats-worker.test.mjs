import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import ts from 'typescript'

const source = await readFile(new URL('../workers/print-stats/src/index.ts', import.meta.url), 'utf8')
const output = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 },
}).outputText
const { default: worker } = await import(`data:text/javascript;base64,${Buffer.from(output).toString('base64')}`)

function fakeDb(initialTotal) {
  let total = initialTotal
  return {
    getTotal: () => total,
    prepare(sql) {
      if (sql.startsWith('UPDATE ')) {
        return {
          bind(copies) {
            return {
              async run() {
                total += copies
                return { success: true }
              },
            }
          },
        }
      }
      return {
        async first() {
          return { total }
        },
      }
    },
  }
}

function post(body) {
  return new Request('https://math.svenshen.me/api/print-stats', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'CF-Connecting-IP': '203.0.113.10',
    },
    body: JSON.stringify(body),
  })
}

test('print stats POST fails closed and Turnstile tokens are single-use', async (t) => {
  const originalFetch = globalThis.fetch
  t.after(() => {
    globalThis.fetch = originalFetch
  })

  const db = fakeDb(8)
  const env = {
    DB: db,
    TURNSTILE_SECRET: 'worker-secret',
    TURNSTILE_HOSTNAMES: 'math.svenshen.me',
  }
  let redeemed = false
  globalThis.fetch = async (_url, init) => {
    const form = new URLSearchParams(init.body)
    assert.equal(form.get('secret'), 'worker-secret')
    assert.equal(form.get('remoteip'), '203.0.113.10')
    const token = form.get('response')
    const valid = token === 'fresh-token' && !redeemed
    if (valid) redeemed = true
    return new Response(JSON.stringify({
      success: valid,
      action: token === 'wrong-action' ? 'other_action' : 'print_stats',
      hostname: token === 'wrong-host' ? 'example.invalid' : 'math.svenshen.me',
    }))
  }

  const missingSecret = await worker.fetch(
    post({ copies: 1, 'cf-turnstile-response': 'fresh-token' }),
    { ...env, TURNSTILE_SECRET: '' },
  )
  assert.equal(missingSecret.status, 403)
  assert.equal(db.getTotal(), 8)

  const missingToken = await worker.fetch(post({ copies: 1 }), env)
  assert.equal(missingToken.status, 403)
  assert.equal(db.getTotal(), 8)

  const wrongAction = await worker.fetch(
    post({ copies: 1, 'cf-turnstile-response': 'wrong-action' }),
    env,
  )
  assert.equal(wrongAction.status, 403)
  assert.equal(db.getTotal(), 8)

  const wrongHost = await worker.fetch(
    post({ copies: 1, 'cf-turnstile-response': 'wrong-host' }),
    env,
  )
  assert.equal(wrongHost.status, 403)
  assert.equal(db.getTotal(), 8)

  const accepted = await worker.fetch(
    post({ copies: 2, 'cf-turnstile-response': 'fresh-token' }),
    env,
  )
  assert.equal(accepted.status, 200)
  assert.deepEqual(await accepted.json(), { total: 10 })

  const replay = await worker.fetch(
    post({ copies: 1, 'cf-turnstile-response': 'fresh-token' }),
    env,
  )
  assert.equal(replay.status, 403)
  assert.equal(db.getTotal(), 10)

  const read = await worker.fetch(
    new Request('https://math.svenshen.me/api/print-stats'),
    { DB: db },
  )
  assert.equal(read.status, 200)
  assert.deepEqual(await read.json(), { total: 10 })
})
