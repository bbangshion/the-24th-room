import ts from 'typescript'
import { load } from 'cheerio'

const apollo = 'https://apollo.cafe'
const irrelevant = new Set(['leaderboard','userRanking','user','users','address','topVotes','topUsers','profileImageUrl','body','bannerImageUrl','imageUrl','contractOutlink','pollViewMetadata','resultImageUrl','txImageUrl','choiceImageUrl'])
const propertyName = node => (ts.isIdentifier(node) || ts.isStringLiteral(node) || ts.isNumericLiteral(node)) ? node.text : undefined
function reference(node) {
  if (ts.isElementAccessExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === '$R' && ts.isNumericLiteral(node.argumentExpression)) return node.argumentExpression.text
}

function literals(html) {
  const $ = load(html)
  const objects = []
  const refs = new Map()
  $('script:not([src])').each((_,script) => {
    const code = $(script).text()
    if (!code.includes('entireStartDate:') && !code.includes('voteResults:') && !code.includes('choices:')) return
    const file = ts.createSourceFile('apollo.js',code,ts.ScriptTarget.ESNext,true,ts.ScriptKind.JS)
    const walk = node => {
      if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.EqualsToken) {
        const key = reference(node.left)
        if (key !== undefined) refs.set(key,node.right)
      }
      if (ts.isObjectLiteralExpression(node)) objects.push(node)
      ts.forEachChild(node,walk)
    }
    walk(file)
  })

  function read(node, active = new Set()) {
    if (!node || active.has(node)) return
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text
    if (ts.isNumericLiteral(node)) return Number(node.text)
    if (node.kind === ts.SyntaxKind.TrueKeyword) return true
    if (node.kind === ts.SyntaxKind.FalseKeyword) return false
    if (node.kind === ts.SyntaxKind.NullKeyword) return null
    if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.ExclamationToken) return !read(node.operand,active)
    if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.MinusToken) return -read(node.operand,active)
    active.add(node)
    let value
    const ref = reference(node)
    if (ref !== undefined) value = read(refs.get(ref),active)
    else if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.EqualsToken) value = read(node.right,active)
    else if (ts.isParenthesizedExpression(node)) value = read(node.expression,active)
    else if (ts.isArrayLiteralExpression(node)) value = node.elements.map(entry=>read(entry,active))
    else if (ts.isNewExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'Date') value = read(node.arguments?.[0],active)
    else if (ts.isObjectLiteralExpression(node)) value = Object.fromEntries(node.properties.flatMap(prop => {
      if (!ts.isPropertyAssignment(prop)) return []
      const name = propertyName(prop.name)
      return name && !irrelevant.has(name) ? [[name,read(prop.initializer,active)]] : []
    }))
    active.delete(node)
    return value
  }
  const has = (object,...keys) => keys.every(key => object.properties.some(prop=>ts.isPropertyAssignment(prop) && propertyName(prop.name)===key))
  return { has, objects, read }
}

const isAmount = value => Number.isSafeInteger(value) && value >= 0
const iso = value => typeof value === 'string' && /^\d{4}-\d\d-\d\dT/.test(value) && Number.isFinite(Date.parse(value))
const clean = value => typeof value === 'string' ? value.replace(/<br\s*\/?\s*>/gi,' ').replace(/<\/?(?:p|span|b|strong|em|i)[^>]*>/gi,' ').replace(/[◆◇★\uFE0F\p{Extended_Pictographic}\p{Cc}]/gu,' ').replace(/\s+/g,' ').trim().replace(/[.。]+$/u,'') : ''
const normalizedName = name => name.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
const list = value => Array.isArray(value) ? value.filter(Boolean) : []

export function candidateMembers(text, roster) {
  const codes = [...text.matchAll(/\bS(0?[1-9]|1\d|2[0-4])\b/gi)].map(match=>`S${match[1].padStart(2,'0')}`)
  const fragments = text.split(/[&/、,;+·]|\s+[x×]\s+|\s+/i).map(word=>normalizedName(word.trim()))
  fragments.push(normalizedName(text.trim()))
  const members = roster.filter(member=>[member.ko,member.en,member.fullName,member.fullNameEn,member.ja].some(name=>name && fragments.includes(normalizedName(name))))
  return [...new Set([...codes,...members.map(member=>member.id)])].sort()
}

