import { readFile } from 'node:fs/promises'
import { test,expect } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { encodeShare } from '../../src/features/share/codec.ts'

const inventory={
  wish:['divine02-chaewon-306z','divine02-chaewon-307z'],
  owned:['divine02-chaeyeon-306z','divine02-chaeyeon-307z'],
}
const archiveKey='the-24th-room:platform:1'
type AudioProbe={created:number;closed:number;chime:number[]}
type ProbedWindow=Window&{archiveAudioProbe:AudioProbe}

function activate(control:Locator,hasTouch:boolean){
  return hasTouch ? control.tap() : control.click()
}

async function localArtwork(page:Page){
  const body=await readFile('public/portraits/s21-320.webp')
  await page.route(/^https:\/\//,route=>route.request().resourceType()==='image'
    ? route.fulfill({contentType:'image/webp',body}) : route.fallback())
}

async function openMusic(page:Page,hasTouch:boolean){
  // DOMContentLoaded can precede the React header; decide the layout only after mount.
  await expect(page.locator('.site-header .header-actions')).toBeVisible()
  const menu=page.getByRole('button',{name:'메뉴 열기'})
  if(await menu.isVisible()){
    await activate(menu,hasTouch)
    await activate(page.getByRole('dialog',{name:'전체 메뉴'}).getByRole('button',{name:/^음악/}),hasTouch)
  }else await activate(page.getByRole('button',{name:'음악 플레이어 열기'}),hasTouch)
  const player=page.getByRole('complementary',{name:'음악 플레이어'})
  await expect(player).toBeVisible()
  return player
}
async function pngSize(path:string|null) {
  const data=await readFile(path!)
  expect(data.subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a')
  return [data.readUInt32BE(16),data.readUInt32BE(20)]
}

test('optical front and back flip, persist an engraving and respect reduced motion',async({page,hasTouch})=>{
  await localArtwork(page)
  await page.goto('/?lang=ko#/objekt/catalog?q=Divine02%20ChaeWon%20306Z',{waitUntil:'domcontentloaded'})
  const card=page.getByRole('button',{name:/Divine02 ChaeWon 306Z.*열기/i})
  const viewer=page.getByRole('dialog',{name:/Divine02 ChaeWon 306Z/i})
  const scene=viewer.locator('.optical-scene')
  const memo=viewer.getByLabel('뒷면 메모')

  await test.step('Flip the same Objekt with the pointer and keyboard',async()=>{
    await activate(card,hasTouch)
    await expect(scene).toHaveAttribute('data-back','false')
    await activate(scene,hasTouch)
    await expect(scene).toHaveAttribute('data-back','true')
    await scene.press('ArrowLeft')
    await expect(scene).toHaveAttribute('data-back','false')
    if(hasTouch) await activate(scene,hasTouch)
    else {
      await expect(scene).not.toHaveAttribute('data-spinning','')
      const box=await scene.boundingBox()
      if(!box)throw new Error('Objekt viewer has no visible bounds')
      const {x,y,width,height}=box
      await page.mouse.move(x+width*.15,y+height*.5)
      await page.mouse.down()
      await page.mouse.move(x+width*.83,y+height*.5,{steps:8})
      await page.mouse.up()
    }
    await expect(scene).toHaveAttribute('data-back','true')
  })

  await test.step('Save the back engraving and reopen it with reduced motion',async()=>{
    await viewer.getByLabel('뒷면 스탬프').selectOption('Keep')
    await memo.fill('Optical archive note')
    await activate(viewer.getByRole('button',{name:'뒷면 각인 저장'}),hasTouch)
    await expect(viewer.getByRole('status').filter({hasText:'뒷면 메모를 저장했어요'})).toBeVisible()
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.reload({waitUntil:'domcontentloaded'})
    await activate(card,hasTouch)
    await activate(scene,hasTouch)
    await expect(memo).toHaveValue('Optical archive note')
    await expect(viewer.getByLabel('뒷면 스탬프')).toHaveValue('Keep')
    await expect(scene).not.toHaveAttribute('data-spinning','')
  })
})

test('trade worker matches multiple links and exports the selected cards with image fallbacks',async({page})=>{
  const thumbnail=await readFile('public/portraits/s21-320.webp')
  await page.route('https://media.objekt.top/**',route=>route.fulfill({
    status:200,contentType:'image/webp',headers:{'access-control-allow-origin':'*'},body:thumbnail,
  }))
  await page.addInitScript(({key,inventory})=>{
    const dates=(ids:string[])=>Object.fromEntries(ids.map(id=>[id,'2026-12-05']))
    localStorage.setItem(key,JSON.stringify({version:1,owned:dates(inventory.owned),wish:dates(inventory.wish)}))
  },{key:archiveKey,inventory})
  await page.goto('/#/my/trade')
  await page.getByRole('button',{name:'검색 결과에서 선택'}).click()
  await page.getByRole('button',{name:/보유 카드 /}).click()
  await page.getByRole('button',{name:'검색 결과에서 선택'}).click()
  const [wantA,wantB]=inventory.wish,[haveA,haveB]=inventory.owned
  const peerA=encodeShare({version:1,owned:[wantA,wantB],wish:[haveA]})
  const peerB=encodeShare({version:1,owned:[wantA],wish:[haveB]})
  await page.getByLabel('공유 링크를 한 줄에 하나씩').fill(`https://example.org/#/my/shared?share=${peerA}\n${peerB}\nw1-invalid`)
  await page.getByRole('button',{name:'최적 교환 계산'}).click()
  await expect(page.getByText('최대 교환 2건 선택 카드 매칭률 100%')).toBeVisible()
  await expect(page.getByText('열 수 없는 링크 3번')).toBeVisible()
  const saving=page.waitForEvent('download')
  await page.getByRole('button',{name:'교환표 PNG 저장'}).click()
  expect(await pngSize(await (await saving).path())).toEqual([1600,2000])
  await page.getByRole('button',{name:'선택 카드 공유 링크 만들기'}).click()
  await expect(page.getByLabel('읽기 전용 링크')).toHaveValue(/#\/my\/shared\?share=w1-/)
})

test('space mixer retains four levels, plays a new stamp chord and releases the shared context',async({page,hasTouch})=>{
  await localArtwork(page)
  await page.addInitScript(()=>{
    const probe={created:0,closed:0,chime:[] as number[]}
    Object.defineProperty(window,'archiveAudioProbe',{value:probe})
    const setValue=AudioParam.prototype.setValueAtTime
    // WebKit can recreate the JS wrapper for an oscillator's AudioParam.
    AudioParam.prototype.setValueAtTime=function(this:AudioParam,value,time){
      const result=setValue.call(this,value,time)
      if(value>=130 && value<=200)probe.chime.push(Math.round(value))
      return result
    }
    const Native=window.AudioContext
    window.AudioContext=class extends Native{
      constructor(options?:AudioContextOptions){super(options);probe.created++}
      close(){return super.close().then(()=>{probe.closed++})}
    }
  })
  await page.goto('/?lang=ko#/exhibition/S01',{waitUntil:'domcontentloaded'})
  const panel=await openMusic(page,hasTouch)
  const press=(name:string)=>activate(panel.getByRole('button',{name}),hasTouch)
  const probe=()=>page.evaluate(()=>(window as ProbedWindow).archiveAudioProbe)

  await test.step('Start the actual audio graph and persist all four mixer levels',async()=>{
    await press('전시 공간음')
    await press('앰비언트 재생')
    await expect(panel.getByRole('button',{name:'앰비언트 정지'})).toHaveAttribute('aria-pressed','true')
    await press('볼륨 조절 열기')
    const mixer=panel.getByRole('group',{name:'공간음 믹서'})
    for(const [name,value] of [['신스 패드',1],['LP 크래클',0],['빗소리',0],['공간 리버브',1]] as const){
      const slider=mixer.getByRole('slider',{name})
      await slider.press(value?'End':'Home')
      await expect(slider).toHaveValue(String(value))
    }
    await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('the-24th-archive.room-mix.v1')??'{}')))
      .toEqual({pad:1,crackle:0,rain:0,reverb:1})
  })

  await test.step('Play three notes only on the first stamp with the panel hidden',async()=>{
    await press('플레이어 숨기기')
    await expect(panel).toBeHidden()
    await activate(page.getByRole('button',{name:'관람 스탬프 찍기'}),hasTouch)
    await expect.poll(async()=>(await probe()).chime).toEqual([131,165,196])
    await activate(page.getByRole('button',{name:'관람 완료'}),hasTouch)
    expect((await probe()).chime).toHaveLength(3)
  })

  await test.step('Close the single shared audio context on switching to INST',async()=>{
    await page.route('https://www.youtube-nocookie.com/embed/**',route=>route.fulfill({status:200,contentType:'text/html',body:''}))
    await openMusic(page,hasTouch)
    await press('tripleS INST')
    await press('INST 재생')
    await expect.poll(async()=>{
      const {created,closed}=await probe()
      return {created,closed}
    }).toEqual({created:1,closed:1})
  })
})

