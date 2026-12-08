# MediSlot Clinic Appointment Booking System

MediSlot is a full-stack clinic appointment booking application. Patients can
register, browse doctors, book and cancel appointments, and review their
appointments. Doctors can view assigned appointments and move them through the
clinic workflow.

## Technology stack

- **Frontend:** React, Vite, React Router, Context API, Axios, lucide-react
- **Backend:** Node.js, Express, Mongoose, MongoDB (local or Atlas)
- **Authentication:** bcryptjs password hashing and one-hour JWTs
- **Performance and events:** NodeCache and Node.js EventEmitter
- **Validation:** Mongoose schema validation and Express middleware

## Folder structure

```text
medislot/
├── frontend/
│   ├── src/
│   │   ├── components/       # Navigation, protected routes, appointment card
│   │   ├── context/          # Authentication context and hook
│   │   ├── pages/            # Login, booking, appointment history, doctor panel
│   │   └── services/         # Axios API client
│   ├── .env.example
│   └── package.json
├── backend/
│   ├── config/               # MongoDB and doctor cache
│   ├── controllers/
│   ├── events/
│   ├── listeners/
│   ├── middleware/
│   ├── models/               # User, Doctor, Appointment
│   ├── routes/
│   ├── seed/
│   ├── test/
│   ├── utils/
│   ├── .env.example
│   └── package.json
└── README.md
```

## Installation

Install dependencies in both applications and create local environment files:

```powershell
cd backend
npm ci
Copy-Item .env.example .env
```

Edit `backend/.env` with a MongoDB connection URI and a private `JWT_SECRET`.
For a local MongoDB Community Server, use
`mongodb://127.0.0.1:27017/medislot`; for Atlas, use the connection URI from
your cluster. Do not commit `.env`. Then install and configure the frontend:

```powershell
cd ..\frontend
npm ci
Copy-Item .env.example .env
```

`backend/.env.example` and `frontend/.env.example` contain placeholders only.
For Atlas, replace the MongoDB username, password, and cluster host. Generate
a long, random JWT secret before using the app.

The register endpoint deliberately creates **patient** accounts only. Doctor
and admin accounts must be provisioned by a trusted administrator. A doctor
account's `_id` must be referenced by that doctor's `Doctor.userId`; the doctor
seed script creates doctor profiles but does not create or link user accounts.

## Environment variables

| File | Variable | Purpose | Default |
| --- | --- | --- | --- |
| `backend/.env` | `PORT` | Express listening port | `5000` |
| `backend/.env` | `MONGO_URI` | MongoDB local or Atlas connection URI | Required |
| `backend/.env` | `JWT_SECRET` | JWT signing and verification secret | Required |
| `frontend/.env` | `VITE_PORT` | Vite development server port | `5173` |
| `frontend/.env` | `VITE_API_URL` | Backend API base URL | `http://localhost:5000/api/v1` |

## Run the application

With local MongoDB running or Atlas configured and reachable, seed the doctor
directory once:

```powershell
cd backend
npm run seed
```

Run the backend and frontend in separate terminals:

```powershell
cd backend
npm run dev
```

```powershell
cd frontend
npm run dev
```

Open `http://localhost:5173`. The backend listens on
`http://localhost:5000`; its health check is `GET /api/v1/health`.
Production frontend verification can use `npm run build` followed by
`npm run preview` from `frontend/`.

### Package scripts

| Package | Script | Command |
| --- | --- | --- |
| Frontend | `dev` | `npm run dev` |
| Frontend | `build` | `npm run build` |
| Frontend | `lint` | `npm run lint` |
| Frontend | `preview` | `npm run preview` |
| Backend | `dev` | `npm run dev` |
| Backend | `start` | `npm start` |
| Backend | `seed` | `npm run seed` |
| Backend | `test` | `npm test` |

## API endpoints

Base URL: `http://localhost:5000/api/v1`. Protected endpoints require
`Authorization: Bearer <JWT>`.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | Public | Register a patient; returns a safe user and token |
| `POST` | `/auth/login` | Public | Authenticate and return a safe user and one-hour token |
| `GET` | `/doctors` | Public | List doctors; includes `X-Cache: MISS` or `HIT` |
| `PATCH` | `/doctors/:id` | Linked doctor | Toggle only the caller's `isAvailable` field |
| `POST` | `/appointments` | Patient | Book a slot; fee is calculated by the server |
| `GET` | `/appointments/my` | Patient or admin | List only the caller's appointments |
| `PATCH` | `/appointments/:id/cancel` | Owning patient | Cancel a booked appointment |
| `PATCH` | `/appointments/:id/status` | Assigned doctor | Advance status by exactly one step |
| `GET` | `/appointments/doctor` | Doctor | Return the caller's doctor profile and assigned appointments |
| `GET` | `/health` | Public | Return API health status |

Appointment status progression is `booked` → `checked-in` →
`in-consultation` → `completed`. A video appointment costs 80% of the doctor's
consultation fee, rounded to the nearest rupee. Cancelled appointments release
their slot.

## Richardson Maturity Model

**Richardson Maturity Model: Level 2.**
Resource URIs use HTTP methods and meaningful status codes.
Responses have no HATEOAS links or discoverable next actions (Level 3).

## Lazy-loading bundle measurements

Measured using `npm run build` with Vite 8.4.2. The before/after feature comparison below was captured when lazy loading was
introduced. A later visual refresh changed the current production bundle, so
its latest size is listed separately and should not be read as a direct
before/after lazy-loading comparison.

