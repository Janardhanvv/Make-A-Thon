import { useState } from 'react'
import initial from './data.json'
import Inbox from './components/Inbox.jsx'
import ItemDetail from './components/ItemDetail.jsx'
import CareTeam from './components/CareTeam.jsx'
import Settings from './components/Settings.jsx'
import Search from './search/Search.jsx'

const TABS = [
  { id: 'inbox', label: 'Inbox' },
  { id: 'team', label: 'Care team' },
  { id: 'settings', label: 'My choices' },
  { id: 'search', label: 'Search' },
]

export default function App() {
  const [settings, setSettings] = useState(initial.settings)
  const [opened, setOpened] = useState({})      // item id -> true once the patient chose to open it
  const [status, setStatus] = useState({})      // item id -> text like "Waiting for Anne"
  const [tab, setTab] = useState('inbox')
  const [detail, setDetail] = useState(null)    // item id being viewed

  const data = initial
  const open = id => { setOpened(o => ({ ...o, [id]: true })); setDetail(id) }

  // Choosing how to receive a new test result at the moment it's ordered
  const chooseFor = (groupId, mode) =>
    setSettings(s => ({ ...s, [groupId]: { ...s[groupId], mode } }))

  return (
    <div className="stage">
      <div className="phone">
        <header className="appbar">
          <span className="logo">Waypoin<span className="t">t</span></span>
        </header>

        {detail ? (
          <ItemDetail
            item={data.inbox.find(i => i.id === detail)}
            explain={settings[data.inbox.find(i => i.id === detail).group].explain}
            onBack={() => setDetail(null)}
          />
        ) : (
          <main className="screen">
            {tab === 'inbox' && (
              <Inbox data={data} settings={settings} opened={opened} status={status}
                onOpen={open} setStatus={setStatus} onChoose={chooseFor} />
            )}
            {tab === 'team' && <CareTeam data={data} />}
            {tab === 'search' && <Search data={data} settings={settings} opened={opened} />}
            {tab === 'settings' && <Settings data={data} settings={settings} setSettings={setSettings} />}
          </main>
        )}

        {!detail && (
          <nav className="tabbar">
            {TABS.map(t => (
              <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>{t.label}</button>
            ))}
          </nav>
        )}
      </div>
      <p className="disclaimer">Prototype with mock data. Not medical advice.</p>
    </div>
  )
}
