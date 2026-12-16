import { useMemo } from 'react'
import { FishArt } from '@/components/FishArt'
import { cn } from '@/lib/utils'
import { FISH_PER_SESSION, rng, sessionFish } from '@/lib/fish'

const LANES = [8, 56, 32, 62, 20, 44]

/** 물고기들의 종·크기·헤엄 속도. seed 가 같으면 항상 같다. */
function makeFish(species: number[], seed: number) {
  const r = rng(seed ^ 0x9e3779b9)
  return species.map((s, i) => {
    const size = 52 + Math.floor(r() * 20)
    return { s, top: LANES[i % LANES.length], size, dur: 22 + r() * 14, delay: -r() * 30, bob: 2.6 + r() * 2, range: 100 - size / 3.4 - 4, still: 6 + r() * 60 }
  })
}

/** 바닥의 모래와 수초(색연필). 대기 중에도 수조 자리를 지켜서 시작할 때 화면이 밀리지 않게 한다 */
function Plants() {
  return (
    <svg viewBox="0 0 390 96" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 bottom-0 h-24 w-full" aria-hidden="true">
      <path d="M0 80 C 90 70, 200 92, 390 76 L390 96 L0 96 Z" fill="#E2C79C" opacity=".85" filter="url(#pencil-grain)" />
      <g fill="none" stroke="#6F9C6A" strokeLinecap="round" strokeWidth="6" filter="url(#pencil-wob)">
        <g className="weed" style={{ '--sway': '7s' } as React.CSSProperties}>
          <path d="M40 96 C 30 74, 50 58, 38 30" />
          <path d="M50 96 C 58 76, 46 62, 56 44" opacity=".7" />
          <path d="M32 96 C 24 84, 34 72, 26 60" opacity=".7" />
        </g>
        <g className="weed" style={{ '--sway': '9s' } as React.CSSProperties}>
          <path d="M206 96 C 200 86, 212 78, 205 66" opacity=".7" />
        </g>
        <g className="weed" style={{ '--sway': '8s' } as React.CSSProperties}>
          <path d="M338 96 C 348 72, 328 56, 342 22" />
          <path d="M328 96 C 320 78, 334 66, 324 50" opacity=".7" />
          <path d="M350 96 C 358 84, 348 74, 356 62" opacity=".7" />
        </g>
      </g>
    </svg>
  )
}

/**
 * count 마리가 헤엄치는 수조. 수조 안에서만 움직이고 글자는 올리지 않는다.
 * species 를 주면 세션 물고기 대신 그 종들이 헤엄친다(하루를 마쳤을 때 오늘 담은 물고기).
 * caption 은 물고기가 없으면 가운데, 있으면 위쪽에 보인다.
 */
export function Aquarium({ count, seed, caption, species, paused }: { count: number; seed: number; caption?: string; species?: number[]; paused?: boolean }) {
  const key = species?.join(',')
  // eslint-disable-next-line react-hooks/exhaustive-deps -- key 가 species 내용을 대신한다
  const fish = useMemo(() => makeFish(species ?? sessionFish(seed), seed), [seed, key])
  const n = Math.min(species ? species.length : count, FISH_PER_SESSION)
  return (
    <div
      // 일시정지면 물고기·거품·수초가 그 자리에 멈춘다
      className={cn('pencil-edge relative h-[36dvh] min-h-44 shrink-0 overflow-hidden rounded-[28px]', n ? 'water' : 'water-faint', paused && 'tank-paused')}
      role="img"
      aria-label={`${n ? `수조: 물고기 ${n}마리` : '빈 수조'}${caption ? `. ${caption}` : ''}`}
    >
      <Plants />
      {caption && <p className={cn('absolute inset-x-0 px-5 text-center text-[15px] text-muted-foreground', n ? 'top-3' : 'top-[42%]')}>{caption}</p>}
      <span className="bubble absolute bottom-2 left-[18%] size-2 rounded-full border border-[#55412F]/50 bg-white/40" style={{ '--dur': '8s', '--delay': '0s' } as React.CSSProperties} />
      <span className="bubble absolute bottom-2 left-[52%] size-1.5 rounded-full border border-[#55412F]/50 bg-white/40" style={{ '--dur': '6s', '--delay': '-3s' } as React.CSSProperties} />
      <span className="bubble absolute bottom-2 left-[83%] size-2.5 rounded-full border border-[#55412F]/50 bg-white/40" style={{ '--dur': '9s', '--delay': '-5s' } as React.CSSProperties} />
      {fish.slice(0, n).map((f, i) => (
        <div
          key={i}
          className="fish-swim absolute"
          style={{ top: `${caption ? 16 + f.top * 0.8 : f.top}%`, /* 위쪽 caption 과 겹치지 않게 아래로 */ width: f.size, '--dur': `${f.dur}s`, '--delay': `${f.delay}s`, '--range': `${f.range}%`, '--still': `${f.still}%` } as React.CSSProperties}
        >
          <div className="fish-bob" style={{ '--bob': `${f.bob}s` } as React.CSSProperties}>
            <FishArt s={f.s} />
          </div>
        </div>
      ))}
    </div>
  )
}
