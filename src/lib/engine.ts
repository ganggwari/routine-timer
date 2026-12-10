import { dateStr, hmStr, toMin } from './routine'
import type { Core, Item, Plan, Timer } from './types'

export type ItemState = 'done' | 'now' | 'late' | 'soon' | 'free'
const dayMin = (t: number) => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes() }

/** 지금 시각 기준 일정 상태. 지연 = 종료 시각이 지났는데 세션이 남음 */
export function itemState(it: Item, at: number): ItemState {
  if (it.done >= it.planned) return 'done'
  if (!it.start || !it.end) return 'free'
  const m = dayMin(at)
  return m >= toMin(it.end) ? 'late' : m >= toMin(it.start) ? 'now' : 'soon'
}

/** 다음에 할 일정: 직접 고른 것 → 지금 시간대 → 지연(이른 것부터) → 예정(가까운 것부터) → 시간 없음 */
export function currentItem(plan: Plan, at: number): Item | null {
  const open = plan.items.filter((i) => i.done < i.planned)
  const picked = open.find((i) => i.id === plan.nextId)
  if (picked) return picked
  const byStart = (s: ItemState) => open.filter((i) => itemState(i, at) === s).sort((a, b) => toMin(a.start) - toMin(b.start))[0]
  return byStart('now') ?? byStart('late') ?? byStart('soon') ?? open[0] ?? null
}
export const remaining = (plan: Plan) => plan.items.reduce((n, i) => n + Math.max(0, i.planned - i.done), 0)
export const isRunning = (t: Timer | null): t is Timer => !!t && !t.paused

export function newWork(plan: Plan, at: number, workMs: number): Timer {
  const it = currentItem(plan, at)
  return { mode: 'work', endAt: at + workMs, paused: false, remainMs: null, startedAt: at, seed: at, itemId: it ? it.id : null, title: it ? it.title : '자유 세션' }
}

/**
 * 시간이 지난 만큼 타이머를 앞으로 돌린다. 앱을 닫아 둔 동안 끝난 작업 세션도 기록한다.
 * 휴식이 이미 끝난 채로 다시 열었다면 자동으로 다음 세션을 시작하지 않고 대기 상태가 된다.
 */
export function advance(core: Core, now: number, workMs: number, breakMs: number, autoNext = true) {
  let { plan, timer, sessions } = core
  const events: string[] = []
  while (isRunning(timer) && timer.endAt <= now) {
    const t = timer.endAt
    const fresh = now - t < 5000
    if (timer.mode === 'work') {
      const id = timer.itemId
      plan = { ...plan, items: plan.items.map((i) => (i.id === id ? { ...i, done: i.done + 1 } : i)) }
      sessions = [...sessions, { date: dateStr(t), start: hmStr(timer.startedAt), end: hmStr(t), minutes: Math.max(1, Math.round(workMs / 60000)), task: timer.title, seed: timer.seed ?? timer.startedAt, ts: t }]
      if (remaining(plan) > 0) {
        timer = { mode: 'break', endAt: t + breakMs, paused: false, remainMs: null, startedAt: t, seed: timer.seed ?? timer.startedAt, itemId: null, title: '' }
        if (fresh) events.push('세션 끝! 잠깐 쉬세요.')
      } else {
        timer = null
        if (fresh) events.push('오늘 일정을 모두 끝냈어요!')
      }
    } else if (fresh && remaining(plan) > 0 && autoNext) {
      timer = newWork(plan, t, workMs)
      events.push('휴식 끝. 다음 세션: ' + timer.title)
    } else {
      // 자동 시작을 껐거나 휴식이 이미 끝난 뒤에 열었다면 대기. 사용자가 시작을 누른다
      if (fresh && remaining(plan) > 0) events.push('휴식 끝! 준비되면 시작을 눌러 주세요.')
      timer = null
    }
  }
  // 루프를 한 번이라도 돌면 timer 가 바뀐다
  return { core: timer === core.timer ? core : { plan, timer, sessions }, events }
}

/** 지금 일정이 다 끝나는 예상 시각까지의 ms */
export function etaMs(core: Core, now: number, workMs: number, breakMs: number) {
  const R = remaining(core.plan)
  if (!R) return 0
  const { timer } = core
  const r = !timer ? workMs : timer.paused ? (timer.remainMs ?? 0) : timer.endAt - now
  const cyc = workMs + breakMs
  if (!timer) return R * workMs + (R - 1) * breakMs
  return timer.mode === 'work' ? r + (R - 1) * cyc : r + R * workMs + (R - 1) * breakMs
}
