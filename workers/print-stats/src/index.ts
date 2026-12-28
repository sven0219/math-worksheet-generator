export interface Env {
  DB: D1Database
  TURNSTILE_SECRET?: string
  /** 逗号分隔的部署前端域名。 */
  TURNSTILE_HOSTNAMES?: string
}

const MAX_COPIES = 10
const DEFAULT_HOSTNAMES = ['math.svenshen.me']
const TURNSTILE_ACTION = 'print_stats'

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}

function parseCopies(body: unknown): number | null {
  if (!body || typeof body !== 'object') return null
  const copies = (body as { copies?: unknown }).copies
  const n = typeof copies === 'number' ? copies : Number.parseInt(String(copies ?? ''), 10)
  if (!Number.isFinite(n) || n < 1 || n > MAX_COPIES) return null
  return Math.floor(n)
}

function parseTurnstileToken(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null
  const token = (body as { 'cf-turnstile-response'?: unknown })['cf-turnstile-response']
  if (typeof token !== 'string') return null
  const trimmed = token.trim()
  if (!trimmed || trimmed.length > 2048) return null
  return trimmed
}

function allowedHostnames(env: Env): Set<string> {
  const raw = env.TURNSTILE_HOSTNAMES?.trim()
  const list = raw
    ? raw.split(',').map((hostname) => hostname.trim()).filter(Boolean)
    : DEFAULT_HOSTNAMES
  return new Set(list.map((hostname) => hostname.toLowerCase()))
}

async function verifyTurnstile(env: Env, token: string, remoteIp: string | null): Promise<boolean> {
  const secret = env.TURNSTILE_SECRET?.trim()
  if (!secret) return false
  const hosts = allowedHostnames(env)
  if (hosts.size === 0) return false
  const params = new URLSearchParams({ secret, response: token })
  if (remoteIp) params.set('remoteip', remoteIp)
  let result: {
    success?: boolean
    action?: string
    hostname?: string
  }
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params,
      signal: AbortSignal.timeout(10_000),
    })
    if (!response.ok) return false
    const payload: unknown = await response.json()
    if (!payload || typeof payload !== 'object') return false
    result = payload as typeof result
  } catch {
    return false
  }
  return Boolean(
    result.success === true &&
      result.action === TURNSTILE_ACTION &&
      typeof result.hostname === 'string' &&
      hosts.has(result.hostname.toLowerCase()),
  )
}

async function readTotal(db: D1Database): Promise<number> {
  const row = await db.prepare('SELECT total FROM print_stats WHERE id = 1').first<{ total: number }>()
  return row?.total ?? 0
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname !== '/api/print-stats') {
      return new Response('Not Found', { status: 404 })
    }

    if (request.method === 'GET') {
      return json({ total: await readTotal(env.DB) })
    }

    if (request.method === 'POST') {
      let body: unknown
      try {
        body = await request.json()
      } catch {
        return json({ error: 'invalid_json' }, 400)
      }

      const token = parseTurnstileToken(body)
      if (!token) return json({ error: 'turnstile_required' }, 403)
      const remoteIp = request.headers.get('CF-Connecting-IP')
      const ok = await verifyTurnstile(env, token, remoteIp)
      if (!ok) return json({ error: 'turnstile_failed' }, 403)

      const copies = parseCopies(body)
      if (copies == null) return json({ error: 'invalid_copies' }, 400)

      await env.DB.prepare('UPDATE print_stats SET total = total + ? WHERE id = 1').bind(copies).run()
      return json({ total: await readTotal(env.DB) })
    }

    return new Response('Method Not Allowed', { status: 405 })
  },
}