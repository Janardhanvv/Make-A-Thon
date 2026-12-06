// Login: the patient chooses how to bring in their information.
export default function Welcome({ epicAvailable, onConnect, onManual }) {
  return (
    <div className="welcome">
      <div className="welcome-mark" aria-hidden="true">+</div>
      <h1 className="page-title">Your results, your way</h1>
      <p className="muted">Choose how each piece of medical news reaches you. Routine updates and big news never arrive the same way.</p>
      <button className="primary welcome-btn" onClick={onConnect} disabled={!epicAvailable}>Log in with Epic</button>
      <button className="ghost welcome-btn" onClick={onManual}>Enter manually</button>
    </div>
  )
}
