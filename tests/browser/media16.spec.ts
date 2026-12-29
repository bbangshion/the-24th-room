import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
import type {Video,Photo} from '../../src/data/model'
import {result,empty} from '../../src/features/records/timeline'
const feed=(name:string)=>JSON.parse(readFileSync('dist/data/'+name+'.json','utf8'))
const videos:Video[]=feed('videos').items
const photos:Photo[]=feed('archive').photos
test('media credits distinguish sourced credits, title tags, and mentions on both screen sizes',async({page})=>{
  await page.goto('/?lang=ko#/media/all')
  await page.locator('.recordFold summary').first().click()
  const box=page.locator('.coverage14')
  const count=page.locator('.result-count').first()
  await box.getByRole('button',{name:/출연 출처 있음/}).click()
  const sourced=videos.filter(v=>v.members.length&&['explorer','episode','official','description'].includes(v.memberBasis||''))
  await expect(count).toContainText(sourced.length.toLocaleString('ko-KR'))
  await box.getByRole('button',{name:/언급만 확인/}).click()
  const mentions=videos.filter(v=>!v.members.length&&v.tagged?.length)
  await expect(count).toContainText(mentions.length.toLocaleString('ko-KR'))
  if(mentions.length){
    await expect(page.locator('.video-card .wavCast').first()).toContainText('언급만 확인')
    const member=mentions[0].tagged![0]
    await page.locator('.media-page .filters select').first().selectOption(member)
    await expect(count).toContainText(mentions.filter(v=>v.tagged?.includes(member)).length.toLocaleString('ko-KR'))
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})
test('Instagram exclusion survives a shared URL and keeps the deduplicated photo count',async({page})=>{
  const actual=result(photos.map(item=>({item,words:'',looks:[]})),{...empty,pure:'1'},[])
  await page.goto('/?lang=ko#/archive/photos?mode=photo&pure=1')
  const button=page.getByRole('button',{name:/인스타 제외/})
  await expect(button).toHaveAttribute('aria-pressed','true')
  await expect(page.locator('.wavRoll .rollBar [aria-live]').first()).toContainText(actual.length.toLocaleString('ko-KR'))
  await button.click()
  await expect(button).toHaveAttribute('aria-pressed','false')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})
