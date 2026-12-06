export const maxTradeGroup = 24
export const maxTradePeers = 12
type Collection = { owned: string[]; wish: string[] }
type Peer = Collection & { index: number }
type Edge = { to:number; reverse:number; capacity:number }

export function tradeTokens(input: string) {
  const lines = input.trim().split(/\s+/u).filter(Boolean)
  if (lines.length>maxTradePeers) throw new Error('Too many links')
  const seen = new Set<string>()
  return lines.flatMap((line,index)=>{
    let token=line
    if (!token.startsWith('w1-') && line.length<=4200) {
      try {
        const url=new URL(line,'https://archive.invalid/')
        if (!['http:','https:'].includes(url.protocol)) throw new Error('Invalid protocol')
        const [path,query='']=url.hash.replace(/^#\/?/u,'').split('?',2)
        token=path.replace(/\/$/u,'')==='my/shared'
          ? new URLSearchParams(query).get('share') ?? ''
          : !url.hash ? url.searchParams.get('share') ?? '' : ''
      } catch { token='' }
    }
    if (token && seen.has(token)) return []
    if (token) seen.add(token)
    return [{ index:index+1, token }]
  })
}

export function optimizeTrade(local: Collection, peers: Peer[]) {
  if (local.owned.length>maxTradeGroup || local.wish.length>maxTradeGroup || peers.length>maxTradePeers) throw new Error('Trade group too large')
  const desired=[...new Set(local.wish)]
  const available=[...new Set(local.owned)]
  const wishStart=1, peerStart=wishStart+desired.length, ownedStart=peerStart+peers.length, sink=ownedStart+available.length
  const graph:Edge[][]=Array.from({length:sink+1},()=>[])
  function edge(from:number,to:number) {
    const forward:Edge={to,capacity:1,reverse:graph[to].length}
    graph[to].push({to:from,capacity:0,reverse:graph[from].length})
    graph[from].push(forward)
    return forward
  }
  desired.forEach((_,i)=>edge(0,wishStart+i))
  available.forEach((_,i)=>edge(ownedStart+i,sink))
  const touched = peers.map((peer,i)=>{
    const owned=new Set(peer.owned), wish=new Set(peer.wish)
    const receives=desired.flatMap((id,j)=>owned.has(id)?[{id,edge:edge(wishStart+j,peerStart+i)}]:[])
    const offers=available.flatMap((id,j)=>wish.has(id)?[{id,edge:edge(peerStart+i,ownedStart+j)}]:[])
    return { index:peer.index, receives,offers }
  })
  let count=0
  for (;;) {
    const previous = new Int16Array(graph.length).fill(-1)
    const paths = new Int16Array(graph.length)
    previous[0]=0
    const queue=[0]
    for (let head=0;head<queue.length && previous[sink]===-1;head++) {
      const from=queue[head]
      graph[from].forEach((link,index)=>{
        if (!link.capacity || previous[link.to]!==-1) return
        previous[link.to]=from
        paths[link.to]=index
        queue.push(link.to)
      })
    }
    if (previous[sink]===-1) break
    for(let at=sink;at!==0;at=previous[at]) {
      const link=graph[previous[at]][paths[at]]
      link.capacity=0
      graph[at][link.reverse].capacity=1
    }
    count++
  }
  return {
    count,
    coverage: desired.length ? Math.round(count*100/desired.length) : 0,
    agreement: desired.length+available.length ? Math.round(count*200/(desired.length+available.length)) : 0,
    peers: touched.map(row=>({
      index:row.index,potential:Math.min(row.receives.length,row.offers.length),
      receive:row.receives.filter(card=>!card.edge.capacity).map(card=>card.id),
      offer:row.offers.filter(card=>!card.edge.capacity).map(card=>card.id),
    })).sort((a,b)=>b.receive.length-a.receive.length || b.potential-a.potential || a.index-b.index),
  }
}