export function parseGravityIndex(html) {
  const $ = load(html)
  const ids = new Set()
  $('a[href]').each((_,node) => {
    const href = $(node).attr('href')
    const match = /^\/gravity\/triples\/(\d+)(?:\/|\?|$)/i.exec(href || '')
    if (match) ids.add(Number(match[1]))
  })
  if (!ids.size) throw new Error('Apollo Gravity index has no tripleS records')
  return [...ids]
}

export function parseGravityPage(html, id, roster) {
  const { has,objects,read } = literals(html)
  const main = objects.find(object=>has(object,'entireStartDate','pollType','artist','polls') && read(object)?.id === id)
  if (!main) throw new Error(`COSMO Gravity ${id} details unavailable`)
  const data = read(main)
  if (String(data.artist).toLowerCase() !== 'triples' || !iso(data.entireStartDate) || !clean(data.title)) throw new Error(`Invalid COSMO Gravity ${id}`)
  const source = `${apollo}/gravity/tripleS/${id}`
  const result = clean(data.result?.resultTitle)
  const pollChoices = objects.filter(object=>has(object,'choices','startDate','endDate')).map(object=>read(object))
  const meta = objects.find(object=>has(object,'gravity','polls','pollId'))
  const schedule = meta ? list(read(meta)?.polls) : []
  const polls = [...new Map([...schedule.map(poll=>[poll.cosmoId,{...poll,id:poll.cosmoId}]),...list(data.polls).map(poll=>[poll.id,poll])]).values()]
    .filter(poll=>Number.isInteger(poll.id)).sort((a,b)=>a.id-b.id).map(poll=>{
    const full = pollChoices.find(value=>value.id===poll.id)
    const summary = poll.result
    const finals = list(summary?.voteResults)
    const names = [
      ...finals.map(row=>clean(row?.votedChoice?.choiceName)),
      ...list(full?.choices).map(row=>clean(row.title)),
    ].filter(Boolean)
    const choices = [...new Set(names)].map(name=>{
      const vote = finals.find(row=>clean(row?.votedChoice?.choiceName)===name)
      const code=list(full?.choices).find(row=>clean(row.title)===name)?.id
      return { title:name, members:candidateMembers(name,roster),
        ...(typeof code==='string'&&/^[a-z0-9_-]{1,96}$/i.test(code)?{chainId:code}:{}),
        como:isAmount(vote?.votedChoice?.comoUsed) ? vote.votedChoice.comoUsed : null,
        selected:result && normalizedName(result) === normalizedName(name) ? true : undefined }
    })
    const total = isAmount(summary?.totalComoUsed) ? summary.totalComoUsed : null
    const reported = choices.filter(choice=>choice.como !== null)
    // Some early COSMO pages repeat the entire event total on a single day.
    const dayTotal = total !== null && reported.length && reported.reduce((sum,choice)=>sum + choice.como,0) !== total && schedule.length > 1
      ? null : total
    return { id:`cosmo-poll-${poll.id}`, title:clean(poll.titleKo || poll.title) || clean(data.title), start:iso(poll.startDate)?poll.startDate:undefined,
      end:iso(poll.endDate)?poll.endDate:undefined,totalComo:dayTotal,choices,source:schedule.length > 1 ? `${source}?poll=${poll.id}` : source }
  })
  const windows = polls.map(poll=>poll.end).filter(Boolean).sort()
  const category = /grand/i.test(data.type) ? 'grand' : /special/i.test(data.type) || /badge war|배지전쟁|valentine|christmas|크리스마스|halloween|할로윈/i.test(data.title) ? 'special' : 'event'
  return {
    id:`cosmo-${id}`,category,publishedCategory:clean(data.type) || undefined,title:clean(data.title),topic:clean(data.description) || undefined,
    start:data.entireStartDate,end:windows.at(-1) || (iso(data.entireEndDate) ? data.entireEndDate : undefined),result:result || undefined,polls,
    members:[...new Set(polls.flatMap(poll=>poll.choices.flatMap(choice=>choice.members)))].sort(),targets:[],source,
  }
}

export function numberGravities(items) {
  const ordered = [...items].sort((a,b)=>a.start.localeCompare(b.start) || a.id.localeCompare(b.id,undefined,{numeric:true}))
  return ordered.map((row,index)=>({...row,number:index+1})).reverse()
}
