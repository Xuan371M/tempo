import { useState } from 'react'
import './fonts.css'
import './App.css'
import { APP_NAME, APP_TAGLINE, NAV_PRESETS, NAV_SETTINGS, NAV_TIMERS } from './copy'
import TimersScreen from './screens/TimersScreen'
import PresetsScreen from './screens/PresetsScreen'
import SettingsScreen from './screens/SettingsScreen'

type Tab = 'timers' | 'presets' | 'settings'

const TABS: { id: Tab; label: string }[] = [
  { id: 'timers', label: NAV_TIMERS },
  { id: 'presets', label: NAV_PRESETS },
  { id: 'settings', label: NAV_SETTINGS },
]

export default function App() {
  const [tab, setTab] = useState<Tab>('timers')

  return (
    <div className="app">
      <header className="app-bar">
        <span className="app-name">{APP_NAME}</span>
        <span className="app-tagline">{APP_TAGLINE}</span>
      </header>

      <main className="app-main">
        {tab === 'timers' ? <TimersScreen /> : null}
        {tab === 'presets' ? <PresetsScreen /> : null}
        {tab === 'settings' ? <SettingsScreen /> : null}
      </main>

      <nav className="tab-bar">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={tab === item.id ? 'tab tab-active' : 'tab'}
            aria-pressed={tab === item.id}
            onClick={() => setTab(item.id)}
          >
            <span className="tab-label">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
