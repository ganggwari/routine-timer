import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { advance, isRunning, newWork } from '@/lib/engine'
import { askNotifyPermission, notify, wake } from '@/lib/notify'
import { newSpecies, speciesName, SPECIES_TOTAL } from '@/lib/fish'
import { buildPlan, byStart, dateStr, parseRoutine, reflowTimes, routineCsv, SAMPLE_CSV, uid } from '@/lib/routine'
import { hasPermission, loadLogHandle, logFileSupported, pickLogFile, sessionsCsv, writeLog, type LogHandle } from '@/lib/logfile'
import { K, load, rawDel, rawGet, rawSet, save } from '@/lib/storage'
import type { Core, Item, Plan, RoutineRow, Session, Timer } from '@/lib/types'

// true면 처음엔 데모 속도(작업 10초 / 휴식 5초). 기록 화면 설정에서 켜고 끌 수 있음
const DEFAULT_DEMO = false

export type View = 'main' | 'schedule' | 'history' | 'routine' | 'dex'
/** 세션이 끝났을 때 새로 만난 종 후보. 쉬는 시간(expiresAt)이 지나면 사라진다 */
export type Pending = { cands: number[]; expiresAt: number; ref: number }
export type ItemData = { title: string; start: string; end: string; planned: number; days?: number[] }

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a'); a.href = url; a.download = name
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url)
}

const readDemo = () => { const v = rawGet(K.demo); return v === null ? DEFAULT_DEMO : v === '1' }
const readAutoNext = () => rawGet(K.autoNext) !== '0' // 기본은 켜짐
/** 작업·휴식 시간(분) 프리셋. 일정 계산은 이것과 무관하게 1세션=1시간 */
export const PACES = ['25-5', '45-15', '50-10'] as const
export type Pace = (typeof PACES)[number]
const readPace = (): Pace => { const v = rawGet(K.pace); return (PACES as readonly string[]).includes(v ?? '') ? (v as Pace) : '50-10' }

/** 처음 한 번만: 기본 루틴(배포된 routine.csv, 없으면 내장 샘플)을 앱에 저장해 둔다 */
async function seedRoutine(): Promise<RoutineRow[]> {
  const imported = rawGet(K.imp) // 예전 버전에서 가져온 파일이 있으면 그걸 우선
  let text: string | null = imported
  if (text === null) {
    try {
      const r = await fetch(import.meta.env.BASE_URL + 'routine.csv', { cache: 'no-store' })
      if (r.ok) text = await r.text()
    } catch { /* 못 읽으면 내장 샘플 */ }
  }
  return parseRoutine(text ?? SAMPLE_CSV)
}

let notifyWarned = false

