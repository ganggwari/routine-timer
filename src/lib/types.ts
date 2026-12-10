export type Item = { id: string; title: string; start: string; end: string; planned: number; done: number }
/** nextId: 사용자가 '다음에 할 일'로 직접 고른 일정 (날이 바뀌면 사라짐) */
export type Plan = { date: string; items: Item[]; nextId?: string }
export type Timer = {
  mode: 'work' | 'break'
  endAt: number
  paused: boolean
  remainMs: number | null
  startedAt: number
  seed?: number
  itemId: string | null
  title: string
}
export type Session = { date: string; start: string; end: string; minutes: number; task: string; seed?: number; ts?: number; fish?: number }
export type RoutineRow = { id: string; days: number[]; start: string; end: string; planned: number; title: string }
export type Core = { plan: Plan; timer: Timer | null; sessions: Session[] }
