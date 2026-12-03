let actx: AudioContext | null = null

export function beep() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    actx = actx || new AC()
    ;[0, 0.25, 0.5].forEach((d) => {
      const o = actx!.createOscillator()
      const g = actx!.createGain()
      o.frequency.value = 880
      g.gain.value = 0.2
      o.connect(g)
      g.connect(actx!.destination)
      o.start(actx!.currentTime + d)
      o.stop(actx!.currentTime + d + 0.15)
    })
  } catch { /* 소리 불가 환경은 무시 */ }
}

export function notify(text: string) {
  beep()
  try {
    if ('Notification' in window && Notification.permission === 'granted') new Notification('루틴 타이머', { body: text })
  } catch { /* noop */ }
}

export function askNotifyPermission() {
  try {
    if ('Notification' in window && Notification.permission === 'default') void Notification.requestPermission()
  } catch { /* noop */ }
}

let wl: WakeLockSentinel | null = null
export async function wake(on: boolean) {
  if (!('wakeLock' in navigator)) return
  try {
    if (on && !wl) {
      wl = await navigator.wakeLock.request('screen')
      wl.addEventListener('release', () => { wl = null })
    } else if (!on && wl) {
      await wl.release()
      wl = null
    }
  } catch { /* noop */ }
}
