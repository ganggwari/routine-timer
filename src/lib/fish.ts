/** 물고기 36종 = 모양 4 × 무늬 3 × 색 3. 번호 = 모양*9 + 무늬*3 + 색 */
export const KINDS = ['동글이', '복어', '슬림', '베타'] as const
export const PATTERNS = ['', '줄무늬', '점박이'] as const
export const TONES = ['분홍', '민트', '베리'] as const
export const SPECIES_TOTAL = KINDS.length * PATTERNS.length * TONES.length
/** 한 세션(50분)에 수조에 나오는 물고기 수: 시작하자마자 1마리 + 10분마다 1마리 */
export const FISH_PER_SESSION = 6

export const parts = (s: number) => ({ kind: Math.floor(s / 9), pat: Math.floor((s % 9) / 3), tone: s % 3 })
/** 두 줄 이름: ["분홍 줄무늬", "복어"] */
export function speciesLabel(s: number): [string, string] {
  const p = parts(s)
  return [[TONES[p.tone], PATTERNS[p.pat]].filter(Boolean).join(' '), KINDS[p.kind]]
}
export const speciesName = (s: number) => speciesLabel(s).join(' ')

export function rng(seed: number) {
  let t = seed >>> 0
  return () => {
    t = (t + 0x6d2b79f5) >>> 0
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

/** 한 세션에 나올 물고기 6마리. seed 가 같으면 항상 같은 결과이고, 연달아 같은 모양은 나오지 않는다. */
export function sessionFish(seed: number): number[] {
  const r = rng(seed)
  const out: number[] = []
  let prevKind = -1
  while (out.length < FISH_PER_SESSION) {
    const s = Math.floor(r() * SPECIES_TOTAL)
    if (parts(s).kind === prevKind) continue
    out.push(s)
    prevKind = parts(s).kind
  }
  return out
}

/** 이번 세션 물고기 중 도감에 없는 종 (중복 제거) */
export const newSpecies = (seed: number, owned: number[]) =>
  [...new Set(sessionFish(seed))].filter((s) => !owned.includes(s))
