import { readFile } from 'node:fs/promises'
import { expect,test } from '@playwright/test'
import type { Page } from '@playwright/test'

const key='the-24th-room:platform:1'
const a='divine02-chaewon-306z', b='divine02-chaeyeon-306z'

async function openMusic(page: Page) {
  await expect(page.locator('.site-header .header-actions')).toBeVisible()
  const menu=page.getByRole('button',{name:'메뉴 열기'})
  if (await menu.isVisible()) {
    await menu.click()
    await page.getByRole('dialog',{name:'전체 메뉴'}).getByRole('button',{name:/^음악/}).click()
    return menu
  }
  const opener=page.getByRole('button',{name:'음악 플레이어 열기'})
  await opener.click()
  return opener
}

test('hologram follows pointer or permitted orientation and respects reduced motion',async({page,isMobile})=>{
  if (isMobile) await page.addInitScript(()=>{
    Object.defineProperty(DeviceOrientationEvent,'requestPermission',{configurable:true,value:async()=> 'granted'})
  })
  await page.goto('/#/objekt/catalog')
  const hologram=page.locator('.objekt-grid .holo-card').first()
  await expect(hologram).toBeVisible()
  // The initial fallback cards are replaced when the catalogue worker finishes.
  await expect(page.locator(".objekt-page .feature-body .feed-note")).toHaveCount(0)
  if (isMobile) {
    await page.getByRole('button',{name:'기기 기울기 켜기'}).click()
    await expect(page.getByRole('button',{name:'기기 기울기 끄기'})).toHaveAttribute('aria-pressed','true')
    await hologram.scrollIntoViewIfNeeded()
    await expect.poll(async()=>{
      await page.evaluate(()=>{
        // Some WebKit builds expose DeviceOrientationEvent but forbid constructing it.
        for (const [beta,gamma] of [[0,0],[6,18]]) {
          let event:Event
          try{event=new DeviceOrientationEvent('deviceorientation',{beta,gamma})}
          catch{event=Object.assign(new Event('deviceorientation'),{beta,gamma})}
          dispatchEvent(event)
        }
      })
      return hologram.getAttribute('data-moving')
    }).not.toBeNull()
  } else {
    await hologram.hover({position:{x:12,y:12}})
    await expect(hologram).toHaveAttribute('data-moving','')
  }
  expect(await page.evaluate(()=>document.querySelectorAll('.objekt-grid .holo-card').length)).toBeLessThanOrEqual(20)
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(hologram.locator('.holo-face')).toHaveCSS('transform','none')
})

test('chemistry worker returns confirmed episodes, switches pairs and prints the study',async({page})=>{
  await page.goto('/#/lab/chemistry')
  await page.locator(".pairSections button").last().click()
  const result=page.locator('[data-chemistry-pair]')
  await expect(result).toHaveAttribute('data-chemistry-pair','S01-S24')
  await page.getByLabel('첫 번째 멤버').selectOption('S20')
  await page.getByLabel('두 번째 멤버').selectOption('S21')
  await expect(result).toHaveAttribute('data-chemistry-pair','S20-S21')
  await expect(result.getByText('첫 대면 기록')).toBeVisible()
  await expect(result.getByText('가장 이른 공동 기록',{exact:true})).toBeVisible()
  await expect.poll(async()=>{
    const count=await result.locator('dl.chemistry-counts dd').nth(1).innerText()
    return Number(count.replace(/[^0-9]/g,''))
  }).toBeGreaterThan(0)
  await page.getByRole('group',{name:'공동 기록 분류'}).getByRole('button',{name:'BADGE WAR'}).click()
  await expect(page.locator('.chemistry-timeline li').first()).toContainText('BADGE WAR')
  const downloaded=page.waitForEvent('download')
  await page.getByRole('button',{name:'케미스트리 PNG 저장'}).click()
  const png=await downloaded
  expect(png.suggestedFilename()).toBe('24TH-CHEMISTRY-S20-S21.png')
  const packed=await readFile((await png.path())!)
  expect(packed.readUInt32BE(16)).toBe(1440)
  expect(packed.readUInt32BE(20)).toBe(1800)
})

