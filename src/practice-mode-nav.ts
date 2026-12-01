export type PracticeMode = 'generator' | 'levels'

export function renderPracticeModeNav(active: PracticeMode): string {
  const genActive = active === 'generator'
  const levelsActive = active === 'levels'
  const hint = genActive ? '像小厨师一样，自己搭配今天要练的题目' : '沿着冒险地图选关，一键准备好练习卷'
  return `<nav class="practice-mode-nav" aria-label="选择练习方式">
    <div class="practice-mode-track" role="tablist">
      <button type="button" role="tab" class="practice-mode-tab${genActive ? ' is-active' : ''}" data-action="open-generator-home" aria-selected="${genActive ? 'true' : 'false'}" aria-current="${genActive ? 'page' : 'false'}">自由出题</button>
      <button type="button" role="tab" class="practice-mode-tab${levelsActive ? ' is-active' : ''}" data-action="open-levels" aria-selected="${levelsActive ? 'true' : 'false'}" aria-current="${levelsActive ? 'page' : 'false'}">计算闯关</button>
    </div>
    <p class="practice-mode-hint">${hint}</p>
  </nav>`
}