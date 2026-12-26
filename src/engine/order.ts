/** i-ty krok → číslo bloku. */
type Order = (step: number) => number

/**
 * Náhodné poradie, v ktorom sa každý z `n` blokov vyskytne práve raz.
 * Počíta sa (Feistelova sieť), neukladá: zoznam blokov veľkého disku by zabral stovky MB.
 */
export function randomOrder(n: number, seed: number): Order {
  let bits = 1
  while (4 ** bits < n) bits++
  const half = 2 ** bits
  const keys = [1, 2, 3, 4, 5, 6].map((k) => mix(Math.imul(seed, 0x9e3779b1) + k))
  return (step) => {
    let v = step
    // Sieť permutuje 4^bits ≥ n hodnôt; výsledky mimo rozsahu sa posielajú dookola, kým nepadnú doň.
    do {
      let left = Math.floor(v / half)
      let right = v % half
      for (const k of keys) [left, right] = [right, (left ^ mix(right ^ k)) & (half - 1)]
      v = left * half + right
    } while (v >= n)
    return v
  }
}

function mix(x: number): number {
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b)
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35)
  return x ^ (x >>> 16)
}

const ZONES = 64
const ATTEMPTS = 2000

/**
 * Náhodné poradie, v ktorom sú po sebe idúce bloky od seba aspoň `gapPercent` % rozsahu.
 *
 * Rozsah sa rozdelí na pásma. Každé kolo navštívi každé pásmo raz, v náhodnom poradí, v ktorom sú
 * susedné návštevy dosť ďaleko, a z pásma vezme jeho ďalší náhodný blok. Pamäť nezávisí od veľkosti disku.
 */
export function* spacedOrder(n: number, seed: number, gapPercent: number): Generator<number, void> {
  const gap = Math.ceil((n * gapPercent) / 100)
  if (gap <= 1) {
    const order = randomOrder(n, seed)
    for (let i = 0; i < n; i++) yield order(i)
    return
  }
  const count = Math.min(ZONES, n)
  const start = Array.from({ length: count + 1 }, (_, z) => Math.floor((z * n) / count))
  const zones = Array.from({ length: count }, (_, z) => ({
    order: randomOrder(start[z + 1] - start[z], seed + Math.imul(z + 1, 0x9e3779b1)),
    used: 0
  }))
  /** Aj najbližšie bloky dvoch pásiem sú od seba dosť ďaleko. */
  const far = (a: number, b: number): boolean =>
    a < 0 || b < 0 || start[Math.max(a, b)] - start[Math.min(a, b) + 1] + 1 >= gap

  let state = seed
  const random = (limit: number): number => (mix((state = (state + 0x9e3779b9) | 0)) >>> 0) % limit

  /** Náhodné poradie návštev; keď ostanú iba blízke pásma, vložia sa medzi skoršie. */
  const arrange = (visits: number[], before: number): number[] => {
    let best: number[] = []
    let bestLeft: number[] = visits
    for (let attempt = 0; attempt < ATTEMPTS && bestLeft.length; attempt++) {
      const left = [...visits]
      const path: number[] = []
      while (left.length) {
        const last = path.at(-1) ?? before
        const fits = left.flatMap((z, i) => (far(last, z) ? [i] : []))
        if (fits.length) {
          path.push(...left.splice(fits[random(fits.length)], 1))
          continue
        }
        const i = left.findIndex((z) => path.some((_, at) => far(path[at - 1] ?? before, z) && far(z, path[at])))
        if (i < 0) break
        const [z] = left.splice(i, 1)
        const places = path.flatMap((_, at) => (far(path[at - 1] ?? before, z) && far(z, path[at]) ? [at] : []))
        path.splice(places[random(places.length)], 0, z)
      }
      if (left.length < bestLeft.length) [best, bestLeft] = [path, left]
    }
    // Úplnosť testu je dôležitejšia než rozostup: čo sa nedalo zaradiť, príde na koniec.
    return [...best, ...bestLeft]
  }

  // Pásma väčšie o jeden blok ho dostanú hneď v prvom kole; samy by v poslednom boli priblízko.
  const rounds = Math.floor(n / count)
  const all = zones.map((_, z) => z)
  const extra = all.filter((z) => start[z + 1] - start[z] > rounds)
  let last = -1
  for (let round = 0; round < rounds; round++) {
    for (const z of arrange(round ? all : [...all, ...extra], last)) {
      yield start[z] + zones[z].order(zones[z].used++)
      last = z
    }
  }
}
