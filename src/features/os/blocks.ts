const contract='0xfff1b07ea8439d571c35dd36e942c66e3f63f56c'
const topic='0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'
const spin='d3d5f29881ad87bb10c1100e2c709c9596de345f'
const zero='0'.repeat(40)
const hex=(n:number)=>'0x'+n.toString(16)
export async function readBlocks(signal:AbortSignal){
 async function rpc(method:string,params:unknown[]){
 const r=await fetch('https://base-rpc.publicnode.com',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal})
 if(!r.ok)throw Error()
 const data=await r.json()
 if(data.error||data.id!==1)throw Error()
 return data.result
 }
 const head=await rpc('eth_getBlockByNumber',['latest',false])
 const height=Number(head.number),time=Number(head.timestamp)*1000
 if(!Number.isSafeInteger(height)||height<15||!Number.isSafeInteger(time)||Math.abs(Date.now()-time)>90000)throw Error()
 const rows=await rpc('eth_getLogs',[{address:contract,fromBlock:hex(height-14),toBlock:hex(height),topics:[topic]}])
 if(!Array.isArray(rows)||rows.length>=5000)throw Error()
 const totals=[0,0,0],bars=Array(15).fill(0),seen=new Set<string>()
 for(const x of rows){
 const i=Number(x?.blockNumber)-height+14
 if(!Number.isInteger(i)||i<0||i>14||x.removed||x.address?.toLowerCase()!==contract||x.topics?.length!==4||x.topics[0]!==topic||!x.topics.every((t:string)=>/^0x[0-9a-f]{64}$/i.test(t))||!/^0x[0-9a-f]+$/i.test(x.logIndex)||i===14&&x.blockHash!==head.hash)throw Error()
 const id=i+':'+x.logIndex
 if(seen.has(id))continue
 seen.add(id)
 const from=x.topics[1].slice(-40).toLowerCase(),to=x.topics[2].slice(-40).toLowerCase()
 if(to===zero||from===to||from===spin)continue
 totals[from===zero?0:to===spin?2:1]++
 bars[i]++
 }
 return {height,time,totals,bars}
}
