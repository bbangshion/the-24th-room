// Format labels at the point of display. Identifiers, numbers and source records stay intact.
const end = /\.(?=\s|$)|。/gu
const initials = /^(?:[a-z]\.)+[a-z]$|^(?:pt|vol|feat|ft|no|vs|mr|mrs|dr|etc|ver|prod|ep|st)$/iu
const protectedText = /^(?:https?:\/\/|mailto:|www\.|[\w.+-]+@)\S+|^(?:[0-9]+\.)+[0-9]+$|^[0-9]+$/iu

/** @param {string} text */
export function wording(text) {
  if (!text || !/[·.。]/u.test(text)) return text
  const label = text.replace(/[ \t　]*·[ \t　]*/gu, ' ')
  return label.replace(end, (dot, i) => {
    if (dot === '。') return label[i+1] && !/\s/u.test(label[i+1]) ? ' ' : ''
    if (!i || label[i - 1] === '.' || !/[\p{L}\p{N}%)}\]”’"'!?]/u.test(label[i - 1])) return dot
    const word = label.slice(0, i).match(/\S+$/u)?.[0] ?? ''
    if (initials.test(word) || protectedText.test(word)) return dot
    return ''
  })
}
