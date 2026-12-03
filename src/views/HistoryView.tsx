import { useRef } from 'react'
import { ChevronLeft, Download, RefreshCw, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { DAYS, dateStr } from '@/lib/routine'
import type { useApp } from '@/useApp'

export function HistoryView({ app }: { app: ReturnType<typeof useApp> }) {
  const { core, template, demo, actions, setView, now, logFile, logSupported } = app
  const fileRef = useRef<HTMLInputElement>(null)
  const today = dateStr(now)
  const todays = core.sessions.filter((s) => s.date === today)
  const mins = todays.reduce((n, s) => n + s.minutes, 0)
  const dow = new Date(now).getDay()
  const cnt = template.rows.filter((r) => r.days.includes(dow)).length

  return (
    <div className="flex min-h-dvh flex-col px-5 pt-[max(44px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))]">
      <header className="-ml-2.5 flex min-h-11 items-center gap-1">
        <Button variant="ghost" size="icon-lg" aria-label="뒤로" onClick={() => setView('main')}><ChevronLeft className="size-5" /></Button>
        <h1 className="text-[17px] font-medium">오늘 기록</h1>
      </header>

      <p className="mt-4 mb-1 text-[17px]">끝낸 세션 {todays.length}개 · 집중 {mins}분</p>
      <div>
        {todays.length === 0 && <p className="py-5 text-[15px] text-muted-foreground">아직 끝낸 세션이 없어요.</p>}
        {todays.map((s, i) => (
          <div key={i}>
            {i > 0 && <Separator />}
            <div className="flex items-center gap-3.5 py-3.5">
              <span className="w-5 text-sm text-muted-foreground">{i + 1}</span>
              <span>
                <span className="text-[15px]">{s.task || '자유 세션'}</span>
                <span className="block text-sm tabular-nums text-muted-foreground">{s.start}~{s.end}</span>
              </span>
            </div>
          </div>
        ))}
      </div>

      <Button variant="outline" size="lg" className="mt-7 h-12 w-full" onClick={actions.exportCsv}><Download className="size-5" />전체 기록 CSV 내보내기</Button>

      <section className="mt-7 flex flex-col gap-2.5">
        <h2 className="text-sm font-medium text-muted-foreground">자동 저장</h2>
        {logSupported ? (
          <>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {logFile ? (logFile.ok ? `${logFile.name} 파일에 세션이 끝날 때마다 저장하고 있어요.` : `${logFile.name} 파일의 쓰기 권한이 필요해요. 앱을 새로 열면 한 번 눌러 주세요.`) : 'CSV 파일을 한 번 정해 두면 세션이 끝날 때마다 그 파일에 자동으로 덮어써요.'}
            </p>
            {(!logFile || !logFile.ok) && (
              <Button variant="outline" size="lg" className="h-12 w-full" onClick={() => void actions.connectLog()}>{logFile ? '다시 연결' : '기록 파일 연결'}</Button>
            )}
          </>
        ) : (
          <p className="text-sm leading-relaxed text-muted-foreground">이 브라우저는 파일 자동 저장을 지원하지 않아요. 기록은 앱 안에 계속 저장되고, 위 버튼으로 CSV를 내려받을 수 있어요.</p>
        )}
      </section>

      <section className="mt-7 flex flex-col gap-2.5">
        <h2 className="text-sm font-medium text-muted-foreground">루틴 파일</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">현재 루틴: {template.src} · 오늘({DAYS[dow]}) 항목 {cnt}개</p>
        <Button variant="outline" size="lg" className="h-12 w-full" onClick={() => void actions.reload()}><RefreshCw className="size-5" />루틴 파일 다시 불러오기</Button>
        <Button variant="outline" size="lg" className="h-12 w-full" onClick={() => fileRef.current?.click()}><Upload className="size-5" />루틴 파일 가져오기</Button>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,.txt,text/csv,text/plain"
          hidden
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void actions.importFile(f) }}
        />
      </section>

      <section className="mt-7 flex flex-col gap-2.5">
        <h2 className="text-sm font-medium text-muted-foreground">설정</h2>
        <div className="flex min-h-11 items-center justify-between gap-3">
          <Label htmlFor="demo" className="text-[15px] font-normal">데모 속도 (작업 10초 · 휴식 5초)</Label>
          <Switch id="demo" checked={demo} onCheckedChange={actions.setDemo} />
        </div>
      </section>
    </div>
  )
}
