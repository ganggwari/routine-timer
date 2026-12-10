import { closestCenter, DndContext, KeyboardSensor, PointerSensor, TouchSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { restrictToVerticalAxis } from '@dnd-kit/modifiers'
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useDrag } from '@use-gesture/react'
import { useRef, useState } from 'react'
import { ChevronLeft, GripVertical, Plus } from 'lucide-react'
import { Page } from '@/components/Page'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Dots } from '@/components/Dots'
import { StateTag } from '@/components/StateTag'
import { currentItem, itemState } from '@/lib/engine'
import { cn } from '@/lib/utils'
import type { Item } from '@/lib/types'
import type { useApp } from '@/useApp'

const OPEN = 88 // 삭제 버튼 너비(px)

function Row({ item, isCur, app, open, onOpen, onDelete }: { item: Item; isCur: boolean; app: ReturnType<typeof useApp>; open: boolean; onOpen: (id: string | null) => void; onDelete: (item: Item) => void }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id })
  const done = item.done >= item.planned
  const [dx, setDx] = useState<number | null>(null) // 밀고 있는 동안의 위치
  const moved = useRef(false)
  const base = open ? -OPEN : 0

  // 옆으로 밀면 삭제 버튼이 드러남 (세로 스크롤·손잡이 드래그와는 분리)
  const bind = useDrag(
    ({ movement: [mx], last, tap }) => {
      if (tap) return
      moved.current = true
      const x = Math.max(-OPEN - 24, Math.min(0, base + mx))
      if (!last) { setDx(x); return }
      setDx(null)
      onOpen(x < -OPEN / 2 ? item.id : null)
      setTimeout(() => { moved.current = false }, 60)
    },
    { axis: 'x', filterTaps: true },
  )
  const x = dx ?? base

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn('relative overflow-hidden rounded-lg', isDragging && 'z-10 outline outline-1 outline-foreground')}
    >
      <Button
        variant="destructive"
        className={cn('absolute inset-y-0 right-0 h-full rounded-none text-[15px]', !open && dx === null && 'invisible')}
        style={{ width: OPEN }}
        tabIndex={open ? 0 : -1}
        aria-hidden={!open}
        onClick={() => { onOpen(null); onDelete(item) }}
      >
        삭제
      </Button>
      <div
        className={cn('relative flex items-center gap-1.5 bg-background pr-2.5', dx === null && 'transition-transform duration-200', isDragging && 'bg-card')}
        style={{ transform: `translateX(${x}px)` }}
      >
        <Button
          ref={setActivatorNodeRef}
          variant="ghost"
          size="icon-lg"
          className="h-13 w-11 shrink-0 cursor-grab touch-none text-muted-foreground"
          aria-label={`${item.title} 순서 바꾸기 손잡이`}
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-5" />
        </Button>
        <button
          type="button"
          {...bind()}
          className="flex min-w-0 flex-1 touch-pan-y items-center justify-between gap-2.5 py-2.5 text-left"
          aria-label={`${item.title} 수정`}
          onClick={() => { if (moved.current) return; if (open) { onOpen(null); return } app.openSheet({ editId: item.id }) }}
        >
          <span>
            <span className={cn('block text-[15px]', done && 'text-muted-foreground')}>{item.title}{isCur ? ' · 지금' : ''}{itemState(item, app.now) === 'late' && <StateTag kind="late" />}</span>
            <span className="block text-sm tabular-nums text-muted-foreground">{item.start ? `${item.start}~${item.end}` : '시간 없음'}</span>
          </span>
          <Dots item={item} timer={app.core.timer} />
        </button>
      </div>
    </div>
  )
}

export function ScheduleView({ app }: { app: ReturnType<typeof useApp> }) {
  const { core, actions, setView } = app
  const items = core.plan.items
  const cur = currentItem(core.plan, app.now)
  // 메인과 같은 기준: 작업 중이면 지금 하고 있는 일정, 아니면 다음에 할 일정
  const focusId = core.timer?.mode === 'work' && core.timer.itemId ? core.timer.itemId : cur?.id
  const [openId, setOpenId] = useState<string | null>(null)
  const [del, setDel] = useState<Item | null>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const onEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return
    actions.reorder(items.findIndex((i) => i.id === e.active.id), items.findIndex((i) => i.id === e.over!.id))
  }

  return (
    <Page>
      <header className="-ml-2.5 flex min-h-12 items-center justify-between">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon-lg" aria-label="뒤로" onClick={() => setView('main')}><ChevronLeft className="size-5" /></Button>
          <h1 className="text-[17px] font-medium">오늘 스케줄</h1>
        </div>
        <Button variant="ghost" size="icon-lg" className="-mr-0.5" aria-label="일정 추가" onClick={() => app.openSheet({})}><Plus className="size-5" /></Button>
      </header>
      {items.length === 0 && <p className="py-5 text-[15px] text-muted-foreground">오늘 스케줄이 비어 있어요.</p>}
      <DndContext sensors={sensors} collisionDetection={closestCenter} modifiers={[restrictToVerticalAxis]} onDragEnd={onEnd}>
        <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
          <div className="mt-2 flex flex-col">
            {items.map((it, idx) => (
              <div key={it.id}>
                {idx > 0 && <Separator />}
                <Row item={it} isCur={focusId === it.id} app={app} open={openId === it.id} onOpen={setOpenId} onDelete={setDel} />
              </div>
            ))}
          </div>
        </SortableContext>
      </DndContext>
      <AlertDialog open={!!del} onOpenChange={(o) => { if (!o) setDel(null) }}>
        <AlertDialogContent className="surface-light">
          <AlertDialogHeader>
            <AlertDialogTitle>이 일정을 삭제할까요?</AlertDialogTitle>
            <AlertDialogDescription className="text-sm">‘{del?.title}’을(를) 오늘 스케줄에서 지워요. 끝낸 세션 기록은 남아요.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction onClick={() => del && actions.removeItem(del.id)}>삭제</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Page>
  )
}
