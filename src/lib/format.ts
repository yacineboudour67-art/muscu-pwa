// Parse the "Repos" column of the Excel into seconds for the rest timer.
// Examples: "2' ou plus", "1'30 ou plus", "1'30", "1'", "90s"
export function reposEnSecondes(repos: string, fallback = 120): number {
  if (!repos) return fallback
  const r = repos.toLowerCase().trim()
  // minutes'secondes  e.g. 1'30
  const mAndS = r.match(/(\d+)\s*'\s*(\d{1,2})/)
  if (mAndS) return parseInt(mAndS[1], 10) * 60 + parseInt(mAndS[2], 10)
  // just minutes e.g. 2'
  const m = r.match(/(\d+)\s*'/)
  if (m) return parseInt(m[1], 10) * 60
  // seconds e.g. 90s / 90 sec
  const s = r.match(/(\d+)\s*s/)
  if (s) return parseInt(s[1], 10)
  return fallback
}

export function mmss(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${m}:${r.toString().padStart(2, '0')}`
}

export function todayISO(): string {
  const d = new Date()
  const off = d.getTimezoneOffset()
  const local = new Date(d.getTime() - off * 60000)
  return local.toISOString().slice(0, 10)
}

export function num(v: string): number | null {
  if (v === '' || v == null) return null
  const n = parseFloat(v.replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

// Nombre de séries prescrites (parse "3", "2", "" -> défaut)
export function nbSeries(series: string, fallback = 3): number {
  const n = parseInt(series, 10)
  return Number.isFinite(n) && n > 0 ? n : fallback
}
