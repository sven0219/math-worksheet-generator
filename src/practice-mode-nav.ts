export type PracticeMode = 'generator' | 'levels'

export function renderPracticeModeNav(active: PracticeMode): string {
  const genActive = active === 'generator'
  const levelsActive = active === 'levels'
  const hint = genActive ? '自己选调题型、范围和题量' : '按 10 关顺序选关，一键配卷'
  return `<nav class="practice-mode-nav" aria-label="选择练习方式">
    <div class="practice-mode-track" role="tablist">
      <button type="button" role="tab" class="practice-mode-tab${genActive ? ' is-active' : ''}" data-action="open-generator-home" aria-selected="${genActive ? 'true' : 'false'}" aria-current="${genActive ? 'page' : 'false'}">自由出题</button>
      <button type="button" role="tab" class="practice-mode-tab${levelsActive ? ' is-active' : ''}" data-action="open-levels" aria-selected="${levelsActive ? 'true' : 'false'}" aria-current="${levelsActive ? 'page' : 'false'}">计算闯关</button>
    </div>
    <p class="practice-mode-hint">${hint}</p>
  </nav>`
}