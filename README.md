# Sehat

A phone app to keep one person's health in order: medicines and prescriptions, medical bills, a medical-history timeline, and a diet plan they write themselves. Built for my father.

<p>
  <img src="docs/screenshots/today.jpg" width="240" alt="Today screen: medicines grouped into morning and night with tick boxes" />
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
| **History** | Visits, diagnoses, test reports, BP and sugar readings, merged with prescriptions and bills into one timeline. |
| **Doctor summary** | A one-page PDF (allergies, conditions, current medicines, recent readings and tests) to share on WhatsApp or print for a new doctor. |

## How it's built

```
app/      Expo (React Native) app: Android, iOS and web from one codebase
  src/app/          screens (Expo Router: one file = one screen)
  src/components/   shared buttons, fields, cards, the medicine form
  src/lib/db.ts     SQLite schema and migrations
  src/lib/queries.ts every SQL query the app runs
server/   one-endpoint Express server: POST /scan reads a prescription photo with Claude
```

- **The data lives on the phone** in SQLite (`expo-sqlite`). No account, no cloud database: medical data leaves the phone only when he shares a PDF or scans a photo.
- **Plain SQL, no ORM.** 8 tables; every query is in `queries.ts`. Saving a prescription and its medicines is one transaction. The history timeline is one `UNION ALL` query.
- **Money is stored in paise** (whole numbers), so totals never pick up floating-point errors (`0.1 + 0.2 ≠ 0.3`).
- **The AI key never ships in the app.** The phone sends the photo to the small server, which holds the key. The server uses structured outputs, so the model must reply in a fixed JSON shape (checked with zod), and the prompt tells it to list anything unclear rather than guess.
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

## Tests

```bash
cd app && npm test       # money, dates, financial year, PDF escaping (11 tests)
cd server && npm test    # /scan validation, refusals, missing credentials (6 tests)
```

`docs/sample-prescription.jpg` is a made-up prescription for trying the scanner.

## Not done yet

- Reminders as phone notifications (today the app shows what's due when opened).
- Backup and restore (the database is one file on the phone; export to Drive is the next step).
- Hindi labels.
- A chart of BP and sugar readings over time.
