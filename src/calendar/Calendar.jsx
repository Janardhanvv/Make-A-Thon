import { useState } from 'react'
import { calendarEntries, dayKey, monthCells } from './events.js'
import './calendar.css'

const KINDS = { appointment: 'Appointment', call: 'Phone call', plan: 'My plan' }
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const longDate = date => date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

function Entry({ entry, when }) {
  return (
    <article className="card cal-entry">
      <span className={'cal-kind ' + entry.kind}>{KINDS[entry.kind]}</span>
      <strong>{entry.title}</strong>
      <p className="muted">{when}</p>
      <p>{entry.detail}</p>
    </article>
  )
}

export default function Calendar({ data, state }) {
  const today = new Date()
  const { dated, undated } = calendarEntries(data, state, today)
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const next = dated.find(entry => entry.date >= start)
  const first = next ? next.date : today
  const [month, setMonth] = useState(() => new Date(first.getFullYear(), first.getMonth(), 1))
  const [selected, setSelected] = useState(null) // a day key, or null for all upcoming

  const move = step => {
    setMonth(new Date(month.getFullYear(), month.getMonth() + step, 1))
    setSelected(null)
  }
  const on = date => dated.filter(entry => dayKey(entry.date) === dayKey(date))
  const listed = selected
    ? dated.filter(entry => dayKey(entry.date) === selected)
    : dated.filter(entry => entry.date >= start)
  const title = month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  return (
    <div>
      <h1 className="page-title">Calendar</h1>
      <section className="card">
        <div className="cal-head">
          <button className="cal-arrow" onClick={() => move(-1)} aria-label="Previous month">‹</button>
          <strong aria-live="polite">{title}</strong>
          <button className="cal-arrow" onClick={() => move(1)} aria-label="Next month">›</button>
        </div>
        <div className="cal-grid">
          {WEEKDAYS.map(day => <span key={day} className="cal-weekday">{day}</span>)}
          {monthCells(month.getFullYear(), month.getMonth()).map((date, i) => {
            if (!date) return <span key={'blank' + i} />
            const entries = on(date)
            const key = dayKey(date)
            const classes = ['cal-day', key === dayKey(today) && 'today', entries.length && 'busy', selected === key && 'selected']
            return (
              <button key={key} className={classes.filter(Boolean).join(' ')} disabled={!entries.length}
                aria-pressed={selected === key} onClick={() => setSelected(selected === key ? null : key)}
                aria-label={longDate(date) + (entries.length ? ', ' + entries.map(e => e.title).join(', ') : '')}>
                {date.getDate()}
                <span className="cal-dots">{entries.map(e => <i key={e.id} className={e.kind} />)}</span>
              </button>
            )
          })}
        </div>
        <p className="cal-legend">
          {Object.entries(KINDS).map(([kind, label]) => <span key={kind}><i className={kind} />{label}</span>)}
        </p>
      </section>

      <h2>{selected ? 'On this day' : 'Coming up'}</h2>
      {selected && <button className="link" onClick={() => setSelected(null)}>Show all upcoming</button>}
      {!listed.length && <p className="muted">Nothing with a set date.</p>}
      {listed.map(entry => (
        <Entry key={entry.id} entry={entry} when={longDate(entry.date) + (entry.time ? ' · ' + entry.time : '')} />
      ))}

      {!selected && undated.length > 0 && (
        <>
          <h2>No set date yet</h2>
          {undated.map(entry => <Entry key={entry.id} entry={entry} when={entry.when} />)}
        </>
      )}
      <p className="muted">From your practice chart. Confirm dates with your care team.</p>
    </div>
  )
}
