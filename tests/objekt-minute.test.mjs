import test from 'node:test'
import {strict as a} from 'node:assert'
import {readFileSync} from 'node:fs'
import {lookupCard,validMinuteView,newerView,editionKey} from '../src/data/objektMinute.ts'
import {apply,parseCard} from '../supabase/functions/objekt-sync/index.ts'
import {objektBucket} from '../src/data/objektBucket.ts'
const example=JSON.parse(readFileSync('tests/data/objekt-verified.json'))
const [spin,mint,sent]=example.recent
const time=Date.parse(example.through)
const empty=()=>({sent:0,spun:0,minted:0})

test('Live views can begin before 24h, distinguish observed zero from unavailable and reject corrupt data',()=>{
  a.equal(validMinuteView(example,time),true)
  a.equal(validMinuteView({...example,minute:null},time),true)
  for(const bad of [
    {...example,through:'not-a-date'},{...example,chain:'other'},{...example,recent:[spin,spin]},
    {...example,minute:{...example.minute,counts:empty()}},
    {...example,minute:{...example.minute,events:[{...example.minute.events[0],at:mint.at}]}},
    {...example,recent:[{...sent,detail:{...sent.detail,members:['S25']}}]},
    {...example,recent:[{...spin,detail:{...spin.detail,image:'https://resources.cosmo.fans.attacker.invalid/a.jpg'}}]},
    {...example,recent:[{...mint,editionId:spin.editionId}]}
  ])a.equal(validMinuteView(bad,time),false)
  a.equal(newerView(example,{...example,recent:[]}),example)
  a.equal(newerView(example,{...example,through:spin.at}),example)
  a.equal(newerView({...example,cursor:1},example).cursor,1)
})

test('All current catalogue identifiers match unambiguously including KR and group editions',()=>{
  const rows=JSON.parse(readFileSync('public/data/archive.json')).objekts
  const normalize=title=>title.toLowerCase().normalize('NFKC').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
  const shards=new Map()
  for(const row of rows){
    const id=normalize(row.title)
    a.equal(editionKey(id),row.id)
    const path=objektBucket(row.id)
    const items=shards.get(path)??Object.create(null)
    a.equal(items[row.id],undefined)
    items[row.id]=row
    shards.set(path,items)
    a.equal(lookupCard(items,{editionId:id,label:row.title})?.serial,row.serial)
  }
  for(const row of example.recent){
    const shard=shards.get(objektBucket(row.editionId))
    if(!shard?.[row.editionId])continue
    a.equal(lookupCard(shard,row)?.serial,row.detail.serial)
    a.equal(lookupCard(shard,{...row,detail:{...row.detail,serial:'W0'}}),undefined)
  }
})

test('No metadata substitution and no recycled Instagram or untrusted URLs',()=>{
  const meta={name:spin.label+' #'+spin.detail.tokenId,image:spin.detail.image,attributes:[
    {trait_type:'Artist',value:'tripleS'},{trait_type:'Class',value:'First'},{trait_type:'Member',value:'Kaede'},
    {trait_type:'Season',value:'Divine02'},{trait_type:'Collection',value:'101Z'}]}
  const read=data=>parseCard(data,spin.detail.tokenId)
  a.equal(read(meta).image,spin.detail.image)
  a.equal(read({...meta,image:meta.image+'?token=hidden'}).image,undefined)
  a.throws(()=>parseCard(meta,mint.detail.tokenId))
  a.deepEqual(read(meta).members,['S09'])
})

test('Full minutes retain exact counts across checkpoint resumes and high-volume batches',()=>{
  const start=Math.floor(time/300000)*300000
  const doc={first:start,at:start+200,cursor:0,anchor:null,totals:{n:empty(),m:{},s:{}},last:[]}
  const card={label:spin.label,editionId:spin.editionId,...spin.detail}
  const input=(ms,index)=>({ms,metric:'spun',token:spin.detail.tokenId,index,id:((ms-1783190375600)/200)+'-'+index,anchor:'block:'+index})
  const map=new Map([[spin.detail.tokenId,card]])
  apply(doc,[input(start+200,0)],start+60000,map,false)
  a.equal(doc.minute.complete,null)
  const rows=Array.from({length:400},(_,i)=>input(start+62000,i))
  apply(doc,rows,start+120000,map,false)
  a.equal(doc.minute.complete.counts.spun,400)
  a.equal(doc.minute.complete.events.length,32)
  a.equal(doc.minute.complete.events[0][0],rows.at(-1).id)
  a.equal(doc.last.length,4)
  a.equal(doc.totals.n.spun,401)
})
