export const K = {
  sessions: 'routine.sessions',
  timer: 'routine.timer',
  plan: 'routine.plan',
  imp: 'routine.import',
  routine: 'routine.template',
  demo: 'routine.demo',
  dex: 'routine.dex',
  pending: 'routine.pending',
  autoNext: 'routine.autonext',
  pace: 'routine.pace',
  onboarded: 'routine.onboarded',
} as const

export function load<T>(k: string, fallback: T): T {
  try {
    const v = JSON.parse(localStorage.getItem(k) ?? 'null')
    return v === null || v === undefined ? fallback : (v as T)
  } catch {
    return fallback
  }
}
export function save(k: string, v: unknown) {
  try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* 저장 불가 환경은 무시 */ }
}
export const rawGet = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
export const rawSet = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* noop */ } }
export const rawDel = (k: string) => { try { localStorage.removeItem(k) } catch { /* noop */ } }
