# CareGuide (Make-A-Thon prototype)

Patient view: where am I now, what am I waiting on, results in plain language, questions for each doctor.
Clinician view: review a draft explanation and approve it before the patient sees it.

All data is mock data in `src/data.json`. Not medical advice.

## Run locally

```
npm install
npm run dev
```

Open the link it prints (usually http://localhost:5173).

## Where to edit

| What | File |
|---|---|
| Any text, results, dates, timeline steps | `src/data.json` |
| Colors | top of `src/styles.css` |
| Home screen ("Now") | `src/components/Home.jsx` |
| Journey timeline | `src/components/Timeline.jsx` |
| Result explained | `src/components/ResultDetail.jsx` |
| Questions list | `src/components/Questions.jsx` |
| Clinician approve screen | `src/components/Clinician.jsx` |
| What happens on "Approve" | `signOff` in `src/App.jsx` |

## Demo flow (about 90 seconds)

1. Now tab: "You're waiting on your spine MRI results" + next step
2. Tap the pending MRI: what it checks, what happens either way, while you wait
3. Journey tab: whole path from accident to surgery
4. Switch to Clinician view: approve the MRI explanation
5. Back to Patient view: "New result" card, reviewed by Dr. Patel

## Deploy to GitHub Pages

```
npm run build
```

Then push the `dist` folder to a `gh-pages` branch, or in repo Settings > Pages use GitHub Actions with the Vite static template.
