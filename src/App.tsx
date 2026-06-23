import { useCallback, useState } from 'react'
import './fonts.css'
import './App.css'
import { APP_NAME, APP_TAGLINE, NAV_PRESETS, NAV_SETTINGS, NAV_TIMERS } from './copy'
import TimersScreen from './screens/TimersScreen'
import PresetsScreen from './screens/PresetsScreen'
import SettingsScreen from './screens/SettingsScreen'
import { useNow } from './state/useNow'
import { useTimers } from './state/useTimers'
import { usePresets } from './state/usePresets'
import { useSettings } from './state/useSettings'
import { useAlarms } from './state/useAlarms'
import AdSlot from './components/AdSlot'

type Tab = 'timers' | 'presets' | 'settings'

const TABS: { id: Tab; label: string }[] = [
  { id: 'timers', label: NAV_TIMERS },
  { id: 'presets', label: NAV_PRESETS },
  { id: 'settings', label: NAV_SETTINGS },
]

export default function App() {
  const [tab, setTab] = useState<Tab>('timers')
  const now = useNow()
  const nowFn = useCallback(() => now, [now])
  const timersState = useTimers({ now: nowFn })
  const presetsState = usePresets()
  const settingsState = useSettings()

  useAlarms(timersState, settingsState.settings, now)

  return (
    <div className="app">
      <header className="app-bar">
        <span className="wordmark">
          <span className="wordmark-mark" aria-hidden="true">
            <span className="mark-circle" />
            <span className="mark-triangle" />
            <span className="mark-square" />
          </span>
          <span className="app-name">{APP_NAME}</span>
        </span>
        <span className="app-tagline">{APP_TAGLINE}</span>
      </header>

      <main className="app-main">
        {tab === 'timers' ? <TimersScreen timersState={timersState} now={now} /> : null}
        {tab === 'presets' ? (
          <PresetsScreen presetsState={presetsState} timersState={timersState} now={now} />
        ) : null}
        {tab === 'settings' ? <SettingsScreen settingsState={settingsState} /> : null}
        {tab !== 'settings' ? (
          <AdSlot unlocked={settingsState.settings.unlocked} onRemoveAds={() => setTab('settings')} />
        ) : null}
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
            <span className="tab-mark" aria-hidden="true" />
            <span className="tab-label">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
