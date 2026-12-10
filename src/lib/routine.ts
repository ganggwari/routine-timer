import type { Item, Plan, RoutineRow } from './types'

export const DAYS = ['일', '월', '화', '수', '목', '금', '토']
/** 화면에 보여 줄 요일 순서: 월 ~ 일 */
export const WEEK = [1, 2, 3, 4, 5, 6, 0]

export const SAMPLE_CSV = `요일,시작,종료,세션,할 일
평일,09:00,10:00,1,아침 루틴 정리
월,15:30,17:30,2,자소서
월,17:40,19:40,2,Spring Boot 공부
화,15:30,19:30,4,알고리즘 문제풀이
수,15:30,17:30,2,자소서
수,17:40,19:40,2,Spring Boot 공부
목,15:30,17:30,2,자소서 3번 소제목
목,17:40,19:40,2,Spring Boot 공부
금,15:30,17:30,2,포트폴리오 작업
토,10:00,12:00,2,포트폴리오 작업
일,,,1,주간 회고`

export const pad = (n: number) => String(n).padStart(2, '0')
export const dateStr = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
export const hmStr = (t: number) => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}` }
export const mmss = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${pad(Math.floor(s / 60))}:${pad(s % 60)}` }
export const toMin = (hm: string) => { const [h, m] = hm.split(':').map(Number); return h * 60 + m }
export const fromMin = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
/** "15:30" → "오후 3:30" */
export const ampm = (hm: string) => { const m = toMin(hm); return `${m < 720 ? '오전' : '오후'} ${Math.floor(m / 60) % 12 || 12}:${pad(m % 60)}` }
/** 세션 1개 = 1시간(작업 50분 + 휴식 10분). 자정을 넘으면 23:59 */
export const endOf = (start: string, sessions: number) => fromMin(Math.min(toMin(start) + sessions * 60, 1439))
export const uid = () => 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)

function parseDays(raw: string): number[] {
  const s = raw.trim()
  if (s === '매일') return [0, 1, 2, 3, 4, 5, 6]
  if (s === '평일') return [1, 2, 3, 4, 5]
  if (s === '주말') return [0, 6]
  const out: number[] = []
  for (const ch of s.replace(/[\s,/·]/g, '')) {
    const i = DAYS.indexOf(ch)
    if (i >= 0 && !out.includes(i)) out.push(i)
  }
  return out
}

function splitCsvLine(line: string): string[] {
  const out: string[] = []
  let cur = ''
  let q = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (q) {
      if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++ } else q = false } else cur += c
    } else if (c === '"') q = true
    else if (c === ',') { out.push(cur); cur = '' }
    else cur += c
  }
  out.push(cur)
  return out.map((s) => s.trim())
}

export function parseRoutine(text: string): RoutineRow[] {
  const rows: RoutineRow[] = []
  text.replace(/^﻿/, '').split(/\r?\n/).forEach((line) => {
    if (!line.trim() || line.trim().startsWith('#')) return
    const c = splitCsvLine(line)
    if (c[0] === '요일') return
    const days = parseDays(c[0] || '')
    const title = c[4] || ''
    if (!days.length || !title) return
    const start = /^\d{1,2}:\d{2}$/.test(c[1] || '') ? c[1].padStart(5, '0') : ''
    const end = /^\d{1,2}:\d{2}$/.test(c[2] || '') ? c[2].padStart(5, '0') : ''
    let planned = parseInt(c[3], 10)
    if (!planned) planned = start && end && toMin(end) > toMin(start) ? Math.max(1, Math.floor((toMin(end) - toMin(start)) / 60)) : 1
    rows.push({ id: uid(), days, start, end, planned: Math.min(20, planned), title })
  })
  return rows
}

/** 시작 시각 순 정렬(시간 없는 일정은 맨 아래, 같은 시각끼리는 원래 순서 유지) */
export const byStart = <T extends { start: string }>(items: T[]) =>
  [...items].sort((a, b) => (a.start ? toMin(a.start) : 1e4) - (b.start ? toMin(b.start) : 1e4))

export function buildPlan(template: RoutineRow[], date: string, prev: Plan | null): Plan {
  const dow = new Date(date + 'T00:00:00').getDay()
  const items: Item[] = template
    .filter((r) => r.days.includes(dow))
    .map((r) => {
      const old = prev?.items.find((i) => i.title === r.title)
      return { id: uid(), title: r.title, start: r.start, end: r.end, planned: r.planned, done: old ? Math.min(old.done, r.planned) : 0 }
    })
  return { date, items: byStart(items) }
}

/**
 * 순서를 바꾼 뒤 시간 다시 맞추기.
 * 시간이 있는 일정만 대상. 첫 시작 시각과 "자리별 간격"은 그대로 두고, 일정 길이는 유지한 채 새 순서대로 이어 붙인다.
 * 반환: [새 items, 자정을 넘겨서 23:59로 맞췄는지]
 */
export function reflowTimes(oldItems: Item[], newItems: Item[]): [Item[], boolean] {
  const oldT = oldItems.filter((i) => i.start && i.end)
  if (oldT.length < 2) return [newItems, false]
  const base = Math.min(...oldT.map((i) => toMin(i.start)))
  const gaps = oldT.slice(0, -1).map((it, k) => Math.max(0, toMin(oldT[k + 1].start) - toMin(it.end)))
  let t = base
  let clamped = false
  let k = 0
  const out = newItems.map((it) => {
    if (!it.start || !it.end) return it
    const dur = Math.max(1, toMin(it.end) - toMin(it.start))
    let e = t + dur
    if (e > 1439) { e = 1439; clamped = true }
    const st = Math.min(t, 1438)
    const next = { ...it, start: fromMin(st), end: fromMin(e) }
    t = e + (gaps[k] || 0)
    k++
    return next
  })
  return [out, clamped]
}

/** 요일 목록 → 읽기 쉬운 이름 (평일, 주말, 월·수·금 …) */
export function daysLabel(days: number[]) {
  const d = [...days].sort((a, b) => a - b)
  const eq = (x: number[]) => d.length === x.length && x.every((v, i) => v === d[i])
  if (eq([0, 1, 2, 3, 4, 5, 6])) return '매일'
  if (eq([1, 2, 3, 4, 5])) return '평일'
  if (eq([0, 6])) return '주말'
  return [...d].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((i) => DAYS[i]).join('·')
}

/** 루틴 → CSV 텍스트 (백업용) */
export function routineCsv(rows: RoutineRow[]) {
  const q = (v: string) => '"' + v.replace(/"/g, '""') + '"'
  const tok = (days: number[]) => { const l = daysLabel(days); return l.includes('·') ? l.replace(/·/g, '') : l }
  return '\uFEFF' + ['요일,시작,종료,세션,할 일'].concat(rows.map((r) => [tok(r.days), r.start, r.end, r.planned, q(r.title)].join(','))).join('\r\n') + '\r\n'
}
