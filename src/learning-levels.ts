import { allMultiplicationTables, type AppSettings } from './advanced-generator'
import type { Operation } from './generator'

export type LevelId =
  | 'l01-10-inner'
  | 'l01-10-add-only'
  | 'l01-10-sub-only'
  | 'l02-no-carry-add'
  | 'l02-no-borrow-sub'
  | 'l02-with-carry-add'
  | 'l02-with-borrow-sub'
  | 'l02-mixed'
  | 'l03-100-inner'
  | 'l03-100-add-sub'
  | 'l03-100-multiply'
  | 'l03-100-divide'
  | 'l04-3digit'
  | 'l04-3digit-add'
  | 'l04-3digit-sub'
  | 'l05-3digit-mixed'
  | 'l05-3digit-3num'
  | 'l07-mix-mul-add'
  | 'l07-mix-div-add'
  | 'l07-mix-div-sub'
  | 'l06-table-multiply'
  | 'l06-table-divide'
  | 'l08-four-ops-mix'
  | 'l08-two-x-one'
  | 'l08-multi-x-one'
  | 'l09-two-div-one'
  | 'l09-multi-div-one'
  | 'l10-mult-2digit'
  | 'l10-div-2digit'

/** 与老师 10 步一一对应的主线关序号 */
export type LevelTier = 'main' | 'substep' | 'advance'

export interface TeacherStepMeta {
  step: number
  stageLabel: string
  title: string
  blurb: string
}

export interface LevelGroupMeta {
  id: string
  teacherStep: number
  stageLabel: string
  title: string
  blurb: string
}

export interface LearningLevel {
  id: LevelId
  order: number
  /** 老师第几步（1～10），与 stageLabel「第 N 关」一致 */
  teacherStep: number
  tier: LevelTier
  stageLabel: string
  /** 同一老师关下的连续小步（老师明确要求或第 10 关乘除两段） */
  group?: string
  stepIndex?: number
  title: string
  summary: string
  practiceHint: string
  clearCriteria: string[]
  suggestedMinutes: string
  settings: AppSettings
  defaultCopies: number
  useCustomLimit: boolean
  customLimit: number
}

const baseTables = [...allMultiplicationTables]

function levelSettings(partial: Partial<AppSettings> & Pick<AppSettings, 'count' | 'limit' | 'operations' | 'operands' | 'problemTypes'>): AppSettings {
  return {
    count: partial.count,
    limit: partial.limit,
    operations: partial.operations,
    operands: partial.operands,
    additionRegrouping: partial.additionRegrouping ?? 'any',
    subtractionRegrouping: partial.subtractionRegrouping ?? 'any',
    problemTypes: partial.problemTypes,
    multiplicationTables: partial.multiplicationTables ?? baseTables,
  }
}

export const teacherSteps: TeacherStepMeta[] = [
  {
    step: 1,
    stageLabel: '第 1 关',
    title: '10 以内',
    blurb: '10 以内加减口算，60 题约 2～3 分钟；想拆开练可展开「进阶」。',
  },
  {
    step: 2,
    stageLabel: '第 2 关',
    title: '20 以内加减',
    blurb: '不进位加 → 不退位减 → 进位加 → 退位减 → 混合；60 题约 3～4 分钟。',
  },
  {
    step: 3,
    stageLabel: '第 3 关',
    title: '100 以内',
    blurb: '100 以内四则口算，60 题约 5～6 分钟；需要时可展开下方「进阶」分运算练。',
  },
  {
    step: 4,
    stageLabel: '第 4 关',
    title: '三位数加减',
    blurb: '三位数加减口算；需要时可展开「进阶」只练加或只练减。',
  },
  {
    step: 5,
    stageLabel: '第 5 关',
    title: '三位数混合（脱式向）',
    blurb: '多步加减混合，步骤可写在草稿纸；可先展开「进阶」练三步算式。',
  },
  {
    step: 6,
    stageLabel: '第 6 关',
    title: '表内乘除',
    blurb: '先表内乘法，再表内除法（用口诀想除法）。',
  },
  {
    step: 7,
    stageLabel: '第 7 关',
    title: '乘加、除加、除减混合',
    blurb: '乘加、除加、除减混合，先乘除后加减；需要时可展开「进阶」分项练。',
  },
  {
    step: 8,
    stageLabel: '第 8 关',
    title: '一位数乘法',
    blurb: '两位数 × 一位数，再到多位数 × 一位数。',
  },
  {
    step: 9,
    stageLabel: '第 9 关',
    title: '一位数除法',
    blurb: '两位数 ÷ 一位数，再到多位数 ÷ 一位数（整除口算）。',
  },
  {
    step: 10,
    stageLabel: '第 10 关',
    title: '多位 ×/÷ 两位数',
    blurb: '多位数乘两位数（或三位），再到多位数除以两位数。',
  },
]

