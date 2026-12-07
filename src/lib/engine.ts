import { dateStr, hmStr } from './routine'
import type { Core, Plan, Timer } from './types'

export const currentItem = (plan: Plan) => plan.items.find((i) => i.done < i.planned) ?? null
export const remaining = (plan: Plan) => plan.items.reduce((n, i) => n + Math.max(0, i.planned - i.done), 0)
export const isRunning = (t: Timer | null): t is Timer => !!t && !t.paused

export function newWork(plan: Plan, at: number, workMs: number): Timer {
  const it = currentItem(plan)
  return { mode: 'work', endAt: at + workMs, paused: false, remainMs: null, startedAt: at, seed: at, itemId: it ? it.id : null, title: it ? it.title : '자유 세션' }
}

/**
 * 시간이 지난 만큼 타이머를 앞으로 돌린다. 앱을 닫아 둔 동안 끝난 작업 세션도 기록한다.
 * 휴식이 이미 끝난 채로 다시 열었다면 자동으로 다음 세션을 시작하지 않고 대기 상태가 된다.
 */
export function advance(core: Core, now: number, workMs: number, breakMs: number) {
  let { plan, timer, sessions } = core
  const events: string[] = []
  let changed = false
  while (isRunning(timer) && timer.endAt <= now) {
    changed = true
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
    } else if (fresh && remaining(plan) > 0) {
      timer = newWork(plan, t, workMs)
      events.push('휴식 끝. 다음 세션: ' + timer.title)
    } else timer = null
  }
  return { core: changed ? { plan, timer, sessions } : core, events, changed }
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