| Build | Main JavaScript bundle | Gzip |
| --- | ---: | ---: |
| Before lazy loading | 344,046 bytes (344.04 kB) | 111.24 kB |
| After lazy loading | 345,792 bytes (345.79 kB) | 112.01 kB |
| Current build after visual refresh | 347,300 bytes (347.30 kB) | 112.42 kB |

The original after build emitted a separate `DoctorPanel-*.js` chunk of 5,660
bytes (5.66 kB), 1.95 kB gzipped. The current build emits a separate
`DoctorPanel-*.js` chunk of 6,470 bytes (6.47 kB), 2.07 kB gzipped. The main
entry is not smaller in the original comparison; the doctor dashboard code is
split out and fetched only when the doctor route is rendered.

To confirm this in Chrome:

1. Run `npm run build` and `npm run preview` in `frontend/`, then open the
   preview URL and sign in.
2. Open DevTools with **F12** or **Ctrl+Shift+I**, select **Network**, and set
   throttling to **Slow 3G**. Enable **Disable cache** and clear the request list.
3. Open a non-doctor route and confirm no `DoctorPanel-*.js` request appears.
4. Open `/doctor` with a doctor session and confirm that chunk downloads then.

## Doctor-list cache measurements

Three warmed loopback HTTP measurements were taken for each `X-Cache` state.
The controller and NodeCache were real; `Doctor.find()` returned an in-memory
fixture because no MongoDB URI was configured. Times include local HTTP and
JSON handling and are not Atlas timings.

| Sample | MISS (ms) | HIT (ms) |
| --- | ---: | ---: |
| 1 | 1.801 | 2.185 |
| 2 | 1.355 | 1.099 |
| 3 | 0.981 | 1.131 |
| **Average** | **1.379** | **1.472** |

The cache test observed three `MISS` responses and three `HIT` responses; the
model query ran for misses and was skipped for hits. In this mocked, low-latency
run the averages are within loopback measurement noise and do not demonstrate
a timing improvement. In production, a cache hit avoids a MongoDB query; repeat
the measurements against Atlas to quantify the real benefit. Doctor availability
updates invalidate `doctors:all`, and entries expire after 60 seconds.

## Event-driven reminders

After an appointment is saved, the API emits `appointment-booked` on a shared
in-process EventEmitter. A once-registered listener logs a reminder start,
waits two seconds to simulate an SMS, then logs completion. The booking response
does not wait for that delay; listener errors are caught. This simulation does
not send a real SMS and in-process events are not durable.

## Scaling analysis

- With three backend instances, each `node-cache` holds separate data; an availability update invalidates only its local cache, while other instances may be stale until TTL expiry.
- An in-process EventEmitter reaches listeners only in the instance that emitted it; other instances and process restarts do not share or retain events.
- Concurrent bookings can both pass the initial availability query; the partial unique doctor/date/slot index and duplicate-key-to-409 handling provide database-level protection once the index exists.
- At scale, use Redis for shared cache/invalidation and a message broker for durable, cross-instance reminders.
- Keep HTTP instances stateless by storing shared state in the database/cache/broker; preserve slot uniqueness with an atomic database constraint or reservation operation.

## Verification status

`npm test` runs ten Node built-in tests for model registration, schema rules,
password hashing, indexes, date normalization, auth middleware, duplicate-key
errors, and cache TTL. Frontend `npm run build` and `npm run lint` passed.
A local mocked HTTP integration run exercised registration/login, role checks,
doctor cache and invalidation, booking fee/duplicate/cancellation/rebooking,
appointment listing, doctor status transitions, 404 handling, and asynchronous
reminder ordering.

**Verified:** local MongoDB connection and health check, patient registration
and login, and insertion/listing of all three seeded doctors. The local
appointment attempt shown during manual testing returned HTTP 409 because its
slot was already occupied; a new HTTP 201 booking and persisted appointment
document still need verification.

**Not verified:** MongoDB Atlas connectivity, Atlas index creation, and
simultaneous booking contention against a live database. The automated tests
and mocked HTTP integration cover schema/index declarations and sequential
duplicate handling, not concurrent Atlas writes.

## Manual testing and submission screenshots

After configuring local MongoDB or Atlas, seeding doctors, and linking a
doctor user to a doctor profile:

1. Register and log in as a patient; verify protected-route redirects and the saved session.
2. Book an in-person and video appointment; verify displayed and persisted server fees.
3. Attempt the same doctor/date/slot twice; verify HTTP 409, cancel the first booking, then book that slot again.
4. Open appointment history; combine both filters, cancel a booked appointment, and verify its card updates without a list refetch.
5. Log in as a linked doctor; test each forward status transition and reject skipped/backward transitions.
6. Request `GET /doctors` twice, then toggle availability and request again; inspect `X-Cache` for `MISS`, `HIT`, then `MISS`.
7. Check the backend console for a booking response log before the two-second reminder completion log.
8. Test missing/expired tokens, disallowed roles, invalid request data, and an unknown route.
9. In Chrome DevTools Network, use Slow 3G to confirm the DoctorPanel chunk is requested only on `/doctor`.

Suggested screenshots: login page; booking form with video fee; successful booking number; appointment list with combined filters; cancelled appointment state; doctor dashboard with assigned visit; Network tab showing the lazy chunk request; backend console showing cache headers/logs and reminder ordering.
