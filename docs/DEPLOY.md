# Deployment and operation

**A push to `main` goes live:** Vercel builds the app and Render the API. Run the tests and both lints first.

## Settings

| Where | What |
|---|---|
| Render | Root `SafeBite-Backend`, build `npm install`, start `npm run start:live`, health check `/health` |
| Vercel | Root `safebite-frontend`, framework Vite, the values of `safebite-frontend/.env.example` |
| GitHub | Secret `JOB_SECRET`, the same value as on the server |
| Firebase | Google sign-in on; the address of the app under *Authorized domains* and in the website list of the web key |
| MongoDB Atlas | The server must be allowed under *Network Access* |

For Render, run `npm run setup:render` and paste the file `.env.render` under *Environment > Add from .env*. Then delete the file.

`VITE_...` values end up in the public website. Never put a secret there.

## First live test

1. `/health` answers `{"ok":true}`.
2. Scan a pack on a phone.
3. Sign in with Google, then on a second phone: the same family appears.
4. Switch on reminders, then start *Actions > Expiry reminders* by hand on GitHub.
5. Log in at `/admin`.

## Regular work

| When | What |
|---|---|
| Weekly | `npm run backup`, and keep one copy away from this computer. It contains private data |
| Weekly | Admin panel: reports and new labels |
| Monthly | `import:india -- download`, `python scripts/indiaDetails.py`, then `check` and `load` |
| Monthly | `npm audit --omit=dev` in both folders |
| Twice a year | Restore a backup into an empty database to prove that it works |

GitHub switches off scheduled workflows after about 60 days without activity in a public repository. Switch *Expiry reminders* on again when that happens.

## When something is wrong

| Problem | Look at |
|---|---|
| The server does not start | Its log lists the missing settings |
| `/health` answers 503 | Atlas: is the cluster paused, is the server allowed? |
| The first scan is slow | A free Render server sleeps after 15 idle minutes |
| "Photo reading is not available" | On a live server Gemini is only used with `GEMINI_PAID_PLAN=yes`, because the free plan lets Google look at photos |
| Google sign-in fails | Authorized domains, and the website list of the web key |
| Many scans answer 503 | Open Food Facts limits our address. Import products instead |
| A deleted user is back | An older backup was restored. Delete the account again |

## Moving to another server

1. Install Node 22+, copy the settings, run `npm ci --omit=dev` and `npm run start:live` behind a web server with HTTPS.
2. Keep exactly one proxy in front: the request limits read the visitor's address from it (`trust proxy` in `app.js`).
3. Change the address in `VITE_API_URL` (Vercel), `.github/workflows/expiry-reminders.yml`, and the hosting company in the privacy policy (`pages/Legal.jsx`).
4. If the app moves too, change `FRONTEND_URL` and the Firebase domains.
