import { readFile } from 'node:fs/promises'
import { chartRegions, usableCharts, validCharts } from '../../src/data/archivePulse.ts'
import { fetchAppleChart, mergeCharts } from '../../src/data/pulseSources.ts'
import type { ChunkRef } from '../../src/data/archiveLive.ts'
import type { ChartSnapshot } from '../../src/data/archivePulse.ts'
import { dataDirectory, publishChunk } from './catalogue.ts'
import { optionalJson, serialize, sha256 } from './io.ts'

export async function readPublishedCharts(ref: ChunkRef): Promise<ChartSnapshot> {
  const body = await readFile(dataDirectory+'/chunks/'+ref.sha256+'.json')
  if (body.byteLength!==ref.bytes || sha256(body)!==ref.sha256) throw new Error('Invalid Apple Music chart checksum')
  const value:unknown = JSON.parse(body.toString('utf8'))
  if (!validCharts(value)) throw new Error('Invalid Apple Music chart snapshot')
  return value
}

export async function refreshPublishedCharts(ref: ChunkRef | undefined, now:Date, fetcher:typeof fetch = fetch) {
  const initial = ref ? null : await optionalJson('content/apple-charts-baseline.json')
  const previous = ref ? await readPublishedCharts(ref) : validCharts(initial) ? mergeCharts(null,usableCharts(initial,+now)) : null
  const results = await Promise.allSettled(chartRegions.map(region=>fetchAppleChart(region,now,fetcher)))
  const incoming = results.flatMap(result=>result.status==='fulfilled'?[result.value]:[])
  if (incoming.length===0) {
    console.warn('::warning title=Apple Music charts::Previous verified chart snapshot retained')
    return ref ?? (previous ? await publishChunk(previous) : undefined)
  }
  const next = mergeCharts(previous,incoming)
  if (!next || ref && serialize(next)===serialize(previous)) return ref
  const published = await publishChunk(next)
  console.log('Apple Music · chart storefronts '+next.charts.map(chart=>chart.region.toUpperCase()).join(', '))
  return published
}
