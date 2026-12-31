import { problemTypeOptions, allMultiplicationTables, type AppSettings } from './advanced-generator'
import { isPureVertical, isVerticalProblemType } from './app-settings'
import { decodeSheet } from './worksheet-link'
import { escapeHtml } from './problem-view'
import {
  type AdditionRegrouping,
  type OperandCount,
  type ProblemType,
  type SubtractionRegrouping,
} from './generator'
import {
  type PaperStyle,
  operationSymbols,
} from './ui-constants'
import { makeWorksheets, hasDuplicateCopies, type SheetCopy } from './worksheet-batch'
import { loadQrImages, resolveSiteBase, sheetUrl } from './qr-images'
import { answerPageCount, answerPagesForWorksheets, printPage, worksheetSheetCount, type PrintContext } from './print-templates'
import { fetchSitePrintStats, reportSitePrint, type SitePrintStats } from './print-stats'
import { requestPrintTurnstileToken, resetPrintTurnstile } from './turnstile-print'
import { renderSettingsControls } from './settings-templates'
import { renderSharedAnswersHtml } from './shared-answers-view'
import {
  applyLearningLevel,
  getLearningLevel,
  levelWorksheetTitle,
  learningLevelGroups,
  isLevelId,
  normalizeLevelId,
  settingsStillMatchLevel,
  type LevelId,
} from './learning-levels'
import { levelIdFromButton, renderLevelsHtml } from './levels-view'
import { renderPracticeHeader, renderPracticeModeNav } from './practice-mode-nav'
import { claimLatestUpdateNotice, renderChangelogHtml, renderLatestUpdateDialog } from './changelog-view'

let settings: AppSettings = {
  count: 60,
  limit: 20,
  operations: ['+', '−'],
  operands: 2,
  additionRegrouping: 'any',
  subtractionRegrouping: 'any',
  problemTypes: ['calculation'],
  multiplicationTables: [...allMultiplicationTables],
}
let selectedPageCount = settings.count
let customLimit = 200
let useCustomLimit = false
type ViewMode = 'generator' | 'levels'
let viewMode: ViewMode = 'generator'
const VIEW_TRANSITION_MS = 420
let viewTransitioning = false
let queuedRender = false
let activeLevelId: LevelId | null = null
let levelApplyNotice: { title: string; hint: string; criteria: string } | null = null
const paperStyle: PaperStyle = 'plain'
let includeAnswers = false
let copies = 1
function formatWorksheetDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const initialSearch = new URLSearchParams(window.location.search)
const initialChangelogPage = initialSearch.has('changelog')
let generatedOn = formatWorksheetDate(new Date())
let worksheets: SheetCopy[] = initialChangelogPage ? [] : makeWorksheets(settings, copies)
let error = ''
const homeUrl = new URL('.', window.location.href).href
const siteBase = resolveSiteBase(homeUrl)
const isLocalDev = ['localhost', '127.0.0.1'].includes(window.location.hostname)
const sharedSheet = initialChangelogPage ? null : decodeSheet(initialSearch.get('sheet'))
const initialLevelParam = initialSearch.get('level')
const initialLevelsPage = initialSearch.has('levels')
let qrImages: string[] = []
let qrVersion = 0
let latestUpdateChecked = false
if (!initialChangelogPage && initialSearch.has('sheet') && !sharedSheet) {
  error = '这个答案链接无效或已损坏。请重新扫描试卷上的二维码。'
}

const app = document.querySelector<HTMLDivElement>('#app')!

let sitePrintStats: SitePrintStats = { state: 'loading', total: 0 }

function renderPrintTallyBanner(): string {
  if (sitePrintStats.state === 'unavailable') return ''
  const count =
    sitePrintStats.state === 'loading'
      ? '<span class="print-tally-pending">…</span>'
      : `<strong>${sitePrintStats.total}</strong>`
  return `<div class="print-tally-banner" role="status" aria-live="polite"><div class="print-tally-banner-inner"><span class="print-tally-icon" aria-hidden="true">📋</span><span class="print-tally-text">上线至今已打印 ${count} 份试卷</span></div></div>`
}

