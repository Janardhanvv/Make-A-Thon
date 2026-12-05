# Waypoint (Make-A-Thon prototype)

Patients choose how each kind of news reaches them: right away, when they're ready, with their person, or from their doctor. Grouped by the patient's own priorities, never by "good" or "bad" results. Mock data only. Not medical advice.

## Run locally
```
npm install
npm run dev
```

## Put it online (GitHub Pages)
1. Push to `main`.
2. On GitHub: Settings > Pages > Source: **GitHub Actions**.
3. The Actions tab builds and deploys automatically on every push. The link appears in Settings > Pages.
4. On a phone, open the link and use "Add to Home Screen" so it opens like an app.

## Where to edit
| What | File |
|---|---|
| All text, results, calls, care coordinator | `src/data.json` |
| Default choices per group | `settings` in `src/data.json` |
| Inbox and the shield cards | `src/components/Inbox.jsx` |
| Result page and plain-language option | `src/components/ItemDetail.jsx` |
| Care coordinator and expected calls | `src/components/CareTeam.jsx` |
| "My choices" settings | `src/components/Settings.jsx` |
| Colors | top of `src/styles.css` |

## Demo flow (about 90 seconds)
1. Inbox: results are not flat. Collarbone X-ray opens right away; kidney pathology waits for the doctor's call; spine MRI is set to open with Anne.
2. Tap "Let Anne know", then "We're together, open it". Report plus optional plain-language explanation.
3. Thyroid ultrasound is coming up: choose now how that result should reach you.
4. Missed call card shows who called and why, so it's safe to ignore or answer.
5. Care team: one coordinator, and the calls to expect.
6. My choices: change how each part of care reaches you.
