import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { FishArt } from '@/components/FishArt'
import { speciesLabel, SPECIES_TOTAL } from '@/lib/fish'
import { cn } from '@/lib/utils'
import { mmss } from '@/lib/routine'
import type { useApp } from '@/useApp'

/** 세션이 끝났을 때 새로 만난 종 중 한 마리를 도감에 담는 시트. 안 고르면 쉬는 시간이 끝날 때 사라진다. */
export function FishPickSheet({ app }: { app: ReturnType<typeof useApp> }) {
  const { pending, pickOpen, setPickOpen, dex, actions, now } = app
  const open = pickOpen && !!pending
  const [sel, setSel] = useState<number | null>(null)
  useEffect(() => { if (!open) setSel(null) }, [open])
  return (
    <Sheet open={open} onOpenChange={setPickOpen}>
      <SheetContent side="bottom" className="surface-light mx-auto max-w-[430px] gap-0 overflow-y-auto rounded-t-2xl px-5 pb-[max(20px,env(safe-area-inset-bottom))]">
        <SheetHeader className="p-0 pt-1">
          <SheetTitle className="text-lg font-medium">새 물고기를 만났어요</SheetTitle>
          <SheetDescription className="text-sm break-keep">
            {pending && pending.cands.length > 1 ? '한 마리만 도감에 담을 수 있어요. 고르지 않은 물고기는 쉬는 시간이 끝나면 떠나요.' : '쉬는 시간이 끝나기 전에 담지 않으면 떠나요.'}
            {pending && <> <span className="font-medium text-foreground tabular-nums">{mmss(pending.expiresAt - now)}</span> 남았어요.</>}
          </SheetDescription>
        </SheetHeader>
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          {pending?.cands.map((s) => {
            const [l1, l2] = speciesLabel(s)
            return (
              <button
                key={s}
                type="button"
                aria-pressed={sel === s}
                onClick={() => setSel(s)}
                className={cn('flex flex-col items-center rounded-xl bg-[#C0DFEC] px-1 pt-4 pb-3 outline-2 outline-offset-0 transition', sel === s ? 'outline outline-foreground' : 'outline-transparent')}
              >
                <FishArt s={s} className="block w-[72px]" />
                <span className="mt-2 min-h-5 text-sm text-muted-foreground">{l1}</span>
                <span className="text-[15px]">{l2}</span>
              </button>
            )
          })}
        </div>
        <p className="mt-3 text-sm text-muted-foreground">도감 {dex.length} / {SPECIES_TOTAL}</p>
        <div className="mt-4 flex flex-col gap-2">
          <Button size="lg" className="h-12 w-full text-base" disabled={sel === null} onClick={() => sel !== null && actions.pickFish(sel)}>도감에 담기</Button>
          <Button variant="ghost" size="lg" className="h-11 w-full text-muted-foreground" onClick={() => setPickOpen(false)}>나중에 고르기</Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
