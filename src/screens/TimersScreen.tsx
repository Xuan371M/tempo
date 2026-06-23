import { TIMERS_EMPTY, TIMERS_TITLE } from '../copy'

export default function TimersScreen() {
  return (
    <section className="screen screen-timers">
      <h2 className="screen-title">{TIMERS_TITLE}</h2>
      <p className="screen-empty">{TIMERS_EMPTY}</p>
    </section>
  )
}
