# Early Pulse

An early-warning health app prototype for people far from care. It helps you understand your numbers and
symptoms and **know when to see a doctor**. It does not diagnose. It starts with a **symptom checker** for "I don't feel well, should I see a doctor?": pick symptoms from about
70 grouped by body area or type them in everyday words, add how long and how bad, and get one of four answers
(call 911, see a doctor today, appointment in a few days, home care) plus the conditions that fit best, each
linking to the detailed check. Emergency rules run first; about 40 conditions are ranked with Naive Bayes.
`test_symptoms.js` runs 26 realistic scenarios against it.

Results open on their own screen: how soon to get care, a "Your next step" box with the detailed checks that fit, and each likely cause with a button to its check. Every cause has a **Why this?** panel that shows exactly what drove the ranking: how strongly each symptom points to it (its likelihood ratio from the Naive Bayes model), expected symptoms that are missing, and how age, health and timing shifted it. Symptoms can be spoken (Web Speech API, where the browser has it) and results read aloud (speech synthesis, works offline). Signs that warrant calling 911 show right away, worded calmly: what to do and why early care helps.

Two information pages:
- **How diseases develop as you age**: for each disease, what happens in your 20s–30s, 40s–50s and 60s+, the habits
  that raise risk, what lowers it, screening and what you can't change. Every fact (55 claims, listed in
  `claims-to-verify.md`) was checked by two independent research passes against CDC, NIH, AHA/ASA, USPSTF, WHO and
  the original studies; corrections were applied and 46 sources are linked on the page.
- **Distance to care**: how much earlier to act depending on drive time to an emergency room, plus an offline
  nearest-ER finder (ZIP code or device location) built from the CMS Hospital General Information list (4,420
  emergency departments; Critical Access Hospitals always included, unlisted ERs flagged) and Census 2025 ZIP
  code points (`train/prepare_er_data.js`). Results show on a map (Leaflet 1.9.4, BSD-2-Clause, license in `src/vendor/`) with 10/25/50-mile rings and color-coded hospitals. It opens on an OpenStreetMap street map where images can load; where they cannot (the claude.ai page, offline), the app draws its own road map from US Census data: interstates, US and state highways (TIGER/Line 2024), state borders, 24,637 town names, plus lakes, rivers, coastline and national parks (Natural Earth 1:10m) and 2020 Census urban areas, styled like Google Maps in light and dark mode, built by `train/prepare_map_data.js` and `train/prepare_basemap.js` into small per-state files loaded on demand. "Open in Google Maps" shows every street for the same area. The symptom checker uses the saved drive time in its advice.

It also has ten separate checks:

- **Heart check**: vitals, symptoms and clinic results. Flags emergencies, estimates heart disease with a
  logistic-regression model trained in the browser on 1,920 patients (UCI Heart Disease + a 1,000-patient
  hospital dataset from India; 88% accuracy / AUC 0.93 on held-out patients), and ranks possible conditions
  with a Naive Bayes symptom matcher.
- **Diabetes check**: age, BMI, blood pressure, smoking and optional HbA1c / glucose. Two logistic-regression
  models trained on 100,000 patients (screening AUC 0.83 without labs, full AUC 0.96 with labs).
- **Lung disease check**: cough, fever, oxygen, breathing and exposures. Naive Bayes ranking of pneumonia,
  COVID-19, TB, asthma/COPD flares and colds, with emergency triage and research guides.
- **Lung X-ray check**: a convolutional neural network written from scratch in JavaScript, trained on 10,000
  chest X-rays (Normal, TB, bacterial pneumonia, viral pneumonia, COVID-19). Runs on the device.

- **Parkinson's check**: early movement and non-movement signs, separating Parkinson's from common look-alikes.
  Includes an honest test of the Oxford voice dataset (63-75% of held-out people), which is why the app doesn't score voices.
- **Breast health check**: symptoms, risk factors and screening advice, plus a demo of a biopsy model trained on
  the Wisconsin data (99% on held-out biopsies).
- **Kidney check**: screening and lab-based models trained on 399 patients, plus eGFR (CKD-EPI 2021) staging.
- **Thyroid check**: symptom pattern plus a 3-class model (normal / underactive / overactive) trained on
  3,760 Garavan Institute patients that runs when a TSH result is entered (90.5% on held-out patients).
- **Stroke check**: BE FAST signs, mini-stroke (TIA) check, a model trained on 5,109 people compared with others
  the same age, and the preventable risk factors ranked from medical research (in this dataset age alone was
  nearly as predictive as the full model: AUC 0.81 vs 0.83).
- **Blood pressure check**: averages 2-3 cuff readings into AHA/ACC 2017 categories with crisis triage; without a
  reading, a model trained on 4,240 Framingham participants (AUC 0.74, no blood pressure inputs) says whether to get
  measured. A 175,000-row synthetic hypertension dataset was tested and rejected (random labels).
- The diabetes check also scores symptoms with a model trained on the Early Stage Diabetes dataset (87.5%).

Datasets reviewed but not used: heart failure records and Ljubljana breast cancer (they predict survival or
recurrence, not early detection), UCI lung cancer (32 patients), BUPA liver disorders (no diagnosis column).

