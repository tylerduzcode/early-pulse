# Early Pulse: 50 random patient test (seed 2026)

- Patients: 50 (26 with a heart problem, 24 healthy)
- Passed every check: 50/50
- Sick patients given the right alert level or higher: 26/26 (100%)
- Sick patients with the true condition in the matcher's top 3: 26/26 (100%)
- Healthy patients with no false alarm: 24/24 (100%)
- Average heart-model score: sick 59%, healthy 44%

## By problem

| Problem | Patients | Right alert | Condition in top 3 | Avg model score |
|---|---|---|---|---|
| healthy | 24 | 24/24 | 24/24 | 44% |
| heart attack | 5 | 5/5 | 5/5 | 33% |
| silent heart attack | 8 | 8/8 | 8/8 | 51% |
| angina / CAD | 5 | 5/5 | 5/5 | 95% |
| atrial fibrillation | 2 | 2/2 | 2/2 | 63% |
| heart failure | 2 | 2/2 | 2/2 | 73% |
| hypertensive crisis | 4 | 4/4 | 4/4 | 54% |

## Every patient

| # | Problem | Age/sex | HR | BP | SpO₂ | Symptoms | Alert | Model | Matcher top 3 | Result |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | atrial fibrillation | 81 M | 142 | 138/68 | 96 | breath, palp, tired | 911 | 65% | afib 99%, mi 1%, hf 0% | PASS |
| 2 | heart attack | 47 F | 115 | 133/75 | 97 | chest, arm | 911 | 28% | mi 38%, cad 27%, well 17% | PASS |
| 3 | healthy | 71 M | 71 | 136/87 | 97 | none | none | 66% | well 98%, gerd 1%, afib 0% | PASS |
| 4 | healthy | 56 F | 71 | 130/81 | 98 | none | none | 20% | well 99%, gerd 1%, afib 0% | PASS |
| 5 | heart attack | 60 M | 110 | 138/77 | 99 | chest, sweat | 911 | 27% | mi 32%, panic 24%, pe 17% | PASS |
| 6 | healthy | 51 F | 75 | 114/75 | 96 | none | none | 31% | well 99%, gerd 1%, afib 0% | PASS |
| 7 | healthy | 32 F | 76 | 133/74 | 95 | none | none | 21% | well 99%, gerd 1%, afib 0% | PASS |
| 8 | hypertensive crisis | 71 M | 82 | 209/107 | 96 | headache | 911 | 78% | htn 81%, well 16%, stroke 3% | PASS |
| 9 | healthy | 35 M | 82 | 124/77 | 96 | heartburn | none | 48% | gerd 58%, well 42%, cad 0% | PASS |
| 10 | healthy | 41 F | 83 | 136/83 | 96 | cough | none | 25% | well 90%, gerd 6%, pneu 3% | PASS |
| 11 | silent heart attack | 77 F | 91 | 120/87 | 99 | sweat, tired | today | 42% | hypo 69%, well 19%, mi 8% | PASS |
| 12 | healthy | 82 F | 76 | 136/75 | 97 | cough | none | 67% | well 83%, pneu 10%, gerd 6% | PASS |
| 13 | healthy | 76 M | 71 | 130/69 | 95 | none | none | 80% | well 98%, gerd 1%, afib 0% | PASS |
| 14 | silent heart attack | 66 F | 86 | 124/88 | 97 | breath, sweat, tired | today | 54% | mi 60%, pneu 18%, hypo 10% | PASS |
| 15 | healthy | 62 F | 56 | 130/87 | 96 | none | none | 27% | well 99%, gerd 1%, afib 0% | PASS |
| 16 | silent heart attack | 80 F | 104 | 131/72 | 97 | breath, sweat, tired | today | 40% | mi 47%, pneu 30%, hf 8% | PASS |
| 17 | angina / CAD | 74 M | 64 | 123/86 | 97 | exertion | none | 93% | well 70%, cad 27%, hf 1% | PASS |
| 18 | hypertensive crisis | 55 F | 80 | 202/117 | 99 | headache | 911 | 27% | htn 82%, well 16%, stroke 1% | PASS |
| 19 | healthy | 75 M | 66 | 138/85 | 97 | none | none | 70% | well 98%, gerd 1%, afib 0% | PASS |
| 20 | healthy | 31 M | 76 | 114/71 | 98 | none | none | 41% | well 99%, gerd 1%, cad 0% | PASS |
| 21 | angina / CAD | 60 M | 57 | 121/81 | 97 | none | none | 96% | well 99%, gerd 1%, cad 0% | PASS |
| 22 | healthy | 34 M | 59 | 124/73 | 96 | none | none | 33% | well 99%, gerd 1%, afib 0% | PASS |
| 23 | silent heart attack | 61 F | 95 | 121/71 | 98 | breath, sweat, tired | today | 40% | mi 46%, hypo 21%, pneu 19% | PASS |
| 24 | heart attack | 47 M | 105 | 126/83 | 97 | chest, breath | 911 | 59% | cad 58%, mi 15%, pe 13% | PASS |
| 25 | healthy | 32 F | 82 | 122/83 | 96 | none | none | 23% | well 99%, gerd 1%, hypo 0% | PASS |
| 26 | healthy | 71 F | 74 | 134/85 | 99 | heartburn | none | 40% | gerd 58%, well 42%, afib 0% | PASS |
| 27 | silent heart attack | 75 M | 98 | 135/74 | 97 | sweat, tired | today | 74% | hypo 65%, well 17%, mi 13% | PASS |
| 28 | angina / CAD | 60 F | 73 | 120/68 | 97 | none | none | 89% | well 98%, gerd 1%, cad 0% | PASS |
| 29 | silent heart attack | 67 F | 106 | 109/76 | 96 | sweat, tired | today | 49% | hypo 68%, well 18%, mi 9% | PASS |
| 30 | heart attack | 48 F | 100 | 173/78 | 97 | chest, breath, sweat | 911 | 23% | mi 39%, cad 21%, pe 19% | PASS |
| 31 | heart attack | 66 M | 113 | 127/79 | 99 | chest, sweat | 911 | 28% | mi 46%, panic 17%, pe 12% | PASS |
| 32 | healthy | 65 F | 63 | 124/68 | 95 | none | none | 33% | well 99%, gerd 1%, afib 0% | PASS |
| 33 | angina / CAD | 63 M | 60 | 122/76 | 96 | none | none | 99% | well 99%, gerd 1%, cad 0% | PASS |
| 34 | healthy | 54 F | 77 | 137/74 | 98 | none | none | 49% | well 98%, gerd 1%, hypo 0% | PASS |
| 35 | healthy | 68 F | 71 | 121/79 | 99 | tired | none | 46% | well 96%, afib 1%, pneu 1% | PASS |
| 36 | healthy | 83 M | 60 | 127/81 | 95 | none | none | 78% | well 98%, gerd 1%, afib 0% | PASS |
| 37 | healthy | 44 M | 62 | 118/86 | 96 | heartburn | none | 40% | gerd 58%, well 42%, afib 0% | PASS |
| 38 | hypertensive crisis | 58 M | 69 | 198/108 | 98 | none | today | 72% | well 85%, htn 13%, gerd 1% | PASS |
| 39 | healthy | 60 M | 65 | 120/71 | 98 | none | none | 76% | well 98%, gerd 1%, hypo 0% | PASS |
| 40 | hypertensive crisis | 54 F | 66 | 199/105 | 96 | none | today | 38% | well 85%, htn 13%, gerd 1% | PASS |
| 41 | healthy | 74 F | 70 | 119/86 | 97 | none | none | 38% | well 98%, gerd 1%, afib 0% | PASS |
| 42 | heart failure | 78 M | 92 | 131/68 | 94 | breath, tired, swell | today | 78% | hf 97%, well 1%, afib 1% | PASS |
| 43 | silent heart attack | 77 F | 97 | 124/67 | 96 | breath, sweat, tired | today | 40% | mi 53%, pneu 22%, hypo 12% | PASS |
| 44 | angina / CAD | 57 M | 76 | 112/74 | 98 | exertion | none | 99% | well 70%, cad 28%, mi 1% | PASS |
| 45 | healthy | 25 F | 81 | 111/68 | 95 | none | none | 12% | well 99%, gerd 1%, afib 0% | PASS |
| 46 | heart failure | 62 M | 93 | 135/82 | 90 | breath, exertion, swell | today | 68% | hf 99%, pe 1%, cad 1% | PASS |
| 47 | healthy | 60 M | 63 | 127/83 | 97 | none | none | 66% | well 99%, gerd 1%, cad 0% | PASS |
| 48 | healthy | 55 F | 77 | 135/71 | 95 | heartburn | none | 31% | gerd 58%, well 42%, afib 0% | PASS |
| 49 | silent heart attack | 70 M | 89 | 126/78 | 95 | sweat, tired | today | 73% | hypo 65%, well 18%, mi 13% | PASS |
| 50 | atrial fibrillation | 84 M | 141 | 116/70 | 97 | breath, palp, tired | 911 | 60% | afib 99%, hf 0%, mi 0% | PASS |
