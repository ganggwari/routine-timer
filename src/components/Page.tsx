import type { ReactNode } from 'react'

/** 모든 화면 공통 바깥 틀: 상단 여백을 한곳에서 관리 */
export function Page({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col px-5 pt-[max(10px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))]">
      {children}
    </div>
  )
}
