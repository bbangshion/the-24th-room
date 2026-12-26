import { devices, expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

import type { Page } from '@playwright/test'

test.beforeEach(async ({page})=>{
  await page.route(/^(?!http:\/\/127\.0\.0\.1:4173\/).*https:\/\//,route=>route.abort())
  await page.clock.install({time:new Date('2026-12-06T00:17:00Z')})
})

test('brand, three languages, retained favorites and original exhibition',async({page})=>{
  await page.goto('/#/home')
  await expect(page.getByRole('heading',{name:'THE 24TH PLATFORM',exact:true})).toBeVisible()
  const languages=page.getByRole('group',{name:'표시 언어'})
  await languages.getByRole('button',{name:'English',exact:true}).click()
  await expect(page.locator('html')).toHaveAttribute('lang','en')
  const exhibition=page.locator('.doors24').getByRole('link',{name:'Exhibition 24 rooms',exact:true})
  await expect(exhibition).toBeVisible()
  await expect(exhibition).toHaveAttribute('href','#/exhibition')
  await exhibition.click()
  await expect(page.getByRole('heading',{name:'THE 24TH ROOM'})).toBeVisible()
  await page.goto('/#/members/S21')
  await expect(page.getByRole('heading',{name:'ChaeWon',exact:true})).toBeVisible()
  await page.getByRole('button',{name:'Add favorite',exact:true}).click()
  await page.getByRole('button',{name:'日本語',exact:true}).click()
  await expect(page.locator('html')).toHaveAttribute('lang','ja')
  await expect(page.getByRole('heading',{name:'キム・チェウォン',exact:true})).toBeVisible()
  await expect(page.getByRole('link',{name:'プロフィール',exact:true})).toBeVisible()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang','ja')
  await page.goto('/#/my')
  await expect(page.getByRole('button',{name:/S21\s*キム・チェウォン/})).toHaveAttribute('aria-pressed','true')
  await expect(page.getByRole('heading',{name:'推し活 RECAP'})).toBeVisible()
  await page.goto('/#/media/badge-war?season=s1')
  await expect(page.getByRole('heading',{name:'ムソム村の宝探し'})).toBeVisible()
  await page.goto('/#/archive/gravity/cosmo-2')
  await expect(page.getByRole('dialog',{name:/最初の Grand Gravity/})).toBeVisible()
  await page.keyboard.press('Escape')
  await page.goto('/#/exhibition')
  await expect(page.getByRole('heading',{name:'THE 24TH ROOM'})).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy()
  await expect(page.locator('main')).not.toContainText(/[◆◇★]/)
  const meta=await (await page.request.get('/manifest.webmanifest')).json()
  expect(meta.name).toBe('THE 24TH PLATFORM')
})

async function openPalette(page:Page) {
  await page.getByRole('button',{name:'통합 검색 열기'}).click()
  return page.getByRole('combobox',{name:'아카이브 검색어'})
}

test('local semantic search ranks and deep-links ballad, Badge War and early OT24 records',async({page,isMobile})=>{
  await page.goto('/#/home')
  const home=page.getByRole('heading',{name:'THE 24TH PLATFORM',exact:true})
  await expect(home).toBeVisible()
  const input=isMobile ? await openPalette(page) : page.getByRole('combobox',{name:'아카이브 검색어'})
  if(!isMobile) await page.keyboard.press('Control+k')
  await input.fill('발라드 유닛 무대')
  const first=page.getByRole('option').first()
  await expect(first).toContainText('발라드 디멘션')
  await expect(first).toContainText('무대 관련')
  await input.fill('배지전쟁 활약 에피소드')
  await expect(first).toContainText('배지전쟁 관련')
  await input.press('ArrowDown')
  await expect(page.getByRole('option').nth(1)).toHaveAttribute('aria-selected','true')
  await input.press('Enter')
  await expect(page).toHaveURL(/#\/media\/badge-war\?season=.+&episode=/)
  await expect(page.locator('.badge-episode:focus')).toHaveCount(1)
  const searchAgain=await openPalette(page)
  await searchAgain.fill('2024년 완전체 첫 활동')
  await expect(first).toContainText('2024')
  await expect(first).toContainText('완전체 활동')
  await expect(first).toContainText('초기 활동')
})

test('multilingual keyword and context queries use the same underlying catalogue',async({page})=>{
  await page.goto('/#/home')
  await page.getByRole('button',{name:'English',exact:true}).click()
  await page.getByRole('button',{name:'Open archive search'}).click()
  const input=page.getByRole('combobox',{name:'Archive query'})
  await input.fill('Ballad unit performances')
  await expect(page.getByRole('option').first()).toContainText('Ballad dimension')
  await page.getByRole('button',{name:'Keyword search',exact:true}).click()
  await input.fill('S20')
  await expect(page.getByRole('option').first()).toContainText('ShiOn')
  await input.press('Enter')
  await expect(page).toHaveURL(/#\/members\/S20/)
  await page.getByRole('button',{name:'日本語',exact:true}).click()
  await page.getByRole('button',{name:'横断検索を開く'}).click()
  await page.getByRole('combobox',{name:'アーカイブ検索語'}).fill('バラードユニットのステージ')
  await expect(page.getByRole('option').first()).toContainText('バラードディメンション')
})

test('Canvas network draws nodes, supports a direct hit and updates related activities',async({page,isMobile})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/#/lab/cosmos')
  const label='멤버와 디멘션 연결 지도'
  const canvas=page.getByLabel(label)
  const core=JSON.parse(await readFile(new URL('../../src/data/core.json',import.meta.url),'utf8'))
  const hex=core.members[19].room.accent
  await expect(canvas).toBeVisible()
  const sample=()=>canvas.evaluate((element:HTMLCanvasElement,color:string)=>{
    const {width,height}=element,ctx=element.getContext('2d')!
    const data=ctx.getImageData(0,0,width,height).data
    const target=[parseInt(color.slice(1,3),16),parseInt(color.slice(3,5),16),parseInt(color.slice(5,7),16)]
    let px=0,py=0,n=0
    for(let i=0;i<data.length;i+=4)if(data[i]===target[0]&&data[i+1]===target[1]&&data[i+2]===target[2]&&data[i+3]===255){
      px+=(i/4)%width;py+=Math.floor(i/4/width);n++
    }
    const box=element.getBoundingClientRect()
    return n?{x:px/n/width*box.width,y:py/n/height*box.height}:null
  },hex)
  await expect.poll(sample).not.toBeNull()
  const point=(await sample())!
  if(isMobile)await canvas.tap({position:point})
  else await canvas.click({position:point})
  await expect(page.getByRole('heading',{name:'박시온',exact:true})).toBeVisible()
  await expect(page.getByRole('heading',{name:'공통 디멘션'})).toBeVisible()
  await page.getByRole('button',{name:'지도 확대'}).click()
  await expect.poll(sample).not.toEqual(point)
  await page.getByRole('button',{name:'지도 원위치'}).click()
  // Fractional device scales can move the antialiased centroid by a fraction of a CSS pixel.
  await expect.poll(async()=>{const restored=await sample()
    return restored?Math.hypot(restored.x-point.x,restored.y-point.y):Infinity
  }).toBeLessThan(.5)
  await canvas.scrollIntoViewIfNeeded()
  const box=(await canvas.boundingBox())!
  if (isMobile) {
    const touch=await page.context().newCDPSession(page)
    const first={x:Math.round(box.x+box.width*.37),y:Math.round(box.y+box.height*.4),id:0}
    const second={x:first.x+45,y:first.y,id:1}
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[first,second]})
    await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...first,x:first.x-19},{...second,x:second.x+19}]})
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await expect.poll(async()=>{const updated=await sample();return updated&&Math.abs(updated.x-point.x)>1}).toBe(true)
    await touch.detach()
  } else {
    await page.mouse.move(box.x+point.x,box.y+point.y)
    await page.mouse.down()
    await page.mouse.move(box.x+point.x+42,box.y+point.y+26,{steps:5})
    await expect.poll(async()=>{const updated=await sample();return updated&&updated.x-point.x>30}).toBe(true)
    await page.mouse.up()
    const dragged=(await sample())!
    await page.mouse.move(box.x+15,box.y+15)
    await page.mouse.down()
    await page.mouse.move(box.x+43,box.y+36,{steps:5})
    await expect.poll(async()=>{const updated=await sample();return updated&&updated.x-dragged.x>19}).toBe(true)
    await page.mouse.up()
  }
  await page.getByLabel('지도에서 찾기').selectOption('aura')
  await expect(page.getByRole('heading',{name:'Aura',exact:true})).toBeVisible()
  await expect(page.locator('.network-links').nth(0)).toContainText('Aura')
  await expect(page.locator('.network-links').nth(1)).toContainText('박시온')
})

