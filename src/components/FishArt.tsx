import { useId } from 'react'
import { parts } from '@/lib/fish'

const PINK = '#FC6790'
const MINT = '#C7DDC5'
const BERRY = '#4A1028'
const SIL = '#C9DCE5'
// 색별 [몸통, 포인트, 눈]
const TONE_COLORS: [string, string, string][] = [[PINK, MINT, BERRY], [MINT, PINK, BERRY], [BERRY, PINK, '#fff']]

/** 모양별 몸통 도형(꼬리 제외), 무늬는 이 도형 안에만 그린다 */
const BODY = [
  (f: string) => <circle r="28" fill={f} />,
  (f: string) => <circle r="30" fill={f} />,
  (f: string) => <ellipse rx="34" ry="15" fill={f} />,
  (f: string) => <ellipse cx="6" rx="24" ry="15" fill={f} />,
]
const STRIPES = [[-14, -3, 8], [-14, -3, 8], [-16, -4, 8], [-8, 4, 16]]
const DOTS = [
  [[-10, -9, 4], [-14, 6, 5], [2, 12, 3.5], [-2, -16, 3]],
  [[-8, -12, 4], [-14, 6, 5], [2, 12, 3.5], [-2, 0, 3]],
  [[-18, -4, 4], [-6, 5, 3.5], [6, -7, 3.5], [-22, 6, 3]],
  [[-4, -4, 3.5], [4, 6, 3.5], [14, 4, 3], [-8, 6, 3]],
]

/** 물고기 한 마리. sil 이면 못 만난 종의 실루엣 */
export function FishArt({ s, sil = false, className }: { s: number; sil?: boolean; className?: string }) {
  const { kind, pat, tone } = parts(s)
  const [a0, b0, e0] = TONE_COLORS[tone]
  const a = sil ? SIL : a0
  const b = sil ? SIL : b0
  const id = 'c' + useId().replace(/:/g, '')
  const tail = [
    <path key="t" d="M-24,0 L-46,-17 Q-40,0 -46,17 Z" fill={a} />,
    <path key="t" d="M-26,0 L-42,-9 L-42,9 Z" fill={a} />,
    <path key="t" d="M-26,0 L-46,-14 L-46,14 Z" fill={a} />,
    <g key="t"><path d="M-14,0 C-34,-34 -62,-26 -58,0 C-62,26 -34,34 -14,0 Z" fill={b} /><path d="M-4,-12 C0,-34 18,-34 22,-14 Z" fill={b} /></g>,
  ][kind]
  const eye = [[14, -6, 3.5], [16, -6, 4], [25, -3, 3], [20, -3, 3.2]][kind]
  return (
    <svg viewBox="-66 -40 112 80" className={className ?? 'block w-full'} aria-hidden="true">
      <defs><clipPath id={id}>{BODY[kind]('#000')}</clipPath></defs>
      {tail}
      {BODY[kind](a)}
      <g clipPath={`url(#${id})`}>
        {pat === 0 && <ellipse cx="-2" cy="7" rx="10" ry="6" fill={b} transform="rotate(-20 -2 7)" />}
        {pat === 1 && STRIPES[kind].map((x) => <rect key={x} x={x} y="-40" width="6" height="80" fill={b} />)}
        {pat === 2 && DOTS[kind].map(([x, y, r]) => <circle key={x + ',' + y} cx={x} cy={y} r={r} fill={b} />)}
      </g>
      {!sil && <circle cx={eye[0]} cy={eye[1]} r={eye[2]} fill={e0} />}
      {!sil && kind === 1 && <path d="M26,6 q4,3 0,6" stroke={e0} strokeWidth="2.5" fill="none" strokeLinecap="round" />}
    </svg>
  )
}
