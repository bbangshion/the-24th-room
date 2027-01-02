import {test,expect} from '@playwright/test'

type Source221 = Window & {wavFixture:{raw:string;reads:number};notices:string[]}

test.beforeEach(async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('24th.opened.4','1'))
  await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,route=>route.abort())
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.clock.setFixedTime(new Date('2027-01-07T12:00:00+09:00'))
})

test('Live Desk needs two distinct complete observations to infer an end',async({page})=>{
  await page.addInitScript(()=>{
    const source=(window as Source221).wavFixture={raw:'',reads:0}
    const notices:string[]=[]
    ;(window as Source221).notices=notices
    Object.defineProperty(window,'Notification',{configurable:true,value:class{
      static permission='granted'
      static async requestPermission(){return 'granted'}
      constructor(_title:string,opt:NotificationOptions){notices.push(opt.body||'')}
    }})
    Object.defineProperty(window,'showOpenFilePicker',{configurable:true,value:async()=>[{
      name:'wav-live.json',
      getFile:async()=>{
        const file=new File([source.raw],'wav-live.json',{type:'application/json'})
        const read=file.text.bind(file)
        file.text=async()=>{
          const contents=await read()
          source.reads++
          return contents
        }
        return file
      },
    }]})
  })
  await page.goto('/?lang=ko#/home?desk=live')
  const panel=page.locator('.live221')
  const row=(id:string)=>panel.locator('.automatic221 [data-id="'+id+'"]')
  async function sample(age:number,members:string[],complete=true){
    await page.evaluate(({age,members,complete})=>{
      const checkedAt=new Date(Date.now()-age).toISOString()
      ;(window as Source221).wavFixture.raw=JSON.stringify({version:1,group:'tripleS',complete,checkedAt,members})
    },{age,members,complete})
  }
  await sample(75_000,['S20','S23'])
  await panel.locator('#connect221').click()
  await expect(row('S20')).toHaveAttribute('data-state','live')
  await expect(row('S23')).toHaveAttribute('data-state','live')
  const notices=()=>page.evaluate(()=>(window as Source221).notices)
  await panel.getByRole('button',{name:'방송 알림 켜기'}).click()
  const refresh=panel.locator('#refresh221')
  await sample(40_000,[])
  await refresh.click()
  await expect(row('S20')).toHaveAttribute('data-state','pending')

  // Verify a real reread occurred before checking the unchanged result
  const reads=()=>page.evaluate(()=>(window as Source221).wavFixture.reads)
  const before=await reads()
  await refresh.click()
  await expect.poll(reads).toBeGreaterThan(before)
  await expect(row('S20')).toHaveAttribute('data-state','pending')
  expect(await notices()).toEqual([])
  await sample(2_000,[])
  await refresh.click()
  await expect(row('S20')).toHaveAttribute('data-state','ended')
  await expect(row('S23')).toHaveAttribute('data-state','ended')

  expect((await notices()).filter(n=>n.includes('종료 추정'))).toHaveLength(2)
  await sample(1_000,['S20'])
  await refresh.click()
  await expect(row('S20')).toHaveAttribute('data-state','live')
  await sample(0,[],false)
  await refresh.click()
  await expect(row('S20')).toHaveAttribute('data-state','unknown')
  expect((await notices()).filter(n=>n.includes('방송 확인'))).toHaveLength(1)
  expect(await notices()).toHaveLength(3)
  await panel.locator('#disconnect221').click()
  await expect(row('S20')).toHaveCount(0)
})

test('Home leads to Live Desk and a pasted start alert remains a private note',async({page})=>{
  await page.setViewportSize({width:360,height:800})
  await page.goto('/?lang=ko#/home')
  await page.locator('.short221 a').filter({hasText:'LIVE DESK'}).click()
  const panel=page.locator('.live221')
  await expect(panel).toBeVisible()
  await expect(page.locator('.head221 nav a[aria-current=page]')).toHaveText('LIVE DESK')
  const note=panel.locator('.notes221 [data-id="S01"]')
  const reading=panel.locator('.automatic221 [data-id="S01"]')
  const open=async()=>{
    const summary=panel.locator('.manual221 summary').first()
    if(!await summary.evaluate(el=>el.parentElement?.hasAttribute('open')))await summary.click()
  }
  await open()
  await panel.locator('#alert221').fill('SeoYeon이 WAV 여러분을 기다리고 있어요 💗')
  await panel.locator('#log221').click()
  await expect(note).toContainText('시작 알림')
  await expect(reading).toHaveCount(0)
  const storage=()=>page.evaluate(()=>JSON.stringify([localStorage,sessionStorage]))
  expect(await storage()).not.toContain('WAV 여러분을 기다리고 있어요')
  await page.reload()
  await open()
  await expect(note).toContainText('시작 알림')
  await expect(reading).toHaveCount(0)
  expect(await storage()).not.toContain('WAV 여러분을 기다리고 있어요')
  await expect.poll(()=>page.locator('.wavDesk221').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1)
})