test('share link preserves exhibit order and compares collections without writing to the visitor store',async({page})=>{
  await page.goto('/#/my/share')
  await page.evaluate(({key,a,b})=>{
    const state={version:1,theme:'dark',favorites:[],since:'2025-07-03',owned:{[a]:'2025-07-03'},wish:{[b]:'2025-07-03'},stamps:{},saved:{},watched:{},tickets:[],winners:[]}
    localStorage.setItem(key,JSON.stringify(state))
    localStorage.setItem('the-24th-room:museum:1',JSON.stringify({v:1,title:'',works:[],editions:[],shows:[
      {id:'111111111111111111111111',show:{v:1,title:'두 개의 방',intro:'공유 전시',stops:['s21','s19-s20'],paper:'linen',music:'s21'}},
    ]}))
  },{key,a,b})
  await page.reload()
  await page.getByLabel('공유할 전시관').selectOption('111111111111111111111111')
  await page.getByRole('checkbox',{name:'입덕일'}).check()
  await page.getByRole('button',{name:'공유 링크 만들기'}).click()
  const link=page.getByLabel('읽기 전용 링크')
  await expect(link).toHaveValue(/#\/my\/shared\?share=w1-[A-Za-z0-9_-]+/)
  const url=await link.inputValue()
  const local=await page.evaluate(({key,a,b})=>{
    const state={version:1,theme:'dark',favorites:[],since:'',owned:{[b]:'2025-03-01'},wish:{[a]:'2025-03-01'},stamps:{},saved:{},watched:{},tickets:[],winners:[]}
    localStorage.setItem(key,JSON.stringify(state))
    return localStorage.getItem(key)
  },{key,a,b})
  await page.goto(url)
  await page.reload()
  await expect(page.getByText('읽기 전용 공유 기록',{exact:true})).toBeVisible()
  await expect(page.getByRole('heading',{name:'두 개의 방'})).toBeVisible()
  await expect(page.locator('.share-stops li').first()).toContainText('S21')
  await expect(page.locator('.share-stops li').nth(1)).toContainText('S19')
  await page.getByRole('button',{name:'내 위시와 교차 비교'}).click()
  await expect(page.getByText('교환 후보 1점 / 1점')).toBeVisible()
  const card=page.locator('.share-gallery .objekt-card').first()
  await card.locator('.media-hit').click()
  await expect(page.getByRole('dialog').locator('.card-actions')).toHaveCount(0)
  expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(local)
})

test('share file opens read-only and invalid token recovers without modifying local storage',async({page})=>{
  await page.goto('/#/my/shared?share=w1-invalid')
  await expect(page.getByText('열 수 없는 공유 링크예요')).toBeVisible()
  await page.getByLabel('공유 파일 열기').setInputFiles({
    name:'exhibit.24wav.json',
    mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({version:1,owned:[a],wish:[b]})),
  })
  await expect(page.getByText('읽기 전용 공유 기록',{exact:true})).toBeVisible()
  await expect(page.getByRole('button',{name:'공유 소장 1'})).toBeVisible()
})

test('ambient vinyl starts by gesture and follows room navigation without resetting playback',async({page})=>{
  await page.goto('/#/exhibition/S01')
  await openMusic(page)
  const panel=page.getByRole('complementary',{name:'음악 플레이어'})
  await panel.getByRole('button',{name:'전시 공간음'}).click()
  const player=panel.getByRole('region',{name:'앰비언트 플레이어'})
  await expect(player).toContainText('S01')
  await player.getByRole('button',{name:'앰비언트 재생'}).click()
  await expect(player.getByRole('button',{name:'앰비언트 정지'})).toHaveAttribute('aria-pressed','true')
  await expect.poll(()=>player.locator('canvas').evaluate(canvas=>{
    const area=canvas as HTMLCanvasElement
    const pixels=area.getContext('2d')!.getImageData(0,0,area.width,Math.floor(area.height*.8)).data
    for (let index=3;index<pixels.length;index+=4) if (pixels[index]>0) return true
    return false
  })).toBe(true)
  await panel.getByRole('button',{name:'플레이어 숨기기'}).click()
  await expect(panel).toHaveCount(0)
  await page.evaluate(()=>{location.hash='/exhibition/S24'})
  await openMusic(page)
  await expect(player).toContainText('S24')
  await expect(player.getByRole('button',{name:'앰비언트 정지'})).toBeVisible()
  await player.getByRole('button',{name:'볼륨 조절 열기'}).click()
  await expect(player.getByRole('slider',{name:'공간음 크기'})).toBeVisible()
  await player.getByRole('button',{name:'앰비언트 정지'}).click()
  await expect(player.getByRole('button',{name:'앰비언트 재생'})).toHaveAttribute('aria-pressed','false')
})

