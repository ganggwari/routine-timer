export type Item = { id: string; title: string; start: string; end: string; planned: number; done: number }
export type Plan = { date: string; items: Item[] }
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
