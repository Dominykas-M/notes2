// Angular has no .env support: turn .env into a git-ignored TS file before start/build/test.
import { existsSync, writeFileSync } from 'node:fs';

const file = existsSync('.env') ? '.env' : '.env.example';
if (file !== '.env') console.warn('No .env found, using placeholders from .env.example (see README).');
process.loadEnvFile(file); // real environment variables (e.g. in CI) win over the file

const keys = {
  apiKey: 'FIREBASE_API_KEY',
  authDomain: 'FIREBASE_AUTH_DOMAIN',
  databaseURL: 'FIREBASE_DATABASE_URL',
  projectId: 'FIREBASE_PROJECT_ID',
  storageBucket: 'FIREBASE_STORAGE_BUCKET',
  messagingSenderId: 'FIREBASE_MESSAGING_SENDER_ID',
  appId: 'FIREBASE_APP_ID',
};
const config = Object.fromEntries(Object.entries(keys).map(([key, env]) => [key, process.env[env] ?? '']));

writeFileSync(
  'src/environments/firebase.env.ts',
  `// Generated from ${file} by scripts/firebase-env.mjs. Do not edit or commit.\nexport const firebaseConfig = ${JSON.stringify(config, null, 2)};\n`,
);
