# X Lexicon · v1.0

A dependency-free, mobile-first personal dictionary and wordbook. Mac and iPhone use the same installable Progressive Web App (PWA). No API key or account is required for basic lookup, local storage, pronunciation, spaced review, or export.

## Run locally (Mac)

1. Unzip the project. Open Terminal and navigate to the unzipped folder containing index.html.
2. Run `python3 -m http.server 8080`.
3. Open http://localhost:8080 in Safari or Chrome. For PWA installation and offline caching, use localhost or HTTPS, not file://.

## Deploy using free GitHub Pages

Create a new **public** GitHub repository such as `x-lexicon` (public repository required for free Pages on personal GitHub Free). Upload the **files inside this folder** to the root of the repo, not the enclosing folder or ZIP. You do not need to upload tests. Never upload vocabulary backups or personal Firebase credentials. Open Settings → Pages → Build and deployment → Deploy from a branch → main / (root) → Save. The resulting HTTPS URL appears under Pages. Visit it on both devices.

Mac: Safari File → Add to Dock on macOS Sonoma 14+ (or Chrome's PWA install).
iPhone: Safari → Share → Add to Home Screen; choose Open as Web App where available.

## Optional cloud sync — Firebase Spark (no billing account needed within free tier)

1. Open https://console.firebase.google.com ; create a project on Spark; decline Analytics if unnecessary.
2. Authentication → Sign-in method → Email/Password → Enable.
3. Firestore Database → Create database → choose a region, use production mode. Under Rules paste the contents of `firestore.rules` and Publish. These scope each entry to its authenticated owner; never use open/test rules.
4. Project Settings → General → Your apps → register a Web app. No Firebase Hosting is needed. Copy the public configuration values (apiKey, authDomain, projectId, appId and optionally messagingSenderId) into a valid JSON object, using double quotes. Do NOT copy a service account file, private key or password.
5. In X Lexicon, Settings → Configure Firebase → paste JSON → Connect. Create an account with an email address and a password of at least 6 characters. On the second device, paste the **same config** and sign in using the **same account**. If your domain is restricted, add the GitHub Pages host in Firebase Authentication → Settings → Authorized domains.
6. When signed in, new entries, edits, reviews and deletion markers sync automatically when online. The Sync now button manually retries. If you have local entries before signing in, the app asks whether to merge them. Guest and cloud-account local stores are separate. Device clocks should be accurate because conflict resolution uses record timestamps. Cloud access is only for the signed-in UID. Export backups periodically.

Sync is optional, not pre-provisioned. Firebase limits and pricing can change. Use Spark without billing; when quotas are exhausted, sync may fail rather than incur charges. The static source is public in a public repo but your account's Firestore data is not. Anyone can register on a public Firebase project with Email/Password enabled; owner-scoped rules isolate data. For an exclusively personal project, disable new registrations via supported Firebase policy after creating the account if available, or monitor auth usage. Do not share login credentials.

## Lookup and privacy

- Built-in curated AI/academic vocabulary works offline, as do saved entries.
- Free Dictionary API (dictionaryapi.dev) supplies English definitions and pronunciation text for supported English words; attribution is shown on results.
- MyMemory translates English words/phrases/sentences into Chinese when enabled. It is an online third-party lookup with a free quota, a 500-byte request limit and variable translation quality. Query text is transmitted to the service; don't submit confidential text. Disable it in Settings. Translation may be unavailable; you can always edit and save your own meaning. No paid API or LLM subscription is used.
- Local read-aloud uses device/browser speech synthesis; voice availability varies.
- Browser storage can be evicted or cleared; use JSON export and optional sync. JSON import merges by normalized type/text and updatedAt. CSV is intended for spreadsheets; JSON for restoration.
- Review algorithm uses simple SM-2-inspired intervals (not FSRS). Again = 10 minutes; Hard, Good, Easy adjust the next due interval. Review mode shows due entries only.
- Cmd/Ctrl+K focuses the search bar inside the app; system-wide Mac selection is not part of this PWA.
- Interface languages: English and Chinese. CN/EN toggles them.

## Test

`node tests/core.test.js`

Cloud sync requires a configured Firebase project and must be tested on your two devices after setup. Update the service-worker cache version whenever releasing changes to cached files.
