import type { ProblemType, Settings } from './generator'

export interface AppSettings extends Settings {
  problemTypes: ProblemType[]
  multiplicationTables: number[]
}

export function isVerticalProblemType(type: ProblemType): boolean {
  return type === 'vertical' || type === 'vertical-calculation'
}

export function isPureVertical(problemTypes: readonly ProblemType[]): boolean {
  return problemTypes.length > 0 && problemTypes.every(isVerticalProblemType)
}
