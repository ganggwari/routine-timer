import { useMemo } from 'react'
import { FishArt } from '@/components/FishArt'
import { FISH_PER_SESSION, rng, sessionFish } from '@/lib/fish'

const LANES = [8, 56, 32, 62, 20, 44]

/** 이번 세션 물고기 6마리의 종·크기·헤엄 속도. seed 가 같으면 항상 같다. */
function makeFish(seed: number) {
  const species = sessionFish(seed)
  const r = rng(seed ^ 0x9e3779b9)
  return species.map((s, i) => {
    const size = 52 + Math.floor(r() * 20)
    return { s, top: LANES[i % LANES.length], size, dur: 22 + r() * 14, delay: -r() * 30, bob: 2.6 + r() * 2, range: 100 - size / 3.4 - 4, still: 6 + r() * 60 }
  })
}

/** count 마리가 헤엄치는 수조. 수조 안에서만 움직이고 글자는 올리지 않는다. */
export function Aquarium({ count, seed }: { count: number; seed: number }) {
  const fish = useMemo(() => makeFish(seed), [seed])
  const n = Math.min(count, FISH_PER_SESSION)
  return (
    <div className="relative -mx-5 h-[36dvh] min-h-44 shrink-0 overflow-hidden" role="img" aria-label={`수조: 물고기 ${n}마리`}>
      <span className="bubble absolute bottom-2 left-[18%] size-2 rounded-full bg-white/80" style={{ '--dur': '8s', '--delay': '0s' } as React.CSSProperties} />
      <span className="bubble absolute bottom-2 left-[52%] size-1.5 rounded-full bg-white/80" style={{ '--dur': '6s', '--delay': '-3s' } as React.CSSProperties} />
      <span className="bubble absolute bottom-2 left-[83%] size-2.5 rounded-full bg-white/80" style={{ '--dur': '9s', '--delay': '-5s' } as React.CSSProperties} />
      {fish.slice(0, n).map((f, i) => (
        <div
          key={i}
          className="fish-swim absolute"
          style={{ top: `${f.top}%`, width: f.size, '--dur': `${f.dur}s`, '--delay': `${f.delay}s`, '--range': `${f.range}%`, '--still': `${f.still}%` } as React.CSSProperties}
        >
          <div className="fish-bob" style={{ '--bob': `${f.bob}s` } as React.CSSProperties}>
            <FishArt s={f.s} />
          </div>
        </div>
      ))}
    </div>
  )
}
