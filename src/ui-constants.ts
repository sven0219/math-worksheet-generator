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
export const additionRegroupingOptions: Array<[AdditionRegrouping, string, string]> = [
  ['any', '随机', '每一步加法既可出进位，也可出不进位，题型更混合。'],
  ['without-carry', '不进位', '个位相加不满 10，不向十位进 1；多数字算式里每一步加法都不进位。例：23+5、12+6。'],
  ['with-carry', '必须进位', '个位相加满 10 或更多，必须向十位进 1；多数字算式里每一步加法都要进位。例：38+7、46+9。'],
]
export const subtractionRegroupingOptions: Array<[SubtractionRegrouping, string, string]> = [
  ['any', '随机', '每一步减法既可退位也可不退位，题型更混合。'],
  ['without-borrow', '不退位', '被减数每一位都够减，不用向高位借 1；多数字算式里每一步减法都不退位。例：45−12、67−23。'],
  ['with-borrow', '必须退位', '至少有个位不够减，需要向高位借 1；多数字算式里每一步减法都要退位。例：52−17、63−28。'],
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
