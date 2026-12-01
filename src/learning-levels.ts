import { allMultiplicationTables, type AppSettings } from './advanced-generator'
import type { Operation } from './generator'

export type LevelId =
  | 'l01-10-inner'
  | 'l02-no-carry-add'
  | 'l02-no-borrow-sub'
  | 'l02-with-carry-add'
  | 'l02-with-borrow-sub'
  | 'l02-mixed'
  | 'l03-add-sub'
  | 'l03-multiply'
  | 'l03-divide'
  | 'l03-four-ops'
  | 'l03-100-inner'
  | 'l04-3digit'
  | 'l05-3digit-mixed'
  | 'l06-table-multiply'
  | 'l07-table-divide'
  | 'l08-four-ops-mix'
  | 'l09-mult-vertical'
  | 'l10-div-vertical'
  | 'l11-mult-2digit'
  | 'l12-div-2digit'

export interface LevelGroupMeta {
  id: string
  stageLabel: string
  title: string
  blurb: string
}

export interface LearningLevel {
  id: LevelId
  order: number
  stageLabel: string
  /** 同一关下的分步（如第 2 关五步） */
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

export const learningLevelGroups: Record<string, LevelGroupMeta> = {
  l02: {
    id: 'l02',
    stageLabel: '第 2 关',
    title: '20 以内加减',
    blurb: '请按 ① → ⑤ 顺序练，每步熟练再点下一步；五步都稳了再进第 3 关。',
  },
  l03: {
    id: 'l03',
    stageLabel: '第 3 关',
    title: '100 以内口算',
    blurb: '对应老师第 3 步，细分为 ④ 小步：加减 → 乘 → 除 → 四则；稳了再进第 4 关。',
  },
  l06: {
    id: 'l06',
    stageLabel: '第 5 关',
    title: '表内乘除',
    blurb: '对应老师第 5 步（乘法口诀）；② 为口诀除法，再进第 6 关混合。',
  },
  l09: {
    id: 'l09',
    stageLabel: '第 8～10 关',
    title: '乘除进阶',
    blurb: '对应老师第 8～10 步：一位数乘/除 → 多位乘/除两位数；按 ① → ④ 顺序练。',
  },
}

/** 旧深链仍可用 */
export const levelIdAliases: Record<string, LevelId> = {
  'l03-100-inner': 'l03-four-ops',
}

export const learningLevels: LearningLevel[] = [
  {
    id: 'l01-10-inner',
    order: 1,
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
    id: 'l02-no-carry-add',
    order: 2,
    group: 'l02',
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
    group: 'l02',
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
    group: 'l02',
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
    group: 'l02',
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
    group: 'l02',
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
    id: 'l03-add-sub',
    order: 7,
    group: 'l03',
    stepIndex: 1,
    stageLabel: '第 3 关 · 步骤 1',
    title: '100 以内加减',
    summary: '两位数加减，巩固进位与退位',
    practiceHint: '加减 · 2 个数字 · 每页 60 题',
    clearCriteria: [
      '100 以内加减熟练',
      '再练 100 以内乘法',
    ],
    suggestedMinutes: '按自家节奏',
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
    id: 'l03-multiply',
    order: 8,
    group: 'l03',
    stepIndex: 2,
    stageLabel: '第 3 关 · 步骤 2',
    title: '100 以内乘法',
    summary: '整十、整百与表内乘法组合',
    practiceHint: '乘法 · 2 个数字 · 每页 60 题',
    clearCriteria: [
      '乘法口算稳定',
      '再练 100 以内除法',
    ],
    suggestedMinutes: '按自家节奏',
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
    id: 'l03-divide',
    order: 9,
    group: 'l03',
    stepIndex: 3,
    stageLabel: '第 3 关 · 步骤 3',
    title: '100 以内除法',
    summary: '整除口算，商与余数均在范围内',
    practiceHint: '除法 · 2 个数字 · 每页 60 题',
    clearCriteria: [
      '除法口算熟练',
      '再练四则混合',
    ],
    suggestedMinutes: '按自家节奏',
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
    id: 'l03-four-ops',
    order: 10,
    group: 'l03',
    stepIndex: 4,
    stageLabel: '第 3 关 · 步骤 4',
    title: '四则混合',
    summary: '加减乘除四则，2 个数字',
    practiceHint: '四则 · 2 个数字 · 每页 60 题',
    clearCriteria: [
      '60 题约 5～6 分钟',
      '计算正确率稳定',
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
    id: 'l04-3digit',
    order: 11,
    stageLabel: '第 4 关',
    title: '三位数加减',
    summary: '三位数为主，数字多在 100～400（也含复习小题）',
    practiceHint: '加减 · 2 个数字 · 每页 50 题',
    clearCriteria: [
      '速度与正确率都能接受',
      '再进入多步混合（脱式向）',
    ],
    suggestedMinutes: '约 5～6 分钟 / 50 题',
    settings: levelSettings({
      count: 50,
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
    id: 'l05-3digit-mixed',
    order: 12,
    stageLabel: '第 5 关',
    title: '三位数加减混合',
    summary: '3～4 个数连加连减，可按步骤写在草稿纸',
    practiceHint: '多数字口算 · 每页 50 题 · 步骤另纸书写',
    clearCriteria: [
      '多步计算顺序正确',
      '约 5～6 分钟完成 50 题',
      '达标后可练九九口诀',
    ],
    suggestedMinutes: '约 5～6 分钟 / 50 题',
    settings: levelSettings({
      count: 50,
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
    id: 'l06-table-multiply',
    order: 13,
    group: 'l06',
    stepIndex: 1,
    stageLabel: '第 5 关 · 步骤 1',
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
    id: 'l07-table-divide',
    order: 14,
    group: 'l06',
    stepIndex: 2,
    stageLabel: '第 5 关 · 步骤 2',
    title: '表内除法',
    summary: '用乘法口诀想除法，如 6 × 8 = 48 则 48 ÷ 6 = 8',
    practiceHint: '仅「九九口诀」题型 · 每页 60 题',
    clearCriteria: [
      '表内除法熟练',
      '可进入四则混合',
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
    stageLabel: '第 6 关',
    title: '乘加除加减混合',
    summary: '先乘除后加减，3～4 个数混合',
    practiceHint: '四则 · 3 个数字 · 100 以内 · 每页 50 题',
    clearCriteria: [
      '混合运算顺序正确',
      '无误后再练一位数乘除多位数',
    ],
    suggestedMinutes: '按自家节奏',
    settings: levelSettings({
      count: 50,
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
    id: 'l09-mult-vertical',
    order: 16,
    group: 'l09',
    stepIndex: 1,
    stageLabel: '第 8 关 · 步骤 1',
    title: '一位数 × 多位数',
    summary: '两位数起，练一位数乘多位数口算（书写可另纸列竖式）',
    practiceHint: '口算 · 仅乘法 · 200 以内 · 每页 50 题',
    clearCriteria: [
      '一位数乘多位数又快又准',
      '熟练后练多位数 ÷ 一位数',
    ],
    suggestedMinutes: '按自家节奏',
    settings: levelSettings({
      count: 50,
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
    id: 'l10-div-vertical',
    order: 17,
    group: 'l09',
    stepIndex: 2,
    stageLabel: '第 9 关 · 步骤 1',
    title: '多位数 ÷ 一位数',
    summary: '整除口算，从两位、三位数除以一位数练起',
    practiceHint: '口算 · 仅除法 · 200 以内 · 每页 50 题',
    clearCriteria: [
      '一位数除法口算熟练',
      '简单题能心算后再进阶',
    ],
    suggestedMinutes: '按自家节奏',
    settings: levelSettings({
      count: 50,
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
    id: 'l11-mult-2digit',
    order: 18,
    group: 'l09',
    stepIndex: 3,
    stageLabel: '第 10 关 · 步骤 1',
    title: '多位数 × 两位数',
    summary: '口算或草稿列竖式，按课本难度练习',
    practiceHint: '口算 · 仅乘法 · 200 以内 · 每页 50 题',
    clearCriteria: [
      '较复杂乘法能做对',
      '再练多位数 ÷ 两位数',
    ],
    suggestedMinutes: '按自家节奏',
    settings: levelSettings({
      count: 50,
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
    id: 'l12-div-2digit',
    order: 19,
    group: 'l09',
    stepIndex: 4,
    stageLabel: '第 10 关 · 步骤 2',
    title: '多位数 ÷ 两位数',
    summary: '整除口算进阶，按课本进度练习',
    practiceHint: '口算 · 仅除法 · 200 以内 · 每页 50 题',
    clearCriteria: [
      '除法口算稳定正确',
      '整数口算线完成，可接小数分数专项',
    ],
    suggestedMinutes: '按自家节奏',
    settings: levelSettings({
      count: 50,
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