import { useEffect, useState } from 'react'
import { ChevronRight, Menu, Plus } from 'lucide-react'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Page } from '@/components/Page'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Dots } from '@/components/Dots'
import { Aquarium } from '@/components/Aquarium'
import { FISH_PER_SESSION, SPECIES_TOTAL } from '@/lib/fish'
import { StateTag } from '@/components/StateTag'
import { currentItem, etaMs, isRunning, itemState, remaining } from '@/lib/engine'
import { dateStr, DAYS, hmStr, mmss } from '@/lib/routine'
import { cn } from '@/lib/utils'
import type { Core } from '@/lib/types'
import type { useApp } from '@/useApp'


/** 요약줄: "2/5세션 · 14:01 종료". 일정 개수는 바로 아래 목록이 보여 주니 뺀다 */
function summaryText(core: Core, now: number, workMs: number, breakMs: number) {
  if (!core.plan.items.length) return '비어 있음'
  const done = core.plan.items.reduce((c, i) => c + i.done, 0)
  const total = core.plan.items.reduce((c, i) => c + Math.max(i.planned, i.done), 0)
  const R = remaining(core.plan)
  const eta = etaMs(core, now, workMs, breakMs)
  // 하루 단위라 자정을 넘는 종료 예상은 시각 대신 '오늘 못 끝내는 세션 수'로
  const left = new Date(now).setHours(24, 0, 0, 0) - now
  const over = Math.min(R, Math.ceil((eta - left) / (workMs + breakMs)))
  const tail = !R ? '완료' : eta <= left ? `${hmStr(now + eta)} 종료` : `${over}세션은 오늘 못 끝내요`
  return `${done}/${total}세션 · ${tail}`
}