export const learningLevelGroups: Record<string, LevelGroupMeta> = {
  t02: {
    id: 't02',
    teacherStep: 2,
    stageLabel: '第 2 关',
    title: '20 以内加减',
    blurb: '请按 ①→⑤ 顺序小步晋级。',
  },
  t06: {
    id: 't06',
    teacherStep: 6,
    stageLabel: '第 6 关',
    title: '表内乘除',
    blurb: '先乘法口诀，再表内除法。',
  },
  t08: {
    id: 't08',
    teacherStep: 8,
    stageLabel: '第 8 关',
    title: '一位数乘法',
    blurb: '由易到难：两位数 × 一位数 → 多位数 × 一位数。',
  },
  t09: {
    id: 't09',
    teacherStep: 9,
    stageLabel: '第 9 关',
    title: '一位数除法',
    blurb: '由易到难：两位数 ÷ 一位数 → 多位数 ÷ 一位数。',
  },
  t10: {
    id: 't10',
    teacherStep: 10,
    stageLabel: '第 10 关',
    title: '多位 ×/÷ 两位数',
    blurb: '先练较复杂的乘法，再练两位数除法口算。',
  },
}

/** 旧深链仍可用 */
export const levelIdAliases: Record<string, LevelId> = {
  'l03-four-ops': 'l03-100-inner',
  'l03-add-sub': 'l03-100-inner',
  'l03-multiply': 'l03-100-multiply',
  'l03-divide': 'l03-100-divide',
  'l07-table-divide': 'l06-table-divide',
  'l07-two-x-one': 'l08-two-x-one',
  'l07-multi-x-one': 'l08-multi-x-one',
  'l08-two-div-one': 'l09-two-div-one',
  'l08-multi-div-one': 'l09-multi-div-one',
  'l11-mult-2digit': 'l10-mult-2digit',
  'l12-div-2digit': 'l10-div-2digit',
}

