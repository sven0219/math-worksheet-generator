import { escapeHtml } from './problem-view'
import { learningLevelGroups, learningLevels, type LearningLevel, type LevelId } from './learning-levels'
import { renderPracticeModeNav } from './practice-mode-nav'

const stepMarkers = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩']

function renderLevelCard(level: LearningLevel, options?: { compact?: boolean }): string {
  const compact = options?.compact ?? false
  const criteria = level.clearCriteria.map((item) => `<li>${escapeHtml(item)}</li>`).join('')
  const stepBadge = level.stepIndex
    ? `<span class="level-card-step" aria-hidden="true">${stepMarkers[level.stepIndex - 1] ?? level.stepIndex}</span>`
  : ''
  const stageLine = compact
    ? ''
    : `<span class="level-card-stage">${escapeHtml(level.stageLabel)}</span>`
  return `<button type="button" class="level-card${compact ? ' level-card--step' : ''}" data-level-id="${level.id}">
      ${stepBadge}${stageLine}
      <span class="level-card-title">${escapeHtml(level.title)}</span>
      <p class="level-card-summary">${escapeHtml(level.summary)}</p>
      ${compact ? '' : `<p class="level-card-hint">${escapeHtml(level.practiceHint)}</p>`}
      <p class="level-card-time"><b>通关参考</b> ${escapeHtml(level.suggestedMinutes)}</p>
      <ul class="level-card-criteria">${criteria}</ul>
      <span class="level-card-action">开始本步练习 <span aria-hidden="true">→</span></span>
    </button>`
}

function renderLevelGroup(groupId: string, steps: LearningLevel[]): string {
  const meta = learningLevelGroups[groupId]
  if (!meta) return steps.map((level) => renderLevelCard(level)).join('')
  return `<section class="level-group" aria-labelledby="level-group-${groupId}">
    <header class="level-group-header" id="level-group-${groupId}">
      <div class="level-group-heading">
        <span class="level-group-stage">${escapeHtml(meta.stageLabel)}</span>
        <h3 class="level-group-title">${escapeHtml(meta.title)}</h3>
      </div>
      <p class="level-group-blurb">${escapeHtml(meta.blurb)}</p>
    </header>
    <ol class="level-group-steps">${steps.map((level, index) =>
      `<li class="level-group-step">${renderLevelCard(level, { compact: true })}${index < steps.length - 1 ? '<span class="level-group-arrow" aria-hidden="true">→</span>' : ''}</li>`
    ).join('')}</ol>
  </section>`
}

function renderLevelsCatalog(): string {
  const parts: string[] = []
  let index = 0
  while (index < learningLevels.length) {
    const level = learningLevels[index]
    if (level.group) {
      const groupId = level.group
      const grouped: LearningLevel[] = []
      while (index < learningLevels.length && learningLevels[index].group === groupId) {
        grouped.push(learningLevels[index])
        index++
      }
      parts.push(renderLevelGroup(groupId, grouped))
    } else {
      parts.push(`<div class="levels-standalone">${renderLevelCard(level)}</div>`)
      index++
    }
  }
  return parts.join('')
}

export function renderLevelsHtml(): string {
  return `<div class="screen-shell levels-shell">
    <header class="hero levels-hero">
      <div class="hero-inner">
        <div class="brand"><div class="brand-mark" aria-hidden="true">✳</div><span>小小数学家 <small>Math Club</small></span></div>
        <div class="hero-copy levels-hero-copy">
          <span class="eyebrow">✦ 按老师节奏晋级</span>
          <h1>计算<strong>闯关</strong></h1>
          <p>选一关，一键配好练习卷。卷上记「用时」和「得分」，达标后再点下一关。<br>通关靠家长与孩子自评，本站不保存进度。</p>
        </div>
      </div>
    </header>
    ${renderPracticeModeNav('levels')}
    <main class="levels-main">
      <h2 class="levels-section-title">全部关卡</h2>
      <div class="levels-catalog">${renderLevelsCatalog()}</div>
    </main>
    <footer class="site-footer"><span class="site-footer-copy">每一关都是向前的台阶。题目在浏览器本地生成。</span><span class="site-footer-brand">✳ 小小数学家</span></footer>
  </div>`
}

export function levelIdFromButton(target: Element | null): LevelId | null {
  const card = target?.closest<HTMLElement>('[data-level-id]')
  const id = card?.dataset.levelId
  if (!id) return null
  return id as LevelId
}