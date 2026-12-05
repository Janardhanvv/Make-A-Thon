import { useEffect, useState } from 'react'
import initial from './data.json'
import Inbox from './components/Inbox.jsx'
import ItemDetail from './components/ItemDetail.jsx'
import CareTeam from './components/CareTeam.jsx'
import Settings from './components/Settings.jsx'
import Search from './search/Search.jsx'
import Icon from './components/Icon.jsx'

// Every page the app can show. Patients choose which ones appear and in what order.
export const PAGES = {
  inbox: { label: 'Inbox', icon: 'inbox' },
  team: { label: 'Care team', icon: 'team' },
  search: { label: 'Search', icon: 'search' },
  settings: { label: 'Settings', icon: 'settings', locked: true },
}

const DEFAULT_PREFS = {
  pages: [
    { id: 'inbox', on: true },
    { id: 'team', on: true },
    { id: 'search', on: true },
    { id: 'settings', on: true },
  ],
  theme: 'blue',      // blue | sage | night
  textSize: 'normal', // normal | large
  density: 'cozy',    // cozy | compact
}

// Light, per-browser memory so choices survive a refresh. Safe if storage is blocked.
function load() {
  try { return JSON.parse(localStorage.getItem('waypoint-prefs-v2')) || DEFAULT_PREFS } catch { return DEFAULT_PREFS }
}

export default function App() {
  const [settings, setSettings] = useState(initial.settings)
  const [prefs, setPrefs] = useState(load)
  const [opened, setOpened] = useState({})
  const [status, setStatus] = useState({})
  const [detail, setDetail] = useState(null)
  const visible = prefs.pages.filter(p => p.on)
  const [tab, setTab] = useState(visible[0].id)

  useEffect(() => {
    try { localStorage.setItem('waypoint-prefs-v2', JSON.stringify(prefs)) } catch { /* storage unavailable */ }
  }, [prefs])

  // If the current page gets hidden in Settings, fall back to the first visible one
  useEffect(() => { if (!visible.some(p => p.id === tab)) setTab(visible[0].id) }, [prefs])

  const data = initial
  const open = id => { setOpened(o => ({ ...o, [id]: true })); setDetail(id) }
  const chooseFor = (groupId, mode) => setSettings(s => ({ ...s, [groupId]: { ...s[groupId], mode } }))
  const resetDemo = () => { setPrefs(DEFAULT_PREFS); setSettings(initial.settings); setOpened({}); setStatus({}); setTab('inbox') }

  const item = detail && data.inbox.find(i => i.id === detail)

  return (
    <div className="stage">
      <div className={`phone theme-${prefs.theme} text-${prefs.textSize} density-${prefs.density}`}>
        <header className="appbar">
          <span className="logo">Waypoin<span className="t">+</span></span>
          <span className="date">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</span>
        </header>

        {item ? (
          <ItemDetail item={item} explain={settings[item.group].explain} onBack={() => setDetail(null)} />
        ) : (
          <main className="screen" key={tab}>
            {tab === 'inbox' && (
              <Inbox data={data} settings={settings} opened={opened} status={status}
                onOpen={open} setStatus={setStatus} onChoose={chooseFor} />
            )}
            {tab === 'team' && <CareTeam data={data} />}
            {tab === 'search' && <Search data={data} settings={settings} opened={opened} />}
            {tab === 'settings' && (
              <Settings data={data} settings={settings} setSettings={setSettings}
                prefs={prefs} setPrefs={setPrefs} onReset={resetDemo} />
            )}
          </main>
        )}

        {!item && (
          <nav className="tabbar">
            {visible.map(p => (
              <button key={p.id} className={tab === p.id ? 'on' : ''} onClick={() => setTab(p.id)}>
                <Icon name={PAGES[p.id].icon} />
                <span>{PAGES[p.id].label}</span>
              </button>
            ))}
          </nav>
        )}
      </div>
      <p className="disclaimer">Prototype with mock data. Not medical advice.</p>
    </div>
  )
}
