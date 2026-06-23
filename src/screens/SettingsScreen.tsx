import { useState } from 'react'
import type { SettingsState } from '../state/useSettings'
import {
  FOREGROUND_NOTE,
  NO_ACCOUNT_NOTE,
  OFFLINE_NOTE,
  SETTINGS_ABOUT_TITLE,
  SETTINGS_KEEP_AWAKE,
  SETTINGS_PLUS_ACTIVE,
  SETTINGS_PLUS_BODY,
  SETTINGS_PLUS_BUTTON,
  SETTINGS_PLUS_TITLE,
  SETTINGS_PLUS_UNAVAILABLE,
  SETTINGS_RESTORE_BUTTON,
  SETTINGS_SOUND,
  SETTINGS_TITLE,
  SETTINGS_VIBRATE,
  TOGGLE_OFF,
  TOGGLE_ON,
} from '../copy'

export type SettingsScreenProps = {
  settingsState: SettingsState
}

type ToggleRowProps = {
  label: string
  value: boolean
  onToggle: () => void
}

function ToggleRow({ label, value, onToggle }: ToggleRowProps) {
  return (
    <div className="setting-row">
      <span className="setting-label">{label}</span>
      <button
        type="button"
        className={value ? 'switch switch-on' : 'switch switch-off'}
        role="switch"
        aria-checked={value}
        aria-label={label}
        onClick={onToggle}
      >
        <span className="switch-knob" aria-hidden="true" />
        <span className="switch-text">{value ? TOGGLE_ON : TOGGLE_OFF}</span>
      </button>
    </div>
  )
}

export default function SettingsScreen({ settingsState }: SettingsScreenProps) {
  const { settings } = settingsState
  const [plusMessage, setPlusMessage] = useState('')

  function handleUnlock() {
    setPlusMessage('')
    void settingsState.unlockPlus().then((result) => {
      if (result !== 'granted') {
        setPlusMessage(SETTINGS_PLUS_UNAVAILABLE)
      }
    })
  }

  function handleRestore() {
    setPlusMessage('')
    void settingsState.restorePurchase().then((result) => {
      if (result !== 'granted') {
        setPlusMessage(SETTINGS_PLUS_UNAVAILABLE)
      }
    })
  }

  return (
    <section className="screen screen-settings">
      <h2 className="screen-title">{SETTINGS_TITLE}</h2>

      <div className="panel panel-toggles">
        <ToggleRow label={SETTINGS_SOUND} value={settings.sound} onToggle={settingsState.toggleSound} />
        <ToggleRow
          label={SETTINGS_VIBRATE}
          value={settings.vibrate}
          onToggle={settingsState.toggleVibrate}
        />
        <ToggleRow
          label={SETTINGS_KEEP_AWAKE}
          value={settings.keepAwake}
          onToggle={settingsState.toggleKeepAwake}
        />
      </div>

      <div className="panel panel-plus">
        <span className="panel-heading">{SETTINGS_PLUS_TITLE}</span>
        <p className="panel-body">{SETTINGS_PLUS_BODY}</p>
        {plusMessage.length > 0 ? <p className="panel-body plus-note">{plusMessage}</p> : null}
        {settings.unlocked ? (
          <span className="plus-active">{SETTINGS_PLUS_ACTIVE}</span>
        ) : (
          <button type="button" className="plus-button" onClick={handleUnlock}>
            {SETTINGS_PLUS_BUTTON}
          </button>
        )}
      </div>

      <div className="panel panel-restore">
        <button type="button" className="restore-button" onClick={handleRestore}>
          {SETTINGS_RESTORE_BUTTON}
        </button>
      </div>

      <div className="panel panel-about">
        <span className="panel-heading">{SETTINGS_ABOUT_TITLE}</span>
        <p className="panel-body">{FOREGROUND_NOTE}</p>
        <p className="panel-body">{OFFLINE_NOTE}</p>
        <p className="panel-body">{NO_ACCOUNT_NOTE}</p>
      </div>
    </section>
  )
}
