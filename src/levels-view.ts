import { escapeHtml } from './problem-view'
import {
  learningLevelGroups,
  learningLevels,
  teacherSteps,
  type LearningLevel,
  type LevelId,
} from './learning-levels'
import { renderPracticeModeNav } from './practice-mode-nav'

const stepMarkers = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩']

function renderLevelCard(level: LearningLevel, options?: { compact?: boolean; advance?: boolean }): string {
  const compact = options?.compact ?? false
  const advance = options?.advance ?? false
  const criteria = level.clearCriteria.map((item) => `<li>${escapeHtml(item)}</li>`).join('')
  const stepBadge = level.stepIndex
    ? `<span class="level-card-step" aria-hidden="true">${stepMarkers[level.stepIndex - 1] ?? level.stepIndex}</span>`
    : ''
  const stageLine = compact
    ? ''
    : `<span class="level-card-stage">${escapeHtml(level.stageLabel)}</span>`
  const advanceTag = advance ? '<span class="level-card-tag">进阶</span>' : ''
  return `<button type="button" class="level-card${compact ? ' level-card--step' : ''}${advance ? ' level-card--advance' : ''}" data-level-id="${level.id}">
      ${stepBadge}${stageLine}${advanceTag}
      <span class="level-card-title">${escapeHtml(level.title)}</span>
      <p class="level-card-summary">${escapeHtml(level.summary)}</p>
      ${compact
    ? `<p class="level-card-compact-meta">${escapeHtml(level.suggestedMinutes)}</p>`
    : `<p class="level-card-hint">${escapeHtml(level.practiceHint)}</p>
      <p class="level-card-time"><b>通关参考</b> ${escapeHtml(level.suggestedMinutes)}</p>
      <ul class="level-card-criteria">${criteria}</ul>`}
      <span class="level-card-action">出发闯关 <span aria-hidden="true">✦</span></span>
    </button>`
}

function renderSubstepGroup(groupId: string, steps: LearningLevel[]): string {
  const meta = learningLevelGroups[groupId]
  if (!meta) return steps.map((level) => renderLevelCard(level, { compact: true })).join('')
  return `<div class="level-substep-block">
    <p class="level-substep-kicker">${escapeHtml(meta.blurb)}</p>
    <ol class="level-group-steps">${steps.map((level, index) =>
      `<li class="level-group-step">${renderLevelCard(level, { compact: true })}${index < steps.length - 1 ? '<span class="level-group-arrow" aria-hidden="true">→</span>' : ''}</li>`
    ).join('')}</ol>
  </div>`
}

function renderTeacherStepSection(stepMeta: (typeof teacherSteps)[number], levels: LearningLevel[]): string {
  const substepsByGroup = new Map<string, LearningLevel[]>()
  const mains: LearningLevel[] = []
  const advances: LearningLevel[] = []

  for (const level of levels) {
    if (level.tier === 'advance') {
      advances.push(level)
    } else if (level.tier === 'substep' && level.group) {
      const list = substepsByGroup.get(level.group) ?? []
      list.push(level)
      substepsByGroup.set(level.group, list)
    } else {
      mains.push(level)
    }
  }

  const parts: string[] = []
  parts.push(...mains.map((level) => renderLevelCard(level)))

  substepsByGroup.forEach((steps, groupId) => {
    parts.push(renderSubstepGroup(groupId, steps))
  })

  if (advances.length > 0) {
    const advanceCount = advances.length
    parts.push(`<details class="level-advance-details">
      <summary class="level-advance-summary">
        <span class="level-advance-summary-title">进阶练习</span>
        <span class="level-advance-summary-note">可选 · 本关范围内 · ${advanceCount} 项</span>
      </summary>
      <div class="levels-advance-grid">${advances.map((level) => renderLevelCard(level, { advance: true })).join('')}</div>
    </details>`)
  }

  return `<section class="teacher-step" data-step="${stepMeta.step}" aria-labelledby="teacher-step-${stepMeta.step}">
    <span class="teacher-step-medal" aria-hidden="true">${stepMeta.step}</span>
    <header class="teacher-step-header" id="teacher-step-${stepMeta.step}">
      <div class="teacher-step-heading">
        <span class="teacher-step-stage">${escapeHtml(stepMeta.stageLabel)}</span>
        <h3 class="teacher-step-title">${escapeHtml(stepMeta.title)}</h3>
      </div>
      <p class="teacher-step-blurb">${escapeHtml(stepMeta.blurb)}</p>
    </header>
    <div class="teacher-step-body">${parts.join('')}</div>
  </section>`
}

function renderLevelsCatalog(): string {
  return teacherSteps
    .map((meta) => {
      const levels = learningLevels.filter((level) => level.teacherStep === meta.step)
      return renderTeacherStepSection(meta, levels)
    })
    .join('')
}

export function renderLevelsHtml(): string {
  return `<div class="screen-shell levels-shell">
    <header class="hero levels-hero">
      <div class="levels-hero-deco" aria-hidden="true">
        <span class="levels-hero-cloud">☁️</span>
        <span class="levels-hero-star levels-hero-star--1">★</span>
        <span class="levels-hero-star levels-hero-star--2">✦</span>
      </div>
      <div class="hero-inner">
        <div class="brand"><div class="brand-mark" aria-hidden="true">✳</div><span>小小数学家 <small>Math Club</small></span></div>
        <div class="hero-copy levels-hero-copy">
          <span class="eyebrow">🏁 口算冒险开始啦</span>
          <h1>计算<strong>闯关</strong></h1>
          <p>一路上有 <strong>10 个关卡</strong>，练好算力就能往前走！点卡片就能出练习卷，记得写上用时和得分哟～<br>达标了再闯下一关，进度存在家里的小本子上就可以啦。</p>
        </div>
        ${renderPracticeModeNav('levels')}
      </div>
    </header>
    <main class="levels-main">
      <p class="levels-path-intro">点任意关卡，就能<strong>快速配好题目</strong>并生成练习卷；想多练某一类运算时再展开「进阶」，不展开也不影响晋级。</p>
      <h2 class="levels-section-title">冒险地图</h2>
      <div class="levels-catalog levels-catalog--steps">${renderLevelsCatalog()}</div>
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