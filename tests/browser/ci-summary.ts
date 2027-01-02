import { appendFileSync } from 'node:fs'
import { stripVTControlCharacters } from 'node:util'
import type { Reporter, TestCase, TestResult } from '@playwright/test/reporter'

export default class Summary implements Reporter {
  private issues=new Map<string,string>()
  onTestEnd(test:TestCase,result:TestResult) {
    if(result.status==='passed') { this.issues.delete(test.id); return }
    if(!['failed','timedOut','interrupted'].includes(result.status))return
    const title=test.titlePath().filter(Boolean).join(' / ')
    const detail=stripVTControlCharacters(result.error?.message || result.status)
      .replace(/https?:\/\/[^\s"']+/g,'[URL]').replaceAll('`',"'").slice(0,1100)
    const width=detail.match(/\bat (\d{3,4})\b/)?.[1]
    const reason=detail.includes('outside viewport')?'화면 밖으로 벗어난 항목':
      detail.includes('clipped')?'글자 또는 버튼 잘림':detail.includes('overlaps')?'버튼 겹침':
      detail.includes('page overflow')?'페이지 가로 넘침':''
    const place=test.location.file.replaceAll('\\','/').split('/').pop()
    const hint=reason?[place+'#'+test.location.line,width?width+'px':'',reason].filter(Boolean).join('  ')+'\n':''
    const text=hint+title+' (attempt '+(result.retry+1)+')\n'+detail
    this.issues.set(test.id,text)
    if(process.env.GITHUB_STEP_SUMMARY) {
      try{appendFileSync(process.env.GITHUB_STEP_SUMMARY,'\n#### Browser check attempt\n\n```text\n'+text+'\n```\n')}
      catch { console.warn('Could not write the browser step summary.') }
    }
  }
  onEnd(){
    if(this.issues.size)console.log('\nBrowser checks still failing:\n'+[...this.issues.values()].map(s=>s.split('\n').map(l=>'  | '+l).join('\n')).join('\n'))
  }
}
