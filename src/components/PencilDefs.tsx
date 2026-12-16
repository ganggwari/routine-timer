/**
 * 색연필 느낌에 쓰는 SVG 필터. 앱에 한 번만 둔다.
 * pencil-wob: 선을 살짝 흔들어 손으로 그은 것처럼(물고기·수초). pencil-edge: 넓은 테두리용, 끊기지 않게 더 완만하게.
 * pencil-grain: 칠에 세로로 긴 연필 결.
 */
export function PencilDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <defs>
        <filter id="pencil-wob">
          <feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="4" />
          <feDisplacementMap in="SourceGraphic" scale="2.6" />
        </filter>
        <filter id="pencil-edge" x="-2%" y="-10%" width="104%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="1" seed="4" />
          <feDisplacementMap in="SourceGraphic" scale="1.6" />
        </filter>
        <filter id="pencil-grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.2 .2" numOctaves="2" seed="9" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2 1.7" result="m" />
          <feComposite in="SourceGraphic" in2="m" operator="in" />
        </filter>
      </defs>
    </svg>
  )
}
