import { ChevronRight, Clock, Plus } from 'lucide-react'
import { Page } from '@/components/Page'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Dots } from '@/components/Dots'
import { currentItem, etaMs, isRunning, remaining } from '@/lib/engine'
import { dateStr, hmStr, mmss } from '@/lib/routine'
import { cn } from '@/lib/utils'
import type { Core } from '@/lib/types'
import type { useApp } from '@/useApp'

const HANJA = ['日', '月', '火', '水', '木', '金', '土']

type Props = { app: ReturnType<typeof useApp> }

/** 요약줄: "3개 · 2/5세션 · 14:01 종료" */
export function summaryText(core: Core, now: number, workMs: number, breakMs: number) {
  const n = core.plan.items.length
  if (!n) return '비어 있음'
  const done = core.plan.items.reduce((c, i) => c + i.done, 0)
  const total = core.plan.items.reduce((c, i) => c + Math.max(i.planned, i.done), 0)
  const tail = remaining(core.plan) ? `${hmStr(now + etaMs(core, now, workMs, breakMs))} 종료` : '완료'
  return `${n}개 · ${done}/${total}세션 · ${tail}`
}

export function MainView({ app }: Props) {
  const { core, now, workMs, breakMs, actions, setView } = app
  const { plan, timer } = core
  const cur = currentItem(plan)
  const running = isRunning(timer)
  // 메인에는 지금 일정부터 3개만 보여 주고, 전체는 '오늘 스케줄'에서
  const curIdx = cur ? plan.items.findIndex((i) => i.id === cur.id) : Math.max(0, plan.items.length - 3)
  const preview = plan.items.slice(curIdx, curIdx + 3)
  const d = new Date(now)
  const r = !timer ? workMs : timer.paused ? (timer.remainMs ?? 0) : timer.endAt - now
  const status = !timer ? '대기' : (timer.mode === 'work' ? '작업 중' : '휴식 중') + (timer.paused ? ' (일시정지)' : '')
  const task = timer && timer.mode === 'work' ? timer.title : cur ? '다음: ' + cur.title : plan.items.length ? '오늘 일정 완료' : ''

  return (
    <Page>
      <header className="flex min-h-12 items-center justify-between">
        <span className="text-base tabular-nums">{dateStr(now)} {HANJA[d.getDay()]}</span>
        <div className="-mr-2 flex">
          <Button variant="ghost" size="icon-lg" aria-label="기록과 설정" onClick={() => app.setView('history')}><Clock className="size-5" /></Button>
          <Button variant="ghost" size="icon-lg" aria-label="일정 추가" onClick={() => app.openSheet({})}><Plus className="size-5" /></Button>
        </div>
      </header>

      <section className="flex min-h-60 flex-1 flex-col items-center justify-center gap-3.5 text-center" aria-live="off">
        <span className="text-[84px] leading-none tracking-tighter tabular-nums">{mmss(r)}</span>
        <span className="min-h-6 px-2 text-[17px]">
          <span className={cn(!timer && 'text-muted-foreground')}>{status}</span>
          {task && <span><span className="text-muted-foreground"> · </span>{task}</span>}
        </span>
      </section>

      <div className="mt-2 mb-6 flex items-center justify-center gap-2">
        <Button size="lg" className="h-13 px-10 text-base" onClick={running ? actions.pause : actions.start}>
          {!timer ? '시작' : timer.paused ? '계속' : '일시정지'}
        </Button>
        {timer && <Button variant="ghost" size="lg" className="h-12 px-4 text-muted-foreground" onClick={actions.reset}>초기화</Button>}
      </div>

      <Button
        variant="ghost"
        className="h-12 w-full justify-between gap-2 px-0 text-sm font-normal hover:bg-transparent"
        aria-label="오늘 스케줄 전체 보기"
        onClick={() => setView('schedule')}
      >
        <span className="text-[15px]">오늘 스케줄</span>
        <span className="flex items-center gap-0.5 tabular-nums text-muted-foreground">
          {summaryText(core, now, workMs, breakMs)}
          <ChevronRight className="size-4" />
        </span>
      </Button>

      <div className="flex flex-col">
        {plan.items.length === 0 && <p className="py-5 text-[15px] text-muted-foreground">오늘 스케줄이 비어 있어요.</p>}
        {preview.map((it, idx) => {
          const isCur = cur?.id === it.id
          const isDone = it.done >= it.planned
          return (
            <div key={it.id}>
              {idx > 0 && !isCur && !(cur && plan.items[idx - 1].id === cur.id) && <Separator />}
              <div className={cn('flex items-center justify-between gap-3 rounded-lg px-2.5 py-3.5', isCur && 'bg-card')}>
                <span>
                  <span className={cn('text-[15px]', isCur && 'font-medium', isDone && 'text-muted-foreground')}>{it.title}</span>
                  {it.start && <span className="mt-0.5 block text-sm tabular-nums text-muted-foreground">{it.start}~{it.end}</span>}
                </span>
                <Dots item={it} timer={timer} />
              </div>
            </div>
          )
        })}
      </div>
    </Page>
  )
}
