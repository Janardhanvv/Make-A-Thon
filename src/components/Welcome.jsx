// First screen: bring in your own records, or try the practice chart.
export default function Welcome({ epicAvailable, onConnect, onPractice }) {
  return (
    <div className="welcome">
      <div className="welcome-mark" aria-hidden="true">+</div>
      <h1 className="page-title">Your results, your way</h1>
      <p className="muted">Choose how each piece of medical news reaches you. Routine updates and big news never arrive the same way.</p>

      <button className="primary welcome-btn" onClick={onConnect} disabled={!epicAvailable}>
        Sign in with MyChart
      </button>
      <p className="muted small-note">
        {epicAvailable
          ? 'Uses Epic’s test environment. Read-only: Waypoin+ sees report names and dates, never what they say.'
          : 'MyChart sign-in appears once the team adds its Epic sandbox client ID.'}
      </p>

      <button className="ghost welcome-btn" onClick={onPractice}>Try the practice chart</button>
    </div>
  )
}
