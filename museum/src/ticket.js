import { loadRoom } from './stage.js'
import { localDay } from './journey.js'
import { W,H,rect,line } from './rooms/draw.js'

function ticketImage(room, date, dateLabel, t, language, rooms) {
  const end = room.id === 'room00'
  const artwork = end
    ? import('./exhibition/room-zero-art.js').then(({paintGallery})=>({
        paint(c) {
          c.save()
          c.scale(W/1000,H/640)
          paintGallery(c,rooms)
          c.restore()
        },
      }))
    : loadRoom(room.id)
  return artwork.then(async ({paint}) => {
    await Promise.allSettled([
      document.fonts?.load('72px "Room Serif"'),
      document.fonts?.load('italic 44px "Room Serif"'),
    ])
    const canvas = document.createElement('canvas')
    canvas.width = 1350
    canvas.height = 900
    const c = canvas.getContext('2d')
    if (!c) throw new Error('Ticket canvas unavailable')
    const ink = '#292820'
    const rule = '#827864'
    const mono = 'ui-monospace, monospace'
    const sans = language === 'ja' ? '"Noto Sans CJK JP",sans-serif' : '"Noto Sans CJK KR",sans-serif'
    rect(c,'#ebe4d2',0,0,1350,900)
    rect(c,room.accent,0,0,1350,13)
    line(c,rule,1,[46,91],[1304,91])
    line(c,rule,1,[46,803],[1304,803])
    c.fillStyle = ink
    c.font = `600 26px ${mono}`
    c.fillText('THE 24TH ROOM',47,66)
    c.textAlign = 'right'
    c.font = `24px ${mono}`
    c.fillText(end ? 'ROOM 00 · ANDLESS' : room.code + ' / 24',1303,66)

    const panel = {x:48,y:135,width:808,height:603}
    c.save()
    c.translate(panel.x,panel.y)
    c.scale(panel.width / W,panel.height / H)
    c.beginPath()
    c.rect(0,0,W,H)
    c.clip()
    paint(c,{value:room.rest,x:.5,y:.5,scroll:0,mobile:false})
    c.restore()

    line(c,rule,1,[48,753],[856,753])
    c.textAlign = 'left'
    c.fillStyle = ink
    c.font = `22px ${mono}`
    c.fillText(room.code,48,783)
    line(c,rule,1,[905,123],[1302,123])
    c.save()
    c.setLineDash([2,10])
    line(c,rule,1.5,[878,104],[878,790])
    c.restore()

    c.font = `400 24px ${sans}`
    c.fillText(end ? t.completionTicket : t.ticket,905,171,386)
    c.fillText(room.name[language],905,598,386)
    c.fillText(dateLabel,905,692,386)
    c.font = '400 114px "Room Serif", Georgia, serif'
    c.fillText(room.code,900,329,395)
    c.font = 'italic 62px "Room Serif", Georgia, serif'
    c.fillText(room.title,901,414,394)
    line(c,rule,1,[905,449],[1302,449])
    c.font = `30px ${mono}`
    c.fillText(date,904,738,395)
    c.font = `22px ${mono}`
    c.fillText('CREATED BY @bbangshion',47,855)
    c.textAlign = 'right'
    c.fillText('24 Girls · 24 Worlds · One Universe',1303,855,654)
    return new Promise((resolve,reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG unavailable')),'image/png'))
  })
}

function chooseLink(room, language) {
  const url = new URL(location.href)
  url.searchParams.set('lang',language)
  url.hash = '/' + room.id
  return url.href
}

export function mountTicket({dialog, language, t, rooms, visited, selected, complete}) {
  const controller = new AbortController()
  const {signal} = controller
  const panel = dialog.querySelector('.ticket-placeholder')
  panel.className = 'ticket-body'
  panel.removeAttribute('role')
  const final = {id:'room00',code:'00',name:{ko:'전시 관람 완료',en:'Exhibition completed',ja:'全室鑑賞'},title:'We Are One',accent:'#a26d50'}
  const choice = `<label class="ticket-form">${t.ticketChoose}
    <select id="ticket-room">${rooms.map(room => `<option value="${room.id}" ${room.id===selected?'selected':''}>${room.code} · ${room.name[language]} / ${room.title}</option>`).join('')}</select>
  </label>`
  panel.innerHTML = `${complete ? '' : choice}
    <img class="ticket-image" alt="${complete ? t.completionTicket : t.ticketPreview}" width="1350" height="900">
    <div class="ticket-buttons">
      <button type="button" class="button button-entry" id="save-ticket" disabled>${t.ticketSave}</button>
      <button type="button" class="text-link" id="share-ticket" disabled>${t.share}</button>
      <button type="button" class="text-link" id="keep-ticket" data-action="museum-save" data-item="ticket" disabled>${t.collectWork}</button>
      <button type="button" class="text-link" id="retry-ticket" hidden>${t.ticketRetry}</button>
    </div>
    <p class="ticket-status" role="status" aria-live="polite"></p>
    <input class="ticket-copy" type="url" aria-label="${t.shareLink}" readonly hidden>`
  const select = panel.querySelector('select')
  const preview = panel.querySelector('img')
  const save = panel.querySelector('#save-ticket')
  const share = panel.querySelector('#share-ticket')
  const keep = panel.querySelector('#keep-ticket')
  const retry = panel.querySelector('#retry-ticket')
  const status = panel.querySelector('.ticket-status')
  const copy = panel.querySelector('.ticket-copy')
  let job = 0, imageUrl, file, room

  function clearImage() {
    if (imageUrl) URL.revokeObjectURL(imageUrl)
    imageUrl = file = null
    preview.removeAttribute('src')
    preview.hidden = true
    save.disabled = true
    share.disabled = true
    keep.disabled = true
  }

  async function make() {
    const sequence = ++job
    clearImage()
    retry.hidden = copy.hidden = true
    room = complete ? final : rooms.find(entry=>entry.id===select.value)
    status.textContent = t.ticketPending
    const date = visited[room.id] || localDay()
    try {
      const blob = await ticketImage(room,date,visited[room.id]?t.visitDate:t.issueDate,t,language,rooms)
      if (signal.aborted || sequence!==job) return
      const name = `the-24th-room-${room.id}-${date}.png`
      file = new File([blob],name,{type:'image/png'})
      imageUrl = URL.createObjectURL(blob)
      preview.src = imageUrl
      preview.hidden = false
      save.disabled = false
      share.disabled = false
      keep.dataset.ref = room.id
      keep.disabled = false
      let filesSupported = false
      try { filesSupported = navigator.canShare?.({files:[file]}) } catch { /* Fall back to a link. */ }
      share.textContent = filesSupported ? t.share : navigator.share ? t.shareLink : t.copyLink
      status.textContent = ''
    } catch {
      if (signal.aborted || sequence!==job) return
      status.textContent = t.ticketFail
      retry.hidden = false
    }
  }

  save.addEventListener('click',()=>{
    if (!imageUrl || !file) return
    const download = document.createElement('a')
    download.href = imageUrl
    download.download = file.name
    panel.append(download)
    download.click()
    download.remove()
    status.textContent = t.ticketSaved
  },{signal})

  share.addEventListener('click',async ()=>{
    if (!file) return
    const sequence = job
    const url = chooseLink(room,language)
    const link = {title:`${room.code} · ${room.title} / THE 24TH ROOM`,url}
    try {
      if (navigator.share && navigator.canShare?.({files:[file]})) {
        await navigator.share({title:link.title, files:[file]})
      } else if (navigator.share) {
        await navigator.share(link)
      } else {
        await navigator.clipboard.writeText(url)
        if (!signal.aborted && sequence===job) status.textContent = t.linkCopied
      }
    } catch (error) {
      if (signal.aborted || sequence!==job || error.name==='AbortError') return
      copy.value = url
      copy.hidden = false
      copy.select()
      status.textContent = navigator.share ? t.shareFail : t.copyFail
    }
  },{signal})

  select?.addEventListener('change',make,{signal})
  retry.addEventListener('click',make,{signal})
  dialog.addEventListener('close',()=>{
    if (dialog.open && panel.isConnected) return
    controller.abort()
    clearImage()
  },{signal,once:true})
  make()
}
