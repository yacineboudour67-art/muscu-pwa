import type { SetLog } from '../types'

export interface PointSemaine {
  semaine: number
  chargeMax: number
  volume: number
  e1rm: number
}

// Epley estimated 1RM
export function e1rm(charge: number, reps: number): number {
  return charge * (1 + reps / 30)
}

// Group logged sets of one exercise by week.
export function progressionParSemaine(sets: SetLog[]): PointSemaine[] {
  const map = new Map<number, { chargeMax: number; volume: number; e1rm: number }>()
  for (const s of sets) {
    if (s.charge == null) continue
    const reps = s.reps ?? 0
    const cur = map.get(s.semaine) ?? { chargeMax: 0, volume: 0, e1rm: 0 }
    cur.chargeMax = Math.max(cur.chargeMax, s.charge)
    cur.volume += s.charge * reps
    cur.e1rm = Math.max(cur.e1rm, reps > 0 ? e1rm(s.charge, reps) : s.charge)
    map.set(s.semaine, cur)
  }
  return [...map.entries()]
    .map(([semaine, v]) => ({
      semaine,
      chargeMax: Math.round(v.chargeMax * 10) / 10,
      volume: Math.round(v.volume),
      e1rm: Math.round(v.e1rm * 10) / 10,
    }))
    .sort((a, b) => a.semaine - b.semaine)
}

export interface PR {
  chargeMax: number
  repsMax: number
  volumeSerie: number
  e1rm: number
}

export function records(sets: SetLog[]): PR {
  let chargeMax = 0
  let repsMax = 0
  let volumeSerie = 0
  let best1rm = 0
  for (const s of sets) {
    const c = s.charge ?? 0
    const r = s.reps ?? 0
    chargeMax = Math.max(chargeMax, c)
    repsMax = Math.max(repsMax, r)
    volumeSerie = Math.max(volumeSerie, c * r)
    if (c > 0) best1rm = Math.max(best1rm, r > 0 ? e1rm(c, r) : c)
  }
  return {
    chargeMax,
    repsMax,
    volumeSerie: Math.round(volumeSerie),
    e1rm: Math.round(best1rm * 10) / 10,
  }
}

// Weekly average of body weight (moyenne par semaine)
export interface PoidsSemaine {
  semaine: number
  poidsMoyen: number
  tourTaille: number | null
  pasMoyen: number | null
}

export function poidsParSemaine(
  rows: { semaine: number; poidsMatin: number | null; tourTaille: number | null; pas: number | null }[],
): PoidsSemaine[] {
  const map = new Map<number, { p: number[]; t: number[]; pas: number[] }>()
  for (const b of rows) {
    const cur = map.get(b.semaine) ?? { p: [], t: [], pas: [] }
    if (b.poidsMatin != null) cur.p.push(b.poidsMatin)
    if (b.tourTaille != null) cur.t.push(b.tourTaille)
    if (b.pas != null) cur.pas.push(b.pas)
    map.set(b.semaine, cur)
  }
  const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null)
  return [...map.entries()]
    .map(([semaine, v]) => ({
      semaine,
      poidsMoyen: Math.round((avg(v.p) ?? 0) * 10) / 10,
      tourTaille: v.t.length ? Math.round((avg(v.t) as number) * 10) / 10 : null,
      pasMoyen: v.pas.length ? Math.round(avg(v.pas) as number) : null,
    }))
    .filter((x) => x.poidsMoyen > 0 || x.tourTaille != null || x.pasMoyen != null)
    .sort((a, b) => a.semaine - b.semaine)
}
