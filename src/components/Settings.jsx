import { PAGES } from '../App.jsx'
import Icon from './Icon.jsx'

// Settings: the patient shapes both how news reaches them and how the app itself looks.
export default function Settings({ data, settings, setSettings, prefs, setPrefs, onReset }) {
  const update = (gid, patch) => setSettings(s => ({ ...s, [gid]: { ...s[gid], ...patch } }))
  const setPref = patch => setPrefs(p => ({ ...p, ...patch }))

  const togglePage = id => setPref({ pages: prefs.pages.map(p => (p.id === id ? { ...p, on: !p.on } : p)) })
  const move = (i, dir) => {
    const pages = [...prefs.pages]
    const j = i + dir
    if (j < 0 || j >= pages.length) return
    ;[pages[i], pages[j]] = [pages[j], pages[i]]
    setPref({ pages })
  }

  return (
    <div>
      <h1 className="page-title">Settings</h1>
      <p className="muted">Everything here is your choice. Change it any time.</p>

      <h2>How news reaches me</h2>
      {data.groups.map(g => (
        <section key={g.id} className="card">
          <div className="row-between">
            <strong>{g.label}</strong>
          </div>
          <p className="muted">{g.hint}</p>
          <div className="chips">
            {data.modes.map(m => (
              <button key={m.id} className={`chip ${settings[g.id].mode === m.id ? 'on' : ''}`}
                onClick={() => update(g.id, { mode: m.id })}>{m.short}</button>
            ))}
          </div>
          <label className="toggle">
            <input type="checkbox" checked={settings[g.id].explain}
              onChange={e => update(g.id, { explain: e.target.checked })} />
            Offer a plain-language explanation
          </label>
        </section>
      ))}

      <h2>My pages</h2>
      <section className="card list">
        <p className="muted">Turn pages on or off, and put them in the order you like. The first one opens when you start the app.</p>
        {prefs.pages.map((p, i) => (
          <div key={p.id} className="page-row">
            <span className="page-name"><Icon name={PAGES[p.id].icon} size={20} />{PAGES[p.id].label}</span>
            <div className="page-ctrl">
              <button className="icon-btn" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><Icon name="up" size={18} /></button>
              <button className="icon-btn" aria-label="Move down" disabled={i === prefs.pages.length - 1} onClick={() => move(i, 1)}><Icon name="down" size={18} /></button>
              {PAGES[p.id].locked
                ? <span className="icon-btn ghosted" title="Settings always stays on"><Icon name="lock" size={18} /></span>
                : <Switch on={p.on} onChange={() => togglePage(p.id)} />}
            </div>
          </div>
        ))}
      </section>

      <h2>Look and feel</h2>
      <section className="card">
        <Picker label="Color" value={prefs.theme} onChange={v => setPref({ theme: v })}
          options={[['blue', 'Blue'], ['sage', 'Sage'], ['night', 'Night']]} />
        <Picker label="Text size" value={prefs.textSize} onChange={v => setPref({ textSize: v })}
          options={[['normal', 'Standard'], ['large', 'Larger']]} />
        <Picker label="Layout" value={prefs.density} onChange={v => setPref({ density: v })}
          options={[['cozy', 'Roomy'], ['compact', 'Compact']]} />
      </section>

      <h2>People</h2>
      <section className="card">
        <p className="label">My person</p>
        <p>{data.person.name} ({data.person.relation})</p>
        <p className="label">My doctor for hard news</p>
        <p>{data.doctor.name}, {data.doctor.role}</p>
      </section>

      <button className="ghost wide" onClick={onReset}>Reset demo</button>
    </div>
  )
}

function Switch({ on, onChange }) {
  return (
    <button role="switch" aria-checked={on} className={`switch ${on ? 'on' : ''}`} onClick={onChange}>
      <span />
    </button>
  )
}

function Picker({ label, value, onChange, options }) {
  return (
    <div className="picker">
      <span className="label">{label}</span>
      <div className="segmented">
        {options.map(([v, text]) => (
          <button key={v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{text}</button>
        ))}
      </div>
    </div>
  )
}
