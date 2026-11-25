# Early Pulse: 50 random patient test (seed 5)

- Patients: 50 (27 with a heart problem, 23 healthy)
- Passed every check: 50/50
- Sick patients given the right alert level or higher: 27/27 (100%)
- Sick patients with the true condition in the matcher's top 3: 27/27 (100%)
- Healthy patients with no false alarm: 23/23 (100%)
- Average heart-model score: sick 53%, healthy 36%

## By problem

| Problem | Patients | Right alert | Condition in top 3 | Avg model score |
|---|---|---|---|---|
| healthy | 23 | 23/23 | 23/23 | 36% |
| heart attack | 5 | 5/5 | 5/5 | 33% |
| silent heart attack | 3 | 3/3 | 3/3 | 43% |
| angina / CAD | 2 | 2/2 | 2/2 | 76% |
| atrial fibrillation | 5 | 5/5 | 5/5 | 42% |
| heart failure | 4 | 4/4 | 4/4 | 42% |
| hypertensive crisis | 8 | 8/8 | 8/8 | 75% |

## Every patient

| # | Problem | Age/sex | HR | BP | SpO₂ | Symptoms | Alert | Model | Matcher top 3 | Result |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | healthy | 39 F | 80 | 122/75 | 99 | none | none | 32% | well 99%, gerd 1%, afib 0% | PASS |
| 2 | heart attack | 76 M | 101 | 128/78 | 97 | chest, arm, sweat | 911 | 32% | mi 80%, cad 17%, well 1% | PASS |
| 3 | healthy | 40 M | 69 | 110/80 | 98 | cough | none | 44% | well 88%, gerd 6%, pneu 5% | PASS |
| 4 | heart attack | 67 M | 90 | 137/84 | 97 | chest, sweat | 911 | 42% | mi 46%, cad 21%, well 12% | PASS |
| 5 | hypertensive crisis | 39 M | 70 | 213/117 | 96 | headache | 911 | 82% | htn 82%, well 16%, stroke 1% | PASS |
| 6 | atrial fibrillation | 74 F | 128 | 124/66 | 95 | palp, tired | today | 46% | afib 94%, hypo 5%, well 1% | PASS |
| 7 | silent heart attack | 69 F | 105 | 127/73 | 98 | sweat, tired | today | 23% | hypo 47%, well 38%, mi 6% | PASS |
| 8 | healthy | 53 M | 60 | 115/73 | 98 | none | none | 36% | well 99%, gerd 1%, afib 0% | PASS |
| 9 | angina / CAD | 77 M | 84 | 129/82 | 96 | exertion | none | 61% | well 72%, cad 25%, hf 1% | PASS |
| 10 | hypertensive crisis | 42 M | 71 | 200/124 | 96 | headache | 911 | 78% | htn 82%, well 16%, stroke 1% | PASS |
| 11 | hypertensive crisis | 79 M | 60 | 185/118 | 96 | headache | 911 | 68% | htn 81%, well 16%, stroke 3% | PASS |
| 12 | healthy | 59 M | 59 | 138/87 | 99 | heartburn | none | 54% | gerd 58%, well 42%, cad 0% | PASS |
| 13 | healthy | 70 F | 57 | 115/82 | 97 | tired | none | 21% | well 97%, afib 1%, pneu 1% | PASS |
| 14 | healthy | 66 F | 81 | 118/67 | 97 | none | none | 29% | well 99%, gerd 1%, afib 0% | PASS |
| 15 | healthy | 35 F | 82 | 122/79 | 99 | none | none | 30% | well 99%, gerd 1%, afib 0% | PASS |
| 16 | healthy | 52 M | 76 | 136/66 | 97 | none | none | 42% | well 99%, gerd 1%, afib 0% | PASS |
| 17 | heart failure | 77 M | 107 | 124/74 | 92 | breath, tired, swell | today | 65% | hf 97%, well 1%, afib 1% | PASS |
| 18 | healthy | 82 F | 83 | 128/79 | 98 | heartburn | none | 27% | gerd 58%, well 42%, afib 0% | PASS |
| 19 | heart failure | 75 F | 99 | 125/82 | 89 | breath, tired, swell | 911 | 32% | hf 99%, pneu 1%, pe 0% | PASS |
| 20 | healthy | 63 F | 66 | 128/79 | 95 | none | none | 28% | well 99%, gerd 1%, afib 0% | PASS |
| 21 | healthy | 82 M | 60 | 119/81 | 99 | none | none | 49% | well 98%, gerd 1%, afib 0% | PASS |
| 22 | silent heart attack | 84 M | 97 | 129/88 | 99 | sweat, tired | today | 67% | hypo 61%, mi 17%, well 16% | PASS |
| 23 | heart failure | 66 F | 89 | 137/87 | 90 | breath, swell | today | 33% | hf 80%, pe 19%, pneu 1% | PASS |
| 24 | hypertensive crisis | 57 M | 83 | 186/119 | 97 | headache | 911 | 82% | htn 82%, well 16%, stroke 1% | PASS |
| 25 | healthy | 64 M | 69 | 131/67 | 97 | none | none | 53% | well 99%, gerd 1%, cad 0% | PASS |
| 26 | healthy | 62 F | 78 | 120/70 | 98 | none | none | 29% | well 99%, gerd 1%, afib 0% | PASS |
| 27 | healthy | 76 M | 69 | 118/67 | 97 | none | none | 41% | well 98%, gerd 1%, afib 0% | PASS |
| 28 | healthy | 57 F | 74 | 130/72 | 96 | none | none | 26% | well 99%, gerd 1%, afib 0% | PASS |
| 29 | silent heart attack | 70 M | 97 | 114/87 | 96 | sweat, tired | today | 40% | hypo 45%, well 36%, mi 10% | PASS |
| 30 | hypertensive crisis | 62 M | 78 | 183/123 | 95 | none | today | 78% | well 85%, htn 13%, gerd 1% | PASS |
| 31 | angina / CAD | 76 F | 84 | 130/68 | 97 | none | none | 92% | well 97%, cad 2%, gerd 1% | PASS |
| 32 | healthy | 37 F | 79 | 129/77 | 96 | none | none | 34% | well 99%, gerd 1%, afib 0% | PASS |
| 33 | atrial fibrillation | 81 F | 151 | 131/78 | 95 | palp, tired | today | 30% | afib 97%, hypo 2%, well 1% | PASS |
| 34 | atrial fibrillation | 81 F | 137 | 117/88 | 98 | palp | today | 47% | afib 88%, well 5%, hypo 5% | PASS |
| 35 | heart failure | 61 M | 114 | 120/76 | 91 | breath, exertion, swell | today | 36% | hf 98%, pe 2%, cad 0% | PASS |
| 36 | healthy | 43 F | 74 | 117/69 | 98 | none | none | 25% | well 99%, gerd 1%, afib 0% | PASS |
| 37 | healthy | 75 F | 68 | 125/75 | 98 | none | none | 27% | well 98%, gerd 1%, afib 0% | PASS |
| 38 | hypertensive crisis | 28 F | 68 | 214/117 | 95 | headache | 911 | 66% | htn 82%, well 16%, stroke 2% | PASS |
| 39 | atrial fibrillation | 82 F | 152 | 120/85 | 96 | breath, palp, tired | 911 | 29% | afib 99%, hf 0%, hypo 0% | PASS |
| 40 | healthy | 27 F | 79 | 113/83 | 95 | tired | none | 27% | well 98%, afib 1%, hypo 1% | PASS |
| 41 | healthy | 36 M | 65 | 120/79 | 95 | none | none | 36% | well 99%, gerd 1%, afib 0% | PASS |
| 42 | hypertensive crisis | 51 F | 67 | 195/123 | 98 | headache | 911 | 73% | htn 82%, well 16%, stroke 1% | PASS |
| 43 | heart attack | 64 M | 97 | 125/83 | 96 | chest, arm | 911 | 50% | cad 60%, well 19%, mi 15% | PASS |
| 44 | healthy | 62 F | 56 | 116/84 | 96 | none | none | 48% | well 98%, gerd 1%, hypo 0% | PASS |
| 45 | atrial fibrillation | 71 M | 114 | 137/76 | 96 | palp, tired | today | 59% | afib 97%, hypo 2%, well 1% | PASS |
| 46 | heart attack | 70 F | 118 | 151/71 | 99 | chest, breath, sweat | 911 | 20% | pe 45%, mi 28%, panic 18% | PASS |
| 47 | hypertensive crisis | 81 F | 73 | 184/122 | 99 | headache | 911 | 73% | htn 81%, well 16%, stroke 3% | PASS |
| 48 | healthy | 27 M | 82 | 132/75 | 99 | none | none | 58% | well 99%, gerd 1%, cad 0% | PASS |
| 49 | heart attack | 45 F | 91 | 130/87 | 99 | chest, arm, sweat | 911 | 23% | mi 68%, cad 25%, well 2% | PASS |
| 50 | healthy | 60 F | 66 | 136/79 | 96 | none | none | 34% | well 99%, gerd 1%, afib 0% | PASS |
