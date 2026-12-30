import {readFile,writeFile,mkdir,stat} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import sharp from 'sharp'
import {mapLimit} from './network.mjs'

// Keep print masters untouched. Add only proven, smaller candidates to the public reader.
export async function phonePlates(dir='dist',cache='.sync-work/plates166'){
  const manifest=join(dir,'data/monthly164.json')
  const data=await readFile(manifest,'utf8').then(JSON.parse).catch(e=>{
    if(e.code!=='ENOENT')throw e
  })
  if(!data?.items)return
  await mkdir(cache,{recursive:true})
  const folder=join(dir,'media/press164')
  let count=0,total=0,full=0
  await mapLimit(Object.values(data.items),3,async row=>{
    delete row.mid
    if(!/^[0-9a-f]{24}$/.test(row.key)||!Number.isInteger(row.w)||row.w<=840)return
    const source=join(folder,row.key+'.webp')
    const info=await stat(source).catch(()=>null)
    if(!info || info.size<54000)return
    const master=await readFile(source)
    const key=createHash('sha256').update(master).digest('hex')
    const dest=join(cache,key+'.webp')
    let small=await readFile(dest).catch(()=>null)
    if(!small||!(await sharp(small).metadata().then(m=>m.width===840&&m.format==='webp').catch(()=>false))){
      small=await sharp(master).resize({width:840,withoutEnlargement:true}).webp({quality:85,effort:2}).toBuffer()
      await writeFile(dest,small)
    }
    if(small.length>=master.length*.85)return
    await writeFile(join(folder,row.key+'-m.webp'),small)
    row.mid=840
    count++;full+=master.length;total+=small.length
  })
  if(count)await writeFile(manifest,JSON.stringify(data)+'\n')
  console.log('Responsive plates',JSON.stringify({count,originalBytes:full,previewBytes:total}))
}
