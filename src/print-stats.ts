const API_PATH = '/api/print-stats'

export type SitePrintStatsState = 'loading' | 'ready' | 'unavailable'

export interface SitePrintStats {
  state: SitePrintStatsState
  total: number
}

async function requestTotal(init?: RequestInit): Promise<SitePrintStats> {
  try {
    const res = await fetch(API_PATH, { ...init, headers: { Accept: 'application/json', ...init?.headers } })
    if (res.status === 404) return { state: 'unavailable', total: 0 }
    if (!res.ok) return { state: 'unavailable', total: 0 }
    const data = (await res.json()) as { total?: unknown }
    const total = typeof data.total === 'number' ? data.total : Number.parseInt(String(data.total ?? ''), 10)
    if (!Number.isFinite(total) || total < 0) return { state: 'unavailable', total: 0 }
    return { state: 'ready', total }
  } catch {
    return { state: 'unavailable', total: 0 }
  }
}

export function fetchSitePrintStats(): Promise<SitePrintStats> {
  return requestTotal({ method: 'GET' })
}

/** 打印成功后上报当次份数，返回最新全站累计（Worker 未部署时 state 为 unavailable）。 */
export function reportSitePrint(copies: number, turnstileToken?: string | null): Promise<SitePrintStats> {
  const n = Math.max(1, Math.min(10, Math.floor(copies)))
  const body: { copies: number; turnstileToken?: string } = { copies: n }
  if (turnstileToken) body.turnstileToken = turnstileToken
  return requestTotal({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}