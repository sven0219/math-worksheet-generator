import { problemTypeOptions, allMultiplicationTables, type AppSettings } from './advanced-generator'
import type { OperandCount } from './generator'
import {
  type PaperStyle,
  type SettingsTab,
  additionRegroupingOptions,
  limitPresets,
  operationNames,
  operationSymbols,
  paperStyles,
  problemTypeSymbols,
  settingsTabs,
  styleIcons,
  styleLabels,
  subtractionRegroupingOptions,
} from './ui-constants'

export interface SettingsViewState {
  settings: AppSettings
  customLimit: number
  useCustomLimit: boolean
  activeSettingsTab: SettingsTab
  paperStyle: PaperStyle
  includeAnswers: boolean
  copies: number
}

function choice(
  name: string,
  value: string | number,
  label: string,
  selected: boolean,
  hint?: string,
): string {
  const hintAttrs = hint
    ? ` class="choice choice-hint" data-hint="${hint}" title="${hint}"`
  : ' class="choice"'
  return `<label${hintAttrs}><input type="radio" name="${name}" value="${value}" ${selected ? 'checked' : ''}><span>${label}</span></label>`
}

function settingsSummary(state: SettingsViewState): string {
  const { settings, paperStyle } = state
  const typeText = settings.problemTypes.length === 1 && settings.problemTypes[0] === 'calculation'
    ? '口算'
    : problemTypeOptions
      .filter(([type]) => settings.problemTypes.includes(type))
      .map(([, label]) => label)
      .join('、')
  return `${settings.limit} 以内 · ${settings.count} 题 · ${typeText} · ${styleLabels[paperStyle]}`
}

export function problemTypePicker(settings: AppSettings): string {
  return `<div class="selection-summary"><div class="selection-summary-title"><b>已选题型</b><span>${settings.problemTypes.length} 种 · ${settings.count} 题</span></div><div class="selected-types" role="group" aria-label="选择题型">${problemTypeOptions.map(([type, label]) => {
    const selected = settings.problemTypes.includes(type)
    return `<button type="button" class="${selected ? 'selected' : ''}" data-toggle-type="${type}" aria-pressed="${selected}"><span class="selected-type-icon" aria-hidden="true">${problemTypeSymbols[type]}</span><span>${label}</span><span class="selected-type-state" aria-hidden="true">${selected ? '✓' : '＋'}</span></button>`
  }).join('')}</div><p>可跨标签多选，选中的题型会尽量均匀混合组卷。</p></div>`
}

function renderSettingsIntro(state: SettingsViewState): string {
  return `<div class="settings-intro" role="status">
    <b>出题设置</b>
    <p>当前：<strong>${settingsSummary(state)}</strong>。<br>右侧可预览打印；不满意再点「生成新试卷」换一套题。</p>
  </div>`
}

