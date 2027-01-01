import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'

// Only extend the packaged page. No photos or viewer data are sent to a server.
export function updateProgramme203(original,feed){
 const tag=/<script type="application\/json" id="archive">([\s\S]*?)<\/script>/
 const raw=tag.exec(original)
 if(!raw||!original.includes('function makeLineup(')||!original.includes('function updateEditorial('))throw Error('MY FOUR 20.3 needs the installed MY FOUR page')
 if(original.includes('id="freshFour203"'))return original
 const archive=JSON.parse(raw[1]),existing=new Set([...archive.items,...archive.extras].map(v=>v[0]))
 const added=[]
 for(const item of feed.items){
  const {id,date,title,official,members,unavailable}=item
  if(!official||unavailable||existing.has(id)||typeof id!=='string'||!/^[-\w]{11}$/.test(id)||
    typeof date!=='string'||!/^\d{4}-\d\d-\d\d$/.test(date)||!Number.isFinite(Date.parse(date))||
    typeof title!=='string'||!title.trim()||!Array.isArray(members)||members.length<1||members.length>24||
    members.some(m=>typeof m!=='string'||!/^S(?:0[1-9]|1\d|2[0-4])$/.test(m))||new Set(members).size!==members.length)continue
  existing.add(id)
  const label=item.kind==='signal'?'SIGNAL':item.kind==='shorts'?'Shorts':item.kind==='secret'?'SecretBase':'공식 영상'
  const row=[id,date,members.slice().sort(),title.trim().slice(0,340),label,'archive']
  if(members.length>=2&&members.length<=4){archive.items.push(row);added.push(id)}
  else archive.extras.push(row)
 }
 // Insert a separate suggestion. A user's choices and saved tickets remain untouched.
 const hook=`
const recent203=new Set(${JSON.stringify(added)})
function suggestions203(){
 const mount=$('freshFour203')
 if(!mount)return
 const eligible=lines.flatMap(r=>r.options.filter(v=>recent203.has(v[0])&&!seenVideo(v)&&!lines.some(t=>t.clip?.[0]===v[0]))
  .map(v=>({r,v}))).sort((a,b)=>b.v[1].localeCompare(a.v[1]))
 mount.hidden=!eligible.length
 mount.replaceChildren()
 if(!eligible.length)return
 const details=document.createElement('details'),summary=document.createElement('summary')
 summary.textContent='더 볼 수 있는 새 영상 '+eligible.length+'편'
 summary.style.cssText='cursor:pointer;color:var(--gold,#e5c492);font-size:14px;padding:14px 0'
 details.append(summary)
 for(const {r,v} of eligible.slice(0,24)){
  const row=document.createElement('article'),who=document.createElement('h4'),title=document.createElement('p'),go=document.createElement('button')
  row.className='stub'
  who.textContent=joinKo(r.duo)+'   '+renderDate(v[1])
  title.textContent=v[3]
  go.type='button';go.className='ghost';go.textContent='새 상영표로 보관'
  go.onclick=()=>{
   if(st.tickets.length>=60){flash('보관함이 가득 찼어요');return}
   const selected={...keepChoices(lines),[r.key]:v[0]},n=Math.floor(r.n/2)
   if(st.tickets.some(t=>t.cast.join()===st.cast.join()&&t.only===st.only&&Object.entries(selected).every(([k,x])=>t.chosen[k]===x))){
    flash('이미 보관한 상영표예요');return
   }
   const {cast,nick,only,vol,styles}=st
   st.tickets.unshift({cast:[...cast],nick,only,vol,night:n,styles:{...styles},note:'',when:new Date(Date.now()+32400000).toISOString().slice(0,10),chosen:selected})
   save();shelf(local?'새 상영표를 보관했어요':'이 창에서만 보관돼요')
  }
  row.append(who,title,go);details.append(row)
 }
 mount.append(details)
}
`
 if(!original.includes('updateEditorial(pick,full)')||!original.includes('<div id="chapter"'))throw Error('MY FOUR layout changed')
 return original.replace(tag,()=>'<script type="application/json" id="archive">'+JSON.stringify(archive).replaceAll('<','\\u003c')+'</script>')
  .replace('<div id="chapter"','<div id="freshFour203" hidden></div><div id="chapter"')
  .replace('function updateEditorial(',()=>hook+'\nfunction updateEditorial(')
  .replace('\n updateEditorial(pick,full)','\n updateEditorial(pick,full);suggestions203()')
  .replace('2027년 1월 1일 기록','2027년 1월 1일 기획전과 이후 추가된 공식 영상')
  .replace('4,058편을 담았어요',existing.size.toLocaleString('ko-KR')+'편을 담았어요')
}
export function myFour203(){
 return {name:'my-four-203',writeBundle(opts){
  if(!opts.dir)return
  const file=resolve(opts.dir,'My-Four.html')
  if(!existsSync(file))return
  const html=readFileSync(file,'utf8')
  const next=updateProgramme203(html,JSON.parse(readFileSync('public/data/videos.json','utf8')))
  if(!next.includes('id="freshFour203"')||!next.includes('updateEditorial(pick,full);suggestions203()'))throw Error('MY FOUR integration unavailable')
  writeFileSync(file,next)
 }}
}
