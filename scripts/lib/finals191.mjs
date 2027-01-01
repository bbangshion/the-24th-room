import {readFile,writeFile,rename} from 'node:fs/promises'
import {baseTable182} from '../../src/features/gravity/direct182.ts'
import {round181,isSnapshot181,key181,same181} from '../../src/features/gravity/tally181.ts'

// Join by poll ID, voting period and unambiguous chain IDs only. No winner is inferred.
export function finals191(calendar,base,live,now=Date.now()){
 if(live?.schema!==1||!Array.isArray(live.items))return 0
 const table=baseTable182(base,now)
 let count=0
 for(const row of calendar.items){
  for(const poll of row.polls){
   const k=round181(poll)
   if(!k||k.end>now||poll.tallyBlock||!poll.choices.length||!poll.choices.some(c=>c.como==null))continue
   const r=table.find(x=>same181(x,k))?.reading
   const totals=live.items.filter(x=>isSnapshot181(x,k,now))
   if(!r?.complete||!r.results||r.results.length!==poll.choices.length||totals.length!==1)continue
   const s=totals[0]
   if(s.at<k.end||s.at>now||r.at>now||s.revealed!==s.votes||s.votes!==r.votes||s.como!==r.como||
     (poll.totalComo!==null&&poll.totalComo!==s.como))continue
   const amounts=new Map(r.results.map(item=>[key181(item.name),item.amount]))
   const ids=poll.choices.map(c=>key181(c.chainId||''))
   if(new Set(ids).size!==ids.length||ids.some((id,i)=>!id||!amounts.has(id)||
     (poll.choices[i].como!==null&&poll.choices[i].como!==amounts.get(id))))continue
   if(ids.reduce((sum,id)=>sum+amounts.get(id),0)!==s.como)continue
   poll.choices.forEach((c,i)=>{c.como=amounts.get(ids[i])})
   poll.totalComo=s.como
   poll.tallyBlock=r.block
   poll.tallyVotes=r.votes
   count++
  }
 }
 return count
}
export async function syncFinals191(){
 const read=async name=>JSON.parse(await readFile('public/data/'+name+'.json','utf8'))
 const [index,base,live]=await Promise.all([read('gravity'),read('gravity-base').catch(()=>null),read('gravity-live').catch(()=>null)])
 const count=finals191(index,base,live)
 if(!count)return false
 const path='public/data/gravity.json'
 await writeFile(path+'.next',JSON.stringify(index)+'\n')
 await rename(path+'.next',path)
 console.log('Complete Gravity rounds cross-checked:',count)
 return true
}
