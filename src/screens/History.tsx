import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { db } from '../db'
import { programme } from '../programme'
import { progressionParSemaine, records } from '../lib/stats'
import { Card, Pill, SectionTitle } from '../components/ui'

export default function History() {
  const sets = useLiveQuery(() => db.sets.orderBy('ts').toArray(), [], [])

  // exercises that have logged data, else all program exercises
  const exercicesAvecData = useMemo(() => {
    const s = new Set((sets ?? []).map((x) => x.exerciceNom))
    return [...s]
  }, [sets])

  const tousExos = useMemo(() => {
    const names: string[] = []
    for (const se of programme.seances)
      for (const e of se.exercices) if (e.nom && !names.includes(e.nom)) names.push(e.nom)
    return names
  }, [])

  const liste = exercicesAvecData.length ? exercicesAvecData : tousExos
  const [sel, setSel] = useState<string>('')
  const exo = sel || liste[0] || ''

  const exoSets = useMemo(
    () => (sets ?? []).filter((s) => s.exerciceNom === exo),
    [sets, exo],
  )
  const serie = useMemo(() => progressionParSemaine(exoSets), [exoSets])
  const pr = useMemo(() => records(exoSets), [exoSets])

  const nbSeances = useLiveQuery(() => db.seanceLogs.count(), [], 0)

  return (
    <div className="safe-top">
      <div className="px-4 pt-4">
        <h1 className="text-2xl font-bold">Progression</h1>
        <p className="text-muted text-sm">
          {nbSeances} séance(s) · {(sets ?? []).length} séries enregistrées
        </p>

        <SectionTitle>Exercice</SectionTitle>
        <select
          value={exo}
          onChange={(e) => setSel(e.target.value)}
          className="w-full rounded-xl bg-card2 border border-line px-3 py-3 text-base"
        >
          {liste.map((n) => (
            <option key={n} value={n}>
              {n}
              {exercicesAvecData.includes(n) ? '' : ' (pas de données)'}
            </option>
          ))}
        </select>

        {/* PR cards */}
        <SectionTitle>Records</SectionTitle>
        <div className="grid grid-cols-2 gap-2">
          <PRCard label="Charge max" value={pr.chargeMax ? `${pr.chargeMax} kg` : '–'} color="week" />
          <PRCard label="Reps max" value={pr.repsMax ? `${pr.repsMax}` : '–'} color="head" />
          <PRCard
            label="Volume / série"
            value={pr.volumeSerie ? `${pr.volumeSerie} kg` : '–'}
            color="head"
          />
          <PRCard label="1RM estimé" value={pr.e1rm ? `${pr.e1rm} kg` : '–'} color="good" />
        </div>

        <SectionTitle>Charge max par semaine</SectionTitle>
        <Card className="p-3">
          {serie.length ? (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={serie} margin={{ top: 5, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid stroke="#2b2f38" vertical={false} />
                <XAxis
                  dataKey="semaine"
                  stroke="#9aa0ac"
                  tickFormatter={(v) => `S${v}`}
                  fontSize={12}
                />
                <YAxis stroke="#9aa0ac" fontSize={12} />
                <Tooltip
                  contentStyle={{ background: '#191c22', border: '1px solid #2b2f38', borderRadius: 12 }}
                  labelFormatter={(v) => `Semaine ${v}`}
                  formatter={(v: number) => [`${v} kg`, 'Charge max']}
                />
                <Line type="monotone" dataKey="chargeMax" stroke="#E8821E" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <Empty />
          )}
        </Card>

        <SectionTitle>Volume par semaine (kg × reps)</SectionTitle>
        <Card className="p-3 mb-6">
          {serie.length ? (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={serie} margin={{ top: 5, right: 8, left: -10, bottom: 0 }}>
                <CartesianGrid stroke="#2b2f38" vertical={false} />
                <XAxis
                  dataKey="semaine"
                  stroke="#9aa0ac"
                  tickFormatter={(v) => `S${v}`}
                  fontSize={12}
                />
                <YAxis stroke="#9aa0ac" fontSize={12} />
                <Tooltip
                  contentStyle={{ background: '#191c22', border: '1px solid #2b2f38', borderRadius: 12 }}
                  labelFormatter={(v) => `Semaine ${v}`}
                  formatter={(v: number) => [`${v} kg`, 'Volume']}
                />
                <Line type="monotone" dataKey="volume" stroke="#3f6ac0" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <Empty />
          )}
        </Card>
      </div>
    </div>
  )
}

function PRCard({ label, value, color }: { label: string; value: string; color: any }) {
  return (
    <Card className="p-3">
      <div className="text-xs text-muted mb-1">{label}</div>
      <div className="text-xl font-bold">
        <Pill color={color}>{value}</Pill>
      </div>
    </Card>
  )
}

function Empty() {
  return (
    <div className="h-[200px] flex items-center justify-center text-muted text-sm text-center px-6">
      Aucune donnée pour cet exercice. Enregistre une séance pour voir la courbe.
    </div>
  )
}
