import { ChevronLeft } from 'lucide-react'
import { FishArt } from '@/components/FishArt'
import { Page } from '@/components/Page'
import { Button } from '@/components/ui/button'
import { KINDS, speciesLabel, SPECIES_TOTAL } from '@/lib/fish'
import type { useApp } from '@/useApp'

/** 물고기 도감: 만난 종은 색이 있고, 못 만난 종은 실루엣 */
export function DexView({ app }: { app: ReturnType<typeof useApp> }) {
  const { dex, setView, back } = app
  return (
    <Page>
      <header className="-ml-2.5 flex min-h-12 items-center justify-between">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon-lg" aria-label="뒤로" onClick={() => setView(back === 'main' ? 'main' : 'history')}><ChevronLeft className="size-5" /></Button>
          <h1 className="text-[17px] font-medium">물고기 도감</h1>
        </div>
        <span className="text-[15px] tabular-nums text-muted-foreground">{dex.length} / {SPECIES_TOTAL}</span>
      </header>
      {KINDS.map((k, ki) => {
        const ids = Array.from({ length: 9 }, (_, i) => ki * 9 + i)
        return (
          <section key={k} className="mt-5">
            <h2 className="mb-2 flex justify-between text-[15px] font-medium">{k}<span className="font-normal tabular-nums text-muted-foreground">{ids.filter((s) => dex.includes(s)).length} / 9</span></h2>
            <div className="grid grid-cols-3 gap-2.5">
              {ids.map((s) => {
                const got = dex.includes(s)
                const [l1, l2] = speciesLabel(s)
                return (
                  <div key={s} className={got ? 'flex flex-col items-center rounded-xl bg-[#C0DFEC] px-1 pt-4 pb-3' : 'flex flex-col items-center rounded-xl bg-muted px-1 pt-4 pb-3'}>
                    <FishArt s={s} sil={!got} className="block w-[72px]" />
                    <span className="mt-2 min-h-5 text-sm text-muted-foreground">{got ? l1 : '???'}</span>
                    <span className="text-[15px]">{got ? l2 : ' '}</span>
                  </div>
                )
              })}
            </div>
          </section>
        )
      })}
    </Page>
  )
}
