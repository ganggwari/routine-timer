import { useEffect, useRef, useState } from 'react'
import { FishArt } from '@/components/FishArt'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/** 장마다 그림 하나 + 제목 + 한두 문장 */
const STEPS = [
  {
    title: '할 일을 시각과 함께 적어 두세요',
    body: '오늘 일정은 시작 시각 순으로 이어져요. 지금 해야 할 일을 알아서 골라 줘요.',
    art: (
      <div className="flex w-56 flex-col gap-1.5">
        {[['아침 루틴 정리', '09:00'], ['자소서', '10:00'], ['운동', '13:00']].map(([t, s], i) => (
          <div key={t} className={cn('flex justify-between rounded-xl px-3 py-2.5 text-[15px]', i === 0 && 'pencil-edge bg-card')}>
            <span>{t}</span><span className="tabular-nums text-muted-foreground">{s}</span>
          </div>
        ))}
      </div>
    ),
  },
  {
    title: '시작을 누르면 50분 집중, 10분 휴식',
    body: '한 세션은 1시간이에요. 집중 시간은 기록·설정에서 25분이나 45분으로도 바꿀 수 있어요.',
    art: <span className="text-[72px] leading-none tracking-tighter tabular-nums">50:00</span>,
  },
  {
    title: '집중하는 동안 물고기가 찾아와요',
    body: '쉬는 시간에 새로 만난 물고기를 골라 도감에 담아요. 36종을 모두 모아 보세요.',
    art: (
      <div className="pencil-edge water relative h-32 w-60 overflow-hidden rounded-[24px]">
        <FishArt s={0} className="absolute top-4 left-5 w-16" />
        <FishArt s={22} className="absolute top-12 right-5 w-14" />
        <FishArt s={13} className="absolute bottom-3 left-20 w-12" />
      </div>
    ),
  },
]

/** 처음 여는 사람에게 한 번만 보여 주는 안내 3장. 끝내거나 건너뛰면 onDone */
export function Onboarding({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const next = useRef<HTMLButtonElement>(null)
  const last = i === STEPS.length - 1
  // 처음엔 대화상자 자체에 포커스(버튼에 포커스 링이 바로 뜨지 않게), 장을 넘기면 다음 버튼에
  useEffect(() => { (i ? next.current : box.current)?.focus() }, [i])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onDone() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onDone])
  const s = STEPS[i]
  return (
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="onb-title" className="fixed inset-0 z-50 bg-background outline-none">
      <div className="mx-auto flex h-full max-w-[430px] flex-col px-5 pt-[max(env(safe-area-inset-top),12px)] pb-[max(env(safe-area-inset-bottom),20px)]">
        <div className="flex h-12 items-center justify-between">
          <span className="text-sm tabular-nums text-muted-foreground" aria-live="polite">{i + 1} / {STEPS.length}</span>
          {!last && <Button variant="ghost" className="-mr-3 h-11 px-3 text-[15px] text-muted-foreground hover:bg-transparent" onClick={onDone}>건너뛰기</Button>}
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-10 text-center">
          <div className="flex h-36 items-center justify-center" aria-hidden="true">{s.art}</div>
          <div className="flex flex-col gap-3">
            <h2 id="onb-title" className="text-[22px] leading-snug">{s.title}</h2>
            <p className="mx-auto max-w-72 text-[15px] leading-relaxed text-muted-foreground">{s.body}</p>
          </div>
        </div>
        <div className="flex flex-col items-center gap-5">
          <div className="flex gap-2" aria-hidden="true">
            {STEPS.map((_, k) => <span key={k} className={cn('size-2 rounded-full', k === i ? 'bg-foreground' : 'bg-foreground/20')} />)}
          </div>
          <Button ref={next} size="lg" className="pencil-edge h-13 w-full text-base" onClick={() => (last ? onDone() : setI(i + 1))}>
            {last ? '시작하기' : '다음'}
          </Button>
        </div>
      </div>
    </div>
  )
}
