# HealthyBite

Scan a food pack and see if it suits everyone in your family. Made for India, in English and Hindi.

- **One scan, one answer per person:** *Looks OK*, *Have less*, *Avoid* or *Check the pack*, with the reasons and their sources
- **Allergies, diets and limits:** 11 allergens, 4 diets (Vegetarian, Vegetarian + egg, Jain, Vegan), and sugar, salt or saturated fat to watch
- **Unknown pack?** Photograph the label. An AI copies the text, the user checks it, and the rules decide
- **At home:** a shared list with expiry dates and at most one reminder a day
- **Private:** works without an account; download or delete everything at any time

> HealthyBite reads labels. It is not medical advice. People with allergies must always read the pack.

## How it works

| Part | Folder | Built with | Runs on |
|---|---|---|---|
| App (installable website) | `safebite-frontend` | React 19, Vite, Tailwind | Vercel |
| API | `SafeBite-Backend` | Node 22+, Express 5, Mongoose | Render |
| Database | | MongoDB | Atlas |

Outside services: Firebase (Google sign-in, notifications), Open Food Facts (product data), Gemini or Claude (reading label photos, optional).

The folders still have the old project name, because the hosting settings point to them.

## Run it on your computer

You need Node 22 or newer and a MongoDB database of your own. **Never develop against the live database.**

```bash
cd SafeBite-Backend
npm install
cp .env.example .env        # fill in MONGO_URI
npm run setup:admin         # asks for an admin password and creates the secrets
npm run dev                 # http://localhost:5000
```

```bash
cd safebite-frontend
npm install
cp .env.example .env
npm run dev                 # http://localhost:5173
```

The admin panel is at `/admin`. Sign-in, notifications and photo reading stay off until their settings are filled in. Every setting is explained in the two `.env.example` files.

## Commands

| In `SafeBite-Backend` | |
|---|---|
| `npm test` | All tests, on throwaway databases. Never touches the one in `.env` |
| `npm run lint` | Finds mistakes and unused code |
| `npm run backup` | Copies the database of `.env` to `backups/` and checks the copy |
| `npm run backup -- restore <file>` | Puts a copy into the **empty** database of `RESTORE_URI` |
| `npm run import:india -- download`, `check`, `load` | Adds products sold in India. Run `python scripts/indiaDetails.py` before `check` for the allergen details |
| `npm run setup:render` | Writes all settings for the live server into one file |

In `safebite-frontend`: `npm run dev`, `npm run build`, `npm run lint`.

## Where things are

```
SafeBite-Backend/
  engine/        the rules: label text in, verdict and reasons out. No database, no network
  services/      the work: products, accounts, labels, stock reminders, backup, AI
  controllers/   check a request, call a service, answer
  routes/        addresses and who may use them
  middlewares/   phone check, admin check, request limits
  models/        what is stored
  config/  utils/  scripts/  test/
safebite-frontend/src/
  pages/         one file per screen
  components/    parts used by the screens
  admin/         the admin panel
  utils/         API calls, language, device key, notifications
```

## Rules to keep

1. **AI never decides.** It copies text. Only `engine/` gives verdicts, with tests for every rule.
2. **Missing data is never "OK".** Unreadable or incomplete means *Check the pack*.
3. **Refuse, do not drop.** An unknown allergy is an error, because losing one silently is dangerous.
4. **Nothing about a person leaves the server.** Not to the AI, not to Open Food Facts, not in reviews (only the name they chose).
5. **What the privacy policy says, the code does.** Change `pages/Legal.jsx` together with the code.
6. **New stored data** about a user must be added to export, deletion and account merging in `services/accountService.js`.
7. **Every text in both languages**, with `t('English', 'हिंदी')`.

When a rule in `engine/` changes, raise `ENGINE_VERSION` in `engine/evaluate.js`.

## More

- [API](docs/API.md)
- [Deployment and operation](docs/DEPLOY.md)

Product data: [Open Food Facts](https://openfoodfacts.org), under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/).
