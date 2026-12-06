import type { ReactNode } from 'react'
import { t } from '../../i18n/locale'
import { toggleOrientation, useOrientation } from './orientation'
import { useHolographicTilt } from './useHolographicTilt'
import './hologram.css'

export const foilClasses = ['First', 'Special', 'Double', 'Premier'] as const
export type FoilClass = typeof foilClasses[number]

export function HolographicObjektCard({ klass, children, className = '' }: {
  klass: string
  children: ReactNode
  className?: string
}) {
  const tilt = useHolographicTilt()
  const klassName = foilClasses.find(value => value.toLowerCase() === klass.trim().toLowerCase())?.toLowerCase() ?? 'standard'
  return <span className={`holo-card ${className}`} data-foil={klassName} {...tilt}>
    <span className="holo-face">{children}<span className="holo-foil" aria-hidden/><span className="holo-glare" aria-hidden/></span>
  </span>
}

export function OrientationControl() {
  const state = useOrientation()
  return <span className="holo-setting">
    <button type="button" className="button outline" aria-pressed={state === 'on'} disabled={state === 'pending'} onClick={() => void toggleOrientation()}>
      {state === 'on' ? t('기기 기울기 끄기') : t('기기 기울기 켜기')}
    </button>
    {state === 'denied' && <small role="status">{t('기기 기울기 접근이 허용되지 않았어요')}</small>}
    {state === 'unavailable' && <small role="status">{t('이 브라우저에서는 기기 기울기를 사용할 수 없어요')}</small>}
  </span>
}
