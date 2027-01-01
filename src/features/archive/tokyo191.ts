import type {Activity,MemberId} from '../../data/model.ts'

// Reuse the original fansign and application identifiers so saved plans and exports survive.
export const special191='https://www.sonymusic.co.jp/artist/tripleS/info/589413'
export const units191='https://www.sonymusic.co.jp/artist/tripleS/info/589253'
const ids=(ns:number[])=>ns.map<MemberId>(n=>'S'+String(n).padStart(2,'0') as MemberId)
const teams=[[1,3,6,7,8,12,18,19],[2,5,10,11,13,15,16,23],[4,9,14,17,20,21,22,24]]
const units=[[9,14,17,20,22,24],[2,4,5,15,16,21],[1,7,10,11,13,23],[3,6,8,12,18,19]]
const rounds=[
 ['10:30','11:30','11:00','12:00'],['11:50','12:50','12:20','13:20'],
 ['13:10','14:10','13:40','14:40'],['14:30','15:30','15:00','16:00'],
 ['15:50','16:50','16:20','17:20'],['17:10','18:10','17:40','18:40'],
 ['18:30','19:30','19:00','20:00']
]
const signings=[['11:30','12:00','13:30'],['13:30','14:00','15:30'],['15:30','16:00','17:30'],['17:30','18:00','19:30']]
export function tokyo191(locale:'ko'|'en'|'ja'='ko'):Activity[]{
 const l=(ko:string,en:string,ja:string)=>({ko,en,ja})[locale]
 const prefix='LOVE&POP pt.3 · '
 const first='entry-fs-meet-2027-02-13-11:00-2'
 const notices=[
  [first+'0','06','14:00',l('일본 특전회 3차 응모 시작','Tokyo event · Round 3 opens','東京特典会 第3次応募開始'),
    l('2월 13일 특전회 · 1월 8일 14:00까지','Feb 13 event · Apply by Jan 8, 14:00','2月13日特典会 · 1月8日14:00まで')],
  [first+'1','08','14:00',l('일본 특전회 3차 응모 마감','Tokyo event · Round 3 closes','東京特典会 第3次応募締切'),
    l('2월 13일 개별 사인회, 투샷 촬영회, 배웅회','Feb 13 · Fansigns, two-shot photos and send-off','2月13日 個別サイン会・2ショット撮影会・お見送り会')],
  ['love-pop-pt3-jp-entry-3-result','08','18:00',l('일본 특전회 3차 추첨 결과 안내','Tokyo · Round 3 lottery results','東京特典会 第3次抽選結果'),
    l('18:00 이후 메일 또는 마이페이지에서 순차 안내 예정','Results by email or on My Page from 18:00','18:00以降にメールまたはマイページで順次案内予定')],
  ['love-pop-pt3-jp-member-info','12','14:00',l('일본 특전회 당첨 멤버 확인','Tokyo · Assigned members','東京特典会 当選メンバー確認'),
    l('14:00경 전자티켓 목록에서 사인회와 투샷 당첨 멤버 확인 예정','Check your digital tickets around 14:00 for fansign and photo assignments','14:00頃に電子チケット一覧でサイン会・撮影会の当選メンバーを確認予定')]
 ]
 const result:Activity[]=notices.map(([id,day,time,title,text])=>({id,date:'2027-01-'+day,time,title:prefix+title,
   detail:'forTUNE music · '+text,source:special191,status:'announced',type:'notice',members:[]}))
 function session(date:string,i:number,mode:string,label:string,people:number[],checkIn:string,until:string,time:string,endTime:string){
  const unit=date==='2027-02-14'
  const n=i+1
  const venue=unit?l('도쿄 시내 · 장소는 당첨자에게 개별 안내','Tokyo · Venue sent to winners','東京都内 · 会場は当選者にご案内'):'TFT Hall 1000'
  const assignment=unit||mode==='farewell'?'':l(' · 멤버 무작위 배정',' · Random member assignment',' · メンバーは抽選で決定')
  result.push({id:(mode==='meet'?'fs-meet-':'jp-'+mode+'-')+date+'-'+time,date,time,endTime,type:'event',
   title:prefix+l(n+'부','Session '+n,'第'+n+'部')+' · '+label,source:unit?units191:special191,
   detail:venue+' · '+l('접수','Check-in','受付')+' '+checkIn+'–'+until+' · '+l('행사','Event','開催')+' '+time+'–'+endTime+assignment,
   status:'confirmed',members:ids(people)})
 }
 rounds.forEach(([start,close,time,end],i)=>{
  const index=Math.floor(i/2),team='ABC'[index]
  const mode=i===6?'farewell':i%2?'photo':'meet'
  const name=mode==='farewell'?l('24인 배웅회','All 24 · Send-off','全員お見送り会'):
    l(team+'팀 ','Team '+team+' ',team+'チーム ')+(mode==='meet'?l('개별 사인회','Individual fansign','個別サイン会'):l('투샷 촬영회','Two-shot photo','2ショット撮影会'))
  session('2027-02-13',i,mode,name,teams[index]??Array.from({length:24},(_,j)=>j+1),start,close,time,end)
 })
 signings.forEach(([start,time,end],i)=>session('2027-02-14',i,'meet',l('도쿄 유닛 사인회','Tokyo unit fansign','東京ユニットサイン会'),units[i],start,time,time,end))
 return result
}

// A changed time, move or cancellation takes precedence over the reviewed timetable.
export function calendar191(existing:Activity[]){
 const byId=new Map(existing.map(row=>[row.id,row]))
 for(const session of tokyo191()){
  const old=byId.get(session.id)
  if(old&&(old.date!==session.date||old.time!==session.time||['postponed','cancelled'].includes(old.status)))continue
  byId.set(session.id,{...old,...session})
 }
 return [...byId.values()]
}
