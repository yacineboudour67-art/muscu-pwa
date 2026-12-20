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
import { db, getSetting } from '../db'
import { num, todayISO } from '../lib/format'
import { enqueue, flushOutbox } from '../lib/sync'
import { poidsParSemaine } from '../lib/stats'
import type { BodyLog } from '../types'
import { Button, Card, SectionTitle } from '../components/ui'

export default function Body() {
  const semaine = useLiveQuery(() => getSetting<number>('semaine', 1), [], 1)
  const rows = useLiveQuery(() => db.body.orderBy('ts').toArray(), [], [])

  const [poids, setPoids] = useState('')
  const [taille, setTaille] = useState('')
  const [pas, setPas] = useState('')
  const [note, setNote] = useState('')
  const [saved, setSaved] = useState(false)

  const parSemaine = useMemo(() => poidsParSemaine(rows ?? []), [rows])

  async function enregistrer() {
    const row: BodyLog = {
      date: todayISO(),
      ts: Date.now(),
      semaine: semaine ?? 1,
      poidsMatin: num(poids),
      tourTaille: num(taille),
      pas: num(pas),
      note,
      synced: 0,
    }
    if (row.poidsMatin == null && row.tourTaille == null && row.pas == null) return
    const id = await db.body.add(row)
    await enqueue('body', { ...row, id })
    void flushOutbox()
    setPoids('')
    setTaille('')
    setPas('')
    setNote('')
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const dernier = (rows ?? [])[(rows ?? []).length - 1]

  return (
    <div className="safe-top">
      <div className="px-4 pt-4">
        <h1 className="text-2xl font-bold">Suivi corporel</h1>
        <p className="text-muted text-sm">Semaine {semaine} · poids du matin</p>

        <Card className="p-4 mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Poids matin (kg)" value={poids} onChange={setPoids} placeholder="ex. 82.4" />
            <Field label="Tour de taille (cm)" value={taille} onChange={setTaille} placeholder="ex. 88" />
          </div>
          <Field label="Pas du jour" value={pas} onChange={setPas} placeholder="ex. 7500" int />
          <div>
            <label className="text-xs text-muted">Note</label>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-lg bg-card2 border border-line px-3 py-3 text-base"
            />
          </div>
          <Button variant={saved ? 'good' : 'week'} onClick={enregistrer}>
            {saved ? '✓ Enregistré' : 'Enregistrer aujourd’hui'}
          </Button>
        </Card>

        {dernier && (
          <p className="text-xs text-muted mt-2 text-center">
            Dernière entrée : {dernier.date} · {dernier.poidsMatin ?? '–'} kg ·{' '}
            {dernier.pas ?? '–'} pas
          </p>
        )}

        <SectionTitle>Poids moyen par semaine</SectionTitle>
        <Card className="p-3">
          {parSemaine.length ? (
            <ResponsiveContainer width="100%" height={210}>
              <LineChart data={parSemaine} margin={{ top: 5, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid stroke="#2b2f38" vertical={false} />
                <XAxis dataKey="semaine" stroke="#9aa0ac" tickFormatter={(v) => `S${v}`} fontSize={12} />
                <YAxis stroke="#9aa0ac" fontSize={12} domain={['dataMin - 1', 'dataMax + 1']} />
                <Tooltip
                  contentStyle={{ background: '#191c22', border: '1px solid #2b2f38', borderRadius: 12 }}
                  labelFormatter={(v) => `Semaine ${v}`}
                  formatter={(v: number, n) => [`${v} ${n === 'poidsMoyen' ? 'kg' : ''}`, n === 'poidsMoyen' ? 'Poids moyen' : n]}
                />
                <Line type="monotone" dataKey="poidsMoyen" stroke="#E8821E" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[210px] flex items-center justify-center text-muted text-sm text-center px-6">
              Enregistre ton poids pour voir la moyenne hebdomadaire.
            </div>
          )}
        </Card>

        {parSemaine.some((p) => p.tourTaille != null) && (
          <>
            <SectionTitle>Tour de taille (cm)</SectionTitle>
            <Card className="p-3">
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={parSemaine.filter((p) => p.tourTaille != null)} margin={{ top: 5, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="#2b2f38" vertical={false} />
                  <XAxis dataKey="semaine" stroke="#9aa0ac" tickFormatter={(v) => `S${v}`} fontSize={12} />
                  <YAxis stroke="#9aa0ac" fontSize={12} domain={['dataMin - 1', 'dataMax + 1']} />
                  <Tooltip
                    contentStyle={{ background: '#191c22', border: '1px solid #2b2f38', borderRadius: 12 }}
                    labelFormatter={(v) => `Semaine ${v}`}
                    formatter={(v: number) => [`${v} cm`, 'Tour de taille']}
                  />
                  <Line type="monotone" dataKey="tourTaille" stroke="#3f6ac0" strokeWidth={3} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </Card>
          </>
        )}
        <div className="h-6" />
      </div>
    </div>
  )
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  int,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  int?: boolean
}) {
  return (
    <div>
      <label className="text-xs text-muted">{label}</label>
      <input
        type="number"
        inputMode={int ? 'numeric' : 'decimal'}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg bg-card2 border border-line px-3 py-3 text-xl font-semibold text-center"
      />
    </div>
  )
}
