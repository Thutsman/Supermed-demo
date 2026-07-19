export function createSeededRandom(seed: number) {
  let value = seed
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296
    return value / 4294967296
  }
}

export function pick<T>(random: () => number, items: readonly T[]): T {
  return items[Math.floor(random() * items.length)]!
}

export function pickWeighted<T>(random: () => number, items: T[], weights: number[]): T {
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  let threshold = random() * total
  for (let index = 0; index < items.length; index += 1) {
    threshold -= weights[index]!
    if (threshold <= 0) return items[index]!
  }
  return items[items.length - 1]!
}

export function randomInt(random: () => number, min: number, max: number): number {
  return Math.floor(random() * (max - min + 1)) + min
}

export function randomFloat(random: () => number, min: number, max: number): number {
  return random() * (max - min) + min
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

export function toIso(date: Date): string {
  return date.toISOString()
}

export function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

export function uniqueId(prefix: string, index: number): string {
  return `${prefix}-${index.toString().padStart(4, '0')}`
}
