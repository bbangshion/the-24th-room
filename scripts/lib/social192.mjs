import {sortNewest} from './records.mjs'

// Official group post at 01:15 KST. Its caption credits the group, not individual members.
export const greeting192='2138670299554230720'
const groupKey='Ha4VPREbcAAjROw'
export function newYear192(photos,day){
 const id='gallery7-group192-'+greeting192+'-1'
 const rows=photos.filter(p=>p.id!==id)
 const source='https://x.com/triplescosmos/status/'+greeting192
 if(day<'2027-01-01'||rows.some(p=>p.source?.includes('/status/'+greeting192)||
    [p.image,p.original,p.high].some(link=>link?.includes('/media/'+groupKey))))return rows
 const url='https://pbs.twimg.com/media/'+groupKey+'?format=jpg&name='
 rows.push({id,source,date:'2027-01-01',year:'2027',kind:'photo',collection:'x-post',origin:'official-x',
   reference:true,title:'tripleS · Happy New Year 2027　1/1',credit:'X · @triplescosmos',members:[],
   image:url+'small',high:url+'large',original:url+'orig'})
 return rows.sort(sortNewest)
}
