/** Cloudflare Zaraz（橙云代理站点）客户端事件；未注入 zaraz 时静默跳过。 */
export function trackPrintWorksheet(meta: { questions: number; copies: number }): void {
  const zaraz = (window as Window & {
    zaraz?: { track: (name: string, props?: Record<string, string | number>) => void }
  }).zaraz
  try {
    zaraz?.track('print_worksheet', meta)
  } catch {
    // Zaraz 未启用或网络异常时不影响打印
  }
}