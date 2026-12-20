import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { getSeance } from '../programme'
import { db, setSetting } from '../db'
import { nbSeries, num, reposEnSecondes, todayISO } from '../lib/format'
import { enqueue, flushOutbox } from '../lib/sync'
import type { SetLog } from '../types'
import { Button, Card, Pill } from '../components/ui'
import PainSlider from '../components/PainSlider'
import RestTimer from '../components/RestTimer'

interface SerieState {
  charge: string
  reps: string
  done: boolean
}

export default function Session({
  seanceId,
  semaine,
  onExit,
}: {
  seanceId: string
  semaine: number
  onExit: () => void
}) {
  const seance = getSeance(seanceId)
  const isLower = seance?.cle === 'Lower'

  // steps: 0 = warmup, 1..N = exercises, N+1 = end
  const [step, setStep] = useState(0)
  const [serieData, setSerieData] = useState<Record<string, SerieState>>({})
  const [pain, setPain] = useState<Record<number, number>>({})
  const [showAlt, setShowAlt] = useState<Record<number, boolean>>({})
  const [rest, setRest] = useState<number | null>(null)
  const [painFin, setPainFin] = useState<number | null>(isLower ? 0 : null)
  const [noteFin, setNoteFin] = useState('')

  const exos = seance?.exercices ?? []
  const totalSteps = 1 + exos.length + 1 // warmup + exos + end
  const curExIndex = step - 1
  const ex = curExIndex >= 0 && curExIndex < exos.length ? exos[curExIndex] : null

  // Dernière perf de l'exercice courant (toutes séances confondues, hors aujourd'hui)
  const lastSets = useLiveQuery(
    () =>
      ex
        ? db.sets.where('exerciceNom').equals(ex.nom).reverse().sortBy('ts')
        : Promise.resolve([] as SetLog[]),
    [ex?.nom],
    [] as SetLog[],
  )
  const lastBySerie = useMemo(() => {
    const m = new Map<number, SetLog>()
    const today = todayISO()
    for (const s of lastSets ?? []) {
      if (s.date === today) continue
      if (!m.has(s.serie)) m.set(s.serie, s) // reverse+sortBy ts => first seen is most recent
    }
    return m
  }, [lastSets])

  if (!seance) return <div className="p-6">Séance introuvable.</div>

  const nSeries = ex ? nbSeries(ex.series) : 0

  function key(serie: number) {
    return `${curExIndex}_${serie}`
  }
  function getSerie(serie: number): SerieState {
    return serieData[key(serie)] ?? { charge: '', reps: '', done: false }
  }
  function setSerie(serie: number, patch: Partial<SerieState>) {
    setSerieData((p) => ({ ...p, [key(serie)]: { ...getSerie(serie), ...patch } }))
  }

  async function validerSerie(serie: number) {
    if (!ex || !seance) return
    const st = getSerie(serie)
    const row: SetLog = {
      date: todayISO(),
      ts: Date.now(),
      semaine,
      seanceId: seance.id,
      seanceTitre: seance.cle,
      exerciceNom: ex.nom,
      exerciceNum: ex.num,
      serie,
      charge: num(st.charge),
      reps: num(st.reps),
      rir: ex.rir,
      douleurGenou: isLower ? (pain[curExIndex] ?? 0) : null,
      note: '',
      synced: 0,
    }
    const id = await db.sets.add(row)
    await enqueue('set', { ...row, id })
    void flushOutbox()
    setSerie(serie, { done: true })
    setRest(reposEnSecondes(ex.repos))
  }

  async function terminer() {
    if (!seance) return
    const log = {
      date: todayISO(),
      ts: Date.now(),
      semaine,
      seanceId: seance.id,
      seanceTitre: seance.cle,
      douleurFin: painFin,
      note: noteFin,
      termine: true,
      synced: 0 as const,
    }
    const id = await db.seanceLogs.add(log)
    await enqueue('seance', { ...log, id })
    void flushOutbox()
    await setSetting('semaine', semaine)
    onExit()
  }

  const progressPct = (step / (totalSteps - 1)) * 100

  return (
    <div className="min-h-full flex flex-col">
      {/* header */}
      <div className="safe-top bg-head text-white px-4 pt-3 pb-3 sticky top-0 z-30">
        <div className="flex items-center justify-between">
          <button onClick={onExit} className="text-white/80 text-sm font-medium">
            ✕ Quitter
          </button>
          <div className="text-sm font-semibold">
            {seance.cle} · S{semaine}
          </div>
          <div className="text-sm text-white/70">
            {step}/{totalSteps - 1}
          </div>
        </div>
        <div className="mt-2 h-1.5 rounded-full bg-white/20 overflow-hidden">
          <div className="h-full bg-week transition-all" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      <div className="flex-1 px-4 pb-28 pt-4">
        {/* WARMUP */}
        {step === 0 && (
          <div>
            <h1 className="text-2xl font-bold mb-1">Échauffement</h1>
            <p className="text-muted text-sm mb-4">{seance.titre}</p>
            <div className="space-y-2">
              {seance.echauffement.map((w, i) => (
                <Card key={i} className="p-3">
                  <div className="font-semibold">{w.nom}</div>
                  <div className="text-sm text-muted">
                    {w.series && `${w.series} × `}
                    {w.reps}
                    {w.charge && w.charge !== 'X' ? ` · ${w.charge}` : ''}
                    {w.remarque ? ` · ${w.remarque}` : ''}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* EXERCISE */}
        {ex && (
          <div>
            <div className="flex items-start justify-between gap-2 mb-1">
              <h1 className="text-2xl font-bold leading-tight">
                {ex.nom}
                {ex.superset && <span className="text-week text-base ml-2">⟲ superset</span>}
              </h1>
            </div>
            <div className="flex flex-wrap gap-1.5 mb-3">
              <Pill color="head">{ex.reps} reps</Pill>
              {ex.rir && <Pill color="muted">RIR {ex.rir}</Pill>}
              {ex.repos && <Pill color="muted">repos {ex.repos}</Pill>}
              {ex.chargeDepart && <Pill color="week">départ {ex.chargeDepart}</Pill>}
            </div>
            {ex.consignes && (
              <p className="text-sm text-muted mb-3">💡 {ex.consignes}</p>
            )}

            <button
              onClick={() => setShowAlt((p) => ({ ...p, [curExIndex]: !p[curExIndex] }))}
              className="w-full rounded-xl border border-head/40 bg-head/10 px-3 py-2.5 text-sm font-semibold text-headlight mb-4 active:bg-head/20"
            >
              🔄 Alternative {showAlt[curExIndex] ? '▲' : '▼'}
            </button>
            {showAlt[curExIndex] && (
              <Card className="p-3 mb-4 -mt-2">
                <div className="text-sm">
                  {ex.alternative ? (
                    <>
                      <span className="text-muted">Si machine prise ou gêne : </span>
                      <span className="font-semibold">{ex.alternative}</span>
                    </>
                  ) : (
                    <span className="text-muted">
                      Pas d'alternative notée. Adapte la charge/amplitude ou prends une machine
                      équivalente. {isLower && 'Priorité : pas de douleur au genou.'}
                    </span>
                  )}
                </div>
              </Card>
            )}

            {/* séries */}
            <div className="space-y-2">
              {Array.from({ length: nSeries }, (_, i) => i + 1).map((serie) => {
                const st = getSerie(serie)
                const last = lastBySerie.get(serie)
                return (
                  <Card
                    key={serie}
                    className={`p-3 ${st.done ? 'border-good/50 bg-good/5' : ''}`}
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-8 text-center">
                        <div className="text-xs text-muted">Série</div>
                        <div className="text-xl font-bold">{serie}</div>
                      </div>
                      <div className="flex-1">
                        <label className="text-[11px] text-muted">Charge (kg)</label>
                        <input
                          type="number"
                          inputMode="decimal"
                          value={st.charge}
                          placeholder={last?.charge != null ? String(last.charge) : '–'}
                          onChange={(e) => setSerie(serie, { charge: e.target.value })}
                          className="w-full rounded-lg bg-card2 border border-line px-3 py-3 text-xl font-semibold text-center"
                        />
                      </div>
                      <div className="flex-1">
                        <label className="text-[11px] text-muted">Reps</label>
                        <input
                          type="number"
                          inputMode="numeric"
                          value={st.reps}
                          placeholder={last?.reps != null ? String(last.reps) : '–'}
                          onChange={(e) => setSerie(serie, { reps: e.target.value })}
                          className="w-full rounded-lg bg-card2 border border-line px-3 py-3 text-xl font-semibold text-center"
                        />
                      </div>
                      <button
                        onClick={() => validerSerie(serie)}
                        className={`h-12 w-12 shrink-0 rounded-xl text-2xl font-bold ${
                          st.done ? 'bg-good text-black' : 'bg-head text-white active:bg-headlight'
                        }`}
                      >
                        {st.done ? '✓' : '→'}
                      </button>
                    </div>
                    {last && (
                      <div className="text-[11px] text-muted mt-1.5 pl-10">
                        Dernière fois : {last.charge ?? '–'} kg × {last.reps ?? '–'} reps (S
                        {last.semaine})
                      </div>
                    )}
                  </Card>
                )
              })}
            </div>

            {isLower && (
              <div className="mt-4">
                <PainSlider
                  value={pain[curExIndex] ?? 0}
                  onChange={(v) => setPain((p) => ({ ...p, [curExIndex]: v }))}
                  label={`Douleur genou — ${ex.nom}`}
                />
              </div>
            )}
          </div>
        )}

        {/* END */}
        {step === totalSteps - 1 && (
          <div>
            <h1 className="text-2xl font-bold mb-4">Fin de séance 🎉</h1>
            <PainSlider
              value={painFin}
              onChange={setPainFin}
              label="Douleur genou en fin de séance"
            />
            <label className="block text-sm text-muted mt-4 mb-1">Note (optionnel)</label>
            <textarea
              value={noteFin}
              onChange={(e) => setNoteFin(e.target.value)}
              placeholder="Sensations, gêne, énergie…"
              className="w-full rounded-xl bg-card2 border border-line p-3 text-base min-h-[90px]"
            />
            <div className="mt-5">
              <Button variant="good" onClick={terminer}>
                ✓ Terminer la séance
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* nav bar */}
      <div className="fixed bottom-0 inset-x-0 bg-card/95 backdrop-blur border-t border-line safe-bottom z-30 px-4 py-3">
        <div className="flex gap-3">
          {step > 0 && (
            <button
              onClick={() => setStep((s) => s - 1)}
              className="flex-1 rounded-2xl bg-card2 border border-line py-3.5 font-semibold active:bg-line"
            >
              ← Précédent
            </button>
          )}
          {step < totalSteps - 1 && (
            <button
              onClick={() => setStep((s) => s + 1)}
              className="flex-[2] rounded-2xl bg-week text-black py-3.5 font-bold active:bg-weekdim"
            >
              {step === 0 ? 'Démarrer les exercices →' : 'Exercice suivant →'}
            </button>
          )}
        </div>
      </div>

      {rest != null && <RestTimer seconds={rest} onClose={() => setRest(null)} />}
    </div>
  )
}
