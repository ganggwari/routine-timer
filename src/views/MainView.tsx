import { useState } from 'react'
import { ChevronRight, Clock, Plus } from 'lucide-react'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Page } from '@/components/Page'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Dots } from '@/components/Dots'
import { Aquarium } from '@/components/Aquarium'
import { FISH_PER_SESSION } from '@/lib/fish'
import { StateTag } from '@/components/StateTag'
import { currentItem, etaMs, isRunning, itemState, remaining } from '@/lib/engine'
import { dateStr, hmStr, mmss } from '@/lib/routine'
import { cn } from '@/lib/utils'
import type { Core } from '@/lib/types'
import type { useApp } from '@/useApp'

const HANJA = ['日', '月', '火', '水', '木', '金', '土']

/** 요약줄: "3개 · 2/5세션 · 14:01 종료" */
function summaryText(core: Core, now: number, workMs: number, breakMs: number) {
  const n = core.plan.items.length
  if (!n) return '비어 있음'
  const done = core.plan.items.reduce((c, i) => c + i.done, 0)
  const total = core.plan.items.reduce((c, i) => c + Math.max(i.planned, i.done), 0)
  const R = remaining(core.plan)
  const eta = etaMs(core, now, workMs, breakMs)
  // 하루 단위라 자정을 넘는 종료 예상은 시각 대신 '오늘 못 끝내는 세션 수'로
  const left = new Date(now).setHours(24, 0, 0, 0) - now
  const over = Math.min(R, Math.ceil((eta - left) / (workMs + breakMs)))
  const tail = !R ? '완료' : eta <= left ? `${hmStr(now + eta)} 종료` : `${over}세션은 오늘 못 끝내요`
  return `${n}개 · ${done}/${total}세션 · ${tail}`
}

export function MainView({ app }: { app: ReturnType<typeof useApp> }) {
  const { core, now, workMs, breakMs, actions, setView } = app
  const { plan, timer } = core
  const cur = currentItem(plan, now)
  const running = isRunning(timer)
  // 강조할 일정: 작업 중이면 지금 하고 있는 것, 아니면 다음에 할 것
  const focusId = timer?.mode === 'work' && timer.itemId ? timer.itemId : cur?.id
  // 메인에는 남은 일정 3개만(지연된 것 포함, 강조 일정은 꼭 포함). 전체는 '오늘 스케줄'에서
  const open = plan.items.filter((i) => i.done < i.planned)
  const focus = open.find((i) => i.id === focusId)
  let preview = open.slice(0, 3)
  if (focus && !preview.includes(focus)) preview = [...open.slice(0, 2), focus]
  if (!open.length) preview = plan.items.slice(-3)
  const d = new Date(now)
  const r = !timer ? workMs : timer.paused ? (timer.remainMs ?? 0) : timer.endAt - now
  const status = !timer ? '대기' : (timer.mode === 'work' ? '작업 중' : '휴식 중') + (timer.paused ? ' (일시정지)' : '')
  const task = timer && timer.mode === 'work' ? timer.title : cur ? '다음: ' + cur.title : plan.items.length ? '오늘 일정 완료' : ''

  // 수조: 작업을 시작하면 1마리, 이후 작업 시간을 5등분한 지점(50분이면 10분)마다 1마리씩 늘어 6마리가 된다. 휴식 중에는 그 세션의 6마리가 그대로 헤엄친다.
  const fishCount = !timer ? 0 : timer.mode === 'break' ? FISH_PER_SESSION : Math.min(FISH_PER_SESSION, 1 + Math.max(0, Math.floor(((workMs - r) / workMs) * (FISH_PER_SESSION - 1))))
  const canPick = !!app.pending && app.pending.expiresAt > now
  const [askReset, setAskReset] = useState(false)

  return (
    <Page>
      <header className="flex min-h-12 items-center justify-between">
        <span className="text-base tabular-nums">{dateStr(now)} {HANJA[d.getDay()]}</span>
        <div className="-mr-2 flex">
          <Button variant="ghost" size="icon-lg" aria-label="기록과 설정" onClick={() => setView('history')}><Clock className="size-5" /></Button>
          <Button variant="ghost" size="icon-lg" aria-label="일정 추가" onClick={() => app.openSheet({})}><Plus className="size-5" /></Button>
        </div>
      </header>

      <Aquarium count={fishCount} seed={timer ? timer.seed ?? timer.startedAt : 0} caption={cur || !plan.items.length ? '집중하는 동안 물고기가 한 마리씩 찾아와요' : undefined} />

      {canPick && (
        <Button className="mt-3 h-12 w-full justify-between rounded-xl px-4 text-[15px]" variant="secondary" onClick={() => app.setPickOpen(true)}>
          <span>새 물고기 {app.pending!.cands.length}종을 만났어요</span>
          <span className="flex items-center gap-0.5 font-normal">고르기<ChevronRight className="size-4" /></span>
        </Button>
      )}

      <section className="flex min-h-48 flex-1 flex-col items-center justify-center gap-3.5 text-center" aria-live="off">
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
        {timer && <Button variant="ghost" size="lg" className="h-12 px-4 text-muted-foreground" onClick={() => (timer.mode === 'work' ? setAskReset(true) : actions.reset())}>초기화</Button>}
      </div>
      {/* 작업 중에만 확인: 휴식 중엔 세션이 이미 기록돼 잃는 게 없다 */}
      <AlertDialog open={askReset} onOpenChange={setAskReset}>
        <AlertDialogContent className="surface-light">
          <AlertDialogHeader>
            <AlertDialogTitle>타이머를 초기화할까요?</AlertDialogTitle>
            <AlertDialogDescription className="text-sm">진행 중인 세션은 기록되지 않고, 수조의 물고기도 떠나요.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction onClick={actions.reset}>초기화</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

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
          const isFocus = focusId === it.id
          const isDone = it.done >= it.planned
          const st = itemState(it, now)
          const isNext = !isFocus && cur?.id === it.id // 작업 중일 때 그다음 할 일
          return (
            <div key={it.id}>
              {idx > 0 && !isFocus && preview[idx - 1].id !== focusId && <Separator />}
              {/* 누르면 '다음에 할 일'로 지정 */}
              <button
                type="button"
                disabled={isDone}
                aria-pressed={plan.nextId === it.id}
                aria-label={`${it.title}${st === 'late' ? ', 지연' : ''}. 다음에 할 일로 정하기`}
                onClick={() => actions.pickNext(it.id)}
                className={cn('flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-3.5 text-left transition-colors', isFocus && 'bg-card', !isDone && !isFocus && 'active:bg-muted')}
              >
                <span>
                  <span className={cn('text-[15px]', isFocus && 'font-medium', isDone && 'text-muted-foreground')}>{it.title}</span>
                  {st === 'late' && <StateTag kind="late" />}
                  {isNext && <StateTag kind="next" />}
                  {it.start && <span className="mt-0.5 block text-sm tabular-nums text-muted-foreground">{it.start}~{it.end}</span>}
                </span>
                <Dots item={it} timer={timer} />
              </button>
            </div>
          )
        })}
      </div>
    </Page>
  )
}
