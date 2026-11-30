import type {
  AdditionRegrouping,
  Operation,
  ProblemType,
  SubtractionRegrouping,
} from './generator'

export type PaperStyle =
  | 'plain' | 'squares' | 'large-squares' | 'lines' | 'double-lines' | 'dots' | 'tianzi' | 'mi'
export type SettingsTab = 'basics' | 'print'

export const styleLabels: Record<PaperStyle, string> = {
  plain: '清爽白纸', squares: '数学方格', 'large-squares': '大方格',
  lines: '整齐横线', 'double-lines': '双线本',
  dots: '点点阵列', tianzi: '田字格纸', mi: '米字格',
}
export const styleIcons: Record<PaperStyle, string> = {
  plain: '◻', squares: '▦', 'large-squares': '▣', lines: '☷',
  'double-lines': '═', dots: '⠿', tianzi: '田', mi: '米',
}
export const operationNames: Record<Operation, string> = {
  '+': '加法', '−': '减法', '×': '乘法', '÷': '除法',
}
export const operationSymbols: Operation[] = ['+', '−', '×', '÷']
export const paperStyles: PaperStyle[] = [
  'plain', 'squares', 'large-squares', 'lines', 'double-lines', 'dots', 'tianzi', 'mi',
]
export const additionRegroupingOptions: Array<[AdditionRegrouping, string]> = [
  ['any', '随机'], ['without-carry', '不进位'], ['with-carry', '必须进位'],
]
export const subtractionRegroupingOptions: Array<[SubtractionRegrouping, string]> = [
  ['any', '随机'], ['without-borrow', '不退位'], ['with-borrow', '必须退位'],
]
export const problemTypeSymbols: Record<ProblemType, string> = {
  calculation: '＝', missing: '□', comparison: '＞', operator: '○', multiplication: '×',
  vertical: '↕', time: '◷', money: '¥', unit: '↔', fraction: '½', decimal: '.1', remainder: '…',
}
export const settingsTabs: Array<[SettingsTab, string, string]> = [
  ['basics', '基础计算', '范围与运算'],
  ['print', '打印设置', '题量、纸张、答案'],
]
export const limitPresets = [5, 10, 20, 50, 100, 200]
