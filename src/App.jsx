import { useState } from 'react'
import initialData from './data.json'
import Home from './components/Home.jsx'
import Timeline from './components/Timeline.jsx'
import ResultDetail from './components/ResultDetail.jsx'
import Questions from './components/Questions.jsx'
import Clinician from './components/Clinician.jsx'

const TABS = [
  { id: 'home', label: 'Now' },
  { id: 'timeline', label: 'Journey' },
  { id: 'questions', label: 'Questions' },
]

export default function App() {
  // All app state lives here so every screen sees the same data
  const [data, setData] = useState(initialData)
  const [tab, setTab] = useState('home')
  const [openResult, setOpenResult] = useState(null) // result id or null
  const [mode, setMode] = useState('patient') // 'patient' | 'clinician'

  // Called from the clinician screen: publishes the reviewed result to the patient
  function signOff(resultId, doctor) {
    setData(prev => {
      const draft = prev.pendingReview.find(p => p.resultId === resultId)
      const results = {
        ...prev.results,
        [resultId]: {
          ...prev.results[resultId],
          status: 'final',
          original: draft.draftOriginal,
          plain: draft.draftPlain,
          whatItMeans: 'The spots are harmless. Your surgery plan does not change.',
          whileYouWait: null,
          reviewedBy: doctor,
          reviewedOn: 'Today',
        },
      }
      const timeline = prev.timeline.map(t =>
        t.id === resultId ? { ...t, status: 'done', summary: 'Spine spots are harmless (hemangiomas).' } : t
      )
      const now = {
        ...prev.now,
        headline: 'Next: your urology follow-up',
        detail: 'Your spine MRI came back harmless. Your surgery plan stays the same.',
        waitingOn: [],
      }
      return {
        ...prev,
        results,
        timeline,
        now,
        pendingReview: prev.pendingReview.filter(p => p.resultId !== resultId),
        justUpdated: resultId,
      }
    })
  }

  return (
    <div className="stage">
      <div className="mode-switch">
        <button className={mode === 'patient' ? 'on' : ''} onClick={() => setMode('patient')}>Patient view</button>
        <button className={mode === 'clinician' ? 'on' : ''} onClick={() => setMode('clinician')}>
          Clinician view{data.pendingReview.length > 0 && <span className="dot">{data.pendingReview.length}</span>}
        </button>
      </div>

      <div className="phone">
        {mode === 'clinician' ? (
          <Clinician data={data} onSignOff={signOff} />
        ) : openResult ? (
          <ResultDetail result={data.results[openResult]} onBack={() => setOpenResult(null)} />
        ) : (
          <>
            <main className="screen">
              {tab === 'home' && <Home data={data} onOpenResult={setOpenResult} />}
              {tab === 'timeline' && <Timeline data={data} onOpenResult={setOpenResult} />}
              {tab === 'questions' && (
                <Questions
                  questions={data.questions}
                  setQuestions={qs => setData(prev => ({ ...prev, questions: qs }))}
                />
              )}
            </main>
            <nav className="tabbar">
              {TABS.map(t => (
                <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
                  {t.label}
                </button>
              ))}
            </nav>
          </>
        )}
      </div>
      <p className="disclaimer">Prototype with mock data. Not medical advice.</p>
    </div>
  )
}
