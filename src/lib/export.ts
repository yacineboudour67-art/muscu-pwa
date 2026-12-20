import * as XLSX from 'xlsx'
import { db } from '../db'

// Columns match the "Journal" tab of the Google Sheet (part 2 of the spec).
const JOURNAL_HEADERS = [
  'date',
  'semaine',
  'séance',
  'exercice',
  'série',
  'charge',
  'reps',
  'RIR',
  'douleur genou',
  'note',
]

const BODY_HEADERS = [
  'date',
  'semaine',
  'poids matin (kg)',
  'tour de taille (cm)',
  'pas',
  'note',
]

async function journalRows(): Promise<(string | number)[][]> {
  const sets = await db.sets.orderBy('ts').toArray()
  return sets.map((s) => [
    s.date,
    s.semaine,
    s.seanceTitre,
    s.exerciceNom,
    s.serie,
    s.charge ?? '',
    s.reps ?? '',
    s.rir ?? '',
    s.douleurGenou ?? '',
    s.note ?? '',
  ])
}

async function bodyRows(): Promise<(string | number)[][]> {
  const rows = await db.body.orderBy('ts').toArray()
  return rows.map((b) => [
    b.date,
    b.semaine,
    b.poidsMatin ?? '',
    b.tourTaille ?? '',
    b.pas ?? '',
    b.note ?? '',
  ])
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

function csvEscape(v: string | number): string {
  const s = String(v)
  return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
}

function toCSV(headers: string[], rows: (string | number)[][]): string {
  const lines = [headers, ...rows].map((r) => r.map(csvEscape).join(';'))
  return '﻿' + lines.join('\r\n') // BOM for Excel/accents
}

const stamp = () => new Date().toISOString().slice(0, 10)

export async function exportCSV() {
  const journal = await journalRows()
  const body = await bodyRows()
  download(
    new Blob([toCSV(JOURNAL_HEADERS, journal)], { type: 'text/csv;charset=utf-8' }),
    `muscu_journal_${stamp()}.csv`,
  )
  download(
    new Blob([toCSV(BODY_HEADERS, body)], { type: 'text/csv;charset=utf-8' }),
    `muscu_suivi-corporel_${stamp()}.csv`,
  )
}

export async function exportXLSX() {
  const journal = await journalRows()
  const body = await bodyRows()
  const wb = XLSX.utils.book_new()
  const wsJ = XLSX.utils.aoa_to_sheet([JOURNAL_HEADERS, ...journal])
  const wsB = XLSX.utils.aoa_to_sheet([BODY_HEADERS, ...body])
  XLSX.utils.book_append_sheet(wb, wsJ, 'Journal')
  XLSX.utils.book_append_sheet(wb, wsB, 'Plan Alimentaire')
  XLSX.writeFile(wb, `muscu_export_${stamp()}.xlsx`)
}
