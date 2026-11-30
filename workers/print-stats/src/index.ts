export interface Env {
  DB: D1Database
}

const MAX_COPIES = 10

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
      const copies = parseCopies(body)
      if (copies == null) return json({ error: 'invalid_copies' }, 400)

      await env.DB.prepare('UPDATE print_stats SET total = total + ? WHERE id = 1').bind(copies).run()
      return json({ total: await readTotal(env.DB) })
    }

    return new Response('Method Not Allowed', { status: 405 })
  },
}