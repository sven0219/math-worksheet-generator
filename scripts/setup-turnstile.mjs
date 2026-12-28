#!/usr/bin/env node
/**
 * 用 /Users/sshen539/work/.env/cloudflare 中的 API Token 创建 Turnstile 小部件，
 * 将 Secret 写入 Worker，并在仓库根目录写入 .env.local（Site Key，已 gitignore）。
 *
 * 用法（在仓库根目录）: node scripts/setup-turnstile.mjs
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const TOKEN_PATH = '/Users/sshen539/work/.env/cloudflare'
const ACCOUNT_ID = '207c35c02e555767dd7055656fb5840e'
const WIDGET_NAME = 'math-print-stats'
const DOMAINS = ['math.svenshen.me', 'localhost', '127.0.0.1']

function loadToken() {
  const token = readFileSync(TOKEN_PATH, 'utf8').trim()
  if (!token) throw new Error(`空 token: ${TOKEN_PATH}`)
  return token
}

async function api(token, path, init) {
  const res = await fetch(`https://api.cloudflare.com/client/v4${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  })
  const data = await res.json()
  if (!data.success) {
    const msg = data.errors?.map((error) => error.message).join('; ') || res.statusText
    throw new Error(msg)
  }
  return data.result
}

async function main() {
  const token = loadToken()
  await fetch('https://api.cloudflare.com/client/v4/user/tokens/verify', {
    headers: { Authorization: `Bearer ${token}` },
  }).then(async (res) => {
    const data = await res.json()
    if (!data.success) throw new Error('API Token 无效，请在 Cloudflare 控制台重新创建（需 Account.Turnstile Edit）')
  })

  const widget = await api(token, `/accounts/${ACCOUNT_ID}/challenges/widgets`, {
    method: 'POST',
    body: JSON.stringify({
      name: WIDGET_NAME,
      domains: DOMAINS,
      mode: 'invisible',
    }),
  })

  const sitekey = widget.sitekey
  const secret = widget.secret
  if (!sitekey || !secret) throw new Error('API 未返回 sitekey 或 secret')

  const workerDir = join(ROOT, 'workers', 'print-stats')
  execFileSync('npx', ['wrangler', 'secret', 'put', 'TURNSTILE_SECRET'], {
    cwd: workerDir,
    input: secret,
    env: { ...process.env, CLOUDFLARE_API_TOKEN: token },
    stdio: ['pipe', 'inherit', 'inherit'],
  })
  execFileSync('npx', ['wrangler', 'secret', 'put', 'TURNSTILE_HOSTNAMES'], {
    cwd: workerDir,
    input: 'math.svenshen.me',
    env: { ...process.env, CLOUDFLARE_API_TOKEN: token },
    stdio: ['pipe', 'inherit', 'inherit'],
  })

  const envLocal = join(ROOT, '.env.local')
  writeFileSync(envLocal, `VITE_TURNSTILE_SITE_KEY=${sitekey}\n`, { mode: 0o600 })

  console.log('Turnstile 小部件已创建。')
  console.log(`Site Key 已写入 ${envLocal}（本地构建用）。`)
  console.log('请在 GitHub 仓库 Settings → Secrets → Actions 添加 VITE_TURNSTILE_SITE_KEY 后重新部署 Pages。')
  console.log(`然后在 workers/print-stats 执行: CLOUDFLARE_API_TOKEN=… npm run deploy`)
  console.log('（Secret 已通过 wrangler 写入，未在终端打印。）')
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})