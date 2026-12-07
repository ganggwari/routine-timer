import { useEffect, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { DAYS, toMin } from '@/lib/routine'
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

// 월 화 수 목 금 토 일 순서로 보여 주기
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0]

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
  const [end, setEnd] = useState(item?.end ?? '')
  const [n, setN] = useState(item?.planned ?? 1)
  const [days, setDays] = useState<string[]>((item?.days ?? defaultDays ?? []).map(String))
  const [err, setErr] = useState<'' | 'title' | 'days'>('')
  const minN = Math.max(1, item?.done ?? 0)
  const clamp = (v: number) => Math.max(minN, Math.min(20, v))

  // 시작·종료를 정하면 1시간당 1세션으로 개수를 맞춰 준다
  const autoN = (s: string, e: string) => {
    if (s && e) { const m = toMin(e) - toMin(s); if (m > 0) setN(Math.max(minN, Math.min(20, Math.floor(m / 60)))) }
  }

  return (
    <form
      className="flex flex-col gap-3.5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        if (!title.trim()) { setErr('title'); return }
        if (withDays && !days.length) { setErr('days'); return }
        onSave({ title: title.trim(), start, end, planned: n, ...(withDays ? { days: days.map(Number) } : {}) }, item?.id)
        onClose()
      }}
    >
      <SheetHeader className="p-0 pt-1">
        <SheetTitle className="text-lg font-medium">{item ? '일정 수정' : '일정 추가'}</SheetTitle>
        <SheetDescription className="sr-only">할 일, 시간, 세션 수를 입력합니다.</SheetDescription>
      </SheetHeader>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="f-title" className="text-sm text-muted-foreground">할 일</Label>
        <Input id="f-title" className="h-12 text-base" placeholder="자소서 3번 소제목" maxLength={60} value={title} aria-invalid={err === 'title'} onChange={(e) => { setTitle(e.target.value); setErr('') }} />
        {err === 'title' && <p className="text-sm text-destructive">할 일을 입력해 주세요.</p>}
      </div>

      {withDays && (
        <div className="flex flex-col gap-1.5">
          <Label className="text-sm text-muted-foreground">반복 요일</Label>
          <ToggleGroup type="multiple" variant="outline" spacing={1} value={days} onValueChange={(v) => { setDays(v); setErr('') }} className="w-full" aria-label="반복 요일">
            {DAY_ORDER.map((d) => (
              <ToggleGroupItem key={d} value={String(d)} aria-label={`${DAYS[d]}요일`} className="h-11 flex-1 text-sm data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">{DAYS[d]}</ToggleGroupItem>
            ))}
          </ToggleGroup>
          {err === 'days' && <p className="text-sm text-destructive">요일을 하나 이상 골라 주세요.</p>}
        </div>
      )}

      <div className="flex gap-3">
        <div className="flex flex-1 flex-col gap-1.5">
          <Label htmlFor="f-start" className="text-sm text-muted-foreground">시작</Label>
          <Input id="f-start" type="time" className="h-12 text-base" value={start} onChange={(e) => { setStart(e.target.value); autoN(e.target.value, end) }} />
        </div>
        <div className="flex flex-1 flex-col gap-1.5">
          <Label htmlFor="f-end" className="text-sm text-muted-foreground">종료</Label>
          <Input id="f-end" type="time" className="h-12 text-base" value={end} onChange={(e) => { setEnd(e.target.value); autoN(start, e.target.value) }} />
        </div>
      </div>

      <div className="flex items-center justify-between text-[15px]">
        <span>세션 수</span>
        <div className="flex items-center gap-1.5">
          <Button type="button" variant="outline" size="icon-lg" className="size-11" aria-label="세션 줄이기" onClick={() => setN((v) => clamp(v - 1))}><Minus className="size-5" /></Button>
          <b className="w-9 text-center text-xl font-medium tabular-nums" aria-live="polite">{n}</b>
          <Button type="button" variant="outline" size="icon-lg" className="size-11" aria-label="세션 늘리기" onClick={() => setN((v) => clamp(v + 1))}><Plus className="size-5" /></Button>
        </div>
      </div>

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
