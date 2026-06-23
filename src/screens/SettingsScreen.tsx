import { FOREGROUND_NOTE, OFFLINE_NOTE, SETTINGS_TITLE } from '../copy'

export default function SettingsScreen() {
  return (
    <section className="screen screen-settings">
      <h2 className="screen-title">{SETTINGS_TITLE}</h2>
      <p className="screen-note">{FOREGROUND_NOTE}</p>
      <p className="screen-note">{OFFLINE_NOTE}</p>
    </section>
  )
}
