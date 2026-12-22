import fs from 'node:fs'
const shows=new Map()
for(const {date,broadcast:b,id,unavailable} of JSON.parse(fs.readFileSync('public/data/videos.json')).items){
 if(!b||!date||unavailable||!/^[-\w]{11}$/.test(id))continue
 const key=date+'|'+b.show
 const r=shows.get(key)??{date,show:b.show,songs:[],count:0,stage:'',group:'',focus:''}
 r.count++
 if(!r.songs.includes(b.song))r.songs.push(b.song)
 r[b.cut] ||= id
 shows.set(key,r)
}
if(!shows.size)throw Error('Missing broadcast feed')
fs.writeFileSync('src/data/airings.json',JSON.stringify([...shows.values()].sort((a,b)=>b.date.localeCompare(a.date)))+'\n')
console.log(shows.size,'broadcasts')
