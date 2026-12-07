import { useState } from 'react'
import { ChevronLeft, Plus } from 'lucide-react'
import { ItemSheet, type SheetItem } from '@/components/ItemSheet'
import { Dots } from '@/components/Dots'
import { Page } from '@/components/Page'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DAYS, daysLabel } from '@/lib/routine'
import type { useApp } from '@/useApp'

const ORDER = [1, 2, 3, 4, 5, 6, 0] // 월 ~ 일

/** 요일별 루틴: 매주 반복되는 일정을 앱에 저장해 두는 화면 */
export function RoutineView({ app }: { app: ReturnType<typeof useApp> }) {
  const { routine, actions, setView, now } = app
  const [day, setDay] = useState(new Date(now).getDay())
  const [sheet, setSheet] = useState<{ editId?: string } | null>(null)
  const rows = routine
    .filter((r) => r.days.includes(day))
    .sort((a, b) => (a.start || '99:99').localeCompare(b.start || '99:99'))
  const editing: SheetItem | null = sheet?.editId ? routine.find((r) => r.id === sheet.editId) ?? null : null

  return (
    <Page>
      <header className="-ml-2.5 flex min-h-12 items-center justify-between">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon-lg" aria-label="뒤로" onClick={() => setView('history')}><ChevronLeft className="size-5" /></Button>
          <h1 className="text-[17px] font-medium">요일별 루틴</h1>
        </div>
        <Button variant="ghost" size="icon-lg" className="-mr-0.5" aria-label="루틴 추가" onClick={() => setSheet({})}><Plus className="size-5" /></Button>
      </header>

      <Tabs value={String(day)} onValueChange={(v) => setDay(Number(v))} className="mt-1">
        <TabsList className="h-11 w-full">
          {ORDER.map((d) => (
            <TabsTrigger key={d} value={String(d)} className="text-[15px]">{DAYS[d]}</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <p className="mt-3 text-sm text-muted-foreground">매주 {DAYS[day]}요일마다 오늘 스케줄에 들어가는 일정이에요.</p>

      <div className="mt-1 flex flex-col">
        {rows.length === 0 && <p className="py-6 text-[15px] text-muted-foreground">이 요일에는 저장된 일정이 없어요. 오른쪽 위 + 로 추가해 보세요.</p>}
        {rows.map((r, i) => (
          <div key={r.id}>
            {i > 0 && <Separator />}
            <button type="button" className="flex w-full items-center justify-between gap-3 px-1 py-3.5 text-left" aria-label={`${r.title} 수정`} onClick={() => setSheet({ editId: r.id })}>
              <span>
                <span className="block text-[15px]">{r.title}</span>
                <span className="block text-sm tabular-nums text-muted-foreground">
                  {r.start ? `${r.start}~${r.end}` : '시간 없음'} · {daysLabel(r.days)}
                </span>
              </span>
              <Dots item={{ ...r, done: 0 }} timer={null} />
            </button>
          </div>
        ))}
      </div>

      <ItemSheet
        open={!!sheet}
        item={editing}
        withDays
        defaultDays={[day]}
        onClose={() => setSheet(null)}
        onSave={actions.saveRoutineRow}
        onRemove={actions.removeRoutineRow}
      />
    </Page>
  )
}