test('Atelier previews four real layouts and exports a 2400 × 3200 PNG',async({page})=>{
  await page.goto('/#/my/atelier')
  await page.getByLabel('포토카드 멤버').selectOption('S21')
  await page.getByLabel('표기할 닉네임').fill('테스트 WAV')
  await page.getByLabel('카드에 남길 문구').fill('우리의 기록')
  await page.getByLabel('날짜 스탬프').fill('2026-12-06')
  const canvas=page.getByLabel('포토카드 미리보기')
  const capture=()=>canvas.evaluate((elm:HTMLCanvasElement)=>elm.toDataURL())
  const rendered:string[]=[]
  const layouts=[['에디토리얼 매거진','edition'],['다크 갤러리','gallery'],['홀로그램 관람 티켓','ticket'],['아카이브 덕질 영수증','receipt']]
  for(const [name,template] of layouts){
    await page.getByRole('button',{name,exact:true}).click()
    await expect.poll(capture).not.toBe(rendered.at(-1))
    const updated=await capture()
    rendered.push(updated)
    const result=page.waitForEvent('download')
    await page.getByRole('button',{name:'고해상도 PNG 저장'}).click()
    const file=await result
    const bytes=await readFile((await file.path())!)
    expect(file.suggestedFilename()).toBe(`24TH-PLATFORM-S21-${template}-2026-12-06.png`)
    expect(bytes.readUInt32BE(16)).toBe(2400)
    expect(bytes.readUInt32BE(20)).toBe(3200)
    expect(bytes.length).toBeGreaterThan(50_000)
  }
  expect(new Set(rendered).size).toBe(4)
})

