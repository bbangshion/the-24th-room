import {test} from 'node:test'
import assert from 'node:assert/strict'
import {channelClip,combine,merge,jump,channels} from '../scripts/programs.mjs'
import data from '../src/data/programs.json' with {type:'json'}
test('series gate checks title, channel and date; old classifications cannot win',()=>{
 const v={channelId:Object.keys(channels)[0],id:'abcdefghijk',title:'마법소녀 정하연',date:'2026-12-01'}
 for(const patch of [{title:'other'},{channelId:'fake'},{date:'2026-02-30'}])assert.equal(channelClip({...v,...patch}),undefined)
 const item=channelClip(v)
 assert.deepEqual(combine([{id:v.id,kind:'fan'}],[item],'2026-12-22'),[item])
 assert.deepEqual(merge(data.sign,data.sign),merge(data.sign,[]))
 for(const x of data.sign)for(const [a,b] of x.windows||[])assert.ok(a<b&&b.slice(0,10)<=x.date)
})
test('notice year rollover, host and event type gates',()=>{
 const html='<table><tr><td class="subject"><a href="?no=132">[1/3 EVENT] tripleS 대면 팬사인회</a></td><td class="date">2026-12-20</td></tr></table>'
 assert.equal(jump(html)[0].date,'2027-01-03')
 assert.deepEqual(jump(html.replace('tripleS','other')),[])
})
import {sonySigns,japanWindows,hello,concerts} from '../scripts/programs.mjs'
test('seller notices separate dated performances from entry windows',()=>{
 const article='【日程】2027年2月13日(土) サイン会 【第1次応募受付】2026年12月16日(水)14:00～12月18日(金)14:00'
 const sony='callback('+JSON.stringify({items:[{article,title:'個別サイン会',id:123}]})+');'
 const [meeting]=sonySigns(sony)
 assert.equal(meeting.date,'2027-02-13')
 assert.deepEqual(japanWindows(sony)[meeting.source],[['2026-12-16 14:00','2026-12-18 14:00']])
 assert.deepEqual(japanWindows(sony.replaceAll('14:00','25:00')),{})
 const html='<title>tripleS</title><meta property="og:description" content="2026.12.02 (Wed) 19:00 KST Entry Period 2026.11.10 (Tue) 10:00 KST - 2026.11.12 (Thu) 17:00 KST Winner Announcement">'
 assert.equal(hello(html,1).date,'2026-12-02')
 assert.equal(hello(html,1).windows[0][1],'2026-11-12 17:00')
 assert.equal(hello(html.replace('tripleS','other'),1),undefined)
 assert.deepEqual(concerts(JSON.stringify({items:[{tourName:'test',liveItem:[{date:'2026.12.01',link:'https://example.org/'}]}]})),[])
})
