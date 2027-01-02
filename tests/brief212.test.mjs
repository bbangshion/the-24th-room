import test from 'node:test'
import assert from 'node:assert/strict'
import {publish212} from '../src/features/brief/build212.mjs'

const now=Date.parse('2027-01-01T15:00:00Z') // Midnight on January 2 KST
const members=Array.from({length:24},(_,i)=>({
 id:'S'+String(i+1).padStart(2,'0'),reveal:i===23?'2024-04-04':'2023-01-01',
}))
const item=(id,extra={})=>({id,title:'Public title',members:['S20'],date:'2026-12-30',...extra})
const fixture=()=>({
 now,members,
 archive:{photos:[item('photo1')],objekts:[item('objekt1')]},
 videos:{items:[item('video000001')]},
})
const before=input=>[input.archive.photos,input.videos.items,input.archive.objekts]
const only=(doc,kind)=>doc.rows.filter(row=>row.kind===kind)
const series=(prefix,n,date)=>Array.from({length:n},(_,i)=>item(prefix+String(i).padStart(3,'0'),{date}))

test('21.2 briefing bounds recent and backfilled windows independently without redating old work',()=>{
 const input=fixture()
 input.archive.photos=[...series('recent',205,'2026-12-31'),...series('tail',8,'2024-05-01')].reverse()
 const base=publish212(input)
 assert.equal(base.schema,1)
 const photos=only(base,'photo')
 assert.equal(photos.length,200)
 assert.equal(photos[0].id,'recent000')
 assert.equal(photos.at(-1).id,'recent199')
 assert.ok(base.rows.every(row=>!Object.hasOwn(row,'added')))
 assert.deepEqual(only(base,'video').map(r=>r.id),['video000001'])
 assert.deepEqual(only(base,'objekt').map(r=>r.id),['objekt1'])
 const updated={...input,archive:{...input.archive,photos:[...input.archive.photos,
  ...series('arrival',205,'2023-06-06'),item('today',{date:'2027-01-02'})]}}
 const doc=publish212({...updated,old:before(input),previous:base})
 const window=only(doc,'photo')
 assert.equal(window.length,399) // The new release belongs to both windows
 assert.equal(new Set(window.map(row=>row.id)).size,window.length)
 assert.equal(window[0].id,'today')
 assert.equal(window.filter(row=>row.added===now).length,200)
 assert.equal(window.find(row=>row.id==='arrival000').date,'2023-06-06')
 assert.ok(!window.some(row=>row.id==='arrival204'))
 const rebuilt=publish212({...updated,now:now+60000,old:before(updated),previous:doc})
 assert.deepEqual(rebuilt,doc)
})

test('21.2 KST release boundaries include midnight and hold future and invalid records',()=>{
 const input=fixture()
 input.videos.items=[
  item('video000001',{date:'2027-01-02',published:'2027-01-02T00:00:00+09:00'}),
  item('video000002',{date:'2027-01-02',published:'2027-01-01T15:00:01Z'}),
  item('video000003',{date:'2027-01-03'}),
  item('video000004',{date:'2026-12-31'}),
  item('video000005',{date:'2026-13-13'}),
  item('video000006',{date:'2027-01-01',published:'2027-01-01T14:59:59Z'}),
  item('video000007',{date:'2027/01/01'}),
  item('video000008',{date:'2027-01-02'}),
 ]
 const films=only(publish212(input),'video')
 assert.deepEqual(films.map(r=>r.id),['video000001','video000008','video000006','video000004'])
 assert.equal(films[0].at,now)
 assert.equal(films[1].at,0)
 const prior=only(publish212({...input,now:now-1}),'video')
 assert.deepEqual(prior.map(r=>r.id),['video000006','video000004'])
})

test('21.2 deduplicates uploads and aliases, keeping photo and video identities separate',()=>{
 const input=fixture()
 input.archive.photos=[item('video000001'),item('photo1'),item('copy',{sameAs:'photo1'}),item('photo1')]
 input.videos.items=[
  item('video000001',{alternateIds:['video000002']}),
  item('video000002'),item('video000003',{alternateIds:['video000001']}),
  item('video000004',{unavailable:true}),item('video000004'),item('not a video'),
 ]
 const doc=publish212(input)
 assert.deepEqual(only(doc,'video').map(r=>r.id),['video000001','video000004'])
 assert.deepEqual(only(doc,'photo').map(r=>r.id),['photo1','video000001'])
 assert.equal(doc.rows.filter(r=>r.id==='video000001').length,2)
})

test('21.2 credits require known, already revealed members and exclude title, roster, review and group tags',()=>{
 const input=fixture()
 input.videos.items=[
  item('video000001',{memberBasis:'title'}),
  item('video000002',{descriptionState:'roster'}),
  item('video000003',{descriptionState:'review'}),
  item('video000004',{members:members.map(m=>m.id)}),
  item('video000005',{memberBasis:'episode',date:'2024-04-03',members:['S20','S20','S24','S00','S25']}),
  item('video000006',{memberBasis:'official',date:'2024-04-04',members:['S01','S24']}),
 ]
 const ids=Object.fromEntries(only(publish212(input),'video').map(row=>[row.id,row.ids]))
 assert.deepEqual(ids,{video000001:[],video000002:[],video000003:[],video000004:[],video000005:['S20'],video000006:['S01','S24']})
})

test('21.2 public index allowlists fields, trims source text and leaves inputs untouched',()=>{
 const input=fixture()
 input.archive.photos=[item('photo1',{title:'  Studio\n\n  Day  ',note:'private',original:'private',favorites:['S21']}),
  item('photo2',{title:'x'.repeat(300)}),item('blank',{title:'   '}),item('x'.repeat(161)),null]
 input.previous={schema:1,rows:[{kind:'photo',id:'photo1',added:now-1000,note:'private'}]}
 const snapshot=structuredClone(input)
 const doc=publish212(input)
 assert.deepEqual(input,snapshot)
 assert.deepEqual(only(doc,'photo'),[
  {kind:'photo',id:'photo1',date:'2026-12-30',ids:['S20'],at:0,added:now-1000,title:'Studio Day'},
  {kind:'photo',id:'photo2',date:'2026-12-30',ids:['S20'],at:0,title:'x'.repeat(190)},
 ])
 assert.ok(!JSON.stringify(doc).includes('private'))
})

test('21.2 fails closed instead of publishing an incomplete category',()=>{
 for(const [i,kind] of ['photo','video','objekt'].entries()){
  const input=fixture()
  before(input)[i][0].unavailable=true
  assert.throws(()=>publish212(input),new RegExp('No verified '+kind))
 }
})

test('21.2 dates must exist on the calendar and blank titles cannot claim valid duplicate IDs',()=>{
 const input=fixture()
 input.archive.photos=[
  item('bad',{date:'2026-02-30'}),
  item('leap',{date:'2024-02-29'}),
  item('reuse',{title:'   \n  '}),
  item('reuse',{title:'Corrected title'}),
 ]
 assert.deepEqual(only(publish212(input),'photo').map(r=>[r.id,r.title]),
  [['reuse','Corrected title'],['leap','Public title']])
})

test('21.2 promoting an old alternate upload is not a new arrival',()=>{
 const input=fixture()
 input.old=before(input)
 input.old[1]=[item('video000001',{alternateIds:['video000002']}),item('video000003',{unavailable:true})]
 input.videos.items=[item('video000002'),item('video000003'),item('video000004')]
 const films=only(publish212(input),'video')
 assert.deepEqual(films.map(v=>[v.id,v.added]),[
  ['video000002',undefined],['video000003',now],['video000004',now],
 ])
})