test('heatmap recomputes dimensions and known badge and Gravity totals',async({page})=>{
  await page.goto('/#/lab/heatmap')
  const rows=page.getByRole('table',{name:'교차 통계 히트맵'}).locator('tbody tr')
  await expect(rows).toHaveCount(24)
  await page.getByLabel('Y축 지표').selectOption('badge')
  await page.getByLabel('X축 분류').selectOption('content')
  await expect(page.getByRole('columnheader',{name:'게임 배지'})).toBeVisible()
  await expect(page.getByRole('columnheader',{name:'베네핏 배지'})).toBeVisible()
  const finals=await rows.locator('td:first-of-type button').allTextContents()
  expect(finals.reduce((sum,value)=>sum+Number(value.replaceAll(',','')||0),0)).toBe(449)
  await page.getByLabel('Y축 지표').selectOption('gravity')
  await expect(page.getByRole('columnheader',{name:'Grand',exact:true})).toBeVisible()
  await page.getByLabel('X축 분류').selectOption('dimension')
  await expect(page.getByRole('columnheader',{name:'Aura',exact:true})).toBeVisible()
  const cell=page.getByRole('button',{name:/박시온 Aura [1-9]/}).first()
  await cell.click()
  await expect(page.locator('.heatmap-status')).toContainText('S20 박시온 Aura')
  for (const metric of ['member','gravity','badge']) {
    await page.getByLabel('Y축 지표').selectOption(metric)
    for (const axis of ['year','dimension','content']) {
      await page.getByLabel('X축 분류').selectOption(axis)
      await expect(rows).toHaveCount(24)
      expect(await page.getByRole('columnheader').count()).toBeGreaterThan(1)
    }
  }
})

test('iCalendar export uses KST conversion, stable IDs and UTF-8 line folding',async({page})=>{
  await page.goto('/#/archive/schedule?date=2026-12-11')
  const file=page.waitForEvent('download')
  await page.getByRole('button',{name:'선택 일정 .ics'}).click()
  const downloaded=await file
  const output=await readFile((await downloaded.path())!,'utf8')
  expect(downloaded.suggestedFilename()).toBe('24TH-PLATFORM-2026-12-11.ics')
  expect(output).toContain('BEGIN:VCALENDAR\r\n')
  expect(output).toContain('DTSTART:20261211T090000Z')
  expect(output).toContain('UID:aura-dream-release@24th-archive.bbangshion.github.io')
  expect(output).toContain('SUMMARY:Aura Dream Drip')
  expect(output.split('\r\n').every(line=>Buffer.byteLength(line)<=75)).toBeTruthy()
  await page.goto('/#/archive/schedule?date=2027-01-27')
  const next=page.waitForEvent('download')
  await page.getByRole('button',{name:/LOVE&POP pt\.3 .ics 내려받기/}).click()
  expect(await readFile((await (await next).path())!,'utf8')).toContain('DTSTART;VALUE=DATE:20270127')
})

test('small-screen language controls and palette stay in the viewport',async({browser},testInfo)=>{
  test.skip(testInfo.project.name!=='mobile','Additional 320 px mobile viewport')
  const context=await browser.newContext({...devices['Pixel 7'],viewport:{width:320,height:720}})
  try{
    const page=await context.newPage()
    await page.goto('/#/home')
    await page.getByRole('button',{name:'日本語',exact:true}).click()
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy()
    await page.getByRole('button',{name:'横断検索を開く'}).click()
    await expect(page.getByRole('dialog')).toBeVisible()
  } finally {await context.close()}
})
