import { L } from '../i18n/inline183'

const stepLabels = {
  prev: ['이전', 'Prev', '前へ'],
  next: ['다음', 'Next', '次へ'],
  up: ['위로', 'Up', '上へ'],
  down: ['아래로', 'Down', '下へ'],
  earlier: ['앞으로', 'Earlier', '前へ'],
  later: ['뒤로', 'Later', '後へ']
} satisfies Record<string, [string, string, string]>

export function StepLabel205({ action }: { action: keyof typeof stepLabels }) {
  return <span className="plainStep205">{L(...stepLabels[action])}</span>
}
