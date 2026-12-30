import type { LeafData } from './Personal'
import { media } from '../../data/DataSyncService'
import { printDpi,packPrints } from './pressZip'
import { printPdf } from './printPdf'
import { saveFile } from '../../app/export'

async function photo(path?:string){
  const url=media(path)
  if(!url)return
  try{
    const r=await fetch(url,{signal:AbortSignal.timeout(4800),referrerPolicy:'no-referrer',credentials:'omit'})
    if(!r.ok||!r.headers.get('content-type')?.startsWith('image/'))return
    const blob=await r.blob()
    if(blob.size>16_000_000)return
    return await createImageBitmap(blob)
  }catch{return}
}
export async function print(title:string,no:string,leaves:LeafData[],accent:string,member?:string,pdf=false,count=leaves.length,progress?:(n:number)=>void){
  const stem='WAV-'+no+(member?'-'+member:'')
  const canvas=document.createElement('canvas'),full=leaves.length>1
  const w=2400,h=3000
  const files:{name:string;data:Blob}[]=[]
  canvas.width=w;canvas.height=h
  const c=canvas.getContext('2d',{alpha:false})
  if(!c)throw Error('Canvas')
  let complete=true
  function wrap(ctx:CanvasRenderingContext2D,s:string,maxWidth:number,limit:number){
    const lines:string[]=[]
    let line=''
    for(const ch of Array.from(s)){
      if(ch==='\n'||ctx.measureText(line+ch).width>maxWidth){lines.push(line);line=''}
      if(ch!=='\n')line+=ch
    }
    lines.push(line)
    if(lines.length>limit)lines[limit-1]=lines[limit-1].slice(0,-1)+'…'
    return lines.slice(0,limit)
  }
  try{
    for(const [i,p] of leaves.entries()){
      progress?.(i+1)
      c.save();c.scale(w/800,w/800)
      const cover=p.head.startsWith('01')
      const src=[...new Set([p.art,p.original,p.fallback].filter(Boolean))]
      let art:ImageBitmap|undefined
      for(const source of src){
        art=await photo(source)
        if(art)break
      }
      if(!art&&p.art)complete=false
      const folio=Number(p.head.slice(0,2))
      const inside=!!member&&!cover&&!!art
      const night=inside&&p.caption.includes('ANDLESS')
      const ink=night?'#f5f0e9':'#241e1c'
      c.fillStyle=accent;c.fillRect(0,0,800,1000)
      c.fillStyle=night?'#11141cf8':'#fffaf1df';c.fillRect(0,0,800,1000)
      c.fillStyle=ink;c.font='italic 94px Georgia,serif';c.fillText('WAV',39,96)
      c.font='bold 17px sans-serif';c.textAlign='right'
      c.fillText(member?'P H O T O    E D I T I O N S':'P E R S O N A L    E D I T I O N S',752,57)
      c.font='22px sans-serif';c.fillText(title,752,93,480);c.textAlign='left'
      c.fillRect(48,118,704,1)
      const hasCover=cover&&!!art
      if(art){
        const width=704,height=hasCover?695:inside?704:586,y=141
        const fill=hasCover&&art.width/art.height>.58&&art.width/art.height<1.3
        const k=Math.min((fill?Math.max:Math.min)(width/art.width,height/art.height),0.55)
        c.save()
        c.beginPath();c.rect(48,y,width,height);c.clip()
        c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
        const cropY=height-art.height*k
        c.drawImage(art,400-art.width*k/2,y+cropY*(cropY<0 ? .26 : .5),art.width*k,art.height*k)
        c.restore()
        art.close()
      }
      c.fillStyle=ink
      const note=p.head.endsWith('NOTES')
      if(hasCover){
        c.font='bold 45px sans-serif';c.fillText(p.title,48,901,564)
        c.font='italic 34px Georgia,serif';c.textAlign='right';c.fillText('Nº  '+no,752,900,193);c.textAlign='left'
      }else if(inside){
        c.font=/^[\x20-\x7e]*$/.test(p.title)?'italic 48px Georgia,serif':'bold 39px sans-serif'
        c.fillText(p.title,48,900,492)
        c.textAlign='right';c.font='bold 16px sans-serif'
        c.fillText(p.head.split('/').at(-1)?.trim()+'    /    '+String(folio).padStart(2,'0'),751,896,188)
        c.textAlign='left'
      }else{
        c.font='bold 18px sans-serif';c.fillText(p.head,48,art?769:204)
        c.font=note?'30px sans-serif':'bold 40px sans-serif'
        wrap(c,p.title,700,art?2:12).forEach((line,j)=>c.fillText(line,48,(art?827:285)+j*52))
      }
      c.fillRect(48,922,704,1)
      c.font='21px sans-serif';c.fillText(p.caption,48,965,585)
      c.textAlign='right';c.font='bold 17px sans-serif';c.fillText(p.head.slice(0,2)+'   /   '+String(count).padStart(2,'0'),752,964)
      c.restore()
      const blob=await new Promise<Blob|null>(done=>canvas.toBlob(done,pdf?'image/jpeg':'image/png',.97))
      if(!blob)throw Error('PNG')
      files.push({name:stem+'-'+p.head.slice(0,2)+'.png',data:pdf?blob:await printDpi(blob)})
      if(full&&i<count-1)await new Promise(done=>setTimeout(done,20))
    }
    if(pdf)saveFile(stem+'.pdf',printPdf(files.map(f=>f.data)))
    else if(full)saveFile(stem+'-HQ.zip',await packPrints(files))
    else saveFile(files[0].name,files[0].data)
    return complete
  }finally{canvas.height=canvas.width=1}
}
