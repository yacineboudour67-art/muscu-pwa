import raw from '../data/programme.json'
import type { Programme, Seance } from './types'

export const programme = raw as unknown as Programme

export function getSeance(id: string): Seance | undefined {
  return programme.seances.find((s) => s.id === id)
}

// Order of sessions in a typical training week
export const ordreSeances = programme.seances.map((s) => s.id)

export function seanceSuivante(dernierId: string | null): Seance {
  if (!dernierId) return programme.seances[0]
  const idx = ordreSeances.indexOf(dernierId)
  const next = (idx + 1) % programme.seances.length
  return programme.seances[next]
}