function renderAdvancedSettings(state: SettingsViewState): string {
  const { settings, customLimit, useCustomLimit, activeSettingsTab, paperStyle, includeAnswers, copies } = state
  const tabs = settingsTabs.map(([id, label, description]) =>
    `<button type="button" role="tab" id="tab-${id}" class="settings-tab ${activeSettingsTab === id ? 'active' : ''}" data-tab="${id}" aria-controls="panel-${id}" aria-selected="${activeSettingsTab === id}" tabindex="${activeSettingsTab === id ? 0 : -1}"><b>${label}</b><small>${description}</small></button>`).join('')
  const basics = `<div class="settings-panel ${activeSettingsTab === 'basics' ? 'active' : ''}" data-panel="basics">
    <div class="control-card"><div class="card-title"><span class="title-icon lavender">A1</span><div><h3>数字到哪里？</h3><p>口算、填空、竖式等的基础数字上限</p></div></div><fieldset><legend>数字范围</legend><div class="choice-row range-options">${limitPresets.map((n) => choice('limit', n, `${n} 以内`, !useCustomLimit && settings.limit === n)).join('')}${choice('limit', 'custom', '自定义', useCustomLimit)}</div><label class="custom-range">自定义上限（2～200）<input type="number" name="customLimit" min="2" max="200" step="1" value="${customLimit}" inputmode="numeric"></label></fieldset><p class="preset-hint">用于口算、填空、比较、填运算符、竖式、有余数除法和小数；口诀、时间、人民币、单位和分数使用各自专项范围。</p></div>
    <div class="control-card"><div class="card-title"><span class="title-icon mint">A2</span><div><h3>做什么运算？</h3><p>用于口算、填空和竖式</p></div></div><fieldset><legend>运算方式（可多选）</legend><div class="choice-row operations">${operationSymbols.map((operator) =>
      `<label class="choice op-choice"><input type="checkbox" name="operation" value="${operator}" ${settings.operations.includes(operator) ? 'checked' : ''}><span><b>${operator}</b>${operationNames[operator]}</span></label>`).join('')}</div></fieldset>
      ${settings.operations.includes('+') ? `<fieldset class="regrouping-field"><legend title="控制口算、填空、竖式里加法是否向十位进 1">加法进位</legend><div class="choice-row compact-choices">${additionRegroupingOptions.map(([mode, label, hint]) =>
        choice('additionRegrouping', mode, label, settings.additionRegrouping === mode, hint)).join('')}</div></fieldset>` : ''}
      ${settings.operations.includes('−') ? `<fieldset class="regrouping-field"><legend title="控制减法被减数个位不够减时是否向高位借 1">减法退位</legend><div class="choice-row compact-choices">${subtractionRegroupingOptions.map(([mode, label, hint]) =>
        choice('subtractionRegrouping', mode, label, settings.subtractionRegrouping === mode, hint)).join('')}</div></fieldset>` : ''}
      ${settings.operations.includes('+') || settings.operations.includes('−') ? '<p class="regrouping-hint">多数字题中的每一步都会遵守所选规则。</p>' : ''}
      <fieldset><legend>每道口算题几个数字？</legend><div class="choice-row">${([2, 3, 4] as OperandCount[]).map((n) => choice('operands', n, `${n} 个`, settings.operands === n)).join('')}</div></fieldset></div>
    ${settings.problemTypes.includes('multiplication') ? `<div class="control-card"><div class="card-title"><span class="title-icon yellow">A3</span><div><h3>九九乘法专项</h3><p>在上方勾选「九九口诀」后出现</p></div></div><fieldset><legend>选择要练的口诀段</legend><div class="choice-row table-options">${allMultiplicationTables.map((table) =>
      `<label class="choice"><input type="checkbox" name="multiplicationTable" value="${table}" ${settings.multiplicationTables.includes(table) ? 'checked' : ''}><span>${table} 的口诀</span></label>`).join('')}</div></fieldset><p class="preset-hint">口诀固定为 2～9，乘积不超过 81，不使用基础计算的数字上限。</p></div>` : ''}
  </div>`
  const print = `<div class="settings-panel ${activeSettingsTab === 'print' ? 'active' : ''}" data-panel="print">
    <div class="control-card"><div class="card-title"><span class="title-icon peach">D1</span><div><h3>今天练多少？</h3><p>每页始终排 50 题</p></div></div><fieldset><legend>每份题目数量</legend><div class="choice-row">${[50, 100].map((n) => choice('count', n, `${n} 题`, settings.count === n)).join('')}</div></fieldset><label class="custom-range">打印份数（每份题目不同）<input type="number" name="copies" min="1" max="10" step="1" value="${copies}" inputmode="numeric" ${settings.count === 100 ? 'disabled' : ''}></label>${settings.count === 100 ? '<p class="copies-hint">要打印多份不同试卷，请先选 50 题。</p>' : '<p class="copies-hint">每份 50 题，最多 10 份。</p>'}</div>
    <div class="control-card"><div class="card-title"><span class="title-icon yellow">D2</span><div><h3>挑一张喜欢的纸</h3><p>共八种整页底纹</p></div></div><fieldset><legend>卷面样式</legend><div class="style-grid">${paperStyles.map((style) =>
      `<label class="style-choice"><input type="radio" name="style" value="${style}" ${paperStyle === style ? 'checked' : ''}><span><b aria-hidden="true">${styleIcons[style]}</b>${styleLabels[style]}</span></label>`).join('')}</div></fieldset></div>
    <label class="answer-toggle"><input type="checkbox" name="answers" ${includeAnswers ? 'checked' : ''}><span><b>附上答案页</b><small>50 题多份时两份答案合印一张 A4；100 题每份一张。也可扫码核对</small></span></label>
  </div>`
  const panels = `${basics}${print}`.replace(/data-panel="(basics|print)"/g, (_, id: SettingsTab) =>
    `data-panel="${id}" id="panel-${id}" role="tabpanel" aria-labelledby="tab-${id}" ${activeSettingsTab === id ? '' : 'hidden'}`)
  return `${renderSettingsIntro(state)}${problemTypePicker(settings)}<nav class="settings-tabs" role="tablist" aria-label="设置分类">${tabs}</nav>${panels}`
}

export function renderSettingsControls(state: SettingsViewState): string {
  return `<div class="settings-panel-root">${renderAdvancedSettings(state)}</div>`
}