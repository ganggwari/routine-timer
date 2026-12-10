import { useEffect, useRef } from 'react'
import { fromMin, toMin } from '@/lib/routine'
import { cn } from '@/lib/utils'

const ROW = 40 // 휠 한 칸 높이(px). 보이는 칸은 3개
const AMPM = ['오전', '오후']
const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1))
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'))

/** 굴려서 고르는 한 줄. 멈춘 자리(스냅)의 값을 고른다. 키보드는 위·아래 화살표 */
function Column({ label, items, index, onPick }: { label: string; items: string[]; index: number; onPick: (i: number) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const settle = useRef(0)
  const clampI = (i: number) => Math.max(0, Math.min(items.length - 1, i))

  // 값이 바깥에서 바뀌면(처음 열 때, 화살표 키) 그 자리로 굴린다
  useEffect(() => {
    const el = ref.current
    if (el && Math.round(el.scrollTop / ROW) !== index) el.scrollTo({ top: index * ROW })
  }, [index])

  return (
    <div
      ref={ref}
      role="listbox"
      aria-label={label}
      tabIndex={0}
      className="relative z-10 h-[120px] w-16 snap-y snap-mandatory overflow-y-auto overscroll-contain rounded-lg py-10 outline-none [scrollbar-width:none] focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-scrollbar]:hidden"
      onScroll={(e) => {
        const el = e.currentTarget
        window.clearTimeout(settle.current)
        settle.current = window.setTimeout(() => { const i = clampI(Math.round(el.scrollTop / ROW)); if (i !== index) onPick(i) }, 80)
      }}
      onKeyDown={(e) => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
        e.preventDefault()
        onPick(clampI(index + (e.key === 'ArrowDown' ? 1 : -1)))
      }}
    >
      {items.map((v, i) => (
        <div
          key={v}
          role="option"
          aria-selected={i === index}
          onClick={() => onPick(i)}
          className={cn('flex h-10 snap-center items-center justify-center text-lg tabular-nums transition-colors', i === index ? 'font-medium text-foreground' : 'text-muted-foreground/70')}
        >
          {v}
        </div>
      ))}
    </div>
  )
}

/** 오전/오후 · 시 · 분(5분 단위) 휠. value 는 "HH:MM" */
export function TimeWheel({ value, onChange }: { value: string; onChange: (hm: string) => void }) {
  const m = toMin(value)
  const ap = m >= 720 ? 1 : 0
  const h12 = Math.floor(m / 60) % 12 || 12
  const mi = Math.min(11, Math.round((m % 60) / 5))
  const set = (a: number, h: number, i: number) => onChange(fromMin(((h % 12) + a * 12) * 60 + i * 5))

  return (
    <div className="relative flex justify-center gap-2 py-1">
      <div className="pointer-events-none absolute inset-x-4 top-1/2 h-10 -translate-y-1/2 rounded-lg bg-accent" aria-hidden="true" />
      <Column label="오전 오후" items={AMPM} index={ap} onPick={(a) => set(a, h12, mi)} />
      <Column label="시" items={HOURS} index={h12 - 1} onPick={(i) => set(ap, i + 1, mi)} />
      <Column label="분" items={MINUTES} index={mi} onPick={(i) => set(ap, h12, i)} />
    </div>
  )
}
