/* Apply the platform's copy rules to the legacy renderer without altering its saved sources. */
const decoration = /[◆◇★☆\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0E\uFE0F]/gu
const ending = /[.。…]+(?=\s*(?:\n|$))/gu
function plain(node) {
  if (node.nodeType === 3) {
    if (node.parentElement?.closest('script,style,canvas,svg,[contenteditable],textarea')) return
    const original = node.nodeValue
    const clean = original.replace(decoration, '').replace(/[·•↗←→↑↓]/gu, ' ').replace(ending, '')
    if (original !== clean) node.nodeValue = clean
    return
  }
  if (node.nodeType !== 1 || node.matches('script,style,canvas,svg,textarea,[contenteditable]')) return
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) plain(walker.currentNode)
}
plain(document.body)
new MutationObserver(records => {
  for (const record of records) {
    if (record.type === 'characterData') plain(record.target)
    for (const added of record.addedNodes) plain(added)
  }
}).observe(document.body, { subtree:true, childList:true, characterData:true })

const wavWordStyle=document.createElement('style')
wavWordStyle.textContent='html body,html body *,html body *::before,html body *::after,html body ::placeholder{word-break:keep-all!important;overflow-wrap:anywhere}'
document.head.append(wavWordStyle)
