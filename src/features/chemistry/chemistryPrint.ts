import './captions'
import { saveFile } from '../../app/export'
import { memberIndex } from '../../data/catalog'
import { getLocale,t,uiCopy } from '../../i18n/locale'
import { nameFor } from '../../i18n/records'
import type { ChemistryResult } from './model'

export async function saveChemistryPrint(result: ChemistryResult, facts: readonly [string,string][]) {
  await document.fonts.ready
  const canvas=document.createElement('canvas')
  canvas.width=1440
  canvas.height=1800
  const context=canvas.getContext('2d')
  if (!context) return false
  const locale=getLocale()
  const number=new Intl.NumberFormat(locale)
  const ratio=result.union ? result.shared.length/result.union : 0
  const accents=result.pair.map(id=>memberIndex.get(id)?.room.accent ?? '#c8a27f')
  const color={ ink:'#f5f2eb',soft:'#d9b99a',line:'#50463e',ground:'#161416' }
  const sans='ArchiveSansJP, ArchiveSans, sans-serif'
  const serif='Instrument, ArchiveSansJP, ArchiveSans, Georgia, serif'
  function text(value: string,x: number,y: number,size: number,fill: string,max: number,family=sans) {
    context!.font=`500 ${size}px ${family}`
    context!.fillStyle=fill
    context!.fillText(uiCopy(value),x,y,max)
  }
  function line(y: number) {
    context!.fillStyle=color.line
    context!.fillRect(92,y,1256,2)
  }
  context.fillStyle=color.ground
  context.fillRect(0,0,1440,1800)
  context.fillStyle=accents[0]
  context.fillRect(92,72,628,5)
  context.fillStyle=accents[1]
  context.fillRect(720,72,628,5)
  text('THE 24TH PLATFORM / CHEMISTRY STUDY',92,135,29,color.soft,1256)
  text(`${result.pair[0]} × ${result.pair[1]}`,92,204,31,color.soft,1256)
  text(result.pair.map(id=>nameFor(id)).join(' × '),92,345,120,color.ink,1256,serif)
  line(402)
  text(t('공동 디멘션 비율'),92,480,37,color.ink,1000)
  text(new Intl.NumberFormat(locale,{style:'percent',maximumFractionDigits:1}).format(ratio),92,610,119,color.ink,800,serif)
  text(`${result.shared.length} / ${result.union}`,935,604,57,color.soft,410,serif)
  context.fillStyle=color.line
  context.fillRect(92,664,1256,8)
  const spectrum=context.createLinearGradient(92,0,1348,0)
  spectrum.addColorStop(0,accents[0]);spectrum.addColorStop(1,accents[1])
  context.fillStyle=spectrum
  context.fillRect(92,664,1256*ratio,8)
  const stats=[['SIGNAL',result.signals],['BADGE WAR',result.badges],[t('공동 활동'),result.activities]] as const
  stats.forEach(([label,value],index)=>{
    const x=92+index*422
    text(label,x,755,27,color.soft,390)
    text(number.format(value),x,859,89,color.ink,390,serif)
  })
  facts.slice(0,4).forEach(([label,value],index)=>{
    const y=948+index*157
    line(y)
    text(label,92,y+49,28,color.soft,1256)
    text(value,92,y+106,44,color.ink,1256)
  })
  line(1654)
  text('THE 24TH PLATFORM CREATED BY @bbangshion',92,1730,28,color.soft,1256)
  const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'))
  if (!blob) return false
  saveFile(`24TH-CHEMISTRY-${result.pair.join('-')}.png`,blob)
  return true
}