function showLatestUpdate(): void {
  if (latestUpdateChecked || activeLevelId || initialSearch.has('sheet')) return
  latestUpdateChecked = true
  if (typeof HTMLDialogElement === 'undefined' || typeof HTMLDialogElement.prototype.showModal !== 'function') return
  try {
    if (!claimLatestUpdateNotice(window.localStorage, new URL(homeUrl).pathname)) return
  } catch (cause) {
    console.warn('无法记住更新提醒的显示状态；仍可从页头打开更新日志。', cause)
    return
  }
  const template = document.createElement('template')
  template.innerHTML = renderLatestUpdateDialog()
  const dialog = template.content.querySelector('dialog')!
  // Keep the dialog alive when QR images or settings rerender the app.
  document.body.append(dialog)
  dialog.addEventListener('close', () => {
    dialog.remove()
    app.querySelector<HTMLAnchorElement>('.hero-top .changelog-link')?.focus({ preventScroll: true })
  }, { once: true })
  dialog.showModal()
}

function settingsViewState() {
  return {
    settings,
    customLimit,
    useCustomLimit,
    includeAnswers,
    copies,
  }
}

function syncLocationUrl(): void {
  const url = new URL(window.location.href)
  if (sharedSheet) return
  url.searchParams.delete('sheet')
  if (viewMode === 'levels') {
    url.searchParams.delete('level')
    url.searchParams.set('levels', '')
  } else if (activeLevelId) {
    url.searchParams.delete('levels')
    url.searchParams.set('level', activeLevelId)
  } else {
    url.searchParams.delete('levels')
    url.searchParams.delete('level')
  }
  history.replaceState(null, '', url)
}

function applyLevelAndGenerate(id: LevelId): void {
  const normalized = normalizeLevelId(id) ?? id
  const level = getLearningLevel(normalized)
  const applied = applyLearningLevel(normalized)
  settings = applied.settings
  selectedPageCount = settings.count
  copies = applied.copies
  useCustomLimit = applied.useCustomLimit
  customLimit = applied.customLimit
  activeLevelId = normalized
  if (level) {
    levelApplyNotice = {
      title: level.title,
      hint: level.practiceHint,
      criteria: level.clearCriteria[0],
    }
  }
  try {
    worksheets = makeWorksheets(settings, copies)
    generatedOn = formatWorksheetDate(new Date())
    error = ''
  } catch (cause) {
    error = cause instanceof Error ? cause.message : '当前设置无法生成题目，请调整后重试。'
  }
  goToView('generator', { scrollTop: true })
  updateQrImages()
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function finishViewTransition(snapshot: HTMLElement | null): void {
  snapshot?.remove()
  app.querySelectorAll('.view-entering').forEach((el) => {
    el.classList.remove('view-entering', 'is-ready')
    ;(el as HTMLElement).style.removeProperty('--view-shift')
  })
  app.classList.remove('is-view-transitioning')
  if (!viewTransitioning) return
  viewTransitioning = false
  if (queuedRender) {
    queuedRender = false
    render()
  }
}

function animateViewChange(previous: ViewMode, next: ViewMode): void {
  const outgoing = app.firstElementChild as HTMLElement | null
  if (!outgoing?.classList.contains('screen-shell')) {
    render()
    return
  }
  viewTransitioning = true
  queuedRender = false
  const dir = next === 'levels' ? 1 : -1
  outgoing.classList.add('view-leaving')
  outgoing.setAttribute('aria-hidden', 'true')
  outgoing.style.setProperty('--view-shift', `${-32 * dir}px`)
  outgoing.remove()
  render(true)
  const incoming = app.firstElementChild as HTMLElement | null
  if (!incoming) {
    viewTransitioning = false
    return
  }
  app.classList.add('is-view-transitioning')
  app.insertBefore(outgoing, incoming)
  incoming.classList.add('view-entering')
  incoming.style.setProperty('--view-shift', `${32 * dir}px`)
  const thumbHost = incoming.querySelector('.practice-mode-segmented')
  thumbHost?.setAttribute('data-active', previous)
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      outgoing.classList.add('is-out')
      incoming.classList.add('is-ready')
      thumbHost?.setAttribute('data-active', next)
    })
  })
  const done = () => finishViewTransition(outgoing)
  outgoing.addEventListener(
    'transitionend',
    (event) => {
      if (event.target === outgoing) done()
    },
    { once: true },
  )
  window.setTimeout(done, VIEW_TRANSITION_MS + 80)
}

