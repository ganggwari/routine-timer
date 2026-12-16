import { ItemSheet } from '@/components/ItemSheet'
import { PencilDefs } from '@/components/PencilDefs'
import { Onboarding } from '@/components/Onboarding'
import { K, rawGet, rawSet } from '@/lib/storage'
import { useState } from 'react'
import { Toaster } from '@/components/ui/sonner'
import { DexView } from '@/views/DexView'
import { FishPickSheet } from '@/components/FishPickSheet'
import { HistoryView } from '@/views/HistoryView'
import { MainView } from '@/views/MainView'
import { RoutineView } from '@/views/RoutineView'
import { ScheduleView } from '@/views/ScheduleView'
import { useApp } from '@/useApp'

export default function App() {
  const app = useApp()
  // 처음 여는 사람에게만: 안내를 본 적 없고 기록·도감도 없을 때
  const [onboard, setOnboard] = useState(() => !rawGet(K.onboarded) && !rawGet(K.sessions) && !rawGet(K.dex))
  const finishOnboard = () => { rawSet(K.onboarded, '1'); setOnboard(false) }
  const editing = app.sheet?.editId ? app.core.plan.items.find((i) => i.id === app.sheet!.editId) ?? null : null

  return (
    <div className="mx-auto min-h-dvh max-w-[430px]">
      <PencilDefs />
      {app.ready && (app.view === 'main' ? <MainView app={app} /> : app.view === 'schedule' ? <ScheduleView app={app} /> : app.view === 'routine' ? <RoutineView app={app} /> : app.view === 'dex' ? <DexView app={app} /> : <HistoryView app={app} />)}
      <ItemSheet open={!!app.sheet} item={editing} onClose={app.closeSheet} onSave={app.actions.saveItem} onRemove={app.actions.removeItem} />
      <FishPickSheet app={app} />
      {app.ready && onboard && <Onboarding onDone={finishOnboard} />}
      <Toaster position="bottom-center" toastOptions={{ classNames: { toast: '!text-sm' } }} />
    </div>
  )
}
