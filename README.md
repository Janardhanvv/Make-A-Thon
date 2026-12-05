# Waypoint

A patient can read a routine update immediately, leave a sensitive report covered for a conversation, and see who has taken responsibility for the next call. The practice chart uses fictional records. The optional Epic connection uses a sandbox test patient.

**Patients choose how each piece of medical news reaches them.**

Routine updates and life-changing results shouldn't arrive the same way. Waypoin+ lets patients decide, topic by topic, whether a result shows right away, waits until they're ready, opens with someone they trust, or comes from their doctor first.

**Try it:** https://yvve77.github.io/Waypoin-/ 

- **Onboarding**: topics from your care plan, suggested choices you can change or undo
- **Home**: what needs you now, what is coming up, and what can wait
- **Care team**: one point of contact, and the calls to expect
- **Calendar**: upcoming tests, calls and follow-ups
- **Search**: health topics from MedlinePlus
- **Epic sandbox**: read-only FHIR connection to Epic test records

Built at the 2026 Carle Illinois Patient-Centered Health Make-A-Thon. All data is fictional.

## Run locally

Use Node 20 or later. From this repository run:

```sh
npm ci
npm run dev -- --host localhost --port 5173 --strictPort
```

Open [the local app](http://localhost:5173/). A fresh checkout works without an Epic account. Run `npm test` for the regression tests and `npm run build` for a production build. For a local preview of the built files, use `npm run preview`.

## Try the patient workflow

1. In **Home**, compare the routine X-ray with the covered spine MRI. On the MRI, select **Request a practice callback**. The patient can still open the report at any time.
2. In **Care team**, select **Try coordinator view**. Choose a caller and a time window and acknowledge the request. Switch back to see the assignment as the patient. The coordinator can subsequently mark the demo call completed.
3. On the upcoming thyroid ultrasound, select a different preference and choose **Simulate result arrival**. The earlier thyroid report keeps its own preference.
4. Open a practice report and save a visit question. Add what you heard after the conversation, then find the notes again in **Care team**. Display choices, private plans, practice callbacks and visit notes survive reload in the same browser. Anyone using that browser profile can see them. Use fictional entries. **Settings → Reset demo** restores the demonstration.
5. Open **Settings → Open Epic sandbox → Connect Epic sandbox** and sign in as Camila Lopez using the published sandbox credentials in Epic’s patient-facing guide. After Epic returns you to Waypoin+, select **Show available reports**.

## Set up Epic for the first time

Register a sandbox-only app in the team's Epic developer account. The callback is the **root of this app**, including the trailing slash. Epic redirects back into this screen after a test patient signs in. [Create an app](https://fhir.epic.com/Developer/Create) · [Epic patient-facing guide](https://fhir.epic.com/Documentation?docId=patientfacingfhirapps)

| Registration field | Value for this branch |
| --- | --- |
| Application name | Waypoint Make-a-Thon Sandbox |
| Description | Patient-facing prototype for viewing a test patient's report list and preparing questions for a visit. |
| Primary user | Patients (MyChart) |
| App type and authentication | Standalone, browser-based public client using OAuth 2.0 authorization code with S256 PKCE |
| FHIR version / SMART scope version | R4 / SMART v2 |
| Incoming API | DiagnosticReport.Search (Results) (R4) |
| Scopes the app sends | `launch/patient patient/DiagnosticReport.s` |
| Local non-production redirect URI | `http://localhost:5173/` |
| Credentials | Non-production public client ID. Leave client secret, private keys and persistent access off for this flow. |

1. Save the registration. Copy `.env.example` to `.env.local`, set `VITE_EPIC_CLIENT_ID` to the **non-production client ID**, then restart the dev server. Vite exposes variables prefixed with `VITE_` to the browser. The optional `VITE_EPIC_REDIRECT_URI` defaults to the current origin and path.
2. Open the app at the *exact* registered address. Go to **Settings → Open Epic sandbox → Connect Epic sandbox**. Sign in on Epic's page with an Epic **sandbox MyChart test patient**. The developer portal account is for app registration. Epic notes that new registration settings may take about 30 minutes to sync. [Epic OAuth tutorial](https://fhir.epic.com/Documentation?docId=oauth2tutorial)
3. After returning, select **Show available reports**. Check a covered report, reveal one label, and disconnect. An empty response is a valid outcome. The screen identifies a partial list and offers a retry if a later page cannot be loaded. [DiagnosticReport search specification](https://fhir.epic.com/Specifications?api=989)

The connection makes a patient-scoped, read-only report search in Epic's R4 sandbox. It displays the test name, category, date and source document status on request. Interpretive text, attachments and clinical recommendations are excluded. Sign-in state and the single-use PKCE verifier are held in session storage during the redirect. Tokens, report metadata and visit questions for the sandbox screen are kept in memory. Closing that screen clears the session locally.

## GitHub Pages

The team's workflow builds and deploys pushes to `main` when GitHub Pages uses GitHub Actions. The Pages build runs tests first. To enable Epic on the team's Pages site later, register the exact non-production redirect `https://yvve77.github.io/Waypoin-/` in Epic and set the Actions repository variable `VITE_EPIC_CLIENT_ID` before building. Leaving `VITE_EPIC_REDIRECT_URI` unset lets the app use its own URL.

Health topic search uses the team's hosted relay on its GitHub Pages site and Vite's relay in local development and preview. Both show MedlinePlus results inside Waypoint. If the service is unavailable, the patient can open the same search on MedlinePlus. Only the search field supplies the query. [Search implementation notes](src/search/INTEGRATION.md)

## What still needs a clinic

Both sides of the practice callback queue run in the same browser. The roles, times and call completion are simulated. A clinical pilot would need a receiving care team, staff sign-in, a shared queue, delivery receipts and an agreed process for overdue callbacks. The Epic connector supplies report metadata. It has no access to provider messaging, result-release settings or caregiver accounts. The display preference applies inside Waypoint. The remaining integration check is a round trip through the team's own Epic registration with a sandbox patient.
