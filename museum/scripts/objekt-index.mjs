import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { validateSnapshot } from './catalog-tools.mjs'
import { axes, ownerRE, slugRE } from '../src/objekt/model.js'
import { colourBand } from './catalog-tools.mjs'

const panelSize=192
const navKey = name => name.toLowerCase().replace(/[^a-z0-9]+/g,'-')
const localized = values => Array.isArray(values) && values.length===3 && values.every(value=>typeof value==='string' && value.trim())
const textFile = async path => JSON.parse(await readFile(path,'utf8'))
export function compactEntry(row) {
  return [row.memberId,row.slug,row.officialCode,row.background,row.catalogDate]
}
const picturedEntry = row => [...compactEntry(row),row.frontUrl]

export function buildWalls(manifest, rows) {
  const selector = {
    member:row=>row.memberId, season:row=>navKey(row.season), class:row=>navKey(row.className),
    colour:row=>colourBand(row.background), time:row=>row.catalogDate.slice(0,4),
  }
  const keys = {member:Object.keys(manifest.members),season:manifest.seasons.map(navKey),class:manifest.classes.map(navKey),
    colour:['red','orange','yellow','green','blue','violet','pink','white','black','monochrome','pastel','muted','unknown']}
  const wall={axes:{},panels:{},columns:8}
  const tiles=new Map()
  const positions=Object.fromEntries(Object.keys(manifest.members).map(id=>[id,{}]))
  for (const axis of axes) {
    const group=new Map((keys[axis]||[]).map(key=>[key,[]]))
    for (const row of rows) {
      const key=selector[axis](row)
      if (!group.has(key)) group.set(key,[])
      group.get(key).push(row)
    }
    const panels=[]
    wall.axes[axis]=[]
    for (const [id,records] of group) {
      if (!records.length) continue
      const start=panels.length
      const colour=records.find(r=>r.background)?.background || '#575046'
      for (let i=0;i<records.length;i+=panelSize) {
        const items=records.slice(i,i+panelSize)
        const tile=JSON.stringify(items.map(compactEntry))
        for (const row of items) {
          const record=positions[row.memberId]
          const place=record[row.slug] ||= []
          place.push(panels.length)
        }
        const file=createHash('sha256').update(tile).digest('hex').slice(0,20)
        tiles.set(file,tile+'\n')
        panels.push([id,Math.min(panelSize,records.length-i),file])
      }
      const labels = axis==='season'?manifest.seasons:axis==='class'?manifest.classes:[]
      wall.axes[axis].push({id,label:labels.find(x=>navKey(x)===id) || id,
        count:records.length,colour,start,end:panels.length-1})
    }
    wall.panels[axis]=panels
  }
  return {wall,tiles,positions}
}
export async function checkObjekt(project) {
  const catalog=join(project,'public','objekt')
  const {manifest,rows}=validateSnapshot(join(catalog,'catalog'))
  const map=new Map(rows.map(row=>[row.slug,row]))
  const editions=await textFile(join(catalog,'editions.json'))
  const notes=await textFile(join(catalog,'walls.json'))
  if (Object.keys(notes).length!==24 || !Object.keys(notes).every(id=>id!=='group' && ownerRE.test(id) && localized(notes[id]))) {
    throw Error('Invalid Objekt wall notes')
  }
  const ids=new Set()
  const music=new Map()
  const programs=[]
  for (const edition of editions) {
    const {id,wing,title,intro,works}=edition
    if (!slugRE.test(id) || ids.has(id) || !['theme','book','fashion'].includes(wing) ||
      !localized(title) || !localized(intro) || !works?.length || new Set(works).size!==works.length ||
      !works.every(slug=>map.has(slug)) || Object.entries(edition.notes||{}).some(([slug,labels])=>!works.includes(slug)||!localized(labels))) {
      throw Error('Invalid Objekt edition '+id)
    }
    ids.add(id)
    let song
    if (edition.music) {
      const {album,track,reason}=edition.music
      if (![album,track].every(value=>slugRE.test(value)) || !localized(reason)) throw Error('Bad exhibition music '+id)
      if (!music.has(album)) music.set(album,await textFile(join(project,'src','content','albums',album+'.json')))
      const entry=music.get(album)
      const songEntry=entry.tracks.find(value=>value.id===track)
      if (!songEntry) throw Error('Unknown exhibition track '+track)
      song={album:entry.title,track:songEntry.titles || songEntry.title,service:songEntry.service || songEntry.source || entry.source,
        video:songEntry.video || null,reason}
    }
    programs.push({...edition,works:works.map(slug=>picturedEntry(map.get(slug))),music:song})
  }
  const dimensions=await textFile(join(project,'src','content','dimensions.json'))
  const labelIds={'aaa':'aaa','+(kr)e':'kre','assemble24':'triples','triples':'triples','moon':'moon','sun':'sun','neptune':'neptune','zenith':'zenith'}
  const related=rows.filter(row=>row.memberId==='group'&&Object.hasOwn(labelIds,row.groupLabel?.toLowerCase())).map(row=>{
    const dimension=dimensions.find(x=>x.id===labelIds[row.groupLabel.toLowerCase()])
    if(!dimension) throw Error('Missing verified dimension for '+row.slug)
    return {work:compactEntry(row),name:dimension.name,ref:dimension.source}
  })
  const {wall,tiles,positions}=buildWalls(manifest,rows)
  const featured=Object.fromEntries(programs.find(x=>x.id==='24-colors')?.works.map(r=>[r[0],r.slice(1)]) || [])
  const latest=Object.fromEntries(Object.entries(manifest.featured).map(([id,[slug]])=>[id,picturedEntry(map.get(slug)).slice(1)]))
  const report={total:rows.length,tiles:tiles.size,panels:Object.fromEntries(axes.map(x=>[x,wall.panels[x].length])),editions:programs.length}
  return {manifest,programs,wall,tiles,positions,report,featured,latest,related}
}
export async function writeObjekt(output,result) {
  const root=join(output,'objekt')
  const dir=join(root,'tiles')
  await mkdir(dir,{recursive:true})
  await mkdir(join(root,'positions'),{recursive:true})
  await Promise.all(Object.entries(result.positions).map(([id,entries])=>writeFile(join(root,'positions',id+'.json'),JSON.stringify(entries)+'\n')))
  const projections={
    'wall.json':result.wall,'programmes.json':result.programs,'curator-picks.json':{curated:result.featured,latest:result.latest},'related.json':result.related,
  }
  await Promise.all(Object.entries(projections).map(([file,data])=>writeFile(join(root,file),JSON.stringify(data)+'\n')))
  const entries=[...result.tiles]
  for (let i=0;i<entries.length;i+=16) {
    await Promise.all(entries.slice(i,i+16).map(([id,data])=>writeFile(join(dir,id+'.json'),data)))
  }
}
