export type Game={size:number;round:string[];next:string[];losers:string[];bronze:string[];top:string[];step:number}
export function begin(ids:string[]):Game{
 if(ids.length<4||new Set(ids).size!==ids.length)throw Error('Need 4+ unique cards')
 const bye=2**Math.ceil(Math.log2(ids.length))-ids.length
 return {size:ids.length,round:ids.slice(bye),next:ids.slice(0,bye),losers:[],bronze:[],top:[],step:0}
}
export function pick(g:Game,id:string):Game{
 const [a,b,...tail]=g.round
 if(!b||(a!==id&&b!==id)||g.top.length)return g
 const other=a===id?b:a
 const n={...g,step:g.step+1}
 if(g.bronze.length)return {...n,round:[],top:[id,other,...g.bronze]}
 if(g.losers.length===2)return {...n,round:g.next,next:[],bronze:[id,other]}
 const next=[...g.next,id]
 const losers=g.round.length+2*g.next.length===4?[...g.losers,other]:g.losers
 if(tail.length)return {...n,round:tail,next,losers}
 return losers.length===2?{...n,losers,round:losers,next}:{...n,round:next,next:[]}
}
