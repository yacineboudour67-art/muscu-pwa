// Shape of data/programme.json

export interface Echauffement {
  nom: string
  series: string
  reps: string
  charge: string
  remarque: string
}

export interface Exercice {
  num: number
  position: string
  nom: string
  mouvement: string
  series: string
  reps: string
  rir: string
  chargeDepart: string
  repos: string
  consignes: string
  alternative: string | null
  superset: boolean
}

export interface Seance {
  id: string
  cle: string
  titre: string
  echauffement: Echauffement[]
  exercices: Exercice[]
}

export interface Semaine {
  numero: number
  titre: string
  note: string
}

export interface PlanAlimentaire {
  phase: string
  objectifs: Record<string, string>
  suiviColonnes: string[]
  suiviSemaines: string[]
}

export interface Programme {
  meta: {
    source: string
    titre: string
    nbSemaines: number
    seuilDouleurGenou: number
    legendeGenou: string
    couleurs: { semaine: string; entete: string }
  }
  semaines: Semaine[]
  seances: Seance[]
  volumeHebdomadaire: Record<string, string>
  planAlimentaire: PlanAlimentaire
}

// ---- Logged data (IndexedDB) ----

export interface SetLog {
  id?: number
  date: string // ISO date (yyyy-mm-dd)
  ts: number // created timestamp
  semaine: number
  seanceId: string
  seanceTitre: string
  exerciceNom: string
  exerciceNum: number
  serie: number
  charge: number | null
  reps: number | null
  rir: string
  douleurGenou: number | null
  note: string
  synced: 0 | 1
}

export interface SeanceLog {
  id?: number
  date: string
  ts: number
  semaine: number
  seanceId: string
  seanceTitre: string
  douleurFin: number | null
  note: string
  termine: boolean
  synced: 0 | 1
}

export interface BodyLog {
  id?: number
  date: string
  ts: number
  semaine: number
  poidsMatin: number | null
  tourTaille: number | null
  pas: number | null
  note: string
  synced: 0 | 1
}

export interface OutboxItem {
  id?: number
  ts: number
  kind: 'set' | 'body' | 'seance'
  payload: any
  tries: number
}

export interface Setting {
  key: string
  value: any
}
