import type { ProblemType, Settings } from './generator'

export interface AppSettings extends Settings {
  problemTypes: ProblemType[]
  multiplicationTables: number[]
}

export function isPureVertical(problemTypes: readonly ProblemType[]): boolean {
  return problemTypes.length === 1 && problemTypes[0] === 'vertical'
}
