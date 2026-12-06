import type { SharedWav } from './shareModel'

export type ShareRequest = {mode:'encode';state:SharedWav} | {mode:'decode';token:string}
export type ShareResponse = {token:string} | {state:SharedWav} | {error:'long'|'invalid'}