function goToView(next: ViewMode, options?: { scrollTop?: boolean }): void {
  const previous = viewMode
  viewMode = next
  syncLocationUrl()
  if (previous === next || prefersReducedMotion() || sharedSheet) {
    render()
  } else {
    animateViewChange(previous, next)
  }
  if (options?.scrollTop) {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }
}

function openLevelsView(): void {
  error = ''
  goToView('levels', { scrollTop: true })
}

function openGeneratorHome(): void {
  activeLevelId = null
  levelApplyNotice = null
  error = ''
  goToView('generator')
}

function renderLevelApplyToast(): string {
  if (!levelApplyNotice) return ''
  const { title, hint, criteria } = levelApplyNotice
  return `<aside class="level-apply-toast" role="status" aria-live="polite">
    <p class="level-apply-kicker">✦ 已为这一关配好试卷</p>
    <p class="level-apply-title">「${escapeHtml(title)}」</p>
    <p class="level-apply-detail">${escapeHtml(hint)} · 左侧可查看或微调设置，右侧即本关练习卷。</p>
    <p class="level-apply-criteria"><b>通关参考：</b>${escapeHtml(criteria)}</p>
    <button type="button" class="level-apply-dismiss" data-action="dismiss-level-toast">知道了</button>
  </aside>`
}

function renderLevelBanner(): string {
  if (!activeLevelId) return ''
  const level = getLearningLevel(activeLevelId)
  if (!level) return ''
  const custom = !settingsStillMatchLevel(settings, level, useCustomLimit, customLimit)
  const customNote = custom
    ? `<p class="level-banner-custom">当前为自定义练习，设置已与「${escapeHtml(level.title)}」不同。</p>`
    : ''
  const pulse = levelApplyNotice ? ' level-banner--pulse' : ''
  const bannerTitle = level.group && learningLevelGroups[level.group]
    ? `${learningLevelGroups[level.group].title} · ${level.title}`
    : level.title
  return `<section class="level-banner${pulse}" aria-label="当前关卡"><div class="level-banner-main"><span class="level-banner-eyebrow">${escapeHtml(level.stageLabel)}</span><h3 class="level-banner-title">${escapeHtml(bannerTitle)}</h3><p class="level-banner-criteria">${escapeHtml(level.clearCriteria[0])}</p>${customNote}</div><div class="level-banner-actions"><button type="button" class="level-banner-link" data-action="open-levels">返回闯关</button></div></section>`
}

function printContext(): PrintContext {
  const level = activeLevelId ? getLearningLevel(activeLevelId) : undefined
  return {
    settings,
    paperStyle,
    copies,
    qrImages,
    sheetUrlForCopy: (copyIndex) => sheetUrl(siteBase, settings, worksheets[copyIndex], copyIndex),
    siteHost: new URL(homeUrl).hostname,
    generatedOn,
    levelHeading: level ? levelWorksheetTitle(level) : undefined,
  }
}

function updateQrImages(): void {
  const version = ++qrVersion
  qrImages = []
  loadQrImages(siteBase, settings, worksheets).then((images) => {
    if (version !== qrVersion) return
    qrImages = images
    render()
  }).catch(() => {
    if (version !== qrVersion) return
    error = '二维码生成失败，请刷新网页后重试。'
    render()
  })
}

