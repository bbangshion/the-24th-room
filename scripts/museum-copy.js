import { wording } from './platform-words.js'

// Only the standalone museum uses legacy DOM rendering.
const decoration = /[◆◇★☆\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0E\uFE0F]/gu
const skip = 'script,style,canvas,svg,pre,code,kbd,samp,textarea,[contenteditable],[data-source-text]'
const attributes = ['aria-label','title','alt','placeholder']
const label = value => wording(value.replace(decoration, '').replace(/[•↗←→↑↓]/gu,' '))
function plain(node) {
  if (node.nodeType === 3) {
    if (!node.parentElement || node.parentElement.closest(skip)) return
    const clean = label(node.nodeValue)
    if (clean !== node.nodeValue) node.nodeValue = clean
  } else if (node.nodeType === 1 && !node.closest(skip)) {
    for (const key of attributes) {
      const value = node.getAttribute(key)
      if (!value) continue
      const clean = label(value)
      if (clean !== value) node.setAttribute(key, clean)
    }
  }
}
function scan(node) {
  plain(node)
  if (node.nodeType !== 1 || node.closest(skip)) return
  const walk = document.createTreeWalker(node, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode: el => el.nodeType === 1 && el.matches(skip) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
  })
  while (walk.nextNode()) plain(walk.currentNode)
}
scan(document.body)
new MutationObserver(records => {
  for (const record of records) {
    if (record.type !== 'childList') plain(record.target)
    for (const added of record.addedNodes) scan(added)
  }
}).observe(document.body, { subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:attributes })

const wavWordStyle=document.createElement('style')
wavWordStyle.textContent='html body,html body *,html body *::before,html body *::after,html body ::placeholder{word-break:keep-all!important;overflow-wrap:anywhere} html:lang(ko) :is(p,figcaption,dd,li){word-spacing:.05em} main :is(article,section) p{line-height:1.75;text-wrap:pretty} main p+p{margin-block-start:.75em}'
document.head.append(wavWordStyle)