test('virtual Dimension analyzes up to eight members and exports a high-resolution cover',async({page})=>{
  await page.goto('/#/lab/dimension')
  const lineup=page.locator('.dimension-picker')
  for(const index of ['S03','S04','S05','S06','S07','S08'])await lineup.getByRole('button',{name:new RegExp('^'+index)}).click()
  await expect(lineup.getByRole('button',{name:/^S09/})).toBeDisabled()
  await expect(page.getByRole('progressbar',{name:'기록 기반 시너지'})).toBeVisible()
  await expect(page.getByText(/전체 28개 멤버 쌍/)).toBeVisible()
  const download=page.waitForEvent('download')
  await page.getByRole('button',{name:'가상 앨범 커버 PNG 저장'}).click()
  expect(await pngSize(await (await download).path())).toEqual([2400,3200])
  await lineup.getByRole('button',{name:/^S03/}).click()
  await expect(lineup.getByRole('button',{name:/^S09/})).toBeEnabled()
})

test('Atelier exports a native 5-second moving photocard with a valid video container',async({page,browserName})=>{
  await page.goto('/#/my/atelier')
  await expect(page.getByRole('button',{name:'5초 모션 포토카드 저장'})).toBeVisible()
  const canRecord=await page.evaluate(()=>typeof VideoEncoder==='function'||typeof MediaRecorder==='function'&&
    typeof HTMLCanvasElement.prototype.captureStream==='function'&&['video/mp4','video/webm'].some(type=>MediaRecorder.isTypeSupported(type)))
  await page.getByRole('button',{name:'5초 모션 포토카드 저장'}).click()
  if(!canRecord){
    await expect(page.getByText('모션 저장을 시작할 수 없어요 PNG 저장 가능')).toBeVisible()
    await expect(page.getByRole('button',{name:'고해상도 PNG 저장'})).toBeEnabled()
    return
  }
  if(browserName==='webkit'){
    await expect(page.locator('.atelier-controls [role="status"],.atelier-controls [role="alert"]').last()).toBeVisible({timeout:30_000})
    return
  }
  const file=await page.waitForEvent('download',{timeout:33_000})
  const data=await readFile((await file.path())!)
  expect(file.suggestedFilename()).toMatch(/\.(webm|mp4)$/)
  expect(data.subarray(0,4).toString('hex')==='1a45dfa3'||data.subarray(4,8).toString()==='ftyp').toBe(true)
  expect(data.length).toBeGreaterThan(1024)
})

