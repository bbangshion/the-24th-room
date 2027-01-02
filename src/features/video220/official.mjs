// Reviewed, immutable records. Columns are video ID, date, channel, local canonical
// title, S numbers, evidence class, public citation, optional unit guard.
// A complete team is credited only when that episode lists it or the exact edition
// explicitly identifies the full cast. No free-text pattern assigns a roster.
const entries=[
 ["wkcmgMh6oho","2025-10-27","tripleS official","AAA 3주년에도 '여기에서 Together’ | tripleS 트리플에스 : SIGNAL LIVE 251027",[2,7],"episode-guide","https://triples.fandom.com/wiki/Live_SIGNAL_243",null],
 ["Yhf3J-wfS0g","2025-05-01","tripleS official","tripleS 3주년! 24인 첫인상&현인상 토크! | tripleS 트리플에스 : SIGNAL LIVE 250501",[4,14,24],"episode-guide","https://triples.fandom.com/wiki/Live_SIGNAL_220",null],
 ["b4pXhPlaxaQ","2026-04-28","tripleS official","행복은 미소녀들과 함께! 영원히! | EN JP CN | My Secret New Zone — Seoul behind",[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24],"episode-guide","https://triples.fandom.com/wiki/TripleS_BEHIND_29",null],
 ["a33jqrL949s","2026-04-27","tripleS official","24명의 미소녀들과 함께해 주셔서 감사합니다 | EN JP CN | My Secret New Zone — Seoul behind",[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24],"episode-guide","https://triples.fandom.com/wiki/TripleS_BEHIND_28",null],
 ["AUm05HDGu98","2026-02-20","tripleS official","올해도 WAV의 심장은 tripleS 꺼! tripleS 2026 SEASON'S GREETINGS Behind [ EN JP CN ]",[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24],"episode-guide","https://triples.fandom.com/wiki/TripleS_BEHIND_25",null],
 ["pUWQvOvlGOI","2025-07-09","tripleS official","tripleS 서핑 동아리 부원 모집 완료 | EN JP CN | Surfing Club 1st Opening Ceremony",[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24],"episode-guide","https://triples.fandom.com/wiki/TripleS_BEHIND_23",null],
 ["SwuZtxv9OGc","2025-01-27","tripleS official","S들의 학교에 온 걸 환영해 tripleS 2025 SEASON'S GREETINGS Behind [ EN JP CN ]",[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24],"episode-guide","https://triples.fandom.com/wiki/TripleS_BEHIND_21",null],
 ["cifwPRCKP54","2026-07-21","tripleS official","서연이가 편집했숀 빵냠즈의 서울 나들이 | SSSlog",[1,20],"episode-guide","https://s.thekpop.kr/s/4cf84ad9",null],
 ["Zk_QFaIlV04","2023-11-19","tripleS official","tripleS(트리플에스) ‘New Look’ Official Dance One Take Ver",[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16],"edition-guide","https://www.allkpop.com/video/2023/11/triples-releases-impressive-16-member-one-take-version-of-new-look-performance",null],
 ["4i9npL0dZpY","2023-11-30","tripleS official","tripleS OT16 ‘Rising’ #triples #트리플에스 #2023MAMA #2023MAMAAWARDS #MAMAAWARDS",[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16],"unit-title","https://www.youtube.com/watch?v=4i9npL0dZpY",null],
 ["KB6eOWeC2kw","2025-03-06","tripleS official","tripleS 24명 전원 왔다감. #tripleS #트리플에스 #トリプルS #トリプルエス #トエス",[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24],"unit-title","https://www.youtube.com/watch?v=KB6eOWeC2kw",null],
 ["KS8COoEBVP8","2024-10-31","tripleS official","전원 단발 하고 촬영장에 나타난 VV | EN JP CN | Visionary Vision.SSS",[2,5,7,8,9,11,12,13,14,15,17,24],"unit-title","https://www.youtube.com/watch?v=KS8COoEBVP8","visionary-vision"],
 ["pDpFxJsrNyU","2024-10-30","tripleS official","골목길에서 12명이 이렇게 춤추고 있으면 어떻게 할 거야?#tripleS #트리플에스 #トリプルS #VisionaryVision#Performante #Hit_the_Floor",[2,5,7,8,9,11,12,13,14,15,17,24],"unit-title","https://www.youtube.com/watch?v=pDpFxJsrNyU","visionary-vision"],
 ["LNNz4fTJnww","2024-10-27","tripleS official","속보) WAV 심장 방화범 12인 검거#tripleS #트리플에스 #トリプルS #トリプルエス #VisionaryVision #Performante #Hit_the_Floor",[2,5,7,8,9,11,12,13,14,15,17,24],"unit-title","https://www.youtube.com/watch?v=LNNz4fTJnww","visionary-vision"],
 ["SgJ3a3Pm8Eo","2024-08-15","tripleS official","오늘 Visionary Vision 다 모임! #tripleS #트리플에스 #トリプルS #トリプルエス #トエス #VisionaryVision",[2,5,7,8,9,11,12,13,14,15,17,24],"unit-title","https://www.youtube.com/watch?v=SgJ3a3Pm8Eo","visionary-vision"],
 ["Dt54cV4Lj9g","2026-12-18","tripleS official","딸기공주 오늘부터 스냅작가로 데뷔 합니다 | SSSnack",[21],"official-title","https://www.youtube.com/watch?v=Dt54cV4Lj9g",null],
 ["nGF2Z7MOMyU","2026-12-16","tripleS official","촬영장 곳곳을 누비는 딸기의 쫑알쫑알 인터뷰 | SSSnack",[21],"official-title","https://www.youtube.com/watch?v=nGF2Z7MOMyU",null],
 ["y4Mw8g5nwsw","2026-11-27","tripleS official","4년 숙성 브이로그 무려 4년 전의 말랑콩떡 숨숨 | SSSlog",[6],"official-title","https://www.youtube.com/watch?v=y4Mw8g5nwsw",null],
 ["L8lcs_Hpo-4","2024-10-31","tripleS official","VV를 조종하는 흑마법사 공유밤 #tripleS #트리플에스 #トリプルS #トリプルエス #VisionaryVision #Performante #Hit_the_Floor",[8],"official-title","https://www.youtube.com/watch?v=L8lcs_Hpo-4",null],
 ["5GaA5s_d9gU","2024-10-30","tripleS official","바닥 뚫는 힙합 토네 언니 #tripleS #트리플에스 #トリプルS #トリプルエス #トエス#VisionaryVision #Performante #Hit_the_Floor",[11],"official-title","https://www.youtube.com/watch?v=5GaA5s_d9gU",null],
 ["L7-a3WVyjNY","2024-04-06","tripleS official","S24 활동명 느낌 미리 보기~! #tripleS #트리플에스",[24],"official-title","https://www.youtube.com/watch?v=L7-a3WVyjNY",null],
 ["KHEwbZQSQvg","2024-01-19","tripleS official","얼마 전까지 재수생이던 내가 아이돌이 되어 콘서트를?? 서연이 만나러 가기 https://bit.ly/3NQvNlI #tripleS #트리플에스 #Authentic",[1],"official-title","https://www.youtube.com/watch?v=KHEwbZQSQvg",null],
 ["2bx0LkO8Y7w","2022-12-15","tripleS official","tripleS 트리플에스 : sweets '혜린이 열심히 풍선 불었으니까 밥 주세요~'",[2],"official-title","https://www.youtube.com/watch?v=2bx0LkO8Y7w",null],
 ["6ZXdK_QF1Vw","2022-11-07","tripleS official","tripleS 트리플에스 : sweets '춤출 때 변신하는 나키'",[7],"official-title","https://www.youtube.com/watch?v=6ZXdK_QF1Vw",null],
 ["PxHXv787Isw","2024-10-17","티브이데일리","[4K] 트리플에스(tripleS), '12명 릴레이 인터뷰? 일단 나는 처음임~’ 멤버 수만큼 꽉꽉 채운 인터뷰(KWDA 대기실 인터뷰)",[2,4,5,8,9,13,14,16,19,20,22,23],"interview-credits","https://www.youtube.com/watch?v=PxHXv787Isw",null],
]
const ledger=new Map(entries.map(([id,...rest])=>[id,rest]))
const same=(a,b)=>Array.isArray(a)&&a.length===b.length&&new Set(a).size===a.length&&b.every(x=>a.includes(x))
const live=new Set(['wkcmgMh6oho','Yhf3J-wfS0g'])
export function unnamed220(row){
 // https://triples.fandom.com/wiki/SIGNAL_465 identifies unnamed trainees only.
 return row?.id==='rJfYToWalAE'&&row.kind==='signal'&&row.channel==='tripleS official'&&
  row.date==='2024-02-19'&&row.signalGuide?.series==='SIGNAL'&&row.signalGuide.no===465&&
  row.official===true&&Array.isArray(row.members)&&row.members.length===0&&row.title?.includes('작은 s도 함께합니다')===true
}
export function official220(row,core){
 const review=ledger.get(row?.id)
 if(!review||row.official!==true||row.unavailable||row.fanFocus||row.broadcast||row.memberBasis||
   !Array.isArray(row.members)||row.members.length||!Array.isArray(core?.members))return null
 const [date,channel,title,numbers,basis,evidence,unit]=review
 if(row.date!==date||row.channel!==channel||row.title!==title)return null
 if(live.has(row.id)?row.kind!=='signal'||row.signalKind!=='LIVE':row.kind!=='official')return null
 const members=numbers.map(n=>'S'+String(n).padStart(2,'0'))
 if(members.some(id=>!/^S(?:0[1-9]|1\d|2[0-4])$/.test(id)||!core.members.some(m=>m.id===id&&m.reveal&&m.reveal<=date)))return null
 if(unit&&(!Array.isArray(core.dimensions)||!same(core.dimensions.find(d=>d.id===unit)?.members,members)))return null
 // The 12-person award interview is admissible only with its matching credit list.
 if((basis==='interview-credits'||row.tagged?.length)&&!same(row.tagged,members))return null
 return {members,basis:members.length===24?'verified-roster':basis,mode:'add',evidence}
}
