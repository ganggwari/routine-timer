import { cn } from '@/lib/utils'

/** 일정 제목 옆 작은 꼬리표: 지연(시간이 지났는데 세션이 남음) / 다음(진행 중인 것 다음에 할 일) */
export function StateTag({ kind }: { kind: 'late' | 'next' }) {
  return (
    <span
      className={cn(
        'ml-1.5 inline-flex h-5 items-center rounded-full px-1.5 align-[2px] text-xs leading-none text-foreground',
        kind === 'late' ? 'bg-[#FCD3DF]' : 'border border-foreground/30',
      )}
    >
      {kind === 'late' ? '지연' : '다음'}
    </span>
  )
}
