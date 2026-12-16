import { useId } from 'react'
import { parts } from '@/lib/fish'

// 색연필 팔레트. 연필 선은 갈색, 눈은 모든 색에서 같은 검정 + 흰 하이라이트
const INK = '#55412F'
const PINK = '#F2A3B6'
const MINT = '#A9CDB0'
const BERRY = '#9C5A72'
// 색별 [몸통, 포인트]
const TONE_COLORS: [string, string][] = [[PINK, MINT], [MINT, PINK], [BERRY, '#F2C1CD']]

/** 모양별 몸통 도형(꼬리 제외), 무늬는 이 도형 안에만 그린다 */
const BODY = [
  (p: React.SVGProps<SVGCircleElement>) => <circle r="28" {...p} />,
  (p: React.SVGProps<SVGCircleElement>) => <circle r="30" {...p} />,
  (p: React.SVGProps<SVGEllipseElement>) => <ellipse rx="34" ry="15" {...p} />,
  (p: React.SVGProps<SVGEllipseElement>) => <ellipse cx="6" rx="24" ry="15" {...p} />,
]
/** 모양별 꼬리(베타는 꼬리 + 등지느러미). a = 몸통색, b = 포인트색 */
function Tail({ kind, a, b, ...p }: { kind: number; a: string; b: string } & React.SVGProps<SVGPathElement>) {
  if (kind === 0) return <path d="M-24,0 L-46,-17 Q-40,0 -46,17 Z" fill={a} {...p} />
  if (kind === 1) return <path d="M-26,0 L-42,-9 L-42,9 Z" fill={a} {...p} />
  if (kind === 2) return <path d="M-26,0 L-46,-14 L-46,14 Z" fill={a} {...p} />
  return (
    <>
      <path d="M-14,0 C-34,-34 -62,-26 -58,0 C-62,26 -34,34 -14,0 Z" fill={b} {...p} />
      <path d="M-4,-12 C0,-34 18,-34 22,-14 Z" fill={b} {...p} />
    </>
  )
}
const STRIPES = [[-14, -3, 8], [-14, -3, 8], [-16, -4, 8], [-8, 4, 16]]
const DOTS = [
  [[-10, -9, 4], [-14, 6, 5], [2, 12, 3.5], [-2, -16, 3]],
  [[-8, -12, 4], [-14, 6, 5], [2, 12, 3.5], [-2, 0, 3]],
  [[-18, -4, 4], [-6, 5, 3.5], [6, -7, 3.5], [-22, 6, 3]],
  [[-4, -4, 3.5], [4, 6, 3.5], [14, 4, 3], [-8, 6, 3]],
]
const EYE = [[14, -6, 3.5], [16, -6, 4], [25, -3, 3], [20, -3, 3.2]]
const GILL = ['M10,-20 q5,18 0,38', 'M10,-20 q5,18 0,38', 'M18,-11 q5,10 0,22', 'M12,-11 q5,10 0,22']

/** 물고기 한 마리(색연필). sil 이면 못 만난 종: 바깥 윤곽만 점선 */
export function FishArt({ s, sil = false, className }: { s: number; sil?: boolean; className?: string }) {
  const { kind, pat, tone } = parts(s)
  const [a, b] = TONE_COLORS[tone]
  const id = 'f' + useId().replace(/:/g, '')
  const Body = BODY[kind]
  // 바깥 윤곽만: 두 배 굵기로 긋고 도형 안쪽을 마스크로 지운다 → 몸통·꼬리가 겹친 곳 선이 사라진다
  const line = { fill: 'none', stroke: INK, strokeWidth: 3.4, strokeLinejoin: 'round', strokeLinecap: 'round', ...(sil && { strokeDasharray: '4 4' }) } as const
  const outline = (
    <>
      <mask id={id + 'm'} maskUnits="userSpaceOnUse" x="-80" y="-60" width="140" height="120">
        <rect x="-80" y="-60" width="140" height="120" fill="#fff" />
        <Tail kind={kind} a="#000" b="#000" />
        <Body fill="#000" />
      </mask>
      <g mask={`url(#${id}m)`}>
        <Tail kind={kind} a="none" b="none" {...line} />
        <Body {...line} />
      </g>
    </>
  )
  return (
    <svg viewBox="-66 -40 112 80" className={className ?? 'block w-full'} aria-hidden="true">
      {sil ? (
        <g filter="url(#pencil-wob)" opacity=".5">{outline}</g>
      ) : (
        <g filter="url(#pencil-wob)">
          <clipPath id={id}><Body /></clipPath>
          <g filter="url(#pencil-grain)">
            <Tail kind={kind} a={a} b={b} />
            <Body fill={a} />
            <g clipPath={`url(#${id})`}>
              {pat === 0 && <ellipse cx="-2" cy="7" rx="10" ry="6" fill={b} transform="rotate(-20 -2 7)" />}
              {pat === 1 && STRIPES[kind].map((x) => <rect key={x} x={x} y="-40" width="6" height="80" fill={b} />)}
              {pat === 2 && DOTS[kind].map(([x, y, r]) => <circle key={x + ',' + y} cx={x} cy={y} r={r} fill={b} />)}
            </g>
          </g>
          {outline}
          <path d={GILL[kind]} fill="none" stroke={INK} strokeWidth="1" opacity=".5" />
          <circle cx={EYE[kind][0]} cy={EYE[kind][1]} r={EYE[kind][2] + 0.4} fill={INK} />
          <circle cx={EYE[kind][0] + 1} cy={EYE[kind][1] - 1} r="1" fill="#fff" />
          {kind === 1 && <path d="M26,6 q4,3 0,6" stroke={INK} strokeWidth="2" fill="none" strokeLinecap="round" />}
        </g>
      )}
    </svg>
  )
}
