import { dateText } from './dates'
export function dataStatus(state: 'fallback' | 'live' | 'retained', date: string) {
  if (state==='fallback') return `기본 자료 · ${dateText(date)} 기준`
  return `${state==='retained'?'마지막 확인':'데이터 기준'} · ${dateText(date)}`
}
