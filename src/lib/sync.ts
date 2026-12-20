import { db, getSetting } from '../db'

const URL_KEY = 'scriptUrl'

export async function getScriptUrl(): Promise<string> {
  return getSetting<string>(URL_KEY, '')
}

export function isOnline(): boolean {
  return typeof navigator === 'undefined' ? true : navigator.onLine
}

// Enqueue a payload to be sent to Google Sheets later.
export async function enqueue(
  kind: 'set' | 'body' | 'seance',
  payload: any,
): Promise<void> {
  await db.outbox.add({ ts: Date.now(), kind, payload, tries: 0 })
}

// POST helper: text/plain avoids a CORS preflight on Apps Script web apps.
async function post(url: string, body: any): Promise<any> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body),
    redirect: 'follow',
  })
  if (!res.ok) throw new Error('HTTP ' + res.status)
  const txt = await res.text()
  try {
    return JSON.parse(txt)
  } catch {
    return { ok: true, raw: txt }
  }
}

let flushing = false

// Send every pending item. Marks the source rows synced on success.
export async function flushOutbox(): Promise<{ sent: number; left: number }> {
  if (flushing) return { sent: 0, left: await db.outbox.count() }
  const url = await getScriptUrl()
  if (!url || !isOnline()) return { sent: 0, left: await db.outbox.count() }
  flushing = true
  let sent = 0
  try {
    const items = await db.outbox.orderBy('ts').toArray()
    for (const item of items) {
      try {
        await post(url, { type: item.kind, row: item.payload })
        // mark the source row as synced
        if (item.kind === 'set' && item.payload.id)
          await db.sets.update(item.payload.id, { synced: 1 })
        if (item.kind === 'body' && item.payload.id)
          await db.body.update(item.payload.id, { synced: 1 })
        if (item.kind === 'seance' && item.payload.id)
          await db.seanceLogs.update(item.payload.id, { synced: 1 })
        await db.outbox.delete(item.id!)
        sent++
      } catch {
        // stop at first failure (likely offline / bad URL); keep the rest queued
        await db.outbox.update(item.id!, { tries: item.tries + 1 })
        break
      }
    }
  } finally {
    flushing = false
  }
  return { sent, left: await db.outbox.count() }
}

// Re-queue every not-yet-synced row (backfill history to Sheets), then flush.
export async function resyncAll(): Promise<{ sent: number; left: number }> {
  const sets = await db.sets.where('synced').equals(0).toArray()
  for (const r of sets) await enqueue('set', r)
  const body = await db.body.where('synced').equals(0).toArray()
  for (const r of body) await enqueue('body', r)
  const seances = await db.seanceLogs.where('synced').equals(0).toArray()
  for (const r of seances) await enqueue('seance', r)
  return flushOutbox()
}

// Fetch the program JSON from the sheet (optional, to refresh from Sheets).
export async function fetchProgrammeFromSheet(): Promise<any | null> {
  const url = await getScriptUrl()
  if (!url) return null
  const res = await fetch(url, { method: 'GET', redirect: 'follow' })
  if (!res.ok) throw new Error('HTTP ' + res.status)
  return res.json()
}

export async function testConnection(): Promise<boolean> {
  const url = await getScriptUrl()
  if (!url) return false
  const res = await fetch(url, { method: 'GET', redirect: 'follow' })
  return res.ok
}

// Auto-flush when connectivity returns.
export function initSync() {
  if (typeof window === 'undefined') return
  window.addEventListener('online', () => void flushOutbox())
  // periodic retry
  setInterval(() => void flushOutbox(), 60_000)
  void flushOutbox()
}