test('native instrumentals are opt-in, selectable and removed when the music panel is hidden',async({page,isMobile})=>{
  if (isMobile) await page.setViewportSize({width:320,height:695})
  const external:string[]=[]
  page.on('request',req=>{if(/youtube/.test(req.url())&&req.resourceType()==='document')external.push(req.url())})
  await page.goto('/#/media')
  const panel=page.getByRole('complementary',{name:'음악 플레이어'})
  await expect(panel).toHaveCount(0)
  const opener=await openMusic(page)
  await expect(panel).toBeVisible()
  await expect(panel.locator('iframe')).toHaveCount(0)
  const music=panel.locator('audio')
  await expect(music).toHaveAttribute('src',/WAV-01.*mp3/)
  await panel.getByRole('button',{name:'INST 재생'}).click()
  await expect.poll(()=>music.evaluate(el=>(el as HTMLAudioElement).currentTime)).toBeGreaterThan(0)
  await panel.getByRole('button',{name:'INST 정지'}).click()
  await expect.poll(()=>music.evaluate(el=>(el as HTMLAudioElement).paused)).toBeTruthy()
  await panel.getByRole('combobox',{name:'INST 곡 선택'}).selectOption({label:'Midnight Flower'})
  await expect(music).toHaveCount(0)
  await panel.locator('input[type=file]').setInputFiles('src/playback/inst/WAV-01.mp3')
  await expect(music).toHaveAttribute('src',/^blob:/)
  await panel.getByRole('button',{name:'INST 재생'}).click()
  await expect.poll(()=>music.evaluate(el=>(el as HTMLAudioElement).currentTime)).toBeGreaterThan(0)
  expect(external).toEqual([])
  if (isMobile) {
    const bounds=await panel.boundingBox()
    const dock=await page.locator('.mobile-dock').boundingBox()
    expect(bounds!.x+bounds!.width).toBeLessThanOrEqual(320)
    expect(bounds!.y+bounds!.height).toBeLessThanOrEqual(dock!.y)
  }
  await panel.getByRole('button',{name:'플레이어 숨기기'}).click()
  await expect(panel).toHaveCount(0)
  await expect(page.locator('iframe')).toHaveCount(0)
  await expect(opener).toBeFocused()
  await openMusic(page)
  await expect(panel.getByRole('combobox',{name:'INST 곡 선택'})).toHaveValue('0TiGNAjGs6k')
  await expect(panel.locator('iframe')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
})

test('media thumbnails preserve the whole frame and fall back to a filled 4:3 preview',async({page,isMobile})=>{
  await page.route('https://i.ytimg.com/vi/**',route=>{
    if (route.request().url().endsWith('/mqdefault.jpg')) return route.fulfill({status:404,body:''})
    return route.fulfill({
      contentType:'image/svg+xml',
      body:'<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><rect width="480" height="360" fill="#bc8760"/></svg>',
    })
  })
  await page.goto('/#/media?q=Christmas+is+Andless')
  const hit=page.getByRole('button',{name:'Christmas is Andless 재생',exact:true}).first()
  await hit.scrollIntoViewIfNeeded()
  const thumbnail=hit.locator('.video-thumbnail')
  const image=thumbnail.locator('img')
  await expect(image).toHaveAttribute('src',/\/hqdefault\.jpg$/)
  await expect(image).toHaveAttribute('loading','lazy')
  await expect(thumbnail).toHaveAttribute('data-image-backdrop','')
  if (!isMobile) await hit.hover()
  await expect(image).toHaveCSS('object-fit','contain')
  await expect(image).toHaveCSS('transform','none')
  const {width,height}=await thumbnail.boundingBox() ?? {width:0,height:1}
  expect(width/height).toBeCloseTo(16/9,1)
  const imageBounds=await image.boundingBox()
  expect(imageBounds?.width).toBeCloseTo(width)
  expect(imageBounds?.height).toBeCloseTo(height)
  await hit.click()
  await expect(page.getByRole('dialog').locator('.video-thumbnail img')).toHaveCSS('object-fit','contain')
})
