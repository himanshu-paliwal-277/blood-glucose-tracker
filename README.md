# Sweety – Blood Glucose Tracker

Sweety is a small web app for a diabetes patient. A user records up to four blood glucose readings a day and views a daily report, a month-to-date report, and a monthly report.

The backend is Node.js and Express. The database is PostgreSQL. The frontend is React (Vite).

## Live app

https://blood-glucose-tracker-26.netlify.app/

## Demo login

After you run the seed script, log in with:

| Field | Value |
|---|---|
| Email | `demo@sweety.test` |
| Password | `password123` |
| Name | Demo Patient |

The seed user already has sample readings for today, earlier days this month, and the previous month, so all three reports show numbers.

You can also register a new account from the app. A new password must be at least 8 characters. Passwords are stored as bcrypt hashes.

## How to use the app

1. Open https://blood-glucose-tracker-26.netlify.app/ (or `http://localhost:5173` if you are running it locally) and log in, or create an account.
2. On **Readings**, pick a date, a time slot, and a whole number in mg/dl, then choose **Add reading**.
3. The four slots are Morning (fasting), After breakfast, After lunch, and After dinner. Each slot can be used once per day.
4. Use **Edit** to change a reading, or **Delete** and then confirm.
5. Open **Reports**, pick a date, and read the three cards. The daily card also lists each reading and its slot.
6. Use **Log out** in the header when you are done. The login token stays in the browser until you log out or it expires (7 days).

If a rule fails, the form shows the message and does not save. Examples:

- `Please enter a glucose value.`
- `Value must be between 40 and 600 mg/dl.`
- `You already have an After lunch reading for this date.`
- `You can add only 4 readings per day.`
- `Date cannot be in the future.`

If a report has no readings, the card shows a short empty message instead of numbers.

## Install

You need Node.js 20 or newer and a PostgreSQL database (this project was built against Neon).

```bash
cd backend
npm install

cd ../frontend
npm install
```

## Database setup

1. Create a PostgreSQL database.
2. In `backend`, copy the example env file:

```bash
cd backend
copy .env.example .env
```

On macOS or Linux, use `cp .env.example .env`.

3. Fill in `backend/.env`:

| Variable | Purpose |
|---|---|
| `PORT` | API port. Default `5000`. |
| `DATABASE_URL` | PostgreSQL connection string. |
| `JWT_SECRET` | Long random string used to sign login tokens. |
| `APP_TIMEZONE` | Time zone used for "today". This project uses `Asia/Kolkata`. |
| `CLIENT_ORIGIN` | Frontend origin allowed by CORS, for example `http://localhost:5173`. Separate extra origins with commas. |

4. Create the tables:

```bash
npm run db:init
```

Starting the API also creates the tables if they are missing.

5. Load the demo user and sample readings:

```bash
npm run seed
```

You can run the seed again. It resets that demo user's readings and keeps the same login.

## Run the server

```bash
cd backend
npm run dev
```

The API listens on `http://localhost:5000`. `npm start` runs it without Nodemon.

## Run the client

1. In `frontend`, copy the example env file:

```bash
cd frontend
copy .env.example .env
```

2. Set `VITE_API_URL=http://localhost:5000` in `frontend/.env`.
3. Start the app:

```bash
npm run dev
```

Open `http://localhost:5173`.

`npm run build` writes the production files to `frontend/dist`.

## Run the tests

From `backend`:

```bash
npm test
```

The tests check the report date ranges from the brief (15 Oct 2026), reading validation, the one-slot and four-reading limits, and that one user cannot see another user's readings. They use the database in `DATABASE_URL` and delete their own test users afterward.

## API overview

All reading and report routes need `Authorization: Bearer <token>`.

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in |
| GET | `/api/auth/me` | Current user |
| GET | `/api/readings?date=YYYY-MM-DD` | List your readings for a day |
| POST | `/api/readings` | Add a reading |
| PUT | `/api/readings/:id` | Edit your reading |
| DELETE | `/api/readings/:id` | Delete your reading |
| GET | `/api/reports/daily?date=YYYY-MM-DD` | Selected day |
| GET | `/api/reports/month-to-date?date=YYYY-MM-DD` | 1st of that month through the selected date |
| GET | `/api/reports/monthly?date=YYYY-MM-DD` | The whole previous month |

A reading body looks like `{ "date": "2026-12-11", "slot": "after_lunch", "value": 140 }`.

Slot values are `morning_fasting`, `after_breakfast`, `after_lunch`, and `after_dinner`.

For a selected date of 15 Oct 2026 the ranges are:

| Report | Range |
|---|---|
| Daily | 15 Oct 2026 |
| Month-to-date | 1 Oct – 15 Oct 2026 |
| Monthly | 1 Sep – 30 Sep 2026 |

Each report returns the highest value, the lowest value, the average rounded to 1 decimal, and the number of readings.

## Notes

**Assumptions**

- "Today" follows `APP_TIMEZONE`, which is `Asia/Kolkata`, so a reading date is compared with that calendar day.
- The assignment did not set a password length. Registration requires at least 8 characters.
- A user only sees rows stored with their own id. The API checks the token on every reading and report request.
- The monthly report is the full calendar month before the selected date, including when that month is in the previous year.
- The duplicate-slot message uses "a" or "an" to match the slot name, so After lunch reads "an After lunch" and Morning (fasting) reads "a Morning (fasting)".
- Average rounding is done in PostgreSQL to 1 decimal place.

**What I would improve with more time**

- A line chart of the month's readings.
- Pagination on the readings list.
- Docker Compose for PostgreSQL and the app.
- React Testing Library tests for the reading form.
- A password reset flow and shorter-lived tokens.
- A doctor account that can open reports for assigned patients.
