// Public clip metadata only. Never borrow an appearance from a different upload,
// the uploader, a concert date, an album roster or a generic focus channel.
import evidence from './cameraEvidence220.json' with {type:'json'}
import {blocked,titleMembers,validRoster} from '../../../scripts/lib/castRules.mjs'

const group=/트리플\s*에스|트에스|\btriple\s*s\b|トリプルエス/iu
const skip=/코스모\s*(?:톡|라이브)|비공개|유료|구독자전용|교차편집|재업|영상통화|팬싸영통|리액션|reaction|분배|가사|언박싱|compilation|dance cover|cover dance|커버댄스|line distribution|(?<!\w)ai[ -]?cover|lyrics?|re[ -]?upload|fan[ -]?edit|프로필|member profile/iu
const camera=/직[캠켐]|팬캠|세로캠|가로캠|fan[ -]?cam|focus(?:ed)?\b|チッケム/iu
const ambiguous=/모음|단체|전체|풀캠|풀샷|멀티캠|편집|비교|불참|제외|미출연|미참여|불출연|없[는어]|안\s*나|출연[하지]+\s*않|@\w*(?:cam|focus)|[#!]|\b(?:all|group|multi|full|excluding|except|missing|without|absent|feat|with|vs|ft|mix|edit|remix|by|cover)\b|[가-힣]님|촬영자|챌린지|교환|르세라핌|아이즈원|프로미스나인|뉴진스|아이브|엔믹스|투어스/iu
const same=(a,b)=>a.length===b.length&&a.every(id=>b.includes(id))
const inTime=(ids,members,date)=>ids.every(id=>members.some(m=>m.id===id&&m.reveal&&m.reveal<=date))

// Only a new, uncredited personal camera is eligible for automatic attribution.
// Match a Korean and English pair for every subject. Codes and existing
// candidate tags can veto a match, but never substitute for a missing name.
function paired(row,members){
 if(row.kind!=='fancam'||row.members.length||row.descriptionState==='review'||row.shortForm)return null
 const title=row.title.normalize('NFKC')
 if(!group.test(title)||!camera.test(title)||ambiguous.test(title)||blocked.test(title))return null
 const ids=titleMembers(title,members,row.date)
 if(!ids.length||ids.length>2||row.tagged?.some(id=>!ids.includes(id)))return null
 const names=new Set(title.toLowerCase().split(/[^\p{L}\p{N}]+/u))
 for(const token of names){
   if(/^s\d+$/i.test(token)&&!ids.includes('S'+token.slice(1).padStart(2,'0')))return null
 }
 for(const id of ids){
   const m=members.find(m=>m.id===id)
   if(!m?.en||!m.ko||!names.has(m.en.toLowerCase())||!names.has(m.ko))return null
 }
 return ids
}

// These aliases apply ONLY to a reviewed title in the ledger, never a substring
// of another title. The 07z event has four named description candidates matching
// the group's credits (VDNjd1GeMMI, hGyJ2DQ0tpM). The Mochi pair is f9uUShHAirw.
// Other cross-references: BUrdqe2sAiU (나키), 8V5DGu_D-Ns (유밤이),
// a7odlXIOPq8 (야마다쿤), Jtz3qv2NZYE (연지몬), and member profiles.
// The exchange-event films below are explicitly named camera subjects, not
// album/Objekt owner claims. No generic event receives this exception.
export function camera220(row,core){
 if(!row||!['fancam','fan'].includes(row.kind)||!Array.isArray(core?.members)||
    !/^[\w-]{11}$/.test(row.id)||typeof row.title!=='string'||!row.title||row.title.length>360||
    typeof row.channel!=='string'||!row.channel||row.official||row.fanFocus||row.broadcast||
    row.unavailable||row.series||row.memberBasis||row.evidence||row.manual||row.locked||
    row.descriptionState==='roster'||!validRoster(row.members)||
    row.tagged!==undefined&&!validRoster(row.tagged)||!/^\d{4}-\d\d-\d\d$/.test(row.date)||
    !Number.isFinite(Date.parse(row.date))||new Date(row.date).toISOString().slice(0,10)!==row.date||
    skip.test(row.title)||blocked.test(row.channel))return null
 const known=Object.hasOwn(evidence,row.id)?evidence[row.id]:null
 let members
 if(known){
   if(known.kind!==row.kind||known.channel!==row.channel||known.title!==row.title||
      !same(row.members,known.before)||!validRoster(known.members)||
      !row.members.every(id=>known.members.includes(id))||
      known.members.length<=row.members.length||
      (known.tags?!same(row.tagged??[],known.tags):row.tagged?.some(id=>!known.members.includes(id)))||
      blocked.test(row.title)&&known.basis!=='camera-event')return null
   members=known.members
 }else{
   members=paired(row,core.members)
 }
 if(!members?.length||!inTime(members,core.members,row.date))return null
 return {members:[...members],basis:'title',mode:'add'}
}
