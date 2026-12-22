import type { Activity, MemberId } from '../../data/model'
import { memberNames } from '../../i18n/records'
import films from './fansignFilms.json'

type Format = 'meet'|'call'|'both'
type Entry = [string,Format,string,string,string?,number[]?]
const k=(id:number,kind='meet')=>'https://www.kfriday.net/fansign-events/'+kind+'/'+id
const h=(id:number)=>'https://hellolive.tv/detail/'+id
const j=(id:number,board=1002)=>'https://jumpupent.com/board/free/read.html?board_no='+board+'&no='+id
const sony=(id:number)=>'https://www.sonymusic.co.jp/artist/tripleS/info/'+id
// Event days, not application periods. Mixed notices use the first session's start.
const list:Entry[]=[
 ['2026-01-03','meet','Apple Music',k(13010)],
 ['2026-01-16','call','Whosfan Store',k(13506,'call')],
 ['2026-01-23','both','HELLOLIVE',h(1034),'19:00'],
 ['2026-01-28','call','HELLOLIVE',h(1052),'19:00'],
 ['2026-06-05','meet','JUMP UP',k(19641)],
 ['2026-06-12','both','HELLOLIVE',h(1251),'20:00'],
 ['2026-06-20','meet','Kpop2gether',k(20951)],
 ['2026-07-12','meet','Apple Music',k(23103)],
 ['2026-07-14','call','HELLOLIVE',h(1343),'19:00'],
 ['2026-07-31','meet','JUMP UP',k(24475)],
 ['2026-08-15','both','HELLOLIVE',h(1411),'13:00'],
 ['2026-09-04','both','HELLOLIVE',h(1454),'19:00'],
 ['2026-10-06','call','HELLOLIVE',h(1500),'19:00'],
 ['2026-12-01','call','JUMP UP',j(1033721)],
 ['2026-12-02','call','HELLOLIVE',h(1633),'19:00'],
 ['2026-12-11','meet','EVERLINE',k(33422)],
 ['2026-12-12','both','JUMP UP',j(1033962)],
 ['2026-12-20','both','WITHMUU','https://link.withmuu.com/IshbY5','13:00',[1,4,8,9,10,11,13,15,16,17,19,21]],
 ['2026-12-24','meet','EVERLINE','https://gogokpop.com/ko/article/2435','19:00',[1,3,4,5,7,8,11,13,16,19,21,24]],
 ['2026-12-26','both','JUMP UP',j(1034227,5),'13:00'],
 ['2026-12-29','call','b.stage+',k(34315,'call')],
 ['2027-02-13','meet','TFT Hall 1000',sony(589413),'11:00'],
 ['2027-02-13','meet','TFT Hall 1000',sony(589413),'13:40'],
 ['2027-02-13','meet','TFT Hall 1000',sony(589413),'16:20'],
 ['2027-02-14','meet','Tokyo',sony(589253),'12:00',[9,14,17,20,22,24]],
 ['2027-02-14','meet','Tokyo',sony(589253),'14:00',[2,4,5,15,16,21]],
 ['2027-02-14','meet','Tokyo',sony(589253),'16:00',[1,7,10,11,13,23]],
 ['2027-02-14','meet','Tokyo',sony(589253),'18:00',[3,6,8,12,18,19]]
]
export function fanMatch(id:string,filter:string){
 const kind=id.split('-')[1]
 return id.startsWith('fs-') && (filter==='fans'||kind===filter||(kind==='both'&&(filter==='meet'||filter==='call')))
}
export function fansigns(locale:'ko'|'en'|'ja'){
 const l=(ko:string,en:string,ja:string)=>({ko,en,ja})[locale]
 const labels={
  meet:l('대면 팬사인회','In-person fansign','対面サイン会'),
  call:l('영상통화 팬사인회','Video call fansign','ビデオ通話サイン会'),
  both:l('대면·영상통화 팬사인회','In-person & video call fansign','対面・ビデオ通話サイン会')
 }
 const rows:Activity[]=list.map(([date,kind,host,source,time,ids])=>{
  const members:MemberId[]=(ids||[]).map<MemberId>(n=>`S${String(n).padStart(2,'0')}`)
  const secondary=source.includes('kfriday.net')?'Kfriday':source.includes('gogokpop.com')?'GOGO':''
  const label=date==='2027-02-13'?l('도쿄 개인 사인회','Tokyo individual fansign','東京 個別サイン会'):
    date==='2027-02-14'?l('유닛 사인회','Unit fansign','ユニットサイン会'):labels[kind]
  const record=date.startsWith('2027')?'LOVE&POP pt.3':date.startsWith('2026-01')?'msnz 〈Beyond Beauty〉':'LOVE&POP pt.1'
  const detail=[record,secondary?l('일정 출처 ','Listed by ','日程情報 ')+secondary:'',
    kind==='both'&&time?l('첫 행사 시작 기준','First session start','最初のイベント開始時刻'):'',memberNames(members,locale)].filter(Boolean).join(' · ')
  return {id:['fs',kind,date,time||'day'].join('-'),title:label+' · '+host,date,members,type:'event',status:secondary?'announced':'confirmed',source,time,detail}
 })
 const covered=new Set(rows.filter(r=>fanMatch(r.id,'meet')).map(r=>r.date))
 for(const [date,video] of Object.entries(films)){
  if(covered.has(date)) continue
  rows.push({id:'fs-film-'+date,date,type:'event',members:[],status:'announced',
   title:l('팬사인회 · 직캠 기록','Fansign · Fancam','サイン会 · ファン撮影'),
   detail:l('직캠 제목에 적힌 날짜 · 공식 공지 미확인','Date from video title · Official notice unverified','動画タイトルの日付 · 公式告知未確認'),
   source:'https://www.youtube.com/watch?v='+video})
 }
 return rows.sort((a,b)=>a.date.localeCompare(b.date))
}