export function useApp() {
  const [demo, setDemoState] = useState(readDemo)
  const demoRef = useRef(demo)
  demoRef.current = demo
  const [pace, setPaceState] = useState(readPace)
  const paceRef = useRef(pace)
  const workMs = () => (demoRef.current ? 10 : Number(paceRef.current.split('-')[0]) * 60) * 1000
  const breakMs = () => (demoRef.current ? 5 : Number(paceRef.current.split('-')[1]) * 60) * 1000
  // 휴식이 끝나면 다음 세션을 자동으로 시작할지
  const [autoNext, setAutoNextState] = useState(readAutoNext)
  const autoNextRef = useRef(autoNext)

  // 요일별 루틴: 앱 안에 저장 (편집은 '요일별 루틴' 화면에서)
  const [routine, setRoutineState] = useState<RoutineRow[]>(() => load<RoutineRow[]>(K.routine, []))
  const routineRef = useRef(routine)
  const routineLoaded = useRef(rawGet(K.routine) !== null)
  const setRoutine = (rows: RoutineRow[]) => {
    routineRef.current = rows; routineLoaded.current = true
    setRoutineState(rows); save(K.routine, rows)
  }

  const [core, setCoreState] = useState<Core>(() => ({
    plan: load<Plan>(K.plan, { date: '', items: [] }),
    timer: load<Timer | null>(K.timer, null),
    sessions: load<Session[]>(K.sessions, []),
  }))
  const coreRef = useRef(core)
  // 도감(만난 종 번호들)과 지금 고를 수 있는 후보
  const [dex, setDexState] = useState<number[]>(() => load<number[]>(K.dex, []))
  const dexRef = useRef(dex)
  const [pending, setPendingState] = useState<Pending | null>(() => load<Pending | null>(K.pending, null))
  const pendingRef = useRef(pending)
  const [pickOpen, setPickOpen] = useState(false)
  const setPending = (p: Pending | null) => { pendingRef.current = p; setPendingState(p); save(K.pending, p) }
  const [now, setNow] = useState(Date.now)
  const [view, setViewState] = useState<View>('main')
  // 도감은 메인·기록 두 곳에서 열리니, 뒤로 가기는 온 곳으로
  const [back, setBack] = useState<View>('main')
  const setView = (v: View) => { setBack(view); setViewState(v) }
  const [ready, setReady] = useState(false)
  const logRef = useRef<LogHandle | null>(null)
  const [logFile, setLogFile] = useState<{ name: string; ok: boolean } | null>(null)
  const [sheet, setSheet] = useState<{ editId?: string } | null>(null)

  // 연결해 둔 CSV 파일에 기록 덮어쓰기 (세션이 끝날 때, 앱이 가려질 때)
  const flushLog = async () => {
    const h = logRef.current
    if (!h) return
    const ok = (await hasPermission(h)) && (await writeLog(h, coreRef.current.sessions))
    setLogFile((v) => (v && v.ok !== ok ? { ...v, ok } : v))
  }

  const commit = useCallback((next: Core) => {
    const prev = coreRef.current
    coreRef.current = next
    setCoreState(next)
    if (next.plan !== prev.plan) save(K.plan, next.plan)
    if (next.timer !== prev.timer) save(K.timer, next.timer)
    if (next.sessions !== prev.sessions) {
      save(K.sessions, next.sessions)
      void flushLog()
    }
  }, [])

  const sync = useCallback(() => {
    const t = Date.now()
    let c = coreRef.current
    const today = dateStr(t)
    if (routineLoaded.current && c.plan.date !== today) c = { ...c, plan: buildPlan(routineRef.current, today, null) }
    const before = coreRef.current.sessions.length
    const r = advance(c, t, workMs(), breakMs(), autoNextRef.current)
    c = r.core
    // 세션이 끝났으면 이번에 새로 만난 종을 후보로 올린다 (연습 모드는 제외)
    if (c.sessions.length > before && !demoRef.current) {
      const ref = c.sessions.length - 1
      const last = c.sessions[ref]
      const cands = last.seed === undefined ? [] : newSpecies(last.seed, dexRef.current)
      const expiresAt = (last.ts ?? t) + breakMs()
      if (cands.length && expiresAt > t) { setPending({ cands, expiresAt, ref }); setPickOpen(true) }
    }
    if (pendingRef.current && pendingRef.current.expiresAt <= t) {
      toast(pendingRef.current.cands.length > 1 ? '고르지 않은 물고기들이 떠났어요' : '물고기가 떠났어요')
      setPending(null); setPickOpen(false)
    }
    if (c !== coreRef.current) commit(c)
    r.events.forEach(notify)
    setNow(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [commit])

  // 처음 시작: 저장된 루틴이 없으면 기본 루틴을 넣고, 오늘 계획 만들기
  useEffect(() => {
    let alive = true
    void (async () => {
      if (!routineLoaded.current) { const rows = await seedRoutine(); if (!alive) return; setRoutine(rows) }
      const today = dateStr(Date.now())
      const c = coreRef.current
      if (c.plan.date !== today) commit({ ...c, plan: buildPlan(routineRef.current, today, null) })
      setReady(true)
      sync()
      if (isRunning(coreRef.current.timer)) void wake(true)
    })()
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!logFileSupported()) return
    void loadLogHandle().then(async (h) => {
      if (!h) return
      logRef.current = h
      setLogFile({ name: h.name, ok: await hasPermission(h) })
    })
  }, [])

  useEffect(() => {
    const id = setInterval(sync, 1000)
    const vis = () => { if (document.visibilityState === 'hidden') void flushLog(); if (document.visibilityState === 'visible') { sync(); if (isRunning(coreRef.current.timer)) void wake(true) } }
    document.addEventListener('visibilitychange', vis)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', vis) }
  }, [sync])

  // 화면 색: 대기/작업/휴식
  // 타이머 상태에 따라 색이 바뀌는 건 메인 화면뿐, 나머지 화면은 항상 크림 종이
  const mode = view === 'main' && core.timer ? core.timer.mode : 'idle'
  useEffect(() => {
    document.documentElement.className = mode
    // 상단 상태바 색을 화면 색에 맞춤
    const bg = { idle: '#F6EFE4', work: '#F6EFE4', break: '#E2EBD9' }[mode]
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg)
  }, [mode])

  const withCore = (f: (c: Core) => Core) => commit(f(coreRef.current))
  const setPlanItems = (f: (items: Item[]) => Item[]) =>
    withCore((c) => ({ ...c, plan: { ...c.plan, items: f(c.plan.items) } }))

  // 루틴을 오늘 스케줄에도 반영(끝낸 세션 수는 유지)
  const applyToday = () => withCore((c) => ({ ...c, plan: buildPlan(routineRef.current, dateStr(Date.now()), c.plan) }))
  const toastRoutine = (msg: string) =>
    toast(msg + ' · 내일부터 적용돼요', { action: { label: '오늘에도 적용', onClick: () => { applyToday(); toast('오늘 스케줄에 반영했어요') } } })

  // 알림이 꺼져 있으면 앱을 연 동안 한 번만 알려 준다
  const warnNotifyOff = () => {
    if (notifyWarned) return
    notifyWarned = true
    toast('알림이 꺼져 있어요. 세션이 끝나면 소리로만 알려요', { description: '브라우저 설정에서 이 사이트의 알림을 허용해 주세요.', duration: 8000 })
  }

  const actions = useMemo(() => ({
    start() {
      askNotifyPermission(warnNotifyOff)
      const c = coreRef.current
      const t = Date.now()
      let timer = c.timer
      if (!timer) timer = newWork(c.plan, t, workMs())
      else if (timer.paused) timer = { ...timer, endAt: t + (timer.remainMs ?? 0), paused: false, remainMs: null }
      commit({ ...c, timer })
      void wake(true)
      setNow(t)
    },
    pause() {
      const c = coreRef.current
      if (!isRunning(c.timer)) return
      commit({ ...c, timer: { ...c.timer, remainMs: Math.max(0, c.timer.endAt - Date.now()), paused: true } })
      void wake(false)
    },
    reset() { withCore((c) => ({ ...c, timer: null })); void wake(false) },
    /** 휴식을 지금 끝낸다. 다음은 휴식이 저절로 끝났을 때와 같다(자동 시작 설정을 따름) */
    skipBreak() {
      const c = coreRef.current
      if (c.timer?.mode !== 'break') return
      coreRef.current = { ...c, timer: { ...c.timer, endAt: Date.now(), paused: false, remainMs: null } }
      sync()
    },
    saveItem(data: ItemData, editId?: string) {
      if (editId) setPlanItems((items) => byStart(items.map((i) => (i.id === editId ? { ...i, ...data, planned: Math.max(data.planned, i.done) } : i))))
      else setPlanItems((items) => byStart([...items, { id: uid(), done: 0, ...data }]))
    },
    /** 메인에서 일정을 눌러 '다음에 할 일'로 지정 (다시 누르면 해제) */
    pickNext(id: string) {
      withCore((c) => ({ ...c, plan: { ...c.plan, nextId: c.plan.nextId === id ? undefined : id } }))
    },
    // 삭제는 확인 창을 거친 뒤에만 불린다 (ItemSheet, ScheduleView)
    removeItem(id: string) {
      setPlanItems((arr) => arr.filter((i) => i.id !== id))
      toast('일정을 삭제했어요')
    },
    /** 드래그로 순서 바꾸기: 일정 길이는 두고 시간을 새 순서대로 다시 맞춘다 */
    reorder(from: number, to: number) {
      if (from === to) return
      const before = coreRef.current.plan.items
      const arr = before.slice()
      const [m] = arr.splice(from, 1)
      arr.splice(to, 0, m)
      const [after, clamped] = reflowTimes(before, arr)
      setPlanItems(() => after)
      toast(clamped ? '순서를 바꿨어요. 자정을 넘는 시간은 23:59로 맞췄어요' : '순서를 바꾸고 시간을 다시 맞췄어요')
    },
    /** 요일별 루틴 저장/삭제: 내일부터 적용, 원하면 오늘에도 바로 적용 */
    saveRoutineRow(d: ItemData, editId?: string) {
      const days = d.days && d.days.length ? d.days : [new Date().getDay()]
      const row = { title: d.title, start: d.start, end: d.end, planned: d.planned, days }
      setRoutine(editId ? routineRef.current.map((r) => (r.id === editId ? { ...r, ...row } : r)) : [...routineRef.current, { id: uid(), ...row }])
      toastRoutine('루틴을 저장했어요')
    },
    removeRoutineRow(id: string) {
      setRoutine(routineRef.current.filter((r) => r.id !== id))
      toastRoutine('루틴에서 지웠어요')
    },
    async resetRoutine() {
      rawDel(K.imp)
      const rows = await seedRoutine()
      setRoutine(rows); applyToday()
      toast('기본 루틴으로 되돌렸어요')
    },
    async importRoutineFile(file: File) {
      const rows = parseRoutine(await file.text())
      if (!rows.length) { toast('읽을 수 있는 루틴이 없어요. 형식을 확인해 주세요.'); return }
      setRoutine(rows); applyToday()
      toast(`루틴 ${rows.length}개를 불러왔어요`)
    },
    exportRoutine() { download('routine.csv', routineCsv(routineRef.current)) },
    setPace(v: Pace) {
      rawSet(K.pace, v); paceRef.current = v; setPaceState(v)
    },
    setAutoNext(on: boolean) {
      rawSet(K.autoNext, on ? '1' : '0'); autoNextRef.current = on; setAutoNextState(on)
    },
    setDemo(on: boolean) {
      rawSet(K.demo, on ? '1' : '0'); demoRef.current = on; setDemoState(on)
      toast(on ? '데모 속도로 바꿨어요' : '실제 속도(50분·10분)로 바꿨어요')
    },
    /** 기록 파일 연결(처음) 또는 권한 다시 허용 */
    async connectLog() {
      let h = logRef.current
      if (!h || !(await hasPermission(h, true))) {
        h = await pickLogFile()
        if (!h) return
        logRef.current = h
      }
      const ok = await writeLog(h, coreRef.current.sessions)
      setLogFile({ name: h.name, ok })
      toast(ok ? `기록을 ${h.name} 파일에 저장해요` : '파일에 쓰지 못했어요. 다시 연결해 주세요')
    },
    /** 후보 중 한 마리를 도감에 담는다. 고르지 않은 물고기는 사라진다 */
    pickFish(sp: number) {
      const p = pendingRef.current
      if (!p || !p.cands.includes(sp)) return
      const next = [...dexRef.current, sp]
      dexRef.current = next; setDexState(next); save(K.dex, next)
      const c = coreRef.current
      commit({ ...c, sessions: c.sessions.map((x, i) => (i === p.ref ? { ...x, fish: sp } : x)) })
      setPending(null); setPickOpen(false)
      toast(`도감에 담았어요 · ${speciesName(sp)} (${next.length}/${SPECIES_TOTAL})`)
    },
    exportCsv() { download('routine-log.csv', sessionsCsv(coreRef.current.sessions)) },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [commit])

  return { logFile, logSupported: logFileSupported(), core, now, view, setView, back, ready, sheet, openSheet: (s: { editId?: string }) => setSheet(s), closeSheet: () => setSheet(null), demo, autoNext, pace, routine, workMs: workMs(), breakMs: breakMs(), dex, pending, pickOpen, setPickOpen, actions }
}