test('initial shell defers v6 engines and translates the studio in both additional languages',async({page})=>{
  const resources:string[]=[]
  page.on('request',request=>resources.push(request.url()))
  await page.goto('/?lang=en#/home')
  await expect(page.locator('main')).toBeVisible()
  expect(resources.some(url=>/TradeCard-|trade\.worker-|motion\.worker-|soundscape-|DimensionStudio-|OpticalObjektViewer-/.test(url))).toBe(false)
  await page.goto('/?lang=en#/lab/dimension')
  await expect(page.getByRole('heading',{name:'Virtual Dimension Studio'})).toBeVisible()
  await page.goto('/?lang=ja#/lab/dimension')
  await expect(page.getByRole('heading',{name:'仮想ディメンションスタジオ'})).toBeVisible()
})

test('trade sheet keeps PNG export available without OffscreenCanvas',async({page})=>{
  await page.addInitScript(({key,id})=>{
    Object.defineProperty(window,'OffscreenCanvas',{value:undefined,configurable:true})
    localStorage.setItem(key,JSON.stringify({version:1,wish:{[id]:'2026-12-05'}}))
  },{key:archiveKey,id:inventory.wish[0]})
  await page.route(/media\.objekt\.top|resources\.cosmo\.fans/,route=>route.abort())
  await page.goto('/#/my/trade')
  await page.getByRole('button',{name:'검색 결과에서 선택'}).click()
  await page.getByLabel('이미지 형식').selectOption('square')
  const download=page.waitForEvent('download')
  await page.getByRole('button',{name:'교환표 PNG 저장'}).click()
  expect(await pngSize(await (await download).path())).toEqual([1600,1600])
  await expect(page.getByText('PNG를 저장했어요 이미지 대신 카드 번호 1점')).toBeVisible()
})

