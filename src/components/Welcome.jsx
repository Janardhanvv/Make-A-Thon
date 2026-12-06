import { useEffect, useState } from 'react'

// Landing: go straight to Epic MyChart sign-in. A short pause lets the patient
// choose to enter their information by hand instead.
export default function Welcome({ epicAvailable, onConnect, onManual }) {
  const [staying, setStaying] = useState(!epicAvailable)

  useEffect(() => {
    if (!epicAvailable) return
    const timer = setTimeout(() => { if (!staying) onConnect() }, 1500)
    return () => clearTimeout(timer)
  }, [staying])

  return (
    <div className="welcome">
      <div className="welcome-mark" aria-hidden="true">+</div>
      <h1 className="page-title">Your results, your way</h1>
      {!staying ? <>
        <p className="muted">Opening MyChart sign-in…</p>
        <div className="loading-bar" aria-hidden="true"><span /></div>
        <button className="link" onClick={() => setStaying(true)}>Enter my information manually instead</button>
      </> : <>
        {epicAvailable && <button className="primary welcome-btn" onClick={onConnect}>Sign in with Epic MyChart</button>}
        <button className="ghost welcome-btn" onClick={onManual}>Enter my information manually</button>
      </>}
    </div>
  )
}
