import { byId, officialProfile } from '../registry.js'
import { currentCollection } from '../tour-routes.js'
import { birthdays } from './birthdays.js'
import { dayProgramme, koreanDate, kosmoBehind } from './programme.js'
import { escape, external, picture, wall, button, options, notifySave, attribution } from './shared.js'
import { portraitLink } from '../portrait-view.js'
import { subst } from './copy.js'
import { objektCopy } from '../objekt/copy.js'
import { dateMarkup } from '../exhibition/shared.js'

function doorway(ctx,key,route=key) {
  return `<li>${ctx.anchor(route,`<span>${ctx.words[key]}</span>`,'museum-door')}</li>`
}

async function atrium(host,ctx) {
  const {words:w,anchor,copy,visit,language,signal}=ctx
  const ob=objektCopy(ctx.locale)
  const now=new Date(),day=koreanDate(now)
  const today=dayProgramme(day,birthdays,now)
  const room=byId[today.choice]
  let season
  try {
    const response=await fetch(new URL('../exhibition/collections/'+currentCollection+'/edition.json',import.meta.url),{signal})
    if (response.ok) season=await response.json()
  } catch { /* The verified exhibition link remains usable. */ }
  if (signal.aborted) return
  const seasonTitle=season?.title||'ANDLESS'
  const supported=season?.subtitle?.[ctx.locale] || ''
  const resume=visit.last ? anchor(visit.last,w.last+' · '+byId[visit.last].code,'text-link') : ''
  const archiveLinks=(visit.complete?doorway(ctx,'finale'):'')+doorway(ctx,'collector')+
    `<li><button type="button" data-action="ticket" class="museum-door">${w.ticket}</button></li>`
  wall(host,ctx,'atrium',`<section class="atrium-feature" aria-label="${w.current}">
    <div class="atrium-feature-title">
      <p class="eyebrow">${w.current} <span lang="en">· ${escape(season?.number||'EXHIBITION 001')}</span></p>
      <h2 lang="en">${escape(seasonTitle)}</h2>
      ${supported?`<p>${escape(supported)}</p>`:''}
      <div class="museum-actions">${anchor('exhibition/'+currentCollection,copy.exhibitionGuide,'button button-entry')}
        ${anchor('book/'+currentCollection,w.book,'text-link')}${external(kosmoBehind,w.officialContext)}</div>
    </div>
    <figure class="atrium-print" style="--room-accent:${room.accent}">
      ${picture(room.id,ctx,'(max-width:700px) 54vw, 295px',true)}
      <figcaption><p class="eyebrow">${w.pick} · <time datetime="${day}">${day}</time></p>
        <h3 lang="en">${room.title}</h3><p>${room.code} · ${escape(room.name[language])}</p><p class="fine">${w.preservedPrint}</p>
        ${anchor(room.id,w.enterRoom,'text-link')}
        ${button('curator',w.save)}
        ${portraitLink(ctx,room.id)}${attribution([room.id],copy)}
      </figcaption>
    </figure>
  </section>
  <section class="atrium-queue"><p>${subst(w.progress,{count:visit.count})}</p>
    <div class="museum-actions">${anchor('map',copy.map,'text-link')}${resume}</div></section>
  <div class="atrium-queue"><p>${ob.museum}</p><div class="museum-actions">${anchor('objekt',ob.open,'text-link')}${anchor('objekt/daily',ob.daily,'text-link')}</div></div>
  <div class="atrium-directory">
    <details open><summary>${w.exhibit}</summary><ul>
       ${doorway(ctx,'constellation')}${doorway(ctx,'cinema')}${doorway(ctx,'time-gallery')}
       ${doorway(ctx,'tour','tours/'+currentCollection)}${doorway(ctx,'seasons','exhibitions')}
    </ul></details>
    <details><summary>${w.create}</summary><ul>${doorway(ctx,'dual')}${doorway(ctx,'personal')}${doorway(ctx,'studio')}</ul></details>
    <details><summary>${w.archive}</summary><ul>${archiveLinks}${doorway(ctx,'live-museum')}</ul></details>
  </div>`,{kicker:'THE LIVING MUSEUM'})
  host.querySelector('[data-local=curator]').addEventListener('click',()=>notifySave(ctx,ctx.store.keep({type:'curator',ref:room.id})),{signal})
}

