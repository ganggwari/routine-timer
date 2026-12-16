import { useRef } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, Download, RotateCcw, Upload } from 'lucide-react'
import { FishArt } from '@/components/FishArt'
import { Page } from '@/components/Page'
import { SPECIES_TOTAL, speciesName } from '@/lib/fish'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { dateStr } from '@/lib/routine'
import { PACES, type Pace, type useApp } from '@/useApp'

export function HistoryView({ app }: { app: ReturnType<typeof useApp> }) {
  const { core, demo, autoNext, pace, actions, setView, now, logFile, logSupported } = app
  const fileRef = useRef<HTMLInputElement>(null)
  const today = dateStr(now)
  const todays = core.sessions.filter((s) => s.date === today)
  const mins = todays.reduce((n, s) => n + s.minutes, 0)

  return (
    <Page>
      <header className="-ml-2.5 flex min-h-12 items-center gap-1">
        <Button variant="ghost" size="icon-lg" aria-label="뒤로" onClick={() => setView('main')}><ChevronLeft className="size-5" /></Button>
        <h1 className="text-[17px] font-medium">기록 · 설정</h1>
      </header>

      <p className="mt-3 mb-1 text-[17px]">오늘 끝낸 세션 {todays.length}개 · 집중 {mins}분</p>
      <div>
        {todays.length === 0 && <p className="py-5 text-[15px] text-muted-foreground">아직 끝낸 세션이 없어요.</p>}
        {todays.map((s, i) => (
          <div key={i}>
            {i > 0 && <Separator />}
            <div className="flex items-center gap-3.5 py-3.5">
              <span className="w-5 text-sm text-muted-foreground">{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="text-[15px]">{s.task || '자유 세션'}</span>
                <span className="block text-sm tabular-nums text-muted-foreground">{s.start}~{s.end}</span>
              </span>
              {s.fish !== undefined && (
                <span className="flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground">
                  <span className="rounded-lg water px-1.5 py-1"><FishArt s={s.fish} className="block w-10" /></span>{speciesName(s.fish)}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      <Separator className="mt-4" />
      <Button variant="ghost" className="h-auto w-full justify-between rounded-none px-0 py-4 text-left font-normal hover:bg-transparent" onClick={() => setView('dex')}>
        <span>
          <span className="block text-[15px]">물고기 도감</span>
          <span className="block text-sm text-muted-foreground">{app.dex.length} / {SPECIES_TOTAL}종을 만났어요</span>
        </span>
        <ChevronRight className="size-5 text-muted-foreground" />
      </Button>
      <Separator />
      <Button variant="ghost" className="h-auto w-full justify-between rounded-none px-0 py-4 text-left font-normal hover:bg-transparent" onClick={() => setView('routine')}>
        <span>
          <span className="block text-[15px]">요일별 루틴</span>
          <span className="block text-sm text-muted-foreground">매주 반복되는 일정을 저장해 둬요</span>
        </span>
        <ChevronRight className="size-5 text-muted-foreground" />
      </Button>
      <Separator />
      <div className="flex min-h-[72px] items-center justify-between gap-3 px-3 py-3">
        <Label htmlFor="auto-next" className="flex-col items-start gap-1 font-normal">
          <span className="text-[15px] leading-snug">휴식이 끝나면 다음 세션 자동 시작</span>
          <span className="text-sm leading-snug text-muted-foreground">끄면 알림만 오고, 시작은 직접 눌러요</span>
        </Label>
        <Switch id="auto-next" checked={autoNext} onCheckedChange={actions.setAutoNext} />
      </div>
      <Separator />
      <div className="flex flex-col gap-2.5 px-3 py-3">
        <span id="pace-label" className="text-[15px] leading-snug">집중 · 휴식 시간</span>
        <ToggleGroup type="single" variant="outline" spacing={1} value={pace} onValueChange={(v) => { if (v) actions.setPace(v as Pace) }} className="w-full" aria-labelledby="pace-label">
          {PACES.map((p) => {
            const [w, b] = p.split('-')
            return <ToggleGroupItem key={p} value={p} aria-label={`집중 ${w}분, 휴식 ${b}분`} className="h-11 flex-1 text-sm tabular-nums data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">{w}분 · {b}분</ToggleGroupItem>
          })}
        </ToggleGroup>
        <span className="text-sm leading-snug text-muted-foreground">다음 세션부터 적용돼요</span>
      </div>
      <Separator />

      <Collapsible className="mt-2">
        <CollapsibleTrigger asChild>
          <Button variant="ghost" className="group h-12 w-full justify-between px-0 text-[15px] font-normal hover:bg-transparent">
            백업 · 기타 설정
            <ChevronDown className="size-5 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="flex flex-col gap-2.5 pb-2">
          <Button variant="outline" size="lg" className="h-12 w-full" onClick={actions.exportCsv}><Download className="size-5" />기록 파일로 내보내기</Button>
          <Button variant="outline" size="lg" className="h-12 w-full" onClick={actions.exportRoutine}><Download className="size-5" />루틴 파일로 저장</Button>
          <Button variant="outline" size="lg" className="h-12 w-full" onClick={() => fileRef.current?.click()}><Upload className="size-5" />루틴 파일에서 불러오기</Button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.txt,text/csv,text/plain"
            hidden
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void actions.importRoutineFile(f) }}
          />
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="lg" className="h-12 w-full"><RotateCcw className="size-5" />기본 루틴으로 되돌리기</Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="surface-light">
              <AlertDialogHeader>
                <AlertDialogTitle>기본 루틴으로 되돌릴까요?</AlertDialogTitle>
                <AlertDialogDescription className="text-sm">직접 저장한 요일별 루틴이 처음 상태로 바뀌어요. 끝낸 세션 기록은 그대로예요.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>취소</AlertDialogCancel>
                <AlertDialogAction onClick={() => void actions.resetRoutine()}>되돌리기</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          {logSupported && (
            <div className="mt-2 flex flex-col gap-2">
              <p className="text-sm leading-relaxed text-muted-foreground">
                {logFile
                  ? logFile.ok ? `기록을 ${logFile.name} 파일에도 자동으로 저장하고 있어요.` : `${logFile.name} 파일에 저장하려면 권한이 필요해요. 앱을 새로 열면 한 번 눌러 주세요.`
                  : '세션이 끝날 때마다 기록을 파일로도 남기려면 저장할 파일을 한 번 정해 주세요.'}
              </p>
              {(!logFile || !logFile.ok) && (
                <Button variant="outline" size="lg" className="h-12 w-full" onClick={() => void actions.connectLog()}>{logFile ? '다시 연결' : '기록 자동 저장 켜기'}</Button>
              )}
            </div>
          )}

          <div className="mt-2 flex min-h-11 items-center justify-between gap-3">
            <Label htmlFor="demo" className="text-[15px] font-normal">연습 모드 (작업 10초 · 휴식 5초)</Label>
            <Switch id="demo" checked={demo} onCheckedChange={actions.setDemo} />
          </div>
        </CollapsibleContent>
      </Collapsible>
    </Page>
  )
}
