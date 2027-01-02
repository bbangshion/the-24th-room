import {expect,test} from '@playwright/test'
import {readFile} from 'node:fs/promises'

test('desktop stamp follows displayed MV and selected chart while a stale response cannot change it',async({page,isMobile})=>{
  const manifest=JSON.parse(await readFile('public/data/archive-os/current.json','utf8'))
  const origin='https://pulse.example.net'
  const syncedAt='2027-01-02T10:28:00.000Z'
  const measured='2027-01-02T11:29:00.000Z'
  const checkedAt='2027-01-02T11:30:40.000Z'
  const chart=(region:string,publishedAt:string)=>({
    region,publishedAt,checkedAt,tracks:[],
    source:'https://rss.marketingtools.apple.com/api/v2/'+region+'/music/most-played/100/songs.json',
  })
  let stale=false
  await page.clock.setFixedTime(new Date('2027-01-02T11:30:50.000Z'))
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort())
  await page.route('**/data/latest.json',async r=>{
    const response=await r.fetch()
    await r.fulfill({response,json:{...await response.json(),syncedAt}})
  })
  await page.route('**/data/os/mv.json*',r=>r.fulfill({json:[]}))
  await page.route('**/data/archive-os/current.json',r=>r.fulfill({json:{
    ...manifest,mediaBase:null,mirrorMonths:{},pulseBase:origin,pagesLive:undefined,appleCharts:undefined,
  }}))
  await page.route(origin+'/archive-pulse/v1',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{
    schema:1,objekt:null,
    videos:{at:stale?'2027-01-02T11:27:00.000Z':measured,until:'2027-01-02T12:00:00.000Z',
      value:[{id:'uqJ6GDJSyfY',title:'Andless Official MV',views:stale?27000000:28811835}]},
    charts:{schema:1,charts:[chart('kr','2027-01-02T11:28:00.000Z'),chart('jp','2027-01-02T11:30:00.000Z')]},
  }}))
  await page.goto('/#/home')
  await page.locator('.home-pulse-slot').scrollIntoViewIfNeeded()
  const pulse=page.locator('.live-pulse')
  const check=async(source:string,time:string)=>{
    for(const place of ['header','footer']){
      const stamp=page.locator(place+' .last-updated')
      await expect(stamp.locator('time')).toHaveText('2027.01.02 '+(isMobile?'19:28':time)+' KST')
      if(!isMobile)await expect(stamp).toHaveAttribute('data-source',source)
      else expect(await stamp.getAttribute('data-source')).toBeNull()
    }
  }
  await expect(pulse.locator('.pulse-mvs')).toContainText('28,811,835')
  await check('mv','20:29')
  await pulse.getByRole('button',{name:'일본',exact:true}).click()
  await expect(pulse.locator('.charts207 .heading207 time')).toContainText('20:30')
  await check('chart','20:30')
  await pulse.getByRole('button',{name:'한국',exact:true}).click()
  stale=true
  await pulse.locator('.pulse203 summary').click()
  await pulse.locator('.check2041 button').click()
  await expect(pulse.locator('.held2041')).toContainText('MV')
  await expect(pulse.locator('.pulse-mvs')).toContainText('28,811,835')
  await check('mv','20:29')
  await page.goto('/#/members')
  await expect(pulse).toHaveCount(0)
  await check('archive','19:28')
})
