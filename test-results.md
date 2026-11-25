# Early Pulse: 50 random patient test (seed 10)

- Patients: 50 (22 with a heart problem, 28 healthy)
- Passed every check: 50/50
- Sick patients given the right alert level or higher: 22/22 (100%)
- Sick patients with the true condition in the matcher's top 3: 22/22 (100%)
- Healthy patients with no false alarm: 28/28 (100%)
- Average heart-model score: sick 53%, healthy 42%

## By problem

| Problem | Patients | Right alert | Condition in top 3 | Avg model score |
|---|---|---|---|---|
| healthy | 28 | 28/28 | 28/28 | 42% |
| heart attack | 3 | 3/3 | 3/3 | 39% |
| silent heart attack | 5 | 5/5 | 5/5 | 56% |
| angina / CAD | 3 | 3/3 | 3/3 | 92% |
| atrial fibrillation | 5 | 5/5 | 5/5 | 47% |
| heart failure | 4 | 4/4 | 4/4 | 31% |
| hypertensive crisis | 2 | 2/2 | 2/2 | 62% |

## Every patient

| # | Problem | Age/sex | HR | BP | SpO₂ | Symptoms | Alert | Model | Matcher top 3 | Result |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | hypertensive crisis | 39 M | 61 | 188/121 | 96 | none | today | 69% | well 85%, htn 13%, gerd 1% | PASS |
| 2 | heart failure | 71 M | 90 | 112/69 | 93 | breath, tired, swell | today | 40% | hf 97%, pneu 1%, well 1% | PASS |
| 3 | angina / CAD | 58 M | 80 | 137/69 | 97 | none | none | 82% | well 98%, cad 1%, gerd 1% | PASS |
| 4 | healthy | 29 M | 73 | 114/75 | 96 | none | none | 46% | well 99%, gerd 1%, cad 0% | PASS |
| 5 | healthy | 76 F | 59 | 128/78 | 99 | none | none | 39% | well 98%, gerd 1%, hypo 0% | PASS |
| 6 | healthy | 57 M | 73 | 137/86 | 98 | none | none | 49% | well 99%, gerd 1%, cad 0% | PASS |
| 7 | healthy | 25 F | 84 | 110/72 | 95 | none | none | 17% | well 99%, gerd 1%, afib 0% | PASS |
| 8 | healthy | 62 F | 69 | 120/68 | 96 | none | none | 26% | well 99%, gerd 1%, afib 0% | PASS |
| 9 | healthy | 82 M | 65 | 114/78 | 98 | none | none | 57% | well 98%, gerd 1%, hypo 0% | PASS |
| 10 | healthy | 36 F | 81 | 115/88 | 97 | none | none | 31% | well 99%, gerd 1%, afib 0% | PASS |
| 11 | healthy | 84 M | 80 | 135/84 | 95 | none | none | 50% | well 98%, gerd 1%, afib 0% | PASS |
| 12 | atrial fibrillation | 83 M | 145 | 118/72 | 97 | palp | today | 51% | afib 91%, well 6%, hypo 2% | PASS |
| 13 | atrial fibrillation | 65 M | 131 | 131/68 | 96 | breath, palp, tired | 911 | 62% | afib 99%, mi 0%, hf 0% | PASS |
| 14 | atrial fibrillation | 70 M | 110 | 112/76 | 98 | breath, palp | today | 39% | afib 96%, panic 3%, pe 0% | PASS |
| 15 | healthy | 51 M | 77 | 120/67 | 96 | none | none | 34% | well 99%, gerd 1%, afib 0% | PASS |
| 16 | heart failure | 85 F | 90 | 109/71 | 90 | breath, exertion, tired, swell | today | 28% | hf 100%, cad 0%, pneu 0% | PASS |
| 17 | healthy | 65 M | 81 | 109/79 | 96 | tired | none | 50% | well 95%, hypo 2%, afib 1% | PASS |
| 18 | healthy | 58 M | 77 | 116/84 | 96 | none | none | 46% | well 99%, gerd 1%, cad 0% | PASS |
| 19 | heart failure | 82 F | 102 | 115/81 | 90 | breath, exertion, swell | today | 30% | hf 100%, pe 0%, cad 0% | PASS |
| 20 | healthy | 33 F | 68 | 117/79 | 98 | none | none | 27% | well 99%, gerd 1%, afib 0% | PASS |
| 21 | hypertensive crisis | 46 F | 74 | 196/110 | 97 | headache | 911 | 55% | htn 82%, well 16%, stroke 1% | PASS |
| 22 | silent heart attack | 84 M | 92 | 137/72 | 99 | sweat, tired | today | 69% | hypo 65%, well 18%, mi 12% | PASS |
| 23 | silent heart attack | 73 M | 96 | 136/76 | 95 | breath, sweat, tired | today | 60% | mi 66%, pneu 18%, hypo 7% | PASS |
| 24 | healthy | 35 M | 74 | 127/86 | 97 | none | none | 46% | well 99%, gerd 1%, cad 0% | PASS |
| 25 | heart attack | 84 M | 87 | 166/68 | 99 | chest, sweat | 911 | 48% | mi 56%, cad 20%, well 8% | PASS |
| 26 | healthy | 66 M | 70 | 123/72 | 96 | none | none | 49% | well 98%, gerd 1%, afib 0% | PASS |
| 27 | healthy | 67 M | 68 | 118/74 | 96 | none | none | 43% | well 98%, gerd 1%, afib 0% | PASS |
| 28 | angina / CAD | 67 M | 79 | 137/78 | 96 | none | none | 97% | well 96%, cad 3%, gerd 1% | PASS |
| 29 | silent heart attack | 68 M | 101 | 132/86 | 96 | breath, sweat, tired | today | 69% | mi 64%, pneu 15%, hypo 8% | PASS |
| 30 | heart failure | 82 F | 113 | 111/79 | 90 | breath, exertion, swell | today | 25% | hf 99%, pe 1%, pneu 0% | PASS |
| 31 | healthy | 38 M | 70 | 110/77 | 98 | none | none | 44% | well 99%, gerd 1%, cad 0% | PASS |
| 32 | silent heart attack | 78 F | 102 | 120/68 | 98 | breath, sweat, tired | today | 33% | mi 44%, pneu 32%, hf 9% | PASS |
| 33 | healthy | 74 F | 82 | 118/76 | 96 | none | none | 30% | well 99%, gerd 1%, afib 0% | PASS |
| 34 | heart attack | 84 F | 110 | 140/87 | 96 | chest, arm, sweat | 911 | 20% | mi 94%, cad 1%, pe 1% | PASS |
| 35 | atrial fibrillation | 65 M | 144 | 110/68 | 97 | palp | today | 34% | afib 91%, well 6%, hypo 2% | PASS |
| 36 | healthy | 81 M | 75 | 118/69 | 98 | none | none | 39% | well 98%, gerd 1%, afib 0% | PASS |
| 37 | healthy | 34 F | 65 | 135/82 | 96 | none | none | 41% | well 99%, gerd 1%, afib 0% | PASS |
| 38 | healthy | 50 F | 69 | 116/69 | 95 | none | none | 23% | well 99%, gerd 1%, afib 0% | PASS |
| 39 | healthy | 80 M | 78 | 123/79 | 98 | heartburn | none | 39% | gerd 58%, well 42%, afib 0% | PASS |
| 40 | heart attack | 68 M | 103 | 161/88 | 96 | chest, arm, sweat | 911 | 50% | mi 88%, cad 11%, well 0% | PASS |
| 41 | silent heart attack | 67 F | 99 | 126/80 | 98 | breath, sweat, tired | today | 50% | mi 58%, pneu 19%, hypo 10% | PASS |
| 42 | atrial fibrillation | 77 M | 121 | 125/84 | 97 | breath, palp | today | 50% | afib 96%, panic 3%, mi 0% | PASS |
| 43 | angina / CAD | 73 M | 58 | 137/76 | 99 | exertion | none | 97% | cad 78%, well 21%, mi 0% | PASS |
| 44 | healthy | 26 M | 71 | 131/79 | 97 | none | none | 71% | well 98%, gerd 1%, cad 0% | PASS |
| 45 | healthy | 82 M | 84 | 138/78 | 96 | heartburn | none | 70% | gerd 58%, well 42%, mi 0% | PASS |
| 46 | healthy | 71 F | 57 | 126/87 | 97 | none | none | 21% | well 99%, gerd 1%, afib 0% | PASS |
| 47 | healthy | 62 M | 77 | 122/74 | 96 | none | none | 53% | well 99%, gerd 1%, cad 0% | PASS |
| 48 | healthy | 45 F | 67 | 137/72 | 95 | none | none | 29% | well 99%, gerd 1%, afib 0% | PASS |
| 49 | healthy | 42 M | 68 | 124/69 | 96 | none | none | 70% | well 98%, gerd 1%, cad 0% | PASS |
| 50 | healthy | 71 M | 69 | 130/82 | 97 | none | none | 43% | well 98%, gerd 1%, afib 0% | PASS |
