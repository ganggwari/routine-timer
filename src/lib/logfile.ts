import type { Session } from './types'
import { speciesName } from './fish'

/** 세션 기록 → CSV 텍스트 (엑셀에서 한글이 안 깨지도록 BOM 포함) */
export function sessionsCsv(sessions: Session[]) {
  const q = (v: string) => '"' + String(v).replace(/"/g, '""') + '"'
  const rows = ['date,start,end,minutes,task,fish'].concat(sessions.map((s) => [s.date, s.start, s.end, s.minutes, q(s.task || ''), q(s.fish === undefined ? '' : speciesName(s.fish))].join(',')))
  return '﻿' + rows.join('\r\n')
}

// ---- 기록 파일 자동 저장 (File System Access API: Chrome·Edge 데스크톱/안드로이드)
type Handle = {
  name: string
  queryPermission(o: { mode: 'readwrite' }): Promise<PermissionState>
  requestPermission(o: { mode: 'readwrite' }): Promise<PermissionState>
  createWritable(): Promise<{ write(d: string): Promise<void>; close(): Promise<void> }>
}
type Picker = (o: unknown) => Promise<Handle>

export const logFileSupported = () => 'showSaveFilePicker' in window

const DB = 'routine-timer'
const STORE = 'kv'
function idb<T>(run: (s: IDBObjectStore) => IDBRequest<T>, mode: IDBTransactionMode): Promise<T | undefined> {
  return new Promise((resolve) => {
    try {
      const open = indexedDB.open(DB, 1)
      open.onupgradeneeded = () => open.result.createObjectStore(STORE)
      open.onerror = () => resolve(undefined)
      open.onsuccess = () => {
        const req = run(open.result.transaction(STORE, mode).objectStore(STORE))
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => resolve(undefined)
      }
    } catch { resolve(undefined) }
  })
}

export const loadLogHandle = () => idb<Handle>((s) => s.get('logHandle'), 'readonly')
export const saveLogHandle = (h: Handle) => idb((s) => s.put(h, 'logHandle'), 'readwrite')

export async function pickLogFile(): Promise<Handle | null> {
  try {
    const h = await (window as unknown as { showSaveFilePicker: Picker }).showSaveFilePicker({
      suggestedName: 'routine-log.csv',
      types: [{ description: 'CSV', accept: { 'text/csv': ['.csv'] } }],
    })
    await saveLogHandle(h)
    return h
  } catch { return null } // 취소
}

export async function hasPermission(h: Handle, ask = false) {
  try {
    if ((await h.queryPermission({ mode: 'readwrite' })) === 'granted') return true
    return ask && (await h.requestPermission({ mode: 'readwrite' })) === 'granted'
  } catch { return false }
}

export async function writeLog(h: Handle, sessions: Session[]) {
  try {
    const w = await h.createWritable()
    await w.write(sessionsCsv(sessions))
    await w.close()
    return true
  } catch { return false }
}
export type LogHandle = Handle
