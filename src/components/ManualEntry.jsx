import { useState } from 'react'

// Manual path: the same details Epic would supply, typed in by the patient,
// including their own names for each condition and the doctor for it.
export default function ManualEntry({ data, onSave, onBack }) {
  const [form, setForm] = useState({
    name: '', phone: '', email: '', primary: '',
    doctors: Object.fromEntries(data.groups.map(g => [g.id, { label: '', name: '', role: '' }])),
  })
  const field = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const doctor = (gid, k, v) => setForm(f => ({ ...f, doctors: { ...f.doctors, [gid]: { ...f.doctors[gid], [k]: v } } }))

  function save(event) {
    event.preventDefault()
    if (!form.name.trim()) return
    onSave({ source: 'manual', ...form, name: form.name.trim() })
  }

  return (
    <form className="manual" onSubmit={save}>
      <button type="button" className="back" onClick={onBack}>‹ Back</button>
      <h1 className="page-title">Your information</h1>
      <p className="muted">The same details MyChart would give us. You can change them later.</p>

      <section className="card form-card">
        <label>Your name<input required value={form.name} onChange={e => field('name', e.target.value)} /></label>
        <label>Mobile phone<input type="tel" value={form.phone} onChange={e => field('phone', e.target.value)} /></label>
        <label>Email<input type="email" value={form.email} onChange={e => field('email', e.target.value)} /></label>
      </section>

      <h2>Your doctors</h2>
      <section className="card form-card">
        <label>Primary care doctor (your first contact)<input value={form.primary} onChange={e => field('primary', e.target.value)} /></label>
      </section>
      {data.groups.map((g, i) => (
        <section key={g.id} className="card form-card">
          <label>Condition {i + 1}
            <input placeholder="e.g. Kidney care" value={form.doctors[g.id].label} onChange={e => doctor(g.id, 'label', e.target.value)} />
          </label>
          <div className="two-col">
            <label>Doctor<input value={form.doctors[g.id].name} onChange={e => doctor(g.id, 'name', e.target.value)} /></label>
            <label>Specialty<input value={form.doctors[g.id].role} onChange={e => doctor(g.id, 'role', e.target.value)} /></label>
          </div>
        </section>
      ))}

      <button className="primary wide">Continue to setup</button>
    </form>
  )
}
