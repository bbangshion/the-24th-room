import { analyzeChemistry, buildChemistryIndex } from './model'
import type { ChemistryIndex } from './model'
import type { ChemistryMessage, ChemistryReply } from './protocol'

let index: ChemistryIndex | undefined
self.addEventListener('message', (event: MessageEvent<ChemistryMessage>) => {
  const message = event.data
  if (message.type === 'init') {
    index = buildChemistryIndex(message.input)
    return
  }
  let reply: ChemistryReply
  try {
    if (!index) throw new Error('Chemistry index is unavailable')
    reply = { id:message.id,result:analyzeChemistry(index,message.pair,message.today) }
  } catch {
    reply = { id:message.id,failed:true }
  }
  self.postMessage(reply)
})
