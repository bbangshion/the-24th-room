export interface Bracket { round:string[]; next:string[]; position:number; phase:number; choice:number; winner?:string }
export function shuffle<T>(items: T[], random = Math.random): T[] {
  const rows=[...items]
  for (let i=rows.length-1;i>0;i--) {
    const j=Math.floor(random()*(i+1))
    ;[rows[i],rows[j]]=[rows[j],rows[i]]
  }
  return rows
}
export function startBracket(ids: string[], random = Math.random): Bracket {
  if (ids.length!==24 || new Set(ids).size!==24) throw new Error('A full tournament needs 24 different Objekts')
  const ranked=shuffle(ids,random)
  return {round:ranked.slice(8),next:ranked.slice(0,8),position:0,phase:24,choice:0}
}
export function chooseWinner(state: Bracket,id: string): Bracket {
  if (state.winner || !state.round.slice(state.position,state.position+2).includes(id)) return state
  const next=[...state.next,id]
  const position=state.position+2
  const choice=state.choice+1
  if (position<state.round.length) return {...state,next,position,choice}
  if (next.length===1) return {...state,winner:id,choice}
  return {round:next,next:[],position:0,phase:next.length,choice}
}
