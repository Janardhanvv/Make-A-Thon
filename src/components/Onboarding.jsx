import { useState } from 'react'
import { colorFor, orderGroups, useTopicColors, useTopicOrder } from '../topicColors.js'
import SortableList from './SortableList.jsx'

const CHANNELS = [['app', 'In the app'], ['text', 'Text'], ['email', 'Email'], ['call', 'Phone call']]

// First-run setup. Topics come from the patient's records (in a real system, the diagnosis
// codes on their orders). The patient puts them in order of importance, picks how news for each
// should reach them, and chooses how to be notified. Every choice can be undone.
export default function Onboarding({ data, settings, onFinish, onCancel }) {
  const [step, setStep] = useState(0)
  const [choices, setChoices] = useState(settings)
  const [picked, setPicked] = useState(() => new Set())
  const [channels, setChannels] = useState(() => new Set(['app']))
  const [colors] = useTopicColors()
  const [order, setOrder] = useTopicOrder()
  const groups = orderGroups(data.groups, order)

  const choose = (gid, mode) => {
    setChoices(c => ({ ...c, [gid]: { ...c[gid], mode } }))
    setPicked(p => new Set(p).add(gid))
  }
  const undo = gid => {
    setChoices(c => ({ ...c, [gid]: { ...c[gid], mode: settings[gid].mode } }))
    setPicked(p => { const n = new Set(p); n.delete(gid); return n })
  }
  const toggleChannel = id => setChannels(c => {
    const n = new Set(c)
    if (n.has(id) && n.size > 1) n.delete(id); else n.add(id)
    return n
  })
  const suggested = gid => data.settings?.[gid]?.mode ?? settings[gid].mode
  const dot = g => <span className="topic-dot" style={{ background: colorFor(g, colors) }} aria-hidden="true" />

  const steps = [
    {
      title: `Hi ${data.patient.name}. What matters most to you?`,
      body: (
        <>
          <p className="muted">These topics come from your records. Drag them into the order that matters to you. Your inbox will follow the same order.</p>
          <SortableList label="Your topics" onReorder={setOrder}
            items={groups.map(g => ({ id: g.id, label: g.label, g }))}
            renderItem={({ g }) => (
              <div className="ob-topic flat" style={{ '--topic': colorFor(g, colors) }}>
                <strong>{dot(g)}{g.label}</strong>
                <span className="muted">{g.careTeam.map(c => c.role).join(' · ')}</span>
              </div>
            )} />
        </>
      ),
    },
    {
      title: 'You control how news reaches you',
      body: (
        <>
          <p className="muted">Your care team suggested these. Pick what feels right, or undo to go back.</p>
          {groups.map(g => {
            const done = picked.has(g.id)
            return (
              <div key={g.id} className={'ob-topic' + (done ? ' picked' : '')} style={{ '--topic': colorFor(g, colors) }}>
                <div className="row-between">
                  <strong>{dot(g)}{g.label}</strong>
                  {done && <button className="link small" onClick={() => undo(g.id)}>Undo</button>}
                </div>
                <div className="chips">
                  {data.modes.map(m => (
                    <button key={m.id} aria-pressed={choices[g.id].mode === m.id}
                      className={`chip ${choices[g.id].mode === m.id ? 'on' : ''}`}
                      onClick={() => choose(g.id, m.id)}>
                      {m.short}{suggested(g.id) === m.id && !done ? ' · suggested' : ''}
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </>
      ),
    },
    {
      title: 'Who to contact, and how we reach you',
      body: (
        <>
          <div className="ob-topic">
            <span className="label">Your first contact</span>
            <strong>{data.careManager.name}</strong>
            <span className="muted">{data.careManager.role}. Start here with any question.</span>
          </div>
          <div className="ob-topic">
            <span className="label">Notify me by (choose any)</span>
            <div className="chips">
              {CHANNELS.map(([v, t]) => (
                <button key={v} aria-pressed={channels.has(v)} className={`chip ${channels.has(v) ? 'on' : ''}`}
                  onClick={() => toggleChannel(v)}>{t}</button>
              ))}
            </div>
          </div>
        </>
      ),
    },
  ]

  const last = step === steps.length - 1
  const s = steps[step]

  return (
    <div className="onboarding">
      <div className="ob-dots">{steps.map((_, i) => <span key={i} className={i <= step ? 'on' : ''} />)}</div>
      <h1 className="page-title">{s.title}</h1>
      {s.body}
      <div className="ob-nav">
        {step > 0 && <button className="ghost" onClick={() => setStep(step - 1)}>Back</button>}
        <button className="primary" onClick={() => (last ? onFinish(choices, [...channels]) : setStep(step + 1))}>
          {last ? 'Save' : 'Next'}
        </button>
      </div>
      {onCancel && <button className="link" onClick={onCancel}>Cancel, keep my current choices</button>}
    </div>
  )
}
