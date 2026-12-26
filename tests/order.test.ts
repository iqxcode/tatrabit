import { describe, expect, it } from 'vitest'
import { randomOrder, spacedOrder } from '../src/engine/order'

describe('rozostup', () => {
  // Hodnoty okolo 64 pásiem a ich násobkov, kde sú pásma nerovnako veľké.
  const sizes = [...Array.from({ length: 200 }, (_, i) => i + 1), 255, 256, 257, 511, 1000, 4097, 7630]

  it.each([0, 1, 10, 25])('%i %: každý blok práve raz a susedné dosť ďaleko', (gap) => {
    const bad: string[] = []
    for (const n of sizes) {
      for (const seed of [1, 42, -7]) {
        const list = [...spacedOrder(n, seed, gap)]
        if (list.length !== n || new Set(list).size !== n || list.some((v) => v < 0 || v >= n)) bad.push(`${n}/${seed} nie je úplné`)
        const min = Math.min(...list.slice(1).map((v, i) => Math.abs(v - list[i])))
        if (n > 1 && min < (n * gap) / 100) bad.push(`${n}/${seed} rozostup ${min}`)
      }
    }
    expect(bad).toEqual([])
  })

  it('poradie ostáva náhodné a nezačína odznova', () => {
    const n = 6400
    const a = [...spacedOrder(n, 1, 10)]
    expect([...spacedOrder(n, 1, 10)]).toEqual(a)
    expect([...spacedOrder(n, 2, 10)]).not.toEqual(a)
    // Skoky nesmú mať jednu stálu dĺžku ani smer.
    const jumps = a.slice(1).map((v, i) => v - a[i])
    expect(new Set(jumps).size).toBeGreaterThan(2000)
    const up = jumps.filter((j) => j > 0).length / jumps.length
    expect(up).toBeGreaterThan(0.4)
    expect(up).toBeLessThan(0.6)
  })
})

describe('náhodné poradie', () => {
  it.each([1, 2, 3, 5, 16, 17, 1000, 65537])('z %i blokov vyberie každý práve raz', (n) => {
    const order = randomOrder(n, 42)
    const seen = new Set(Array.from({ length: n }, (_, i) => order(i)))
    expect(seen.size).toBe(n)
    expect(Math.min(...seen)).toBe(0)
    expect(Math.max(...seen)).toBe(n - 1)
  })

  it('je rozhádzané a závisí od seed', () => {
    const n = 10000
    const list = (seed: number): number[] => Array.from({ length: n }, (_, i) => randomOrder(n, seed)(i))
    const a = list(1)
    // Pri náhodnom poradí je priemerný skok tretina rozsahu.
    const jump = a.slice(1).reduce((sum, v, i) => sum + Math.abs(v - a[i]), 0) / (n - 1) / n
    expect(jump).toBeGreaterThan(0.3)
    expect(jump).toBeLessThan(0.37)
    expect(list(1)).toEqual(a)
    expect(list(2)).not.toEqual(a)
  })

  it('zvládne aj počet blokov nad 32 bitov', () => {
    const n = 2 ** 34 + 7
    const order = randomOrder(n, 7)
    const seen = new Set(Array.from({ length: 5000 }, (_, i) => order(n - 1 - i)))
    expect(seen.size).toBe(5000)
    expect([...seen].every((v) => Number.isInteger(v) && v >= 0 && v < n)).toBe(true)
    expect(Math.max(...seen)).toBeGreaterThan(2 ** 33)
  })
})
