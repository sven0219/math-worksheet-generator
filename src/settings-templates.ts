import { problemTypeOptions, type AppSettings } from './advanced-generator'
import { isPureVertical } from './app-settings'
import type { OperandCount } from './generator'
import { answerCopiesPerPage, questionsPerPage } from './print-templates'
import {
  additionRegroupingOptions,
  limitPresets,
  operationNames,
  operationSymbols,
  problemTypeSymbols,
  subtractionRegroupingOptions,
} from './ui-constants'

const displayedProblemTypeOptions = problemTypeOptions.filter(([type]) =>
  type !== 'vertical-calculation' && type !== 'vertical')
let insertIndex = displayedProblemTypeOptions.findIndex(([type]) => type === 'missing') + 1
for (const type of ['vertical-calculation', 'vertical'] as const) {
  const option = problemTypeOptions.find(([candidate]) => candidate === type)
  if (option) displayedProblemTypeOptions.splice(insertIndex++, 0, option)
}

export interface SettingsViewState {
  settings: AppSettings
  customLimit: number
  useCustomLimit: boolean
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

export function problemTypePicker(settings: AppSettings): string {
  return `<div class="selection-summary"><div class="selection-summary-title"><b>已选题型</b><span>${settings.problemTypes.length} 种 · ${settings.count} 题</span></div><div class="selected-types" role="group" aria-label="选择题型">${displayedProblemTypeOptions.map(([type, label]) => {
    const selected = settings.problemTypes.includes(type)
    return `<button type="button" class="${selected ? 'selected' : ''}" data-toggle-type="${type}" aria-pressed="${selected}"><span class="selected-type-icon" aria-hidden="true">${problemTypeSymbols[type]}</span><span>${label}</span><span class="selected-type-state" aria-hidden="true">${selected ? '✓' : '＋'}</span></button>`
  }).join('')}</div><p>可多选，选中的题型会尽量均匀混合组卷。选「九九口诀」时固定 2～9 全表。</p></div>`
}

function renderAdvancedSettings(state: SettingsViewState): string {
  const { settings, customLimit, useCustomLimit, includeAnswers, copies } = state
  const verticalOnly = isPureVertical(settings.problemTypes)
  const pageCountOptions = verticalOnly ? '' : `<fieldset><legend>每页题量</legend><div class="choice-row compact-choices">${([50, 60] as const).map((n) =>
    choice('count', n, `每页 ${n} 题`, questionsPerPage(settings.count) === n)).join('')}</div></fieldset>`
  const pageCountHint = verticalOnly ? '纯竖式固定每页 50 题' : `每页 ${questionsPerPage(settings.count)} 题排版`
  const answerHint = answerCopiesPerPage(settings.count) === 2
    ? '多份打印时两份答案合印一张 A4，省纸。也可扫码核对'
    : '每份答案单独打印一张 A4，也可扫码核对'
  const basics = `
    <div class="control-card"><div class="card-title"><span class="title-icon lavender">A1</span><div><h3>数字到哪里？</h3><p>口算、填空、竖式计算和竖式填空的基础数字上限</p></div></div><fieldset><legend>数字范围</legend><div class="choice-row range-options">${limitPresets.map((n) => choice('limit', n, `${n} 以内`, !useCustomLimit && settings.limit === n)).join('')}${choice('limit', 'custom', '自定义', useCustomLimit)}</div><label class="custom-range">自定义上限（2～999）<input type="number" name="customLimit" min="2" max="999" step="1" value="${customLimit}" inputmode="numeric"></label></fieldset><p class="preset-hint">用于口算、填空、比较、填运算符、竖式计算、竖式填空、有余数除法和小数；口诀、时间、人民币、单位和分数使用各自专项范围。勾选「九九口诀」时默认 2～9 全表，无需再选口诀段。</p></div>
    <div class="control-card"><div class="card-title"><span class="title-icon mint">A2</span><div><h3>做什么运算？</h3><p>用于口算、填空和两种竖式</p></div></div><fieldset><legend>运算方式（可多选）</legend><div class="choice-row operations">${operationSymbols.map((operator) =>
      `<label class="choice op-choice"><input type="checkbox" name="operation" value="${operator}" ${settings.operations.includes(operator) ? 'checked' : ''}><span><b>${operator}</b>${operationNames[operator]}</span></label>`).join('')}</div></fieldset>
      ${settings.operations.includes('+') ? `<fieldset class="regrouping-field"><legend title="控制口算、填空、竖式计算和竖式填空里加法是否向十位进 1">加法进位</legend><div class="choice-row compact-choices">${additionRegroupingOptions.map(([mode, label, hint]) =>
        choice('additionRegrouping', mode, label, settings.additionRegrouping === mode, hint)).join('')}</div></fieldset>` : ''}
      ${settings.operations.includes('−') ? `<fieldset class="regrouping-field"><legend title="控制减法被减数个位不够减时是否向高位借 1">减法退位</legend><div class="choice-row compact-choices">${subtractionRegroupingOptions.map(([mode, label, hint]) =>
        choice('subtractionRegrouping', mode, label, settings.subtractionRegrouping === mode, hint)).join('')}</div></fieldset>` : ''}
      ${settings.operations.includes('+') || settings.operations.includes('−') ? '<p class="regrouping-hint">多数字题中的每一步都会遵守所选规则。</p>' : ''}
      <fieldset><legend>每道口算题几个数字？</legend><div class="choice-row">${([2, 3, 4] as OperandCount[]).map((n) => choice('operands', n, `${n} 个`, settings.operands === n)).join('')}</div></fieldset></div>
    <div class="control-card"><div class="card-title"><span class="title-icon peach">D1</span><div><h3>打印几份？</h3><p>每份 1 张 A4，题目互不相同</p></div></div>${pageCountOptions}<label class="custom-range">打印份数<input type="number" name="copies" min="1" max="10" step="1" value="${copies}" inputmode="numeric"></label><p class="copies-hint">${pageCountHint}，最多 10 份。</p></div>
    <label class="answer-toggle"><input type="checkbox" name="answers" ${includeAnswers ? 'checked' : ''}><span><b>附上答案页</b><small>${answerHint}</small></span></label>`
  return `${problemTypePicker(settings)}<div class="settings-panel active" role="region" aria-label="出题与打印设置">${basics}</div>`
}

export function renderSettingsControls(state: SettingsViewState): string {
  return `<div class="settings-panel-root">${renderAdvancedSettings(state)}</div>`
}