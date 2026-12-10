import { useEffect, useState } from 'react'
import { Clock, Minus, Plus } from 'lucide-react'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { TimeWheel } from '@/components/TimeWheel'
import { ampm, DAYS, endOf, fromMin, toMin, WEEK } from '@/lib/routine'
import { cn } from '@/lib/utils'
import type { ItemData } from '@/useApp'

/** 시트에서 다루는 일정 (오늘 스케줄 항목 / 요일별 루틴 항목 공용) */
export type SheetItem = { id: string; title: string; start: string; end: string; planned: number; done?: number; days?: number[] }

type Props = {
  open: boolean
  item: SheetItem | null
  /** true면 '요일' 선택을 보여줌 (요일별 루틴 편집) */
  withDays?: boolean
  defaultDays?: number[]
  onClose: () => void
  onSave: (d: ItemData, editId?: string) => void
  onRemove: (id: string) => void
}

/** 키보드가 올라오면 시트를 그만큼 위로 올린다 (visualViewport 기준) */
function useKeyboardInset(active: boolean) {
  const [h, setH] = useState(0)
  useEffect(() => {
    const vv = window.visualViewport
    if (!active || !vv) return
    const f = () => setH(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)))
    f()
    vv.addEventListener('resize', f)
    vv.addEventListener('scroll', f)
    return () => { vv.removeEventListener('resize', f); vv.removeEventListener('scroll', f); setH(0) }
  }, [active])
  return h
}

/** 플로팅 라벨 입력칸: 비어 있으면 이름표가 칸 안에 있고, 포커스하거나 값이 생기면 위로 올라간다 */
function Field({ id, label, value, className, ...props }: React.ComponentProps<'input'> & { id: string; label: string; value: string }) {
  return (
    <div className="group relative">
      <Input
        id={id}
        value={value}
        className={cn(
          'h-14 px-3 pt-5 pb-1 text-base md:text-base placeholder:text-transparent focus:placeholder:text-muted-foreground',
          className,
        )}
        {...props}
      />
      <Label
        htmlFor={id}
        className={cn(
          'pointer-events-none absolute left-3 font-normal text-muted-foreground transition-all duration-150 motion-reduce:transition-none',
          value ? 'top-2 text-xs' : 'top-1/2 -translate-y-1/2 text-base group-focus-within:top-2 group-focus-within:translate-y-0 group-focus-within:text-xs',
        )}
      >
        {label}
      </Label>
    </div>
  )
}

export function ItemSheet({ open, item, withDays, defaultDays, onClose, onSave, onRemove }: Props) {
  const kb = useKeyboardInset(open)
  return (
    <Sheet open={open} onOpenChange={(o) => { if (!o) onClose() }}>
      <SheetContent
        side="bottom"
        style={{ bottom: kb, maxHeight: `calc(100dvh - ${kb}px - 12px)` }}
        className="surface-light mx-auto max-w-[430px] gap-0 overflow-y-auto rounded-t-2xl px-5 pb-[max(20px,env(safe-area-inset-bottom))]"
      >
        {open && <Form key={item?.id ?? 'new'} item={item} withDays={withDays} defaultDays={defaultDays} onClose={onClose} onSave={onSave} onRemove={onRemove} />}
      </SheetContent>
    </Sheet>
  )
}