export const learningLevels: LearningLevel[] = [
  {
    id: 'l01-10-inner',
    order: 1,
    teacherStep: 1,
    tier: 'main',
    stageLabel: '第 1 关',
    title: '10 以内口算',
    summary: '两位数以内只含 10 及以下的加减',
    practiceHint: '每页 60 题 · 口算 · 2 个数字',
    clearCriteria: [
      '60 题约 2～3 分钟能写完',
      '正确率稳定，少粗心错误',
      '达标后可进入 20 以内分步练习',
    ],
    suggestedMinutes: '约 2～3 分钟 / 60 题',
    settings: levelSettings({
      count: 60,
      limit: 10,
      operations: ['+', '−'],
      operands: 2,
      additionRegrouping: 'any',
      subtractionRegrouping: 'any',
      problemTypes: ['calculation'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 10,
  },
  {
    id: 'l01-10-add-only',
    order: 2,
    teacherStep: 1,
    tier: 'advance',
    stageLabel: '第 1 关 · 进阶',
    title: '10 以内只练加法',
    summary: '与第 1 关同一范围，只出加法',
    practiceHint: '加法 · 2 个数字 · 每页 60 题',
    clearCriteria: ['加法稳了可回到主关或试减法进阶'],
    suggestedMinutes: '约 2～3 分钟 / 60 题',
    settings: levelSettings({
      count: 60,
      limit: 10,
      operations: ['+'],
      operands: 2,
      additionRegrouping: 'any',
      subtractionRegrouping: 'any',
      problemTypes: ['calculation'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 10,
  },
  {
    id: 'l01-10-sub-only',
    order: 3,
    teacherStep: 1,
    tier: 'advance',
    stageLabel: '第 1 关 · 进阶',
    title: '10 以内只练减法',
    summary: '与第 1 关同一范围，只出减法',
    practiceHint: '减法 · 2 个数字 · 每页 60 题',
    clearCriteria: ['减法稳了可回到主关'],
    suggestedMinutes: '约 2～3 分钟 / 60 题',
    settings: levelSettings({
      count: 60,
      limit: 10,
      operations: ['−'],
      operands: 2,
      additionRegrouping: 'any',
      subtractionRegrouping: 'any',
      problemTypes: ['calculation'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 10,
  },
  {
    id: 'l02-no-carry-add',
    order: 2,
    teacherStep: 2,
    tier: 'substep',
    group: 't02',
    stepIndex: 1,
    stageLabel: '第 2 关 · 步骤 1',
    title: '不进位加法',
    summary: '个位相加不满 10，逐步熟悉 20 以内加法',
    practiceHint: '仅加法 · 不进位 · 每页 60 题',
    clearCriteria: [
      '不进位加法做得又快又稳',
      '熟练后进入「不退位减法」',
    ],
    suggestedMinutes: '按自家节奏，稳了再晋级',
    settings: levelSettings({
      count: 60,
      limit: 20,
      operations: ['+'],
      operands: 2,
      additionRegrouping: 'without-carry',
      subtractionRegrouping: 'any',
      problemTypes: ['calculation'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 20,
  },
  {
    id: 'l02-no-borrow-sub',
    order: 3,
    teacherStep: 2,
    tier: 'substep',
    group: 't02',
    stepIndex: 2,
    stageLabel: '第 2 关 · 步骤 2',
    title: '不退位减法',
    summary: '每一位都够减，不用借位',
    practiceHint: '仅减法 · 不退位 · 每页 60 题',
    clearCriteria: [
      '不退位减法熟练',
      '熟练后进入「进位加法」',
    ],
    suggestedMinutes: '按自家节奏，稳了再晋级',
    settings: levelSettings({
      count: 60,
      limit: 20,
      operations: ['−'],
      operands: 2,
      additionRegrouping: 'any',
      subtractionRegrouping: 'without-borrow',
      problemTypes: ['calculation'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 20,
  },
  {
    id: 'l02-with-carry-add',
    order: 4,
    teacherStep: 2,
    tier: 'substep',
    group: 't02',
    stepIndex: 3,
    stageLabel: '第 2 关 · 步骤 3',
    title: '进位加法',
    summary: '个位满十向十位进 1',
    practiceHint: '仅加法 · 必须进位 · 每页 60 题',
    clearCriteria: [
      '进位加法过关',
      '熟练后进入「退位减法」',
    ],
    suggestedMinutes: '按自家节奏，稳了再晋级',
    settings: levelSettings({
      count: 60,
      limit: 20,
      operations: ['+'],
      operands: 2,
      additionRegrouping: 'with-carry',
      subtractionRegrouping: 'any',
      problemTypes: ['calculation'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 20,
  },
  {
    id: 'l02-with-borrow-sub',
    order: 5,
    teacherStep: 2,
    tier: 'substep',
    group: 't02',
    stepIndex: 4,
    stageLabel: '第 2 关 · 步骤 4',
    title: '退位减法',
    summary: '个位不够减时向高位借 1',
    practiceHint: '仅减法 · 必须退位 · 每页 60 题',
    clearCriteria: [
      '退位减法过关',
      '熟练后进入「加减混合」',
    ],
    suggestedMinutes: '按自家节奏，稳了再晋级',
    settings: levelSettings({
      count: 60,
      limit: 20,
      operations: ['−'],
      operands: 2,
      additionRegrouping: 'any',
      subtractionRegrouping: 'with-borrow',
      problemTypes: ['calculation'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 20,
  },
  {
    id: 'l02-mixed',
    order: 6,
    teacherStep: 2,
    tier: 'substep',
    group: 't02',
    stepIndex: 5,
    stageLabel: '第 2 关 · 步骤 5',
    title: '加减混合',
    summary: '进退位随机混合，巩固 20 以内',
    practiceHint: '加减混合 · 进退位随机 · 每页 60 题',
    clearCriteria: [
      '60 题约 3～4 分钟',
      '正确率稳定',
      '达标后可进入 100 以内',
    ],
    suggestedMinutes: '约 3～4 分钟 / 60 题',
    settings: levelSettings({
      count: 60,
      limit: 20,
      operations: ['+', '−'],
      operands: 2,
      additionRegrouping: 'any',
      subtractionRegrouping: 'any',
      problemTypes: ['calculation'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 20,
  },
  {
    id: 'l03-100-inner',
    order: 7,
    teacherStep: 3,
    tier: 'main',
    stageLabel: '第 3 关',
    title: '100 以内口算',
    summary: '加减乘除四则在 100 以内，2 个数字',
    practiceHint: '四则 · 2 个数字 · 每页 60 题',
    clearCriteria: [
      '60 题约 5～6 分钟能写完',
      '正确率稳定',
      '达标后可练三位数',
    ],
    suggestedMinutes: '约 5～6 分钟 / 60 题',
    settings: levelSettings({
      count: 60,
      limit: 100,
      operations: ['+', '−', '×', '÷'],
      operands: 2,
      problemTypes: ['calculation'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 100,
  },
  {
    id: 'l03-100-add-sub',
    order: 8,
    teacherStep: 3,
    tier: 'advance',
    stageLabel: '第 3 关 · 进阶',
    title: '100 以内只练加减',
    summary: '与第 3 关同一范围，只出加减',
    practiceHint: '加减 · 2 个数字 · 每页 60 题',
    clearCriteria: ['加减稳定后可回到「四则主关」或练乘除进阶'],
    suggestedMinutes: '约 5～6 分钟 / 60 题',
    settings: levelSettings({
      count: 60,
      limit: 100,
      operations: ['+', '−'],
      operands: 2,
      problemTypes: ['calculation'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 100,
  },
  {
    id: 'l03-100-multiply',
    order: 9,
    teacherStep: 3,
    tier: 'advance',
    stageLabel: '第 3 关 · 进阶',
    title: '100 以内只练乘法',
    summary: '与第 3 关同一范围，只出乘法',
    practiceHint: '乘法 · 2 个数字 · 每页 60 题',
    clearCriteria: ['乘法稳定后可回到「四则主关」'],
    suggestedMinutes: '约 5～6 分钟 / 60 题',
    settings: levelSettings({
      count: 60,
      limit: 100,
      operations: ['×'],
      operands: 2,
      problemTypes: ['calculation'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 100,
  },
  {
    id: 'l03-100-divide',
    order: 10,
    teacherStep: 3,
    tier: 'advance',
    stageLabel: '第 3 关 · 进阶',
    title: '100 以内只练除法',
    summary: '与第 3 关同一范围，整除口算',
    practiceHint: '除法 · 2 个数字 · 每页 60 题',
    clearCriteria: ['除法稳定后可回到「四则主关」'],
    suggestedMinutes: '约 5～6 分钟 / 60 题',
    settings: levelSettings({
      count: 60,
      limit: 100,
      operations: ['÷'],
      operands: 2,
      problemTypes: ['calculation'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 100,
  },
  {
    id: 'l04-3digit',
    order: 11,
    teacherStep: 4,
    tier: 'main',
    stageLabel: '第 4 关',
    title: '三位数加减',
    summary: '三位数加减口算，数字主要在 100～400',
    practiceHint: '加减 · 2 个数字 · 每页 60 题',
    clearCriteria: [
      '速度与正确率都能接受',
      '再进入多步混合（脱式向）',
    ],
    suggestedMinutes: '约 5～6 分钟 / 60 题',
    settings: levelSettings({
      count: 60,
      limit: 400,
      operations: ['+', '−'],
      operands: 2,
      problemTypes: ['calculation'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 400,
  },
  {
    id: 'l04-3digit-add',
    order: 12,
    teacherStep: 4,
    tier: 'advance',
    stageLabel: '第 4 关 · 进阶',
    title: '三位数只练加法',
    summary: '与第 4 关同一范围，只出加法',
    practiceHint: '加法 · 2 个数字 · 每页 60 题',
    clearCriteria: ['加法稳了可回到主关或试减法进阶'],
    suggestedMinutes: '约 5～6 分钟 / 60 题',
    settings: levelSettings({
      count: 60,
      limit: 400,
      operations: ['+'],
      operands: 2,
      problemTypes: ['calculation'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 400,
  },
  {
    id: 'l04-3digit-sub',
    order: 13,
    teacherStep: 4,
    tier: 'advance',
    stageLabel: '第 4 关 · 进阶',
    title: '三位数只练减法',
    summary: '与第 4 关同一范围，只出减法',
    practiceHint: '减法 · 2 个数字 · 每页 60 题',
    clearCriteria: ['减法稳了可回到主关'],
    suggestedMinutes: '约 5～6 分钟 / 60 题',
    settings: levelSettings({
      count: 60,
      limit: 400,
      operations: ['−'],
      operands: 2,
      problemTypes: ['calculation'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 400,
  },
  {
    id: 'l05-3digit-mixed',
    order: 12,
    teacherStep: 5,
    tier: 'main',
    stageLabel: '第 5 关',
    title: '加减混合与脱式',
    summary: '三位数加减混合运算，步骤可写在草稿纸（脱式向）',
    practiceHint: '多数字口算 · 每页 60 题 · 步骤另纸书写',
    clearCriteria: [
      '多步计算顺序正确',
      '约 5～6 分钟完成 60 题',
      '达标后进入第 6 关（表内乘除）',
    ],
    suggestedMinutes: '约 5～6 分钟 / 60 题',
    settings: levelSettings({
      count: 60,
      limit: 400,
      operations: ['+', '−'],
      operands: 4,
      problemTypes: ['calculation'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 400,
  },
  {
    id: 'l05-3digit-3num',
    order: 15,
    teacherStep: 5,
    tier: 'advance',
    stageLabel: '第 5 关 · 进阶',
    title: '三步加减混合',
    summary: '与第 5 关同范围，先用 3 个数字练顺序',
    practiceHint: '加减 · 3 个数字 · 每页 60 题',
    clearCriteria: ['三步混合顺了再回主关练四步'],
    suggestedMinutes: '约 5～6 分钟 / 60 题',
    settings: levelSettings({
      count: 60,
      limit: 400,
      operations: ['+', '−'],
      operands: 3,
      problemTypes: ['calculation'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 400,
  },
  {
    id: 'l06-table-multiply',
    order: 13,
    teacherStep: 6,
    tier: 'substep',
    group: 't06',
    stepIndex: 1,
    stageLabel: '第 6 关 · 步骤 1',
    title: '表内乘法',
    summary: '九九乘法口诀与缺项（不出除法算式）',
    practiceHint: '仅「九九口诀」题型 · 每页 60 题',
    clearCriteria: [
      '乘法口诀熟练',
      '连续 2～3 天少错题再练除法',
    ],
    suggestedMinutes: '按自家节奏',
    settings: levelSettings({
      count: 60,
      limit: 20,
      operations: ['×'],
      operands: 2,
      problemTypes: ['multiplication'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 20,
  },
  {
    id: 'l06-table-divide',
    order: 14,
    teacherStep: 6,
    tier: 'substep',
    group: 't06',
    stepIndex: 2,
    stageLabel: '第 6 关 · 步骤 2',
    title: '表内除法',
    summary: '用乘法口诀想除法，如 6 × 8 = 48 则 48 ÷ 6 = 8',
    practiceHint: '仅「九九口诀」题型 · 每页 60 题',
    clearCriteria: [
      '表内除法熟练',
      '达标后进入第 7 关（四则混合）',
    ],
    suggestedMinutes: '按自家节奏',
    settings: levelSettings({
      count: 60,
      limit: 20,
      operations: ['÷'],
      operands: 2,
      problemTypes: ['multiplication'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 20,
  },
  {
    id: 'l08-four-ops-mix',
    order: 15,
    teacherStep: 7,
    tier: 'main',
    stageLabel: '第 7 关',
    title: '乘加、除加、除减混合',
    summary: '口诀熟练后：先乘除后加减，多数字混合',
    practiceHint: '四则 · 3 个数字 · 100 以内 · 每页 60 题',
    clearCriteria: [
      '混合运算顺序正确',
      '达标后进入第 8 关（一位数乘法）',
    ],
    suggestedMinutes: '按自家节奏',
    settings: levelSettings({
      count: 60,
      limit: 100,
      operations: ['+', '−', '×', '÷'],
      operands: 3,
      problemTypes: ['calculation'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 100,
  },
  {
    id: 'l07-mix-mul-add',
    order: 16,
    teacherStep: 7,
    tier: 'advance',
    stageLabel: '第 7 关 · 进阶',
    title: '乘加混合',
    summary: '与第 7 关同范围，只含乘法和加法',
    practiceHint: '乘加 · 3 个数字 · 100 以内 · 每页 60 题',
    clearCriteria: ['乘加顺序正确后可回主关或练其他进阶'],
    suggestedMinutes: '按自家节奏',
    settings: levelSettings({
      count: 60,
      limit: 100,
      operations: ['+', '×'],
      operands: 3,
      problemTypes: ['calculation'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 100,
  },
  {
    id: 'l07-mix-div-add',
    order: 17,
    teacherStep: 7,
    tier: 'advance',
    stageLabel: '第 7 关 · 进阶',
    title: '除加混合',
    summary: '与第 7 关同范围，只含除法和加法',
    practiceHint: '除加 · 3 个数字 · 100 以内 · 每页 60 题',
    clearCriteria: ['除加顺序正确后可回主关'],
    suggestedMinutes: '按自家节奏',
    settings: levelSettings({
      count: 60,
      limit: 100,
      operations: ['+', '÷'],
      operands: 3,
      problemTypes: ['calculation'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 100,
  },
  {
    id: 'l07-mix-div-sub',
    order: 18,
    teacherStep: 7,
    tier: 'advance',
    stageLabel: '第 7 关 · 进阶',
    title: '除减混合',
    summary: '与第 7 关同范围，只含除法和减法',
    practiceHint: '除减 · 3 个数字 · 100 以内 · 每页 60 题',
    clearCriteria: ['除减顺序正确后可回主关'],
    suggestedMinutes: '按自家节奏',
    settings: levelSettings({
      count: 60,
      limit: 100,
      operations: ['−', '÷'],
      operands: 3,
      problemTypes: ['calculation'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 100,
  },
  {
    id: 'l08-two-x-one',
    order: 16,
    teacherStep: 8,
    tier: 'substep',
    group: 't08',
    stepIndex: 1,
    stageLabel: '第 8 关 · 步骤 1',
    title: '两位数 × 一位数',
    summary: '从两位数乘一位数练起，可草稿列竖式',
    practiceHint: '口算 · 乘法 · 99 以内 · 每页 60 题',
    clearCriteria: [
      '两位数乘一位数熟练',
      '再练多位数 × 一位数',
    ],
    suggestedMinutes: '按自家节奏',
    settings: levelSettings({
      count: 60,
      limit: 99,
      operations: ['×'],
      operands: 2,
      problemTypes: ['calculation'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 99,
  },
  {
    id: 'l08-multi-x-one',
    order: 17,
    teacherStep: 8,
    tier: 'substep',
    group: 't08',
    stepIndex: 2,
    stageLabel: '第 8 关 · 步骤 2',
    title: '多位数 × 一位数',
    summary: '扩大到三位数等，一位数乘数',
    practiceHint: '口算 · 乘法 · 200 以内 · 每页 60 题',
    clearCriteria: [
      '多位数乘一位数口算稳定',
      '达标后进入第 9 关（一位数除法）',
    ],
    suggestedMinutes: '按自家节奏',
    settings: levelSettings({
      count: 60,
      limit: 200,
      operations: ['×'],
      operands: 2,
      problemTypes: ['calculation'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 200,
  },
  {
    id: 'l09-two-div-one',
    order: 18,
    teacherStep: 9,
    tier: 'substep',
    group: 't09',
    stepIndex: 1,
    stageLabel: '第 9 关 · 步骤 1',
    title: '两位数 ÷ 一位数',
    summary: '整除口算，从两位数除以一位数练起',
    practiceHint: '口算 · 除法 · 99 以内 · 每页 60 题',
    clearCriteria: [
      '两位数除以一位数熟练',
      '再练多位数 ÷ 一位数',
    ],
    suggestedMinutes: '按自家节奏',
    settings: levelSettings({
      count: 60,
      limit: 99,
      operations: ['÷'],
      operands: 2,
      problemTypes: ['calculation'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 99,
  },
  {
    id: 'l09-multi-div-one',
    order: 19,
    teacherStep: 9,
    tier: 'substep',
    group: 't09',
    stepIndex: 2,
    stageLabel: '第 9 关 · 步骤 2',
    title: '多位数 ÷ 一位数',
    summary: '整除口算，被除数可到三位数',
    practiceHint: '口算 · 除法 · 200 以内 · 每页 60 题',
    clearCriteria: [
      '多位数除以一位数口算稳定',
      '达标后进入第 10 关',
    ],
    suggestedMinutes: '按自家节奏',
    settings: levelSettings({
      count: 60,
      limit: 200,
      operations: ['÷'],
      operands: 2,
      problemTypes: ['calculation'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 200,
  },
  {
    id: 'l10-mult-2digit',
    order: 20,
    teacherStep: 10,
    tier: 'substep',
    group: 't10',
    stepIndex: 1,
    stageLabel: '第 10 关 · 步骤 1',
    title: '多位数 × 两位数（或三位）',
    summary: '简单的一位数乘除口算扎实后，练多位乘两位/三位',
    practiceHint: '口算 · 乘法 · 200 以内 · 每页 60 题',
    clearCriteria: [
      '较复杂乘法能做对',
      '熟练后进入「多位数 ÷ 两位数」',
    ],
    suggestedMinutes: '按自家节奏',
    settings: levelSettings({
      count: 60,
      limit: 200,
      operations: ['×'],
      operands: 2,
      problemTypes: ['calculation'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 200,
  },
  {
    id: 'l10-div-2digit',
    order: 21,
    teacherStep: 10,
    tier: 'substep',
    group: 't10',
    stepIndex: 2,
    stageLabel: '第 10 关 · 步骤 2',
    title: '多位数 ÷ 两位数',
    summary: '整除口算进阶，按课本进度',
    practiceHint: '口算 · 除法 · 200 以内 · 每页 60 题',
    clearCriteria: [
      '除法口算稳定正确',
      '整数口算线完成，可接小数分数专项',
    ],
    suggestedMinutes: '按自家节奏',
    settings: levelSettings({
      count: 60,
      limit: 200,
      operations: ['÷'],
      operands: 2,
      problemTypes: ['calculation'],
    }),
    defaultCopies: 1,
    useCustomLimit: false,
    customLimit: 200,
  },
]

const levelById = new Map(learningLevels.map((level) => [level.id, level]))

export function normalizeLevelId(id: string | null | undefined): LevelId | undefined {
  if (!id) return undefined
  const resolved = (levelIdAliases[id] ?? id) as LevelId
  return levelById.has(resolved) ? resolved : undefined
}

export function getLearningLevel(id: string | null | undefined): LearningLevel | undefined {
  const resolved = normalizeLevelId(id)
  if (!resolved) return undefined
  return levelById.get(resolved)
}

/** 打印卷面标题：标明当前闯关关卡 */
export function levelWorksheetTitle(level: LearningLevel): string {
  return `计算闯关 · ${level.stageLabel} · ${level.title}`
}

export function isLevelId(id: string): id is LevelId {
  return normalizeLevelId(id) !== undefined
}

export interface AppliedLevel {
  settings: AppSettings
  copies: number
  useCustomLimit: boolean
  customLimit: number
}

export function applyLearningLevel(id: LevelId): AppliedLevel {
  const level = levelById.get(id)
  if (!level) throw new Error('关卡不存在。')
  return {
    settings: { ...level.settings, multiplicationTables: [...level.settings.multiplicationTables] },
    copies: level.defaultCopies,
    useCustomLimit: level.useCustomLimit,
    customLimit: level.customLimit,
  }
}

function sameOperations(a: Operation[], b: Operation[]): boolean {
  if (a.length !== b.length) return false
  const sortedA = [...a].sort().join()
  const sortedB = [...b].sort().join()
  return sortedA === sortedB
}

function sameProblemTypes(a: AppSettings['problemTypes'], b: AppSettings['problemTypes']): boolean {
  if (a.length !== b.length) return false
  const sortedA = [...a].sort().join()
  const sortedB = [...b].sort().join()
  return sortedA === sortedB
}

/** Returns false when key generator fields diverge from the level preset. */
export function settingsStillMatchLevel(
  current: AppSettings,
  level: LearningLevel,
  useCustomLimit: boolean,
  customLimit: number,
): boolean {
  const limit = useCustomLimit ? customLimit : current.limit
  if (limit !== level.settings.limit) return false
  if (current.count !== level.settings.count) return false
  if (current.operands !== level.settings.operands) return false
  if (current.additionRegrouping !== level.settings.additionRegrouping) return false
  if (current.subtractionRegrouping !== level.settings.subtractionRegrouping) return false
  if (!sameOperations(current.operations, level.settings.operations)) return false
  if (!sameProblemTypes(current.problemTypes, level.settings.problemTypes)) return false
  return true
}