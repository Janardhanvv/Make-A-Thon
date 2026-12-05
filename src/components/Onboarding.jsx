import { useState } from 'react'
import { colorFor, useTopicColors } from '../topicColors.js'

// First-run setup, in Ned's words: "here's your situation, here are the things we need
// to think about, what communications do you want, how can I help you."
// Groups come from the patient's diagnoses (in a real system: ICD-10 codes on their orders),
// and the care team pre-fills suggestions. The patient confirms, changes, or undoes any choice.
export default function Onboarding({ data, settings, onFinish, onCancel }) {
  const [step, setStep] = useState(0)
  const [choices, setChoices] = useState(settings)
  const [contact, setContact] = useState('text')
  const [colors] = useTopicColors()
  const set = (gid, mode) => setChoices(c => ({ ...c, [gid]: { ...c[gid], mode } }))
  const undo = gid => set(gid, settings[gid].mode)
  const changed = data.groups.filter(g => choices[g.id].mode !== settings[g.id].mode)
  const dot = g => <span className="topic-dot" style={{ background: colorFor(g, colors) }} aria-hidden="true" />

  const steps = [
    {
      title: `Hi ${data.patient.name}. Here's what's going on.`,
      body: (
        <>
          <p className="muted">You're working with several care teams. Each topic gets its own color, so routine updates and big news never arrive the same way.</p>
          {data.groups.map(g => (
            <div key={g.id} className="ob-topic" style={{ '--topic': colorFor(g, colors) }}>
              <strong>{dot(g)}{g.label}</strong>
              <span className="muted">{g.hint}</span>
            </div>
          ))}
        </>
      ),
    },
    {
      title: 'You control how news reaches you',
      body: (
        <>
          <p className="muted">Your care team suggested these. Change any of them, or undo a change.</p>
          {data.groups.map(g => {
            const isChanged = choices[g.id].mode !== settings[g.id].mode
            return (
              <div key={g.id} className="ob-topic" style={{ '--topic': colorFor(g, colors) }}>
                <div className="row-between">
                  <strong>{dot(g)}{g.label}</strong>
                  {isChanged && <button className="link small" onClick={() => undo(g.id)}>Undo</button>}
                </div>
                <div className="chips">
                  {data.modes.map(m => (
                    <button key={m.id} aria-pressed={choices[g.id].mode === m.id}
                      className={`chip ${choices[g.id].mode === m.id ? 'on' : ''}`}
                      onClick={() => set(g.id, m.id)}>
                      {m.short}{(data.settings?.[g.id]?.mode ?? settings[g.id].mode) === m.id ? ' · suggested' : ''}
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
          {changed.length > 0 && (
            <button className="link" onClick={() => setChoices(settings)}>Undo all {changed.length} changes</button>
          )}
        </>
      ),
    },
    {
      title: 'Who is with you in this?',
      body: (
        <>
          <div className="ob-topic">
            <span className="label">Your person</span>
            <strong>{data.person.name} ({data.person.relation})</strong>
            <span className="muted">Gets a note when you want to open something together.</span>
          </div>
          <div className="ob-topic">
            <span className="label">Your doctor for hard news</span>
            <strong>{data.doctor.name}, {data.doctor.role}</strong>
          </div>
          <div className="ob-topic">
            <span className="label">Your direct line</span>
            <strong>{data.careManager.name}</strong>
          </div>
          <div className="ob-topic">
            <span className="label">For scheduling, reach me by</span>
            <div className="chips">
              {[['text', 'Text'], ['call', 'Phone call'], ['app', 'In the app']].map(([v, t]) => (
                <button key={v} aria-pressed={contact === v} className={`chip ${contact === v ? 'on' : ''}`} onClick={() => setContact(v)}>{t}</button>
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
        <button className="primary" onClick={() => (last ? onFinish(choices, contact) : setStep(step + 1))}>
          {last ? 'Save' : 'Next'}
        </button>
      </div>
      {onCancel
        ? <button className="link" onClick={onCancel}>Cancel, keep my current choices</button>
        : !last && <button className="link" onClick={() => onFinish(settings, contact)}>Skip, use the suggestions</button>}
    </div>
  )
}
