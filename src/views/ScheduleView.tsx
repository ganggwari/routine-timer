import { closestCenter, DndContext, KeyboardSensor, PointerSensor, TouchSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { restrictToVerticalAxis } from '@dnd-kit/modifiers'
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ChevronLeft, GripVertical, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Dots } from '@/components/Dots'
import { currentItem } from '@/lib/engine'
import { cn } from '@/lib/utils'
import type { Item } from '@/lib/types'
import type { useApp } from '@/useApp'

function Row({ item, isCur, app }: { item: Item; isCur: boolean; app: ReturnType<typeof useApp> }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id })
  const done = item.done >= item.planned
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn('relative flex items-center gap-1.5 rounded-lg bg-background pr-2.5', isDragging && 'z-10 bg-card shadow-none outline outline-1 outline-foreground')}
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
        className="flex min-w-0 flex-1 items-center justify-between gap-2.5 py-2.5 text-left"
        aria-label={`${item.title} 수정`}
        onClick={() => app.openSheet({ editId: item.id })}
      >
        <span>
          <span className={cn('block text-[15px]', done && 'text-muted-foreground')}>{item.title}{isCur ? ' · 지금' : ''}</span>
          <span className="block text-sm tabular-nums text-muted-foreground">{item.start ? `${item.start}~${item.end}` : '시간 없음'}</span>
        </span>
        <Dots item={item} timer={app.core.timer} />
      </button>
    </div>
  )
}

export function ScheduleView({ app }: { app: ReturnType<typeof useApp> }) {
  const { core, actions, setView } = app
  const items = core.plan.items
  const cur = currentItem(core.plan)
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
    <div className="flex min-h-dvh flex-col px-5 pt-[max(44px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))]">
      <header className="-ml-2.5 flex min-h-11 items-center justify-between">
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
                <Row item={it} isCur={cur?.id === it.id} app={app} />
              </div>
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  )
}