function render(force = false): void {
  if (viewTransitioning && !force) {
    queuedRender = true
    return
  }
  if (sharedSheet) {
    const levelsUrl = `${homeUrl}?levels`
    app.innerHTML = renderSharedAnswersHtml(
      { worksheet: sharedSheet.sheet.worksheet, settings: sharedSheet.settings, copy: sharedSheet.copy },
      homeUrl,
      levelsUrl,
    )
    return
  }
  if (viewMode === 'levels') {
    app.innerHTML = renderLevelsHtml()
    return
  }
  const scrollTop = app.querySelector<HTMLElement>('.paper-scroll')?.scrollTop ?? 0
  const focused = document.activeElement
  const focusSelector = focused instanceof HTMLInputElement && app.contains(focused)
    ? `input[name="${CSS.escape(focused.name)}"][value="${CSS.escape(focused.value)}"]`
    : null
  const pages = worksheetSheetCount(settings.count)
  const repeated = worksheets.reduce((total, { worksheet }) => total + worksheet.repeated, 0)
  const duplicateCopies = hasDuplicateCopies(worksheets)
  const qrPending = qrImages.length !== worksheets.length
  const printDisabled = duplicateCopies || qrPending
  const printLabel = qrPending ? '二维码准备中…' : '打印试卷'
  const usesVertical = settings.problemTypes.some(isVerticalProblemType)
  const usesVerticalFill = settings.problemTypes.includes('vertical')
  const usesVerticalCalculation = settings.problemTypes.includes('vertical-calculation')
  const ctx = printContext()
  const previewTitle = ctx.levelHeading ? escapeHtml(ctx.levelHeading) : '你的专属练习卷'
  app.innerHTML = `<div class="screen-shell">
    <header class="hero"><div class="hero-inner">${renderPracticeHeader()}
      <div class="hero-copy"><span class="eyebrow">✦ 每天练一点，进步看得见</span><h1>让数学练习，<br><em>变得有趣一点！</em></h1><p>选好题目，打印一份清爽白纸练习卷。<br>今天也要为自己鼓掌呀！</p></div>
      <div class="hero-doodle" aria-hidden="true"><div class="doodle-sun">✳</div><div class="doodle-card"><span>8 + 5 = ?</span><b>我会算！</b></div><span class="doodle-star">✦</span><span class="doodle-plus">＋</span></div>
      ${renderPracticeModeNav('generator')}
    </div></header>
    <div class="level-apply-wrap">${renderLevelApplyToast()}</div>
    ${renderPrintTallyBanner()}
    <main class="workspace">${renderLevelBanner()}<div class="workspace-heading"><div><span class="section-eyebrow">LET'S GET STARTED</span><h2>制作你的练习卷 <span aria-hidden="true">✏️</span></h2></div><p>简单几步，就能开始今天的数学冒险！</p></div>
      <div class="workspace-grid"><aside class="controls" aria-label="出题设置">
        ${renderSettingsControls(settingsViewState())}
        ${error ? `<p class="status error" role="alert">${escapeHtml(error)}</p>` : ''}
        <button class="generate-button" type="button" data-action="generate">✦ &nbsp;生成新试卷</button>
      </aside>
       <section class="preview-section" aria-label="试卷预览"><div class="preview-toolbar"><div><span class="preview-label">✦ 实时预览</span><h3>${previewTitle}</h3><p>${settings.count} 道题 × ${copies} 份 · ${pages * copies} 张题目 A4${includeAnswers ? ` · ${answerPageCount(copies, settings.count)} 张答案` : ''}</p></div><button class="print-button" type="button" data-action="print" aria-busy="${qrPending}" aria-live="polite" ${printDisabled ? 'disabled' : ''}>${printLabel}${qrPending ? '' : ' <span aria-hidden="true">↗</span>'}</button></div>
        ${repeated ? `<p class="status notice" role="status">当前设置可生成的不同题目不足，试卷中共有 ${repeated} 道重复题。试试增加数字范围、运算方式、数字个数，或放宽进退位规则吧。</p>` : ''}
        ${duplicateCopies ? '<p class="status error" role="alert">当前设置可用的不同题目太少，无法保证每份试卷不同。请扩大范围、增加运算方式、放宽进退位规则，或减少份数。</p>' : ''}
        ${usesVertical ? `<p class="status notice">${isPureVertical(settings.problemTypes) ? '纯竖式按五列紧凑排版' : '混合卷按三列，竖式使用紧凑版'}，每页 ${settings.count === 100 ? 50 : settings.count} 题；${usesVerticalCalculation ? '竖式计算请写出完整答案和过程；' : ''}${usesVerticalFill ? '竖式填空每对括号内填一位数字；' : ''}书写空间有限，复杂演算可另用草稿纸。</p>` : ''}
        ${isLocalDev ? '<p class="status notice" role="status">本地预览时二维码指向 GitHub Pages，用手机扫码请部署站点或打开线上地址。</p>' : ''}
        <div class="preview-note">💡 &nbsp;打印：A4、100% 缩放，关闭浏览器页眉页脚。<br>需要电子版时，在打印对话框的目标打印机里选择「打印到 PDF」。<br>试卷右上角二维码可查看该份答案。</div>
        <div class="paper-scroll">${worksheets.map(({ seed, worksheet }, copyIndex) => Array.from({ length: pages }, (_, page) => printPage(ctx, worksheet, page, copyIndex, seed)).join('')).join('')}${includeAnswers ? answerPagesForWorksheets(ctx, worksheets.map(({ worksheet }) => worksheet)) : ''}</div>
      </section></div>
    </main><footer class="site-footer"><span class="site-footer-copy">用一点点练习，收集好多好多进步。完全免费、无广告；题目在浏览器本地生成，无需注册。</span><a class="site-footer-contact" href="mailto:svenshen96@gmail.com">联系我 · svenshen96@gmail.com</a><span class="site-footer-brand">✳ 小小数学家</span></footer>
  </div>`
  const paperScroll = app.querySelector<HTMLElement>('.paper-scroll')
  if (paperScroll) paperScroll.scrollTop = scrollTop
  if (focusSelector) app.querySelector<HTMLElement>(focusSelector)?.focus({ preventScroll: true })
  showLatestUpdate()
}

