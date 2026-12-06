import type { ChemistryInput, ChemistryResult, Pair } from './model'

export type ChemistryMessage =
  | { type: 'init'; input: ChemistryInput }
  | { type: 'analyze'; id: number; pair: Pair; today: string }
export type ChemistryReply = { id: number; result: ChemistryResult } | { id: number; failed: true }
