// Regenerate the home menu thumbnail strip with node scripts/menu-photos.mjs.
// Inputs are existing local covers, Divine02 cards and cast thumbnails.
import sharp from 'sharp'
import {readFileSync} from 'node:fs'
const size=288, layers=[]
const portraits=JSON.parse(readFileSync('content/current-portraits.json','utf8'))
const blank=(width,height)=>sharp({create:{width,height,channels:4,background:'#0000'}})
async function print(source,x,y,w,h,angle=0,r=9){
 const mask=Buffer.from('<svg width="'+w+'" height="'+h+'"><rect width="100%" height="100%" rx="'+r+'" fill="white"/></svg>')
 const rect=await sharp(source).resize(w,h).ensureAlpha().composite([{input:mask,blend:'dest-in'}]).png().toBuffer()
 const {data:input,info}=await sharp(rect).rotate(angle,{background:'#0000'}).png().toBuffer({resolveWithObject:true})
 return {input,left:Math.round(x-info.width/2),top:Math.round(y-info.height/2)}
}
async function tile(...pictures){
 const input=await blank(size,size).composite(await Promise.all(pictures)).png().toBuffer()
 layers.push({input,left:size*layers.length,top:0})
}
const cover=name=>'public/media/albums/'+name+'.webp'
await tile(print(cover('love-pop-pt1'),144,144,286,286,0,143))
await tile(print(cover('andless'),177,144,194,220,7))
await tile(print(cover('assemble25'),119,134,190,190,-13),print(cover('assemble24'),174,151,190,190,9))
await tile(...['S12','S20','S21'].map((id,i)=>print('public/portraits/current/'+portraits[id].slug+'-small.webp',[101,204,157][i],[151,147,140][i],123,191,[-16,14,1][i])))
const cast=await sharp('src/components/cast.webp').resize(288,192).png().toBuffer()
const frames=[]
for(let i=0;i<24;i++){
 const x=i%6,y=Math.floor(i/6)
 const face=await sharp(cast).extract({left:x*48,top:y*48,width:48,height:48}).png().toBuffer()
 frames.push(await print(face,23+x*47,23+y*47,43,43,0,6))
}
const grid=await blank(282,188).composite(frames).png().toBuffer()
await tile(print(grid,146,144,246,164,-9,0))
await blank(size*5,size).composite(layers).webp({quality:84}).toFile('src/features/home/door-photos.webp')