export function MainView({ app }: { app: ReturnType<typeof useApp> }) {
  const { core, now, workMs, breakMs, actions, setView } = app
  const { plan, timer } = core
  const cur = currentItem(plan, now)
  const running = isRunning(timer)
  // 강조할 일정: 작업 중이면 지금 하고 있는 것, 아니면 다음에 할 것
  const focusId = timer?.mode === 'work' && timer.itemId ? timer.itemId : cur?.id
  // 메인에는 3줄만: 마지막으로 끝낸 일정 1개 + 남은 일정(지연 포함, 강조 일정은 꼭 포함). 전체는 '오늘 스케줄'에서
  const open = plan.items.filter((i) => i.done < i.planned)
  const lastDone = plan.items.filter((i) => i.planned > 0 && i.done >= i.planned).at(-1)
  const focus = open.find((i) => i.id === focusId)
  const pickOpen = (n: number) => (focus && !open.slice(0, n).includes(focus) ? [...open.slice(0, n - 1), focus] : open.slice(0, n))
  const preview = !open.length ? plan.items.slice(-3) : lastDone ? [lastDone, ...pickOpen(2)] : pickOpen(3)
  const d = new Date(now)
  const r = !timer ? workMs : timer.paused ? (timer.remainMs ?? 0) : timer.endAt - now
  // 하루 마무리: 일정을 다 끝내고 쉬고 있을 때. 오늘 담은 물고기가 수조에서 헤엄친다
  const todays = core.sessions.filter((s) => s.date === dateStr(now))
  const dayDone = !timer && plan.items.length > 0 && !remaining(plan)
  const caught = [...new Set(todays.flatMap((s) => (s.fish === undefined ? [] : [s.fish])))].slice(-FISH_PER_SESSION)
  const focusMin = todays.reduce((n, s) => n + s.minutes, 0)
  const status = !timer ? (dayDone ? '수고했어요' : '대기') : timer.paused ? (timer.mode === 'work' ? '일시정지' : '휴식 일시정지') : timer.mode === 'work' ? '작업 중' : '휴식 중'
  const task = timer && timer.mode === 'work' ? timer.title : cur ? '다음: ' + cur.title : dayDone ? `오늘 ${todays.length}세션 · 집중 ${focusMin}분` : ''
  // 내 수조: 쉬는 동안(대기)에는 도감에 담은 물고기 중 최근 6종이 늘 헤엄친다. 세션 중에는 새 손님 물고기
  const mine = app.dex.slice(-FISH_PER_SESSION)
  const tankFish = timer ? undefined : dayDone && caught.length ? caught : mine.length ? mine : undefined
  const caption = timer ? undefined
    : dayDone ? (caught.length ? `오늘 물고기 ${caught.length}종을 담았어요` : '오늘 일정을 모두 끝냈어요')
    : mine.length ? undefined
    : cur || !plan.items.length ? '집중하는 동안 물고기가 한 마리씩 찾아와요' : undefined

  // 수조: 작업을 시작하면 1마리, 이후 작업 시간을 5등분한 지점(50분이면 10분)마다 1마리씩 늘어 6마리가 된다. 휴식 중에는 그 세션의 6마리가 그대로 헤엄친다.
  const fishCount = !timer ? 0 : timer.mode === 'break' ? FISH_PER_SESSION : Math.min(FISH_PER_SESSION, 1 + Math.max(0, Math.floor(((workMs - r) / workMs) * (FISH_PER_SESSION - 1))))
  const canPick = !!app.pending && app.pending.expiresAt > now
  const [askReset, setAskReset] = useState(false)
  // Space: 시작·일시정지·계속. 버튼·입력칸에 포커스가 있으면 그쪽의 Space 동작을 그대로 둔다
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat || (e.target as HTMLElement).closest('button, input, textarea, select, [role=dialog], [contenteditable]')) return
      e.preventDefault()
      if (running) actions.pause()
      else actions.start()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [running, actions])

  return (
    <Page>
      <header className="flex min-h-12 items-center justify-between">
        <span className="text-base tabular-nums">{d.getMonth() + 1}월 {d.getDate()}일 ({DAYS[d.getDay()]})</span>
        {/* 터치 영역 44px. 기록·도감·루틴·설정이 모인 화면이라 시계 대신 메뉴 아이콘 */}
        <div className="-mr-2.5 flex">
          <Button variant="ghost" size="icon-lg" className="size-11 hover:bg-transparent hover:text-inherit" aria-label="일정 추가" onClick={() => app.openSheet({})}><Plus className="size-6" /></Button>
          <Button variant="ghost" size="icon-lg" className="size-11 hover:bg-transparent hover:text-inherit" aria-label="기록과 설정" onClick={() => setView('history')}><Menu className="size-6" /></Button>
        </div>
      </header>

      <div className="relative">
        <Aquarium count={fishCount} seed={timer ? timer.seed ?? timer.startedAt : 0} caption={caption} species={tankFish} paused={!!timer?.paused} />
        {/* 도감 진행도. 집중을 방해하지 않게 작업 중엔 숨기고, 대기·휴식 때만 */}
        {timer?.mode !== 'work' && <button
          className="absolute right-3 bottom-3 flex h-9 items-center after:absolute after:-inset-1 after:content-[''] gap-0.5 rounded-full bg-white/70 pr-2 pl-3 text-sm tabular-nums text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring active:bg-white"
          aria-label={`물고기 도감, ${SPECIES_TOTAL}종 중 ${app.dex.length}종`}
          onClick={() => setView('dex')}
        >
          도감 {app.dex.length}/{SPECIES_TOTAL}<ChevronRight className="size-4" />
        </button>}
        {/* 물고기 고르기: 수조 안에 띄워서 나타나도 아래 화면이 밀리지 않는다 */}
        {canPick && (
          <button
            type="button"
            onClick={() => app.setPickOpen(true)}
            aria-label={`새 물고기 ${app.pending!.cands.length}종 고르기, ${mmss(app.pending!.expiresAt - now)} 남음`}
            className="absolute left-3 bottom-3 flex h-9 items-center gap-1 rounded-full border border-foreground/50 bg-primary pr-2 pl-3 text-sm text-primary-foreground outline-none after:absolute after:-inset-1 after:content-[''] focus-visible:ring-2 focus-visible:ring-ring"
          >
            새 물고기 {app.pending!.cands.length}종 · <span className="tabular-nums">{mmss(app.pending!.expiresAt - now)}</span>
            <ChevronRight className="size-4" />
          </button>
        )}
      </div>

      {/* 작업·휴식·일시정지 전환만 읽어 준다. 매초 바뀌는 숫자는 읽지 않는다 */}
      <p className="sr-only" aria-live="polite">{status}{task ? `, ${task}` : ''}</p>
      <section className="flex min-h-48 flex-1 flex-col items-center justify-center gap-3.5 text-center" aria-live="off">
        <span className={cn('text-[84px] leading-none tracking-tighter tabular-nums transition-colors', timer?.paused && 'text-muted-foreground')}>{mmss(r)}</span>
        <span className="min-h-6 px-2 text-[17px]">
          <span className={cn(!timer && !dayDone && 'text-muted-foreground')}>{status}</span>
          {task && <span><span className="text-muted-foreground"> · </span>{task}</span>}
        </span>
      </section>

      {/* 주요 버튼은 폭 고정·항상 가운데. 초기화는 오른쪽 칸에만 생겨서 주요 버튼을 밀지 않는다 */}
      <div className="mt-2 mb-6 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <Button size="lg" className="pencil-edge col-start-2 h-13 w-36 text-base" onClick={running ? actions.pause : actions.start}>
          {!timer ? (dayDone ? '한 세션 더' : '시작') : timer.paused ? '계속' : '일시정지'}
        </Button>
        {timer?.mode === 'work' && <Button variant="ghost" size="lg" className="h-12 justify-self-start px-4 text-muted-foreground" onClick={() => setAskReset(true)}>초기화</Button>}
        {timer?.mode === 'break' && <Button variant="ghost" size="lg" className="h-12 justify-self-start px-4 text-muted-foreground" onClick={actions.skipBreak}>건너뛰기</Button>}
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
                aria-label={`${it.title}${it.start ? `, ${it.start}부터 ${it.end}까지` : ''}, 세션 ${it.planned}개 중 ${it.done}개 끝냄${st === 'late' ? ', 지연' : ''}${isFocus ? ', 지금 할 일' : ''}. 다음에 할 일로 정하기`}
                onClick={() => actions.pickNext(it.id)}
                className={cn('flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-3.5 text-left transition-colors', isFocus && 'pencil-edge bg-card', !isDone && !isFocus && 'active:bg-muted')}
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
