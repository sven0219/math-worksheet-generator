export type PracticeMode = 'generator' | 'levels'

export function renderPracticeModeNav(active: PracticeMode): string {
  const genActive = active === 'generator'
  const levelsActive = active === 'levels'
  return `<nav class="practice-mode-nav" aria-label="选择练习方式">
    <button type="button" class="practice-mode-tab${genActive ? ' is-active' : ''}" data-action="open-generator-home" aria-current="${genActive ? 'page' : 'false'}">
      <span class="practice-mode-tab-label">自由出题</span>
      <span class="practice-mode-tab-desc">自己选调题型与范围</span>
    </button>
    <button type="button" class="practice-mode-tab${levelsActive ? ' is-active' : ''}" data-action="open-levels" aria-current="${levelsActive ? 'page' : 'false'}">
      <span class="practice-mode-tab-label">计算闯关</span>
      <span class="practice-mode-tab-desc">按老师顺序选关练</span>
    </button>
  </nav>`
}