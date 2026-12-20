import { useLiveQuery } from 'dexie-react-hooks'
import { programme, seanceSuivante } from '../programme'
import { db, getSetting, setSetting } from '../db'
import { Card, Button, Pill, SectionTitle } from '../components/ui'
import type { Nav } from '../App'

export default function Home({ nav }: { nav: Nav }) {
  const semaine = useLiveQuery(() => getSetting<number>('semaine', 1), [], 1)
  const dernier = useLiveQuery(
    () => db.seanceLogs.orderBy('ts').reverse().first(),
    [],
  )

  const sem = programme.semaines.find((s) => s.numero === semaine) ?? programme.semaines[0]
  const prochaine = seanceSuivante(dernier?.seanceId ?? null)

  async function changeSemaine(delta: number) {
    const n = Math.min(programme.meta.nbSemaines, Math.max(1, (semaine ?? 1) + delta))
    await setSetting('semaine', n)
  }

  return (
    <div>
      {/* Bandeau semaine (orange) */}
      <div className="bg-week text-black safe-top">
        <div className="px-4 pt-4 pb-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => changeSemaine(-1)}
              className="h-9 w-9 rounded-full bg-black/15 text-xl font-bold active:bg-black/25"
            >
              −
            </button>
            <div className="text-center">
              <div className="text-xs font-semibold opacity-70">SEMAINE</div>
              <div className="text-4xl font-extrabold leading-none">{sem.numero}</div>
              <div className="text-xs opacity-70">/ {programme.meta.nbSemaines}</div>
            </div>
            <button
              onClick={() => changeSemaine(1)}
              className="h-9 w-9 rounded-full bg-black/15 text-xl font-bold active:bg-black/25"
            >
              +
            </button>
          </div>
          {sem.note && sem.note !== sem.titre && (
            <div className="mt-3 text-center text-sm font-semibold bg-black/10 rounded-lg px-3 py-1.5">
              {sem.note}
            </div>
          )}
        </div>
      </div>

      <div className="px-4">
        <SectionTitle>Prochaine séance</SectionTitle>
        <Card className="overflow-hidden">
          <div className="bg-head px-4 py-3">
            <div className="text-white font-bold text-lg">{prochaine.titre}</div>
            <div className="text-white/70 text-xs mt-0.5">
              {prochaine.exercices.filter((e) => !e.superset).length} exercices ·{' '}
              {prochaine.echauffement.length} échauffements
            </div>
          </div>
          <div className="p-4">
            <div className="flex flex-wrap gap-1.5 mb-4">
              {prochaine.exercices
                .filter((e) => e.position)
                .slice(0, 8)
                .map((e, i) => (
                  <Pill key={i} color="muted">
                    {e.nom}
                  </Pill>
                ))}
            </div>
            <Button variant="week" onClick={() => nav.goSession(prochaine.id, sem.numero)}>
              ▶ Commencer
            </Button>
          </div>
        </Card>

        <SectionTitle>Toutes les séances</SectionTitle>
        <div className="space-y-2">
          {programme.seances.map((s) => (
            <Card
              key={s.id}
              onClick={() => nav.goSession(s.id, sem.numero)}
              className="p-4 flex items-center justify-between"
            >
              <div>
                <div className="font-semibold">{s.cle}</div>
                <div className="text-xs text-muted">
                  {s.exercices.filter((e) => e.position).length} exercices
                </div>
              </div>
              <span className="text-week text-2xl">▶</span>
            </Card>
          ))}
        </div>

        <SectionTitle>Objectifs nutrition</SectionTitle>
        <Card className="p-4 space-y-2">
          {Object.entries(programme.planAlimentaire.objectifs)
            .slice(0, 6)
            .map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 text-sm">
                <span className="text-muted shrink-0">{k}</span>
                <span className="text-right">{v}</span>
              </div>
            ))}
        </Card>
        <div className="h-4" />
      </div>
    </div>
  )
}
