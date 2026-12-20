import React from 'react'

export function Card({
  children,
  className = '',
  onClick,
}: {
  children: React.ReactNode
  className?: string
  onClick?: () => void
}) {
  return (
    <div
      onClick={onClick}
      className={`rounded-2xl bg-card border border-line ${onClick ? 'active:scale-[0.99] transition' : ''} ${className}`}
    >
      {children}
    </div>
  )
}

export function Button({
  children,
  onClick,
  variant = 'primary',
  className = '',
  disabled,
  type = 'button',
}: {
  children: React.ReactNode
  onClick?: () => void
  variant?: 'primary' | 'week' | 'ghost' | 'danger' | 'good'
  className?: string
  disabled?: boolean
  type?: 'button' | 'submit'
}) {
  const styles: Record<string, string> = {
    primary: 'bg-head text-white active:bg-headlight',
    week: 'bg-week text-black font-bold active:bg-weekdim',
    ghost: 'bg-card2 text-txt border border-line active:bg-line',
    danger: 'bg-danger text-white',
    good: 'bg-good text-black font-bold',
  }
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`w-full rounded-2xl px-4 py-4 text-lg font-semibold transition disabled:opacity-40 ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  )
}

export function Pill({
  children,
  color = 'head',
}: {
  children: React.ReactNode
  color?: 'head' | 'week' | 'muted' | 'danger' | 'good'
}) {
  const c: Record<string, string> = {
    head: 'bg-head/20 text-headlight',
    week: 'bg-week/20 text-week',
    muted: 'bg-card2 text-muted',
    danger: 'bg-danger/20 text-danger',
    good: 'bg-good/20 text-good',
  }
  return (
    <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${c[color]}`}>
      {children}
    </span>
  )
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-sm font-bold uppercase tracking-wide text-muted mb-2 mt-5">{children}</h2>
}
