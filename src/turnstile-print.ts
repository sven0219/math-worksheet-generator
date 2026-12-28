const SCRIPT_ID = 'cf-turnstile-script'
const HOST_ID = 'cf-turnstile-print-host'

declare global {
  interface Window {
    turnstile?: {
      ready: (callback: () => void) => void
      execute: (
        container: string | HTMLElement,
        options: {
          sitekey: string
          action?: string
          callback?: (token: string) => void
          'error-callback'?: () => void
          'expired-callback'?: () => void
        },
      ) => void
    }
  }
}

export function turnstileSiteKey(): string {
  return String(import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '').trim()
}

function loadTurnstileScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve()
  const existing = document.getElementById(SCRIPT_ID)
  if (existing) {
    return new Promise((resolve, reject) => {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error('turnstile_script')), { once: true })
    })
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.id = SCRIPT_ID
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('turnstile_script'))
    document.head.append(script)
  })
}

function turnstileHost(): HTMLElement {
  let host = document.getElementById(HOST_ID)
  if (!host) {
    host = document.createElement('div')
    host.id = HOST_ID
    host.setAttribute('aria-hidden', 'true')
    host.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;clip:rect(0,0,0,0)'
    document.body.append(host)
  }
  return host
}

/** 隐形校验；未配置 Site Key 时返回 null（不阻塞打印）。 */
export async function requestPrintTurnstileToken(): Promise<string | null> {
  const sitekey = turnstileSiteKey()
  if (!sitekey) return null
  await loadTurnstileScript()
  const turnstile = window.turnstile
  if (!turnstile) throw new Error('turnstile_unavailable')
  const host = turnstileHost()
  return new Promise((resolve, reject) => {
    turnstile.ready(() => {
      try {
        turnstile.execute(host, {
          sitekey,
          action: 'print_stats',
          callback: (token) => resolve(token),
          'error-callback': () => reject(new Error('turnstile_failed')),
          'expired-callback': () => reject(new Error('turnstile_expired')),
        })
      } catch {
        reject(new Error('turnstile_failed'))
      }
    })
  })
}