// Only format display copy. Do not mutate source titles, user data, URLs or identifiers.
const initials = /^(?:[a-z]\.)+[a-z]$|^(?:pt|vol|feat|ft|no|vs|mr|mrs|dr|etc|ver|prod|ep|st)$/iu
const marks = /[ \t　]*[·・･•○◯●◦◎◉◌∙⋅‧⬤⚪⚫↗↖↘↙←→↑↓↔⇢➜➝➞➤‹›❮❯⟶⟵▶►][\ufe0f]?[ \t　]*/gu
/** @param {string} text */
export function wording(text) {
  if (!text) return text
  const label=text.replace(marks,' ')
  return label.replace(/\.+(?=\s|$)|。/gu,(dot,i)=>{
    if(dot==='。')return label[i+1]&&!/\s/u.test(label[i+1])?' ':''
    const token=label.slice(0,i).match(/\S+$/u)?.[0]??''
    if(dot==='.'&&initials.test(token))return dot
    return ''
  })
}