function programmeLink(event,w,language) {
  const time=event.startsAt?.slice(11,16)
  const koreanTime=event.startsAtKst?.slice(11,16)
  return `<li>${external(event.url,event.title)} · ${w[event.kind]}
    <p class="fine">${w.localDate} ${dateMarkup(event.localDate,language)}${event.localUntil ? ' – '+dateMarkup(event.localUntil,language) : ''}${time ? ' '+time : ''}
    ${event.dateKst && event.timeZone!=='Asia/Seoul' ? ` · ${w.kst} ${dateMarkup(event.dateKst,language)}${koreanTime ? ' '+koreanTime : ''}` : ''}</p></li>`
}

function live(host,ctx) {
  const {words:w,copy,language,anchor}=ctx
  const now=new Date(),day=koreanDate(now),today=dayProgramme(day,birthdays,now)
  const room=byId[today.choice]
  const appearance={...ctx.appearance}
  const eventLinks=[
    ...today.sameBirthday.map(id=>({title:subst(w.birthday,{name:byId[id].name[language]}),url:officialProfile})),
    ...today.anniversaries.map(release=>({...release,url:release.music})),
  ]
  const tourNames={
    light:['빛과 그림자','Light & Shadow','光と影'],texture:['색과 재료','Color & Texture','色と素材'],
    motion:['움직임과 정적','Motion & Stillness','動きと静けさ'],andless:['ANDLESS 동선','The ANDLESS Journey','ANDLESS の順路'],
  }
  const starts={light:'s01',texture:'s04',motion:'s02',andless:'s01'}
  wall(host,ctx,'live-museum',`<div class="living-room">
    <section class="living-standings"><p class="eyebrow">${w.kst} · <time datetime="${day}">${day}</time></p>
       <h2>${w.event}</h2>
       ${eventLinks.length || today.performances.length ? `<ul>${eventLinks.map(e=>`<li>${external(e.url,e.title)}</li>`).join('')}
         ${today.performances.map(e=>programmeLink(e,w,language)).join('')}</ul>`:''}
       <p>${w.pick} · <span lang="en">${room.title}</span></p>
       ${anchor(room.id,w.enterRoom,'text-link')}
       <p>${w.tour} · ${tourNames[today.tour][ctx.locale]}</p>
       ${anchor(starts[today.tour],w.view,'text-link','',today.tour)}
       ${today.upcoming.length ? `<details><summary>${w.upcoming}</summary><ul>${today.upcoming.map(e=>programmeLink(e,w,language)).join('')}</ul></details>` : ''}
    </section>
    <form class="living-settings">
      <label>${w.mood}<select name="mode">${options(['basic','auto','night'],appearance.night?'night':appearance.mode,w)}</select></label>
      <label class="museum-check"><input type="checkbox" name="less" ${appearance.less?'checked':''}>${w.less}</label>
      <label class="museum-check"><input type="checkbox" name="still" ${appearance.still?'checked':''}>${w.still}</label>
    </form>
  </div>`,{intro:w.hoursNote})
  const form=host.querySelector('form')
  form.addEventListener('change',()=>{
    const mode=form.elements.mode.value
    ctx.setAppearance({mode:mode==='auto'?'auto':'basic',night:mode==='night',less:form.elements.less.checked,still:form.elements.still.checked})
  },{signal:ctx.signal})
}

export async function mount(host,route,ctx) {
  if (route==='atrium') await atrium(host,ctx)
  else live(host,ctx)
}