app.addEventListener('change', (event) => {
  const target = event.target
  if (!(target instanceof HTMLInputElement)) return
  const input = target
  if (input.name === 'answers') {
    includeAnswers = input.checked
  } else {
    const previousCopies = copies
    const previousCustomLimit = customLimit
    const previousUseCustomLimit = useCustomLimit
    const updated = { ...settings }
    if (input.name === 'count') {
      const requested = Number(input.value)
      if (requested !== 50 && requested !== 60) {
        render()
        return
      }
      updated.count = requested
    }
    if (input.name === 'copies') {
      const requested = Number(input.value)
      if (!Number.isInteger(requested) || requested < 1 || requested > 10) {
        error = '打印份数必须是 1～10 的整数。'
        render()
        return
      }
      copies = requested
    }
    if (input.name === 'limit') {
      useCustomLimit = input.value === 'custom'
      updated.limit = useCustomLimit ? customLimit : Number(input.value)
    }
    if (input.name === 'customLimit') {
      const requested = Number(input.value)
      if (!Number.isInteger(requested) || requested < 2 || requested > 999) {
        error = '请输入 2～999 之间的整数。'
        render()
        return
      }
      customLimit = requested
      useCustomLimit = true
      updated.limit = requested
    }
    if (input.name === 'operands') updated.operands = Number(input.value) as OperandCount
    if (input.name === 'additionRegrouping') {
      updated.additionRegrouping = input.value as AdditionRegrouping
    }
    if (input.name === 'subtractionRegrouping') {
      updated.subtractionRegrouping = input.value as SubtractionRegrouping
    }
    if (input.name === 'operation') {
      updated.operations = operationSymbols.filter((symbol) =>
        [...app.querySelectorAll<HTMLInputElement>('input[name="operation"]')]
          .some((checkbox) => checkbox.value === symbol && checkbox.checked))
      if (!updated.operations.length) {
        input.checked = true
        error = '请至少保留一种运算方式哦！'
        render()
        return
      }
    }
    try {
      const generated = makeWorksheets(updated, copies)
      settings = updated
      if (input.name === 'count') selectedPageCount = settings.count
      worksheets = generated
      generatedOn = formatWorksheetDate(new Date())
    } catch (cause) {
      copies = previousCopies
      customLimit = previousCustomLimit
      useCustomLimit = previousUseCustomLimit
      error = cause instanceof Error ? cause.message : '当前设置无法生成题目，请调整后重试。'
      render()
      return
    }
    updateQrImages()
  }
  error = ''
  render()
})

