import { programme } from '../programme'

const SEUIL = programme.meta.seuilDouleurGenou

export function couleurDouleur(v: number): string {
  if (v <= 2) return 'text-good'
  if (v <= 4) return 'text-warn'
  return 'text-danger'
}

export default function PainSlider({
  value,
  onChange,
  label = 'Douleur genou G',
}: {
  value: number | null
  onChange: (v: number) => void
  label?: string
}) {
  const v = value ?? 0
  const alerte = v > SEUIL
  return (
    <div className="rounded-xl bg-card2 p-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm text-muted">{label}</span>
        <span className={`text-2xl font-bold tabular-nums ${couleurDouleur(v)}`}>{v}/10</span>
      </div>
      <input
        type="range"
        min={0}
        max={10}
        step={1}
        value={v}
        onChange={(e) => onChange(parseInt(e.target.value, 10))}
        className="w-full"
      />
      <div className="flex justify-between text-[10px] text-muted mt-1 px-0.5">
        <span>0</span>
        <span>5</span>
        <span>10</span>
      </div>
      {alerte && (
        <div className="mt-2 rounded-lg bg-danger/15 border border-danger/40 p-2.5 text-sm text-danger font-semibold">
          ⚠️ Arrête l'exercice ou passe à l'alternative. {programme.meta.legendeGenou}
        </div>
      )}
    </div>
  )
}
