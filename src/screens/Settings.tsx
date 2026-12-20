import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, getSetting, setSetting } from '../db'
import { programme } from '../programme'
import { exportCSV, exportXLSX } from '../lib/export'
import { flushOutbox, resyncAll, testConnection } from '../lib/sync'
import { Button, Card, Pill, SectionTitle } from '../components/ui'

export default function Settings() {
  const [url, setUrl] = useState('')
  const [status, setStatus] = useState<string>('')
  const pending = useLiveQuery(() => db.outbox.count(), [], 0)
  const nbSets = useLiveQuery(() => db.sets.count(), [], 0)
  const nbBody = useLiveQuery(() => db.body.count(), [], 0)

  useEffect(() => {
    void getSetting<string>('scriptUrl', '').then(setUrl)
  }, [])

  async function save() {
    await setSetting('scriptUrl', url.trim())
    setStatus('URL enregistrée.')
    setTimeout(() => setStatus(''), 2500)
  }

  async function test() {
    setStatus('Test en cours…')
    await setSetting('scriptUrl', url.trim())
    try {
      const ok = await testConnection()
      setStatus(ok ? '✅ Connexion OK' : '❌ Échec de connexion')
    } catch (e) {
      setStatus('❌ Erreur : ' + (e as Error).message)
    }
  }

  async function flush() {
    setStatus('Envoi…')
    const r = await flushOutbox()
    setStatus(`Envoyé ${r.sent}, reste ${r.left} en attente.`)
  }

  async function resync() {
    const u = url.trim()
    if (!u) {
      setStatus('Renseigne d’abord l’URL du script.')
      return
    }
    await setSetting('scriptUrl', u)
    setStatus('Envoi de tout l’historique…')
    const r = await resyncAll()
    setStatus(`Envoyé ${r.sent} ligne(s), reste ${r.left} en attente.`)
  }

  async function reset() {
    if (!confirm('Effacer TOUTES les données locales (séries, poids) ? Irréversible.')) return
    await db.sets.clear()
    await db.body.clear()
    await db.seanceLogs.clear()
    await db.outbox.clear()
    setStatus('Données locales effacées.')
  }

  return (
    <div className="safe-top">
      <div className="px-4 pt-4">
        <h1 className="text-2xl font-bold">Réglages</h1>

        <SectionTitle>Export</SectionTitle>
        <Card className="p-4 space-y-3">
          <p className="text-sm text-muted">
            Exporte le journal (séries) et le suivi corporel au format du fichier d'analyse.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="ghost" onClick={() => void exportCSV()}>
              ⬇ CSV
            </Button>
            <Button variant="ghost" onClick={() => void exportXLSX()}>
              ⬇ Excel (.xlsx)
            </Button>
          </div>
          <p className="text-xs text-muted">
            {nbSets} séries · {nbBody} entrées corporelles
          </p>
        </Card>

        <SectionTitle>Synchronisation Google Sheets</SectionTitle>
        <Card className="p-4 space-y-3">
          <label className="text-sm text-muted">URL du script (application web)</label>
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://script.google.com/macros/s/.../exec"
            className="w-full rounded-lg bg-card2 border border-line px-3 py-3 text-sm break-all"
          />
          <div className="grid grid-cols-2 gap-3">
            <Button variant="ghost" onClick={test}>
              Tester
            </Button>
            <Button variant="primary" onClick={save}>
              Enregistrer
            </Button>
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className="text-sm text-muted">En attente d'envoi</span>
            <Pill color={pending ? 'week' : 'good'}>{pending}</Pill>
          </div>
          <Button variant="ghost" onClick={flush} disabled={!pending}>
            Forcer l'envoi
          </Button>
          <Button variant="primary" onClick={resync}>
            ⬆ Tout (ré)envoyer vers Sheets
          </Button>
          {status && <p className="text-sm text-center text-txt">{status}</p>}
        </Card>

        <SectionTitle>Programme</SectionTitle>
        <Card className="p-4 text-sm space-y-1">
          <div className="flex justify-between">
            <span className="text-muted">Source</span>
            <span>{programme.meta.source}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Semaines</span>
            <span>{programme.meta.nbSemaines}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Séances</span>
            <span>{programme.seances.length}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Seuil alerte genou</span>
            <span>&gt; {programme.meta.seuilDouleurGenou}/10</span>
          </div>
        </Card>

        <SectionTitle>Données</SectionTitle>
        <Card className="p-4">
          <Button variant="danger" onClick={reset}>
            Effacer les données locales
          </Button>
        </Card>
        <div className="h-6" />
      </div>
    </div>
  )
}