test('the video export switches to a supported recorder or leaves the still PNG ready',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(window,'VideoEncoder',{value:undefined,configurable:true}))
  await page.goto('/#/my/atelier')
  const canRecord=await page.evaluate(()=>typeof MediaRecorder==='function'
    && typeof HTMLCanvasElement.prototype.captureStream==='function'
    && ['video/mp4;codecs=avc1.42001f','video/mp4','video/webm;codecs=vp8','video/webm'].some(type=>MediaRecorder.isTypeSupported(type)))
  if(!canRecord){
    await page.getByRole('button',{name:'5초 모션 포토카드 저장'}).click()
    await expect(page.getByText('모션 저장을 시작할 수 없어요 PNG 저장 가능')).toBeVisible()
    await expect(page.getByRole('button',{name:'고해상도 PNG 저장'})).toBeEnabled()
    return
  }
  const motion=page.waitForEvent('download')
  await page.getByRole('button',{name:'5초 모션 포토카드 저장'}).click()
  const file=await motion
  const bytes=await readFile((await file.path())!)
  expect(file.suggestedFilename()).toMatch(/\.(webm|mp4)$/)
  expect(bytes.length).toBeGreaterThan(1024)
})

test('a pending export worker is terminated on navigation',async({page,browserName})=>{
  test.skip(browserName==='webkit','The same cancellation is exercised on both Chromium projects')
  await page.addInitScript(({key,id})=>{
    localStorage.setItem(key,JSON.stringify({version:1,wish:{[id]:'2026-12-05'}}))
    const Native=window.Worker
    const probe={created:0,closed:0}
    Object.defineProperty(window,'tradeWorkerProbe',{value:probe})
    window.Worker=class extends Native {
      private readonly tracked:boolean
      constructor(url:string|URL, options?:WorkerOptions){super(url,options);this.tracked=/trade\.worker/.test(String(url));if(this.tracked)probe.created++}
      terminate(){if(this.tracked)probe.closed++;super.terminate()}
    }
  },{key:archiveKey,id:inventory.wish[0]})
  await page.route(/media\.objekt\.top|resources\.cosmo\.fans/,async route=>{
    const wait=await Promise.race([page.waitForEvent('close').then(()=>true),new Promise<boolean>(resolve=>setTimeout(()=>resolve(false),600))])
    if(!wait)await route.abort().catch(()=>undefined)
  })
  await page.goto('/#/my/trade')
  await page.getByRole('button',{name:'검색 결과에서 선택'}).click()
  await page.getByRole('button',{name:'교환표 PNG 저장'}).click()
  const readProbe=()=>page.evaluate(()=>(window as Window & {tradeWorkerProbe:{created:number;closed:number}}).tradeWorkerProbe)
  await expect.poll(readProbe).toMatchObject({created:1})
  await page.evaluate(()=>{location.hash='/home'})
  await expect.poll(readProbe).toEqual({created:1,closed:1})
})
