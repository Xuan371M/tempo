import { PRESETS_EMPTY, PRESETS_TITLE } from '../copy'

export default function PresetsScreen() {
  return (
    <section className="screen screen-presets">
      <h2 className="screen-title">{PRESETS_TITLE}</h2>
      <p className="screen-empty">{PRESETS_EMPTY}</p>
    </section>
  )
}
