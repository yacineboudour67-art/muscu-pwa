import { useState } from 'react'
import Home from './screens/Home'
import Session from './screens/Session'
import History from './screens/History'
import Body from './screens/Body'
import Settings from './screens/Settings'

type Tab = 'home' | 'history' | 'body' | 'settings'

export interface Nav {
  goSession: (seanceId: string, semaine: number) => void
  goTab: (t: Tab) => void
}

const tabs: { id: Tab; label: string; icon: string }[] = [
  { id: 'home', label: 'Accueil', icon: '🏠' },
  { id: 'history', label: 'Progression', icon: '📈' },
  { id: 'body', label: 'Corps', icon: '⚖️' },
  { id: 'settings', label: 'Réglages', icon: '⚙️' },
]

export default function App() {
  const [tab, setTab] = useState<Tab>('home')
  const [session, setSession] = useState<{ seanceId: string; semaine: number } | null>(null)

  const nav: Nav = {
    goSession: (seanceId, semaine) => setSession({ seanceId, semaine }),
    goTab: (t) => {
      setSession(null)
      setTab(t)
    },
  }

  if (session) {
    return (
      <Session
        seanceId={session.seanceId}
        semaine={session.semaine}
        onExit={() => setSession(null)}
      />
    )
  }

  return (
    <div className="min-h-full flex flex-col">
      <main className="flex-1 pb-24">
        {tab === 'home' && <Home nav={nav} />}
        {tab === 'history' && <History />}
        {tab === 'body' && <Body />}
        {tab === 'settings' && <Settings />}
      </main>

      <nav className="fixed bottom-0 inset-x-0 bg-card/95 backdrop-blur border-t border-line safe-bottom z-40">
        <div className="grid grid-cols-4">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => nav.goTab(t.id)}
              className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium transition ${
                tab === t.id ? 'text-week' : 'text-muted'
              }`}
            >
              <span className="text-xl">{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}
