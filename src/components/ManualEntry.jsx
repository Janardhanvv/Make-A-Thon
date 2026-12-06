import { useState } from 'react'

// Manual path: the same details Epic would supply, typed in by the patient.
export default function ManualEntry({ data, onSave, onBack, onReset }) {
  const [form, setForm] = useState({
    name: '', phone: '', email: '', primary: '',
    doctors: Object.fromEntries(data.groups.map(g => [g.id, { name: '', role: g.careTeam[0].role }])),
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
        <label>Primary care (your first contact)<input value={form.primary} onChange={e => field('primary', e.target.value)} /></label>
        {data.groups.map(g => (
          <div key={g.id} className="doctor-row">
            <span className="label">{g.label}</span>
            <div className="two-col">
              <input aria-label={g.label + ' doctor'} placeholder="Doctor" value={form.doctors[g.id].name} onChange={e => doctor(g.id, 'name', e.target.value)} />
              <input aria-label={g.label + ' specialty'} placeholder="Specialty" value={form.doctors[g.id].role} onChange={e => doctor(g.id, 'role', e.target.value)} />
            </div>
          </div>
        ))}
      </section>

      <button className="primary wide">Continue to setup</button>
      <button type="button" className="link reset-link" onClick={onReset}>Reset demo</button>
    </form>
  )
}
