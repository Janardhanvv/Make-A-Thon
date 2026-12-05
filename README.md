# Make-A-Thon: My Health, Simply

A patient-friendly view of MyChart notices and voicemails.

- **What's new:** one plain sentence saying what each notice or voicemail is about, without showing results.
- **Information center:** search a word and read about it from [MedlinePlus](https://medlineplus.gov/).

Billing and insurance are out of scope. `lib/filter.js` hides notices that mention them, including a mixed notice that also has medical news. Unusual wording may get through.

## Run it

Needs Node.js 20 or newer. There are no packages to install.

    npm start

Then open http://localhost:3000. Run tests with `npm test`.

## What is real and what is not

- Notices and voicemails are made-up examples in `data/sample.json`. Nothing connects to MyChart or a phone.
- Topics are picked by a small local AI (below), so some notices may be sorted wrongly. The sentences shown are fixed.
- Search results are live from MedlinePlus. Search words are sent to the National Library of Medicine.

Do not put real patient information in this repository. This prototype has no sign-in or security suitable for real health data.

## Possible next steps

- Connect to Epic's test sandbox with SMART on FHIR (https://fhir.epic.com/).
- Let a patient paste or upload a voicemail transcript.

## Local AI

`ai/` holds a small text classifier (naive Bayes) that learns from example sentences when the app starts. It runs on your computer, needs no downloads and sends nothing anywhere. It sorts text into groups; it does not write text or understand it the way a large language model does.

- Improve a task: add sentences to its `examples.json`, then restart.
- Check accuracy: `npm run evaluate` uses wording in `test/heldout.json` that is not used for training. Do not copy those sentences into the examples, or the score stops meaning anything.
- Add a sorting task: create `ai/tasks/<name>/` with `task.js` (`model`, `minConfidence`, `format`) and `examples.json`, then call `ai.run('<name>', text)`.
- Add another kind of model, for jobs sorting cannot do: put it in `ai/models/`, give it `train(examples)` returning `predict(text)`, and list it in `ai/index.js`.
