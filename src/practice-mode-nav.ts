export type PracticeMode = 'generator' | 'levels'

export function renderPracticeModeNav(active: PracticeMode): string {
  const genActive = active === 'generator'
  const levelsActive = active === 'levels'
  const hint = genActive ? '在左侧点几下，快速设置题目并生成试卷' : '点关卡卡片，快速配卷，马上开练'
  return `<nav class="practice-mode-nav" aria-label="选择练习方式">
    <div class="practice-mode-track practice-mode-segmented" data-active="${active}" role="tablist">
      <span class="practice-mode-thumb" aria-hidden="true"></span>
      <button type="button" role="tab" class="practice-mode-tab${genActive ? ' is-active' : ''}" data-action="open-generator-home" aria-selected="${genActive ? 'true' : 'false'}" aria-current="${genActive ? 'page' : 'false'}">自由出题</button>
      <button type="button" role="tab" class="practice-mode-tab${levelsActive ? ' is-active' : ''}" data-action="open-levels" aria-selected="${levelsActive ? 'true' : 'false'}" aria-current="${levelsActive ? 'page' : 'false'}">计算闯关</button>
    </div>
    <p class="practice-mode-hint">${hint}</p>
  </nav>`
}