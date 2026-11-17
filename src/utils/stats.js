export function wilsonCI(successes, total, z = 1.959964) {
  if (!total || total <= 0) return { p: 0, low: 0, high: 0 }
  const p = successes / total
  const z2 = z * z
  const denom = 1 + z2 / total
  const center = (p + z2 / (2 * total)) / denom
  const half = (z * Math.sqrt((p * (1 - p)) / total + z2 / (4 * total * total))) / denom
  return {
    p: p * 100,
    low: Math.max(0, (center - half) * 100),
    high: Math.min(100, (center + half) * 100)
  }
}

export function quantile(sortedArr, q) {
  if (!sortedArr.length) return null
  const pos = (sortedArr.length - 1) * q
  const base = Math.floor(pos)
  const rest = pos - base
  if (sortedArr[base + 1] !== undefined) {
    return sortedArr[base] + rest * (sortedArr[base + 1] - sortedArr[base])
  }
  return sortedArr[base]
}

export function medianAndIqr(values) {
  const valid = values
    .filter((v) => typeof v === 'number' && !Number.isNaN(v))
    .sort((a, b) => a - b)
  if (!valid.length) return { median: null, iqr: null, n: 0 }
  const med = quantile(valid, 0.5)
  const q1 = quantile(valid, 0.25)
  const q3 = quantile(valid, 0.75)
  return {
    median: med,
    iqr: q3 - q1,
    n: valid.length
  }
}
