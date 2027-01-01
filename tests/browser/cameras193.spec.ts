import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
import type {Video} from '../../src/data/model'
const items:Video[]=JSON.parse(readFileSync('public/data/videos.json','utf8')).items
test('19.3 member filter has unique cards, original links, local search and a complete reset',async({page})=>{
 const requests:string[]=[]
 page.on('request',req=>requests.push(new URL(req.url()).pathname))
 await page.route(/^https:\/\//,r=>r.abort())
 await page.goto('/#/members/S23/gallery?source=videos')
 const list=page.locator('.member-gallery190 .video-card')
 const batch=items.filter(v=>v.focusBatch==='19.3'&&v.members[0]==='S23'&&!v.unavailable)
 const button=page.locator('.focus193')
 await expect(button).toContainText('이번에 추가한 직캠 '+batch.length)
 await button.click()
 await expect(button).toHaveAttribute('aria-pressed','true')
 const rows=()=>list.evaluateAll(cards=>cards.map(c=>c.getAttribute('data-video-id')))
 await expect.poll(rows).toEqual(batch.slice(0,15).map(v=>v.id))
 const search=page.locator('.focus-query input')
 await search.fill('NoMatchingVideo193')
 await expect(list).toHaveCount(0)
 await search.clear()
 await expect(list.first()).toHaveAttribute('data-video-id',batch[0].id)
 await list.first().locator('.media-hit').click()
 await expect(page.locator('dialog a[href*="youtube.com/watch"]').first()).toHaveAttribute('href',new RegExp(batch[0].id))
 await page.keyboard.press('Escape')
 if(batch.length>15){
  await page.getByRole('button',{name:'다음 페이지'}).last().click()
  await expect.poll(rows).toEqual(batch.slice(15,30).map(v=>v.id))
 }
 await button.click()
 await expect(button).toHaveAttribute('aria-pressed','false')
 await expect(list).toHaveCount(15)
 expect(requests.filter(s=>s.endsWith('/data/videos.json'))).toHaveLength(0)
 expect(requests.some(s=>s.endsWith('/member-videos/S23.json'))).toBeTruthy()
 await page.locator('.member-top select').selectOption('S15')
 await expect(button).toContainText('이번에 추가한 직캠 '+items.filter(v=>v.focusBatch==='19.3'&&v.members[0]==='S15'&&!v.unavailable).length)
 for(const [name,translation] of [['English','Newly added fancams'],['日本語','今回追加したチッケム']]){
  await page.getByRole('button',{name,exact:true}).first().click()
  await expect(button).toContainText(translation)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
 }
})