function Form({ item, withDays, defaultDays, onClose, onSave, onRemove }: Omit<Props, 'open'>) {
  const [title, setTitle] = useState(item?.title ?? '')
  const [start, setStart] = useState(item?.start ?? '')
  const [wheel, setWheel] = useState(false)
  const [days, setDays] = useState<string[]>((item?.days ?? defaultDays ?? []).map(String))
  const [err, setErr] = useState<'' | 'title' | 'days'>('')
  const minN = Math.max(1, item?.done ?? 0)
  // 일정은 하루 단위라 자정을 넘길 수 없다: 시작 시각이 있으면 자정 전까지 들어가는 세션 수가 상한
  const maxFor = (s: string) => (s ? Math.max(1, Math.floor((1440 - toMin(s)) / 60)) : 20)
  const clampFor = (s: string, v: number) => Math.max(minN, Math.min(20, maxFor(s), v))
  const [n, setN] = useState(() => clampFor(item?.start ?? '', item?.planned ?? 1))
  const clamp = (v: number) => clampFor(start, v)
  const pickStart = (s: string) => { setStart(s); setN((v) => clampFor(s, v)) }
  const atLimit = !!start && n >= maxFor(start)

  // 시작 칸을 처음 열면 지금부터 가장 가까운 30분 단위로 채운다
  const openWheel = () => {
    if (!start) { const d = new Date(); pickStart(fromMin(Math.min(1380, Math.ceil((d.getHours() * 60 + d.getMinutes()) / 30) * 30))) }
    setWheel((v) => !v)
  }

  return (
    <form
      className="flex flex-col gap-3.5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        if (!title.trim()) { setErr('title'); return }
        if (withDays && !days.length) { setErr('days'); return }
        onSave({ title: title.trim(), start, end: start ? endOf(start, n) : '', planned: n, ...(withDays ? { days: days.map(Number) } : {}) }, item?.id)
        onClose()
      }}
    >
      <SheetHeader className="p-0 pt-1">
        <SheetTitle className="text-lg font-medium">{item ? '일정 수정' : '일정 추가'}</SheetTitle>
        <SheetDescription className="sr-only">할 일, 시간, 세션 수를 입력합니다.</SheetDescription>
      </SheetHeader>

      <div className="flex flex-col gap-1.5">
        <Field id="f-title" label="할 일" placeholder="자소서 3번 소제목" maxLength={60} value={title} aria-invalid={err === 'title'} onChange={(e) => { setTitle(e.target.value); setErr('') }} />
        {err === 'title' && <p className="text-sm text-destructive">할 일을 입력해 주세요.</p>}
      </div>

      {withDays && (
        <div className="flex flex-col gap-1.5">
          <Label className="text-sm text-muted-foreground">반복 요일</Label>
          <ToggleGroup type="multiple" variant="outline" spacing={1} value={days} onValueChange={(v) => { setDays(v); setErr('') }} className="w-full" aria-label="반복 요일">
            {WEEK.map((d) => (
              <ToggleGroupItem key={d} value={String(d)} aria-label={`${DAYS[d]}요일`} className="h-11 flex-1 text-sm data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">{DAYS[d]}</ToggleGroupItem>
            ))}
          </ToggleGroup>
          {err === 'days' && <p className="text-sm text-destructive">요일을 하나 이상 골라 주세요.</p>}
        </div>
      )}

      <div>
        {/* 시작 시각: 누르면 아래에 휠이 펼쳐진다. 종료는 세션 수로 계산 */}
        <button
          type="button"
          aria-expanded={wheel}
          aria-controls="f-wheel"
          onClick={openWheel}
          className={cn('relative flex h-14 w-full items-center justify-between rounded-md border border-input px-3 text-left outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50', wheel && 'border-ring')}
        >
          <span className="flex flex-col justify-center gap-1">
            <span className={cn('text-muted-foreground transition-all duration-150 motion-reduce:transition-none', start ? 'text-xs leading-none' : 'text-base')}>시작 시각</span>
            {start && <span className="text-base leading-none tabular-nums">{ampm(start)}</span>}
          </span>
          <Clock className="size-5 text-muted-foreground" aria-hidden="true" />
        </button>
        {wheel && start && (
          <div id="f-wheel" className="mt-2">
            <TimeWheel value={start} onChange={pickStart} />
            <div className="mt-1 flex justify-between">
              <Button type="button" variant="ghost" className="h-11 px-3 text-[15px] text-muted-foreground" onClick={() => { setStart(''); setWheel(false) }}>시간 없이</Button>
              <Button type="button" variant="ghost" className="h-11 px-3 text-[15px]" onClick={() => setWheel(false)}>완료</Button>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-[15px]">
        <span>세션 수</span>
        <div className="flex items-center gap-1.5">
          <Button type="button" variant="outline" size="icon-lg" className="size-11" aria-label="세션 줄이기" onClick={() => setN((v) => clamp(v - 1))}><Minus className="size-5" /></Button>
          <b className="w-9 text-center text-xl font-medium tabular-nums" aria-live="polite">{n}</b>
          <Button type="button" variant="outline" size="icon-lg" className="size-11" aria-label="세션 늘리기" onClick={() => setN((v) => clamp(v + 1))}><Plus className="size-5" /></Button>
        </div>
      </div>
      <p className="-mt-1.5 text-sm tabular-nums text-muted-foreground">
        {start ? `${ampm(start)} ~ ${ampm(endOf(start, n))}` : `시간 없이 세션 ${n}개`}
        {atLimit && <span className="mt-1 block">자정을 넘는 시간은 오전 12:00부터 일정을 따로 추가해 주세요.</span>}
      </p>

      <Button type="submit" size="lg" className="h-13 w-full text-base">{item ? '저장' : '추가'}</Button>

      {item && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button type="button" variant="ghost" className="h-12 text-[15px] text-destructive hover:text-destructive">이 일정 삭제</Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="surface-light">
            <AlertDialogHeader>
              <AlertDialogTitle>이 일정을 삭제할까요?</AlertDialogTitle>
              <AlertDialogDescription className="text-sm">
                {withDays ? `‘${item.title}’을(를) 요일별 루틴에서 지워요.` : `‘${item.title}’을(를) 오늘 스케줄에서 지워요. 끝낸 세션 기록은 남아요.`}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>취소</AlertDialogCancel>
              <AlertDialogAction onClick={() => { onRemove(item.id); onClose() }}>삭제</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </form>
  )
}
