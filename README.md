# Sehat

A phone app to keep one person's health in order: medicines and prescriptions, medical bills, a medical-history timeline, and a diet plan they write themselves. Built for my father.

<p>
  <img src="docs/screenshots/today-hindi.jpg" width="240" alt="Today screen in Hindi, under a Himalayan ridge: doses taken, a running-out warning, morning medicines ticked" />
  <img src="docs/screenshots/today.jpg" width="240" alt="Today screen in English: medicines grouped into morning and night with tick boxes" />
  <img src="docs/screenshots/medicines.jpg" width="240" alt="Medicines screen: current medicines and saved prescriptions" />
  <img src="docs/screenshots/history.jpg" width="240" alt="History screen: bills, prescriptions and a BP reading on one timeline" />
</p>

## What it does

| Screen | What it's for |
|---|---|
| **Today** | Medicines sorted into morning, afternoon and night, a tick for each dose, a warning when a course runs out in 5 days or less, and today's meals from the diet plan. |
| **Medicines** | What he takes now, the prescriptions they came from, and medicines he has stopped (kept, because a new doctor asks). |
| **New prescription** | Photograph the slip. Optionally, an AI model reads it and pre-fills the doctor, date and medicines; **a person checks every field before saving**. Typing it in works without the AI. |
| **Diet** | He writes his own plan: each meal with a time, foods (quick-add buttons for everyday foods) and the days it applies. The app never suggests foods; that's for his doctor. |
| **Bills** | Pharmacy, doctor, test and hospital bills with photos; totals by category for the April-to-March financial year (useful for insurance and Section 80D claims) and by month. |
| **Read a report** | Photograph a blood or urine report. The AI copies every value, unit and normal range, marks each one Low / Normal / High, and explains it in one or two plain sentences in Hindi or English, with a short summary and questions to ask the doctor. It never diagnoses or suggests medicine changes. One tap saves it to the timeline. |
| **History** | Visits, diagnoses, test reports, BP and sugar readings, merged with prescriptions and bills into one timeline. |
| **Settings** | Hindi or English (asked on first launch, changeable any time), his details, the doctor summary. |
| **Doctor summary** | A one-page PDF (allergies, conditions, current medicines, recent readings and tests) to share on WhatsApp or print for a new doctor. |

## How it's built

```
app/      Expo (React Native) app: Android, iOS and web from one codebase
  src/app/          screens (Expo Router: one file = one screen)
  src/components/   shared buttons, fields, cards, the medicine form
  src/lib/db.ts     SQLite schema and migrations
  src/lib/queries.ts every SQL query the app runs
server/   small Express server: POST /scan reads a prescription, POST /report reads a lab report (Claude)
```

- **The data lives on the phone** in SQLite (`expo-sqlite`). No account, no cloud database: medical data leaves the phone only when he shares a PDF or scans a photo.
- **Plain SQL, no ORM.** 8 tables; every query is in `queries.ts`. Saving a prescription and its medicines is one transaction. The history timeline is one `UNION ALL` query.
- **Money is stored in paise** (whole numbers), so totals never pick up floating-point errors (`0.1 + 0.2 ≠ 0.3`).
- **Report marks are double-checked in plain code.** The server compares every value with the printed range (`4.0 - 5.6`, `< 200`, `> 40`); where the numbers can be compared, the code's Low/Normal/High wins over the model's (`checkFlag` in `server/src/report.ts`, tested).
- **The AI key never ships in the app.** The phone sends the photo to the small server, which holds the key. The server uses structured outputs, so the model must reply in a fixed JSON shape (checked with zod), and the prompt tells it to list anything unclear rather than guess.
- **Hindi and English.** Every word on screen comes from one dictionary file (`src/lib/i18n.ts`); the Hindi half is typed against the English half, so the build fails if a line is missing. The choice is saved in a `settings` table (database migration v2). The doctor PDF stays in English, which Indian doctors read. One font, Mukta, covers both scripts at the same size.
- **A Kumaon look.** He is from Uttarakhand, so Today opens under a drawn ridge (five snow peaks after Panchachuli, a line of deodars) and the green is deodar green. The first-launch screen has a thin Aipan strip, the red-and-white Kumaoni floor art.
- **Built for an older user:** 18px body text, 52px buttons, 48px+ touch targets, high-contrast colours, focus rings for keyboard users, no gestures you have to discover.

## Run it

```bash
# the app (web preview)
cd app && npm install && npm run web          # http://localhost:8081

# on a phone: install Expo Go, then
cd app && npx expo start                      # scan the QR code

# the scan server (optional)
cd server && npm install && npm run dev       # http://localhost:4000
```

To turn scanning on, give the server Claude API access (`ant auth login` on that machine, or `ANTHROPIC_API_KEY` in `server/.env`), and point the app at it in `app/.env`:

```
EXPO_PUBLIC_SCAN_URL=http://<laptop-wifi-ip>:4000
```

Without it, the app works the same; the "Read it for me" button just stays hidden.

To make reading work on the phone itself, host the server online: [docs/HOSTING.md](docs/HOSTING.md) (Render free plan, `render.yaml` included). Online, it needs an app key and caps readings per hour and per day, so a stranger can't run up the Claude bill.

## Install it on an Android phone (APK)

```bash
cd app
npx eas-cli@latest login                                 # free Expo account
npx eas-cli@latest build -p android --profile preview    # builds in Expo's cloud, ~15 min
```

EAS prints a download link for the `.apk`. Open it on the phone (or send it on WhatsApp), allow "install unknown apps" for that one app when Android asks, and install. The `preview` profile in `eas.json` leaves the scan address empty, so the APK works fully offline with scanning hidden.

## Tests

```bash
cd app && npm test       # money, dates, financial year, PDF escaping, Hindi text (15 tests)
cd server && npm test    # validation, refusals, missing credentials, report range checks, app key and limits (16 tests)
```

`docs/sample-prescription.jpg` is a made-up prescription for trying the scanner.

## Not done yet

- Reminders as phone notifications (today the app shows what's due when opened).
- Backup and restore (the database is one file on the phone; export to Drive is the next step).
- A chart of BP and sugar readings over time.
