const SCRIPT_ID = 'cf-turnstile-script'
const HOST_ID = 'cf-turnstile-print-host'
const TOKEN_TIMEOUT_MS = 15_000

interface PendingRequest {
  resolve: (token: string) => void
  reject: (error: Error) => void
  timeoutId: number
}

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: string | HTMLElement,
        options: {
          sitekey: string
          action?: string
          execution?: 'render' | 'execute'
          appearance?: 'always' | 'execute' | 'interaction-only'
          callback?: (token: string) => void
          'error-callback'?: () => void
          'expired-callback'?: () => void
        },
      ) => string
      execute: (container: string | HTMLElement) => void
      reset: (widgetId: string) => void
    }
  }
}

let widgetId: string | null = null
let pendingRequest: PendingRequest | null = null
let tokenInUse = false
let requestInProgress = false
let scriptPromise: Promise<void> | null = null

export function turnstileSiteKey(): string {
  return String(import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '').trim()
}

function loadTurnstileScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve()
  if (scriptPromise) return scriptPromise
  const existing = document.getElementById(SCRIPT_ID)
  if (existing) {
    scriptPromise = new Promise((resolve, reject) => {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error('turnstile_script')), { once: true })
    })
  } else {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.id = SCRIPT_ID
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
      script.async = false
      script.onload = () => resolve()
      script.onerror = () => reject(new Error('turnstile_script'))
      document.head.append(script)
    })
  }
  return scriptPromise.catch((error: unknown) => {
    document.getElementById(SCRIPT_ID)?.remove()
    scriptPromise = null
    throw error
  })
}

function turnstileHost(): HTMLElement {
  let host = document.getElementById(HOST_ID)
  if (!host) {
    host = document.createElement('div')
    host.id = HOST_ID
    host.setAttribute('aria-hidden', 'true')
    host.style.cssText = 'position:fixed;left:0;bottom:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none'
    document.body.append(host)
  }
  return host
}

function rejectPending(error: Error): void {
  const pending = pendingRequest
  if (!pending) return
  pendingRequest = null
  window.clearTimeout(pending.timeoutId)
  pending.reject(error)
}

function resolvePending(token: string): void {
  const pending = pendingRequest
  if (!pending) return
  pendingRequest = null
  window.clearTimeout(pending.timeoutId)
  tokenInUse = true
  pending.resolve(token)
}

export function resetPrintTurnstile(): void {
  tokenInUse = false
  if (widgetId && window.turnstile) window.turnstile.reset(widgetId)
}

/** 隐形校验；未配置 Site Key 时返回 null（不阻塞打印）。 */
export async function requestPrintTurnstileToken(): Promise<string | null> {
  const sitekey = turnstileSiteKey()
  if (!sitekey) return null
  if (requestInProgress || pendingRequest || tokenInUse) throw new Error('turnstile_busy')
  requestInProgress = true
  try {
    await loadTurnstileScript()
    const turnstile = window.turnstile
    if (!turnstile) throw new Error('turnstile_unavailable')
    const host = turnstileHost()
    return await new Promise((resolve, reject) => {
      const timeoutId = window.setTimeout(() => {
        rejectPending(new Error('turnstile_timeout'))
        resetPrintTurnstile()
      }, TOKEN_TIMEOUT_MS)
      pendingRequest = { resolve, reject, timeoutId }

      try {
        if (!widgetId) {
          widgetId = turnstile.render(host, {
            sitekey,
            action: 'print_stats',
            execution: 'execute',
            appearance: 'interaction-only',
            callback: (token) => {
              const trimmed = token.trim()
              if (trimmed) resolvePending(trimmed)
              else rejectPending(new Error('turnstile_failed'))
            },
            'error-callback': () => rejectPending(new Error('turnstile_failed')),
            'expired-callback': () => rejectPending(new Error('turnstile_expired')),
          })
        }
        turnstile.execute(`#${HOST_ID}`)
      } catch {
        rejectPending(new Error('turnstile_failed'))
      }
    })
  } finally {
    requestInProgress = false
  }
}