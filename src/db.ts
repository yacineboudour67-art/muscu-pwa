import Dexie, { type Table } from 'dexie'
import type { SetLog, SeanceLog, BodyLog, OutboxItem, Setting } from './types'

export class MuscuDB extends Dexie {
  sets!: Table<SetLog, number>
  seanceLogs!: Table<SeanceLog, number>
  body!: Table<BodyLog, number>
  outbox!: Table<OutboxItem, number>
  settings!: Table<Setting, string>

  constructor() {
    super('muscu-yacine')
    this.version(1).stores({
      sets: '++id, date, ts, semaine, seanceId, exerciceNom, synced',
      seanceLogs: '++id, date, ts, semaine, seanceId, synced',
      body: '++id, date, ts, semaine, synced',
      outbox: '++id, ts, kind',
      settings: 'key',
    })
  }
}

export const db = new MuscuDB()

// ---- settings helpers ----
export async function getSetting<T = any>(key: string, fallback: T): Promise<T> {
  const row = await db.settings.get(key)
  return row ? (row.value as T) : fallback
}

export async function setSetting(key: string, value: any): Promise<void> {
  await db.settings.put({ key, value })
}

// Dernière série enregistrée pour un exercice + numéro de série (toutes séances confondues)
export async function dernierePerf(
  exerciceNom: string,
  serie: number,
): Promise<SetLog | undefined> {
  const list = await db.sets
    .where('exerciceNom')
    .equals(exerciceNom)
    .filter((s) => s.serie === serie && (s.charge != null || s.reps != null))
    .sortBy('ts')
  return list.length ? list[list.length - 1] : undefined
}
