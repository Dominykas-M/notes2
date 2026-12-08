# Notes

A Google Keep–style notes app built with Angular 21. Notes are stored in the
**Firebase Realtime Database** and update live across every open tab and device.

## 1. Create a Firebase project and Realtime Database

1. Go to the [Firebase Console](https://console.firebase.google.com/) and click **Create a project**
   (Google Analytics is optional).
2. In the left menu, open **Build → Realtime Database** and click **Create Database**.
   Pick a location and start in **locked mode** (you'll apply this project's rules in step 3).
3. Open **Project settings** (gear icon) → **General** → **Your apps**, click the web icon `</>`,
   and register a web app (no Hosting needed).
   Firebase shows a `firebaseConfig` object: those are the values you need next.

## 2. Fill in `.env`

```bash
cp .env.example .env
```

Copy each value from the `firebaseConfig` object into `.env`:

| `firebaseConfig` field | `.env` key |
|---|---|
| `apiKey` | `FIREBASE_API_KEY` |
| `authDomain` | `FIREBASE_AUTH_DOMAIN` |
| `databaseURL` | `FIREBASE_DATABASE_URL` |
| `projectId` | `FIREBASE_PROJECT_ID` |
| `storageBucket` | `FIREBASE_STORAGE_BUCKET` |
| `messagingSenderId` | `FIREBASE_MESSAGING_SENDER_ID` |
| `appId` | `FIREBASE_APP_ID` |

If `databaseURL` is missing from the snippet, copy the URL shown at the top of the
Realtime Database **Data** tab (e.g. `https://my-app-default-rtdb.europe-west1.firebasedatabase.app`).

`.env` is git-ignored. Angular has no built-in `.env` support, so `npm start`, `npm run build`
and `npm test` first run `scripts/firebase-env.mjs`, which writes the values to
`src/environments/firebase.env.ts` (also git-ignored). If you change `.env`, restart `npm start`.

## 3. Apply the database rules

`database.rules.json` contains **development-only** rules: anyone can read and write `tasks`,
and each note must have string `title`/`text` (at least one non-empty), a boolean `completed`
and a numeric `createdAt`. Add Firebase Authentication and tighten the rules before going live.

Either paste the file's contents into **Realtime Database → Rules** in the console and click **Publish**, or use the CLI:

```bash
npm install -g firebase-tools
firebase login
firebase deploy --only database --project <your-project-id>
```

## 4. Run the app

```bash
npm install
npm start          # http://localhost:4200
npm test           # unit tests (Vitest)
npm run build      # production build in dist/
```

Use the npm scripts, not `ng serve` directly, so the `.env` step runs.

## Data model

Each note is stored at `tasks/{id}` (the id comes from `push()`):

```json
{ "title": "Shopping", "text": "milk\neggs", "completed": false, "createdAt": 1765200000000, "updatedAt": 1765200000000 }
```

All Firebase calls live in `src/app/notes.service.ts`; the UI only calls its methods.

## Editing notes

Click **Edit** on a note to edit its title and text in place. **Enter** in the title field (or
**Ctrl/Cmd+Enter** in the text) saves, and **Esc** or **Cancel** discards the changes. A note can't be saved
with both fields empty, and the input is trimmed. Only one note can be edited at a time: opening
another note's editor closes the first. Saved changes are written with `update()` and show up
through the live listener on every open device. Tick **Done** to mark a note completed.
