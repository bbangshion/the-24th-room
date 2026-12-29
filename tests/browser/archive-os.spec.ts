import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { expect,test } from '@playwright/test'

test('live sections consume verified chunks and show scoped catalog data',async({page})=>{
  const manifest=JSON.parse(await readFile('public/data/archive-os/current.json','utf8'))
  const catalogue=JSON.parse(await readFile('public/data/archive-os/chunks/'+manifest.objekt.sha256+'.json','utf8'))
  await page.route('**/data/archive-os/current.json',route=>route.fulfill({json:{...manifest,mediaBase:null,mirrorMonths:{}}}))
  await page.goto('/#/home')
  await page.locator('.home-pulse-slot').scrollIntoViewIfNeeded()
  const pulse=page.getByRole('region',{name:'LIVE PULSE'})
  await expect(pulse).toBeVisible()
  await expect(pulse.getByRole('heading',{name:'공식 MV 조회수'})).toBeVisible()
  await pulse.getByRole('link',{name:'발행 민팅'}).click()
  const tracker=page.getByRole('region',{name:'Objekt 발행 민팅'})
  await expect(tracker).toBeVisible()
  await expect(tracker.getByText(catalogue.total.toLocaleString('ko-KR'),{exact:true})).toBeVisible()
  await expect(tracker.getByRole('heading',{name:'시즌별 에디션'})).toBeVisible()
  await expect(tracker.getByText('체인에서 확인한 기록이 들어오면 민팅과 거래량을 보여드려요')).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})

test('Reels releases the active player and uses the source when licensed MP4 playback fails',async({page})=>{
  const releases=['ReelTestOne','ReelTestTwo'].map((id,index)=>({
    id,kind:'video',source:'meta',day:'2026-12-07',timestamp:'2026-12-07T08:0'+(1-index)+':00.000Z',
    permalink:'https://www.instagram.com/reel/'+id+'/',caption:'공식 릴스 '+(index+1),assets:[],
  }))
  const root=JSON.parse(await readFile('public/data/archive-os/current.json','utf8'))
  const mediaBase='https://media.example.test'
  const key='archive-os/media/'+'a'.repeat(64)+'.mp4'
  const body=JSON.stringify({schema:1,month:'2026-12',assets:[{postId:'ReelTestOne',slot:0,role:'video',mime:'video/mp4',
    key,until:'2099-01-01T00:00:00.000Z'}]})
  const hash=createHash('sha256').update(body).digest('hex')
  await page.route('**/data/archive-os/current.json',route=>route.fulfill({json:{...root,mediaBase,
    mirrorMonths:{'2026-12':{sha256:hash,bytes:Buffer.byteLength(body)}}}}))
  await page.route('**/data/archive-os/chunks/'+hash+'.json',route=>route.fulfill({body,contentType:'application/json'}))
  await page.route('**/data/instagram.json',route=>route.fulfill({json:{schema:1,account:'triplescosmos',
    syncedAt:'2026-12-07T08:20:00.000Z',items:releases}}))
  await page.route(mediaBase+'/'+key,route=>route.fulfill({status:403,body:''}))
  await page.route('https://www.instagram.com/**',route=>route.fulfill({contentType:'text/html',body:'<p>Instagram</p>'}))
  await page.goto('/#/media/instagram')
  await page.getByRole('button',{name:'릴스 모아보기'}).click()
  const dialog=page.getByRole('dialog',{name:'릴스 모아보기'})
  await expect(dialog.locator('iframe, video')).toHaveCount(0)
  const media=page.waitForRequest(mediaBase+'/'+key)
  await dialog.getByRole('button',{name:'보관 원본 재생'}).click()
  await media
  await expect(dialog.getByText('영상을 재생할 수 없어요')).toBeVisible()
  await expect(dialog.locator('iframe, video')).toHaveCount(0)
  await expect(dialog.getByRole('link',{name:'원본 릴스 열기'})).toHaveAttribute('href',releases[0].permalink)
  await dialog.getByRole('button',{name:'다음 릴스'}).click()
  await expect(dialog.locator('iframe, video')).toHaveCount(0)
  await expect(dialog.getByText('공식 릴스 2')).toBeVisible()
  await dialog.getByRole('button',{name:'릴스 재생'}).click()
  await expect(dialog.getByText('아직 연결된 영상이 없어요')).toBeVisible()
  await expect(dialog.locator('iframe')).toHaveCount(0)
  await expect(dialog.getByRole('link',{name:'원본 릴스 열기'})).toHaveAttribute('href',releases[1].permalink)
  await dialog.getByRole('button',{name:'닫기'}).click()
  await expect(dialog).toHaveCount(0)
})
