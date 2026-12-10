import { cn } from '@/lib/utils'
import type { Item, Timer } from '@/lib/types'

/** 세션 개수 표시: 끝낸 세션은 꽉 찬 점, 지금 진행 중인 세션은 테두리 링 */
export function Dots({ item, timer }: { item: Item; timer: Timer | null }) {
  const total = Math.max(item.planned, item.done)
  const live = !!timer && timer.mode === 'work' && timer.itemId === item.id
  return (
    <span className="flex max-w-[150px] flex-wrap items-center justify-end gap-1.5" role="img" aria-label={`세션 ${total}개${item.done ? ` 중 ${item.done}개 끝냄` : ''}${live ? ', 진행 중' : ''}`}>
      {Array.from({ length: total }, (_, n) => (
        <span
          key={n}
          className={cn(
            'inline-block size-3 rounded-full border-[1.5px] border-muted-foreground',
            n < item.done && 'border-foreground bg-foreground',
            n === item.done && live && 'border-foreground outline-2 outline-offset-2 outline-foreground',
          )}
        />
      ))}
    </span>
  )
}
