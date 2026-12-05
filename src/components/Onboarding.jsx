import { useState } from 'react'

// First-run setup, in Ned's words: "here's your situation, here are the things we need
// to think about, what communications do you want, how can I help you."
// Groups come from the patient's diagnoses (in a real system: ICD-10 codes on their orders),
// and the care team pre-fills suggestions. The patient only confirms or changes them.
export default function Onboarding({ data, settings, onFinish }) {
  const [step, setStep] = useState(0)
  const [choices, setChoices] = useState(settings)
  const [contact, setContact] = useState('text')
  const set = (gid, mode) => setChoices(c => ({ ...c, [gid]: { ...c[gid], mode } }))

  const steps = [
    {
      title: `Hi ${data.patient.name}. Here's what's going on.`,
      body: (
        <>
          <p className="muted">Your care team found a few things to follow up on. Each one is its own topic, so news about one won't arrive mixed in with the others.</p>
          {data.groups.map(g => (
            <div key={g.id} className="ob-topic">
              <strong>{g.label}</strong>
              <span className="muted">{g.hint}</span>
            </div>
          ))}
        </>
      ),
    },
    {
      title: 'How should news reach you?',
      body: (
        <>
          <p className="muted">{data.careManager.name.split(',')[0]} filled in suggestions. Keep them or change any one. You can change them later in Settings.</p>
          {data.groups.map(g => (
            <div key={g.id} className="ob-topic">
              <strong>{g.label}</strong>
              <div className="chips">
                {data.modes.map(m => (
                  <button key={m.id} className={`chip ${choices[g.id].mode === m.id ? 'on' : ''}`}
                    onClick={() => set(g.id, m.id)}>{m.short}</button>
                ))}
              </div>
            </div>
          ))}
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
            <span className="muted">Gets a note when you want to open something together. They never see results on their own.</span>
          </div>
          <div className="ob-topic">
            <span className="label">Your doctor for hard news</span>
            <strong>{data.doctor.name}, {data.doctor.role}</strong>
          </div>
          <div className="ob-topic">
            <span className="label">Your one point of contact</span>
            <strong>{data.careManager.name}</strong>
          </div>
          <div className="ob-topic">
            <span className="label">For scheduling, reach me by</span>
            <div className="chips">
              {[['text', 'Text'], ['call', 'Phone call'], ['app', 'In the app']].map(([v, t]) => (
                <button key={v} className={`chip ${contact === v ? 'on' : ''}`} onClick={() => setContact(v)}>{t}</button>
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
          {last ? 'Start' : 'Next'}
        </button>
      </div>
      {!last && <button className="link" onClick={() => onFinish(settings, contact)}>Skip, use the suggestions</button>}
    </div>
  )
}
