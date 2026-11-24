# Early Pulse

An early-warning health app prototype for people far from care. It has two separate checks:

- **Heart check**: vitals, symptoms and clinic results. Flags emergencies, estimates heart disease with a
  logistic-regression model trained in the browser on the UCI Heart Disease data (920 patients,
  81% accuracy / AUC 0.85 on held-out patients), and ranks possible conditions with a Naive Bayes symptom matcher.
- **Diabetes check**: age, BMI, blood pressure, smoking and optional HbA1c / glucose. Two logistic-regression
  models trained on 100,000 patients (screening AUC 0.83 without labs, full AUC 0.96 with labs).

This is a learning prototype, not a medical device.

## Layout

| Path | What it is |
|---|---|
| `src/` | App source: markup (`views.html`), styles (`head.html`), heart check, diabetes check, router |
| `ml.js` | Heart model: CSV parsing, softmax regression, k-nearest neighbours, evaluation (no libraries) |
| `diabetes.js` | Diabetes model encoder and prediction, shared by training and the app |
| `train_diabetes.js` | Trains the diabetes models and writes `diabetes-model.json` |
| `build.js` | Assembles `early-pulse.html` from `src/` and the models |
| `data/heart.csv` | UCI Heart Disease dataset (Cleveland, Hungary, VA Long Beach, Switzerland) |
| `mobile/` | Capacitor project for iOS and Android (see `mobile/README.md`) |
| `test_app.js` | Runs 50 random simulated patients through the heart check |
| `fuzz_test.js` | Fills every form field with random input and checks for crashes or broken text |

## Commands

```
node build.js                 # rebuild early-pulse.html
node test_app.js [seed]       # 50-patient test, writes test-results.md
node fuzz_test.js [rounds]    # fuzz both checks
node train_diabetes.js        # retrain diabetes models (needs data/diabetes_raw/diabetes_prediction_dataset.csv)
cd mobile && npm install && npm run sync   # update the phone apps
```

The diabetes training data is the Kaggle "Diabetes prediction dataset". It isn't included in the repo;
put `diabetes_prediction_dataset.csv` in `data/diabetes_raw/` to retrain.