app.addEventListener('click', (event) => {
  const element = event.target as Element
  const typeToggle = element.closest<HTMLButtonElement>('[data-toggle-type]')
  if (typeToggle?.dataset.toggleType) {
    const type = typeToggle.dataset.toggleType as ProblemType
    if (!problemTypeOptions.some(([candidate]) => candidate === type)) return
    const toggled: ProblemType[] = settings.problemTypes.includes(type)
      ? settings.problemTypes.filter((candidate) => candidate !== type)
      : [...settings.problemTypes, type]
    if (!toggled.length) {
      error = '请至少保留一种题型。'
      render()
      return
    }
    const updated: AppSettings = {
      ...settings,
      count: isPureVertical(toggled) ? 50 : selectedPageCount,
      problemTypes: toggled,
      multiplicationTables: toggled.includes('multiplication')
        ? [...allMultiplicationTables]
        : settings.multiplicationTables,
    }
    try {
      worksheets = makeWorksheets(updated, copies)
      settings = updated
      generatedOn = formatWorksheetDate(new Date())
      error = ''
      updateQrImages()
    } catch (cause) {
      error = cause instanceof Error ? cause.message : '当前设置无法生成题目，请调整后重试。'
      render()
      return
    }
    render()
    return
  }
  const levelId = levelIdFromButton(event.target as Element)
  if (levelId && viewMode === 'levels') {
    applyLevelAndGenerate(levelId)
    return
  }
  const levelsNav = (event.target as Element).closest<HTMLElement>('[data-action="open-levels"]')
  if (levelsNav) {
    event.preventDefault()
    openLevelsView()
    return
  }
  const generatorHome = (event.target as Element).closest<HTMLElement>('[data-action="open-generator-home"]')
  if (generatorHome) {
    event.preventDefault()
    openGeneratorHome()
    return
  }
  if ((event.target as Element).closest('[data-action="dismiss-level-toast"]')) {
    levelApplyNotice = null
    render()
    return
  }
  const button = (event.target as Element).closest<HTMLButtonElement>('[data-action]')
  if (!button) return
  if (button.dataset.action === 'print' && !hasDuplicateCopies(worksheets) && qrImages.length === worksheets.length) {
    void (async () => {
      try {
        const turnstileToken = await requestPrintTurnstileToken()
        if (!turnstileToken) return
        const stats = await reportSitePrint(copies, turnstileToken)
        sitePrintStats = stats
        render()
      } catch {
        // 隐形校验失败时仍完成打印，只是不更新全站计数。
      } finally {
        resetPrintTurnstile()
      }
    })()
    window.print()
  }
  if (button.dataset.action === 'generate') {
    try {
      worksheets = makeWorksheets(settings, copies)
      generatedOn = formatWorksheetDate(new Date())
    } catch (cause) {
      error = cause instanceof Error ? cause.message : '当前设置无法生成题目，请调整后重试。'
      render()
      return
    }
    error = ''
    updateQrImages()
    render()
    document.querySelector('.preview-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
})

if (initialChangelogPage) {
  document.title = '更新日志 · 小小数学家'
  app.innerHTML = renderChangelogHtml(homeUrl)
} else if (!sharedSheet) {
  void fetchSitePrintStats().then((stats) => {
    sitePrintStats = stats
    render()
  })
  if (initialLevelsPage) {
    viewMode = 'levels'
    render()
  } else if (initialLevelParam && isLevelId(initialLevelParam)) {
    applyLevelAndGenerate(normalizeLevelId(initialLevelParam)!)
  } else {
    render()
    updateQrImages()
  }
} else {
  render()
}
