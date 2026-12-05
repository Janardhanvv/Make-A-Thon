# Make-A-Thon: My Health, Simply

A patient-friendly view of MyChart notices and voicemails.

- **What's new:** one plain sentence saying what each notice or voicemail is about, without showing results.
- **Information center:** search a word and read about it from [MedlinePlus](https://medlineplus.gov/).

## Run it

Needs Node.js 20 or newer. There are no packages to install.

    npm start

Then open http://localhost:3000. Run tests with `npm test`.

## What is real and what is not

- Notices and voicemails are made-up examples in `data/sample.json`. Nothing connects to MyChart or a phone.
- Summaries come from keyword rules in `lib/summarize.js`, not AI, so some notices may be sorted wrongly.
- Search results are live from MedlinePlus. Search words are sent to the National Library of Medicine.

Do not put real patient information in this repository. This prototype has no sign-in or security suitable for real health data.

## Possible next steps

- Connect to Epic's test sandbox with SMART on FHIR (https://fhir.epic.com/).
- Let a patient paste or upload a voicemail transcript.
