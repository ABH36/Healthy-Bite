# API

JSON in and out. Successful answers have `success: true` and usually `data`. Errors have a `message` and sometimes a `code` for the app.

## Who is asking

**Phone.** Every phone makes a random ID and a secret key on first use and sends both:

```
x-device-id:  device_...
x-device-key: 64 hexadecimal characters
x-timezone:   Asia/Kolkata   (optional)
```

The server stores only a hash of the key. The first request creates the profile. After Google sign-in the phone is linked to that account, and the same key opens it.

| Code | Meaning |
|---|---|
| `DEVICE_AUTH_REQUIRED` | A header is missing or malformed |
| `DEVICE_REJECTED` | This ID belongs to another key. The app makes a new profile |

**Admin.** `POST /api/admin/login` returns a token for 8 hours, sent as `Authorization: Bearer <token>`. Every admin request is recorded.

In the tables: 📱 needs a phone, 📱? uses it when present, 🔑 needs an admin, 🌐 is open.

## Products

| | | |
|---|---|---|
| 📱? | `GET /api/products/barcode/:barcode` | Scan. `data.status` is the answer for the whole family, `data.people` has one per person when there is more than one, `alternatives` has up to 3 better products |
| 📱? | `GET /api/products/search-ingredient?query=` | Products containing an ingredient |
| 🔑 | `POST /api/products` | Add or correct a product for everyone |

Verdicts: `AVOID`, `UNKNOWN` (check the pack), `LIMIT` (have less), `OK`.
Every reason has a `level`, a `code`, a `title` and a `detail` in `en` and `hi`, and a `source` where there is one.
`404` means unknown product, `503` that Open Food Facts does not answer.

## Labels

| | | |
|---|---|---|
| 📱 | `POST /api/labels/read` | `{ images: [base64 JPEG, ...] }`, 1 to 3. Returns the text for the user to check. Saves nothing |
| 📱 | `POST /api/labels` | Saves the checked label for this family and answers like a scan. Without `ingredients` it only adds missing nutrition values to a known product |

Codes: `BAD_PHOTO`, `NOT_A_LABEL`, `READ_FAILED`, `DAILY_LIMIT`, `MONTHLY_LIMIT`, `AI_OFF`, `BAD_LABEL`, `NOT_READABLE`, `TOO_MANY`.

## User and family (all 📱)

| | |
|---|---|
| `GET /api/user/me` | Profile, family, food log |
| `PUT /api/user/update` | Change the owner |
| `POST /api/user/family` | Add a person |
| `PUT`, `DELETE /api/user/family/:id` | Change or remove a person |
| `POST /api/user/log` | "I ate this" `{ barcode }` |
| `POST`, `DELETE /api/user/fcm` | Notifications on or off for this phone |
| `POST /api/user/sign-in` | `{ token, consent }` with a Google token from Firebase |
| `POST /api/user/sign-out` | Unlinks this phone |
| `GET /api/user/export` | Everything stored about the account |
| `DELETE /api/user` | `{ confirm: "DELETE" }` deletes everything, on all phones |

A person: `{ name, ageGroup: "adult" | "teen" | "child", dietType, allergens: [], watch: [] }`. The first save needs `consent: true`, and a person under 18 needs `guardian: true`.
Codes: `CONSENT_REQUIRED`, `GUARDIAN_REQUIRED`, `FAMILY_FULL`, `OTHER_ACCOUNT`.

## At home (all 📱)

| | |
|---|---|
| `GET /api/stock` | The list, first what expires first |
| `POST /api/stock` | `{ name, barcode?, image?, expiresOn? }`, date as `YYYY-MM-DD` |
| `PUT /api/stock/:id` | `{ expiresOn }` |
| `DELETE /api/stock/:id` | Finished |

## Reviews, reports, content

| | | |
|---|---|---|
| 🌐 | `GET /api/reviews/:barcode` | Latest 50 and the averages |
| 📱 | `POST /api/reviews` | One per person and product; sending again replaces it |
| 📱 | `POST /api/report` | Report a mistake or a missing product |
| 🌐 | `GET /api/content/daily-card?lang=en` | "Did you know?" of today |
| 🌐 | `GET /api/content/ingredients` | The ingredient guide |
| 🌐 | `GET /api/alerts` | Current alerts |

## Admin (🔑)

| | |
|---|---|
| `GET /api/admin/stats`, `/reports`, `/labels`, `/alerts-history` | Lists for the panel |
| `PUT /api/admin/report/:id` | `{ status: "Resolved" \| "Rejected" }` |
| `DELETE /api/admin/label/:id` | Reject a label that a user added |
| `POST /api/admin/alert`, `DELETE /api/admin/alert/:id` | Alert for everyone, also as a notification |
| `POST /api/content/card` | New "Did you know?" card |

## Server

| | |
|---|---|
| `GET /health` | `200` when the database is connected, otherwise `503` |
| `POST /api/jobs/expiry-reminders` | Called once a day with `Authorization: Bearer <JOB_SECRET>` |

## Limits per internet address

1000 requests in 10 minutes, 30 ingredient searches a minute, 60 photo requests an hour, 5 wrong admin passwords in 15 minutes. Per person: 10 photo reads a day.