A "When to see a doctor" page explains what the app is for and how soon to get care.
This is a learning prototype, not a medical device.

## Privacy

No accounts, cookies, ads or analytics, and no health information leaves the device: saved checks live in the browser or phone app storage, and a "Delete all my data" button on the Privacy page removes everything Early Pulse saved. The fonts (`fonts/`, SIL Open Font License, Latin subset fetched once by `train/fetch_fonts.js`), map library, hospital list, maps and models all ship with the app, so opening it makes no outside requests. Outside services are used only when a person chooses a feature that needs them: the OpenStreetMap street map, voice input (Chrome sends audio to Google), and links to Google Maps or sources. The Privacy and Terms of use pages (`src/views-legal.html`, English and Spanish) describe exactly this; have them reviewed by someone qualified if the app ever stores data on a server or is offered by an organization.

Before the first check, a one-time "Before you start" card asks people to accept the Terms of use (not a diagnosis, call 911 in an emergency, results can be wrong, answers stay on the device). It never appears on the home page, the 911 advice, "When to see a doctor", the ER finder, prevention, or the Privacy and Terms pages, so it can't block emergency help. Acceptance is stored on the device with the terms version (`TERMS_VERSION` in `src/legal-ui.js`): change the version when the terms change and everyone is asked again.

## Languages

English and Spanish, switched with the flag buttons in the header (the choice is remembered; Spanish is picked automatically when the browser is set to Spanish). `src/i18n.js` swaps every piece of text on screen for its translation in `i18n-es.json`, including results rendered later. `train/i18n_collect.js` lists every string the app can show by rendering every check with random inputs (1,932 strings); the translations in `i18n/es-*.json` follow `i18n/GLOSSARY.md` (formal usted, consistent medical terms, cited source titles left in English), and `train/i18n_merge.js` rejects any translation that drops a number or tag. The symptom checker understands everyday Spanish (`i18n/sx-es.json`, accents ignored), and voice input and read-aloud switch to Spanish. A native speaker review of the emergency wording is still recommended.

## Website

The GitHub Pages site (`mobile/www`, deployed by `.github/workflows/pages.yml`) is an installable app: `mobile/prepare.js` adds a web manifest, icons and a service worker that saves the app and its data on first visit, so every check and the ER finder work without internet. State road maps are saved the first time they are opened.

## Layout

| Path | What it is |
|---|---|
| `src/` | App source: markup (`views.html`), styles (`head.html`), heart check, diabetes check, router |
| `ml.js` | Heart model: CSV parsing, softmax regression, k-nearest neighbours, evaluation (no libraries) |
| `diabetes.js` | Diabetes model encoder and prediction, shared by training and the app |
| `train_diabetes.js` | Trains the diabetes models and writes `diabetes-model.json` |
| `lungnet.js` | X-ray neural network: preprocessing, layers, backpropagation (no libraries), shared by training and the app |
| `train/` | Training tools: `preprocess_lung.js`, `train_lung.js` (multi-core), `prepare_heart_data.js` |
| `lung-model.bin/.json` | Trained X-ray network weights and its test results |
| `samples/` | Five held-out test X-rays for trying the X-ray check |
| `train/train_*.js` | One training script per model: breast, early diabetes, kidney, thyroid, Parkinson's |
| `*-model.json` | Trained weights and test results for each model |
| `build.js` | Assembles `early-pulse.html` from `src/` and the models |
| `data/heart.csv` | UCI Heart Disease dataset (Cleveland, Hungary, VA Long Beach, Switzerland) |
| `data/heart-combined.csv` | UCI + India cardiovascular dataset (1,920 patients), what the app trains on |
| `mobile/` | Capacitor project for iOS and Android (see `mobile/README.md`) |
| `test_app.js` | Runs 50 random simulated patients through the heart check |
| `test_symptoms.js` | 22 symptom-checker scenarios with the advice level and top match each should get |
| `fuzz_test.js` | Fills every form field with random input and checks for crashes or broken text |

## Commands

```
node build.js                 # rebuild early-pulse.html
node test_app.js [seed]       # 50-patient test, writes test-results.md
node fuzz_test.js [rounds]    # fuzz every form check with random input
node train_diabetes.js        # retrain diabetes models (needs data/diabetes_raw/diabetes_prediction_dataset.csv)
cd train && npm install && cd ..
node train/preprocess_lung.js # X-rays in data/lung_raw/ -> 64x64 cache
node train/train_lung.js 40   # train the X-ray network on all CPU cores
node train/prepare_heart_data.js  # rebuild data/heart-combined.csv
cd mobile && npm install && npm run sync   # update the phone apps
```

Data note: hospital placement uses ZIP code centers, so ER distances are approximate.

Training data not included in the repo (download and unzip to retrain):
- Diabetes: Kaggle "Diabetes prediction dataset" -> `data/diabetes_raw/diabetes_prediction_dataset.csv`
- X-rays: "Lung Disease Dataset" (5 classes) -> `data/lung_raw/Lung Disease Dataset/{train,val,test}/...`
- India heart data: Mendeley "Cardiovascular Disease Dataset" -> `data/cardio_raw/Cardiovascular_Disease_Dataset/`
