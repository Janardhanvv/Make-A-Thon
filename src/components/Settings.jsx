// "My choices": the patient decides, for each part of their care, how news reaches them.
export default function Settings({ data, settings, setSettings }) {
  const update = (gid, patch) => setSettings(s => ({ ...s, [gid]: { ...s[gid], ...patch } }))

  return (
    <div>
      <h1 className="page-title">How news reaches me</h1>
      <p className="muted">You decide, for each part of your care. Change it any time.</p>

      {data.groups.map(g => (
        <section key={g.id} className="card">
          <strong>{g.label}</strong>
          <p className="muted">{g.hint}</p>
          <select value={settings[g.id].mode} onChange={e => update(g.id, { mode: e.target.value })}>
            {data.modes.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
          </select>
          <label className="toggle">
            <input type="checkbox" checked={settings[g.id].explain}
              onChange={e => update(g.id, { explain: e.target.checked })} />
            Include a plain-language explanation
          </label>
        </section>
      ))}

      <section className="card">
        <strong>My person</strong>
        <p className="muted">{data.person.name} ({data.person.relation})</p>
        <strong>My doctor for hard news</strong>
        <p className="muted">{data.doctor.name}, {data.doctor.role}</p>
      </section>
    </div>
  )
}
